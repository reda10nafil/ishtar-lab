// Prodotti (ticket 17, 23/12/2026): funzioni pure per Catalogo, Inventario e scheda del prodotto. Le usa moduli/prodotti.js;
// test in verifiche/moduli-prodotti.test.mjs. I venduti vengono sempre da `vendutiPerProdotto` di vendite.mjs.
//
// Regole:
// - Stato delle scorte (`livello`): lo dà il kit (esaurito a zero, basso al punto di riordino o sotto, altrimenti a posto),
//   passato da fuori, così badge, riquadri, filtri e barra contano allo stesso modo.
// - Urgenza: giacenza divisa per il punto di riordino, dal più basso. A parità (per esempio tutti a zero) prima chi vende
//   di più, poi il nome: l'ordine è sempre lo stesso.
// - Copertura: giorni interi che la giacenza dura al ritmo dei pezzi venduti negli ultimi 30 giorni. Senza vendite non c'è
//   un ritmo e non si scrive un numero.
// - Una giacenza sotto zero (ordini evasi oltre le scorte) vale zero nei totali: non toglie valore agli altri prodotti.
import { t, locale } from '../lingua/lingua.mjs';

export const GIORNI = 30;
const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
const scaffale = p => Math.max(0, num(p?.stock));
const collatore = () => new Intl.Collator(locale(), { sensitivity: 'base', numeric: true });
const pezziDi = (venduti, p) => venduti?.get(p.id)?.pezzi ?? 0;

/**
 * Filtro per stato: «correnti» sono gli attivi e le bozze, cioè tutto tranne gli archiviati. «da-confermare» (ticket 06
 * dei piani): i prodotti dimostrativi con prezzo o costo ancora da confermare, in qualunque stato.
 */
export const nelFiltro = (p, stato) => (stato === 'correnti' ? p.status !== 'archived'
  : stato === 'da-confermare' ? p.verifica?.prezzo?.vero === false || p.verifica?.costo?.vero === false
  : p.status === stato);

/** Elenco ordinato: 'venduti' (pezzi negli ultimi 30 giorni), 'prezzo' (dal più alto) o 'nome'. A parità resta l'ordine di partenza. */
export function ordinaProdotti(elenco, criterio, venduti) {
  const c = collatore();
  const confronto = {
    venduti: (a, b) => pezziDi(venduti, b) - pezziDi(venduti, a),
    prezzo: (a, b) => num(b.price) - num(a.price),
    nome: (a, b) => c.compare(a.name, b.name),
  }[criterio];
  return confronto ? [...elenco].sort(confronto) : [...elenco];
}

/** Prodotti dal più urgente: giacenza rispetto al punto di riordino, poi i più venduti, poi il nome. */
export function perUrgenza(elenco, venduti) {
  const c = collatore();
  const quota = p => num(p.stock) / (num(p.reorder) || 1);
  return [...elenco].sort((a, b) => quota(a) - quota(b) || pezziDi(venduti, b) - pezziDi(venduti, a) || c.compare(a.name, b.name) || String(a.id).localeCompare(String(b.id)));
}

/** Quanto dura la giacenza: {tipo: 'esaurito'} | {tipo: 'fermo'} (nessuna vendita) | {tipo: 'giorni', giorni}. */
export function copertura(p, pezzi, giorni = GIORNI) {
  if (!(num(p.stock) > 0)) return { tipo: 'esaurito' };
  if (!(pezzi > 0)) return { tipo: 'fermo' };
  return { tipo: 'giorni', giorni: Math.floor(num(p.stock) / (pezzi / giorni)) };
}

/** Un importo che conta come vero: con `soloVeri` (dati reali) non il prezzo o il costo dimostrativo non confermato (ticket 04). */
const importoVero = (p, voce, soloVeri) => !soloVeri || p?.verifica?.[voce]?.vero !== false;

/**
 * Riquadri dell'inventario: pezzi, prodotti, valore al costo e al prezzo di vendita, merce in arrivo, bassi, esauriti (dal
 * più urgente). Con `soloVeri` i valori lasciano fuori gli importi dimostrativi da confermare: `daConfermare` conta i
 * prodotti sugli scaffali che ne hanno, e un valore fatto solo di importi da confermare è null («—», mai 0).
 */
