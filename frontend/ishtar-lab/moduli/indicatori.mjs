// Come si contano i numeri del pannello (piani, ticket 07, voce ANA-01, 26/12/2026): per ricavi, ordini, valore medio,
// conversione e margine, che cosa contano, da dove vengono, in che valuta e in che fuso, che cosa lasciano fuori e quando si
// aggiornano. Sono le regole dei conti veri: moduli/vendite.mjs (Dashboard, Analisi › Vendite e Visite, anello di oggi del
// menu) e moduli/finanza.mjs (Finanze). verifiche/moduli-indicatori.test.mjs rifà su esempi ciò che ogni definizione dice e
// lo confronta con quei conti: se un conto cambia, il test lo dice e la definizione va riscritta.
// Aiuto le mostra come elenco unico (moduli/aiuto.js, Indicatori). Testi con t(): inglese in lingua/testi/moduli-conti.mjs.
import { t } from '../lingua/lingua.mjs';

/** Le sei cose che ogni definizione dice, nell'ordine in cui si leggono. */
export const CAMPI = [
  ['formula', t('Formula')], ['fonte', t('Fonte')], ['valuta', t('Valuta')],
  ['fuso', t('Fuso')], ['esclusioni', t('Esclusioni')], ['aggiornamento', t('Aggiornamento')],
];

// Uguali per tutti: valuta, fuso e aggiornamento non cambiano da un numero all'altro.
const VALUTA = t('Euro, la valuta del negozio (Impostazioni › Negozio). Gli importi si sommano in centesimi interi, senza conversioni.');
const FUSO = t('Giorni, settimane e mesi del calendario nel fuso delle Impostazioni (predefinito Europe/Rome), uguale nel pannello e nel server: «oggi» comincia alla mezzanotte del negozio, non a quella del computer. Fuori da questi cinque numeri fanno eccezione alcuni riepiloghi del server (riepilogo degli ordini, tasso di resi, vendite dei prodotti, campagne, segmenti dei clienti): contano durate, da adesso indietro di 30 o 90 volte 24 ore, o i giorni passati da una data.');
const AGGIORNAMENTO = t('Con «Dati reali» i dati si leggono dal database quando apri il pannello, e un elenco si rilegge dopo ogni salvataggio fatto qui che lo tocca. Non c’è una lettura a tempo: ciò che cambia altrove (un altro dispositivo, il negozio online) si vede riaprendo la pagina. In Dashboard e Analisi una riga sotto grafici e tabelle dice di quando sono i numeri, o che l’ultima lettura non è riuscita; in Finanze questa riga non c’è ancora. Nella demo sono i dati del browser.');

const comuni = { valuta: VALUTA, fuso: FUSO, aggiornamento: AGGIORNAMENTO };

export const INDICATORI = [
  {
    id: 'ricavi', nome: t('Ricavi'), pagine: t('Dashboard · Analisi'), dove: t('Dashboard, Analisi › Vendite, anello di oggi nel menu'), ...comuni,
    formula: t('Per ogni ordine il valore venduto meno quanto è stato rimborsato, mai sotto zero; poi la somma degli ordini con la data nel periodo, fino a adesso. Valore venduto: dal database il più alto fra il totale attuale e l’incassato; nella demo righe − sconto + spedizione. Il confronto è con il periodo prima della stessa lunghezza (per «oggi» lo stesso giorno di una settimana prima), tagliato alla stessa ora.'),
    fonte: t('Ordini e resi: dal database con «Dati reali», dal browser nella demo. Nella demo i mesi prima dell’orologio non hanno ordini: sono stimati dai totali mensili dei canali, e la pagina lo dice.'),
    esclusioni: t('Ordini annullati, ordini con la data dopo adesso, spese e costo della merce. Contano tutti e tre i canali (online, banco, ingrosso); nella Dashboard puoi spegnerne qualcuno. In Finanze i soldi contano nel giorno del pagamento e del rimborso, quindi il totale può essere diverso (vedi Margine).'),
  },
  {
    id: 'ordini', nome: t('Ordini'), pagine: t('Dashboard · Analisi'), dove: t('Dashboard, Analisi › Vendite'), ...comuni,
    formula: t('Quanti ordini hanno la data nel periodo, fino a adesso: uno per ordine, di qualunque canale. Gli ordini di oggi si confrontano con lo stesso giorno di una settimana prima, alla stessa ora.'),
    fonte: t('Ordini: dal database con «Dati reali», dal browser nella demo. Nella demo i mesi prima dell’orologio hanno un numero stimato con lo scontrino medio.'),
    esclusioni: t('Ordini annullati e ordini con la data dopo adesso. Un ordine rimborsato resta contato: il rimborso toglie solo dai ricavi.'),
  },
  {
    id: 'medio', nome: t('Valore medio'), pagine: t('Dashboard · Analisi'), dove: t('Dashboard, Analisi › Vendite'), ...comuni,
    formula: t('Ricavi del periodo diviso il numero di ordini dello stesso periodo. Senza ordini vale 0 e non si confronta.'),
    fonte: t('Gli stessi ordini e resi di Ricavi e Ordini.'),
    esclusioni: t('Le stesse di Ricavi e Ordini: un ordine rimborsato del tutto conta come un ordine da 0 €.'),
  },
  {
    id: 'conversione', nome: t('Conversione'), pagine: t('Dashboard · Analisi'), dove: t('Dashboard, Analisi › Visite'), ...comuni,
    formula: t('Ordini del negozio online nel periodo diviso le visite del negozio online nello stesso periodo.'),
    fonte: t('Nella demo visite simulate dal pannello. Con «Dati reali» le visite non sono misurate, perché non è collegato un servizio di statistiche: il riquadro dice «Visite non misurate» e la conversione non si calcola.'),
    esclusioni: t('Ordini del banco e all’ingrosso (non passano dal sito), ordini annullati e ordini con la data dopo adesso.'),
  },
  {
    id: 'margine', nome: t('Margine'), pagine: t('Finanze'), dove: t('Finanze'), ...comuni,
    formula: t('Saldo diviso incassi trattenuti, solo quando sono tutti e due sopra zero. Incassato = pagamenti ricevuti; incassi trattenuti = incassato − rimborsi; saldo = incassi trattenuti − spese. Pagamenti e rimborsi contano nel giorno in cui sono avvenuti, le spese nel giorno scritto sulla spesa. È un margine di cassa, non un utile.'),
    fonte: t('Pagamenti e rimborsi degli ordini dal database (anche di ordini annullati dopo un pagamento) e spese registrate in Finanze. Nella demo: ordini pagati, nel giorno dell’ordine, e resi rimborsati.'),
    esclusioni: t('Ordini ancora da incassare e costo d’acquisto dei prodotti: la merce comprata entra fra le spese quando la registri, e il costo del venduto stimato dal catalogo si vede a parte, solo come informazione. In Prodotti la colonna Margine è un’altra cosa: 1 − costo / prezzo del singolo prodotto.'),
  },
];

export const TESTI_INDICATORI = {
  dove: t('Dove'),
  titolo: t('Come si contano i numeri'),
  sotto: t('Ricavi, ordini, valore medio, conversione e margine: formula, fonte, valuta, fuso, esclusioni e aggiornamento.'),
};
