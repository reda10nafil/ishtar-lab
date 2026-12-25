// Finestra «Importa ed esporta» della pagina Prodotti (piani, ticket 05): importazioni precedenti con resoconto da
// scaricare e annullamento (IMP-02, IMP-04, IMP-10); dal ticket 06 anche lo storico delle modifiche in blocco (CAT-05). Usa la finestra del catalogo (this.modal) e le sue classi; la logica
// senza DOM sta in lotti.mjs. Si apre dal comando della pagina (window.IshtarCatalog.strumenti).
import {t,data,ora} from '../lingua/lingua.mjs';
import {dalServer} from '../lingua/server.mjs';
import {scarica} from '../moduli/scarica.js';
import {esitoCsv,nomeFileEsito,riepilogoLotto,annullabile,pesoLeggibile,testoAnnullamento} from './lotti.mjs';
import {ultimeVersioni} from './profili.mjs';
import {improntaFile} from './lotti.mjs';
import {abbina,aggiungiFoto} from './foto.mjs';
import {catalogoCsv,nomeFileCatalogo,tabellaCatalogo} from './esporta.mjs';
import {xlsx} from './xlsx.mjs';
import {descriviAzione,riepilogoBlocco} from './blocco.mjs';

const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statoLotto=l=>l.stato==='aperto'?t('interrotta: ricaricare lo stesso file per riprenderla'):l.stato==='annullato'?(annullabile(l)?t('annullamento a metà'):t('annullata')):t('conclusa');

/** Una foto per richiesta (IMP-06): il server la controlla, la registra e sceglie il nome nell'archivio. */
export async function caricaFoto(api,file){
  const contenuto=await new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]??'');r.onerror=()=>ko(Error(t('File non leggibile')));r.readAsDataURL(file);});
  return (await api('/api/foto',{nome:file.name,contenuto})).foto;
}

/** Etichette dei campi nei resoconti: quelli del catalogo con il loro nome, i personalizzati con l'etichetta salvata. */
export function etichettaCampo(campi=[]){
  const nomi={name:t('nome'),description:t('descrizione'),category:t('categoria'),gender:t('destinazione'),size:t('taglia'),color:t('colore'),material:t('materiale'),
    price:t('prezzo'),cost:t('costo'),stock:t('scorte'),status:t('stato'),demo:t('demo'),photos:t('foto'),reorder:t('punto di riordino'),conferma:t('conferma del prezzo')};
  return k=>k.startsWith('custom.')?(campi.find(f=>f.id===k.slice(7))?.label??k.slice(7)):(nomi[k]??k);
}

/** Resoconto di un lotto in CSV, letto dal server ogni volta: vale anche giorni dopo l'importazione. */
export async function scaricaEsito(ctrl,api,id){
  const dettaglio=await api(`/api/m/ishtar/lotti/${encodeURIComponent(id)}`);
  scarica(esitoCsv(dettaglio,etichettaCampo(ctrl.data?.fields)),nomeFileEsito(dettaglio.lotto));
}

function rigaLotto(l){
  const azioni=[`<button type="button" class="btn il-secondary" data-esito="${h(l.id)}">${t('Scarica esito')}</button>`];
  if(annullabile(l))azioni.push(`<button type="button" class="btn il-secondary" data-annulla="${h(l.id)}" data-nome="${h(l.nome_file)}">${l.stato==='annullato'?t('Completa l’annullamento'):t('Annulla importazione')}</button>`);
  return `<tr><td>${h(data(l.created_at))} ${h(ora(l.created_at))}</td><td><b>${h(l.nome_file)}</b><br><span class="il-help">${h(pesoLeggibile(l.peso))} · ${h(l.codifica)} · ${t('impronta')} <code title="${h(l.impronta)}">${h(String(l.impronta).slice(0,10))}…</code></span></td><td>${l.righe_totali}</td><td>${h(riepilogoLotto(l.conteggi))}</td><td>${h(statoLotto(l))}</td><td>${azioni.join(' ')}</td></tr>`;
}

