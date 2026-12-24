// Foto dei prodotti dal computer (piani, ticket 05: IMP-05), senza DOM né rete: per ogni file i prodotti candidati per
// SKU nel nome, per nome del prodotto e per impronta (foto già caricata). Si spunta da solo solo l'abbinamento esatto a
// un solo SKU; gli altri li sceglie chi importa. Verificato in verifiche/catalogo-foto.test.mjs.
import {normalizza,segnaposto} from './importa.mjs';

const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const parole=s=>normalizza(s).replace(/[^a-z0-9]+/g,' ').trim();
/** Nome del file senza cartelle né estensione. */
export const baseNome=nome=>String(nome??'').split(/[\\/]/).pop().replace(/\.[A-Za-z0-9]{2,5}$/,'');

/** Lo SKU compare nel nome del file come parola intera: AB-1 sta in «AB-1_retro.jpg», non in «AB-10.jpg». */
export function contieneSku(nome,sku){
  if(!sku||sku.length<2)return false;
  return new RegExp(`(^|[^A-Za-z0-9])${escape(sku)}($|[^A-Za-z0-9])`,'i').test(baseNome(nome));
}

/** Il nome del prodotto (almeno 5 lettere) compare intero fra le parole del file: «borsa-tote-nera-2.jpg» → «Borsa tote nera». */
export function contieneNome(nome,prodotto){
  const p=parole(prodotto);if(p.replace(/ /g,'').length<5)return false;
  return ` ${parole(baseNome(nome))} `.includes(` ${p} `);
}

/** L'archivio chiama le foto «foto-<prime 16 cifre dell'impronta>-…»: una foto già in una scheda si riconosce dal suo indirizzo. */
export const giaInScheda=(impronta,prodotti)=>!!impronta&&prodotti.some(p=>(p.photos||[]).some(u=>String(u).includes(`foto-${impronta.slice(0,16)}`)));

/**
 * Esito per un file: «presente» (già in una scheda), «esatto» (un solo SKU: spuntato), «ambiguo» (più SKU), «nome»
 * (solo il nome del prodotto), «nessuno». `prodotti`: gli id candidati, prima quelli per SKU.
 */
export function abbina(file,prodotti){
  if(giaInScheda(file.impronta,prodotti))return {stato:'presente',prodotti:[],scelto:null,spuntato:false};
  const perSku=prodotti.filter(p=>contieneSku(file.nome,p.sku)).map(p=>p.id);
  const perNome=prodotti.filter(p=>!perSku.includes(p.id)&&contieneNome(file.nome,p.name)).map(p=>p.id);
  if(perSku.length===1)return {stato:'esatto',prodotti:[...perSku,...perNome],scelto:perSku[0],spuntato:true};
  if(perSku.length>1)return {stato:'ambiguo',prodotti:[...perSku,...perNome],scelto:null,spuntato:false};
  if(perNome.length)return {stato:'nome',prodotti:perNome,scelto:perNome.length===1?perNome[0]:null,spuntato:false};
  return {stato:'nessuno',prodotti:[],scelto:null,spuntato:false};
}

/**
 * Modifica della scheda che aggiunge le foto dopo quelle vere, partendo dalle foto viste (412 se nel frattempo sono
 * cambiate). Una scheda con il solo segnaposto lo perde, come nell'importazione CSV.
 */
export function aggiungiFoto(p,urls){
  const viste=p.photos||[],vere=viste.filter(u=>!segnaposto(u)),nuove=urls.filter(u=>!viste.includes(u));
  return {id:p.id,sku:p.sku,campi:{photos:{prima:[viste],dopo:[...vere,...nuove]}},movimenti:[]};
}
