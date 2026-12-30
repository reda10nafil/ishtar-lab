// «Modifiche in attesa» nella finestra «Origine dei dati» (S02 dei salvataggi, UX-10, 27/12/2026): ogni modifica che il
// server dei dati del negozio non ha confermato, col valore voluto accanto a quello del database (ultima lettura), lo stato
// e le azioni. «Invia» rilegge l'elenco e la manda solo se il database non è cambiato nel frattempo; dopo un conflitto serve
// «Invia lo stesso»; «Scarta» e l'invio di una campagna chiedono un secondo clic. L'esito si legge qui, sotto il titolo: un
// avviso del pannello resterebbe dietro la finestra. Le voci del catalogo in coda partono da sole, quelle delle altre finestre
// aperte le ha in mano la loro finestra: qui si vedono e basta. Testi in attese-vista.mjs, motore in moduli.js (inviaAttesa,
// scartaAttesa).
import { daMostrare } from './attese.mjs';
import { vistaAttesa, fraseEsito } from './attese-vista.mjs';
import { FINESTRA, diario, tutteLeAttese, nelleAltreFinestre } from './attese.js';
import { t } from '../lingua/lingua.mjs';

const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const COMANDI = ['data-invia', 'data-forza', 'data-scarta', 'data-apri'];
const CONFERMA_MS = 5000;

