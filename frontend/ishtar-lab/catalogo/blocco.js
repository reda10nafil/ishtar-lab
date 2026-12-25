// Finestra «Modifica in blocco» del Catalogo (piani, ticket 06: CAT-05). Si apre dalla barra dei prodotti scelti
// (moduli/prodotti.js) con window.IshtarCatalog.blocco(ids, {azione}). Mostra l'anteprima di tutte le righe (prima → dopo,
// e chi resta com'è con il motivo), poi manda al server un prodotto alla volta con il valore di partenza: se intanto è
// cambiato altrove il server rifiuta quella riga (412) e le altre vanno avanti. Tutto finisce in un lotto (lo storico in
// «Importa ed esporta»), annullabile come un'importazione. La logica senza DOM è in blocco.mjs.
// I campi aggiunti dopo l'apertura portano già le classi del kit che ctrl.modal() dà solo a quelli iniziali.
import {t} from '../lingua/lingua.mjs';
import {dalServer} from '../lingua/server.mjs';
import {STATI,GENERI,MASSIMO,attributiPer,piano,corpoRiga,nomeStato,nomeCampo,mostraValore,nuovaOperazione,riepilogoBlocco} from './blocco.mjs';
import {svuotaSelezione} from '../moduli/selezione.mjs';
import {scaricaEsito} from './strumenti.js';

const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const opzioni=(voci,scelta)=>voci.map(([v,nome])=>`<option value="${h(v)}" ${v===scelta?'selected':''}>${h(nome)}</option>`).join('');
const genere=v=>v==='Uomo'||v==='Donna'?t(v):v;

/** Campo del valore per l'attributo scelto, nel tipo del campo. Vuoto = svuota (se il campo non è obbligatorio). */
function campoValore(a){
  const nome=t('Nuovo valore');
  if(!a)return '';
  if(a.id==='gender')return `<label class="il-field field"><span>${nome}</span><select class="select" data-valore>${opzioni(GENERI.map(v=>[v,genere(v)]),'')}</select></label>`;
  if(a.tipo==='select')return `<label class="il-field field"><span>${nome}</span><select class="select" data-valore><option value="">${h(t('vuoto'))}</option>${opzioni(a.opzioni.map(v=>[v,v]),'')}</select></label>`;
  if(a.tipo==='boolean')return `<label class="il-field field"><span>${nome}</span><select class="select" data-valore><option value="">${h(t('vuoto'))}</option>${opzioni([['Sì',t('Sì')],['No',t('No')]],'')}</select></label>`;
  const tipo=a.tipo==='date'?'date':'text',extra=a.tipo==='number'?'inputmode="decimal"':a.tipo==='color'?'placeholder="#rrggbb"':'';
  return `<label class="il-field field"><span>${nome}</span><input class="input" data-valore type="${tipo}" autocomplete="off" ${extra}></label>`;
}

/** Testo dell'esito di una riga dell'anteprima. */
function esitoRiga(r){
  if(r.esito==='cambia')return r.avviso?`${t('da cambiare')}: ${r.avviso}`:t('da cambiare');
  if(r.motivo)return r.motivo;
  return t('già così');
}

const cella=(r,v)=>r.prima===undefined&&r.dopo===undefined?'—':h(r.campo==='conferma'?v:mostraValore(r.campo,v));

