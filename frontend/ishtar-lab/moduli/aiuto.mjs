// Aiuto (ticket 21, 23/12/2026): argomenti, domande frequenti, ricerca e stato dei servizi. Nessun DOM: i componenti sono in
// moduli/aiuto.js, il disegno della pagina resta nel bundle `help` (tools/bundle-t21.mjs).
//
// Le risposte dicono cosa fa davvero questo pannello, non cosa farebbe con servizi non collegati: niente etichette spedite
// da sole, niente soldi rimandati sulla carta. Se cambia una pagina, qui si aggiorna la risposta che la cita.
import { t } from '../lingua/lingua.mjs';

/** Argomenti: `riquadro: false` = resta fuori dai riquadri (le sue domande si vedono nell'elenco intero). */
export const ARGOMENTI = [
  { id: 'ordini', titolo: t('Ordini e resi'), nota: t('Preparare, spedire, riprendere'), icona: 'receipt' },
  { id: 'prodotti', titolo: t('Prodotti e scorte'), nota: t('Soglie e merce in arrivo'), icona: 'box' },
  { id: 'cassa', titolo: t('Cassa'), nota: t('Vendere al banco'), icona: 'store' },
  { id: 'ingrosso', titolo: t('Ingrosso'), nota: t('Far avanzare le trattative'), icona: 'truck' },
  { id: 'soldi', titolo: t('Soldi'), nota: t('Saldo di cassa e fatture'), icona: 'wallet' },
  { id: 'sconti', titolo: t('Sconti'), nota: t('Scadenze e risultati'), icona: 'percent' },
  { id: 'clienti', titolo: t('Clienti e messaggi'), nota: t('Rispondere e moderare'), icona: 'chat' },
  { id: 'app', titolo: t('App'), nota: t('Accessi e importazioni'), icona: 'puzzle' },
  { id: 'pannello', titolo: t('Pannello'), nota: t('Tema e lingua'), icona: 'gear', riquadro: false },
];
export const RIQUADRI = ARGOMENTI.filter(a => a.riquadro !== false);
const nomi = new Map(ARGOMENTI.map(a => [a.id, a.titolo]));
export const nomeArgomento = id => nomi.get(id) ?? '';

