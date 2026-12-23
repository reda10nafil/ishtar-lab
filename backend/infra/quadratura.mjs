// Quadratura dei conti del pannello (piani, ticket 01). Riceve ciò che `scripts/prova-quadratura.ts` ha scritto dalla copia
// temporanea del database: le risposte delle rotte, che qui passano dagli adattatori e dai conti veri del pannello, e le
// righe lette direttamente dalle tabelle, da cui si ricalcola tutto a parte. I due totali devono coincidere al centesimo.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RADICE } from './istanza.mjs';

const MODULI = path.join(path.dirname(RADICE), 'frontend', 'ishtar-lab', 'moduli');
const modulo = nome => import(pathToFileURL(path.join(MODULI, nome)));
const cent = v => Math.round(Number(v) * 100 + 1e-7);
const somma = (l, f) => l.reduce((s, x) => s + f(x), 0);

/** Totale di una riga come lo paga il cliente, dai soli dati della tabella: prezzo, quantità, sconti e IVA. */
export function rigaLorda(r) {
  const iva = 1 + Number(r.aliquota) / 100;
  const pieno = Number(r.prezzo) * r.quantita * (r.ivato ? 1 : iva);
  return pieno - somma(r.sconti, s => Number(s.importo) * (s.ivato ? 1 : iva));
}

// Righe delle tabelle con l'id che usa il pannello: gli ordini nati da un carrello stanno sotto il loro gruppo.
const sottoIlGruppo = (atteso, gruppi) => {
  const id = x => gruppi[x] ?? x, out = {};
  for (const [tab, righe] of Object.entries(atteso)) out[tab] = righe.map(r => (tab === 'ordini' ? { ...r, id: id(r.id) } : { ...r, ordine: id(r.ordine) }));
  out.ordini = out.ordini.filter((o, i, l) => l.findIndex(x => x.id === o.id) === i);
  return out;
};

