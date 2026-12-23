// Prova dal vivo del minimo d'ordine dei codici sconto (cassa, bozza, modifica di una bozza, carrello) dentro Medusa.
// Uso, dalla radice: node backend/infra/prova-minimo-sconto.mjs. Servono i servizi accesi. Crea dati di prova e cancella
// solo quelli; prima: python tools/backup_ishtar.py crea. Da rifare dopo un aggiornamento di Medusa.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { RADICE, verificaIsolamento } from './istanza.mjs';

const api = path.join(RADICE, 'piattaforma', 'packages', 'api');
const medusa = path.join(api, 'node_modules', '@medusajs', 'cli', 'cli.js');
const r = spawnSync(process.execPath, [medusa, 'exec', './src/scripts/prova-minimo-sconto.ts'], { cwd: api, env: { ...process.env, ...verificaIsolamento() }, encoding: 'utf8', windowsHide: true });
const righe = `${r.stdout}\n${r.stderr}`.split(/\r?\n/).filter(x => /^(OK |NO |-- |ESITO)|rror/.test(x));
console.log(righe.join('\n'));
process.exitCode = righe.some(x => x.startsWith('ESITO: tutti')) ? 0 : 1;
