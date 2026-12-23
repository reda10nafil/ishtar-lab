// Il messaggio di un errore del server nella lingua del pannello (ticket 24). Si usa solo dove nasce l'errore: moduli.js,
// catalogo.js e chat/api.mjs (le App hanno le loro frasi in connettori.js). Un messaggio sconosciuto resta com'è: meglio
// il testo del server che un errore generico.
import { lingua, dizionari } from './lingua.mjs';
import { IT, REGOLE, EN, REGOLE_EN } from './testi/server.mjs';

export function dalServer(messaggio) {
  const s = typeof messaggio === 'string' ? messaggio.trim() : '';
  if (!s) return messaggio;
  const inglese = lingua() === 'en', esatto = inglese ? EN[s] ?? dizionari.EN.get(s) : IT[s];
  if (esatto !== undefined) return esatto;
  for (const [re, sost] of inglese ? REGOLE_EN : REGOLE) {
    const m = re.exec(s);
    if (m) return typeof sost === 'function' ? sost(m) : sost.replace(/\$(\d)/g, (_, i) => m[i] ?? '');
  }
  return messaggio;
}
