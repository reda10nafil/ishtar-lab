// Modifiche in blocco del catalogo (piani, ticket 06: CAT-05) senza DOM né rete. Verificato in verifiche/catalogo-blocco.test.mjs.
//
// Una selezione di prodotti riceve un'azione: stato, prezzo (valore o percentuale, ai centesimi), un attributo
// (destinazione, materiale o un campo personalizzato valido per tutti i prodotti scelti) oppure la conferma dei prezzi
// dimostrativi. Il piano dice per ogni prodotto il prima e il dopo, oppure perché resta com'è (saltato o invariato):
// l'anteprima lo mostra tutto prima della conferma. Ogni prodotto poi va al server da solo, con il valore di partenza
// (412 se intanto è cambiato) e il riferimento al lotto che fa da storico e permette l'annullamento.
import {t,soldi} from '../lingua/lingua.mjs';
import {dalServer} from '../lingua/server.mjs';
import {controllaValore} from './campi.mjs';

export const STATI=['active','draft','archived'];
export const GENERI=['Uomo','Donna','Unisex'];
/** Prodotti per modifica: il server accetta lotti fino a 1000 righe. */
export const MASSIMO=1000;

const daConfermare=v=>!!v&&(v.prezzo?.vero===false||v.costo?.vero===false);
const normale=v=>v===undefined||v===null?'':typeof v==='string'?v.trim():v;
const uguale=(a,b)=>JSON.stringify(normale(a))===JSON.stringify(normale(b));
export const centesimi=v=>Math.round(Number(v)*100)/100;

/** Id dell'operazione: 64 cifre esadecimali a caso. Rimandato dopo una risposta persa, ritrova lo stesso lotto. */
export const nuovaOperazione=()=>globalThis.crypto.randomUUID().replaceAll('-','')+globalThis.crypto.randomUUID().replaceAll('-','');

export const nomeStato=s=>({active:t('Attivo'),draft:t('Bozza'),archived:t('Archiviato')}[s]??s);

/** Etichetta di un campo del blocco: i campi personalizzati con la loro etichetta salvata. */
export function nomeCampo(campo,campi=[]){
  if(String(campo).startsWith('custom.'))return campi.find(f=>f.id===campo.slice(7))?.label??campo.slice(7);
  return {status:t('stato'),price:t('prezzo'),gender:t('destinazione'),material:t('materiale'),conferma:t('conferma del prezzo')}[campo]??campo;
}

/**
 * Attributi che si possono scrivere in blocco su questi prodotti: destinazione, materiale e i campi personalizzati
 * senza categoria o della categoria di tutti i prodotti scelti (un campo di un'altra categoria non vale per tutti).
 */
export function attributiPer(prodotti,campi=[]){
  const comuni=campi.filter(f=>!f.category||prodotti.every(p=>p.category===f.category));
  return [{id:'gender',tipo:'select',opzioni:GENERI},{id:'material',tipo:'text'},...comuni.map(f=>({id:'custom.'+f.id,tipo:f.type,opzioni:f.options??[],campo:f}))];
}

/** Nuovo prezzo: imposta un valore, oppure aumenta o diminuisce in percentuale; sempre ai centesimi. */
export function nuovoPrezzo(prezzo,{modo,valore}){
  const v=Number(valore);
  if(!Number.isFinite(v)||v<0)return NaN;
  if(modo==='imposta')return centesimi(v);
  if(modo==='aumenta')return centesimi(Number(prezzo)*(1+v/100));
  if(modo==='diminuisci')return centesimi(Number(prezzo)*(1-v/100));
  return NaN;
}

/** Valore di un attributo letto dal pannello, nel tipo del campo: numero, sì/no, testo senza spazi ai lati. */
export function valoreAttributo(attributo,testo){
  if(attributo?.tipo==='number')return testo===''||testo===null||testo===undefined?'':Number(String(testo).replace(',','.'));
  if(attributo?.tipo==='boolean')return testo==='Sì'||testo===true?true:testo==='No'||testo===false?false:'';
  return String(testo??'').trim();
}

