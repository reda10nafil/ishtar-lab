// Inventario dei componenti (piani, ticket 07: OPS-07). Raccoglie, senza rete:
// - i pacchetti npm dai lockfile di bun (server dei dati, widget della chat del sito), con versione e licenza dichiarata
//   dal pacchetto installato (package.json, altrimenti il suo file di licenza; per il widget non installato, la build);
// - le immagini Docker del compose dei servizi, con versione, impronta e licenza dichiarata dall'immagine;
// - i file recuperati del pannello e le librerie che contengono (cercate una volta, vedi INCLUSI);
// - le librerie Python degli strumenti e, solo come informazione, i programmi del PC (non fissati).
// Scrive INVENTARIO-COMPONENTI.json e INVENTARIO-COMPONENTI.md nella radice. `verifica` dice se lockfile o compose sono
// cambiati senza rigenerare l'inventario, se un'immagine è senza impronta e senza motivo scritto, o se un'impronta non è
// stata trovata nel registro (esce con 1; confronta solo testi del progetto, quindi va anche senza Docker e nel ramo GitHub).
// `registro` controlla nel registro pubblico che ogni impronta del compose si possa scaricare (solo lettura dei manifesti).
// Non è un parere legale. Uso, dalla radice: node tools/inventario-componenti.mjs scrivi|verifica|registro
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RADICE = join(dirname(fileURLToPath(import.meta.url)), '..');
export const FILE = {
  compose: 'backend/infra/compose.yaml',
  pannello: 'frontend/ishtar-lab/assets',
  json: 'INVENTARIO-COMPONENTI.json',
  md: 'INVENTARIO-COMPONENTI.md',
};
export const LOCKFILE = [
  { id: 'server', nome: 'Server dei dati (Medusa e Mercur)', lock: 'backend/piattaforma/bun.lock', moduli: 'backend/piattaforma/node_modules', obbligatorio: true },
  { id: 'chat-sito', nome: 'Widget della chat del sito', lock: 'chat-sito/widget/bun.lock', moduli: 'chat-sito/widget/node_modules', build: 'chat-sito/widget/dist/ishtar-chat.js' },
];

/** Impronta di un testo senza i ritorni a capo di Windows: la stessa sul PC e nel ramo GitHub. */
export const impronta = testo => createHash('sha256').update(String(testo).replace(/\r\n/g, '\n')).digest('hex');

/** Librerie dentro i file recuperati del pannello, cercate nel codice minificato il 25/12/2026 (stringhe `version`). */
export const INCLUSI = [
  { nome: 'React e React DOM', versione: '19.3.0', dove: 'assets/index-*.js e kit', licenza: 'MIT' },
  { nome: 'GSAP', versione: '3.15.0', dove: 'kit', licenza: 'licenza GSAP «Standard No Charge», non MIT: condizioni da leggere sul sito di GSAP' },
  { nome: 'Urbanist (carattere)', versione: 'v18', dove: 'Google Fonts, richiamato da index.html', licenza: 'OFL-1.1 come dichiara il pacchetto @fontsource-variable/urbanist del server dei dati; l’avviso del file di Google Fonts è ancora da recuperare (THIRD_PARTY_NOTICES.md)' },
];

/**
 * Immagini lasciate apposta senza impronta, con il motivo (OPS-07). Una immagine senza impronta e senza motivo fa fallire `verifica`.
 * Vuoto dal 26/12/2026: anche Postgres ha l'impronta (17.12 su Alpine 3.24, scelta del titolare; prima era qui, senza impronta,
 * perché la 17.11 in uso era sparita dal registro).
 */
export const ECCEZIONI = {};

