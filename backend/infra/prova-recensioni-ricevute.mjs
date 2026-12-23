// Prova dal vivo (ticket 23) di due funzioni nuove, passando dal ponte del pannello come fa il browser:
// 1) recensione: avviso «da approvare» e cancellazione definitiva; 2) spesa: file della ricevuta allegato, letto,
// sostituito e tolto, con il controllo che l'archivio non lo dia a chi non è collegato.
// Uso, dalla radice: node backend/infra/prova-recensioni-ricevute.mjs. Servono i servizi e il pannello accesi.
// Crea una recensione e una spesa sue e cancella solo quelle (anche se la prova si ferma a metà).
import { spawnSync } from 'node:child_process';
import { PORTE, RADICE } from './istanza.mjs';

const PONTE = `http://127.0.0.1:${PORTE.frontend}`;
const ARCHIVIO = `http://127.0.0.1:${PORTE.storage}/ishtar-lab-assets`;
const SEGNO = `Prova T23 ${Date.now()}`;
let errori = 0;
const esito = (bene, testo) => { console.log(`${bene ? 'OK ' : 'NO '} ${testo}`); if (!bene) errori++; };
async function chiama(metodo, percorso, corpo) {
  const r = await fetch(PONTE + percorso, { method: metodo, headers: { 'X-Ishtar-Local': '1', ...(corpo ? { 'Content-Type': 'application/json' } : {}) }, ...(corpo ? { body: JSON.stringify(corpo) } : {}) });
  const byte = Buffer.from(await r.arrayBuffer());
  let dati = null;
  try { dati = JSON.parse(byte.toString('utf8')); } catch { /* file */ }
  return { stato: r.status, tipo: r.headers.get('content-type'), byte, dati };
}
// Lettura diretta del database di questa copia (le credenziali restano nel contenitore). Solo record con un id nostro.
const sql = testo => {
  const r = spawnSync('docker', ['exec', '-i', 'ishtar-lab-redx-postgres-1', 'sh', '-c', 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -At -v ON_ERROR_STOP=1'], { input: testo, encoding: 'utf8', windowsHide: true, cwd: RADICE });
  if (r.status !== 0) throw Error(`database: ${r.stderr.slice(0, 200)}`);
  return r.stdout.trim();
};
const sicuro = id => { if (!/^[a-z]+_[A-Za-z0-9]+$/.test(id)) throw Error(`id inatteso: ${id}`); return id; };

let recensione = null, spesa = null;
try {
  console.log('-- Recensione');
  const prodotto = sicuro(sql('select id from product where deleted_at is null order by created_at limit 1;'));
  const nata = await chiama('POST', '/api/m/recensioni', { prodotto_id: prodotto, nome: 'Prova Ticket', voto: 4, testo: SEGNO, fonte: 'email' });
  recensione = nata.dati?.recensione?.id ?? null;
  esito(nata.stato === 201 && recensione, 'recensione di prova registrata, in attesa');
  const avvisi = async () => (await chiama('GET', '/api/m/avvisi')).dati?.avvisi ?? [];
  const avviso = (await avvisi()).find(a => a.chiave === `recensione:${recensione}`);
  esito(avviso?.titolo?.startsWith('New 4-star review from') && avviso.dettaglio === SEGNO && avviso.a === '/recensioni', `avviso nella campanella: ${avviso?.titolo ?? 'assente'}`);
  const via = await chiama('DELETE', `/api/m/recensioni/${sicuro(recensione)}`);
  esito(via.stato === 200 && via.dati?.eliminata === true, 'cancellazione definitiva accettata');
  esito(sql(`select count(*) from recensione where id='${recensione}';`) === '0', 'la riga non è più nel database, neanche come cancellata');
  esito(!(await avvisi()).some(a => a.chiave === `recensione:${recensione}`), 'l’avviso è sparito');
  esito((await chiama('DELETE', `/api/m/recensioni/${recensione}`)).stato === 404, 'una seconda cancellazione risponde 404');
  const voce = ((await chiama('GET', '/api/m/registro?limit=20')).dati?.voci ?? []).find(v => v.azione === 'Review deleted for good');
  esito(voce && !JSON.stringify(voce).includes(SEGNO), 'nel registro c’è la cancellazione, senza il testo');
  recensione = null;

  console.log('-- Ricevuta');
  const PDF = Buffer.from(`%PDF-1.4\n% ${SEGNO}\n%%EOF`);
  const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from(SEGNO)]);
  const creata = await chiama('POST', '/api/m/spese', { data: '2026-12-23', fornitore: SEGNO, categoria: 'altro', importo: 1.5, iva: null, ricevuta: false, nota: null });
  spesa = sicuro(creata.dati.spesa.id);
  esito(creata.stato === 201 && creata.dati.spesa.file === null, 'spesa di prova registrata, senza file');
  const P = `/api/m/spese/${spesa}/ricevuta`;
  const chiave = () => sql(`select coalesce(ricevuta_chiave,'') from spesa where id='${spesa}';`);
  const anonimo = async k => (await fetch(`${ARCHIVIO}/${k.split('/').map(encodeURIComponent).join('/')}`)).status;
  esito((await chiama('GET', P)).stato === 404, 'senza file la lettura risponde 404');
  const no = await chiama('POST', P, { nome: 'finta.pdf', contenuto: Buffer.from('<svg onload=alert(1)>').toString('base64') });
  esito(no.stato === 400 && /Only PDF/.test(no.dati?.message), 'un file che non è PDF o immagine viene rifiutato');
  const su = await chiama('POST', P, { nome: 'fattura prova.pdf', contenuto: PDF.toString('base64') });
  esito(su.stato === 200 && su.dati.spesa.ricevuta === true && su.dati.spesa.file?.nome === 'fattura prova.pdf' && su.dati.spesa.file.byte === PDF.length, 'PDF allegato, la spesa ha la ricevuta');
  const k1 = chiave();
  esito(k1.startsWith('ricevute/') && !JSON.stringify(su.dati).includes(k1), 'il file sta nella cartella riservata e la chiave non esce');
  const letto = await chiama('GET', P);
  esito(letto.stato === 200 && letto.tipo === 'application/pdf' && letto.byte.equals(PDF), 'riletto identico dal pannello');
  esito([401, 403].includes(await anonimo(k1)), `senza accesso l’archivio rifiuta la ricevuta (HTTP ${await anonimo(k1)})`);
  const foto = sql("select url from image where deleted_at is null and url like '%ishtar-lab-assets%' limit 1;");
  if (foto) esito((await fetch(foto)).status === 200, 'le foto dei prodotti restano leggibili');
  const cambio = await chiama('POST', `/api/m/spese/${spesa}`, { ricevuta: false });
  esito(cambio.stato === 400, 'con il file allegato la spunta non si toglie');
  // Un file grande passa dal ponte: 9 MB, sopra il limite di 1 MB degli altri moduli.
  const grande = Buffer.concat([PNG, Buffer.alloc(9 * 1024 * 1024, 7)]);
  const due = await chiama('POST', P, { nome: 'foto.png', contenuto: grande.toString('base64') });
  const k2 = chiave();
  esito(due.stato === 200 && due.dati.spesa.file?.tipo === 'image/png' && due.dati.spesa.file.byte === grande.length && k2 !== k1, 'sostituita con una foto da 9 MB');
  esito((await chiama('GET', P)).byte.equals(grande), 'la foto grande si rilegge identica');
  const elenco = () => spawnSync('docker', ['exec', 'ishtar-lab-redx-storage-1', 'ls', '/data/ishtar-lab-assets/ricevute'], { encoding: 'utf8', windowsHide: true }).stdout ?? '';
  esito(!elenco().includes(k1.split('/')[1]) && elenco().includes(k2.split('/')[1]), 'il file vecchio non è più nell’archivio');
  const troppo = await chiama('POST', P, { nome: 'x.png', contenuto: Buffer.concat([PNG, Buffer.alloc(10 * 1024 * 1024)]).toString('base64') });
  esito(troppo.stato === 400 && /too large/.test(troppo.dati?.message), 'oltre 10 MB viene rifiutato con il motivo');
  const tolta = await chiama('DELETE', P);
  esito(tolta.stato === 200 && tolta.dati.spesa.file === null && tolta.dati.spesa.ricevuta === false && !elenco().includes(k2.split('/')[1]), 'file tolto dall’archivio, la spesa torna senza ricevuta');
  // Ticket 24: eliminata la spesa, il suo file non resta nell'archivio; la riga resta come cancellata.
  await chiama('POST', P, { nome: 'ultima.pdf', contenuto: PDF.toString('base64') });
  const k3 = chiave();
  esito(elenco().includes(k3.split('/')[1]), 'ricevuta allegata di nuovo');
  esito((await chiama('DELETE', `/api/m/spese/${spesa}`)).stato === 200 && !elenco().includes(k3.split('/')[1]), 'spesa eliminata: il file della ricevuta non è più nell’archivio');
  esito(sql(`select count(*) from spesa where id='${spesa}' and deleted_at is not null;`) === '1' && (await chiama('GET', P)).stato === 404, 'la riga resta come cancellata e dal pannello non si apre');
  const voci = ((await chiama('GET', '/api/m/registro?limit=20')).dati?.voci ?? []).map(v => v.azione);
  esito(voci.includes('Receipt file attached') && voci.includes('Receipt file removed'), 'allegato e rimozione nel registro');
} catch (e) { esito(false, `prova interrotta: ${String(e.stack ?? e).slice(0, 300)}`); } finally {
  if (recensione) await chiama('DELETE', `/api/m/recensioni/${recensione}`);
  if (spesa) {
    await chiama('DELETE', `/api/m/spese/${spesa}/ricevuta`);
    await chiama('DELETE', `/api/m/spese/${spesa}`);
    sql(`delete from spesa where id='${sicuro(spesa)}' and fornitore='${SEGNO}';`);
    esito(sql(`select count(*) from spesa where id='${spesa}';`) === '0', 'spesa di prova tolta dal database');
  }
}
console.log(errori ? `ESITO: ${errori} controlli non superati` : 'ESITO: tutti superati');
process.exitCode = errori ? 1 : 0;
