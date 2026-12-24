// Profili dei fornitori per l'importazione CSV (piani, ticket 05: IMP-03), senza DOM né rete: dall'associazione delle
// colonne al profilo da salvare, dal profilo all'associazione di un file nuovo. Le colonne che il profilo non conosce
// restano «da assegnare» e fermano l'importazione finché non si sceglie dove vanno. Verificato in verifiche/catalogo-profili.test.mjs.
import {normalizza} from './importa.mjs';

/** Valore dell'associazione per una colonna nuova rispetto al profilo: non si importa né diventa un campo da sola. */
export const DA_ASSEGNARE='assegnare';
const chiave=s=>normalizza(s).replace(/[^a-z0-9]+/g,' ').trim();

/** Ultima versione di ogni fornitore, per nome. */
export function ultimeVersioni(profili=[]){
  const ultimi=new Map();
  for(const p of profili)if(!ultimi.has(p.chiave)||ultimi.get(p.chiave).versione<p.versione)ultimi.set(p.chiave,p);
  return [...ultimi.values()].sort((a,b)=>a.fornitore.localeCompare(b.fornitore));
}

/** Colonne del profilo dall'associazione in uso: destinazione, campo personalizzato e convenzione dei numeri. */
export function colonneProfilo({intestazioni,destinazioni,campi={},convenzioni={}}){
  if(destinazioni.includes(DA_ASSEGNARE))throw Error('da assegnare');
  return intestazioni.map((s,j)=>({intestazione:s,destinazione:destinazioni[j],campo:destinazioni[j]==='custom'?campi[j]??null:null,
    convenzione:['price','cost','stock','custom'].includes(destinazioni[j])?convenzioni[j]??null:null}));
}

/** Associazione di un file con un profilo: le intestazioni si confrontano senza maiuscole, accenti e segni. */
export function applicaProfilo(profilo,intestazioni){
  const per=new Map((profilo?.colonne||[]).map(c=>[chiave(c.intestazione),c]));
  const destinazioni=[],campi={},convenzioni={},nuove=[];
  intestazioni.forEach((s,j)=>{
    const c=per.get(chiave(s));
    if(!c){destinazioni[j]=DA_ASSEGNARE;nuove.push(j);return;}
    destinazioni[j]=c.destinazione;
    if(c.campo)campi[j]=c.campo;
    if(c.convenzione)convenzioni[j]=c.convenzione;
  });
  return {destinazioni,campi,convenzioni,nuove};
}

/**
 * Profilo da proporre per un file (letto con il separatore del profilo, se ne impone uno): l'ultima versione di un
 * fornitore le cui colonne ci sono tutte e coprono almeno metà delle intestazioni del file. Le altre colonne del file
 * restano da assegnare. Fra più candidati vince quello che ne conosce di più; a pari merito, o senza candidati, nessuna
 * proposta: sceglie chi importa.
 */
export function profiloPerFile(ultimi,intestazioniPer){
  const adatti=ultimi.flatMap(p=>{
    const intestazioni=intestazioniPer(p.separatore);if(!intestazioni?.length||!p.colonne?.length)return [];
    const nelFile=new Set(intestazioni.map(chiave));
    if(!p.colonne.every(c=>nelFile.has(chiave(c.intestazione)))||p.colonne.length*2<intestazioni.length)return [];
    return [{p,note:p.colonne.length}];
  }).sort((a,b)=>b.note-a.note);
  return adatti.length&&adatti[0].note!==adatti[1]?.note?adatti[0].p:null;
}
