import {J as runtime, wt as legacy, it as mutateLegacy, F as nativeToast} from '../assets/kit-BLRx7j0_.js';
import OriginalProducts from '../assets/products-DkARKCT7.js';
import {parseCSV} from './csv.mjs';
import {destinazione,DESTINAZIONI,prodottoDaRiga,campiCambiati,convenzioneColonna,ambigui,normalizza,NUMERICI,campoDaIntestazione} from './importa.mjs';
import {improntaFile} from './lotti.mjs';
import {DA_ASSEGNARE,ultimeVersioni,colonneProfilo,applicaProfilo,profiloPerFile} from './profili.mjs';
import {apriStrumenti,scaricaEsito,caricaFoto} from './strumenti.js';
import {apriBlocco} from './blocco.js';
import {impronta,differenze,decidi,soloCampi} from './sincronizza.mjs';
import {attesaRiprova,conModificheInAttesa,svuotaCoda,registraModifica,sovrapponi,vuota,modificaDaScheda,esitoCoda} from './collegamento.mjs';
import {applicaStrato,registraStrato,leggiStrato,salvaStrato} from './demo.mjs';
import {inDemo} from '../moduli/modalita.mjs';
import {FINESTRA,diario,nuovoN,annuncia,adottaOrfane} from '../moduli/attese.js';
import {allineaCoda,attesaDaScarto,recordCoda,codaRipresa,adotta,famiglia,chiaveCoda,entro} from '../moduli/attese.mjs';
import {VERSIONE} from '../versione.mjs';
import {tieniTasti} from '../moduli/finestre.js';
import {dalServer} from '../lingua/server.mjs';
import '../branding-ui.mjs';
import {t,soldi,data,lingua,dizionari} from '../lingua/lingua.mjs';
import {controllaValore,conUnitaNellEtichetta,campiDaModello} from './campi.mjs';
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>soldi(v??0);
const placeholder='/brand/segnaposto-prodotto.svg';
// Messaggio come frase compiuta, per accodarlo ad altro testo negli avvisi.
const frase=s=>{s=String(s??'').trim();return !s||/[.!?…]$/.test(s)?s:s+'.';};
// Id delle variazioni di scorte: il server riconosce un invio ripetuto e non lo conta due volte.
const nuovoId=()=>crypto.randomUUID().replaceAll('-','');
// nome(v): etichetta mostrata, nella lingua del pannello; il valore resta quello salvato.
const options=(items,selected,nome=v=>v)=>items.map(v=>`<option value="${h(v)}" ${v===selected?'selected':''}>${h(nome(v))}</option>`).join('');
const genere=v=>v==='Uomo'?t('Uomo'):v==='Donna'?t('Donna'):v;
const siNo=v=>v==='Sì'?t('Sì'):v==='No'?t('No'):v;
// Etichette e scelte dei campi personalizzati: si salvano come sono scritte; quelle dei modelli per categoria hanno la
// traduzione nel dizionario del catalogo. Le altre (scritte dal titolare o arrivate da un CSV) restano com'erano.
const nomeCampo=s=>lingua()==='en'?(dizionari.EN.get(s)??s):s;
// Ticket 04 dei piani (FIN-01): un prodotto con dati dimostrativi ha prezzo e costo da confermare prima di pubblicarlo.
// verifica arriva dal server: {prezzo:{vero,da,quando},costo?} (il costo solo a chi vede i margini).
const daConfermare=v=>!!v&&(v.prezzo?.vero===false||v.costo?.vero===false);
function statoVerifica(v,stato){
  if(!v)return '';
  if(!daConfermare(v))return v.prezzo?.da?t('Prezzo confermato da {chi} il {quando}.',{chi:v.prezzo.da,quando:data(v.prezzo.quando)}):'';
  // Prezzo già confermato (per esempio un costo cambiato dopo): la pubblicazione non dipende dal costo, le analisi sì.
  if(v.prezzo?.vero!==false)return t('Costo da confermare: finché non lo confermi non conta nelle analisi.');
  // Un prodotto pubblicato prima di questa regola resta com'è (nessuna modifica automatica): conta solo per le analisi.
  if(stato==='active')return v.costo?.vero===false?t('Prezzo e costo da confermare: il prodotto è già pubblicato, ma finché non li confermi non conta nelle analisi.'):t('Prezzo da confermare: il prodotto è già pubblicato, ma finché non lo confermi non conta nelle analisi.');
  return v.costo?.vero===false?t('Prezzo e costo da confermare: finché non li confermi il prodotto non si pubblica e non conta nelle analisi.'):t('Prezzo da confermare: finché non lo confermi il prodotto non si pubblica e non conta nelle analisi.');
}
const etichettaConferma=v=>v.prezzo?.vero!==false?t('Conferma costo'):v.costo?.vero===false?t('Conferma prezzo e costo'):t('Conferma prezzo');
// In «Dati demo» niente parte verso il database: le modifiche rapide restano nel browser (demo.mjs), il resto si fa coi dati reali.
const soloReali=()=>t('In «Dati demo» il catalogo vero non si tocca: per creare, importare o modificare la scheda di un prodotto passa a «Dati reali».');
const fermoInDemo=()=>{if(!inDemo())return false;nativeToast(soloReali(),{warn:true});return true;};
async function api(path='/api/catalogo',body){
  if(body&&inDemo())throw Error(soloReali());
  const form=body instanceof FormData;
  // Ogni errore porta lo stato HTTP (0 = rete o ponte irraggiungibili) per decidere se riprovare (collegamento.mjs).
  // Con un rifiuto arrivano anche il codice (per esempio «scorte») e i campi in conflitto (412): servono alla coda.
  const fallito=(messaggio,stato,dati={})=>Object.assign(Error(messaggio),{stato,codice:dati.code,conflitti:dati.conflitti});
  let response;
  try{response=await fetch(path,{method:body?'POST':'GET',headers:{'X-Ishtar-Local':'1',...(body&&!form?{'Content-Type':'application/json'}:{})},...(body?{body:form?body:JSON.stringify(body)}:{})});}
  catch{throw fallito(t('Server del catalogo non raggiungibile'),0);}
  // Una risposta riuscita ma interrotta vale come nessuna risposta (0): la modifica può essere arrivata e si ripete senza danni.
  // Con lo stato della risposta (200) contava come un rifiuto, e chi rifaceva «+3» raddoppiava le scorte (riverifica del 30/12/2026).
  let data;try{data=await response.json();}catch{throw response.ok?fallito(t('La risposta del server si è interrotta'),0):fallito(t('Richiesta non riuscita ({stato})',{stato:response.status}),response.status);}
  if(!response.ok)throw fallito(dalServer(data.message)||t('Errore {stato}',{stato:response.status}),response.status,data);
  // S02 dei salvataggi: ciò che arriva al database lo rileggono anche le altre finestre (rileggiAltrove), da qualunque comando
  // parta: coda, scheda, CSV, modifiche in blocco, foto e annullamenti dei lotti.
  if(body&&(path==='/api/catalogo'||body.annulla))annuncia({tipo:'salvato',catalogo:true});
  return data;
}