export function riquadriScorte(elenco, livello, venduti, { soloVeri = false } = {}) {
  const somma = f => elenco.reduce((s, p) => s + f(p), 0);
  const sugli = elenco.filter(p => scaffale(p) > 0);
  const daConfermare = soloVeri ? sugli.filter(p => !importoVero(p, 'prezzo', true) || !importoVero(p, 'costo', true)).length : 0;
  const valore = voce => {
    const contati = sugli.filter(p => importoVero(p, voce === 'price' ? 'prezzo' : 'costo', soloVeri));
    if (daConfermare && !contati.length) return null;
    return Math.round(contati.reduce((s, p) => s + scaffale(p) * num(p[voce]), 0) * 100) / 100;
  };
  return {
    prodotti: elenco.length,
    pezzi: somma(scaffale),
    costo: valore('cost'),
    vendita: valore('price'),
    daConfermare,
    inArrivo: somma(p => num(p.incoming)),
    bassi: elenco.filter(p => livello(p) === 'low').length,
    esauriti: perUrgenza(elenco.filter(p => livello(p) === 'out'), venduti).map(p => p.name),
  };
}

/** «Borsa, Cintura e altri 67»: i primi `quanti` nomi, poi il numero di quelli rimasti. */
export function nomiInBreve(nomi, quanti = 2) {
  if (!nomi.length) return '';
  const resto = nomi.length - quanti;
  const primi = nomi.slice(0, quanti).join(', ');
  if (resto <= 0) return primi;
  return resto === 1 ? t('{nomi} e un altro', { nomi: primi }) : t('{nomi} e altri {n}', { nomi: primi, n: resto });
}

/** Punto di riordino scritto a mano: intero da 0 a un milione, altrimenti null. */
export function leggiRiordino(testo) {
  const s = String(testo ?? '').trim();
  if (!/^\d{1,7}$/.test(s)) return null;
  const n = Number(s);
  return n <= 1_000_000 ? n : null;
}

/** Pezzi da riordinare: fino al doppio del punto di riordino, almeno uno. Lo usa anche la Dashboard. (Il minimo di 24 pezzi del
 *  pannello originale erano i lotti di una cereria: ticket 24.) */
export const daRiordinare = p => Math.max(1, num(p.reorder) * 2 - num(p.stock));

/** Recensioni pubblicate di un prodotto, dalla più recente, e la loro media (null se non ce ne sono). */
export function recensioniDelProdotto(recensioni, id) {
  const elenco = (Array.isArray(recensioni) ? recensioni : []).filter(r => r?.status === 'published' && String(r.product) === String(id)).sort((a, b) => num(b.t) - num(a.t));
  return { elenco, media: elenco.length ? Math.round((elenco.reduce((s, r) => s + num(r.rating), 0) / elenco.length) * 10) / 10 : null };
}

/** Pezzi in magazzino dei prodotti di una collezione. */
export const pezziInMagazzino = prodotti => prodotti.reduce((s, p) => s + scaffale(p), 0);

const giorni = n => (n === 1 ? t('{n} giorno', { n }) : t('{n} giorni', { n }));

