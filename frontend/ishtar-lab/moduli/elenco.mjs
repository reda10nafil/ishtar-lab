// Adattatori dei moduli collegati al database. L'ordine conta solo per la lettura iniziale.
// I gruppi passano insieme ai dati reali (motore.mjs, chiaviPronte): «commercio» lega clienti, ordini, bozze, resi e
// carte regalo, che rimandano gli uni agli altri; «ingrosso» lega rivenditori e trattative.
// Le collezioni (sistema.mjs, `collezioni`) usano le rotte /admin/catalogo/collezioni (dicembre 2026).
// Le recensioni (recensioni.mjs) hanno un gruppo proprio: si moderano e si risponde, non si creano dal pannello.
// Le spese (spese.mjs) hanno un gruppo proprio: il registro della pagina Finances › Expenses.
// Le fatture ai rivenditori (fatture.mjs) hanno un gruppo proprio: la pagina Invoices.
// Gli ordini annullati con denaro mosso (ordini.mjs, `annullati`) si leggono soltanto, per il conto economico (T12, D14).
import clienti from './clienti.mjs';
import { ordini, bozze, resi, annullati } from './ordini.mjs';
import { sconti, carteRegalo } from './sconti.mjs';
import { rivenditori, trattative } from './ingrosso.mjs';
import { campagne, automazioni } from './marketing.mjs';
import { pagine } from './negozio.mjs';
import { impostazioni, team, avvisi, registro, assistenza, app, collezioni } from './sistema.mjs';
import { recensioni } from './recensioni.mjs';
import { spese } from './spese.mjs';
import { fatture } from './fatture.mjs';

// I clienti prima degli ordini: un cliente creato nel pannello ha già l'id del database quando parte l'ordine.
export default [clienti, ordini, bozze, resi, carteRegalo, sconti, rivenditori, trattative, campagne, automazioni, pagine,
  impostazioni, team, avvisi, registro, assistenza, app, collezioni, recensioni, spese, fatture, annullati];