// Modifiche in blocco (ticket 06): l'azione al posto del file; un lotto aperto è una modifica fermata a metà (la
// finestra lo chiude sempre, anche interrotta: succede solo se il server non ha risposto alla chiusura).
const statoBlocco=l=>l.stato==='aperto'?t('interrotta'):l.stato==='annullato'?(annullabile(l)?t('annullamento a metà'):t('annullata')):t('conclusa');
function rigaBlocco(l,campi){
  const azione=descriviAzione(l.mappatura?.azione,campi),azioni=[`<button type="button" class="btn il-secondary" data-esito="${h(l.id)}">${t('Scarica esito')}</button>`];
  if(annullabile(l))azioni.push(`<button type="button" class="btn il-secondary" data-annulla="${h(l.id)}" data-blocco data-nome="${h(azione)}">${l.stato==='annullato'?t('Completa l’annullamento'):t('Annulla modifica')}</button>`);
  return `<tr><td>${h(data(l.created_at))} ${h(ora(l.created_at))}</td><td><b>${h(azione)}</b></td><td>${l.righe_totali}</td><td>${h(riepilogoBlocco(l))}</td><td>${h(statoBlocco(l))}</td><td>${azioni.join(' ')}</td></tr>`;
}

/** Finestra degli strumenti: importazioni precedenti; le sezioni dei ticket successivi si aggiungono qui. */
export async function apriStrumenti(ctrl,api){
  const dialog=ctrl.modal(t('Importa ed esporta'),`<section data-lotti><h3>${t('Importazioni CSV')}</h3><p class="il-help">${t('Ogni importazione tiene il file d’origine (nome, peso, impronta), l’esito di ogni riga e i valori scritti. L’annullamento riporta ai valori di prima solo ciò che nessuno ha cambiato dopo.')}</p><div class="il-progress" role="status" aria-live="polite">${t('Lettura delle importazioni…')}</div><div class="il-table" data-elenco></div><div data-conferma></div><p class="il-form-error" role="alert"></p></section><section data-blocchi><h3>${t('Modifiche in blocco')}</h3><p class="il-help">${t('Ogni modifica in blocco tiene l’azione, l’esito di ogni prodotto e i valori di prima. L’annullamento riporta ai valori di prima solo ciò che nessuno ha cambiato dopo; una conferma dei prezzi si ritira solo se nessuno ha pubblicato il prodotto o confermato di nuovo.')}</p><div class="il-progress" role="status" aria-live="polite">${t('Lettura delle modifiche in blocco…')}</div><div class="il-table" data-elenco-blocchi></div><div data-conferma></div><p class="il-form-error" role="alert"></p></section><section data-profili><h3>${t('Profili dei fornitori')}</h3><div class="il-table" data-elenco-profili><p class="il-help">${t('Lettura dei profili…')}</p></div></section>${sezioniFoto()}<section data-esporta><h3>${t('Esporta il catalogo')}</h3><p class="il-help">${t('Tutti i prodotti letti adesso dal database, con i campi personalizzati e una riga per variante. Il CSV si reimporta così com’è: senza modifiche non cambia nulla. L’XLSX serve per leggerlo e condividerlo.')}</p><button type="button" class="btn il-secondary" data-esporta-csv>${t('Esporta CSV')}</button> <button type="button" class="btn il-secondary" data-esporta-xlsx>${t('Esporta XLSX')}</button><p class="il-progress" role="status" aria-live="polite" data-esporta-stato></p></section><footer><button type="button" class="il-primary" data-scegli-csv>${t('Importa CSV')}</button></footer>`,true);
  const stato=dialog.querySelector('[data-lotti] .il-progress'),errore=dialog.querySelector('[data-lotti] .il-form-error');
  // Ogni sezione con un elenco di lotti (importazioni CSV e modifiche in blocco) ha il suo stato, errore e riquadro di conferma.
  const sezione=el=>{const s=el.closest('[data-blocchi]')??dialog.querySelector('[data-lotti]');return {box:s.querySelector('[data-conferma]'),stato:s.querySelector('.il-progress'),errore:s.querySelector('.il-form-error')};};
  dialog.querySelector('[data-scegli-csv]').onclick=()=>{dialog.close();ctrl.importChoose?.();};
  const carica=async()=>{
    try{
      const {lotti}=await api('/api/m/ishtar/lotti');
      dialog.querySelector('[data-elenco]').innerHTML=lotti.length?`<table><thead><tr><th>${t('Quando')}</th><th>${t('File')}</th><th>${t('Righe')}</th><th>${t('Esito')}</th><th>${t('Stato')}</th><th></th></tr></thead><tbody>${lotti.map(rigaLotto).join('')}</tbody></table>`:'';
      stato.textContent=lotti.length?'':t('Nessuna importazione registrata finora.');
    }catch(e){stato.textContent='';errore.textContent=e.message;}
  };
  const blocchi=dialog.querySelector('[data-blocchi]'),statoBlocchi=blocchi.querySelector('.il-progress');
  const caricaBlocchi=async()=>{
    try{
      const {lotti}=await api('/api/m/ishtar/lotti?tipo=blocco'),campi=ctrl.data?.fields;
      blocchi.querySelector('[data-elenco-blocchi]').innerHTML=lotti.length?`<table><thead><tr><th>${t('Quando')}</th><th>${t('Modifica')}</th><th>${t('Prodotti')}</th><th>${t('Esito')}</th><th>${t('Stato')}</th><th></th></tr></thead><tbody>${lotti.map(l=>rigaBlocco(l,campi)).join('')}</tbody></table>`:'';
      statoBlocchi.textContent=lotti.length?'':t('Nessuna modifica in blocco registrata finora.');
    }catch(e){statoBlocchi.textContent='';blocchi.querySelector('.il-form-error').textContent=e.message;}
  };
  dialog.addEventListener('click',async e=>{
    const esito=e.target.closest('[data-esito]'),annulla=e.target.closest('[data-annulla]');
    if(esito){const {errore}=sezione(esito);esito.disabled=true;errore.textContent='';try{await scaricaEsito(ctrl,api,esito.dataset.esito);}catch(err){errore.textContent=err.message;}finally{esito.disabled=false;}return;}
    if(!annulla)return;
    // Conferma nella stessa finestra: cosa succede e cosa resta, prima di scrivere.
    const id=annulla.dataset.annulla,blocco=annulla.hasAttribute('data-blocco'),{box,stato,errore}=sezione(annulla);
    const domanda=blocco?`<b>${t('Annullare la modifica in blocco «{azione}»?',{azione:h(annulla.dataset.nome)})}</b> ${t('I valori scritti tornano a quelli di prima dove nessuno li ha cambiati dopo; una conferma dei prezzi si ritira se nessuno ha pubblicato il prodotto o confermato di nuovo. Il resto resta ed è indicato nel resoconto.')}`
      :`<b>${t('Annullare l’importazione di «{file}»?',{file:h(annulla.dataset.nome)})}</b> ${t('I valori scritti tornano a quelli di prima dove nessuno li ha cambiati dopo; i prodotti creati e rimasti intatti, senza vendite né riserve, vengono tolti. Il resto resta ed è indicato nel resoconto.')}`;
    box.innerHTML=`<p>${domanda}</p><footer><button type="button" class="btn il-secondary" data-no>${t('Non annullare')}</button><button type="button" class="btn btn--primary il-primary" data-si>${blocco?t('Annulla modifica'):t('Annulla importazione')}</button></footer>`;
    box.querySelector('[data-no]').onclick=()=>{box.innerHTML='';};
    box.querySelector('[data-si]').onclick=async ev=>{
      ev.target.disabled=true;ctrl.busy=true;errore.textContent='';const fatte=[];
      try{
        let giro;do{giro=await api(`/api/m/ishtar/lotti/${encodeURIComponent(id)}`,{annulla:true});fatte.push(...giro.fatte);stato.textContent=t('Annullamento: {n} righe ripercorse, {restano} da fare…',{n:fatte.length,restano:giro.restano});}while(giro.restano>0);
        const tolti=fatte.filter(f=>f.annullamento.esito==='rimosso').length,lasciate=fatte.filter(f=>f.annullamento.esito!=='ripristinata'&&f.annullamento.esito!=='rimosso');
        const etichetta=etichettaCampo(ctrl.data?.fields);
        const fatto=blocco?t('Modifica annullata. Prodotti ripercorsi: {n}; lasciati in tutto o in parte: {lasciate}.',{n:fatte.length,lasciate:lasciate.length})
          :t('Importazione annullata: {n} righe ripercorse, {tolti} prodotti tolti, {lasciate} righe lasciate in tutto o in parte.',{n:fatte.length,tolti,lasciate:lasciate.length});
        box.innerHTML=`<p>${fatto}</p>${lasciate.length?`<pre>${h(lasciate.slice(0,20).map(f=>`${f.sku}: ${testoAnnullamento(f.annullamento,etichetta)}`).join('\n'))}</pre>`:''}`;
        stato.textContent='';await ctrl.leggi().catch(()=>{});await (blocco?caricaBlocchi():carica());
      }catch(err){errore.textContent=dalServer(err.message)||err.message;await (blocco?caricaBlocchi():carica());}
      finally{ctrl.busy=false;}
    };
  });
  // Profili (IMP-03): l'ultima versione di ogni fornitore, con quante ce ne sono; si salvano dalla finestra di importazione.
  api('/api/m/ishtar/profili').then(({profili})=>{
    const ultimi=ultimeVersioni(profili),quante=k=>profili.filter(p=>p.chiave===k).length;
    dialog.querySelector('[data-elenco-profili]').innerHTML=ultimi.length?`<table><thead><tr><th>${t('Fornitore')}</th><th>${t('Versione')}</th><th>${t('Colonne')}</th><th>${t('Salvato')}</th></tr></thead><tbody>${ultimi.map(p=>`<tr><td><b>${h(p.fornitore)}</b></td><td>v${p.versione}${quante(p.chiave)>1?` <span class="il-help">${t('({n} versioni salvate)',{n:quante(p.chiave)})}</span>`:''}</td><td>${p.colonne.length}</td><td>${h(data(p.created_at))}</td></tr>`).join('')}</tbody></table>`:`<p class="il-help">${t('Nessun profilo: si salva dalla finestra di importazione, con «Salva come profilo».')}</p>`;
  }).catch(e=>{dialog.querySelector('[data-elenco-profili]').innerHTML=`<p class="il-form-error">${h(e.message)}</p>`;});
  fotoDalComputer(ctrl,api,dialog);fotoSenzaProdotto(ctrl,api,dialog);esportaCatalogo(api,dialog);
  await Promise.all([carica(),caricaBlocchi()]);
  return dialog;
}