class Catalogo extends HTMLElement {
  connectedCallback(){this.data={products:[],fields:[],categories:[]};this.search='';this.filter='';this.busy=false;this.renderLoading();
    // S02 dei salvataggi: i prodotti che il browser aveva salvato, per riconoscere ciò che si cambia prima della prima lettura,
    // e le code lasciate da finestre chiuse, che si vedono anche se il server non risponde.
    this.foto=new Map((legacy.products||[]).map(p=>[p.id,soloCampi(p)]));this.commercio=impronta(legacy);
    this.adottaCoda();this.load();
    this.route=()=>this.render();window.addEventListener('hashchange',this.route);}
  disconnectedCallback(){window.removeEventListener('hashchange',this.route);this.dialog?.close();}
  renderLoading(){this.innerHTML=`<div class="il-message" role="status">${t('Collegamento al catalogo Ishtar Lab…')}</div>`;}
  async load(){
    if(this.loading)return;this.loading=true;
    // Senza limite di tentativi: attesa crescente fino a 30 s, più un tentativo immediato al ritorno della rete o della pagina.
    try{await this.leggi();}
    catch(e){if(!this.retries)this.notice(e.message,true);this.offline=true;this.motivoLettura=frase(e.message);if(!this.ready&&this.pendingWrites?.size)this.salvaCoda();
      this.retries=(this.retries||0)+1;clearTimeout(this.retryTimer);this.retryTimer=setTimeout(()=>this.load(),attesaRiprova(this.retries-1));}
    finally{this.loading=false;this.statoCollegamento?.();}
  }
  notice(message,error=false){const el=this.querySelector('.il-notice');if(el){el.textContent=message;el.className='il-notice '+(error?'il-error':'');el.setAttribute('role',error?'alert':'status');}}
  modal(title,body,wide=false){this.dialog?.close();this.dialog?.remove();const dialog=document.createElement('dialog');dialog.className='il-dialog modal glass '+(wide?'modal--wide':'');
    dialog.setAttribute('aria-label',title);
    dialog.innerHTML=`<header><h2>${h(title)}</h2><button type="button" class="il-close" aria-label="${h(t('Chiudi finestra'))}">×</button></header><div class="il-dialog-body">${body}</div>`;this.append(dialog);this.dialog=dialog;dialog.querySelectorAll('input:not([type=checkbox]):not([type=file])').forEach(x=>x.classList.add('input'));dialog.querySelectorAll('select').forEach(x=>x.classList.add('select'));dialog.querySelectorAll('textarea').forEach(x=>x.classList.add('textarea'));dialog.querySelectorAll('button').forEach(x=>{x.classList.add('btn');if(x.classList.contains('il-primary'))x.classList.add('btn--primary');});dialog.querySelectorAll('.il-field').forEach(x=>x.classList.add('field'));dialog.querySelectorAll('.il-form-grid').forEach(x=>x.classList.add('formgrid'));
    dialog.querySelector('.il-close').onclick=()=>{if(this.busy)return;dialog.close();dialog.remove();};dialog.addEventListener('cancel',e=>{if(this.busy)e.preventDefault();});tieniTasti(dialog).showModal();return dialog;}
  field(label,name,value,type='text',extra=''){return `<label class="il-field"><span>${h(label)}</span><input name="${h(name)}" type="${type}" value="${h(value)}" ${extra}></label>`;}
  license(){const titolare='Reda Zahloul',email='<a href="mailto:ralreda54@gmail.com">ralreda54@gmail.com</a>';
    const finestra=this.modal(t('Ishtar Lab · Licenza'),`<p><strong>${t('Contributi Ishtar © 2026 {titolare}.',{titolare})}</strong></p><p>${t('Uso personale e non commerciale secondo la licenza Ishtar. Per modificare il codice occorre il permesso scritto di {titolare}. L’uso commerciale richiede un accordo scritto separato.',{titolare})}</p><p>${t('I sorgenti delle modifiche autorizzate vanno restituiti entro 30 giorni a {email}.',{email})}</p><p><a class="btn" href="/legal/LICENSE-Ishtar.txt" target="_blank" rel="noopener">${t('Leggi la licenza completa')}</a></p><p class="il-help">${t('Le condizioni Ishtar riguardano i contributi di cui il titolare dispone. Le librerie mantengono i propri termini.')}</p><p class="il-help" data-il-crediti><strong>${t('Crediti')}</strong><br>${t('Pannello originale recuperato: dei rispettivi autori, con il loro avviso conservato.')}<br>${t('Server dei dati: Medusa e Mercur, con le loro licenze.')}<br>${t('Librerie, caratteri e immagini dei servizi: ognuno con i propri termini.')}</p><p class="il-azioni-licenza"><a class="btn" href="/legal/AVVISI-COMPONENTI.txt" target="_blank" rel="noopener" data-il-avvisi>${t('Avvisi dei componenti')}</a> <a class="btn" href="#/help" data-il-guida>${t('Guida: Aiuto')}</a></p><p class="il-help" data-il-versione>${t('Ishtar Lab, versione {versione}.',{versione:VERSIONE})}</p>`);
    const guida=finestra.querySelector('[data-il-guida]');guida.onclick=()=>{finestra.close();finestra.remove();};}
  edit(original){if(fermoInDemo())return;const p=structuredClone(original||{name:'',sku:'',category:this.data.categories[0]?.name,description:'',size:'',color:'',gender:'Unisex',material:'',price:0,cost:0,stock:0,photos:[],custom:{},demo:false});
    const dialog=this.modal(original?t('Modifica prodotto'):t('Nuovo prodotto'),`<form id="il-product-form"><nav class="il-tabs" aria-label="${h(t('Sezioni scheda prodotto'))}">${[t('Dettagli'),t('Varianti e scorte'),t('Foto'),t('Campi personalizzati')].map((scheda,i)=>`<button type="button" data-tab="${i}" class="${i===0?'il-selected':''}">${scheda}</button>`).join('')}</nav>
    <section data-panel="0"><div class="il-form-grid">${this.field(t('Nome prodotto'),'name',p.name,'text','required maxlength="200"')}${this.field(t('SKU / codice articolo'),'sku',p.sku,'text',`required maxlength="80" ${original?'readonly':''}`)}<label class="il-field"><span>${t('Categoria')}</span><select name="category">${options(this.data.categories.map(c=>c.name),p.category)}</select></label><label class="il-field"><span>${t('Destinazione')}</span><select name="gender">${options(p.gender?[...new Set(['Uomo','Donna','Unisex',p.gender])]:['','Uomo','Donna','Unisex'],p.gender,genere)}</select></label>${this.field(t('Materiale / composizione'),'material',p.material)}<label class="il-field il-full"><span>${t('Descrizione')}</span><textarea name="description" rows="5">${h(p.description)}</textarea></label></div></section>
    <section data-panel="1" hidden><div class="il-form-grid">${this.field(t('Taglia'),'size',p.size)}<label class="il-field"><span>${t('Colore')}</span><input name="color" value="${h(p.color)}" list="il-colors"><datalist id="il-colors">${options(['Nero','Avorio','Blu notte','Verde smeraldo','Rosso rubino','Bordeaux','Rosa cipria','Lilla','Cioccolato'])}</datalist></label>${this.field(t('Prezzo vendita (€)'),'price',p.price,'number','min="0" step="0.01" required')}${this.field(t('Costo acquisto (€)'),'cost',p.cost,'number','min="0" step="0.01" required')}${this.field(t('Quantità disponibile'),'stock',p.stock,'number',`min="${Math.min(0,Number(p.stock)||0)}" step="1" required ${p.stock_locked?'readonly':''}`)}</div><p class="il-help">${t('Ogni SKU è un articolo vendibile. Taglia, colore, prezzo e giacenza vengono salvati nel database.')} ${p.stock_locked?t('Questo articolo ha scorte in più depositi: la quantità si cambia dal Magazzino.'):t('La quantità scritta qui è un conteggio: se nel frattempo le scorte sono cambiate (per esempio per un ordine) il salvataggio lo segnala.')}</p></section>
    <section data-panel="2" hidden><p>${t('Carica più foto, scegli la copertina o aggiungi un URL.')}</p><label class="il-upload">＋ ${t('Carica foto')}<input type="file" accept="image/png,image/jpeg,image/webp" multiple aria-label="${h(t('Carica foto prodotto'))}"></label><div class="il-photo-add"><input type="url" data-url-foto aria-label="${h(t('URL foto'))}" placeholder="https://…"><button type="button" data-add-url>${t('Aggiungi URL')}</button></div><div class="il-gallery"></div></section>
    <section data-panel="3" hidden><div class="il-form-grid" id="il-custom"></div><p class="il-help">${t('Aggiungi altri campi da “Personalizza campi” nella pagina Prodotti.')}</p></section>
    ${original?.demo?`<p class="il-help" data-verifica><span role="status">${h(statoVerifica(original.verifica,original.status))}</span> ${daConfermare(original.verifica)?`<button type="button" data-conferma>${etichettaConferma(original.verifica)}</button>`:''}</p>`:''}
    <p class="il-form-error" role="alert"></p><footer><span>${p.demo?t('Dati dimostrativi')+' · ':''}${t('Salvataggio nel database Ishtar Lab')}</span><button class="il-primary" type="submit">${t('Salva prodotto')}</button></footer></form>`);
    const form=dialog.querySelector('form');
    // Stesso conteggio, stesso id: se la risposta si perde, un nuovo «Salva» con la stessa quantità non conta due volte.
    const idConteggio=new Map(),idDelConteggio=quantita=>{if(!idConteggio.has(quantita))idConteggio.set(quantita,nuovoId());return idConteggio.get(quantita);};
    dialog.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{dialog.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('il-selected',x===b));dialog.querySelectorAll('[data-panel]').forEach(x=>x.hidden=x.dataset.panel!==b.dataset.tab);});
    // Un campo obbligatorio aggiunto dopo non blocca la scheda di un prodotto che ancora non lo ha: è richiesto per un
    // prodotto nuovo, se ha già un valore o se il prodotto passa nella categoria del campo (stessa regola del server).
    const richiesto=f=>f.required&&(!original||(f.category&&form.elements.category.value!==original.category)||![undefined,null,''].includes(original.custom?.[f.id]));
    const renderCustom=()=>{const existing=Object.fromEntries(new FormData(form));Object.assign(p.custom,Object.fromEntries(Object.entries(existing).filter(([k])=>k.startsWith('custom_')).map(([k,v])=>[k.slice(7),v])));
      dialog.querySelector('#il-custom').innerHTML=this.data.fields.filter(f=>!f.category||f.category===form.elements.category.value).map(f=>{
        const v=p.custom[f.id]??'';const name='custom_'+f.id;
        // Un valore salvato che il controllo non sa mostrare (scelta tolta dall'elenco, colore non #rrggbb, numero non
        // valido) resta com'è invece di essere cancellato o sostituito al salvataggio della scheda.
        const etichetta=conUnitaNellEtichetta(f,nomeCampo(f.label));
        if(f.type==='select'||f.type==='boolean')return `<label class="il-field"><span>${h(etichetta)}</span><select name="${h(name)}" ${richiesto(f)?'required':''}>${f.type==='boolean'?`<option value="">—</option>${options(['Sì','No'],v===true||v==='Sì'?'Sì':v===false||v==='No'?'No':'',siNo)}`:`<option value="">—</option>${options(v!==''&&!f.options.includes(v)?[...f.options,v]:f.options,v,nomeCampo)}`}</select></label>`;
        const tipo=f.type==='number'?(v===''||Number.isFinite(Number(v))?'number':'text'):f.type==='date'?'date':f.type==='color'?(v===''||/^#[0-9a-f]{6}$/i.test(v)?'color':'text'):'text';
        const limiti=tipo==='number'?`step="any" ${typeof f.min==='number'?`min="${f.min}"`:''} ${typeof f.max==='number'?`max="${f.max}"`:''}`:f.type==='composition'?`placeholder="${h(t('80% Lana, 20% Cashmere'))}" maxlength="500"`:'';
        return this.field(etichetta,name,v,tipo,`${limiti} ${richiesto(f)?'required':''}`);
      }).join('')||`<p>${t('Nessun campo per questa categoria.')}</p>`;
      dialog.querySelectorAll('#il-custom input[type=color]').forEach(i=>i.addEventListener('input',()=>{i.dataset.toccato='1';}));};
    renderCustom();form.elements.category.onchange=renderCustom;
    const gallery=()=>{dialog.querySelector('.il-gallery').innerHTML=p.photos.map((url,i)=>`<div><img src="${h(url)}" alt="${h(t('Foto {n}',{n:i+1}))}"><button type="button" data-cover="${i}" aria-label="${h(t('Usa foto {n} come copertina',{n:i+1}))}">${i===0?t('Copertina'):t('Usa come copertina')}</button><button type="button" data-remove="${i}" aria-label="${h(t('Rimuovi foto {n}',{n:i+1}))}">${t('Rimuovi')}</button></div>`).join('');dialog.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{p.photos.splice(+b.dataset.remove,1);gallery();});dialog.querySelectorAll('[data-cover]').forEach(b=>b.onclick=()=>{p.photos.unshift(p.photos.splice(+b.dataset.cover,1)[0]);gallery();});};gallery();
    dialog.querySelector('[data-add-url]').onclick=()=>{const input=dialog.querySelector('[data-url-foto]');try{const u=new URL(input.value);if(!['http:','https:'].includes(u.protocol))throw Error();p.photos.push(u.href);input.value='';gallery();}catch{dialog.querySelector('.il-form-error').textContent=t('Inserire un URL http/https valido');}};
    dialog.querySelector('input[type=file]').onchange=async e=>{if(!e.target.files.length)return;const error=dialog.querySelector('.il-form-error');this.busy=true;form.querySelector('[type=submit]').disabled=true;
      // Una foto per richiesta (IMP-06): il server legge tipo e misure dai byte e la registra; le foto già caricate restano anche se una dopo fallisce.
      try{const scelte=[...e.target.files];for(const f of scelte)if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>10*1024*1024)throw Error(t('Usare PNG, JPG o WEBP fino a 10 MB'));
        for(const [i,f] of scelte.entries()){error.textContent=t('Caricamento foto {n} di {totale}…',{n:i+1,totale:scelte.length});const foto=await caricaFoto(api,f);if(!p.photos.includes(foto.url))p.photos.push(foto.url);gallery();}
        error.textContent=t('Foto caricate nell’archivio Ishtar Lab');}catch(e){error.textContent=e.message;}finally{this.busy=false;form.querySelector('[type=submit]').disabled=false;}};
    // Conferma del prezzo e del costo di un prodotto dimostrativo: vale per i valori mostrati nella scheda. Prima si salvano
    // le modifiche rapide in coda; se nella scheda c'è un prezzo o un costo scritto e non salvato si chiede di salvarlo prima.
    // Se nel frattempo sono cambiati altrove il server risponde 412 e il catalogo si ricarica, come al salvataggio.
    dialog.querySelector('[data-conferma]')?.addEventListener('click',async e=>{const error=dialog.querySelector('.il-form-error'),b=e.currentTarget;
      // Il costo si conferma solo se è da confermare: un costo vuoto (0 nella scheda) non ha niente da confermare.
      const conCosto=original.verifica.costo?.vero===false;
      if(Number(form.elements.price.value)!==Number(original.price)||(conCosto&&Number(form.elements.cost.value)!==Number(original.cost))){error.textContent=t('Prima salva il prezzo e il costo scritti nella scheda, poi riapri la scheda per confermarli.');return;}
      this.busy=true;b.disabled=true;error.textContent=t('Conferma in corso…');
      try{await this.flush();if(this.pendingWrites?.has(original.id))throw Error(t('Ci sono modifiche rapide di questo prodotto non ancora salvate perché il server non risponde: riprovare quando scompare l\'avviso «in attesa di salvataggio».'));
        const d=await api('/api/catalogo',{conferma:{id:original.id,sku:original.sku,prezzo:Number(original.price),...(conCosto?{costo:Number(original.cost)}:{})}});
        this.riallinea(original.id,d.product);original.verifica=d.product?.verifica;
        const riga=dialog.querySelector('[data-verifica]');riga.querySelector('[role=status]').textContent=statoVerifica(original.verifica,original.status);if(!daConfermare(original.verifica))b.remove();
        error.textContent='';this.notice(t('Prezzo confermato: il prodotto ora si può pubblicare'));}
      catch(err){if(err.stato===412){this.busy=false;dialog.close();await this.load();nativeToast(`${frase(err.message)} ${t('Catalogo ricaricato con i valori attuali: riaprire la scheda per rifare la modifica.')}`,{warn:true});return;}error.textContent=err.message;}
      finally{this.busy=false;if(b.isConnected)b.disabled=false;}});
    // Prima si completano le modifiche rapide in coda (scorte, prezzi…), poi si salvano i soli campi cambiati nella scheda,
    // con il valore da cui la scheda è partita: se nel frattempo qualcuno li ha cambiati altrove il server risponde 412,
    // il pannello lo dice e ricarica il catalogo invece di riscriverli.
    form.onsubmit=async e=>{e.preventDefault();const error=dialog.querySelector('.il-form-error');const values=Object.fromEntries(new FormData(form));const product={...p};
      for(const k of ['name','sku','category','gender','description','material','size','color'])product[k]=values[k];for(const k of ['price','cost','stock'])product[k]=Number(values[k]);
      for(const f of this.data.fields){let v=values['custom_'+f.id];if(v===undefined)continue;
        // Un colore mai scelto non diventa nero (#000000 è il valore che il browser mette in un campo colore vuoto);
        // un numero salvato non valido resta com'era invece di diventare NaN.
        if(f.type==='color'&&v==='#000000'&&!form.elements[`custom_${f.id}`]?.dataset.toccato&&[undefined,null,''].includes(original?.custom?.[f.id]))v='';
        product.custom[f.id]=f.type==='boolean'?(v==='Sì'?true:v==='No'?false:''):f.type==='number'&&v!==''&&Number.isFinite(Number(v))?Number(v):v;
        // Solo i valori nuovi o cambiati, come il server: un valore vecchio che oggi non passerebbe resta com'è.
        const nuovo=product.custom[f.id];if(nuovo===''||JSON.stringify(nuovo)===JSON.stringify(original?.custom?.[f.id]))continue;
        const problema=controllaValore(f,nuovo);if(problema){error.textContent=dalServer(problema);dialog.querySelector('[data-tab="3"]').click();return;}}
      this.busy=true;form.querySelector('[type=submit]').disabled=true;error.textContent=t('Salvataggio…');try{await this.flush();
        if(product.id){
          if(this.pendingWrites?.has(product.id))throw Error(t('Ci sono modifiche rapide di questo prodotto non ancora salvate perché il server non risponde: riprovare quando scompare l\'avviso «in attesa di salvataggio».'));
          const modifica=modificaDaScheda(original,product,()=>idDelConteggio(product.stock));
          if(Object.keys(modifica.campi).length||modifica.conteggio)this.riallinea(product.id,(await api('/api/catalogo',{modifica})).product);
        }else await api('/api/catalogo',{product});
        this.busy=false;dialog.close();await this.load();this.notice(t('Prodotto salvato nel database'));}
      catch(e){if(e.stato===412){this.busy=false;dialog.close();await this.load();nativeToast(`${frase(e.message)} ${t('Catalogo ricaricato con i valori attuali: riaprire la scheda per rifare la modifica.')}`,{warn:true});return;}error.textContent=e.message;}
      finally{this.busy=false;form.querySelector('[type=submit]').disabled=false;}};
    form.addEventListener('invalid',e=>{const panel=e.target.closest('[data-panel]');if(panel)dialog.querySelector(`[data-tab="${panel.dataset.panel}"]`).click();},true);
  }
  fields(){if(fermoInDemo())return;let fields=structuredClone(this.data.fields);const prima=structuredClone(this.data.fields);const tipi={text:t('Testo'),number:t('Numero'),select:t('Scelta da elenco'),color:t('Colore'),boolean:t('Sì / No'),date:t('Data'),composition:t('Composizione (%)')};
    // Modelli per categoria (ticket 04): li manda il server; si aggiungono solo con il pulsante e si salvano con la configurazione.
    const modelli=(this.data.modelli||[]).filter(m=>this.data.categories.some(c=>c.name===m.categoria));const dialog=this.modal(t('Personalizza campi'),`<p>${t('Questi campi verranno salvati nel database e compariranno nelle schede prodotto e nell’importazione CSV.')}</p><div class="il-field-list"></div><form id="il-new-field"><div class="il-form-grid">${this.field(t('Nome del campo'),'label','', 'text','required maxlength="100"')}<label class="il-field"><span>${t('Tipo')}</span><select name="type">${Object.entries(tipi).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label><label class="il-field"><span>${t('Categoria')}</span><select name="category"><option value="">${t('Tutte')}</option>${options(this.data.categories.map(c=>c.name))}</select></label>${this.field(t('Scelte separate da virgola'),'options','')}${this.field(t('Unità (solo numeri)'),'unit','','text','maxlength="20" placeholder="cm"')}${this.field(t('Minimo (solo numeri)'),'min','','number','step="any"')}${this.field(t('Massimo (solo numeri)'),'max','','number','step="any"')}<label><input type="checkbox" name="required"> ${t('Obbligatorio')}</label><button type="submit">＋ ${t('Aggiungi campo')}</button></div></form>${modelli.length?`<div class="il-form-grid"><label class="il-field"><span>${t('Modello per categoria')}</span><select data-modello>${options(modelli.map(m=>m.categoria))}</select></label><button type="button" data-aggiungi-modello>＋ ${t('Aggiungi i campi del modello')}</button></div><p class="il-help" role="status" data-esito-modello>${t('Misure, composizione, cura, stagione e condizione adatte alla categoria, tutte facoltative. I campi che ci sono già restano come sono.')}</p>`:''}<p class="il-form-error" role="alert"></p><footer><button class="il-primary" data-save>${t('Salva configurazione')}</button></footer>`);
    const render=()=>{dialog.querySelector('.il-field-list').innerHTML=fields.map((f,i)=>`<div><input aria-label="${h(t('Nome campo {n}',{n:i+1}))}" value="${h(f.label)}" data-label="${i}"><span>${h(tipi[f.type]||f.type)} · ${h(f.category||t('Tutte'))}${f.unit?` · ${h(f.unit)}`:''}${typeof f.min==='number'||typeof f.max==='number'?` · ${h(f.min??'…')}–${h(f.max??'…')}`:''}</span><button data-up="${i}" ${i===0?'disabled':''} aria-label="${h(t('Sposta su {campo}',{campo:f.label}))}">↑</button><button data-remove="${i}" aria-label="${h(t('Rimuovi campo {campo}',{campo:f.label}))}">×</button></div>`).join('');dialog.querySelectorAll('[data-label]').forEach(x=>x.oninput=()=>{fields[+x.dataset.label].label=x.value;});dialog.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{const i=+b.dataset.up;[fields[i-1],fields[i]]=[fields[i],fields[i-1]];render();});dialog.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{fields.splice(+b.dataset.remove,1);render();});};render();
    dialog.querySelector('form').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target)),errore=dialog.querySelector('.il-form-error');if(d.type==='select'&&!d.options.trim()){errore.textContent=t('Inserire almeno una scelta');return;}
      // Unità e limiti valgono solo per i numeri: per gli altri tipi non si salvano.
      const numeri=d.type==='number'?{...(d.unit.trim()?{unit:d.unit.trim()}:{}),...(d.min!==''?{min:Number(d.min)}:{}),...(d.max!==''?{max:Number(d.max)}:{})}:{};
      if(typeof numeri.min==='number'&&typeof numeri.max==='number'&&numeri.min>numeri.max){errore.textContent=dalServer('Il minimo supera il massimo');return;}
      errore.textContent='';fields.push({id:'campo_'+crypto.randomUUID().replaceAll('-','').slice(0,16),label:d.label,type:d.type,category:d.category,options:d.type==='select'?d.options.split(',').map(s=>s.trim()).filter(Boolean):[],required:d.required==='on',...numeri});e.target.reset();render();};
    dialog.querySelector('[data-aggiungi-modello]')?.addEventListener('click',()=>{const m=modelli.find(x=>x.categoria===dialog.querySelector('[data-modello]').value),nuovi=campiDaModello(m,fields);
      fields.push(...nuovi);render();dialog.querySelector('[data-esito-modello]').textContent=nuovi.length?t('{n} campi aggiunti per {categoria}: salva la configurazione per tenerli.',{n:nuovi.length,categoria:m.categoria}):t('I campi del modello {categoria} ci sono già.',{categoria:m.categoria});});
    // Con la configurazione di partenza: se un'altra finestra l'ha cambiata nel frattempo il server risponde 412.
    dialog.querySelector('[data-save]').onclick=async e=>{e.target.disabled=true;try{await api('/api/catalogo',{fields,prima});dialog.close();await this.load();this.notice(t('Campi personalizzati salvati'));}
      catch(err){if(err.stato===412){dialog.close();await this.load();nativeToast(`${frase(err.message)} ${t('Catalogo ricaricato: riaprire «Personalizza campi» per rifare la modifica.')}`,{warn:true});return;}dialog.querySelector('.il-form-error').textContent=err.message;}finally{e.target.disabled=false;}};
  }
  async readFile(file){if(fermoInDemo())return;try{if(!/\.csv$/i.test(file.name))throw Error(t('Scegliere un file CSV'));if(file.size>8*1024*1024)throw Error(t('Il CSV supera 8 MB'));
    // UTF-8 se valido, altrimenti la codifica «ANSI» di Excel su Windows (Windows-1252), segnalata nell'anteprima.
    const byte=await file.arrayBuffer();let testo,codifica='UTF-8';
    try{testo=new TextDecoder('utf-8',{fatal:true}).decode(byte);}catch{testo=new TextDecoder('windows-1252').decode(byte);codifica='Windows-1252';}
    const csv=parseCSV(testo);csv.codifica=codifica;
    // Impronta del file com'è sul disco (IMP-10): lo stesso file interrotto riprende il suo lotto senza rifare le righe.
    const impronta=await improntaFile(byte);
    // L'aggiornamento parte dai prodotti salvati: prima si completano i salvataggi in coda, poi si rilegge il database.
    clearTimeout(this.changeTimer);await this.flush();
    // Con salvataggi ancora in coda l'importazione partirebbe da dati vecchi e il salvataggio rimasto la coprirebbe.
    if(this.pendingWrites?.size)throw Error(t('Ci sono modifiche non ancora salvate perché il server non risponde: importazione annullata, nessun dato modificato. Riprovare quando scompare l\'avviso «in attesa di salvataggio».'));
    try{await this.leggi();}catch(e){throw Error(t('Catalogo non raggiungibile ({motivo}): importazione annullata, nessun dato modificato.',{motivo:e.message}));}
    // Profili dei fornitori (IMP-03): se uno solo conosce tutte le intestazioni del file, si propone da solo, con il suo
    // separatore. Senza profili, o con il server che non risponde, si importa come prima.
    const profili=ultimeVersioni(await api('/api/m/ishtar/profili').then(r=>r.profili||[]).catch(()=>[]));
    const prima=testo.replace(/^\uFEFF/,'').split(/\r?\n/,1)[0];
    const proposto=profiloPerFile(profili,sep=>{if(!sep||sep===csv.delimiter)return csv.headers;try{return parseCSV(prima,sep).headers;}catch{return null;}});
    let letto=csv;if(proposto?.separatore&&proposto.separatore!==csv.delimiter)letto=Object.assign(parseCSV(testo,proposto.separatore),{codifica});
    this.importCSV(letto,file.name,{peso:file.size,impronta,testo,profili,profilo:proposto});}catch(e){this.notice(e.message,true);}}
  importCSV(csv,fileName,file={}){
    // Con un profilo: associazione, campi e numeri come l'ultima volta; le colonne che non conosce restano da assegnare.
    let profilo=file.profilo??null;const applicato=profilo?applicaProfilo(profilo,csv.headers):null;
    const mapping=applicato?applicato.destinazioni:csv.headers.map(destinazione),campiProfilo=applicato?.campi??{},manuali={...(applicato?.convenzioni??{})};
    const numerica=k=>['price','cost','stock','custom'].includes(k);
    const sceltaProfilo=(file.profili||[]).length?`<label class="il-field"><span>${t('Profilo del fornitore')}</span><select data-profilo><option value="">${t('Nessuno: colonne riconosciute dal nome')}</option>${file.profili.map(p=>`<option value="${h(p.id)}" ${profilo?.id===p.id?'selected':''}>${h(p.fornitore)} · v${p.versione}</option>`).join('')}</select></label>${profilo?`<p class="il-help">${t('Associazione, numeri e separatore dal profilo «{fornitore}» (versione {versione}).',{fornitore:h(profilo.fornitore),versione:profilo.versione})}${applicato.nuove.length?' '+t('{n} colonne nuove da assegnare.',{n:applicato.nuove.length}):''}</p>`:''}`:'';
    const conv=(i)=>`<select data-conv="${i}" aria-label="${h(t('Numeri della colonna {colonna}',{colonna:csv.headers[i]}))}" ${numerica(mapping[i])?'':'hidden'}><option value="">${t('Numeri: riconosciuti dal file')}</option><option value="virgola" ${manuali[i]==='virgola'?'selected':''}>${t('Numeri come 1.234,56')}</option><option value="punto" ${manuali[i]==='punto'?'selected':''}>${t('Numeri come 1,234.56')}</option></select>`;
    const dialog=this.modal(t('Importa inventario CSV'),`<p><strong>${h(fileName)}</strong> · ${csv.rows.length===1?t('{n} riga. Controlla i campi prima di importare.',{n:1}):t('{n} righe. Controlla i campi prima di importare.',{n:csv.rows.length})}</p>${sceltaProfilo}<details ${applicato?.nuove.length?'open':''}><summary>${t('Associa colonne e personalizza campi')}</summary><div class="il-map">${csv.headers.map((s,i)=>`<label><span>${h(s)}</span><select data-map="${i}">${mapping[i]===DA_ASSEGNARE?`<option value="${DA_ASSEGNARE}" selected>${t('Da assegnare')}</option>`:''}${Object.entries(DESTINAZIONI).map(([k,v])=>`<option value="${k}" ${mapping[i]===k?'selected':''}>${v}</option>`).join('')}</select>${conv(i)}</label>`).join('')}</div><div class="il-photo-add"><input data-nome-profilo value="${h(profilo?.fornitore??'')}" placeholder="${h(t('Nome del fornitore'))}" aria-label="${h(t('Nome del fornitore'))}"><button type="button" class="il-secondary" data-salva-profilo>${t('Salva come profilo')}</button></div><p class="il-help" data-esito-profilo role="status">${t('Il profilo ricorda associazione, numeri e separatore per i prossimi file dello stesso fornitore; ogni salvataggio è una versione nuova.')}</p></details><label class="il-choice"><input type="checkbox" data-update ${profilo?.aggiorna?'checked':''}> ${t('Aggiorna gli articoli con lo stesso SKU (altrimenti vengono ignorati)')}</label><div class="il-preview"></div><div class="il-progress" role="status" aria-live="polite"></div><p class="il-form-error" role="alert"></p><footer><button type="button" class="il-secondary" data-cancel-import hidden>${t('Interrompi dopo la riga corrente')}</button><button class="il-primary" data-run>${t('Importa inventario')}</button></footer>`,true);
    // righeFile[i]: numero nel file della riga normalizzata i (per il lotto); noteRiga: valori «non disponibili» per SKU.
    let normalized=[],extraFields=[],errors=[],righeFile=[],convenzioniUsate={};const changes=new Map(),idConteggio=new Map(),noteRiga=new Map();
    const existing=new Map(this.data.products.map(p=>[p.sku,p]));
    const label={name:t('nome'),description:t('descrizione'),category:t('categoria'),gender:t('destinazione'),size:t('taglia'),color:t('colore'),material:t('materiale'),price:t('prezzo'),cost:t('costo'),stock:t('scorte'),status:t('stato'),demo:t('demo'),photos:t('foto'),custom:t('campi')};
    const normalize=()=>{normalized=[];errors=[];extraFields=[];righeFile=[];changes.clear();noteRiga.clear();
      const duplicate=mapping.filter(k=>!['custom','skip',DA_ASSEGNARE].includes(k));if(new Set(duplicate).size!==duplicate.length)errors.push(t('Due colonne associate allo stesso campo: correggere la mappatura.'));
      const daAssegnare=csv.headers.filter((s,j)=>mapping[j]===DA_ASSEGNARE);
      if(daAssegnare.length)errors.push(t('Colonne nuove rispetto al profilo: {colonne}. Scegliere dove vanno (anche «Non importare») prima di importare.',{colonne:daAssegnare.join(', ')}));
      const mappaRighe=mapping.map(k=>k===DA_ASSEGNARE?'skip':k);
      csv.headers.forEach((label,j)=>{if(mapping[j]!=='custom')return;const known=this.data.fields.find(f=>f.id===campiProfilo[j])||campoDaIntestazione(label,this.data.fields);extraFields.push({id:known?.id||'csv_'+label.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'_').slice(0,45)+'_'+j,label,type:'text',category:'',options:[],required:false,column:j});});
      // Per uno SKU già presente si parte dal prodotto salvato: cambiano solo le celle piene (vedi importa.mjs).
      const campiExtra=Object.fromEntries(extraFields.map(f=>[f.column,f.id]));const colonnaSku=mapping.indexOf('sku');
      // Convenzione dei numeri decisa per colonna guardando tutte le celle; i valori ambigui senza indizi vengono segnalati.
      const convenzioni={},avvisi=[];convenzioniUsate=convenzioni;
      mapping.forEach((k,j)=>{const numerica=['price','cost','stock'].includes(k)||(k==='custom'&&this.data.fields.find(f=>f.id===campiExtra[j])?.type==='number');if(!numerica)return;
        const celle=csv.rows.map(r=>r[j]);convenzioni[j]=manuali[j]??convenzioneColonna(celle);const dubbi=convenzioni[j]?[]:ambigui(celle);
        if(dubbi.length)avvisi.push(t('{colonna}: {valori} letti come migliaia',{colonna:csv.headers[j],valori:dubbi.slice(0,3).join(', ')+(dubbi.length>3?'…':'')}));});
      const seen=new Set();csv.rows.forEach((row,i)=>{try{
        const old=existing.get(String(row[colonnaSku]??'').trim())||null;
        const note=[];const p=prodottoDaRiga(row,{mappatura:mappaRighe,campi:this.data.fields,categorie:this.data.categories,campiExtra,esistente:old,convenzioni,note});
        if(seen.has(p.sku))throw Error(t('SKU duplicato nel file'));seen.add(p.sku);
        // Più depositi: la quantità si cambia dal Magazzino; gli altri campi della riga si importano.
        if(old?.stock_locked&&p.stock!==old.stock){avvisi.push(t('{sku}: quantità ignorata (scorte in più depositi, cambiarle dal Magazzino)',{sku:p.sku}));p.stock=old.stock;}
        // Il segno «dati dimostrativi» non si toglie da un file (ticket 04): il prodotto diventa vero confermandone il prezzo.
        if(old?.demo===true&&p.demo===false){avvisi.push(t('{sku}: resta fra i dati dimostrativi finché non ne confermi il prezzo nella scheda',{sku:p.sku}));p.demo=true;}
        // Pubblicare un prodotto dimostrativo chiede il prezzo confermato (il server rifiuterebbe la riga): resta com'era.
        if(p.demo&&p.status==='active'&&old?.status!=='active'&&(!old||daConfermare(old.verifica)||Number(p.price)!==Number(old.price))){avvisi.push(t('{sku}: non pubblicato, ha dati dimostrativi: confermane il prezzo nella scheda',{sku:p.sku}));p.status=old?.status??'draft';}
        // «Non disponibile» nel file: il valore salvato resta, l'anteprima e il resoconto lo dicono (IMP-04).
        if(note.length){const testo=t('{campi} non disponibili nel file: restano come sono',{campi:note.map(n=>n.etichetta||label[n.campo]||n.campo).join(', ')});noteRiga.set(p.sku,testo);avvisi.push(`${p.sku}: ${testo}`);}
        if(old)changes.set(p.sku,campiCambiati(old,p));normalized.push(p);righeFile.push(i+2);
      }catch(e){errors.push(t('Riga {n}: {errore}',{n:i+2,errore:e.message}));}});
      // Colonna numerica assente dal file: i prodotti nuovi partono da 0, e lo si dice (una cella vuota invece è un errore).
      if(normalized.some(p=>!p.id))for(const k of NUMERICI)if(!mapping.includes(k))avvisi.push(t('{campo}: colonna assente, i prodotti nuovi partono da 0',{campo:label[k]}));
      const matching=normalized.filter(p=>p.id).length;
      const aggiorna=dialog.querySelector('[data-update]').checked;
      const modifiche=p=>!p.id?t('nuovo'):!aggiorna?t('ignorato (spuntare «Aggiorna»)'):changes.get(p.sku).length?changes.get(p.sku).map(k=>label[k]||k).join(', '):t('nessuna');
      // Anteprima delle differenze (IMP-10): quante schede cambierebbero e, in cima, le righe nuove o con modifiche.
      const cambia=p=>!p.id||(aggiorna&&changes.get(p.sku).length>0),daCambiare=normalized.filter(p=>p.id&&cambia(p)).length;
      const inCima=[...normalized].sort((a,b)=>cambia(b)-cambia(a));
      dialog.querySelector('.il-preview').innerHTML=`<p><b>${normalized.length}</b> ${t('righe valide')} · ${t('{n} nuovi',{n:normalized.length-matching})} · ${t('{n} SKU già presenti',{n:matching})} · ${t('{n} nuovi campi',{n:extraFields.filter(f=>!this.data.fields.some(x=>x.id===f.id)).length})}${aggiorna?` · ${t('{n} con modifiche',{n:daCambiare})}`:''}</p><div class="il-table"><table><thead><tr><th>SKU</th><th>${t('Nome')}</th><th>${t('Categoria')}</th><th>${t('Prezzo')}</th><th>${t('Scorte')}</th><th>${t('Modifiche')}</th></tr></thead><tbody>${inCima.slice(0,8).map(p=>`<tr><td>${h(p.sku)}</td><td>${h(p.name)}</td><td>${h(p.category)}</td><td>${money(p.price)}</td><td>${p.stock}</td><td>${h(modifiche(p))}</td></tr>`).join('')}</tbody></table></div><p class="il-help">${t('Con «Aggiorna» cambiano solo le celle piene delle colonne associate: stato, foto e campi assenti dal file restano invariati.')}${csv.codifica==='Windows-1252'?' '+t('File letto con la codifica Windows-1252 di Excel.'):''}</p>${avvisi.length?`<p class="il-help">${t('Da controllare: {avvisi}.',{avvisi:h(avvisi.join(' · '))})}</p>`:''}<p>${errors.length?h(errors.join(' · ')):t('Anteprima pronta. Nessun dato è stato ancora modificato.')}</p>`;
      dialog.querySelector('[data-run]').disabled=!!errors.length||!normalized.length;
    };normalize();dialog.querySelectorAll('[data-map]').forEach(s=>s.onchange=()=>{const i=+s.dataset.map;mapping[i]=s.value;dialog.querySelector(`[data-conv="${i}"]`).hidden=!numerica(s.value);normalize();});
    dialog.querySelectorAll('[data-conv]').forEach(s=>s.onchange=()=>{if(s.value)manuali[+s.dataset.conv]=s.value;else delete manuali[+s.dataset.conv];normalize();});
    // Un altro profilo (o nessuno): il file si rilegge con il suo separatore e la finestra riparte.
    dialog.querySelector('[data-profilo]')?.addEventListener('change',e=>{const p=file.profili.find(x=>x.id===e.target.value)??null;
      try{this.importCSV(Object.assign(parseCSV(file.testo,p?.separatore??null),{codifica:csv.codifica}),fileName,{...file,profilo:p});}catch(err){dialog.querySelector('.il-form-error').textContent=err.message;}});
    dialog.querySelector('[data-salva-profilo]').onclick=async e=>{
      const esito=dialog.querySelector('[data-esito-profilo]'),fornitore=dialog.querySelector('[data-nome-profilo]').value.trim();
      if(!fornitore){esito.textContent=t('Scrivere il nome del fornitore.');return;}
      if(mapping.includes(DA_ASSEGNARE)){esito.textContent=t('Assegnare prima tutte le colonne.');return;}
      e.target.disabled=true;
      try{
        const {profilo:p}=await api('/api/m/ishtar/profili',{fornitore,colonne:colonneProfilo({intestazioni:csv.headers,destinazioni:mapping,campi:Object.fromEntries(extraFields.map(f=>[f.column,f.id])),convenzioni:convenzioniUsate}),separatore:csv.delimiter,aggiorna:dialog.querySelector('[data-update]').checked});
        profilo=p;file.profili=[...(file.profili||[]).filter(x=>x.chiave!==p.chiave),p];
        esito.textContent=t('Profilo «{fornitore}» salvato: versione {versione}. Il prossimo file con queste colonne lo userà da solo.',{fornitore:p.fornitore,versione:p.versione});
      }catch(err){esito.textContent=err.message;}finally{e.target.disabled=false;}
    };dialog.querySelector('[data-update]').onchange=normalize;
    dialog.querySelector('[data-run]').onclick=async e=>{
      this.busy=true;this.cancelImport=false;e.target.disabled=true;dialog.querySelector('[data-cancel-import]').hidden=false;dialog.querySelectorAll('select,input').forEach(x=>x.disabled=true);
      let created=0,updated=0,skipped=0,unchanged=0,gia=0,lotto=null;const failed=[],pendenti=[];const update=dialog.querySelector('[data-update]').checked;
      // Righe senza scrittura (invariate, saltate) o fallite prima del server: al lotto a pacchetti (IMP-04).
      const svuota=async()=>{while(lotto&&pendenti.length)await api(`/api/m/ishtar/lotti/${lotto.id}`,{righe:pendenti.splice(0,500)});};
      try{const fields=[...this.data.fields];for(const f of extraFields)if(!fields.some(x=>x.id===f.id)){const {column,...definition}=f;fields.push(definition);}if(fields.length!==this.data.fields.length)await api('/api/catalogo',{fields,prima:this.data.fields});
        // Lotto del file (IMP-02, IMP-10): origine, impronta e associazione; lo stesso file interrotto riprende le righe mancanti.
        const aperto=await api('/api/m/ishtar/lotti',{nome_file:fileName,peso:file.peso??0,impronta:file.impronta,codifica:csv.codifica,separatore:csv.delimiter,righe_totali:csv.rows.length,
          mappatura:{intestazioni:csv.headers,destinazioni:mapping,campi:Object.fromEntries(extraFields.map(f=>[String(f.column),f.id])),convenzioni:convenzioniUsate,aggiorna:update,profilo:profilo?{id:profilo.id,versione:profilo.versione}:null}});
        lotto=aperto.lotto;const fatte=new Set(aperto.fatte||[]);
        for(let i=0;i<normalized.length;i++){if(this.cancelImport)break;const p=normalized[i],riga=righeFile[i],nota=noteRiga.get(p.sku);dialog.querySelector('.il-progress').textContent=t('Importazione {n}/{totale}: {nome}',{n:i+1,totale:normalized.length,nome:p.name});
          if(fatte.has(riga)){gia++;continue;}
          if(p.id&&!update){skipped++;pendenti.push({riga,sku:p.sku,esito:'saltato',motivo:t('SKU già presente: «Aggiorna» non spuntato')});continue;}
          // Articolo esistente: soli campi cambiati con il valore letto, quantità come conteggio (412 se intanto è cambiata).
          const chiave=`${p.sku}:${p.stock}`,idRiga=()=>{if(!idConteggio.has(chiave))idConteggio.set(chiave,nuovoId());return idConteggio.get(chiave);};
          const modifica=p.id?modificaDaScheda(existing.get(p.sku),p,idRiga):null;
          if(modifica&&!Object.keys(modifica.campi).length&&!modifica.conteggio){unchanged++;pendenti.push({riga,sku:p.sku,esito:'invariato',...(nota?{motivo:nota}:{})});continue;}
          const rif={id:lotto.id,riga,...(nota?{nota}:{})};
          try{await api('/api/catalogo',modifica?{modifica,lotto:rif}:{product:p,lotto:rif});p.id?updated++:created++;}catch(err){failed.push(`${p.sku}: ${err.message}`);pendenti.push({riga,sku:p.sku,esito:'errore',motivo:String(err.message).slice(0,2000)});}
          if(pendenti.length>=200)await svuota();}
        await svuota();
        // Interrotta: il lotto resta aperto e lo stesso file lo riprende; finita: si chiude.
        if(!this.cancelImport)await api(`/api/m/ishtar/lotti/${lotto.id}`,{concludi:true});
        const message=`${t('{creati} creati, {aggiornati} aggiornati, {invariati} invariati, {ignorati} ignorati, {errori} errori',{creati:created,aggiornati:updated,invariati:unchanged,ignorati:skipped,errori:failed.length})}${gia?' · '+t('{n} righe già importate prima, saltate',{n:gia}):''}${this.cancelImport?' · '+t('interrotta: ricaricare lo stesso file per riprendere'):''}.`;
        await this.leggi();this.busy=false;dialog.close();this.notice(message,failed.length>0);
        if(failed.length){const esito=this.modal(t('Esito importazione'),`<p>${h(message)}</p><pre>${h(failed.join('\n'))}</pre><footer><button type="button" class="il-primary" data-scarica-esito>${t('Scarica esito')}</button></footer>`);
          esito.querySelector('[data-scarica-esito]').onclick=()=>scaricaEsito(this,api,lotto.id).catch(e=>this.notice(e.message,true));}
      }catch(err){
        // Campi personalizzati cambiati altrove (412): si ricarica il catalogo e si chiede di ripetere l'importazione.
        if(err.stato===412){this.busy=false;dialog.close();await this.load();nativeToast(`${frase(err.message)} ${t("Catalogo ricaricato: ripetere l'importazione.")}`,{warn:true});return;}
        dialog.querySelector('.il-form-error').textContent=err.message;e.target.disabled=false;}finally{this.busy=false;}
    };
    dialog.querySelector('[data-cancel-import]').onclick=()=>{this.cancelImport=true;};
  }
}
if(!customElements.get('ishtar-catalog'))customElements.define('ishtar-catalog',Catalogo);
// La pagina è il componente originale, con gli stessi filtri, tile e tabella.
// Questo controller aggiunge solo API e strumenti nei dialog del design esistente.
Catalogo.prototype.renderLoading=function(){};
Catalogo.prototype.notice=function(message,error=false){nativeToast(message,error?{warn:true}:{});};
Catalogo.prototype.render=function(){
  this.statoCollegamento();
  if(!this.ready)return;
  this.querySelector('.il-error')?.remove();
  this.syncing=true;
  // Gli oggetti dei prodotti già mostrati si aggiornano invece di essere ricreati: l'«Undo» degli avvisi del kit tiene
  // l'oggetto della riga, e con un oggetto nuovo annullerebbe su una copia che non si vede più.
  const aperto=/^#\/products\/catalogue\/([^/?#]+)/.exec(location.hash)?.[1],esistenti=new Map((legacy.products||[]).map(p=>[p.id,p]));
  const prezzoAperto=aperto?esistenti.get(decodeURIComponent(aperto))?.price:undefined;
  mutateLegacy(()=>{
    legacy.products=this.data.products.map((p,i)=>Object.assign(esistenti.get(p.id)??{},{id:p.id,name:p.name,kind:p.category,sku:p.sku,size:p.size||'Unica',notes:p.description||'',family:p.material||'',
      tint:i%6+1,stock:p.stock,price:p.price,cost:p.cost,status:p.status||'draft',reorder:p.reorder??5,incoming:p.incoming??0,photo:p.photos?.[0]&&!p.photos[0].includes('segnaposto-prodotto')?p.photos[0]:null,color:p.color,verifica:p.verifica}));
    legacy.settings.currency='EUR';
    window.IshtarRepairRefs?.(legacy);
  });
  this.syncing=false;
  this.commercio=impronta(legacy);
  // Dettaglio di un prodotto aperto con un prezzo cambiato dal server: il campo prezzo del kit tiene il valore con cui si è
  // aperto (stato interno del componente), e uscendo dal campo lo riscriverebbe sopra quello nuovo. Il campo riceve il
  // prezzo attuale come una digitazione, che il kit registra; se l'utente lo sta modificando, resta il suo valore.
  const prezzoOra=aperto?legacy.products.find(p=>p.id===decodeURIComponent(aperto))?.price:undefined;
  if(prezzoAperto!==undefined&&prezzoOra!==undefined&&prezzoOra!==prezzoAperto)this.allineaCampoPrezzo(prezzoOra);
  if(!this.querySelector('.il-file')){
    const file=document.createElement('input');file.type='file';file.accept='.csv,text/csv';file.className='il-file';file.hidden=true;file.setAttribute('aria-label',t('Scegli CSV inventario'));
    file.onchange=()=>{if(file.files[0])this.readFile(file.files[0]);};this.append(file);
  }
};
Catalogo.prototype.allineaCampoPrezzo=function(prezzo){
  const campo=document.querySelector('form.pd__priceform input');
  if(!campo||document.activeElement===campo)return;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(campo,String(prezzo));
  campo.dispatchEvent(new Event('input',{bubbles:true}));
};
Catalogo.prototype.syncChanges=function(){
  if(this.syncing)return;
  if(!this.ready){this.primaDellaLettura();return;}
  this.pendingWrites??=new Map();
  // Solo le modifiche della pagina Prodotti che non toccano ordini, resi o bozze arrivano al database (sincronizza.mjs):
  // cassa, nuovi ordini e resi dimostrativi non cambiano le scorte reali e i valori del database tornano nello stato demo.
  const prima=this.commercio,dopo=impronta(legacy);this.commercio=dopo;
  const trovate=differenze(legacy.products||[],this.data.products);
  // In demo ogni modifica resta nel browser, anche le scorte mosse da ordini, cassa e resi: niente da ripristinare.
  if(inDemo()){
    if(!trovate.length)return;
    let strato=leggiStrato();
    for(const {id,campi} of trovate){Object.assign(this.data.products.find(x=>x.id===id),campi);strato=registraStrato(strato,this.server.get(id),campi);}
    salvaStrato(strato);return;
  }
  const esito=decidi({rotta:location.hash,prima,dopo,differenze:trovate});
  if(esito==='ripristina'){
    clearTimeout(this.restoreTimer);this.restoreTimer=setTimeout(()=>{this.render();
      const ora=Date.now();if(!this.demoNotice||ora-this.demoNotice>10000){this.demoNotice=ora;nativeToast(t('Azione dimostrativa: scorte e prezzi reali del catalogo non sono stati modificati.'));}},0);
    return;
  }
  // Prezzo, costo e stato con il valore da cui si parte; scorte e merce in arrivo come variazioni (collegamento.mjs).
  for(const {id,campi} of trovate){const p=this.data.products.find(x=>x.id===id);registraModifica(this.pendingWrites,id,soloCampi(p),campi,nuovoId);Object.assign(p,campi);}
  // S02 dei salvataggi: la coda entra subito nel diario di questa finestra, su questo computer (moduli/attese.js).
  this.salvaCoda();
  this.annota(trovate.map(x=>x.id).filter(id=>this.pendingWrites.has(id)));
  if(!this.pendingWrites.size)return;
  clearTimeout(this.changeTimer);this.changeTimer=setTimeout(()=>this.flush(),250);
};
// Catalogo non ancora letto (prima lettura in corso, o server che non risponde): la pagina mostra i prodotti che il browser
// aveva salvato. S02 dei salvataggi: una modifica di scorte, prezzi o stato entra in coda col valore da cui si è partiti e parte
// dopo la prima lettura, con le regole di sempre (il server scrive un prezzo solo se è ancora quello di partenza, e le scorte
// come variazione). In demo il database non si tocca e resta solo nel browser. Si dice subito, dopo l'avviso del pannello
// («… is now …»), perché ogni nuovo avviso chiude il precedente.
Catalogo.prototype.primaDellaLettura=function(){
  const prima=this.commercio,dopo=impronta(legacy);this.commercio=dopo;
  const base=[...this.foto].map(([id,v])=>({id,...v})),trovate=differenze(legacy.products||[],base);
  this.foto=new Map((legacy.products||[]).map(p=>[p.id,soloCampi(p)]));
  if(!trovate.length)return;
  const demo=inDemo();
  if(!demo){
    if(decidi({rotta:location.hash,prima,dopo,differenze:trovate})!=='scrivi')return;
    this.pendingWrites??=new Map();
    for(const {id,campi} of trovate)registraModifica(this.pendingWrites,id,soloCampi(base.find(x=>x.id===id)),campi,nuovoId);
    // Un prodotto salvato nel browser senza tutti i campi sembra cambiato a ogni gesto: se in coda non entra niente non si avvisa.
    const entrate=trovate.map(x=>x.id).filter(id=>this.pendingWrites.has(id));
    this.salvaCoda();this.annota(entrate);
    if(!entrate.length)return;
  }
  if(this.offline&&/^#\/products(\/|$)/.test(location.hash))setTimeout(()=>nativeToast(demo?t('Catalogo non collegato al server: la modifica non è stata salvata.')
    :t('Catalogo non collegato al server: la modifica resta in attesa e parte da sola appena il server risponde.'),{warn:true}),0);
};
// Frasi di successo coi dati reali (S01b dei salvataggi, moduli/esiti.mjs): prodotti entrati nella coda per le modifiche di
// questo momento (stesso giro del ciclo degli eventi, dimenticati subito dopo), e promessa del loro esito, decisa al primo
// giro della coda che finisce (collegamento.mjs, esitoCoda).
Catalogo.prototype.annota=function(ids){
  if(!ids.length)return;
  if(!this.adesso){this.adesso=new Set();queueMicrotask(()=>{this.adesso=null;});}
  for(const id of ids)this.adesso.add(id);
};
Catalogo.prototype.scrittiOra=function(){return [...(this.adesso||[])];};
Catalogo.prototype.confermato=function(ids){
  return new Promise(risolvi=>{(this.attese??=[]).push({ids:new Set(ids),salvati:new Set(),risolvi});});
};
// Coda dei salvataggi come promessa unica: readFile e la scheda prodotto la attendono. Il corpo parte sempre dopo
// l'assegnazione (await iniziale) e libera this.flushing solo se è ancora la propria esecuzione, anche con la coda vuota.
// Dopo un'interruzione si reinvia senza rileggere prima: ogni modifica porta il valore da cui è partita e le variazioni il
// loro id, quindi il server non riscrive ciò che è cambiato altrove e non conta due volte una variazione già ricevuta.
// Si rilegge dopo, a coda salvata: prima, una variazione già ricevuta ma ancora in coda comparirebbe due volte.
Catalogo.prototype.flush=function(){
  if(this.flushing)return this.flushing;
  if(!this.ready)return Promise.resolve(); // i prodotti non sono ancora letti: la coda parte alla prima lettura (leggi)
  const corsa=(async()=>{await null;
    const eraSospeso=!!this.salvataggioSospeso;let esito={salvati:[],scartati:[],sospeso:null,erroriServer:this.erroriServer||0};
    try{
      if(this.pendingWrites?.size){
        // All'apertura si aspetta di aver preso le code delle finestre chiuse: ciò che si è cambiato qui sopra i loro valori deve
        // partire insieme a loro (riprendi). Con un disco lento partiva prima la modifica più recente, e restava la più vecchia.
        const adozione=this.adozione;this.adozione=null;
        if(adozione)await entro(adozione,10000).catch(()=>{});
        this.inviando=true;
        // S02: prima di ogni invio la coda, coi segni di invio appena messi (svuotaCoda), è scritta sul disco: dopo un crash la
        // finestra che la riprende la reinvia come ripetizione, che il server riconosce.
        esito=await svuotaCoda({coda:this.pendingWrites,prodotto:id=>this.data.products.find(x=>x.id===id),
          invia:async corpo=>{await this.salvaCoda();return api('/api/catalogo',corpo);},aggiorna:(id,scheda)=>this.riallinea(id,scheda),
          scarta:s=>this.scartata(s),siLegge:()=>api().then(()=>true,()=>false),erroriServer:this.erroriServer||0});
        // Un errore interno conta contro la modifica solo se nello stesso momento il catalogo si legge: col database spento non
        // si legge niente, e dopo mezzo minuto ogni modifica in testa alla coda veniva scartata.
        if(esito.sospeso?.stato===500)try{await api();}catch{esito.erroriServer=0;}
      }
    }catch(e){esito={...esito,sospeso:e};}
    finally{this.inviando=false;if(this.flushing===corsa)this.flushing=null;}
    await this.dopoSalvataggi(esito,eraSospeso);
    // Se non riesce ci pensa load: riprova da solo e lo dice (come rileggiAltrove).
    if(eraSospeso&&!esito.sospeso&&!esito.scartati.length&&!this.pendingWrites?.size)await this.leggi().catch(()=>this.load());
  })();
  this.flushing=corsa;
  return corsa;
};
// S02 dei salvataggi: ciò che il server rifiuta, o che riguarda un prodotto che non c'è più, entra fra le modifiche in attesa
// (solo «Scarta») nella stessa scrittura che lo toglie dalla coda: chiudendo adesso non si perde.
Catalogo.prototype.scartata=function(s){
  if(s.mancante){s.motivo=t('Il prodotto non c’è più nel catalogo.');s.nome=diario.registri.get(chiaveCoda(FINESTRA,s.id))?.nome||s.nome;}
  if(inDemo())return;
  // Un campo cambiato di nuovo durante l'invio non lascia niente di rifiutato: il valore nuovo parte da solo.
  if(Object.keys(s.parte.campi).length||s.parte.movimenti.length)diario.scrivi({metti:[attesaDaScarto({finestra:FINESTRA,n:nuovoN(),scarto:s,ora:Date.now()})]});
  this.salvaCoda();
};
// Legge il catalogo dal server; i nuovi tentativi li decide chi la chiama. I prodotti con modifiche in coda restano come
// modificati; la copia del server serve a ripristinare una modifica rifiutata anche quando poi il server non risponde.
Catalogo.prototype.leggi=async function(){
  const inizio=this.versione||0,mia=this.partite=(this.partite||0)+1;
  const dati=await api();
  // Due letture possono finire in ordine inverso: una risposta più vecchia dell'ultima applicata si butta.
  if(mia<(this.applicata||0))return;
  this.applicata=mia;const primaVolta=!this.ready;
  // Prodotti riallineati da un salvataggio confermato mentre questa lettura era in corso: vale la copia più recente.
  const recenti=new Map([...(this.riallineati||[])].filter(([id,v])=>v>inizio&&this.server?.has(id)).map(([id])=>[id,this.server.get(id)]));
  dati.products=(dati.products||[]).map(p=>structuredClone(recenti.get(p.id)??p));
  this.server=new Map(dati.products.map(p=>[p.id,structuredClone(p)]));
  dati.products=inDemo()?applicaStrato(dati.products||[],leggiStrato()):conModificheInAttesa(dati.products||[],this.pendingWrites);
  this.data=dati;this.ready=true;this.offline=false;this.retries=0;clearTimeout(this.retryTimer);
  this.querySelector('.il-error')?.remove();this.render();
  // Code di finestre chiuse: alla prima lettura si guarda di nuovo (dopo un ricaricamento il lucchetto della pagina di prima può
  // cadere un attimo dopo), poi quelle già prese possono entrare in coda.
  if(primaVolta){
    this.adozione=this.adottaCoda();
    if(this.pendingWrites?.size){clearTimeout(this.changeTimer);this.changeTimer=setTimeout(()=>this.flush(),250);}
    if(this.dopoPronto){this.dopoPronto=false;this.rileggiAltrove();}
  }
  this.riprendi();
};
// S02 dei salvataggi (UX-10, consulente 27/12/2026): la coda di questa finestra nel diario sul computer, com'è («in coda», o
// «in riprova» col salvataggio sospeso), così una chiusura, un crash o un riavvio non la perdono.
Catalogo.prototype.salvaCoda=function(){
  if(inDemo())return Promise.resolve();
  const nome=id=>{const p=this.data?.products?.find(x=>x.id===id)??legacy.products?.find(x=>x.id===id);return p?.name||p?.sku||id;};
  const fermo=this.salvataggioSospeso||(!this.ready&&this.offline),motivo=!fermo?'':this.salvataggioSospeso?this.motivoSalvataggio:this.motivoLettura;
  return diario.scrivi(allineaCoda(diario.registri,{finestra:FINESTRA,coda:this.pendingWrites||new Map(),nome,stato:fermo?'in-riprova':'in-coda',motivo,ora:Date.now()}));
};
// Code di finestre chiuse (moduli/attese.js, adottaOrfane): passano al diario di questa finestra e restano da parte (attese.mjs,
// codaRipresa) finché riprendi() le può mettere in coda; le parti rifiutate restano fra le modifiche in attesa. All'apertura,
// quando un'altra finestra si chiude e ogni 30 secondi (moduli.js).
Catalogo.prototype.adottaCoda=async function(){
  if(inDemo())return;
  try{await adottaOrfane('catalogo',r=>famiglia(r)==='coda'?codaRipresa(r,{finestra:FINESTRA,n:nuovoN(),ora:Date.now()}):adotta(r,FINESTRA,nuovoN()));}
  catch(e){diario.errore(e);return;}
  this.riprendi();
};
// Le voci da parte entrano nella coda, coi loro segni di invio, quando il catalogo è letto e qui quel prodotto non ha già
// modifiche in coda. Se le ha, e sono state fatte dopo e sopra quelle della finestra chiusa, diventano una voce sola
// (collegamento.mjs, sovrapponi); se sono alternative non si fondono e quella presa aspetta che l'altra sia salvata. Un prodotto
// che questa copia del catalogo non ha può essere nato in un'altra finestra: si rilegge, e solo una lettura partita dopo averlo
// visto mancare può dire che non c'è più; allora la modifica si può solo scartare.
Catalogo.prototype.riprendi=function(){
  if(inDemo()||!this.ready)return;
  const metti=[],togli=[],prese=new Map(),ora=Date.now();let rileggi=false;
  // Dalla più recente: ogni voce più vecchia va sotto quella già in coda, e una catena di sessioni chiuse diventa una voce sola.
  // Nell'ordine contrario l'ultimo prezzo scelto perdeva contro il primo, in silenzio (controllo del 30/12/2026).
  for(const r of diario.mie(FINESTRA).filter(r=>r.ripresa).sort((a,b)=>(b.creata||0)-(a.creata||0))){
    const propria=this.pendingWrites?.get(r.id),dopo=propria&&((prese.get(r.id)??diario.registri.get(chiaveCoda(FINESTRA,r.id)))?.creata??ora)>=(r.creata||0);
    const unita=dopo&&!this.inviando&&this.server.has(r.id)?sovrapponi(r.voce,propria):null;
    if(propria&&!unita)continue;
    if(this.server.has(r.id)){
      const voce=unita??structuredClone(r.voce);prese.set(r.id,r);togli.push(r.chiave);
      if(vuota(voce))this.pendingWrites?.delete(r.id);else (this.pendingWrites??=new Map()).set(r.id,voce);
      continue;
    }
    const vista=(this.mancanti??=new Map()).get(r.chiave);
    if(vista===undefined||this.applicata<=vista){if(vista===undefined)this.mancanti.set(r.chiave,this.partite);rileggi=true;continue;}
    this.mancanti.delete(r.chiave);togli.push(r.chiave);
    metti.push(attesaDaScarto({finestra:FINESTRA,n:nuovoN(),scarto:{id:r.id,nome:r.nome,motivo:t('Il prodotto non c’è più nel catalogo.'),mancante:true,conflitto:false,parte:r.voce},ora}));
  }
  // Nel diario va ciò che resta in coda alla fine: di una catena che torna al valore di partenza non resta niente.
  for(const r of prese.values()){const voce=this.pendingWrites?.get(r.id);
    if(voce)metti.push(recordCoda({finestra:FINESTRA,id:r.id,nome:r.nome,voce,ora,creata:r.creata}));else togli.push(chiaveCoda(FINESTRA,r.id));}
  if(togli.length)diario.scrivi({metti,togli});
  if(rileggi)this.rileggiAltrove();
  if(!prese.size)return;
  for(const r of prese.values()){
    if(this.pendingWrites?.has(r.id))(this.riprese??=new Map()).set(r.id,r.nome);
    const i=this.data.products.findIndex(x=>x.id===r.id);if(i>=0)this.data.products[i]=conModificheInAttesa([structuredClone(this.server.get(r.id))],this.pendingWrites)[0];
  }
  this.render();
  clearTimeout(this.changeTimer);this.changeTimer=setTimeout(()=>this.flush(),250);
};
// Un'altra finestra ha salvato prodotti (o scorte, con ordini, cassa e resi): si rilegge il catalogo a coda vuota, come dopo
// un salvataggio sospeso (una variazione ancora in coda comparirebbe due volte), al più ogni 2 secondi: un'importazione di
// là ne salva centinaia di fila. L'ultima lettura parte comunque dopo l'ultimo messaggio.
Catalogo.prototype.rileggiAltrove=function(){
  if(inDemo())return;
  if(!this.ready){this.dopoPronto=true;return;} // la prima lettura può essere partita prima di quel salvataggio
  if(this.timerAltrove)return;
  this.timerAltrove=setTimeout(()=>{this.timerAltrove=null;
    if(this.flushing||this.pendingWrites?.size||this.salvataggioSospeso){this.rileggiAltrove();return;}
    // Se non riesce ci pensa load: riprova da solo e lo dice. Prima la pagina teneva prezzi e scorte vecchi senza avvisare.
    this.altroveAlle=Date.now();this.leggi().catch(()=>this.load());},Math.max(300,(this.altroveAlle||0)+2000-Date.now()));
};
// «Ripristina i dati demo»: i prodotti tornano ai valori del database.
Catalogo.prototype.azzeraDemo=function(){
  if(!inDemo())return;
  salvaStrato({});
  if(!this.ready)return;
  this.data.products=[...this.server.values()].map(p=>structuredClone(p));this.render();
};
// Prima di passare alla demo: salva le modifiche in coda e dice se ne restano.
Catalogo.prototype.inAttesa=async function(){
  clearTimeout(this.changeTimer);await this.flush();
  return !!this.pendingWrites?.size;
};
// Scheda confermata dal server dopo un salvataggio: diventa la copia del server e, con le modifiche ancora in coda
// sommate, quella del pannello. Si ridisegna solo se cambia qualcosa (per esempio scorte vendute nel frattempo), subito:
// una differenza fra pagina e copia diventerebbe una variazione inventata al clic successivo.
Catalogo.prototype.riallinea=function(id,scheda){
  if(!scheda)return;
  this.server?.set(id,structuredClone(scheda));
  this.versione=(this.versione||0)+1;(this.riallineati??=new Map()).set(id,this.versione);
  const i=this.data.products.findIndex(x=>x.id===id);if(i<0)return;
  const nuova=conModificheInAttesa([structuredClone(scheda)],this.pendingWrites)[0];
  if(JSON.stringify(nuova)===JSON.stringify(this.data.products[i]))return;
  this.data.products[i]=nuova;this.render();
};
// Esito di un giro della coda: nuovo tentativo se il server non risponde, ripristino delle modifiche rifiutate e un solo
// avviso finale (ogni nuovo avviso del pannello chiude il precedente: più avvisi di seguito non si leggerebbero).
Catalogo.prototype.dopoSalvataggi=async function({salvati,scartati,sospeso,erroriServer},eraSospeso){
  if(this.attese?.length){
    const tolti=new Set(scartati.map(s=>s.id)),attese=this.attese;this.attese=[];
    for(const a of attese){for(const s of salvati)if(a.ids.has(s.id))a.salvati.add(s.id);a.risolvi(esitoCoda({ids:a.ids,salvati:a.salvati,scartati:tolti,inCoda:this.pendingWrites||new Map()}));}
  }
  this.erroriServer=sospeso?erroriServer:0;
  if(sospeso){
    this.salvataggioSospeso=true;this.motivoSalvataggio=frase(sospeso.message);
    this.tentativiSalvataggio=(this.tentativiSalvataggio||0)+1;
    clearTimeout(this.changeTimer);this.changeTimer=setTimeout(()=>this.flush(),attesaRiprova(this.tentativiSalvataggio-1));
  }else{this.salvataggioSospeso=false;this.tentativiSalvataggio=0;this.motivoSalvataggio='';}
  // S02: la coda nel diario («in riprova» se sospesa); le parti rifiutate ci sono già (scartata).
  this.salvaCoda();
  const nomi=l=>[...new Set(l.map(s=>s.nome))],elenco=l=>nomi(l).slice(0,3).map(n=>`«${n}»`).join(', ')+(nomi(l).length>3?' '+t('e altri {n}',{n:nomi(l).length-3}):'');
  // Modifiche riprese da una finestra chiusa e salvate adesso: partono da sole, quindi si dice di quali prodotti sono. Nel
  // frattempo il titolare può aver deciso altro (consulente, 27/12/2026).
  const tornate=salvati.filter(s=>this.riprese?.has(s.id)).map(s=>({nome:this.riprese.get(s.id)}));
  for(const s of [...salvati,...scartati])this.riprese?.delete(s.id);
  const riprese=tornate.length?t('Salvate le modifiche ai prodotti rimaste da una finestra chiusa: {elenco}. Controlla che siano ancora giuste.',{elenco:elenco(tornate)}):'';
  let avviso=null;
  // Le modifiche rifiutate tornano subito ai valori del server, con sopra ciò che è ancora in coda per quel prodotto (il resto della
  // stessa modifica può essere sospeso: la pagina teneva il valore rifiutato come se valesse); poi, se risponde, si rilegge.
  for(const s of scartati){const p=this.data.products.find(x=>x.id===s.id),orig=this.server?.get(s.id);if(!p||!orig)continue;
    Object.assign(orig,s.attuali);Object.assign(p,soloCampi(conModificheInAttesa([orig],this.pendingWrites)[0]));}
  // Un valore corretto di nuovo mentre la richiesta era in viaggio non lascia niente di rifiutato: quello nuovo è già in coda.
  const rifiuti=scartati.filter(s=>s.mancante||Object.keys(s.parte.campi).length||s.parte.movimenti.length);
  if(rifiuti.length){
    this.render();
    if(!sospeso)await this.load();
    const riletto=!sospeso&&!this.offline,conflitti=rifiuti.filter(s=>s.conflitto),rifiutati=rifiuti.filter(s=>!s.conflitto),parti=[];
    // Valore cambiato altrove (412): non si salva, si dice il valore attuale e si ricarica il catalogo.
    if(conflitti.length===1)parti.push(frase(conflitti[0].motivo).replace(/^Modifica non salvata:/,t('Modifica di «{nome}» non salvata:',{nome:conflitti[0].nome})));
    else if(conflitti.length)parti.push(t('Modifiche non salvate per {elenco}: valori cambiati altrove nel frattempo.',{elenco:elenco(conflitti)}));
    if(conflitti.length&&riletto)parti.push(t('Catalogo ricaricato con i valori attuali.'));
    if(rifiutati.length)parti.push(t('Salvataggio non riuscito per {elenco}: {motivi} Ripristinati i valori del database.',{elenco:elenco(rifiutati),motivi:[...new Set(rifiutati.map(s=>frase(s.motivo)))].join(' ')}));
    if(riprese)parti.push(riprese);
    avviso=[parti.join(' '),{warn:true}];
  }else if(sospeso&&this.tentativiSalvataggio===1)avviso=[`${t('Le modifiche restano in attesa e verranno salvate appena possibile.')} ${this.motivoSalvataggio}`.trim(),{warn:true}];
  else if(eraSospeso&&!sospeso&&salvati.length&&!this.pendingWrites?.size)avviso=[[t('Server di nuovo raggiungibile: le modifiche in attesa sono state salvate.'),riprese].filter(Boolean).join(' '),riprese?{warn:true}:{}];
  else if(riprese)avviso=[riprese,{warn:true}];
  // L'avviso sui prodotti ripresi e quello del motore sulle modifiche in attesa si aspettano a vicenda (moduli.js, avvisaDopo): ognuno
  // chiude il precedente, e all'apertura il primo restava a schermo un attimo.
  const dopo=riprese?Math.max(0,(window.IshtarModuli?.avvisoAlle??0)+4500-Date.now()):0;
  if(riprese)this.avvisoAlle=Date.now()+dopo;
  if(avviso&&dopo)setTimeout(()=>nativeToast(...avviso),dopo);else if(avviso)nativeToast(...avviso);
  this.statoCollegamento();
  this.riprendi();
};
// Avviso fisso e discreto nella pagina Prodotti finché il catalogo non è collegato o ci sono modifiche in attesa, con il motivo.
Catalogo.prototype.statoCollegamento=function(){
  let el=this.querySelector('.il-collegamento');
  const attesa=this.pendingWrites?.size||0,unisci=(...parti)=>[...parti,t('Nuovo tentativo in corso…')].filter(Boolean).join(' ');
  const testo=this.offline&&!this.ready?unisci(inDemo()?t('Catalogo non collegato al server: la pagina mostra i dati dimostrativi del browser e le modifiche non vengono salvate.')
      :t('Catalogo non collegato al server: la pagina mostra i prodotti salvati in questo browser, le modifiche restano in attesa e partono da sole appena il server risponde.'),this.motivoLettura)
    :this.salvataggioSospeso&&attesa?unisci(attesa===1?t('{n} modifica in attesa di salvataggio.',{n:attesa}):t('{n} modifiche in attesa di salvataggio.',{n:attesa}),this.motivoSalvataggio)
    :this.offline?unisci(t('Catalogo non aggiornato: la rilettura dal server non è riuscita.'),this.motivoLettura):'';
  if(!testo||!/^#\/products(\/|$)/.test(location.hash)){el?.remove();return;}
  if(!el){el=document.createElement('div');el.className='chip glass il-collegamento';el.setAttribute('role','status');el.setAttribute('aria-live','polite');this.append(el);}
  if(el.textContent!==testo)el.textContent=testo;
};
if(!window.IshtarCatalog){
  const controller=document.createElement('ishtar-catalog');window.IshtarCatalog=controller;
  window.addEventListener('ishtar:legacy-change',()=>controller.syncChanges());
  // Ritorno della rete o della pagina: nuovo tentativo immediato. Con salvataggi sospesi basta la coda, che rilegge da sé il
  // catalogo prima di inviare (lettura e invio insieme potrebbero mostrare valori vecchi per un prodotto appena salvato).
  const riprova=()=>{if(controller.salvataggioSospeso){clearTimeout(controller.changeTimer);controller.flush();}else if(controller.offline||!controller.ready){clearTimeout(controller.retryTimer);controller.load();}};
  window.addEventListener('online',riprova);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')riprova();});
  // Scheda chiusa o ricaricata con salvataggi in coda o in corso: il browser chiede conferma prima di perderli.
  window.addEventListener('beforeunload',e=>{if(controller.pendingWrites?.size||controller.flushing){e.preventDefault();e.returnValue='';}});
  document.addEventListener('dragover',e=>{if(e.dataTransfer?.types.includes('Files')&&location.hash.startsWith('#/products'))e.preventDefault();});
  document.addEventListener('drop',e=>{if(!location.hash.startsWith('#/products')||!e.dataTransfer?.files.length)return;e.preventDefault();controller.readFile(e.dataTransfer.files[0]);});
  controller.importChoose=()=>{if(fermoInDemo())return;const file=controller.querySelector('.il-file');file.value='';file.click();};
  // «Importa ed esporta»: importazioni precedenti, resoconti e annullamento (ticket 05); solo con i dati reali.
  controller.strumenti=()=>{if(fermoInDemo())return;apriStrumenti(controller,api).catch(e=>controller.notice(e.message,true));};
  // Modifiche in blocco (piani, ticket 06): dalla barra dei prodotti scelti nel Catalogo (moduli/prodotti.js).
  controller.blocco=(ids,opzioni)=>{if(fermoInDemo())return;apriBlocco(controller,api,ids,opzioni).catch(e=>controller.notice(e.message,true));};
  document.body.append(controller);
}
export default function Products(props){return runtime().jsx(OriginalProducts,props);}
