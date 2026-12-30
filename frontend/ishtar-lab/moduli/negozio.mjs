// Pagine del negozio online (stato.pages) ↔ API /admin/negozio-online.
// Forma del pannello: {id, title, path, views, status: 'live' | 'hidden', updated}.
// Le viste non hanno una fonte vera (le API le prendono dai dati dimostrativi del negozio): nel pannello restano 0.
// Annuncio e colore della vetrina, che la stessa pagina modifica, stanno in stato.settings e non passano da qui.
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-dati.mjs.
import { ms, campiCambiati, NonSupportato } from './motore.mjs';
import { t } from '../lingua/lingua.mjs';

const enc = encodeURIComponent;
const testo = v => String(v ?? '').trim();

export const paginaDaServer = p => ({
  id: p.id,
  title: p.titolo,
  path: p.percorso,
  views: 0,
  status: p.visibile ? 'live' : 'hidden',
  updated: ms(p.updated_at ?? p.created_at) ?? Date.now(),
});

export const paginaVersoServer = x => ({ titolo: testo(x.title), percorso: testo(x.path).toLowerCase(), visibile: x.status === 'live' });

export const pagine = {
  chiave: 'pages',
  gruppo: 'negozio',
  etichetta: t('pagine del negozio'),
  derivati: ['updated', 'views'],
  async carica(api) {
    const d = await api('/api/m/negozio-online');
    return (d.pagine || []).map(paginaDaServer);
  },
  async crea(x, { api }) {
    return (await api('/api/m/negozio-online/pagine', 'POST', paginaVersoServer(x))).pagina.id;
  },
  async aggiorna(prima, dopo, { api }) {
    const cambiati = campiCambiati(prima, dopo);
    const s = paginaVersoServer(dopo), corpo = {};
    if (cambiati.includes('title')) corpo.titolo = s.titolo;
    if (cambiati.includes('path')) corpo.percorso = s.percorso;
    if (cambiati.includes('status')) corpo.visibile = s.visibile;
    if (!Object.keys(corpo).length) {
      // «updated» lo cambia la pagina insieme alla visibilità; le viste non si scrivono.
      if (cambiati.some(k => !['updated', 'views'].includes(k))) throw new NonSupportato(t('Questa modifica della pagina non si può salvare nei dati reali.'));
      return;
    }
    await api(`/api/m/negozio-online/pagine/${enc(prima.id)}`, 'POST', corpo);
  },
  async elimina(x, { api }) {
    await api(`/api/m/negozio-online/pagine/${enc(x.id)}`, 'DELETE');
  },
};