const sezioniFoto=()=>`<section data-foto><h3>${t('Foto dal computer')}</h3><p class="il-help">${t('Le foto si abbinano ai prodotti dallo SKU o dal nome scritti nel nome del file e si caricano così come sono. Si spunta da sola solo la foto con un solo SKU esatto; le altre si scelgono.')}</p><label class="il-upload">${t('Scegli le foto (PNG, JPG o WebP)')}<input type="file" accept="image/png,image/jpeg,image/webp" multiple data-foto-file></label><div class="il-table" data-foto-elenco></div><p class="il-progress" role="status" aria-live="polite" data-foto-stato></p><footer data-foto-azioni hidden><button type="button" class="btn btn--primary il-primary" data-abbina>${t('Carica e abbina le foto spuntate')}</button></footer></section><section data-orfane><h3>${t('Foto senza prodotto')}</h3><p class="il-help">${t('Foto caricate dal pannello che nessuna scheda usa da più di un giorno. Si tolgono solo quelle spuntate, e solo dopo un nuovo controllo che nessuno le usi; gli altri file dell’archivio non compaiono mai.')}</p><button type="button" class="btn il-secondary" data-cerca-orfane>${t('Cerca foto senza prodotto')}</button><div class="il-table" data-orfane-elenco></div><p class="il-progress" role="status" aria-live="polite" data-orfane-stato></p></section>`;