/** Licenze che non chiedono altro che l'avviso: tutto il resto finisce fra quelle da guardare. */
const SEMPLICI = new Set(['MIT', 'MIT-0', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', '0BSD', 'Unlicense', 'CC0-1.0', 'BlueOak-1.0.0', 'Python-2.0', 'CC-BY-4.0', 'Zlib', 'WTFPL']);
/** Semplice: almeno un'alternativa (OR) fatta solo di licenze dell'elenco; con AND servono tutte. */
export function semplice(licenza) {
  const s = String(licenza ?? '').replace(/[()]/g, ' ').trim();
  return Boolean(s) && s.split(/\s+OR\s+/).some(alt => alt.split(/\s+AND\s+/).every(x => SEMPLICI.has(x.trim())));
}

/** bun.lock è JSON con le virgole finali: → [{ chiave, nome, versione, sistema }], senza i pacchetti del progetto (workspace).
 *  `sistema` ("aix/ppc64") c'è per i pacchetti fatti per un solo sistema operativo o processore. */
export function pacchettiDaLock(testo) {
  const dati = JSON.parse(String(testo).replace(/,(\s*[}\]])/g, '$1'));
  return Object.entries(dati.packages ?? {}).flatMap(([chiave, voce]) => {
    const id = String(voce?.[0] ?? ''), at = id.lastIndexOf('@');
    if (at <= 0) return [];
    const nome = id.slice(0, at), versione = id.slice(at + 1), meta = voce.find(x => x && typeof x === 'object' && !Array.isArray(x)) ?? {};
    const sistema = meta.os || meta.cpu ? [meta.os, meta.cpu].flat().filter(Boolean).join('/') : null;
    return versione.startsWith('workspace:') ? [] : [{ chiave, nome, versione, sistema }];
  }).sort((a, b) => a.chiave.localeCompare(b.chiave));
}

/** «@a/b/c/@d/e» → node_modules/@a/b/node_modules/c/node_modules/@d/e: dove un installatore classico mette un pacchetto annidato. */
export function percorsoDaChiave(chiave) {
  const parti = chiave.split('/'), nomi = [];
  for (let i = 0; i < parti.length; i += 1) nomi.push(parti[i].startsWith('@') ? `${parti[i]}/${parti[++i]}` : parti[i]);
  return nomi.map(n => `node_modules/${n}`).join('/');
}

/** La licenza dichiarata in un package.json: stringa, { type } o un elenco. */
export function licenzaDi(manifesto) {
  const l = manifesto?.license ?? manifesto?.licenses;
  if (!l) return null;
  if (typeof l === 'string') return l.trim();
  if (Array.isArray(l)) return l.map(x => (typeof x === 'string' ? x : x?.type)).filter(Boolean).join(' OR ') || null;
  return typeof l?.type === 'string' ? l.type.trim() : null;
}

/** Riconosce le tre licenze più comuni dal testo del file; altrimenti null (meglio «da guardare» che una supposizione). */
export function licenzaDaTesto(testo) {
  const t = String(testo).replace(/\s+/g, ' ');
  if (/Permission is hereby granted, free of charge, to any person obtaining a copy/i.test(t)) return 'MIT';
  if (/Apache License,? Version 2\.0/i.test(t)) return 'Apache-2.0';
  if (/Permission to use, copy, modify, and\/or distribute this software for any purpose with or without fee is hereby granted/i.test(t)) return 'ISC';
  return null;
}

/** Le righe «nome versione (licenza)» che la build del widget scrive in testa al file (chat-sito/widget/costruisci.mjs). */
export function licenzeDallaBuild(testo) {
  const testa = String(testo).slice(0, String(testo).indexOf('*/') + 1 || 200000);
  return new Map([...testa.matchAll(/^(\S+) (\d[\w.+-]*) \(([^)\n]+)\)$/gm)].map(m => [`${m[1]}@${m[2]}`, m[3]]));
}

/** Le immagini del compose: servizio, riferimento, etichetta e impronta (null = etichetta mobile). */
export function immaginiDaCompose(testo) {
  const fuori = [];
  let servizio = null, dentro = false;
  for (const riga of String(testo).split(/\r?\n/)) {
    if (/^services:\s*$/.test(riga)) { dentro = true; continue; }
    if (/^\S/.test(riga)) dentro = false;
    if (!dentro) continue;
    const s = /^ {2}([\w-]+):\s*$/.exec(riga);
    if (s) { servizio = s[1]; continue; }
    const m = /^ {4}image:\s*(\S+)\s*$/.exec(riga);
    if (m && servizio) {
      const [nome, impronta = null] = m[1].split('@');
      const due = nome.lastIndexOf(':') > nome.lastIndexOf('/') ? nome.lastIndexOf(':') : -1;
      fuori.push({ servizio, riferimento: m[1], immagine: due < 0 ? nome : nome.slice(0, due), etichetta: due < 0 ? 'latest' : nome.slice(due + 1), impronta });
    }
  }
  return fuori;
}