const valoreDi=(p,campo)=>campo.startsWith('custom.')?p.custom?.[campo.slice(7)]:p[campo];

function rigaStato(p,valore){
  const prima=p.status;
  if(prima===valore)return {esito:'invariato',prima,dopo:valore};
  // Stessa regola del server: un dimostrativo non diventa attivo senza il prezzo confermato.
  if(valore==='active'&&p.demo&&p.verifica?.prezzo?.vero===false)return {esito:'saltato',prima,dopo:valore,motivo:t('prezzo dimostrativo da confermare prima di pubblicare')};
  return {esito:'cambia',prima,dopo:valore};
}

function rigaPrezzo(p,azione){
  const prima=Number(p.price),dopo=nuovoPrezzo(prima,azione);
  if(!(dopo>0))return {esito:'saltato',prima,dopo:Number.isFinite(dopo)?dopo:null,motivo:t('il nuovo prezzo deve essere maggiore di zero')};
  if(centesimi(prima)===dopo)return {esito:'invariato',prima,dopo};
  // La conferma vale per l'importo confermato: con un prezzo nuovo torna da confermare (l'annullamento la rende di nuovo valida).
  const avviso=p.demo&&p.verifica?.prezzo?.vero===true?t('la conferma del prezzo decade: andrà confermato di nuovo'):undefined;
  return {esito:'cambia',prima,dopo,...(avviso?{avviso}:{})};
}

function rigaAttributo(p,azione,attributi){
  const a=attributi.find(x=>x.id===azione.campo),campo=azione.campo,prima=valoreDi(p,campo)??null;
  if(!a)return {esito:'saltato',prima,dopo:azione.valore,motivo:t('campo non previsto per questo prodotto')};
  const dopo=a.campo?valoreAttributo(a,azione.valore):String(azione.valore??'').trim();
  if(a.campo){
    if(a.campo.category&&a.campo.category!==p.category)return {esito:'saltato',prima,dopo,motivo:t('campo non previsto per questo prodotto')};
    if(dopo===''&&a.campo.required)return {esito:'saltato',prima,dopo,motivo:t('campo obbligatorio: non si può svuotare')};
    const problema=dopo===''?null:controllaValore(a.campo,dopo);
    if(problema)return {esito:'saltato',prima,dopo,motivo:dalServer(problema)};
  }else if(campo==='gender'&&!GENERI.includes(dopo))return {esito:'saltato',prima,dopo,motivo:t('valore non valido')};
  if(uguale(prima,dopo))return {esito:'invariato',prima,dopo};
  return {esito:'cambia',prima,dopo};
}

function rigaConferma(p){
  if(!p.demo)return {esito:'saltato',motivo:t('non ha dati dimostrativi')};
  if(!daConfermare(p.verifica))return {esito:'invariato',motivo:t('prezzo già confermato')};
  if(!(Number(p.price)>0))return {esito:'saltato',motivo:t('senza prezzo: scriverlo prima di confermarlo')};
  // Il costo si conferma solo se è da confermare (chi non vede i margini non lo riceve e conferma il solo prezzo).
  const conCosto=p.verifica?.costo?.vero===false;
  return {esito:'cambia',prima:t('da confermare'),dopo:conCosto?t('prezzo {prezzo} e costo {costo}',{prezzo:soldi(p.price),costo:soldi(p.cost)}):t('prezzo {prezzo}',{prezzo:soldi(p.price)}),
    conferma:{id:p.id,sku:p.sku,prezzo:Number(p.price),...(conCosto?{costo:Number(p.cost)}:{})}};
}

/**
 * Piano di una modifica in blocco: una riga per prodotto con esito (cambia, invariato, saltato), campo, prima, dopo,
 * motivo ed eventuale avviso. In cima le righe che cambiano, poi le saltate, poi le invariate; dentro, l'ordine di partenza.
 */