const STATI_FOTO=()=>({presente:t('già in una scheda'),esatto:t('SKU esatto'),ambiguo:t('più SKU: scegliere'),nome:t('dal nome: controllare'),nessuno:t('nessun prodotto: scegliere')});

/** Foto dal computer (IMP-05): candidati, scelta per gli ambigui, poi una foto per richiesta e la scheda aggiornata. */
function fotoDalComputer(ctrl,api,dialog){
  const input=dialog.querySelector('[data-foto-file]'),elenco=dialog.querySelector('[data-foto-elenco]'),stato=dialog.querySelector('[data-foto-stato]'),azioni=dialog.querySelector('[data-foto-azioni]');
  let righe=[];
  const prodotti=()=>[...(ctrl.data?.products||[])].sort((a,b)=>String(a.sku).localeCompare(String(b.sku)));
  const nome=p=>`${p.sku} · ${p.name}`;
  const disegna=()=>{
    const tutti=prodotti(),stati=STATI_FOTO();
    elenco.innerHTML=righe.length?`<table><thead><tr><th></th><th>${t('File')}</th><th>${t('Abbinamento')}</th><th>${t('Prodotto')}</th></tr></thead><tbody>${righe.map((r,i)=>{
      const candidati=r.prodotti.map(id=>tutti.find(p=>p.id===id)).filter(Boolean),altri=tutti.filter(p=>!r.prodotti.includes(p.id));
      const opzioni=[...candidati,...altri].map(p=>`<option value="${h(p.id)}" ${r.scelto===p.id?'selected':''}>${h(nome(p))}</option>`).join('');
      return `<tr><td><input type="checkbox" data-spunta="${i}" ${r.spuntato?'checked':''} ${r.stato==='presente'?'disabled':''} aria-label="${h(t('Abbina {file}',{file:r.nome}))}"></td><td>${h(r.nome)}</td><td>${h(stati[r.stato])}</td><td>${r.stato==='presente'?'':`<select data-prodotto="${i}" aria-label="${h(t('Prodotto per {file}',{file:r.nome}))}"><option value="">${t('— scegliere —')}</option>${opzioni}</select>`}</td></tr>`;}).join('')}</tbody></table>`:'';
    azioni.hidden=!righe.some(r=>r.stato!=='presente');
    elenco.querySelectorAll('[data-spunta]').forEach(c=>c.onchange=()=>{righe[+c.dataset.spunta].spuntato=c.checked;});
    elenco.querySelectorAll('[data-prodotto]').forEach(s=>s.onchange=()=>{const r=righe[+s.dataset.prodotto];r.scelto=s.value||null;r.spuntato=!!s.value;disegna();});
  };
  input.onchange=async()=>{
    stato.textContent=t('Lettura delle foto…');
    try{righe=await Promise.all([...input.files].map(async f=>{const impronta=await improntaFile(await f.arrayBuffer());return {f,nome:f.name,impronta,...abbina({nome:f.name,impronta},ctrl.data?.products||[])};}));stato.textContent='';}
    catch(e){stato.textContent=e.message;}
    disegna();
  };
  dialog.querySelector('[data-abbina]').onclick=async e=>{
    const scelte=righe.filter(r=>r.spuntato&&r.scelto);
    if(!scelte.length){stato.textContent=t('Nessuna foto spuntata con un prodotto scelto.');return;}
    e.target.disabled=true;const perProdotto=new Map(),problemi=[];
    try{
      // Come il salvataggio della scheda: prima le modifiche rapide in coda, poi le foto partendo dai valori attuali.
      clearTimeout(ctrl.changeTimer);await ctrl.flush();ctrl.busy=true;
      for(const [i,r] of scelte.entries()){
        stato.textContent=t('Caricamento foto {n} di {totale}…',{n:i+1,totale:scelte.length});
        try{const foto=await caricaFoto(api,r.f);perProdotto.set(r.scelto,[...(perProdotto.get(r.scelto)||[]),foto.url]);}catch(err){problemi.push(`${r.nome}: ${err.message}`);}
      }
      for(const [id,urls] of perProdotto){
        const p=ctrl.data.products.find(x=>x.id===id);
        if(ctrl.pendingWrites?.has(id)){problemi.push(`${p.sku}: ${t('modifiche rapide non ancora salvate: foto caricate ma non abbinate, riprovare più tardi')}`);continue;}
        try{await api('/api/catalogo',{modifica:aggiungiFoto(p,urls)});}catch(err){problemi.push(`${p.sku}: ${err.message}`);}
      }
      await ctrl.leggi().catch(()=>{});
      const foto=[...perProdotto.values()].flat().length;
      stato.textContent=[t('{foto} foto caricate e abbinate a {prodotti} prodotti.',{foto,prodotti:perProdotto.size}),...problemi].join(' · ');
      righe=[];input.value='';disegna();
    }finally{e.target.disabled=false;ctrl.busy=false;}
  };
}

