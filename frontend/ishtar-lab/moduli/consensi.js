// Consenso alle email del negozio: finestre della scheda cliente e di Segmenti (piani, ticket 10a: CRM-02).
//
// Il bundle dei clienti (tools/bundle-p10a.mjs) passa di qui per la riga «Newsletter» della scheda: l'interruttore non cambia più il
// consenso da solo. Accenderlo chiede dove il cliente ha detto sì e che cosa vuole ricevere; se si era tolto, prima mostra quando e chiede
// di confermare che lo ha chiesto di nuovo. Spegnerlo chiede conferma, perché l'indirizzo finisce fra gli esclusi. «Dettagli» mostra la
// storia. Le scritture restano quelle di sempre: cambiano lo stato del pannello e le salva l'adattatore dei clienti (clienti.mjs).
// Regole e parole in consensi.mjs. Testi con t(): inglese in lingua/testi/moduli-clienti.mjs.
import { wt as stato, it as cambia, F as avvisa } from '../assets/kit-BLRx7j0_.js';
import { h, finestra, conferma, oraPannello } from './board.js';
import { poi } from './esiti.mjs';
import { scelteFonte, scelteFinalita, rigaConsenso, voceStoria, finalitaDi, conSi, conNo } from './consensi.mjs';
import { t, data, ora } from '../lingua/lingua.mjs';

export { rigaConsenso as riga, scelteNuovo, nuovoCliente } from './consensi.mjs';
export const parole = { dettagli: t('Dettagli'), dettagliDi: t('Dettagli del consenso alle email') };

const moduli = () => window.IshtarModuli;
const reale = () => moduli()?.modalita === 'reale';
const quando = v => `${data(v)}, ${ora(v)}`;

// Il cliente com'è adesso nella pagina. Si aspetta un salvataggio in corso: dopo un «togli» appena partito la data della revoca, che
// serve per riaccendere, la conosce solo il server.
async function clienteDi(id) {
  if (reale()) await moduli().fermo?.();
  return (stato.customers || []).find(c => String(c.id) === String(id));
}

// `detto` dice com'è andata (esiti.mjs) e va chiamato nello stesso istante della modifica.
function scrivi(c, campi, detto) {
  cambia(s => { Object.assign(s.customers.find(x => x.id === c.id) ?? {}, campi); });
  detto?.(campi.consent);
}

// Interruttore della scheda.
export async function scegli(id, acceso, detto) {
  const c = await clienteDi(id);
  if (!c || !!c.consent === acceso) return;
  if (acceso) return apriModulo(c, detto);
  const si = await conferma({
    titolo: t('Togliere {nome} dalle email?', { nome: c.name }),
    testo: t('Non riceverà più campagne né messaggi automatici. Il suo indirizzo resta fra gli esclusi anche se il cliente viene eliminato o importato di nuovo.'),
    nota: t('Se un giorno le rivuole, le riaccendi da qui.'),
    si: t('Togli dalle email'),
  });
  if (si) scrivi(c, conNo(oraPannello()), detto);
}

export async function dettagli(id) {
  const c = await clienteDi(id);
  if (c) apriModulo(c);
}