/** {argomento, topic (nome sull'etichetta), t (domanda), a (risposta)}: `t` e `a` sono i nomi che usa il bundle. */
export const DOMANDE = [
  ['ordini', t('Come preparo e spedisco più ordini insieme?'),
    t('In Ordini scegli il filtro Da preparare, spunta gli ordini e premi Avanza: passano a Preparati. Premilo di nuovo quando li consegni al corriere. In Preparazione fai lo stesso trascinando le schede.')],
  ['ordini', t('Un cliente vuole fare un reso'),
    t('Apri Ordini › Resi e premi Avvia un reso. Il reso passa da richiesto ad approvato, ricevuto e rimborsato: quando lo segni ricevuto scegli se il pezzo torna in vendita o va scartato. L’etichetta per il corriere va mandata a parte.')],
  ['ordini', t('Posso rendere qualcosa venduto alla cassa?'),
    t('Sì. Apri la vendita in Ordini e premi Rimborsa, oppure parti da Ordini › Resi: al banco il pezzo è già in mano tua, quindi il reso nasce ricevuto. Scegli se torna in vendita, poi conferma il rimborso e ridai i contanti o usa il lettore di carte. Una vendita con un reso non si può più annullare.')],
  ['ordini', t('Il rimborso rimanda davvero i soldi al cliente?'),
    t('No, per ora lo registra sull’ordine e nei conti. Finché non è collegato un servizio di pagamento, i soldi li restituisci tu dal terminale, dalla banca o in contanti.')],
  ['prodotti', t('Quando un prodotto è «quasi finito»?'),
    t('Quando i pezzi sono al punto di riordino o sotto. Il punto di riordino si cambia nella scheda del prodotto; il numero accanto a Prodotti nel menu conta quelli in vendita da riordinare.')],
  ['prodotti', t('A cosa serve Riordina?'),
    t('Segna i pezzi come in arrivo, senza mandare un ordine al fornitore. Quando la merce arriva premi Ricevi in Prodotti › Inventario e i pezzi entrano nelle scorte.')],
  ['cassa', t('La cassa accetta i codici sconto?'),
    t('Sì: scrivi il codice sotto il carrello e premi Applica. Valgono i codici a percentuale e a importo; quelli di spedizione gratuita funzionano solo online.')],
  ['cassa', t('Come do il resto in contanti?'),
    t('Scegli Contanti, scrivi quanto ti hanno dato o tocca un importo rapido: il resto compare in verde prima di incassare.')],
  ['ingrosso', t('Come faccio avanzare una trattativa all’ingrosso?'),
    t('Trascina la scheda nella colonna successiva, usa il suo menu ⋯ oppure selezionala e premi le frecce della tastiera.')],
  ['soldi', t('Dove vedo quanto resta in cassa?'),
    t('In Finanze › Conto economico: incassi degli ordini meno rimborsi e spese, per mese, tre mesi o dodici mesi. Le spese le scrivi tu con Registra spesa. È un saldo di cassa, non un utile.')],
  ['soldi', t('Un rivenditore può pagare con fattura?'),
    t('Sì: in Fatture prepari la bozza, la segni inviata e poi pagata quando arrivano i soldi. È un registro interno dei crediti: non sostituisce la fattura elettronica.')],
  ['sconti', t('Un codice sconto può scadere da solo?'),
    t('Sì: quando lo crei puoi scegliere una durata e un limite di utilizzi. In Sconti › Codici vedi se è ancora attivo, quando scade e quanto ha portato.')],
  ['sconti', t('Come capisco se una campagna ha reso?'),
    t('Collega un codice alla campagna: la scheda conta gli ordini fatti con quel codice da quando parte alla fine dell’offerta e, se c’è un budget, quante volte è rientrato.')],
  ['clienti', t('Dove arrivano i messaggi dei clienti?'),
    t('In Chat, dopo aver collegato in App la chat del sito, Telegram o la casella email. La risposta parte dallo stesso canale da cui ha scritto il cliente.')],
  ['clienti', t('Posso togliere una recensione?'),
    t('Sì: in Clienti › Recensioni la nascondi, e puoi sempre ripubblicarla, oppure la elimini per sempre con il cestino, dopo una conferma. Il testo e il voto restano quelli del cliente.')],
  ['app', t('Se scollego un’app perdo i dati?'),
    t('No: si toglie solo l’accesso salvato. Prodotti, clienti, ordini e conversazioni già arrivati restano nel pannello.')],
  ['app', t('Posso portare qui i prodotti di un altro negozio online?'),
    t('Sì, da Shopify, WooCommerce o da un’API: collega il negozio in App e premi Importa. Prima vedi un’anteprima; nel negozio di partenza non cambia nulla e i prodotti nuovi entrano in bozza.')],
  ['pannello', t('Come passo al tema scuro o all’inglese?'),
    t('Con i pulsanti in alto a destra, oppure in Impostazioni › Aspetto. Valgono solo per il dispositivo che stai usando.')],
].map(([argomento, domanda, risposta], i) => ({ i, argomento, topic: nomeArgomento(argomento), t: domanda, a: risposta }));

const semplice = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'");
/** Domande da mostrare: tutte le parole cercate (in domanda, risposta o argomento, senza badare agli accenti) e l'argomento scelto. */
export function cercaDomande(testo, argomento = null, domande = DOMANDE) {
  const parole = semplice(testo).split(/\s+/).filter(Boolean);
  return domande.filter(d => (!argomento || d.argomento === argomento) && parole.every(p => semplice(`${d.topic} ${d.t} ${d.a}`).includes(p)));
}
/** Prima domanda di un argomento: si apre da sola quando si sceglie il riquadro. */
export const primaDi = argomento => DOMANDE.find(d => d.argomento === argomento)?.i ?? null;

// ─── Stato dei servizi ───
/** Lettura che passa dal ponte, dal server del negozio e dal database: se risponde, funzionano tutti e tre. */
export const PERCORSO_STATO = '/api/m/impostazioni';
/** `risposta` = {ok, status} della lettura, null se non è arrivata: 'attivo' | 'spento' | 'errore'. */
export const statoServizi = risposta => (!risposta || risposta.status === 502 || risposta.status === 503 || risposta.status === 504 ? 'spento' : risposta.ok ? 'attivo' : 'errore');

export const TESTI_AIUTO = {
  cerca: t('Prova «reso», «contanti» o «riordina»'),
  argomenti: t('Argomenti'),
  tutte: t('Mostra tutte'),
  conta: (n, argomento) => {
    const quante = n === 1 ? t('1 risposta') : t('{n} risposte', { n });
    return argomento ? `${quante} · ${nomeArgomento(argomento)}` : quante;
  },
  stato: {
    attivo: t('Server e database del negozio rispondono'),
    spento: t('Il server del negozio non risponde: i dati reali non si aggiornano'),
    errore: t('Il server del negozio risponde con un errore'),
  },
};
