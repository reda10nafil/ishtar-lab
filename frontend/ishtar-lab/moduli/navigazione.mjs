// Regole pure della navigazione aggiunta (fase 1 del rifacimento, 21/12/2026); le usa navigazione.js, i test in
// verifiche/moduli-navigazione.test.mjs. Lo script del primo disegno in index.html ripete la prima regola, per non far
// lampeggiare Analytics › Sales quando si apre direttamente un vecchio indirizzo.

// Vecchi indirizzi delle schede ospite di Analytics → pagine vere del gruppo Money. null se l'indirizzo va bene.
// «#/apps» da solo apre Esplora: per il menu era «Installate», per la pagina «Esplora» (ticket 21).
export function indirizzoNuovo(hash) {
  if (/^#\/?apps\/?(?:\?|$)/.test(String(hash || ''))) return '#/apps/browse';
  const m = /^#\/?analytics\/(finance|invoices)(?:[/?]|$)/.exec(String(hash || ''));
  if (!m) return null;
  return m[1] === 'finance' ? '#/finances/overview' : '#/invoices';
}

// Di quanto far scorrere il menu perché la voce corrente (con le sue sottovoci) si veda tutta.
// alto/basso: bordi della voce rispetto al contenuto del menu; vista: [scrollTop, altezza visibile]; sfumatura: i pixel
// in fondo coperti dalla maschera. Restituisce il nuovo scrollTop, o null se non serve muoversi.
// minimo: dopo un cambio di misura (finestra, menu ridotto) il menu torna allo scorrimento più piccolo che mostra la
// voce, così in alto si vede quanto più menu possibile; senza, si scorre solo se la voce è fuori vista.
export function scorrimentoMenu({ alto, basso }, [inizio, altezza], { sfumatura = 22, margine = 8, minimo = false } = {}) {
  const necessario = Math.max(0, Math.min(basso + margine + sfumatura - altezza, alto - margine));
  if (minimo) return Math.abs(necessario - inizio) > 1 ? necessario : null;
  if (alto - margine < inizio) return Math.max(0, alto - margine);
  if (basso + margine > inizio + altezza - sfumatura) return necessario;
  return null;
}