export async function apriBlocco(ctrl,api,ids,scelta={}){
  // Si parte dai prodotti salvati: prima i salvataggi in coda, poi si rilegge il database (come l'importazione).
  clearTimeout(ctrl.changeTimer);await ctrl.flush();
  if(ctrl.pendingWrites?.size)throw Error(t('Ci sono modifiche non ancora salvate perché il server non risponde: nessun dato modificato. Riprovare quando scompare l\'avviso «in attesa di salvataggio».'));
  try{await ctrl.leggi();}catch(e){throw Error(t('Catalogo non raggiungibile ({motivo}): nessun dato modificato.',{motivo:e.message}));}
  const voluti=new Set(ids),prodotti=ctrl.data.products.filter(p=>voluti.has(p.id));
  if(!prodotti.length)throw Error(t('I prodotti scelti non ci sono più: nessun dato modificato.'));
  if(prodotti.length>MASSIMO)throw Error(t('Al massimo {n} prodotti per volta: togline qualcuno dalla selezione.',{n:MASSIMO}));
  const campi=ctrl.data.fields||[],attributi=attributiPer(prodotti,campi);
  const tipo0=['stato','prezzo','attributo','conferma'].includes(scelta.azione?.tipo)?scelta.azione.tipo:'stato';
  const titolo=tipo0==='conferma'?t('Conferma dei prezzi dimostrativi'):t('Modifica in blocco');
  const scelti=prodotti.length===1?t('1 prodotto scelto. Controlla l’anteprima: finché non premi «Applica» nessun dato cambia.'):t('{n} prodotti scelti. Controlla l’anteprima: finché non premi «Applica» nessun dato cambia.',{n:prodotti.length});
  const mancano=ids.length-prodotti.length;
  const dialog=ctrl.modal(titolo,`<p>${h(scelti)}${mancano>0?` <span class="il-help">${h(t('{n} non più presenti nel catalogo: esclusi.',{n:mancano}))}</span>`:''}</p>
    <div class="il-form-grid"><label class="il-field field"><span>${t('Cosa cambiare')}</span><select class="select" data-azione>${opzioni([['stato',t('Stato')],['prezzo',t('Prezzo')],['attributo',t('Attributo')],['conferma',t('Conferma dei prezzi dimostrativi')]],tipo0)}</select></label><div class="il-form-grid il-blocco-parametri" data-parametri></div></div>
    <p class="il-help" data-aiuto></p><div class="il-preview" data-anteprima></div><div class="il-progress" role="status" aria-live="polite"></div><p class="il-form-error" role="alert"></p>
    <footer><button type="button" class="il-secondary" data-ferma hidden>${t('Interrompi dopo il prodotto corrente')}</button><button type="button" class="il-primary" data-applica disabled></button></footer>`,true);
  const $=s=>dialog.querySelector(s),parametri=$('[data-parametri]'),errore=$('.il-form-error'),stato=$('.il-progress'),applica=$('[data-applica]');
  let corrente=null;

  // Parametri dell'azione: cambiano con l'azione (e, per gli attributi, con il campo scelto).
  const disegnaParametri=()=>{
    const tipo=$('[data-azione]').value;$('[data-aiuto]').textContent='';
    if(tipo==='stato')parametri.innerHTML=`<label class="il-field field"><span>${t('Nuovo stato')}</span><select class="select" data-valore>${opzioni(STATI.map(s=>[s,nomeStato(s)]),'draft')}</select></label>`;
    else if(tipo==='prezzo')parametri.innerHTML=`<label class="il-field field"><span>${t('Come')}</span><select class="select" data-modo>${opzioni([['imposta',t('Imposta un prezzo')],['aumenta',t('Aumenta in percentuale')],['diminuisci',t('Diminuisci in percentuale')]],'imposta')}</select></label><label class="il-field field"><span data-etichetta-valore>${t('Nuovo prezzo')}</span><input class="input" data-valore type="text" inputmode="decimal" autocomplete="off"></label>`;
    else if(tipo==='attributo'){
      parametri.innerHTML=`<label class="il-field field"><span>${t('Campo')}</span><select class="select" data-campo>${opzioni(attributi.map(a=>[a.id,a.campo?nomeCampo(a.id,campi):nomeCampo(a.id).charAt(0).toUpperCase()+nomeCampo(a.id).slice(1)]),attributi[0]?.id)}</select></label><div data-campo-valore>${campoValore(attributi[0])}</div>`;
      $('[data-aiuto]').textContent=t('Un valore vuoto svuota il campo, se non è obbligatorio. Si possono scegliere solo i campi validi per tutti i prodotti scelti.');
    }else{parametri.innerHTML='';$('[data-aiuto]').textContent=t('Si confermano prezzo e, dove serve, costo come sono adesso. Un prodotto con dati dimostrativi si può pubblicare solo con il prezzo confermato.');}
    anteprima();
  };
  // Azione letta dai campi della finestra; null se manca un valore.
  const leggiAzione=()=>{
    const tipo=$('[data-azione]').value,valore=$('[data-valore]')?.value;
    if(tipo==='stato')return {tipo,valore};
    if(tipo==='prezzo'){const n=Number(String(valore??'').trim().replace(',','.'));return String(valore??'').trim()===''||!Number.isFinite(n)||n<0?null:{tipo,modo:$('[data-modo]').value,valore:n};}
    if(tipo==='attributo')return $('[data-campo]')?{tipo,campo:$('[data-campo]').value,valore:valore??''}:null;
    return {tipo:'conferma'};
  };
  const anteprima=()=>{
    errore.textContent='';const azione=leggiAzione();corrente=null;
    if(!azione){$('[data-anteprima]').innerHTML=`<p class="il-help">${t('Scrivi il valore per vedere l’anteprima.')}</p>`;applica.disabled=true;applica.textContent=t('Applica');return;}
    const pianoOra=piano(prodotti,azione,{campi});corrente={azione,...pianoOra};
    const lasciati=pianoOra.saltati+pianoOra.invariati;
    const conti=[t('{n} da cambiare',{n:pianoOra.cambiano}),lasciati===1?t('1 lasciato com’era'):t('{n} lasciati com’erano',{n:lasciati}),...(pianoOra.avvisi?[t('{n} con un avviso',{n:pianoOra.avvisi})]:[])];
    $('[data-anteprima]').innerHTML=`<p><b>${h(conti.join(' · '))}</b></p><div class="il-table"><table><thead><tr><th>${t('Prodotto')}</th><th>${t('Prima')}</th><th>${t('Dopo')}</th><th>${t('Esito')}</th></tr></thead><tbody>${pianoOra.righe.map(r=>`<tr class="${r.esito==='cambia'?'':'il-blocco-lasciata'}"><td><b>${h(r.p.name)}</b><br><span class="il-help">${h(r.p.sku)}</span></td><td>${cella(r,r.prima)}</td><td>${cella(r,r.dopo)}</td><td>${h(esitoRiga(r))}</td></tr>`).join('')}</tbody></table></div><p class="il-help">${t('Anteprima pronta. Nessun dato è stato ancora modificato.')}</p>`;
    const n=pianoOra.cambiano;applica.disabled=!n;
    applica.textContent=azione.tipo==='conferma'?(n===1?t('Conferma 1 prezzo'):t('Conferma {n} prezzi',{n})):(n===1?t('Applica a 1 prodotto'):t('Applica a {n} prodotti',{n}));
  };
  dialog.addEventListener('change',e=>{
    if(ctrl.busy)return;
    if(e.target.matches('[data-azione]'))return disegnaParametri();
    if(e.target.matches('[data-campo]')){$('[data-campo-valore]').innerHTML=campoValore(attributi.find(a=>a.id===e.target.value));return anteprima();}
    if(e.target.matches('[data-modo]'))$('[data-etichetta-valore]').textContent=e.target.value==='imposta'?t('Nuovo prezzo'):t('Percentuale');
    anteprima();
  });
  dialog.addEventListener('input',e=>{if(!ctrl.busy&&e.target.matches('input[data-valore]'))anteprima();});
  $('[data-ferma]').onclick=()=>{ctrl.cancelBlocco=true;$('[data-ferma]').disabled=true;};
  applica.onclick=async()=>{
    if(!corrente||!corrente.cambiano)return;
    const {azione,righe}=corrente;
    ctrl.busy=true;ctrl.cancelBlocco=false;applica.disabled=true;$('[data-ferma]').hidden=false;dialog.querySelectorAll('select,input').forEach(x=>x.disabled=true);
    const conteggi={aggiornato:0,saltato:0,invariato:0,errore:0},falliti=[],pendenti=[];let lotto=null,interrotta=false;
    const svuota=async()=>{while(lotto&&pendenti.length)await api(`/api/m/ishtar/lotti/${lotto.id}`,{righe:pendenti.splice(0,500)});};
    try{
      // Il lotto fa da storico: azione nella mappatura, una riga per prodotto (riga = posizione nell'anteprima + 2).
      lotto=(await api('/api/m/ishtar/lotti',{tipo:'blocco',operazione:nuovaOperazione(),righe_totali:righe.length,azione})).lotto;
      for(let i=0;i<righe.length;i++){
        const r=righe[i],riga=i+2;
        if(ctrl.cancelBlocco){interrotta=true;break;}
        stato.textContent=t('Modifica {n}/{totale}: {nome}',{n:i+1,totale:righe.length,nome:r.p.name});
        if(r.esito!=='cambia'){conteggi[r.esito]++;pendenti.push({riga,sku:r.p.sku,esito:r.esito,...(r.motivo?{motivo:String(r.motivo).slice(0,2000)}:{})});continue;}
        try{await api('/api/catalogo',corpoRiga(r,{id:lotto.id,riga}));conteggi.aggiornato++;}
        catch(err){
          conteggi.errore++;falliti.push(`${r.p.sku}: ${err.message}`);pendenti.push({riga,sku:r.p.sku,esito:'errore',motivo:String(err.message).slice(0,2000)});
          // Server irraggiungibile: inutile andare avanti; le righe già scritte restano e si annullano dallo storico.
          if(err.stato===0){interrotta=true;break;}
        }
        if(pendenti.length>=200)await svuota();
      }
      await svuota();
      // Una modifica in blocco non si riprende: interrotta o finita, il lotto si chiude e resta annullabile.
      await api(`/api/m/ishtar/lotti/${lotto.id}`,{concludi:true});
    }catch(err){
      errore.textContent=dalServer(err.message)||err.message;
      if(!lotto){ctrl.busy=false;$('[data-ferma]').hidden=true;dialog.querySelectorAll('select,input').forEach(x=>x.disabled=false);applica.disabled=false;stato.textContent='';return;}
      interrotta=true;
    }finally{ctrl.busy=false;}
    const riepilogo=riepilogoBlocco({conteggi,mappatura:{azione}});
    const messaggio=`${t('Modifica in blocco: {riepilogo}.',{riepilogo})}${interrotta?' '+t('Interrotta: le modifiche già fatte restano e si annullano da «Importa ed esporta».'):''}`;
    svuotaSelezione();await ctrl.leggi().catch(()=>{});
    if(!falliti.length&&!errore.textContent){dialog.close();ctrl.notice(messaggio);return;}
    // Con errori la finestra resta, con l'elenco e il resoconto da scaricare.
    $('[data-ferma]').hidden=true;stato.textContent=messaggio;
    $('[data-anteprima]').innerHTML=falliti.length?`<pre>${h(falliti.slice(0,50).join('\n'))}${falliti.length>50?'\n…':''}</pre>`:'';
    applica.textContent=t('Scarica esito');applica.disabled=false;
    applica.onclick=()=>scaricaEsito(ctrl,api,lotto.id).catch(e=>{errore.textContent=e.message;});
  };
  disegnaParametri();
  return dialog;
}