export function sezioneAttese(el, moduli) {
  if (!el) return;
  // Titolo ed esito restano gli stessi elementi finché la finestra è aperta: un lettore di schermo legge l'esito solo se la
  // sua riga c'era già, e il fuoco può stare sul titolo mentre le righe si rifanno.
  el.innerHTML = '<h3 tabindex="-1" hidden></h3><p class="il-attese__esito" role="status"></p><div></div>';
  const titolo = el.querySelector('h3'), esito = el.querySelector('.il-attese__esito'), corpo = el.lastElementChild;
  let occupata = null;      // chiave della riga con un invio in corso
  let conferma = null;      // { chiave, comando } che aspetta il secondo clic
  let timer = 0;
  let turno = 0;            // un ridisegno superato da uno più recente non scrive niente
  // Le righe si rifanno da capo a ogni ridisegno: il fuoco della tastiera torna sullo stesso comando della stessa riga. Se quel
  // comando non c'è più (la riga è uscita, o «Invia» è diventato «Invia lo stesso») va sul titolo della sezione, mai su un altro
  // comando: un Invio di troppo scarterebbe la modifica o coprirebbe il valore scritto da un altro.
  let fuoco = null;
  const dici = testo => { esito.textContent = testo; };
  const scrivi = (intestazione, html) => {
    const a = document.activeElement;
    if (a && corpo.contains(a)) fuoco = { chiave: a.closest('[data-chiave]')?.dataset.chiave ?? null, comando: COMANDI.find(c => a.hasAttribute(c)) ?? 'data-scarta' };
    else if (a && a !== document.body && a !== el.closest('dialog')) fuoco = null; // il titolare è andato altrove
    titolo.textContent = intestazione;
    titolo.hidden = !intestazione;
    corpo.innerHTML = html;
    el.hidden = !html && !esito.textContent;
    if (!fuoco || occupata) return;
    const riga = [...corpo.querySelectorAll('[data-chiave]')].find(x => x.dataset.chiave === fuoco.chiave);
    (riga?.querySelector(`[${fuoco.comando}]:not(:disabled)`) ?? (el.hidden || titolo.hidden ? el.closest('dialog')?.querySelector('.il-close') : titolo))?.focus();
    fuoco = null;
  };
  const voce = (r, i, altrove) => {
    const catalogo = r.tipo === 'catalogo' ? window.IshtarCatalog : null;
    // Il nome dell'elenco è scritto nel record nella lingua di quel momento: si legge in quella di adesso.
    r = { ...r, etichetta: (r.tipo === 'catalogo' ? t('prodotti') : moduli.etichettaDi(r.elenco)) ?? r.etichetta };
    const letto = catalogo ? !!catalogo.ready && !catalogo.offline : moduli.reali.has(r.elenco) && !moduli.nonAggiornati.has(r.elenco);
    const valore = catalogo ? undefined : moduli.server.get(r.elenco);
    const riga = catalogo ? catalogo.server?.get(r.id) : r.id === '' ? valore : (Array.isArray(valore) ? valore.find(x => String(x?.id) === String(r.id)) : undefined);
    const v = vistaAttesa(r, { riga, letto, altrove, ...moduli.regoleDi(r.elenco), nomi: (k, id) => moduli.nomeDi(k, id) });
    const fermo = !!occupata, id = `il-attesa-${altrove ? 'altrove-' : ''}${i}`;
    // Gli stessi pulsanti tornano in ogni riga: chi usa un lettore di schermo sente anche di quale riga sono.
    const diRiga = `aria-describedby="${id}"`, chiede = comando => conferma?.chiave === r.chiave && conferma.comando === comando;
    const azioni = v.azioni.map(a => {
      if (a === 'scarta') return `<button type="button" class="btn btn--sm btn--ghost" data-scarta ${diRiga} ${fermo ? 'disabled' : ''}>${h(chiede('scarta') ? t('Scarta davvero') : t('Scarta'))}</button>`;
      const motivo = !letto ? t('Il database non è ancora stato letto: riprova quando il server risponde.') : '';
      const testo = occupata === r.chiave ? t('Invio…') : chiede('invia') ? t('Invia davvero') : a === 'forza' ? t('Invia lo stesso') : t('Invia');
      return `<button type="button" class="btn btn--sm${a === 'forza' ? '' : ' btn--primary'}" ${a === 'forza' ? 'data-forza' : 'data-invia'} ${v.conferma ? 'data-conferma' : ''} ${fermo || !letto ? 'disabled' : ''} ${motivo ? `title="${h(motivo)}"` : diRiga}>${h(testo)}</button>`;
    }).join('');
    const tabella = v.righe.length ? `<table class="il-attese__campi"><thead><tr>${v.intestazioni.map(x => `<th scope="col">${h(x)}</th>`).join('')}</tr></thead><tbody>${
      v.righe.map(x => `<tr><th scope="row">${h(x.campo)}</th><td>${h(x.tuo)}</td>${v.intestazioni.length > 2 ? `<td>${h(x.database ?? '—')}</td>` : ''}</tr>`).join('')}</tbody></table>` : '';
    // Una creazione non salvata non ha una scheda sua: il numero provvisorio di un ordine lo prende l'ordine dopo, e il collegamento
    // apriva quello di un altro cliente. Porta all'elenco.
    const scheda = String(r.pagina || ''), dove = r.operazione === 'crea' && scheda.endsWith(`/${encodeURIComponent(r.id)}`) ? scheda.slice(0, scheda.lastIndexOf('/')) : scheda;
    const pagina = !altrove && /^#\//.test(dove) ? `<a href="${h(dove)}" data-apri ${diRiga}>${h(t('Apri la pagina'))}</a>` : '';
    return `<li class="il-attese__voce" data-chiave="${h(r.chiave)}" data-stato="${h(r.stato)}"${v.conflitto ? ' data-conflitto' : ''}${altrove ? ' data-altrove' : ''}>
        <div class="il-attese__testa"><b id="${id}">${h(v.titolo)}</b><small>${h([v.cosa, v.quando].filter(Boolean).join(' · '))}</small></div>
        ${tabella}
        ${v.testo || pagina ? `<p class="il-attese__stato">${h(v.testo)} ${pagina}</p>` : ''}
        ${azioni ? `<div class="il-attese__azioni">${azioni}</div>` : ''}
      </li>`;
  };
  const disegna = async () => {
    const mio = ++turno;
    if (!el.isConnected) { window.removeEventListener('ishtar:attese', disegna); window.removeEventListener('ishtar:letture', disegna); return; }
    const reale = moduli.modalita === 'reale';
    let righe = reale ? daMostrare(diario.registri, FINESTRA) : [];
    // Durante «Invia» la modifica torna fra quelle della pagina: finché l'esito non arriva la sua riga resta qui, ferma.
    const inVolo = occupata && righe.every(r => r.chiave !== occupata) && [...diario.registri.values()].find(r => r.daAttesa === occupata);
    if (inVolo) righe = [...righe, { ...inVolo, chiave: occupata }].sort((a, b) => (a.creata || 0) - (b.creata || 0));
    let altrove = [], inDemo = 0;
    try {
      if (reale) altrove = await nelleAltreFinestre();
      else inDemo = (await tutteLeAttese()).length;
    } catch { /* archivio non leggibile: l'errore lo dice moduli.js */ }
    if (!el.isConnected || mio !== turno) return;
    if (!reale) return scrivi('', inDemo ? `<p class="il-attese__nota">${h(inDemo === 1 ? t('1 modifica dei dati reali aspetta il database: la trovi passando a «Dati reali».') : t('{n} modifiche dei dati reali aspettano il database: le trovi passando a «Dati reali».', { n: inDemo }))}</p>` : '');
    if (!righe.length && !altrove.length && !esito.textContent) return scrivi('', '');
    scrivi(t('Modifiche in attesa ({n})', { n: righe.length }), `${
      righe.length ? `<p class="il-attese__nota">${h(t('Restano su questo computer, anche chiudendo il pannello, finché il database non le conferma.'))}</p><ul class="il-attese__elenco">${righe.map((r, i) => voce(r, i, false)).join('')}</ul>` : ''}${
      altrove.length ? `<p class="il-attese__nota">${h(altrove.length === 1 ? t('In un’altra finestra aperta del pannello ce n’è 1: si invia o si scarta da lì.') : t('In altre finestre aperte del pannello ce ne sono {n}: si inviano o si scartano da lì.', { n: altrove.length }))}</p><ul class="il-attese__elenco">${altrove.map((r, i) => voce(r, i, true)).join('')}</ul>` : ''}`);
  };
  // Scartare perde la modifica e inviare una campagna fa partire le email: serve un secondo clic entro 5 secondi, e un doppio
  // clic non basta. Una rilettura arrivata fra i due clic ridisegna l'elenco ma non azzera la conferma.
  const confermato = (bottone, chiave, comando) => {
    clearTimeout(timer);
    if (conferma?.chiave === chiave && conferma.comando === comando) { conferma = null; return true; }
    const altra = conferma;
    conferma = { chiave, comando };
    bottone.textContent = comando === 'scarta' ? t('Scarta davvero') : t('Invia davvero');
    dici(comando === 'scarta' ? t('Scartandola la modifica si perde: premi di nuovo per confermare.') : t('Le email partono subito: premi di nuovo per confermare.'));
    timer = setTimeout(() => { conferma = null; dici(''); disegna(); }, CONFERMA_MS);
    if (altra) disegna();
    return false;
  };
  el.addEventListener('click', async e => {
    const bottone = e.target.closest('button[data-invia], button[data-forza], button[data-scarta]');
    if (e.target.closest('a[data-apri]')) { const d = el.closest('dialog'); d?.close(); d?.remove(); return; }
    if (!bottone || bottone.disabled || occupata) return;
    const chiave = bottone.closest('[data-chiave]')?.dataset.chiave, scarta = bottone.hasAttribute('data-scarta');
    if (!chiave) return;
    if (scarta || bottone.hasAttribute('data-conferma')) {
      if (e.detail > 1 || !confermato(bottone, chiave, scarta ? 'scarta' : 'invia')) return;
    }
    if (scarta) {
      dici(t('Modifica scartata.'));
      await moduli.scartaAttesa(chiave);
      return;
    }
    // Il timer della conferma di «Scarta» cancellerebbe l'esito di questo invio.
    clearTimeout(timer); conferma = null;
    occupata = chiave;
    dici('');
    disegna();
    let r;
    try { r = await moduli.inviaAttesa(chiave, bottone.hasAttribute('data-forza')); } catch { r = { esito: 'non-letto' }; }
    occupata = null;
    // Finestra chiusa prima della risposta: l'esito si dice con un avviso. Di un invio non riuscito lo ha già detto il motore.
    if (!el.isConnected) { if (r.esito !== 'non-inviata') moduli.avviso(fraseEsito(r), !['inviata', 'arrivata'].includes(r.esito) || !!r.note?.length); return; }
    dici(fraseEsito(r));
    await disegna();
    esito.scrollIntoView?.({ block: 'nearest' });
  });
  // Invio tenuto premuto: il browser ripete il clic, e il secondo confermerebbe da solo «Scarta» o l'invio di una campagna.
  el.addEventListener('keydown', e => { if (e.repeat && e.key === 'Enter' && e.target.closest?.('button')) e.preventDefault(); });
  window.addEventListener('ishtar:attese', disegna);
  window.addEventListener('ishtar:letture', disegna);
  disegna();
}
