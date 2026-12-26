// Esportazione del catalogo in CSV (piani, ticket 05: IMP-09), senza DOM né rete: l'inverso dell'importazione. Ogni
// intestazione si riconosce da sola nell'importazione (destinazione, campoDaIntestazione) e ogni valore torna uguale da
// prodottoDaRiga: un file esportato e reimportato senza modifiche non cambia nulla. I valori arrivano dal server
// (ishtar/catalogo/esporta, una riga per variante). Verificato in verifiche/catalogo-esporta.test.mjs.
import {t,lingua} from '../lingua/lingua.mjs';
import {fusoAttivo} from '../moduli/fuso.mjs';
import {conApice} from './csv.mjs';
import {campoDaIntestazione,destinazione} from './importa.mjs';

// Intestazioni fisse per lingua, tutte fra quelle che l'importazione riconosce da sola (ALIAS di importa.mjs): non
// passano da t(), perché una traduzione diversa («Colour») finirebbe fra i campi personalizzati.
const INTESTAZIONI={
  it:{sku:'SKU',name:'Nome',description:'Descrizione',category:'Categoria',gender:'Genere',size:'Taglia',color:'Colore',material:'Materiale',price:'Prezzo',cost:'Costo',stock:'Quantità',photos:'Foto',demo:'Dati dimostrativi',status:'Stato',variante_di:'Variante di'},
  en:{sku:'SKU',name:'Name',description:'Description',category:'Category',gender:'Gender',size:'Size',color:'Color',material:'Material',price:'Price',cost:'Cost',stock:'Stock',photos:'Images',demo:'Demo data',status:'Status',variante_di:'Variant of'},
};
const STATI={it:{draft:'bozza',active:'attivo',archived:'archiviato'},en:{draft:'draft',active:'active',archived:'archived'}};
const SI_NO={it:['sì','no'],en:['yes','no']};

/** Numero che l'importazione rilegge uguale: niente forme ambigue come 1.234 (migliaia o decimali?). */
export function numeroCsv(n,decimali=null){
  if(typeof n!=='number'||!Number.isFinite(n))return '';
  if(decimali!==null&&Number(n.toFixed(decimali))===n)return n.toFixed(decimali);
  const s=String(n);
  if(/e/i.test(s))return n.toFixed(20).replace(/0+$/,'').replace(/\.$/,'');
  return /\.\d{3}$/.test(s)?`${s}0`:s;
}

/**
 * Colonne dell'esportazione: le intestazioni fisse nella lingua del pannello, poi i campi personalizzati con la loro
 * etichetta, o con l'id quando l'etichetta finirebbe altrove (un nome riservato o già usato). Un campo che non si
 * riconoscerebbe in nessun modo resta fuori ed è elencato in `esclusi`.
 */
export function colonneCatalogo(campi=[],{margini=false,varianti=false,l=lingua()}={}){
  const nomi=INTESTAZIONI[l]??INTESTAZIONI.it;
  const fisse=['sku','name','description','category','gender','size','color','material','price',...(margini?['cost']:[]),'stock','photos','demo','status',...(varianti?['variante_di']:[])]
    .map(chiave=>({chiave,intestazione:nomi[chiave]}));
  const colonne=[...fisse],esclusi=[];
  for(const f of campi){
    const intestazione=[f.label,f.id].find(h=>h&&destinazione(h)==='custom'&&campoDaIntestazione(h,campi)===f&&!colonne.some(c=>c.intestazione===h));
    if(intestazione)colonne.push({chiave:'custom',campo:f,intestazione});else esclusi.push(f.label||f.id);
  }
  return {colonne,esclusi};
}

/** Cella di una riga per una colonna, come la scriverebbe chi prepara il file per l'importazione. */
function valore(p,c,l){
  const siNo=v=>v===true?SI_NO[l][0]:v===false?SI_NO[l][1]:'';
  switch(c.chiave){
    case 'price':case 'cost':return numeroCsv(p[c.chiave],2);
    case 'stock':return numeroCsv(p.stock);
    case 'photos':return (p.photos||[]).join(' | ');
    case 'demo':return siNo(p.demo);
    case 'status':return p.status?STATI[l][p.status]??p.status:'';
    case 'variante_di':return p.variante_di??'';
    case 'custom':{
      const f=c.campo,v=p.custom?.[f.id];
      // Un campo di una sola categoria vale solo per i suoi prodotti: l'importazione lo controlla dopo averlo letto.
      if(f.category&&f.category!==p.category)return '';
      if(v===undefined||v===null)return '';
      if(f.type==='boolean')return siNo(v);
      if(f.type==='number')return numeroCsv(v);
      return typeof v==='string'?v:'';
    }
    default:return typeof p[c.chiave]==='string'?p[c.chiave]:'';
  }
}

/** Righe e colonne del catalogo come tabella di testi: la usano il CSV e l'XLSX. */
export function tabellaCatalogo({righe=[],fields=[],margini=false},l=lingua()){
  l=SI_NO[l]?l:'it';
  const {colonne,esclusi}=colonneCatalogo(fields,{margini,varianti:righe.some(r=>r.variante_di),l});
  const numeriche=colonne.flatMap((c,i)=>['price','cost','stock'].includes(c.chiave)||c.campo?.type==='number'?[i]:[]);
  return {intestazioni:colonne.map(c=>c.intestazione),righe:righe.map(p=>colonne.map(c=>valore(p,c,l))),numeriche,esclusi};
}

const cella=(s,sep)=>{s=conApice(s);return /["\n\r]/.test(s)||s.includes(sep)?`"${s.replace(/"/g,'""')}"`:s;};

/** CSV del catalogo: BOM per i fogli di calcolo, «;» in italiano e «,» in inglese, come il resoconto delle importazioni. */
export function catalogoCsv(dati,l=lingua()){
  const sep=l==='en'?',':';',{intestazioni,righe,esclusi}=tabellaCatalogo(dati,l);
  return {testo:'\uFEFF'+[intestazioni,...righe].map(r=>r.map(v=>cella(v,sep)).join(sep)).join('\r\n')+'\r\n',esclusi,righe:righe.length};
}

/** Nome del file con la data dell'esportazione (giorno di Roma). */
export const nomeFileCatalogo=(quando,estensione='csv')=>`${t('catalogo')}-ishtar-lab-${new Date(quando).toLocaleDateString('sv-SE',{timeZone:fusoAttivo()})}.${estensione}`;
