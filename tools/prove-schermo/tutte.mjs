// Lancio unico delle prove a schermo (piani, ticket 02, 23/12/2026): le esegue, legge gli esiti e dice cosa fallisce. Ogni prova ha
// il suo Chromium e nessuna scrive nel database. Quelle che ricaricano molto vanno una alla volta, accanto a due leggere: il
// perché è in corsie.mjs. Se una fallisce in compagnia si rilancia da sola alla fine: conta quel secondo esito, e il resoconto
// scrive anche il primo.
// Uso, dalla radice, col pannello acceso:
//   node tools/prove-schermo/tutte.mjs                 tutte (lasciarla in sottofondo)
//   node tools/prove-schermo/tutte.mjs resi ordini     solo quelle il cui nome comincia così
//   node tools/prove-schermo/tutte.mjs --veloci        console, catture, tocco: il minimo dopo ogni modifica
//   node tools/prove-schermo/tutte.mjs --insieme=1     una alla volta (tre se non si dice niente)
//   node tools/prove-schermo/tutte.mjs --elenco        cosa c'è, e cosa resta fuori con il motivo
// Esce con 0 solo se ogni prova lanciata è passata. Esiti completi e foto in outputs/prove-schermo/ultimo-giro/.
import { execFile, spawn } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { PROVE, FUORI } from './elenco.mjs';
import { verdetto } from './verdetto.mjs';
import { aGruppi, respira } from './corsie.mjs';

const QUI = 'tools/prove-schermo/', USCITA = 'outputs/prove-schermo/ultimo-giro';
const argomenti = process.argv.slice(2), nomi = argomenti.filter(a => !a.startsWith('--'));
const insieme = Number(argomenti.find(a => a.startsWith('--insieme='))?.split('=')[1] ?? 3);
if (!(insieme >= 1)) { console.error('--insieme vuole un numero da 1 in su.'); process.exit(2); }
const scelte = PROVE.filter(p => (argomenti.includes('--veloci') ? p.veloce : true) && (!nomi.length || nomi.some(n => p.nome.startsWith(n))));
if (argomenti.includes('--elenco')) {
  for (const p of PROVE) console.log(`${p.veloce ? '*' : ' '} ${p.nome.padEnd(28)} ${p.cosa}`);
  console.log('\nFuori:'); for (const [f, motivo] of Object.entries(FUORI)) console.log(`  ${f.padEnd(34)} ${motivo}`);
  process.exit(0);
}
if (!scelte.length) { console.error('Nessuna prova con questo nome. Vedere --elenco.'); process.exit(2); }
try { if (!(await fetch('http://127.0.0.1:4273/ishtar-lab/', { signal: AbortSignal.timeout(4000) })).ok) throw 0; } catch { console.error('Il pannello non risponde su 127.0.0.1:4273: avviarlo prima (python avvia_pannello.py).'); process.exit(2); }

const lancia = p => new Promise(fine => {
  const esito = `${USCITA}/${p.nome}.json`, file = p.comando ? [QUI + p.comando[0], ...p.comando.slice(1)] : [`${QUI}esegui.mjs`, p.modo, ...p.file.map(f => QUI + f)];
  const figlio = spawn(process.execPath, file, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...p.ambiente, ISHTAR_ESITO: esito, ISHTAR_FOTO: `${USCITA}/foto` } });
  let testo = '', scaduta = false;
  for (const s of [figlio.stdout, figlio.stderr]) s.on('data', d => { testo = (testo + d).slice(-4000); });
  const tempo = setTimeout(() => { scaduta = true; figlio.kill(); }, (p.minuti ?? 4) * 60000);
  figlio.on('close', async codice => {
    clearTimeout(tempo);
    let letto = null; try { letto = JSON.parse(await readFile(esito, 'utf8')).at(-1); } catch { /* nessun esito: lo dice il verdetto */ }
    fine({ codice, scaduta, testo, esito: letto });
  });
});

// Connessioni in chiusura su questo PC; null se netstat non c'è o non risponde.
const inChiusura = () => new Promise(r => execFile('netstat', ['-an'], { windowsHide: true, maxBuffer: 64e6, timeout: 20000 }, (e, testo) => r(e ? null : testo.split('TIME_WAIT').length - 1)));

await rm(USCITA, { recursive: true, force: true }); await mkdir(`${USCITA}/foto`, { recursive: true });
const inizio = Date.now(), resoconto = [];
const prova = async (p, prima = null) => {
  // Una pesante in corso ne tiene occupate da 5 a 8 mila: le leggere possono partire lo stesso, un'altra pesante e il secondo giro no.
  await respira(prima ? 1500 : p.pesante ? 6000 : 10000, inChiusura);
  await rm(`${USCITA}/${p.nome}.json`, { force: true }); // al secondo giro non si deve leggere l'esito del primo
  const t = Date.now(), giro = await lancia(p);
  // I comandi con un codice d'uscita proprio (catture.mjs) escono con 1 quando trovano una differenza: conta il loro esito.
  const v = verdetto(p, p.comando && giro.esito ? { ...giro, codice: 0 } : giro), secondi = Math.round((Date.now() - t) / 1000);
  const r = { nome: p.nome, ...v, secondi, ...(prima ? { insiemeAdAltre: prima.problemi } : {}) }, posto = resoconto.findIndex(x => x.nome === p.nome);
  if (posto < 0) resoconto.push(r); else resoconto[posto] = r;
  console.log(`${v.ok ? 'ok' : 'NO'}  ${p.nome} (${secondi} s${prima ? ', da sola' : ''})${v.ok ? '' : `\n      ${v.problemi.slice(0, 6).join('\n      ')}`}`);
  await writeFile(`${USCITA}/resoconto.json`, JSON.stringify(resoconto, null, 1));
  return r;
};
const primi = await aGruppi(scelte, insieme, p => prova(p));
if (insieme > 1) for (const r of primi.filter(r => !r.ok)) await prova(PROVE.find(p => p.nome === r.nome), r);
const no = resoconto.filter(r => !r.ok), solo = resoconto.filter(r => r.ok && r.insiemeAdAltre);
if (solo.length) console.log(`\nPassate solo da sole, da tenere d'occhio: ${solo.map(r => `${r.nome} (${r.insiemeAdAltre[0]})`).join('; ')}`);
console.log(`\n${resoconto.length - no.length} passate su ${resoconto.length}${scelte.length < PROVE.length ? ` (${PROVE.length - scelte.length} non lanciate)` : ''} in ${Math.round((Date.now() - inizio) / 60000)} minuti; ${Object.keys(FUORI).length} file fuori dal giro: --elenco dice perché.`);
if (no.length) console.log(`Da guardare: ${no.map(r => r.nome).join(', ')}`);
process.exit(no.length ? 1 : 0);
