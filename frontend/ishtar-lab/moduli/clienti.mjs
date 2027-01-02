// Clienti del pannello (stato.customers) ↔ API /admin/clienti.
// Forma del pannello: {id, name, email, phone, city, since, priorOrders, priorSpent, consent, note, tags} e, per il consenso alle
// email, consentFrom, consentFor, consentOver, consentAt, consentOff (che cosa vogliono dire: consensi.mjs).
// Ordini e spesa del pannello si contano dagli ordini reali (stato.orders): priorOrders/priorSpent restano 0.
// Fase 4 (21/12): telefono e nota privata dal database (la nota si salva); `caricoClienti()` dice quanti clienti ha il
// database e quanti ne sono stati letti, per l'avviso di People e Segments (con `tutte=1` il server li manda tutti).
// Testi con t() (fase 2, lingue): inglese in lingua/testi/moduli-clienti.mjs. Il tag 'Stockist' e i valori per il
// server non si traducono.
import { divisoNome, unitoNome, ms, campiCambiati, uguali, NonSupportato } from './motore.mjs';
import { consensoVerso } from './consensi.mjs';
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
  consentFrom: c.consenso?.fonte ?? '',
  consentFor: c.consenso?.finalita ?? [],
  consentOver: ms(c.consenso?.dopo_revoca),
  consentAt: ms(c.consenso?.dal),
  consentOff: ms(c.consenso?.revocato_il),
  note: c.note || '',
  tags: [...(c.rivenditore ? ['Stockist'] : []), ...(c.gruppi || []).map(g => g.nome)],
});

// Delle etichette il database registra solo quella dei rivenditori; le altre vengono dai gruppi, che da qui non si modificano.
// Una etichetta scritta a mano spariva alla rilettura senza che nessuno lo dicesse (riverifica di S02, 30/12/2026).
const eRivenditore = tag => /^(stockist|wholesale|rivenditore)$/i.test(tag);
const libere = x => (x?.tags || []).filter(tag => !eRivenditore(tag)).map(String).sort();
// La pagina mette da sola «New» a ogni cliente che nasce: non è scritta a mano.
const scritteAMano = x => libere(x).filter(tag => tag !== 'New');
const NIENTE_ETICHETTE = () => t('Le etichette non si cambiano da qui: il database tiene quella dei rivenditori e i gruppi del cliente.');

const CONSENSO = ['consent', 'consentFrom', 'consentFor', 'consentOver'];

export function versoServer(x) {
  const { nome, cognome } = divisoNome(x.name);
  return {
    email: String(x.email ?? '').trim().toLowerCase(),
    nome: nome || String(x.email ?? '').split('@')[0] || 'Cliente',
    cognome,
    newsletter: !!x.consent,
    ...(x.consent ? { consenso: consensoVerso(x) } : {}),
    rivenditore: (x.tags || []).some(eRivenditore),
  };
}

let carico = null;
export const caricoClienti = () => carico;

export default {
  chiave: 'customers',
  gruppo: 'commercio',
  etichetta: t('clienti'),
  derivati: ['priorOrders', 'priorSpent', 'since', 'consentAt', 'consentOff'],
  // Le carte regalo legano il destinatario per email: si rileggono quando cambiano i clienti.
  rileggi: ['giftcards'],
  async carica(api) {
    const d = await api('/api/m/clienti?tutte=1&limit=200&ordina=nome');
    const clienti = d.clienti || [];
    carico = { caricati: clienti.length, totale: Math.max(clienti.length, Number(d.conteggio) || 0) };
    return clienti.map(daServer);
  },
  async crea(x, { api, avviso }) {
    // La nota si può scrivere sulla scheda prima che la creazione parta (un altro salvataggio in corso, «Invia» di una creazione
    // in attesa): viaggia con lei, altrimenti la rilettura la cancellava.
    const note = String(x.note ?? '').slice(0, 2000);
    const corpo = { ...versoServer(x), ...(note.trim() ? { note } : {}) };
    let id;
    try { id = (await api('/api/m/clienti', 'POST', corpo)).id; } catch (e) {
      // Un indirizzo che aveva detto basta non rientra da una scheda nuova: il cliente si aggiunge lo stesso, senza email.
      if (e?.dati?.code !== 'consenso_tolto') throw e;
      const { consenso, ...senza } = corpo;
      id = (await api('/api/m/clienti', 'POST', { ...senza, newsletter: false })).id;
      avviso?.(t('Cliente aggiunto senza newsletter: questo indirizzo aveva chiesto di non ricevere più email. Se adesso le vuole, accendile dalla sua scheda.'));
    }
    // S01b dei salvataggi (27/12/2026): l'avviso dice «Cliente aggiunto», quindi parte solo dopo la risposta del server.
    if (String(x.city ?? '').trim()) avviso?.(t('Cliente aggiunto senza la città: nel database si salva con un indirizzo completo.'));
    if (scritteAMano(x).length) avviso?.(NIENTE_ETICHETTE());
    return id;
  },
  async aggiorna(prima, dopo, { api, avviso }) {
    const cambiati = campiCambiati(prima, dopo);
    const corpo = {}, s = versoServer(dopo);
    if (cambiati.includes('name')) { corpo.nome = s.nome; corpo.cognome = s.cognome; }
    if (cambiati.includes('email')) corpo.email = s.email;
    if (cambiati.includes('consent')) corpo.newsletter = s.newsletter;
    // Fonte e finalità viaggiano insieme al sì; da sole cambiano quelle di chi è già iscritto (il server rifiuta se nel frattempo si è tolto).
    if (dopo.consent && cambiati.some(k => CONSENSO.includes(k))) corpo.consenso = s.consenso;
    if (cambiati.includes('tags')) {
      if (s.rivenditore !== versoServer(prima).rivenditore) corpo.rivenditore = s.rivenditore;
      // Anche un secondo nome dell'etichetta dei rivenditori («wholesale» a chi è già «Stockist») non cambia niente.
      if (corpo.rivenditore === undefined || !uguali(libere(prima), libere(dopo))) avviso(NIENTE_ETICHETTE());
    }
    if (cambiati.includes('note')) corpo.note = String(dopo.note ?? '').slice(0, 2000);
    if (cambiati.includes('city')) avviso(t('La città si salva aggiungendo un indirizzo al cliente: non è stata modificata.'));
    const ignorati = cambiati.filter(k => !['name', 'email', ...CONSENSO, 'consentAt', 'consentOff', 'tags', 'note', 'city', 'priorOrders', 'priorSpent', 'since'].includes(k));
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