/** Versione e licenza scritte nell'immagine locale (variabili *_VERSION ed etichette), senza scaricare nulla. */
function datiImmagine(riferimento) {
  const r = spawnSync('docker', ['image', 'inspect', riferimento, '--format', '{{json .Config}}'], { encoding: 'utf8', windowsHide: true });
  if (r.status) return { presente: false };
  const c = JSON.parse(r.stdout || '{}'), env = Object.fromEntries((c.Env ?? []).map(x => x.split(/=(.*)/s).slice(0, 2)));
  const etichette = c.Labels ?? {};
  return {
    presente: true,
    versione: env.PG_VERSION ?? env.REDIS_VERSION ?? etichette['org.opencontainers.image.version'] ?? null,
    licenza: etichette['org.opencontainers.image.licenses'] ?? etichette.license ?? null,
  };
}

/** Licenze delle immagini che non la scrivono nelle etichette, secondo la versione in uso. */
export const LICENZE_IMMAGINI = {
  postgres: () => 'PostgreSQL License',
  redis: v => {
    const [M, m] = String(v ?? '').split('.').map(Number);
    if (!Number.isFinite(M) || !Number.isFinite(m)) return 'da verificare (versione non letta)';
    if (M >= 8) return 'RSALv2, SSPLv1 o AGPLv3 (Redis dalla 8.0): da verificare per l’uso scelto';
    if (M === 7 && m >= 4) return 'RSALv2 o SSPLv1 (Redis dalla 7.4): da verificare per l’uso scelto';
    return 'BSD-3-Clause (Redis fino alla 7.2)';
  },
};

const comando = (programma, argomenti) => {
  const r = spawnSync(programma, argomenti, { encoding: 'utf8', windowsHide: true });
  return r.status === 0 ? r.stdout.trim() : null;
};

function pythonDegliStrumenti() {
  const uscita = comando('python', ['-c', 'import importlib.metadata as m, json\nd = m.metadata("Pillow")\nprint(json.dumps([d["Version"], d.get("License-Expression") or d.get("License") or ""]))']);
  const [versione, licenza] = uscita ? JSON.parse(uscita) : [null, null];
  return [{ nome: 'Pillow', uso: 'tools/analizza_materiali.py (solo strumento, non nel pannello né nel server)', versione: versione ?? 'non installato', licenza: licenza || 'da verificare' }];
}

/** I pacchetti di un lockfile con la licenza letta dove si può. */
function pacchettiDi(radice, gruppo) {
  const testo = readFileSync(join(radice, gruppo.lock), 'utf8');
  const moduli = join(radice, gruppo.moduli), installati = existsSync(moduli);
  // Bun con il linker isolato: ogni pacchetto sta in node_modules/.bun/<nome con + al posto di />@<versione>[+impronta]/.
  const bun = join(moduli, '.bun'), cartelle = existsSync(bun) ? readdirSync(bun) : [];
  const perPrefisso = new Map();
  for (const c of cartelle) { const p = c.replace(/^(@?[^@]+@[^+]+)\+.*$/, '$1'); if (!perPrefisso.has(p) || c === p) perPrefisso.set(p, c); }
  const build = !installati && gruppo.build && existsSync(join(radice, gruppo.build)) ? licenzeDallaBuild(readFileSync(join(radice, gruppo.build), 'utf8')) : null;
  const pacchetti = pacchettiDaLock(testo).map(p => {
    const voce = { gruppo: gruppo.id, nome: p.nome, versione: p.versione, licenza: null, fonte: null, chiave: p.chiave, ...(p.sistema ? { sistema: p.sistema } : {}) };
    if (build) {
      const l = build.get(`${p.nome}@${p.versione}`);
      return { ...voce, licenza: l ?? 'non letta (non è nella build)', fonte: l ? 'build' : null };
    }
    if (!installati) return { ...voce, licenza: 'non letta (pacchetti non installati)' };
    const c = perPrefisso.get(`${p.nome.replace('/', '+')}@${p.versione}`);
    const cartella = c ? join(bun, c, 'node_modules', p.nome) : join(radice, dirname(gruppo.moduli), percorsoDaChiave(p.chiave));
    if (!existsSync(join(cartella, 'package.json'))) return { ...voce, licenza: p.sistema ? 'non installato (per un altro sistema)' : 'non installato' };
    const dichiarata = licenzaDi(JSON.parse(readFileSync(join(cartella, 'package.json'), 'utf8')));
    if (dichiarata) return { ...voce, licenza: dichiarata, fonte: 'package.json' };
    const file = readdirSync(cartella).find(f => /^(licen[cs]e|copying)(\.(md|txt))?$/i.test(f));
    const dalTesto = file ? licenzaDaTesto(readFileSync(join(cartella, file), 'utf8')) : null;
    return { ...voce, licenza: dalTesto ?? (file ? 'non dichiarata (c’è un file di licenza da leggere)' : 'non dichiarata'), fonte: dalTesto ? 'file di licenza' : null };
  });
  return { fonte: { file: gruppo.lock, impronta: impronta(testo) }, pacchetti, licenzeLette: installati || Boolean(build) };
}

