// Marketing del pannello (stato.campaigns e stato.automations) ↔ API /admin/marketing.
// Forme del pannello: campaign {id, name, kind, status, date, audience, opens, clicks, orders, revenue, subject, code,
// budget, ends};
// automation {id, name, trigger, on, sent, revenue, icon}.
//
// ATTENZIONE: l'invio di una campagna manda email vere ai clienti iscritti alla newsletter. L'adattatore chiama
// …/invia soltanto quando la pagina lo chiede esplicitamente («Send now», con conferma): una campagna passa da
// bozza o programmata a «live». Creazioni, copie e ogni altra modifica non inviano e non programmano nulla.
//
// Aperture, clic, ordini e incassi non hanno una fonte vera: le API li prendono dai dati dimostrativi del negozio
// (store.metadata.demo), così come le campagne «dimostrative». Nel pannello restano a 0 e le dimostrative non compaiono.
// Testi con t() (fase 2, lingue): italiano nel codice, inglese in lingua/testi/moduli-dati.mjs. «Email» e « (copy)»
// restano: sono valori confrontati dalla logica.
import { ms, campiCambiati, NonSupportato } from './motore.mjs';
import { t } from '../lingua/lingua.mjs';

const enc = encodeURIComponent;
const testo = v => String(v ?? '').trim();

// Stato delle API → stato del pannello. «fallita» (nessuna email partita) non ha un equivalente: la campagna è conclusa.
export const STATO = { bozza: 'draft', programmata: 'scheduled', in_invio: 'live', inviata: 'sent', fallita: 'sent' };

function dataDi(c, status) {
  if (status === 'sent') return c.conclusa_il ?? c.avviata_il ?? c.updated_at;
  if (status === 'live') return c.avviata_il ?? c.updated_at;
  if (status === 'scheduled') return c.programmata_il ?? c.created_at;
  return c.programmata_il ?? c.created_at;
}

export function campagnaDaServer(c) {
  const status = STATO[c.stato] || 'draft';
  return {
    id: c.id,
    name: c.nome,
    kind: 'Email',          // le API hanno solo il canale email
    status,
    date: ms(dataDi(c, status)) ?? Date.now(),
    audience: Number(status === 'sent' || status === 'live' ? c.destinatari : c.pubblico_ora) || 0,
    opens: 0,
    clicks: 0,
    orders: 0,
    revenue: 0,
    subject: c.oggetto || '',
    // Offerta collegata (ticket 19): le vendite col codice le conta il pannello dagli ordini (moduli/offerte.mjs).
    code: c.codice || null,
    budget: c.budget_centesimi ? c.budget_centesimi / 100 : null,
    ends: ms(c.fine_il) ?? null,
  };
}

/** Codice, budget e fine dell'offerta nella forma delle API, solo per i campi presenti. */
export const offertaPerServer = x => ({
  ...('code' in x ? { codice: x.code || null } : {}),
  ...('budget' in x ? { budget_centesimi: Number(x.budget) > 0 ? Math.round(Number(x.budget) * 100) : null } : {}),
  ...('ends' in x ? { fine_il: x.ends ? new Date(x.ends).toISOString() : null } : {}),
});
const OFFERTA = ['code', 'budget', 'ends'];

// Una copia fatta da «Duplicate» arriva come campagna nuova: si riconosce dal nome e si duplica sul server,
// così mantiene il testo e il pubblico dell'originale.
export function originaleDi(x, elenco = []) {
  const nome = String(x.name ?? '');
  if (!nome.endsWith(' (copy)')) return undefined;
  const base = nome.slice(0, -' (copy)'.length);
  const simili = elenco.filter(c => c.name === base && !String(c.id).startsWith('demo-'));
  return simili.find(c => (c.subject || '') === (x.subject || '')) ?? simili[0];
}

// La finestra «New campaign» non chiede il testo del messaggio: si salva l'oggetto (o il nome) come testo, e
// una campagna così non si invia finché il testo non è stato scritto davvero.
export function nuovaCampagna(x) {
  const oggetto = testo(x.subject) || testo(x.name);
  return { nome: testo(x.name), oggetto, testo: oggetto, pubblico: 'tutti', ...offertaPerServer(x) };
}
export const testoScritto = c => testo(c?.testo) !== '' && testo(c?.testo) !== testo(c?.oggetto) && testo(c?.testo) !== testo(c?.nome);

const DERIVATI_CAMPAGNA = ['date', 'audience', 'opens', 'clicks', 'orders', 'revenue'];

