// Stato dei servizi (OPS-10, ticket 07): le righe del riquadro «Stato del server» in Impostazioni › Dati e dell'elenco in Aiuto,
// dalla risposta di /api/m/impostazioni/salute (server: admin/impostazioni/salute). Il server manda stati, motivi fissi e
// numeri; le frasi nascono qui, nelle due lingue. Nessun DOM: i componenti sono in moduli/salute.js.
//
// Che il server stesso e il ponte rispondano lo dice la pillola di Aiuto (aiuto.mjs, PERCORSO_STATO): questa lettura passa
// di lì e non può segnalare la propria fine.
import { t, numero, ora } from '../lingua/lingua.mjs';
import { dalServer } from '../lingua/server.mjs';

export const PERCORSO_SALUTE = '/api/m/impostazioni/salute';
/** Gli stessi limiti del server (controlli.ts, LIMITI_SOGLIE): il modulo li controlla prima di inviare. */
export const LIMITI = { spazio_gb: [0.5, 100000], coda: [1, 1000000] };

export const TONI = { ok: 'good', attenzione: 'warn', errore: 'bad', non_misurato: 'plain' };

export const TESTI_SALUTE = {
  titolo: t('Stato del server'),
  sotto: t('Database, archivio dei file, lavori in sottofondo e spazio su disco, letti adesso dal server dei dati.'),
  sottoDemo: t('Con «Dati reali» qui vedi lo stato di database, archivio dei file, lavori in sottofondo e spazio su disco, e scegli quando avvisarti.'),
  inLettura: t('Controllo dei servizi…'),
  soglie: t('Quando avvisare'),
  soglieNota: t('Gli avvisi arrivano nella campanella di chi tiene acceso «Stato del server» in Impostazioni › Avvisi. Email e Telegram non sono collegati.'),
  spazio: t('Spazio libero minimo (GB)'),
  spazioNota: t('Sul disco del computer dove gira il server dei dati.'),
  coda: t('Lavori in attesa oltre cui avvisare'),
  codaNota: t('Lavori in sottofondo (email, eventi, flussi) non ancora partiti.'),
  salva: t('Salva le soglie'),
  salvate: t('Soglie salvate'),
  nonSalvate: motivo => t('Soglie non salvate: {motivo}', { motivo }),
  dettagli: t('Dettagli e soglie in Impostazioni › Dati'),
  nonRaggiungibile: t('il server dei dati non risponde'),
  senzaPermesso: t('il tuo ruolo non può vedere le impostazioni del server'),
  nonLetto: motivo => t('Stato non letto: {motivo}', { motivo }),
  stati: { ok: t('In ordine'), attenzione: t('Da guardare'), errore: t('Non funziona'), non_misurato: t('Non misurato') },
};

const NOMI = { database: t('Database'), archivio: t('Archivio dei file'), code: t('Lavori in sottofondo'), spazio: t('Spazio su disco') };
const MOTIVI = {
  non_risponde: t('Non risponde.'),
  contenitore_mancante: t('Risponde, ma il contenitore dei file non c’è: le foto non si salvano.'),
  accesso_rifiutato: t('Risponde, ma rifiuta le credenziali del server: le foto non si salvano.'),
  risposta_inattesa: t('Risponde con un errore.'),
  non_configurato: t('Non configurato in questo server.'),
  senza_redis: t('Non misurati: il server non usa Redis per i lavori in sottofondo.'),
  non_misurato: t('Non misurato: il sistema non ha dato lo spazio del disco.'),
};

const decimale = n => numero(n, { maximumFractionDigits: 1 });
const intero = n => numero(n, { maximumFractionDigits: 0 });
const somma = (code, campo) => (code || []).reduce((s, c) => s + (Number(c[campo]) || 0), 0);