/** Il conto completo. */
export function raccogli(radice = RADICE) {
  const compose = readFileSync(join(radice, FILE.compose), 'utf8');
  const gruppi = LOCKFILE.filter(g => g.obbligatorio || existsSync(join(radice, g.lock))).map(g => ({ g, ...pacchettiDi(radice, g) }));
  const immagini = immaginiDaCompose(compose).map(i => {
    const d = datiImmagine(i.riferimento);
    const versione = d.versione ?? (/^v?\d+\.\d+/.test(i.etichetta) ? i.etichetta : null);
    return { ...i, fissata: Boolean(i.impronta), eccezione: i.impronta ? null : ECCEZIONI[i.servizio] ?? null, versione, licenza: d.licenza ?? LICENZE_IMMAGINI[i.immagine]?.(versione) ?? 'da verificare', presente: d.presente };
  });
  return {
    fonti: { compose: { file: FILE.compose, impronta: impronta(compose) }, ...Object.fromEntries(gruppi.map(x => [x.g.id, x.fonte])) },
    immagini,
    npm: gruppi.flatMap(x => x.pacchetti),
    licenzeLette: Object.fromEntries(gruppi.map(x => [x.g.id, x.licenzeLette])),
    pannello: { file: readdirSync(join(radice, FILE.pannello)).sort(), inclusi: INCLUSI },
    strumenti: pythonDegliStrumenti(),
  };
}

/** Programmi del PC, solo come informazione: non sono fissati e non entrano nel confronto. */
export function programmi() {
  return {
    node: process.version.replace(/^v/, ''),
    bun: comando('bun', ['--version']),
    python: (comando('python', ['--version']) ?? '').replace(/^Python /, '') || null,
    docker: comando('docker', ['version', '--format', '{{.Server.Version}}']),
  };
}

/** I problemi dell'inventario salvato rispetto ai file di adesso: vuoto se è in pari. Legge solo testi del progetto
 *  (lockfile e compose), mai Docker, così dà lo stesso esito su questo PC, su un altro e nel ramo GitHub. */
export function problemi(salvato, radice = RADICE) {
  if (!salvato) return ['inventario assente'];
  const fuori = [];
  for (const g of LOCKFILE) {
    if (!existsSync(join(radice, g.lock))) { if (g.obbligatorio) fuori.push(`manca ${g.lock}`); continue; }
    if (salvato.fonti?.[g.id]?.impronta !== impronta(readFileSync(join(radice, g.lock), 'utf8'))) fuori.push(`${g.lock} cambiato`);
  }
  const compose = readFileSync(join(radice, FILE.compose), 'utf8');
  if (salvato.fonti?.compose?.impronta !== impronta(compose)) fuori.push(`${FILE.compose} cambiato`);
  for (const i of immaginiDaCompose(compose)) {
    const prima = (salvato.immagini ?? []).find(x => x.servizio === i.servizio);
    if (prima?.riferimento !== i.riferimento) fuori.push(`immagine di ${i.servizio} cambiata`);
    if (!i.impronta && !ECCEZIONI[i.servizio]) fuori.push(`immagine di ${i.servizio} senza impronta e senza motivo scritto`);
    if (i.impronta && prima?.registro?.trovata !== true) fuori.push(`impronta di ${i.servizio} ${prima?.registro ? 'non trovata' : 'non ancora controllata'} nel registro (node tools/inventario-componenti.mjs registro)`);
  }
  return fuori;
}

