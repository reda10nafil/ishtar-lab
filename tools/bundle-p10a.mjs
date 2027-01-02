// Modifiche ai bundle per il ticket 10a dei piani (voce CRM-02, consensi alle email, 31/12/2026): coppie [testo da trovare, testo
// nuovo], applicate per ultime da tools/modifica-bundle.mjs, dopo S02.
// - Scheda del cliente (customers): la riga «Newsletter» dice da quando, da dove e che cosa riceve; l'interruttore passa dalle finestre di
//   moduli/consensi.js, che chiedono fonte e finalità (e la conferma dopo una revoca); «Dettagli» apre la storia. La frase di successo
//   resta quella di S01b.
// - «Nuovo cliente» (index): la tendina della newsletter chiede insieme dove il cliente ha detto sì; senza una fonte non si iscrive nessuno.
const NOME = '${t.name.split(` `)[0]}';
const ESITI = 'import*as IlEs from"../moduli/esiti.mjs";';

export const MODIFICHE_P10A = {
  'customers-CqnBilLb.js': [
    [ESITI, `${ESITI}import*as IlCons from"../moduli/consensi.js";`],
    [`children:t.consent?\`Subscribed — gets campaigns and launches\`:\`Not subscribed\`})]}),(0,R.jsx)(l,{label:\`Newsletter\`,checked:t.consent,onChange:e=>{S(()=>{t.consent=e}),IlEs.poi(\`customers\`,n,e?\`${NOME} subscribed\`:\`${NOME} unsubscribed\`)}})`,
      `children:IlCons.riga(t)})]}),(t.consent||t.consentOff)&&(0,R.jsx)(\`button\`,{type:\`button\`,className:\`btn btn--sm\`,"aria-label":IlCons.parole.dettagliDi,onClick:()=>IlCons.dettagli(e),children:IlCons.parole.dettagli}),(0,R.jsx)(l,{label:\`Newsletter\`,checked:!!t.consent,onChange:r=>IlCons.scegli(e,r,()=>IlEs.poi(\`customers\`,n,r?\`${NOME} subscribed\`:\`${NOME} unsubscribed\`))})`],
  ],
  'index-Bjs79DLG.js': [
    [ESITI, `${ESITI}import{scelteNuovo as IlScelte,nuovoCliente as IlNuovo}from"../moduli/consensi.mjs";`],
    ['[a,o]=(0,k.useState)(``),[c,l]=(0,k.useState)(!1),[u,f]=(0,k.useState)(!1),[p,m]=(0,k.useState)(null),h=/^[^@\\s]+@', '[a,o]=(0,k.useState)(``),[c,l]=(0,k.useState)(`n`),[u,f]=(0,k.useState)(!1),[p,m]=(0,k.useState)(null),h=/^[^@\\s]+@'],
    ['priorSpent:0,consent:c,tags:[`New`]', 'priorSpent:0,...IlNuovo(c,ge()),tags:[`New`]'],
    ['value:c?`y`:`n`,onChange:e=>l(e.target.value===`y`),children:[(0,A.jsx)(`option`,{value:`y`,children:`Subscribed`}),(0,A.jsx)(`option`,{value:`n`,children:`Not subscribed`})]',
      'value:c,onChange:e=>l(e.target.value),children:IlScelte().map(([e,t])=>(0,A.jsx)(`option`,{value:e,children:t},e))'],
  ],
};
