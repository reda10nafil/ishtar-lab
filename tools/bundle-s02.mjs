// Modifiche ai bundle per S02 dei salvataggi (voce UX-10, 30/12/2026): coppie [testo da trovare, testo nuovo], applicate per
// ultime da tools/modifica-bundle.mjs, dopo S01b.
// Id provvisorio di una vendita nuova (cassa, channels) e di un ordine nuovo (finestra «New order», index). La pagina usava lo stesso
// numero, il più alto fra gli ordini più uno, come id e come numero da leggere. Una vendita battuta mentre la precedente non riusciva
// restava con l'id «43» e il numero vero 42: da lì ogni vendita seguente prendeva di nuovo «43», il motore la scambiava per una
// modifica di quella già salvata e non arrivava mai al database (riverifica indipendente, 30/12/2026). Ora l'id guarda anche gli altri
// id e non è mai quello di una riga della pagina; il numero da leggere si calcola come prima, così segue quelli del database. Lo
// scontrino stampa il numero, non l'id: con l'id avanti di uno mostrava quello della vendita dopo.
const idLibero = stato => `\`\${Math.max(0,...${stato}.orders.map(e=>Math.max(Number(e.n)||0,Number(e.id)||0)))+1}\``;

export const MODIFICHE_S02 = {
  'channels-DYxXzfFW.js': [
    ['r={id:`${n}`,n,t:O(),channel:`shop`', `r={id:${idLibero('H')},n,t:O(),channel:\`shop\``],
    ['[`Sale #`,g.id,` · thank you', '[`Sale #`,g.n||g.id,` · thank you'],
  ],
  'index-Bjs79DLG.js': [
    ['c={id:`${i}`,n:i,t:ge(),customer:n,channel:`online`', `c={id:${idLibero('O')},n:i,t:ge(),customer:n,channel:\`online\``],
  ],
};