/** Controlla nel registro pubblico che l'impronta si possa scaricare: legge solo il manifesto, non scarica l'immagine. */
export function nelRegistro(i) {
  const r = spawnSync('docker', ['buildx', 'imagetools', 'inspect', `${i.immagine}@${i.impronta}`], { encoding: 'utf8', windowsHide: true, timeout: 120000 });
  return { data: new Date().toISOString().slice(0, 10), trovata: r.status === 0 };
}

async function versioneMailpit() {
  try { return (await (await fetch('http://127.0.0.1:58730/api/v1/info', { signal: AbortSignal.timeout(4000) })).json()).Version ?? null; } catch { return null; }
}

export function riassunto(inv, data) {
  const riga = celle => `| ${celle.join(' | ')} |`;
  const gruppo = g => {
    const lista = inv.npm.filter(p => p.gruppo === g.id);
    if (!lista.length) return [];
    const conti = new Map();
    for (const p of lista) conti.set(p.licenza, (conti.get(p.licenza) ?? 0) + 1);
    const ALTRO = 'non installato (per un altro sistema)';
    const daGuardare = lista.filter(p => !semplice(p.licenza) && p.licenza !== ALTRO);
    const altriSistemi = lista.filter(p => p.licenza === ALTRO).length;
    return [
      `## ${g.nome}: ${lista.length} pacchetti (\`${g.lock}\`)`,
      '',
      riga(['Licenza dichiarata', 'Pacchetti']),
      riga(['---', '---:']),
      ...[...conti].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([l, n]) => riga([l, String(n)])),
      '',
      ...(altriSistemi ? [`${altriSistemi} sono fatti per altri sistemi operativi o processori: bun non li installa su questo PC, quindi la licenza non si legge qui.`, ''] : []),
      `Da guardare prima di distribuire (${daGuardare.length}: licenze con obblighi in più, rimandi a un file o licenza non dichiarata):`,
      '',
      ...(daGuardare.length ? daGuardare.map(p => `- ${p.nome} ${p.versione}: ${p.licenza}`) : ['- nessuno']),
      '',
    ];
  };
  const pc = inv.programmi ?? {};
  return [
    '# Inventario dei componenti',
    '',
    `Generato il ${data} da \`node tools/inventario-componenti.mjs scrivi\`; \`node tools/inventario-componenti.mjs verifica\` dice se lockfile o compose sono cambiati da allora, se un'immagine è senza impronta e senza motivo scritto o se un'impronta non è stata trovata nel registro (lo controlla anche \`verifiche/inventario-componenti.test.mjs\`; il controllo nel registro si rifà con \`registro\`). Elenco completo in \`${FILE.json}\`. Dice che cosa c'è e che licenza dichiara ogni pezzo: non è un parere legale (vedi THIRD_PARTY_NOTICES.md e LICENSING-SCOPE.md). Come aggiornare un'immagine e tornare indietro: \`backend/infra/AGGIORNARE-I-SERVIZI.md\`.`,
    '',
    '## Immagini Docker dei servizi (`backend/infra/compose.yaml`)',
    '',
    riga(['Servizio', 'Immagine', 'Versione', 'Impronta', 'Licenza dichiarata']),
    riga(['---', '---', '---', '---', '---']),
    ...inv.immagini.map(i => riga([i.servizio, `${i.immagine}:${i.etichetta}`, i.versione ?? '—', i.impronta ? `\`${i.impronta.slice(0, 19)}…\` ${i.registro ? (i.registro.trovata ? `(nel registro il ${i.registro.data})` : `(**non trovata nel registro** il ${i.registro.data})`) : '(registro non controllato)'}` : '**etichetta mobile** (vedi sotto)', i.licenza])),
    '',
    ...inv.immagini.filter(i => !i.impronta).map(i => `Senza impronta, ${i.servizio}: ${i.eccezione ?? '**nessun motivo scritto**'}`),
    '',
    'Ogni immagine contiene anche un sistema di base (per esempio Alpine) con pacchetti e licenze propri.',
    '',
    ...LOCKFILE.flatMap(gruppo),
    'I pacchetti di Medusa che dicono «SEE LICENSE IN LICENSE» rimandano al file di licenza del pacchetto, che distingue la parte MIT dai materiali Enterprise: vedi THIRD_PARTY_NOTICES.md.',
    '',
    '## Pannello recuperato',
    '',
    `${inv.pannello.file.length} file in \`${FILE.pannello}\`: i bundle compilati del pannello originale, modificati solo con tools/modifica-bundle.mjs. Diritti sul pannello: avviso originale in testa a index.html, stato in THIRD_PARTY_NOTICES.md. Librerie che contengono:`,
    '',
    ...inv.pannello.inclusi.map(x => `- ${x.nome} ${x.versione} (${x.dove}): ${x.licenza}`),
    '',
    'I moduli aggiunti (frontend/ishtar-lab/moduli, catalogo, connettori, chat) sono JavaScript senza dipendenze esterne.',
    '',
    '## Strumenti e programmi del PC',
    '',
    ...inv.strumenti.map(x => `- ${x.nome} ${x.versione}, ${x.uso}: ${x.licenza}`),
    '- Server del pannello e ponte (avvia_pannello.py, catalog_bridge.py): solo la libreria standard di Python.',
    `- Rilevati il ${data}, non fissati (si aggiornano col PC): Node ${pc.node ?? '—'}, bun ${pc.bun ?? '—'}, Python ${pc.python ?? '—'}, Docker ${pc.docker ?? '—'}.`,
    '',
  ].join('\n');
}

