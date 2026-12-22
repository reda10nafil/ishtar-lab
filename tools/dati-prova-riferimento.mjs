// Dati di prova per i pulsanti della scheda ordine (sessione 20/12). Usa solo il ponte locale 127.0.0.1:4273.
// Uso: node dati-prova.mjs <passo> [argomenti]
import { randomUUID } from 'node:crypto';

const BASE = 'http://127.0.0.1:4273';
async function api(path, method = 'GET', body) {
  const r = await fetch(BASE + path, { method, headers: { 'X-Ishtar-Local': '1', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  const t = await r.text();
  let d; try { d = JSON.parse(t); } catch { d = { testo: t.slice(0, 300) }; }
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status} ${JSON.stringify(d).slice(0, 400)}`);
  return d;
}
const PROD = 'prod_01M6SARDTV1P73RKK9F3Y8HNF9';
const OFFERTA = 'offer_01M6SARE5ND0VRK7EZRFW7GS7G';
const [passo, ...arg] = process.argv.slice(2);

const passi = {
  async scorte() {
    const { products } = await api('/api/catalogo');
    const p = products.find(x => x.id === PROD);
    const differenza = Number(arg[0] ?? 10);
    const r = await api('/api/catalogo', 'POST', { modifica: { id: PROD, sku: p.sku, campi: {}, movimenti: [{ id: randomUUID().replaceAll('-', ''), differenza, in_arrivo: 0, motivo: 'rettifica' }] } });
    console.log('scorte prima', p.stock, 'dopo', r.prodotto?.stock ?? r.product?.stock ?? JSON.stringify(r).slice(0, 200));
  },
  async cliente() {
    const [email = 'cliente.prova@example.com', nome = 'Cliente', cognome = 'Prova'] = arg;
    const c = await api('/api/m/clienti', 'POST', { email, nome, cognome, newsletter: false, rivenditore: false });
    await api(`/api/m/clienti/${c.id}/indirizzi`, 'POST', { nome, cognome, indirizzo: 'Via Roma 1', citta: 'Milano', cap: '20100', paese: 'it', predefinito_spedizione: true });
    console.log('cliente', c.id);
  },
  async ordine() {
    const [cliente, quantita = '1', email = 'cliente.prova@example.com'] = arg;
    const b = await api('/api/m/ordini/bozze', 'POST', {
      cliente_id: cliente, email,
      indirizzo: { nome: 'Cliente Prova', via: 'Via Roma 1', citta: 'Milano', cap: '20100', paese: 'it' },
      righe: [{ offerta_id: OFFERTA, quantita: Number(quantita) }], consegna: { nome: 'Corriere prova', importo: 5 },
    });
    await api(`/api/m/ordini/bozze/${b.id}/conferma`, 'POST', {});
    console.log('ordine', b.id, 'numero', b.numero);
  },
  async vendita() {
    const { vendita } = await api('/api/m/cassa/vendite', 'POST', { righe: [{ offerta_id: OFFERTA, quantita: 1 }], codice: null, cliente_id: null, metodo: 'carta', ricevuto: null, totale_atteso: 10 });
    console.log('vendita', vendita.id, vendita.numero);
  },
  async scheda() {
    const { ordine } = await api(`/api/m/ordini/${arg[0]}`);
    console.log(JSON.stringify({ numero: ordine.numero, canale: ordine.canale, annullato: ordine.annullato, pagamento: ordine.pagamento, evasione: ordine.evasione, azioni: ordine.azioni, resi: ordine.resi, righe: ordine.righe.map(r => ({ id: r.id, q: r.quantita, prep: r.preparate, sped: r.spedite, cons: r.consegnate, in_reso: r.in_reso, rese: r.rese })), richieste: (ordine.richieste || []).map(q => ({ ordine_id: q.ordine_id, azienda_id: q.azienda_id, stato: q.stato })) }, null, 1));
  },
  async giacenza() {
    const { products } = await api('/api/catalogo');
    const p = products.find(x => x.id === PROD);
    console.log('stock', p.stock);
    const m = await api('/api/m/magazzino/movimenti?limit=6&q=Dolly');
    for (const v of (m.movimenti || m.voci || []).slice(0, 6)) console.log(' ', v.quando, v.tipo, v.differenza, v.prima, '→', v.dopo, v.nota);
  },
  async riserve() {
    const r = await api('/api/m/magazzino/riserve?q=Dolly');
    console.log(JSON.stringify(r).slice(0, 1500));
  },
  async avanza() { console.log(await api(`/api/m/ordini/${arg[0]}/avanza`, 'POST', {})); },
};

const extra = {
  async reso() { const [ref, azione] = arg; console.log(await api(`/api/m/ordini/resi/${ref}/${azione}`, 'POST', {})); },
  async resi() { const r = await api('/api/m/ordini/resi?vista=tutti'); for (const x of r.resi || []) console.log(x.id, x.numero, x.fase, x.ordine_id, x.importo); },
};
extra.ordineDoppio = async () => {
  const b = await api('/api/m/ordini/bozze', 'POST', {
    cliente_id: arg[0], email: 'cliente.prova@example.com',
    indirizzo: { nome: 'Cliente Prova', via: 'Via Roma 1', citta: 'Milano', cap: '20100', paese: 'it' },
    righe: [{ offerta_id: OFFERTA, quantita: 1 }, { offerta_id: OFFERTA, quantita: 2 }], consegna: { nome: 'Corriere prova', importo: 5 },
  });
  await api(`/api/m/ordini/bozze/${b.id}/conferma`, 'POST', {});
  console.log('ordine', b.id, 'numero', b.numero);
};
extra.nuovoReso = async () => {
  const [ordineId, nota = 'Prova board resi'] = arg;
  const { ordine } = await api(`/api/m/ordini/${ordineId}`);
  const riga = ordine.righe[0];
  const parte = (ordine.richieste || []).find(q => (q.righe || []).some(r => r.id === riga.id))?.ordine_id ?? ordine.ordini?.[0]?.id ?? ordine.id;
  const r = await api('/api/m/ordini/resi', 'POST', { ordine_id: parte, righe: [{ id: riga.id, quantita: 1 }], nota });
  console.log('reso', r.id, r.numero ?? '');
};
extra.incassa = async () => { console.log(await api(`/api/m/ordini/${arg[0]}/incassa`, "POST", {})); };
extra.togliRiserva = async () => { console.log(await api(`/api/m/magazzino/riserve/${arg[0]}`, 'DELETE')); };
await (passi[passo] ?? extra[passo])();
