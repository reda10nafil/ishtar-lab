// Clienti del pannello (stato.customers) ↔ API /admin/clienti.
// Forma del pannello: {id, name, email, phone, city, since, priorOrders, priorSpent, consent, note, tags}.
// Ordini e spesa del pannello si contano dagli ordini reali (stato.orders): priorOrders/priorSpent restano 0.
// Fase 4 (21/12): telefono e nota privata dal database (la nota si salva); `caricoClienti()` dice quanti clienti ha il
// database e quanti ne sono stati letti, per l'avviso di People e Segments (con `tutte=1` il server li manda tutti).
// Testi con t() (fase 2, lingue): inglese in lingua/testi/moduli-clienti.mjs. Il tag 'Stockist' e i valori per il
// server non si traducono.
import { divisoNome, unitoNome, ms, campiCambiati, NonSupportato } from './motore.mjs';
import { t } from '../lingua/lingua.mjs';

export const daServer = c => ({
  id: c.id,
  name: unitoNome(c.nome, c.cognome) || c.email,
  email: c.email,
  phone: c.telefono || '',
  city: c.citta || '',
  since: ms(c.creato_il) ?? Date.now(),
  priorOrders: 0,
  priorSpent: 0,
  consent: !!c.newsletter,
  note: c.note || '',
  tags: [...(c.rivenditore ? ['Stockist'] : []), ...(c.gruppi || []).map(g => g.nome)],
});

export function versoServer(x) {
  const { nome, cognome } = divisoNome(x.name);
  return {
    email: String(x.email ?? '').trim().toLowerCase(),
    nome: nome || String(x.email ?? '').split('@')[0] || 'Cliente',
    cognome,
    newsletter: !!x.consent,
    rivenditore: (x.tags || []).some(tag => /^(stockist|wholesale|rivenditore)$/i.test(tag)),
  };
}

let carico = null;
export const caricoClienti = () => carico;

export default {
  chiave: 'customers',
  gruppo: 'commercio',
  etichetta: t('clienti'),
  // Le carte regalo legano il destinatario per email: si rileggono quando cambiano i clienti.
  rileggi: ['giftcards'],
  async carica(api) {
    const d = await api('/api/m/clienti?tutte=1&limit=200&ordina=nome');
    const clienti = d.clienti || [];
    carico = { caricati: clienti.length, totale: Math.max(clienti.length, Number(d.conteggio) || 0) };
    return clienti.map(daServer);
  },
  async crea(x, { api, avviso }) {
    const id = (await api('/api/m/clienti', 'POST', versoServer(x))).id;
    // S01b dei salvataggi (27/12/2026): l'avviso dice «Cliente aggiunto», quindi parte solo dopo la risposta del server.
    if (String(x.city ?? '').trim()) avviso?.(t('Cliente aggiunto senza la città: nel database si salva con un indirizzo completo.'));
    return id;
  },
  async aggiorna(prima, dopo, { api, avviso }) {
    const cambiati = campiCambiati(prima, dopo);
    const corpo = {}, s = versoServer(dopo);
    if (cambiati.includes('name')) { corpo.nome = s.nome; corpo.cognome = s.cognome; }
    if (cambiati.includes('email')) corpo.email = s.email;
    if (cambiati.includes('consent')) corpo.newsletter = s.newsletter;
    if (cambiati.includes('tags')) corpo.rivenditore = s.rivenditore;
    if (cambiati.includes('note')) corpo.note = String(dopo.note ?? '').slice(0, 2000);
    if (cambiati.includes('city')) avviso(t('La città si salva aggiungendo un indirizzo al cliente: non è stata modificata.'));
    const ignorati = cambiati.filter(k => !['name', 'email', 'consent', 'tags', 'note', 'city', 'priorOrders', 'priorSpent', 'since'].includes(k));
    if (!Object.keys(corpo).length) {
      if (ignorati.length) throw new NonSupportato(t('Questa modifica del cliente non si può salvare nei dati reali.'));
      return;
    }
    await api(`/api/m/clienti/${encodeURIComponent(prima.id)}`, 'POST', corpo);
  },
  async elimina(x, { api }) {
    await api(`/api/m/clienti/${encodeURIComponent(x.id)}`, 'DELETE');
  },
};