export function piano(prodotti,azione,{campi=[]}={}){
  const attributi=azione.tipo==='attributo'?attributiPer(prodotti,campi):[];
  const campo={stato:'status',prezzo:'price',attributo:azione.campo,conferma:'conferma'}[azione.tipo];
  const righe=prodotti.map(p=>{
    const r=azione.tipo==='stato'?rigaStato(p,azione.valore):azione.tipo==='prezzo'?rigaPrezzo(p,azione):azione.tipo==='attributo'?rigaAttributo(p,azione,attributi):rigaConferma(p);
    return {p,campo,...r};
  });
  const peso={cambia:0,saltato:1,invariato:2};
  const ordinate=righe.map((r,i)=>[r,i]).sort((a,b)=>peso[a[0].esito]-peso[b[0].esito]||a[1]-b[1]).map(([r])=>r);
  const conta=e=>righe.filter(r=>r.esito===e).length;
  return {righe:ordinate,cambiano:conta('cambia'),saltati:conta('saltato'),invariati:conta('invariato'),avvisi:righe.filter(r=>r.avviso).length};
}

/** Corpo per /api/catalogo di una riga che cambia, con il riferimento al lotto (`riga` = posizione + 2, come nei CSV). */
export function corpoRiga(r,rif){
  if(r.conferma)return {conferma:r.conferma,lotto:rif};
  return {modifica:{id:r.p.id,sku:r.p.sku,campi:{[r.campo]:{prima:[r.prima??null],dopo:r.dopo}},movimenti:[]},lotto:rif};
}

/** Valore leggibile nell'anteprima e nello storico. */
export function mostraValore(campo,v){
  if(v===null||v===undefined||v==='')return t('vuoto');
  if(campo==='status')return nomeStato(v);
  if(campo==='price')return Number.isFinite(Number(v))?soldi(v):String(v);
  if(campo==='gender')return v==='Uomo'||v==='Donna'?t(v):v;
  if(typeof v==='boolean')return v?t('Sì'):t('No');
  return String(v);
}

/** Descrizione dell'azione per lo storico (dalla `mappatura.azione` del lotto). */
export function descriviAzione(azione,campi=[]){
  if(!azione)return t('Modifica in blocco');
  if(azione.tipo==='stato')return t('Stato → {valore}',{valore:nomeStato(azione.valore)});
  if(azione.tipo==='prezzo'){
    const n=String(azione.valore).replace('.',',');
    return azione.modo==='imposta'?t('Prezzo → {valore}',{valore:soldi(azione.valore)}):azione.modo==='aumenta'?t('Prezzo +{n}%',{n}):t('Prezzo −{n}%',{n});
  }
  if(azione.tipo==='attributo'){
    const nome=nomeCampo(azione.campo,campi);
    return t('{campo} → {valore}',{campo:nome.charAt(0).toUpperCase()+nome.slice(1),valore:mostraValore(azione.campo,azione.valore)});
  }
  return t('Conferma dei prezzi dimostrativi');
}

/** «3 modificati, 1 saltato, 0 errori» (le conferme: «confermati») dai conteggi del server. */
export function riepilogoBlocco(lotto){
  const c=lotto?.conteggi||{},n=c.aggiornato??0,saltati=(c.saltato??0)+(c.invariato??0),errori=(c.errore??0)+(c.conflitto??0);
  const fatti=lotto?.mappatura?.azione?.tipo==='conferma'?(n===1?t('1 confermato'):t('{n} confermati',{n})):(n===1?t('1 modificato'):t('{n} modificati',{n}));
  return [fatti,saltati===1?t('1 lasciato com’era'):t('{n} lasciati com’erano',{n:saltati}),errori===1?t('1 errore'):t('{n} errori',{n:errori})].join(', ');
}