function apriModulo(c, detto) {
  const accendi = !!detto, tolto = !c.consent && c.consentOff, modulo = accendi || c.consent;
  const scelte = accendi ? scelteFinalita().map(f => f.id) : finalitaDi(c);
  const { d, chiudi } = finestra(accendi ? t('{nome} vuole ricevere le email?', { nome: c.name }) : t('Consenso alle email di {nome}', { nome: c.name }), `
    ${accendi && !tolto ? '' : `<p${tolto && accendi ? ' class="il-seg__avviso"' : ''}>${h(rigaConsenso(c))}.${tolto && accendi ? ` ${h(t('Riaccendile solo se te lo ha chiesto dopo quella data.'))}` : ''}</p>`}
    ${modulo ? `<form novalidate class="il-cons">
      <label class="il-field il-full"><span>${h(t('Dove ha detto sì'))}</span><select name="fonte"><option value="">${h(t('Scegli…'))}</option>${scelteFonte().map(f => `<option value="${f.id}"${!accendi && f.id === c.consentFrom ? ' selected' : ''}>${h(f.testo)}</option>`).join('')}</select></label>
      <fieldset class="il-field il-full"><legend>${h(t('Che cosa vuole ricevere'))}</legend>${scelteFinalita().map(f => `<label class="il-cons__spunta"><input type="checkbox" name="finalita" value="${f.id}"${scelte.includes(f.id) ? ' checked' : ''}> ${h(f.testo)}</label>`).join('')}</fieldset>
      ${tolto ? `<label class="il-cons__spunta"><input type="checkbox" name="dinuovo"> ${h(t('Sì, me lo ha chiesto di nuovo'))}</label>` : ''}
      <p class="il-form-error" role="alert"></p>
      <footer><button type="button" class="btn" data-no>${h(t('Annulla'))}</button><button type="submit" class="btn btn--primary">${h(accendi ? t('Iscrivi') : t('Salva'))}</button></footer>
    </form>` : ''}
    ${accendi ? '' : `<section class="il-cons__storia"><div class="section-label">${h(t('Storia'))}</div><div data-storia aria-live="polite"><p class="il-help">${h(reale() ? t('Carico la storia…') : t('Con i dati dimostrativi la storia non si conserva.'))}</p></div></section>`}`);
  if (!accendi && reale()) mostraStoria(d.querySelector('[data-storia]'), c.id);
  const form = d.querySelector('form');
  if (!form) return;
  form.querySelector('[data-no]').onclick = chiudi;
  form.onsubmit = e => {
    e.preventDefault();
    const fonte = form.elements.fonte.value, finalita = [...form.querySelectorAll('[name=finalita]:checked')].map(x => x.value);
    // Di chi era iscritto prima la fonte può restare sconosciuta: le finalità si cambiano lo stesso.
    const manca = accendi && !fonte ? [t('Scegli dove ha detto sì.'), form.elements.fonte]
      : !finalita.length ? [accendi ? t('Scegli almeno un tipo di email.') : t('Scegli almeno un tipo di email. Per toglierle tutte spegni l’interruttore.'), form.querySelector('[name=finalita]')]
        : tolto && !form.elements.dinuovo.checked ? [t('Conferma che te lo ha chiesto di nuovo.'), form.elements.dinuovo] : null;
    d.querySelector('.il-form-error').textContent = manca?.[0] ?? '';
    if (manca) { manca[1].focus(); return; }
    chiudi();
    scrivi(c, conSi(c, { fonte: fonte || c.consentFrom || '', finalita, ora: oraPannello() }), detto ?? (() => poi('customers', avvisa, t('Preferenze di {nome} salvate', { nome: c.name }))));
  };
  form.elements.fonte.focus();
}

const vociStoria = righe => `<div class="lines">${righe.map(r => {
  const v = voceStoria(r);
  return `<div class="lines__row"><span class="cell__text"><b>${h(v.titolo)}</b><small>${h([quando(r.quando), v.dettagli].filter(Boolean).join(' · '))}</small></span></div>`;
}).join('')}</div>`;

async function mostraStoria(dove, id) {
  try {
    const { storia_consensi: righe = [] } = await moduli().apiServer(`/api/m/clienti/${encodeURIComponent(id)}`);
    dove.innerHTML = righe.length ? vociStoria(righe) : `<p class="il-help">${h(t('In questa scheda non ci sono scelte registrate: si annotano dal 31 dicembre 2026.'))}</p>`;
  } catch (e) {
    dove.innerHTML = `<p class="il-form-error">${h(t('Storia non disponibile: {motivo}', { motivo: e.message }))}</p>`;
  }
}

// Segmenti › «Esclusi dalle email»: solo da leggere. Dell'indirizzo il server tiene l'impronta, quindi chi non è più cliente non ha nome.
export async function mostraEsclusi() {
  const { d } = finestra(t('Esclusi dalle email'), `<p>${h(t('Chi ha chiesto di non ricevere più email. Nessuna campagna e nessun messaggio automatico parte verso questi indirizzi, nemmeno dopo un’importazione.'))}</p>
    <div data-esclusi aria-live="polite"><p class="il-help">${h(t('Carico l’elenco…'))}</p></div>`);
  const dove = d.querySelector('[data-esclusi]');
  try {
    const { esclusioni = [] } = await moduli().apiServer('/api/m/clienti/esclusioni');
    dove.innerHTML = esclusioni.length ? `<div class="lines">${esclusioni.map(x => `<div class="lines__row"><span class="cell__text"><b>${h(x.cliente ? x.cliente.nome || x.cliente.email : t('Non è più fra i clienti'))}</b><small>${h([x.cliente?.nome && x.cliente.email, rigaConsenso({ consentOff: x.quando, consentFrom: x.fonte })].filter(Boolean).join(' · '))}</small></span></div>`).join('')}</div>`
      : `<p class="il-help">${h(t('Nessuno, per ora.'))}</p>`;
  } catch (e) {
    dove.innerHTML = `<p class="il-form-error">${h(t('Elenco non disponibile: {motivo}', { motivo: e.message }))}</p>`;
  }
}