function testoServizio(v, soglie = {}) {
  if (v.stato === 'errore' || v.stato === 'non_misurato') return MOTIVI[v.motivo] ?? MOTIVI.non_risponde;
  if (v.id === 'database') return t('Risponde · {mb} MB di dati', { mb: intero(v.dimensione_mb) });
  if (v.id === 'archivio') return t('Risponde: indirizzo, credenziali e contenitore dei file in ordine.');
  if (v.id === 'code') {
    const attesa = somma(v.code, 'in_attesa'), falliti = somma(v.code, 'falliti');
    const parti = [attesa ? t('{n} in attesa', { n: intero(attesa) }) : t('Nessuno in attesa')];
    if (v.stato === 'attenzione') parti.push(t('oltre la soglia di {n}', { n: intero(soglie.coda) }));
    // I non riusciti restano registrati per sempre: si dicono, senza farne un allarme (controlli.ts).
    if (falliti) parti.push(falliti === 1 ? t('1 non riuscito in passato') : t('{n} non riusciti in passato', { n: intero(falliti) }));
    return parti.join(' · ');
  }
  if (v.id === 'spazio') {
    const base = t('{libero} GB liberi su {totale} GB (disco {disco})', { libero: decimale(v.libero_gb), totale: decimale(v.totale_gb), disco: v.disco || '?' });
    return v.stato === 'attenzione' ? `${base} · ${t('sotto la soglia di {n} GB', { n: decimale(soglie.spazio_gb) })}` : base;
  }
  return '';
}

/** Una riga per servizio, nell'ordine del server: { id, nome, stato, tono, etichetta, testo }. */
export function righeSalute(salute) {
  return (salute?.servizi || []).map(v => ({
    id: v.id,
    nome: NOMI[v.id] ?? v.id,
    stato: v.stato,
    tono: TONI[v.stato] ?? 'plain',
    etichetta: TESTI_SALUTE.stati[v.stato] ?? v.stato,
    testo: testoServizio(v, salute.soglie),
  }));
}

export const testoControllo = salute => t('Controllato alle {ora}', { ora: ora(Date.parse(salute?.controllato_alle)) });

/** Il messaggio di una lettura o di un salvataggio non riusciti: `stato` 0 = nessuna risposta. */
export function motivoErrore(stato, messaggio) {
  if (!stato || stato === 502 || stato === 503 || stato === 504) return TESTI_SALUTE.nonRaggiungibile;
  if (stato === 401 || stato === 403) return TESTI_SALUTE.senzaPermesso;
  return messaggio ? dalServer(String(messaggio)) : t('errore {stato}', { stato });
}

const numeroScritto = v => {
  let s = String(v ?? '').trim().replace(/\s/g, '');
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, ''); // «1.000» o «1.000,5» all'italiana
  return Number(s.replace(',', '.'));
};

/** Campi del modulo → { soglie } da inviare, oppure { errore, campo }. Accetta la virgola dei decimali. */
export function soglieDaCampi(spazio, coda) {
  const s = numeroScritto(spazio), c = numeroScritto(coda);
  if (!String(spazio ?? '').trim() || !Number.isFinite(s) || s < LIMITI.spazio_gb[0] || s > LIMITI.spazio_gb[1])
    return { campo: 'spazio', errore: t('Scrivi uno spazio fra {min} e {max} GB.', { min: decimale(LIMITI.spazio_gb[0]), max: intero(LIMITI.spazio_gb[1]) }) };
  if (!String(coda ?? '').trim() || !Number.isInteger(c) || c < LIMITI.coda[0] || c > LIMITI.coda[1])
    return { campo: 'coda', errore: t('Scrivi un numero intero di lavori fra {min} e {max}.', { min: intero(LIMITI.coda[0]), max: intero(LIMITI.coda[1]) }) };
  return { soglie: { spazio_gb: s, coda: c } };
}

/** Il valore da mostrare nel campo: «5» o «2,5» in italiano. */
export const scriviSoglia = n => numero(n, { maximumFractionDigits: 1, useGrouping: false });
