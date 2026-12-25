// Lotti CSV del pannello senza DOM né rete (piani, ticket 05: IMP-02, IMP-04, IMP-10): impronta del file, resoconto riga
// per riga da scaricare, testi degli esiti e dell'annullamento. Verificato in verifiche/catalogo-lotti.test.mjs.
import {t,lingua} from '../lingua/lingua.mjs';
import {dalServer} from '../lingua/server.mjs';

/** SHA-256 del file com'è sul disco, in esadecimale: lo stesso file interrotto a metà riprende il suo lotto. */
export async function improntaFile(byte){
  const h=await globalThis.crypto.subtle.digest('SHA-256',byte);
  return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('');
}

export const nomeEsito=k=>({creato:t('creato'),aggiornato:t('aggiornato'),invariato:t('invariato'),saltato:t('saltato'),errore:t('errore'),conflitto:t('conflitto')}[k]??k);
const motivoAnnullamento=k=>({cambiato:t('cambiato dopo l’importazione'),'senza-prima':t('nessun valore di prima'),scorte:t('scorte da cambiare dal Magazzino'),
  assente:t('prodotto non più presente'),modificato:t('modificato dopo l’importazione'),venduto:t('venduto o riservato'),errore:t('errore'),
  // Modifiche in blocco (ticket 06): conferma ritirata solo se è ancora quella del lotto; stato che riporterebbe in vendita un dimostrativo.
  pubblicato:t('pubblicato dopo la conferma'),confermato:t('confermato di nuovo dopo'),'da-verificare':t('prezzo dimostrativo da confermare')}[k]??k);

const valore=v=>v===null||v===undefined||v===''?t('vuoto'):Array.isArray(v)?v.join(' '):typeof v==='object'?JSON.stringify(v):String(v);

/** Valori scritti da una riga aggiornata: «prezzo: 100 → 120; scorte: 5 → 8». */
export function valoriRiga(r,etichetta=k=>k){
  if(r.esito!=='aggiornato'||!r.valori)return '';
  // Conferma in blocco (ticket 06): gli importi confermati; il costo c'è solo per chi vede i margini (lo toglie il server).
  if(r.valori.conferma){const d=r.valori.conferma.dopo||{},parti=[];
    if(d.prezzo)parti.push(t('prezzo confermato: {valore}',{valore:d.prezzo.valore}));if(d.costo)parti.push(t('costo confermato: {valore}',{valore:d.costo.valore}));return parti.join('; ');}
  const parti=Object.entries(r.valori.campi||{}).map(([k,c])=>`${etichetta(k)}: ${valore(c.prima)} → ${valore(c.dopo)}`);
  if(r.valori.scorte)parti.push(`${etichetta('stock')}: ${r.valori.scorte.prima} → ${r.valori.scorte.dopo}`);
  return parti.join('; ');
}

/** Esito dell'annullamento di una riga, in una frase. */
export function testoAnnullamento(a,etichetta=k=>k){
  if(!a)return '';
  if(a.esito==='rimosso')return t('prodotto tolto');
  if(a.esito==='lasciata'&&a.motivo)return t('lasciato: {motivo}',{motivo:motivoAnnullamento(a.motivo)});
  const parti=[];
  if(a.ripristinati?.length)parti.push(t('ripristinati: {campi}',{campi:a.ripristinati.map(etichetta).join(', ')}));
  if(a.lasciati?.length)parti.push(t('lasciati: {campi}',{campi:a.lasciati.map(l=>`${etichetta(l.campo)} (${motivoAnnullamento(l.motivo)})`).join(', ')}));
  return parti.join('; ');
}

// Un testo che comincia come una formula, in un foglio di calcolo verrebbe eseguito: SKU e motivi arrivano da un file.
const cella=(v,sep)=>{
  let s=String(v??'');
  if(typeof v==='string'&&/^[=+\-@\t\r]/.test(s))s=`'${s}`;
  return /["\n\r]/.test(s)||s.includes(sep)?`"${s.replace(/"/g,'""')}"`:s;
};

/**
 * Resoconto di un lotto in CSV (IMP-04): una riga per riga del file con esito, motivo, prodotto, valori prima → dopo ed
 * eventuale annullamento. Senza email né percorsi; i costi arrivano solo a chi vede i margini (li toglie il server).
 */
export function esitoCsv(dettaglio,etichetta=k=>k){
  const sep=lingua()==='it'?';':',';
  const testa=[t('Riga'),'SKU',t('Esito'),t('Motivo'),t('Prodotto'),t('Valori (prima → dopo)'),t('Annullamento')];
  const righe=(dettaglio.righe||[]).map(r=>[r.riga,r.sku,nomeEsito(r.esito),r.motivo?dalServer(r.motivo):'',r.prodotto_id??'',valoriRiga(r,etichetta),testoAnnullamento(r.annullamento,etichetta)]);
  return `\uFEFF${[testa,...righe].map(l=>l.map(x=>cella(x,sep)).join(sep)).join('\r\n')}\r\n`;
}

/** Nome del file del resoconto: dal nome del CSV, senza estensione né caratteri strani. */
export function nomeFileEsito(lotto){
  const base=String(lotto?.nome_file??'importazione').replace(/\.csv$/i,'').replace(/[^\p{L}\p{N}._-]+/gu,'-').replace(/^[.-]+/,'').slice(0,60)||'importazione';
  return `${t('esito')}-${base}-${String(lotto?.id??'').slice(-6).toLowerCase()}.csv`;
}

/** «3 creati, 1 aggiornati…» dai conteggi del server. */
export function riepilogoLotto(c={}){
  return t('{creati} creati, {aggiornati} aggiornati, {invariati} invariati, {ignorati} ignorati, {errori} errori',
    {creati:c.creato??0,aggiornati:c.aggiornato??0,invariati:c.invariato??0,ignorati:c.saltato??0,errori:(c.errore??0)+(c.conflitto??0)});
}

/** Si può ancora annullare: non annullato, oppure annullamento a metà con righe scritte senza esito di annullamento. */
export const annullabile=l=>{
  const c=l?.conteggi||{},scritte=(c.creato??0)+(c.aggiornato??0);
  return scritte>0&&(l.stato!=='annullato'||(c.annullate??0)<scritte);
};

/** Peso del file leggibile: 1,2 MB, 340 KB. */
export const pesoLeggibile=n=>n>=1024*1024?`${(n/1024/1024).toFixed(1).replace('.',lingua()==='it'?',':'.')} MB`:`${Math.max(1,Math.round(n/1024))} KB`;
