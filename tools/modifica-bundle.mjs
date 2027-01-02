// Modifica dei bundle compilati del pannello (fasi 1, 2 e 4 del rifacimento, 21/12/2026; ticket 11 e 08, 22/12/2026;
// ticket 05, 13, 16, 17, 18, 19, 21 e 23, 23/12/2026). Uso, dalla radice di redx:
//   node tools/modifica-bundle.mjs prova [--finta]  → genera tools/prove-schermo/prova-fase1.js dal modello, con le
//                                                     modifiche dentro (--finta: pagine Finances/Invoices di prova)
//   node tools/modifica-bundle.mjs applica          → copia gli originali in backup/codice/ (se mancano) e riscrive i file
//   node tools/modifica-bundle.mjs verifica         → controlla che i file serviti siano originale + modifiche
//   node tools/modifica-bundle.mjs ripristina       → rimette gli originali
// Parte sempre dalla copia originale, così si può rilanciare. Legge e scrive in utf8 e non stampa mai il contenuto
// dei file (il kit contiene un indirizzo email).
import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODIFICHE as MODIFICHE_FASE1, DATA, applicaModifiche } from './bundle-fase1.mjs';
import { MODIFICHE_FASE2 } from './bundle-fase2.mjs';
import { MODIFICHE_FASE4 } from './bundle-fase4.mjs';
import { MODIFICHE_T11 } from './bundle-t11.mjs';
import { MODIFICHE_T08 } from './bundle-t08.mjs';
import { MODIFICHE_T05 } from './bundle-t05.mjs';
import { MODIFICHE_T13 } from './bundle-t13.mjs';
import { MODIFICHE_T16 } from './bundle-t16.mjs';
import { MODIFICHE_T17 } from './bundle-t17.mjs';
import { MODIFICHE_T18 } from './bundle-t18.mjs';
import { MODIFICHE_T19 } from './bundle-t19.mjs';
import { MODIFICHE_T21 } from './bundle-t21.mjs';
import { MODIFICHE_T23 } from './bundle-t23.mjs';
import { MODIFICHE_T24 } from './bundle-t24.mjs';
import { MODIFICHE_P01 } from './bundle-p01.mjs';
import { MODIFICHE_P02 } from './bundle-p02.mjs';
import { MODIFICHE_P05 } from './bundle-p05.mjs';
import { MODIFICHE_P06 } from './bundle-p06.mjs';
import { MODIFICHE_P07 } from './bundle-p07.mjs';
import { MODIFICHE_S01B } from './bundle-s01b.mjs';
import { MODIFICHE_S02 } from './bundle-s02.mjs';
import { MODIFICHE_P10A } from './bundle-p10a.mjs';

// Fase 1 (navigazione), fase 2 (lingue), fase 4 (clienti), ticket 11 (ordini), ticket 08 (layout), ticket 05 (bozze) e
// ticket 13 (grafici), ticket 16 (Dashboard), ticket 17 (Prodotti), ticket 18 (menu), ticket 19 (Sconti), ticket 21 (Impostazioni e Aiuto), ticket 23 (resi), ticket 24 (difetti generali), piani 01 (quadratura), 02 (prove a schermo), 05 (importazione), 06 (modifiche in blocco) e 07 (guardia GSAP) insieme, nell'ordine: per ogni file prima le coppie della fase 1, poi della
// 2, poi della 4, poi dei ticket 11, 08, 05, 13, 16, 17, 18, 19, 21, 23 e 24, poi dei piani 01, 02, 05, 06 e 07, infine S01b dei
// salvataggi (frasi di successo dopo la conferma del server, 27/12/2026) e S02 (numero di una vendita nuova, 30/12/2026), poi il
// piano 10a (consensi alle email, 31/12/2026).
const MODIFICHE = {};
for (const fonte of [MODIFICHE_FASE1, MODIFICHE_FASE2, MODIFICHE_FASE4, MODIFICHE_T11, MODIFICHE_T08, MODIFICHE_T05, MODIFICHE_T13, MODIFICHE_T16, MODIFICHE_T17, MODIFICHE_T18, MODIFICHE_T19, MODIFICHE_T21, MODIFICHE_T23, MODIFICHE_T24, MODIFICHE_P01, MODIFICHE_P02, MODIFICHE_P05, MODIFICHE_P06, MODIFICHE_P07, MODIFICHE_S01B, MODIFICHE_S02, MODIFICHE_P10A]) {
  for (const [nome, coppie] of Object.entries(fonte)) MODIFICHE[nome] = [...(MODIFICHE[nome] || []), ...coppie];
}

const RADICE = join(dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = join(RADICE, 'frontend', 'ishtar-lab', 'assets');
const BACKUP = join(RADICE, 'backup', 'codice');
const originale = nome => join(BACKUP, `${nome}.originale-${DATA}`);
const leggi = p => readFileSync(p, 'utf8');

function prova(finta) {
  const modello = leggi(join(RADICE, 'tools', 'prove-schermo', 'modello-fase1.js'));
  const segnaposto = '/*MODIFICHE*/';
  if (modello.split(segnaposto).length !== 2) throw new Error('modello: segnaposto assente o ripetuto');
  const dentro = `const MODIFICHE = ${JSON.stringify(MODIFICHE)};\n  const applicaModifiche = ${applicaModifiche.toString()};\n  const FINTA = ${finta};`;
  writeFileSync(join(RADICE, 'tools', 'prove-schermo', 'prova-fase1.js'), modello.replace(segnaposto, () => dentro), 'utf8');
  console.log(`prova-fase1.js generata (pagine ${finta ? 'finte' : 'vere'})`);
}

function applica() {
  for (const [nome, coppie] of Object.entries(MODIFICHE)) {
    const servito = join(ASSETS, nome);
    if (!existsSync(originale(nome))) {
      applicaModifiche(leggi(servito), coppie, `${nome} (servito)`); // il file servito deve essere ancora originale
      copyFileSync(servito, originale(nome));
      console.log(`${nome}: originale copiato in backup/codice/`);
    }
    const base = leggi(originale(nome));
    const nuovo = applicaModifiche(base, coppie, nome);
    writeFileSync(servito, nuovo, 'utf8');
    if (leggi(servito) !== nuovo) throw new Error(`${nome}: rilettura diversa`);
    console.log(`${nome}: ${coppie.length} modifiche, ${base.length} → ${nuovo.length} caratteri`);
  }
}

function verifica() {
  let ok = true;
  for (const [nome, coppie] of Object.entries(MODIFICHE)) {
    const uguale = leggi(join(ASSETS, nome)) === applicaModifiche(leggi(originale(nome)), coppie, nome);
    console.log(`${nome}: ${uguale ? 'ok' : 'DIVERSO'}`);
    ok &&= uguale;
  }
  if (!ok) process.exitCode = 1;
}

function ripristina() {
  for (const nome of Object.keys(MODIFICHE)) {
    copyFileSync(originale(nome), join(ASSETS, nome));
    console.log(`${nome}: originale rimesso`);
  }
}

const comando = process.argv[2];
if (comando === 'prova') prova(process.argv.includes('--finta'));
else if (comando === 'applica') applica();
else if (comando === 'verifica') verifica();
else if (comando === 'ripristina') ripristina();
else { console.error('comandi: prova [--finta] | applica | verifica | ripristina'); process.exitCode = 2; }