export const TESTI = {
  sottotitolo: (articoli, inVendita) => (articoli === 1 ? t('1 articolo · {v} in vendita · catalogo Ishtar Lab', { v: inVendita }) : t('{n} articoli · {v} in vendita · catalogo Ishtar Lab', { n: articoli, v: inVendita })),
  // Catalogo
  attiviEBozze: t('Attivi e bozze'),
  prezziDaConfermare: t('Prezzi da confermare'),
  // Selezione per le modifiche in blocco (ticket 06 dei piani)
  selezionati: n => (n === 1 ? t('1 selezionato') : t('{n} selezionati', { n })),
  nonMostrati: n => (n === 1 ? t('1 non mostrato con questi filtri') : t('{n} non mostrati con questi filtri', { n })),
  modificaInBlocco: t('Modifica in blocco'),
  confermaPrezzi: n => t('Conferma prezzi ({n})', { n }),
  annullaSelezione: t('Annulla selezione'),
  selezionaMostrati: t('Seleziona tutti i prodotti mostrati'),
  seleziona: nome => t('Seleziona {nome}', { nome }),
  prodottiSelezionati: t('Prodotti selezionati'),
  ordina: t('Ordina'),
  criteri: [['venduti', t('Più venduti')], ['prezzo', t('Prezzo, dal più alto')], ['nome', t('Nome')]],
  venduti30: n => (n === 1 ? t('1 venduto · 30 g') : t('{n} venduti · 30 g', { n })),
  bozza: t('Bozza'),
  esaurito: t('Esaurito'),
  scorteBasse: n => t('Scorte basse · {n}', { n }),
  nessuno: ricerca => t('Nessun prodotto corrisponde a «{ricerca}» con questi filtri.', { ricerca }),
  // Riquadri dell'inventario
  sugliScaffali: t('Pezzi sugli scaffali'),
  suProdotti: (n, arrivo) => {
    const p = n === 1 ? t('1 prodotto') : t('{n} prodotti', { n });
    return arrivo > 0 ? `${p} · ${t('{n} in arrivo', { n: arrivo })}` : p;
  },
  alCosto: t('Valore al costo'),
  allaVendita: importo => t('{importo} al prezzo di vendita', { importo }),
  daConfermare: n => t('{n} da confermare', { n }),
  quasiFiniti: t('Quasi finiti'),
  soglia: t('Al punto di riordino o sotto'),
  esauriti: t('Esauriti'),
  nessunEsaurito: t('Niente di esaurito'),
  // Tabella
  scorte: t('Scorte'),
  scorteSotto: t('I più urgenti prima · copertura al ritmo degli ultimi 30 giorni'),
  mostra: t('Mostra'),
  filtri: (tutti, bassi, esauriti, arrivo) => [
    { id: 'all', label: t('Tutti {n}', { n: tutti }) }, { id: 'low', label: t('Bassi {n}', { n: bassi }) }, { id: 'out', label: t('Esauriti {n}', { n: esauriti }) },
    ...(arrivo > 0 ? [{ id: 'arrivo', label: t('In arrivo {n}', { n: arrivo }) }] : []),
  ],
  colonne: { prodotto: t('Prodotto'), livello: t('Livello'), riordino: t('Riordino a'), venduti: t('Venduti · 30 g'), copertura: t('Copertura'), conteggio: t('Conteggio'), rifornimento: t('Rifornimento') },
  copertura: c => ({ esaurito: t('Esaurito'), fermo: '—' })[c.tipo] ?? (c.giorni < 1 ? t('Meno di un giorno') : giorni(c.giorni)),
  fermo: t('Nessuna vendita negli ultimi 30 giorni'),
  vuoto: t('Niente da controllare'),
  vuotoTesto: { low: t('Ogni prodotto è sopra il punto di riordino.'), out: t('Nessun prodotto è esaurito.'), arrivo: t('Non c’è merce in arrivo.'), all: t('Il catalogo non ha ancora prodotti.') },
  pezziDi: nome => t('pezzi di {nome}', { nome }),
  // Punto di riordino
  riordino: t('Punto di riordino'),
  riordinoDi: nome => t('Punto di riordino di {nome}', { nome }),
  riordinoAiuto: t('Con questa giacenza o meno il prodotto è «quasi finito»'),
  riordinoCambiato: (nome, n) => t('Punto di riordino di {nome}: {n}', { nome, n }),
  riordinoSbagliato: t('Il punto di riordino è un numero intero, da zero in su.'),
  // Rifornimento: le voci del registro attività restano in inglese come le altre (le traduce il dizionario)
  riordina: t('Riordina'),
  ricevi: n => t('Ricevi {n}', { n }),
  inArrivo: t('In arrivo'),
  nienteInArrivo: t('Niente in arrivo'),
  pezzi: n => (n === 1 ? t('1 pezzo') : t('{n} pezzi', { n })),
  riordinato: (n, nome) => t('Riordino di {n} {nome} segnato in arrivo', { n, nome }),
  ricevuto: (n, nome) => t('{n} {nome} sugli scaffali', { n, nome }),
  // Scheda
  dura: (c, scorte) => ({ esaurito: t('Esaurito'), fermo: t('{scorte} · nessuna vendita in 30 giorni', { scorte }) })[c.tipo]
    ?? (c.giorni < 1 ? t('{scorte} · meno di un giorno al ritmo attuale', { scorte }) : c.giorni === 1 ? t('{scorte} · circa 1 giorno al ritmo attuale', { scorte }) : t('{scorte} · circa {n} giorni al ritmo attuale', { scorte, n: c.giorni })),
  disponibili: n => (n === 1 ? t('1 disponibile') : t('{n} disponibili', { n })),
  daSempre: t('Da sempre'),
  pezziVenduti: t('Pezzi venduti'),
  ricavi: t('Ricavi'),
  costoUnitario: t('Costo unitario'),
  recensioni: t('Recensioni'),
  nessunaRecensione: t('Ancora nessuna recensione pubblicata.'),
  mediaRecensioni: (media, n) => {
    const voto = media.toLocaleString(locale(), { maximumFractionDigits: 1 });
    return n === 1 ? t('{media} su 5 · 1 recensione', { media: voto }) : t('{media} su 5 · {n} recensioni', { media: voto, n });
  },
  stelle: n => (n === 1 ? t('{n} stella su 5', { n }) : t('{n} stelle su 5', { n })),
  tutteLeRecensioni: t('Tutte le recensioni'),
  // Collezioni
  prodottiEPezzi: (n, pezzi) => [n === 1 ? t('prodotto') : t('prodotti'), pezzi === 1 ? t('1 pezzo in magazzino') : t('{n} pezzi in magazzino', { n: pezzi })],
};
