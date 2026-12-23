// Modifiche ai bundle per i piani, ticket 02 «prove a schermo» (23/12/2026): coppie [testo da trovare, testo nuovo], applicate
// per ultime da tools/modifica-bundle.mjs, dopo il ticket 01.
// - Board dell'ingrosso, col dito: strisciando di lato su una scheda la board scorre (moduli/scorri-board.mjs). Prima non
//   succedeva niente e sul telefono si restava sulla prima colonna. Mouse, pressione lunga e tastiera restano com'erano.
export const MODIFICHE_P02 = {
  'channels-DYxXzfFW.js': [
    ['function te(){let e=(0,K.useRef)(null),t=(0,K.useRef)(null),[n,o]=(0,K.useState)(null),', 'import{scorriBoard as IlScorri}from"../moduli/scorri-board.mjs";function te(){let e=(0,K.useRef)(null),t=(0,K.useRef)(null),[n,o]=(0,K.useState)(null),'],
    ['c=e.pointerType!==`mouse`,u=null,d=()=>{a=!0,l.current=!0,', 'c=e.pointerType!==`mouse`,u=null,IlS=IlScorri(n),d=()=>{a=!0,l.current=!0,'],
    ['if(!a){if(c){Math.hypot(l,f)>8&&u&&(', 'if(!a){if(c){if(IlS.muovi(l,f)){u&&(clearTimeout(u),u=null);return}Math.hypot(l,f)>8&&u&&('],
    ['m=()=>{u&&clearTimeout(u),h(),a&&(n.classList.remove(`is-drag`)', 'm=()=>{u&&clearTimeout(u),h(),IlS.fine()&&(l.current=!0,setTimeout(()=>{l.current=!1},350)),a&&(n.classList.remove(`is-drag`)'],
  ],
};
