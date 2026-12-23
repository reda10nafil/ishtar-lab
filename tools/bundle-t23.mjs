// Modifiche ai bundle per il ticket 23 (resi: rimetti in vendita o scarta, resi al banco, 23/12/2026): coppie [testo da
// trovare, testo nuovo], applicate per ultime da tools/modifica-bundle.mjs sul file già passato dalle fasi e dai ticket
// 11, 08, 05, 13, 16, 17, 18, 19 e 21. Regole in moduli/azioni-ordine.mjs e moduli/resi-elenco.mjs, finestra della scelta in
// moduli/azioni-ordine.js (window.IshtarReso.ricevi).
export const MODIFICHE_T23 = {
  'index-Bjs79DLG.js': [
    // Passo successivo di un reso (elenco, scheda e board passano di qui). All'arrivo chiede dove va il pezzo e lo tiene in
    // `dest`; senza il modulo resta la regola originale. Il reso si rilegge dopo la finestra: intanto può essere cambiato.
    // Il rimborso di una vendita della cassa lo dà chi è al banco. Nessuna etichetta parte per email: non lo si dice più.
    ["async function dt(e){let n=O.returns.find(t=>t.id===e);!n||n.step>=3||n.step===2&&!await t({title:`Refund ${S(n.refund)}?`,body:`The money goes back to the card used on #${O.orders.find(e=>e.id===n.order)?.n||n.order}. This can’t be undone.`,ok:`Refund ${S(n.refund)}`})||(_e(e=>{n.step++;let t=e.orders.find(e=>e.id===n.order);if(n.step===2){let t=e.products.find(e=>e.id===n.pid);t&&n.reason!==`Glass jar cracked in transit`&&(t.stock+=n.qty)}n.step===3&&t&&(t.pay=`refunded`,t.events.push({t:ge(),what:`Refunded ${S(n.refund)} for ${n.id}`})),me(`moved return ${n.id} to ${[`Requested`,`Approved`,`Received`,`Refunded`][n.step]}`,`receipt`,`orders/returns`)}),s(n.step===3?`${S(n.refund)} refunded`:`${n.id} ${[``,`approved — label emailed`,`received back in the workshop`][n.step]}`))}",
      "async function dt(e){let n=O.returns.find(t=>t.id===e);if(!n||n.step>=3)return;let IlO=O.orders.find(e=>e.id===n.order),IlN=IlO?.n||n.order,IlS=n.step,IlD=`rimetti`;if(IlS===1){if(IlD=globalThis.IshtarReso?await globalThis.IshtarReso.ricevi(n):n.reason===`Glass jar cracked in transit`?`scarta`:`rimetti`,!IlD)return}else if(IlS===2&&!await t({title:`Refund ${S(n.refund)}?`,body:IlO?.channel!==`shop`?`The money goes back to the payment used on #${IlN}. This can’t be undone.`:/cash/i.test(IlO.method)?`Hand the cash back from the till for sale #${IlN}. This can’t be undone.`:/card/i.test(IlO.method)?`Refund the card on the till card reader for sale #${IlN}, then confirm here. This can’t be undone.`:`Give the money back from the till for sale #${IlN}, the way the customer paid. This can’t be undone.`,ok:`Refund ${S(n.refund)}`}))return;n=O.returns.find(t=>t.id===e),!n||n.step!==IlS||(_e(e=>{n.step++;let t=e.orders.find(e=>e.id===n.order);if(n.step===2){n.dest=IlD;let t=e.products.find(e=>e.id===n.pid);t&&IlD!==`scarta`&&(t.stock+=n.qty)}n.step===3&&t&&(t.pay=`refunded`,t.events.push({t:ge(),what:`Refunded ${S(n.refund)} for ${n.id}`})),me(`moved return ${n.id} to ${[`Requested`,`Approved`,`Received`,`Refunded`][n.step]}`,`receipt`,`orders/returns`)}),s(n.step===3?`${S(n.refund)} refunded`:`${n.id} ${[``,`approved — waiting for the parcel`,IlD===`scarta`?`received — discarded`:`received — back on sale`][n.step]}`))}"],
  ],
  'orders-CDgLPKRx.js': [
    // Scheda del reso: una vendita della cassa non viaggia (solo Ricevuto e Rimborsato), dove torna il denaro, dove è andata la merce.
    ["(0,Y.jsx)(U,{steps:N,at:IlD.step})]}),",
      "(0,Y.jsx)(U,IlD.cassa&&IlD.step>=2?{steps:N.slice(2),at:IlD.step-2}:{steps:N,at:IlD.step})]}),"],
    ["children:IlResiT.dove}),",
      "children:IlD.dove}),"],
    ["(0,Y.jsx)(`b`,{children:IlResi.dataPiena(IlD.quando)}),IlD.rimborsatoIl&&",
      "(0,Y.jsx)(`b`,{children:IlResi.dataPiena(IlD.quando)}),IlD.merce&&(0,Y.jsxs)(Y.Fragment,{children:[(0,Y.jsx)(`span`,{children:IlResiT.merce}),(0,Y.jsx)(`b`,{children:IlD.merce})]}),IlD.rimborsatoIl&&"],
  ],
};
