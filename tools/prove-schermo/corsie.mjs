// Lancio a gruppi delle prove a schermo (piani, ticket 02, 23/12/2026). Regole pure, provate in verifiche/prove-schermo.test.mjs.
/** Esegue `fai` su ogni elemento, al massimo `n` insieme. Gli esiti tornano nell'ordine di `lista`, non in quello di arrivo. */
export async function corsie(lista, n, fai) {
  const esiti = new Array(lista.length); let prossimo = 0;
  const corsia = async () => { while (prossimo < lista.length) { const i = prossimo++; esiti[i] = await fai(lista[i], i); } };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(n, lista.length)) }, corsia));
  return esiti;
}
/**
 * Il server del pannello apre una connessione per ogni file: una ricarica ne costa 134, e Windows le tiene occupate per circa due
 * minuti su un totale di 16.384. Tre prove che ricaricano molto, insieme, le finiscono e le pagine non si aprono più (visto il
 * 23/12/2026). Quindi le `pesante` vanno sempre una alla volta, e le altre nelle corsie che restano.
 */
export async function aGruppi(prove, n, fai) {
  if (n < 2) return corsie(prove, 1, fai);
  const [pesanti, leggere] = [true, false].map(x => lunghePrima(prove.filter(p => !!p.pesante === x)));
  return (await Promise.all([corsie(pesanti, 1, fai), corsie(leggere, n - 1, fai)])).flat();
}
/** Aspetta che le connessioni in chiusura scendano sotto `limite`. `conta` che non sa rispondere (null) non ferma niente. */
export async function respira(limite, conta, { attesa = 5000, giri = 60 } = {}) {
  for (let i = 0; i < giri; i++) { const n = await conta(); if (n === null || n < limite) return i; await new Promise(r => setTimeout(r, attesa)); }
  return giri;
}
/** Le più lunghe per prime, così l'ultima corsia non resta sola con una prova da minuti. */
export const lunghePrima = prove => [...prove].sort((a, b) => (b.minuti ?? 4) - (a.minuti ?? 4));