export const campagne = {
  chiave: 'campaigns',
  gruppo: 'marketing',
  etichetta: t('campagne'),
  derivati: DERIVATI_CAMPAGNA,
  async carica(api) {
    const d = await api('/api/m/marketing/campagne');
    return (d.campagne || []).filter(c => !c.dimostrativa).map(campagnaDaServer);
  },
  async crea(x, { api, avviso, server }) {
    if (x.kind && x.kind !== 'Email') throw new NonSupportato(t('Nei dati reali le campagne sono solo email: Instagram e SMS non si possono salvare.'));
    // Una campagna nuova non parte mai da qui, nemmeno se la pagina l'ha già segnata come «live».
    const nonInviata = x.status === 'live' ? ` ${t('«{nome}» non è stata inviata: premi di nuovo «Send now».', { nome: testo(x.name) })}` : '';
    const originale = originaleDi(x, server?.get?.('campaigns'));
    if (originale) {
      const { campagna } = await api(`/api/m/marketing/campagne/${enc(originale.id)}/duplica`, 'POST', {});
      // La copia del server tiene codice e budget; la durata riparte dal nuovo inizio scelto qui. Se il server non prende la data la copia
      // c'è già: farla passare per una creazione non riuscita ne creava un'altra a ogni «Invia» (riverifica del 30/12/2026). La riga nasce
      // allora senza data, e la data riparte da sola come modifica della copia: se non riesce nemmeno così, resta in attesa col motivo.
      if (x.ends) await api(`/api/m/marketing/campagne/${enc(campagna.id)}/offerta`, 'POST', offertaPerServer({ ends: x.ends }))
        .catch(() => { x.ends = null; });
      if (nonInviata) avviso(`${t('Copia salvata come bozza.')}${nonInviata}`);
      return campagna.id;
    }
    const corpo = nuovaCampagna(x);
    const { campagna } = await api('/api/m/marketing/campagne', 'POST', corpo);
    avviso(`${t('«{nome}» è salvata come bozza: non viene programmata né inviata da qui. Il messaggio contiene per ora solo l\'oggetto e va scritto prima dell\'invio.', { nome: corpo.nome })}${nonInviata}`);
    return campagna.id;
  },
  async aggiorna(prima, dopo, { api }) {
    const cambiati = campiCambiati(prima, dopo);
    const offerta = cambiati.filter(k => OFFERTA.includes(k));
    if (offerta.length) await api(`/api/m/marketing/campagne/${enc(prima.id)}/offerta`, 'POST', offertaPerServer(Object.fromEntries(offerta.map(k => [k, dopo[k]]))));
    if (cambiati.includes('status')) {
      // Unico invio possibile: «Send now» su una bozza o una campagna programmata.
      if (dopo.status === 'live' && (prima.status === 'draft' || prima.status === 'scheduled')) {
        const { campagna } = await api(`/api/m/marketing/campagne/${enc(prima.id)}`);
        if (!testoScritto(campagna)) throw new NonSupportato(t('«{nome}» non è stata inviata: il messaggio contiene solo l\'oggetto. Scrivi il testo della campagna prima di inviarla.', { nome: prima.name }));
        await api(`/api/m/marketing/campagne/${enc(prima.id)}/invia`, 'POST', {});
        return;
      }
      throw new NonSupportato(t('Questo cambio di stato della campagna non si può salvare nei dati reali.'));
    }
    if (cambiati.some(k => !DERIVATI_CAMPAGNA.includes(k) && !OFFERTA.includes(k))) throw new NonSupportato(t('Questa modifica della campagna non si può salvare nei dati reali.'));
  },
  // Le API rifiutano l'eliminazione di una campagna che sta partendo.
  async elimina(x, { api }) {
    await api(`/api/m/marketing/campagne/${enc(x.id)}`, 'DELETE');
  },
};

// Icone del pannello per le regole delle API.
export const ICONE = { benvenuto: 'mail', carrello: 'bag', riacquisto: 'refresh', recupero: 'heart', recensione: 'star' };

// L'id del pannello è la chiave della regola: è quella che le API usano nel percorso.
export const automazioneDaServer = a => ({
  id: a.chiave,
  name: a.nome || a.chiave,
  trigger: a.inizio || '',
  on: !!a.attiva,
  sent: Number(a.inviate) || 0,
  revenue: 0,             // l'incasso delle API viene solo dai dati dimostrativi
  icon: ICONE[a.chiave] || 'mail',
});

export const automazioni = {
  chiave: 'automations',
  gruppo: 'marketing',
  etichetta: t('automazioni'),
  derivati: ['sent', 'revenue'],
  async carica(api) {
    const d = await api('/api/m/marketing/automazioni');
    return (d.automazioni || []).map(automazioneDaServer);
  },
  // Accendere una regola che non può ancora partire viene rifiutato dalle API con il motivo.
  async aggiorna(prima, dopo, { api }) {
    const cambiati = campiCambiati(prima, dopo);
    if (!cambiati.includes('on')) {
      if (cambiati.some(k => !['sent', 'revenue'].includes(k))) throw new NonSupportato(t('Delle automazioni nei dati reali si può solo accendere o spegnere la regola.'));
      return;
    }
    await api(`/api/m/marketing/automazioni/${enc(prima.id)}`, 'POST', { attiva: !!dopo.on });
  },
};