const MOTIVI_FOTO=()=>({usata:t('usata da una scheda'),recente:t('caricata da meno di un giorno'),'gia-tolta':t('già tolta'),assente:t('non trovata')});

/** Foto senza prodotto (IMP-06): elenco su richiesta, nessuna spuntata da sola, conferma prima di togliere. */
function fotoSenzaProdotto(ctrl,api,dialog){
  const elenco=dialog.querySelector('[data-orfane-elenco]'),stato=dialog.querySelector('[data-orfane-stato]');
  const cerca=async()=>{
    stato.textContent=t('Ricerca…');
    try{
      const {foto}=await api('/api/m/ishtar/foto/orfane');
      elenco.innerHTML=foto.length?`<table><thead><tr><th></th><th>${t('Foto')}</th><th>${t('Misure')}</th><th>${t('Caricata')}</th></tr></thead><tbody>${foto.map(f=>`<tr><td><input type="checkbox" data-orfana="${h(f.id)}" aria-label="${h(t('Togli la foto caricata il {data}',{data:data(f.created_at)}))}"></td><td><img class="il-miniatura" src="${h(f.url)}" alt="" width="56" height="56" loading="lazy"></td><td>${f.larghezza} × ${f.altezza} · ${h(pesoLeggibile(f.peso))}</td><td>${h(data(f.created_at))}</td></tr>`).join('')}</tbody></table><footer><button type="button" class="btn il-secondary" data-togli>${t('Togli le foto spuntate')}</button></footer>`:'';
      stato.textContent=foto.length?'':t('Nessuna foto senza prodotto.');
      elenco.querySelector('[data-togli]')?.addEventListener('click',chiedi);
    }catch(e){stato.textContent=e.message;}
  };
  const chiedi=()=>{
    const ids=[...elenco.querySelectorAll('[data-orfana]:checked')].map(c=>c.dataset.orfana);
    if(!ids.length){stato.textContent=t('Nessuna foto spuntata.');return;}
    stato.innerHTML=`${h(t('Togliere {n} foto dall’archivio? Non si possono recuperare.',{n:ids.length}))} <button type="button" class="btn il-secondary" data-no-togli>${t('No')}</button> <button type="button" class="btn btn--primary il-primary" data-si-togli>${t('Togli')}</button>`;
    stato.querySelector('[data-no-togli]').onclick=()=>{stato.textContent='';};
    stato.querySelector('[data-si-togli]').onclick=async()=>{
      ctrl.busy=true;
      try{
        const {tolte,lasciate}=await api('/api/m/ishtar/foto/orfane',{togli:ids}),motivi=MOTIVI_FOTO();
        await cerca();
        stato.textContent=[t('{n} foto tolte.',{n:tolte.length}),...lasciate.map(l=>t('Una foto lasciata: {motivo}.',{motivo:motivi[l.motivo]??l.motivo}))].join(' ');
      }catch(e){stato.textContent=e.message;}finally{ctrl.busy=false;}
    };
  };
  dialog.querySelector('[data-cerca-orfane]').onclick=cerca;
}