export async function confronta({ risposte, atteso: tabelle, nomi: idOrdini, gruppi = {} }) {
  const atteso = sottoIlGruppo(tabelle, gruppi), nomi = Object.fromEntries(Object.entries(idOrdini).map(([n, id]) => [n, gruppi[id] ?? id]));
  const [adattatori, finanza, v, elenco, azioni, board, resiElenco, offerte] = await Promise.all(['ordini.mjs', 'finanza.mjs', 'vendite.mjs', 'ordini-elenco.mjs', 'azioni-ordine.mjs', 'board-ordini.mjs', 'resi-elenco.mjs', 'offerte.mjs'].map(modulo));
  let falliti = 0;
  const uguale = (nome, pannello, db) => {
    const ok = pannello === db;
    if (!ok) falliti += 1;
    console.log(`${ok ? 'OK ' : 'NO '} ${nome}${ok ? '' : ` → pannello ${pannello}, database ${db}`}`);
  };
  const api = async p => { if (!(p in risposte)) throw new Error(`Rotta non prevista: ${p}`); return structuredClone(risposte[p]); };
  const products = risposte['/api/catalogo'].products;
  const stato = { products, orders: await adattatori.ordini.carica(api), returns: await adattatori.resi.carica(api), cancelledMoney: await adattatori.annullati.carica(api), expenses: [] };
  const ora = Date.now() + 60_000, reale = { reale: true }, nome = id => Object.entries(nomi).find(([, x]) => x === id)?.[0] ?? id;

  // Il database, ricalcolato a parte.
  const di = (tab, id) => atteso[tab].filter(x => x.ordine === id);
  const vivi = atteso.ordini.filter(o => o.status !== 'canceled');
  const conto = o => {
    const righe = di('righe', o.id), trasporti = di('trasporti', o.id);
    const iva = t => 1 + Number(t.aliquota) / 100;
    // `piena`: prima di un codice sulla spedizione, come la mostra la scheda (il codice sta nello sconto).
    const piena = somma(trasporti, t => Number(t.importo) * (t.ivato ? 1 : iva(t)));
    const spedizione = piena - somma(trasporti, t => somma(JSON.parse(t.sconti), s => Number(s.importo) * (s.ivato ? 1 : iva(t))));
    const incassi = somma(di('incassi', o.id), x => cent(x.importo)), rimborsi = somma(di('rimborsi', o.id), x => cent(x.importo));
    return { righe, totale: cent(somma(righe, rigaLorda) + spedizione), spedizione: cent(piena), spedizionePagata: cent(spedizione), sconto: cent(somma(righe, r => rigaLorda({ ...r, sconti: [] }) - rigaLorda(r)) + piena - spedizione), incassi, rimborsi };
  };
  const conti = new Map(atteso.ordini.map(o => [o.id, conto(o)]));

  uguale('ordini vivi, nessuno in più né in meno', stato.orders.map(o => o.id).sort().join(), vivi.map(o => o.id).sort().join());
  for (const o of stato.orders) {
    const c = conti.get(o.id), riga = atteso.ordini.find(x => x.id === o.id), n = nome(o.id);
    uguale(`${n}: totale del cliente`, cent(v.valoreOrdine(o)), c.totale);
    // Ciò che si legge nella scheda: ogni riga, sconto, spedizione e totale, ciascuno al centesimo come lo mostra lo schermo.
    const righeViste = somma(o.lines, l => cent(l.qty * l.price));
    uguale(`${n}: totale della scheda e del tabellone`, [cent(azioni.totaleOrdine(o)), cent(board.totaleDi(o))].join(), [c.totale, c.totale].join());
    uguale(`${n}: righe − sconto + spedizione = totale, sommando ciò che si legge`, righeViste - cent(o.discount) + cent(o.shipping), c.totale);
    uguale(`${n}: totale dalle righe (Finanze senza i pagamenti)`, finanza.totaleOrdine(o), c.totale);
    uguale(`${n}: sconto`, cent(o.discount) - c.sconto <= 1 && c.sconto - cent(o.discount) <= 1, true);
    uguale(`${n}: spedizione`, cent(o.shipping), c.spedizione);
    uguale(`${n}: incassato`, somma(o.money.paid, x => cent(x.amount)), c.incassi);
    uguale(`${n}: rimborsato`, cent(elenco.rimborsatoDi(o, stato.returns, v.valoreOrdine)), c.rimborsi);
    uguale(`${n}: data`, o.t, new Date(riga.creato).getTime());
    uguale(`${n}: canale`, o.channel, n.startsWith('c') ? 'shop' : 'online');
    uguale(`${n}: valuta`, risposte[`/api/m/ordini/${encodeURIComponent(o.id)}`].ordine.valuta, riga.valuta);
    const forma = l => l.map(x => x.join('|')).sort().join(' ; ');
    uguale(`${n}: prodotti, varianti, pezzi e prezzi`,
      forma(risposte[`/api/m/ordini/${encodeURIComponent(o.id)}`].ordine.righe.map(r => [r.sku, r.variante, r.quantita, cent(r.prezzo)])),
      forma(c.righe.map(r => [r.sku ?? products.find(p => p.id === r.prodotto)?.sku, r.variante, r.quantita, cent(r.prezzo)])));
    uguale(`${n}: ogni riga ritrova il suo prodotto`, forma(o.lines.map(l => [l.pid, l.qty])), forma(c.righe.map(r => [r.prodotto, r.quantita])));
  }

  for (const n of ['o5', 'o6']) uguale(`${n}: il codice si legge nella scheda`, (stato.orders.find(o => o.id === nomi[n])?.discount ?? 0) > 0, true);
  for (const n of ['c4', 'o4']) uguale(`${n}: due aliquote nello stesso ordine`, new Set(di('righe', nomi[n]).map(r => Number(r.aliquota))).size, 2);

  // Resi: il dettaglio mostra quantità × prezzo, e deve fare il rimborso.
  for (const r of stato.returns) {
    const d = resiElenco.dettaglioReso(r, { ordini: stato.orders, prodotti: products });
    uguale(`${nome(r.order)}: reso, quantità × prezzo = rimborso`, somma(d.articoli, a => cent(a.totale)), cent(r.refund));
  }

  // Gli incassi scritti dal pannello sono in centesimi interi. Quelli nati da un carrello li scrive Medusa, con più decimali.
  const daCarrello = new Set(Object.values(gruppi));
  uguale('incassi e rimborsi in centesimi interi', [...atteso.incassi, ...atteso.rimborsi].filter(x => !daCarrello.has(x.ordine) && Math.abs(Number(x.importo) * 100 - Math.round(Number(x.importo) * 100)) > 1e-6).map(x => `${nome(x.ordine)} ${x.importo}`).join(', '), '');

  // Finanze del mese: anche i soldi entrati e usciti dagli ordini annullati.
  const p = finanza.periodo('mese', ora), nel = x => { const t = new Date(x.quando).getTime(); return t >= p.da && t < p.a; };
  const f = finanza.contoEconomico(stato, p), delMese = vivi.filter(o => { const t = new Date(o.creato).getTime(); return t >= p.da && t < p.a; });
  uguale('Finanze: incassato', cent(f.vendite.incassato), somma(atteso.incassi.filter(nel), x => cent(x.importo)));
  uguale('Finanze: rimborsi', cent(f.rimborsi.totale), somma(atteso.rimborsi.filter(nel), x => cent(x.importo)));
  uguale('Finanze: venduto', cent(f.vendite.lordo), somma(delMese, o => conti.get(o.id).totale));
  uguale('Finanze: da incassare', cent(f.vendite.daIncassare), somma(delMese, o => Math.max(0, conti.get(o.id).totale - conti.get(o.id).incassi)));

  // Analisi, Dashboard e Ordini: quanto resta dopo i rimborsi.
  const resta = o => Math.max(0, conti.get(o.id).totale - conti.get(o.id).rimborsi);
  const s = v.vendite(stato, '30', ora, reale), trenta = vivi.filter(o => new Date(o.creato).getTime() >= s.finestra.da);
  uguale('Analisi, 30 giorni: ricavi', cent(s.totali.ricavi), somma(trenta, resta));
  uguale('Analisi, 30 giorni: ordini', s.totali.ordini, trenta.length);
  uguale('Analisi, 30 giorni: pezzi', s.totali.pezzi, somma(trenta, o => somma(conti.get(o.id).righe, r => r.quantita)));
  for (const c of ['online', 'shop']) uguale(`Analisi: canale ${c}`, cent(s.quote.find(x => x.canale === c).valore), somma(trenta.filter(o => (nome(o.id)[0] === 'c' ? 'shop' : 'online') === c), resta));
  s.finestra.secchi.forEach((g, i) => {
    const db = somma(trenta.filter(o => { const t = new Date(o.creato).getTime(); return t >= g.da && t < g.a; }), resta);
    const qui = somma(['online', 'shop', 'wholesale'], c => cent(s.perCanale[c][i]));
    if (db || qui) uguale(`Analisi: giorno ${new Date(g.da).toLocaleDateString('it-IT')}`, qui, db);
  });
  const oggi = new Date(ora); oggi.setHours(0, 0, 0, 0);
  uguale('Dashboard: incasso di oggi', cent(v.numeriInCima(stato, ora, reale).oggi.valore), somma(vivi.filter(o => new Date(o.creato) >= oggi), resta));
  uguale('Ordini: trattenuti', cent(elenco.trattenuto(stato.orders, stato.returns, v.valoreOrdine)), somma(vivi, resta));

  // Sconti: quanto hanno tolto i codici e quanto è rimasto in cassa dagli ordini che li hanno usati, senza quelli resi del tutto.
  const conCodice = trenta.filter(o => conti.get(o.id).sconto > 0 && resta(o) > 0), uso = offerte.usoCodici(stato, ora);
  uguale('Sconti: ordini con un codice', uso.ordini, conCodice.length);
  uguale('Sconti: vendite con un codice', cent(uso.vendite), somma(conCodice, resta));
  uguale(`Sconti: tolto dai codici (entro ${conCodice.length} centesimi)`, Math.abs(cent(uso.sconto) - somma(conCodice, o => conti.get(o.id).sconto)) <= conCodice.length, true);

  // Prodotti: ciò che il cliente ha pagato per ogni prodotto, tolti i pezzi resi e rimborsati.
  const venduti = v.vendutiPerProdotto(stato, ora, 30);
  for (const pid of new Set(trenta.flatMap(o => conti.get(o.id).righe.map(r => r.prodotto)))) {
    const righe = trenta.flatMap(o => conti.get(o.id).righe.filter(r => r.prodotto === pid));
    const sku = products.find(x => x.id === pid)?.sku;
    uguale(`Prodotto ${sku}: pezzi`, venduti.get(pid)?.pezzi, somma(righe, r => r.quantita - r.rese));
    uguale(`Prodotto ${sku}: ricavi`, cent(venduti.get(pid)?.ricavi), somma(righe, r => cent(rigaLorda(r) * (r.quantita - r.rese) / r.quantita)));
  }
  // Prodotti e spedizioni insieme danno i ricavi; ogni riga si arrotonda da sé, quindi al massimo un centesimo per riga.
  const nProd = somma([...venduti.values()], x => cent(x.ricavi)), sped = somma(trenta, o => conti.get(o.id).spedizionePagata), nRighe = somma(trenta, o => conti.get(o.id).righe.length);
  uguale(`Prodotti più spedizioni = ricavi (entro ${nRighe} centesimi)`, Math.abs(nProd + sped - cent(s.totali.ricavi)) <= nRighe, true);
  console.log(falliti ? `QUADRATURA: ${falliti} conti diversi` : 'QUADRATURA: tutti i conti uguali al centesimo');
  return falliti;
}
