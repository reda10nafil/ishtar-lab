// Chat finte per le prove a schermo (ticket 18 e 20, 23/12/2026): nel database e nella demo non c'è nessuna chat. Risponde
// al posto del server, solo in questo browser, alle rotte della casella (elenco, conversazione, letta, risposta, stato,
// cliente, risposte rapide) con la stessa forma di admin/conversazioni; ferma ogni altra scrittura su /api. Resta attivo per
// le chiamate dopo, finché non si rilancia: la seconda volta lo toglie. Stato in page.context().__chat (righe, messaggi,
// scritture, invii), così un'altra prova può far arrivare un messaggio con __chat.arriva(id, testo) o spegnere il server
// per la prossima risposta con __chat.guasti = 1.
// Dal ticket 24 in «Dati demo» la Chat è vuota: si usa in «Dati reali». Con usaCliente(dati, ordini) la cliente e i suoi
// ordini compaiono anche nel pannello (/api/m/clienti e /api/m/ordini finti), dove il database vero non ne ha.
// Uso: browser_run_code_unsafe con filename, o esegui.mjs reale chat-finte.js <prova>. Nomi e testi inventati.
async (page) => {
  const c = page.context();
  if (c.__chat) { await c.unroute('**/api/**', c.__chat.rotta); delete c.__chat; return 'chat finte tolte'; }
  const fa = minuti => new Date(Date.now() - minuti * 60000).toISOString();
  const riga = (id, canale, nome, recapito, stato, non_letti, minuti, estratto, piu = {}) => ({ id, canale, stato, nome, recapito, estratto, oggetto: null, non_letti, ultimo_messaggio_il: fa(minuti), cliente_id: null, identita_id: `ide_${id}`, ultima_direzione: stato === 'in_attesa' ? 'uscita' : 'entrata', ...piu });
  const righe = [
    riga('cv_1', 'telegram', 'Giulia Prova', '@giulia_prova', 'aperta', 2, 4, 'La taglia M è ancora disponibile?'),
    riga('cv_2', 'sito', null, null, 'aperta', 1, 38, 'Buongiorno, spedite anche in Svizzera?'),
    riga('cv_3', 'email', 'Marco Esempio', 'marco@esempio.test', 'in_attesa', 0, 60 * 26, 'Certo, ti prepariamo il cambio.', { oggetto: 'Cambio taglia ordine 1042' }),
    riga('cv_4', 'telegram', 'Sara Finta', '@sara_finta', 'chiusa', 0, 60 * 24 * 6, 'Perfetto, grazie mille!'),
  ];
  const battuta = (id, direzione, testo, minuti, piu = {}) => ({ id, direzione, testo, quando: fa(minuti), stato_consegna: direzione === 'uscita' ? 'inviato' : 'ricevuto', errore: null, autore_nome: direzione === 'uscita' ? 'Team' : null, id_client: null, ...piu });
  const messaggi = {
    cv_1: [battuta('m1', 'entrata', 'Ciao! Ho visto la pelliccia corta sul sito.', 12), battuta('m2', 'uscita', 'Ciao Giulia, dicci pure.', 9), battuta('m3', 'entrata', 'La cerco in nero.', 5), battuta('m4', 'entrata', 'La taglia M è ancora disponibile?', 4)],
    cv_2: [battuta('m5', 'entrata', 'Buongiorno, spedite anche in Svizzera?', 38, { sito: { pagina: 'https://negozio.example/spedizioni' } })],
    cv_3: [battuta('m6', 'entrata', 'Vorrei cambiare la taglia del mio ordine.', 60 * 30, { email: { oggetto: 'Cambio taglia ordine 1042', reply_to: null, verifica: 'verificato', allegati: [], testo_completo: null } }), battuta('m8', 'entrata', 'Mi serve la S al posto della M.', 60 * 28, { email: { oggetto: 'Re: Cambio taglia ordine 1042', reply_to: null, verifica: 'verificato', allegati: [], testo_completo: null } }), battuta('m7', 'uscita', 'Certo, ti prepariamo il cambio.', 60 * 26)],
    cv_4: [battuta('m9', 'entrata', 'Perfetto, grazie mille!', 60 * 24 * 6)],
  };
  const risposte = [{ id: 'rr_1', titolo: 'Spedizioni', testo: 'Spediamo in 24-48 ore in tutta Italia.' }, { id: 'rr_2', titolo: 'Resi', testo: 'Il reso è gratuito entro 14 giorni.' }];
  // Una cliente inventata con quattro ordini, collegata alla prima chat; la ricerca «Collega» la trova per nome o email.
  const cliente = { id: 'cus_prova', nome: 'Giulia', cognome: 'Prova', email: 'giulia@prova.test', telefono: '+39 000 000 0000', citta: 'Torino', note: 'Preferisce essere scritta la sera.', creato_il: fa(60 * 24 * 200), abituale: true, nuovo: false, rivenditore: false, newsletter: true, ordini: 3, speso: 653.5, ultimo_ordine: fa(60 * 24 * 2) };
  const ordiniCliente = [['order_p4', 1052, 'pending', 189, 2], ['order_p3', 1031, 'completed', 249, 20], ['order_p2', 1012, 'completed', 215.5, 48], ['order_p1', 1003, 'canceled', 89, 80]].map(([id, numero, stato, totale, giorni]) => ({ id, numero, stato, totale, valuta: 'eur', bozza: false, creato_il: fa(60 * 24 * giorni) }));
  righe[0].cliente_id = cliente.id;
  const scritture = [], invii = [];
  const identita = r => ({ id: r.identita_id, canale: r.canale, nome: r.nome, recapito: r.recapito, cliente_id: r.cliente_id });
  const aperte = () => righe.filter(r => r.stato !== 'chiusa');
  const rotta = async route => {
    const q = route.request(), u = new URL(q.url()), metodo = q.method(), pezzi = u.pathname.replace(/^\/api\//, '').split('/').map(decodeURIComponent);
    const dai = (corpo, stato = 200) => route.fulfill({ status: stato, contentType: 'application/json', body: JSON.stringify(corpo) });
    const corpo = () => { try { return q.postDataJSON() ?? {}; } catch { return {}; } };
    if (metodo !== 'GET') scritture.push(`${metodo} ${u.pathname}`);
    if (pezzi[0] === 'conversazioni') {
      if (!pezzi[1]) {
        const cerca = (u.searchParams.get('q') || '').toLowerCase(), canale = u.searchParams.get('canale');
        const tutte = righe.filter(r => (u.searchParams.get('stato') === 'chiuse') === (r.stato === 'chiusa') && (!canale || r.canale === canale) && (!cerca || [r.nome, r.recapito, r.estratto, r.oggetto].some(x => x?.toLowerCase().includes(cerca)))).sort((a, b) => b.ultimo_messaggio_il.localeCompare(a.ultimo_messaggio_il));
        return dai({ conversazioni: tutte.slice(0, Number(u.searchParams.get('limit')) || 50), conteggi: { aperte: aperte().length, chiuse: righe.length - aperte().length, non_lette: aperte().filter(r => r.non_letti > 0).length }, totale: tutte.length });
      }
      const r = righe.find(x => x.id === pezzi[1]);
      if (!r) return dai({ message: 'Conversation not found' }, 404);
      if (!pezzi[2] && metodo === 'GET') return dai({ conversazione: r, messaggi: messaggi[r.id], identita: identita(r) });
      if (pezzi[2] === 'letta') { r.non_letti = 0; return dai({ ok: true }); }
      if (pezzi[2] === 'stato') { r.stato = corpo().stato; return dai({ conversazione: r }); }
      if (pezzi[2] === 'cliente') { r.cliente_id = corpo().cliente_id ?? null; return dai({ identita: identita(r) }); }
      if (pezzi[2] === 'messaggi') {
        const { testo, id } = corpo();
        invii.push({ id, testo });
        if (c.__chat.guasti > 0) { c.__chat.guasti -= 1; return dai({ message: 'Service unavailable' }, 503); }
        const m = battuta(`m${Date.now()}`, 'uscita', testo, 0, { id_client: id });
        messaggi[r.id].push(m); Object.assign(r, { estratto: testo, ultimo_messaggio_il: m.quando, non_letti: 0, stato: 'in_attesa', ultima_direzione: 'uscita' });
        return dai({ messaggio: m });
      }
    }
    if (pezzi[0] === 'clienti' && metodo === 'GET') {
      if (pezzi[1] === cliente.id) return dai({ cliente, ordini: ordiniCliente });
      if (!pezzi[1] && u.searchParams.get('q')) { const q1 = u.searchParams.get('q').toLowerCase(), clienti = [cliente].filter(x => `${x.nome} ${x.cognome} ${x.email}`.toLowerCase().includes(q1)); return dai({ clienti, conteggio: clienti.length }); }
    }
    if (c.__chat.nelPannello && metodo === 'GET' && pezzi[0] === 'm' && pezzi.length <= 3) {
      const scheda = o => ({ canale: 'online', cliente: { id: cliente.id }, righe: [{ id: `r_${o.id}`, titolo: 'Capo di prova', sku: null, quantita: 1, prezzo: o.totale }], importi: { spedizione: 0, sconti: 0 }, pagamento: 'captured', cronologia: [], consegna: [], azioni: {}, ...o });
      if (pezzi[1] === 'clienti' && !pezzi[2]) return dai({ clienti: [cliente], conteggio: 1 });
      if (pezzi[1] === 'ordini' && !pezzi[2]) return dai({ ordini: ordiniCliente.map(scheda), conteggio: ordiniCliente.length });
      const o = pezzi[1] === 'ordini' && ordiniCliente.find(x => x.id === pezzi[2]);
      if (o) return dai({ ordine: scheda(o) });
    }
    if (pezzi[0] === 'risposte-rapide') {
      if (metodo === 'GET') return dai({ risposte });
      const i = risposte.findIndex(x => x.id === pezzi[1]);
      if (metodo === 'DELETE') { risposte.splice(i, 1); return dai({ id: pezzi[1], eliminata: true }); }
      const voce = { id: pezzi[1] ?? `rr_${Date.now()}`, ...corpo() };
      if (i >= 0) risposte[i] = voce; else risposte.push(voce);
      return dai({ risposta: voce });
    }
    return metodo === 'GET' ? route.fallback() : route.abort();
  };
  const arriva = (id, testo) => { const r = righe.find(x => x.id === id); messaggi[id].push(battuta(`m${Date.now()}`, 'entrata', testo, 0)); Object.assign(r, { estratto: testo, ultimo_messaggio_il: fa(0), non_letti: r.non_letti + 1, stato: 'aperta', ultima_direzione: 'entrata' }); };
  // Un'altra cliente al posto di quella inventata (per esempio una della demo, che il pannello ha davvero).
  const usaCliente = (dati, ordini) => { Object.assign(cliente, { note: null, telefono: null, citta: null }, dati); ordiniCliente.splice(0, 99, ...ordini); Object.assign(righe[0], { cliente_id: dati.id, nome: `${dati.nome} ${dati.cognome}` }); c.__chat.nelPannello = true; };
  // guasti: quante delle prossime risposte trovano il server spento (503); invii: id e testo di ogni tentativo.
  c.__chat = { rotta, righe, messaggi, risposte, scritture, invii, guasti: 0, arriva, usaCliente };
  await c.route('**/api/**', rotta);
  return `chat finte attive: ${aperte().length} aperte, ${aperte().filter(r => r.non_letti > 0).length} da leggere`;
}