/** Esportazione del catalogo (IMP-09): valori letti adesso dal server (POST, così resta nel Registro), file fatto nel browser. */
function esportaCatalogo(api,dialog){
  const stato=dialog.querySelector('[data-esporta-stato]');
  const esporta=async(formato,bottone)=>{
    bottone.disabled=true;stato.textContent=t('Lettura del catalogo…');
    try{
      const dati=await api('/api/m/ishtar/catalogo/esporta',{});
      let righe,esclusi;
      if(formato==='xlsx'){const tabella=tabellaCatalogo(dati);({esclusi}=tabella);righe=tabella.righe.length;scarica(xlsx(tabella,{nomeFoglio:t('Catalogo'),quando:dati.esportato_il}),nomeFileCatalogo(dati.esportato_il,'xlsx'),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');}
      else{const csv=catalogoCsv(dati);({esclusi,righe}=csv);scarica(csv.testo,nomeFileCatalogo(dati.esportato_il));}
      stato.textContent=[t('Catalogo esportato: {n} righe.',{n:righe}),...(dati.margini?[]:[t('Senza i costi: servono i permessi sui margini.')]),
        ...(esclusi.length?[t('Campi non esportati perché il nome non si distingue da una colonna del catalogo: {campi}.',{campi:esclusi.join(', ')})]:[])].join(' ');
    }catch(e){stato.textContent=e.message;}finally{bottone.disabled=false;}
  };
  dialog.querySelector('[data-esporta-csv]').onclick=e=>esporta('csv',e.currentTarget);
  dialog.querySelector('[data-esporta-xlsx]').onclick=e=>esporta('xlsx',e.currentTarget);
}
