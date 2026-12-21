// Clienti del pannello (stato.customers) ↔ API /admin/clienti.
// Forma del pannello: {id, name, email, city, since, priorOrders, priorSpent, consent, tags}.
// Ordini e spesa del pannello si contano dagli ordini reali (stato.orders): priorOrders/priorSpent restano 0.
import { divisoNome, unitoNome, ms, campiCambiati, NonSupportato } from './motore.mjs';

export const daServer = c => ({
  id: c.id,
  name: unitoNome(c.nome, c.cognome) || c.email,
  email: c.email,
  city: c.citta || '',
  since: ms(c.creato_il) ?? Date.now(),
  priorOrders: 0,
  priorSpent: 0,
  consent: !!c.newsletter,
  tags: [...(c.rivenditore ? ['Stockist'] : []), ...(c.gruppi || []).map(g => g.nome)],
});

export function versoServer(x) {
  const { nome, cognome } = divisoNome(x.name);
  return {
    email: String(x.email ?? '').trim().toLowerCase(),
    nome: nome || String(x.email ?? '').split('@')[0] || 'Cliente',
    cognome,
    newsletter: !!x.consent,
    rivenditore: (x.tags || []).some(t => /^(stockist|wholesale|rivenditore)$/i.test(t)),
  };
}

export default {
  chiave: 'customers',
  gruppo: 'commercio',
  etichetta: 'clienti',
  // Le carte regalo legano il destinatario per email: si rileggono quando cambiano i clienti.
  rileggi: ['giftcards'],
  async carica(api) {
    const d = await api('/api/m/clienti?tutte=1&limit=200&ordina=nome');
    return (d.clienti || []).map(daServer);
  },
  async crea(x, { api }) {
    return (await api('/api/m/clienti', 'POST', versoServer(x))).id;
  },
  async aggiorna(prima, dopo, { api, avviso }) {
    const cambiati = campiCambiati(prima, dopo);
    const corpo = {}, s = versoServer(dopo);
    if (cambiati.includes('name')) { corpo.nome = s.nome; corpo.cognome = s.cognome; }
    if (cambiati.includes('email')) corpo.email = s.email;
    if (cambiati.includes('consent')) corpo.newsletter = s.newsletter;
    if (cambiati.includes('tags')) corpo.rivenditore = s.rivenditore;
    if (cambiati.includes('city')) avviso('La città si salva aggiungendo un indirizzo al cliente: non è stata modificata.');
    const ignorati = cambiati.filter(k => !['name', 'email', 'consent', 'tags', 'city', 'priorOrders', 'priorSpent', 'since'].includes(k));
    if (!Object.keys(corpo).length) {
      if (ignorati.length) throw new NonSupportato('Questa modifica del cliente non si può salvare nei dati reali.');
      return;
    }
    await api(`/api/m/clienti/${encodeURIComponent(prima.id)}`, 'POST', corpo);
  },
  async elimina(x, { api }) {
    await api(`/api/m/clienti/${encodeURIComponent(x.id)}`, 'DELETE');
  },
};