async function main() {
  const scelto = process.argv[2];
  if (!['scrivi', 'verifica', 'registro'].includes(scelto)) { console.error('Uso: node tools/inventario-componenti.mjs scrivi|verifica|registro'); process.exit(2); }
  const file = join(RADICE, FILE.json);
  const salvato = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
  if (scelto === 'verifica') {
    const fuori = problemi(salvato);
    if (fuori.length) { console.error(`Inventario da rigenerare o da completare: ${fuori.join('; ')}`); process.exit(1); }
    console.log(`Inventario in pari: ${salvato.npm.length} pacchetti, ${salvato.immagini.length} immagini (${salvato.immagini.filter(i => i.impronta).length} con impronta trovata nel registro, ${salvato.immagini.filter(i => !i.impronta).length} senza impronta con il motivo scritto).`);
    return;
  }
  if (scelto === 'registro') {
    if (!salvato) { console.error('Prima: node tools/inventario-componenti.mjs scrivi'); process.exit(1); }
    for (const i of salvato.immagini.filter(x => x.impronta)) { i.registro = nelRegistro(i); console.log(`${i.registro.trovata ? 'trovata' : 'NON trovata'} nel registro: ${i.immagine}@${i.impronta.slice(0, 19)}…`); }
    writeFileSync(file, `${JSON.stringify(salvato, null, 1)}\n`);
    writeFileSync(join(RADICE, FILE.md), riassunto(salvato, salvato.generato_il));
    process.exit(salvato.immagini.some(i => i.registro && !i.registro.trovata) ? 1 : 0);
  }
  const nuovo = raccogli();
  if (!nuovo.licenzeLette.server) { console.error('Servono i pacchetti installati del server (backend/piattaforma/node_modules) per leggere le licenze.'); process.exit(1); }
  for (const i of nuovo.immagini) {
    const prima = salvato?.immagini?.find(x => x.riferimento === i.riferimento && x.registro);
    if (i.impronta && prima) i.registro = prima.registro;
    if (!i.versione && i.immagine === 'axllent/mailpit') i.versione = await versioneMailpit();
  }
  const data = new Date().toISOString().slice(0, 10);
  const completo = { generato_il: data, ...nuovo, programmi: programmi() };
  writeFileSync(file, `${JSON.stringify(completo, null, 1)}\n`);
  writeFileSync(join(RADICE, FILE.md), riassunto(completo, data));
  const daControllare = nuovo.immagini.filter(i => i.impronta && !i.registro).map(i => i.servizio);
  console.log(`Inventario scritto: ${nuovo.npm.length} pacchetti, ${nuovo.immagini.length} immagini${daControllare.length ? ` (impronte da controllare nel registro: ${daControllare.join(', ')}; node tools/inventario-componenti.mjs registro)` : ''}, ${nuovo.pannello.file.length} file del pannello.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
