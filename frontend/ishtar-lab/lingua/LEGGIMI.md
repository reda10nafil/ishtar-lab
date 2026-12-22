# Lingue del pannello (italiano e inglese)

Fase 2 del rifacimento, 21/12/2026. Ogni schermata deve essere **tutta in una lingua**. I dati di clienti e prodotti
(nomi, città, etichette, codici, note, testi delle recensioni…) **non si traducono mai**.

## Come funziona

- `index.html`, script del primo disegno: legge `localStorage['ishtar:lingua']` (`it` | `en`), imposta `<html lang>`,
  `translate="no"`, `globalThis.__ilLingua` e `globalThis.__ilLocale` (`it-IT` | `en-GB`). Meta `notranslate` statico.
- `lingua/lingua.mjs`: nucleo, senza DOM (lo usano anche i test in Node, dove vale l'italiano).
  - `t('frase italiana {segnaposto}', { segnaposto })` → per i moduli scritti in italiano. In inglese usa le voci `EN`.
  - `tr('English text')` → per i testi nati in inglese. In italiano usa le voci `IT`, poi le `REGOLE`, poi traduce i
    pezzi separati da « · », « › », « — », « – ».
  - formati: `soldi(v)`, `numero(v)`, `data(t, opzioni)`, `ora(t)`, `giorno('AAAA-MM-GG')`, `locale()`.
- `lingua/strato.js` (caricato prima dell'index): in italiano avvolge `jsx`/`jsxs` del kit e passa da `tr()` i figli di
  testo, gli attributi `placeholder`, `aria-label`, `title`, `data-tip`, `alt`, `data-label` e le proprietà di testo
  dei componenti (`title`, `label`, `sub`, `placeholder`, `body`, `hint`, `valueLabel`, `compareLabel`).
  `<option>` senza `value` conserva il valore inglese.
  - **`sub` come id:** nelle pagine (`{sub:'people', params}`) e nella barra delle schede (`{page, sub}`) `sub` è l'id
    della scheda, non un sottotitolo: non si traduce mai, e nemmeno una `sub` fatta di sole minuscole senza spazi.
    Una voce come `'people': 'persone'` altrimenti aprirebbe la scheda sbagliata.
  - **Guardia** (`lingua/guardia.mjs`, modulo puro con test): i testi scritti da persone nello stato del pannello
    (nomi, città, etichette, codici, note…, elenco `CAMPI_DATI`) non si traducono. `VALORI_DI_SISTEMA`, per campo,
    elenca i valori che il pannello scrive da solo (famiglia «New» di un prodotto nuovo, tag «New» e «Wholesale»,
    «Created just now», nome e descrizione di una collezione nuova): quelli si traducono, ma solo in quel campo.
  - **Chiave di contesto** `data-il-chiave` (messa nel bundle): l'elemento si traduce con quella voce anche se il
    testo coincide con un dato (pulsante «New» della testata → voce `New (button)` → «Nuovo»).
  - **Contesto per classe** (`CONTESTI`): dentro `.chip` si cerca prima `<testo> (filter)` (plurale dei filtri:
    «Packed» → «Preparati», mentre la pillola del singolo ordine resta «Preparato»), dentro `.installed`
    `<testo> (badge)` («Installata»; la scheda resta «Installate»). Queste voci valgono anche contro la guardia: esistono
    solo per etichette dell'interfaccia. Limite: anche le famiglie dei prodotti (Products) e altri elenchi di dati compaiono come chip; una famiglia che si chiamasse «Packed», «Shipped», «Delivered», «Refunded», «Subscribed» o «Stockists» verrebbe tradotta.
- `lingua/selettore.js`: riga «Lingua / Language» in Settings › Appearance e pulsante «IT / EN» nella barra in alto,
  prima del tema (dal 21/12 sera, il titolare non trovava la riga); il cambio ricarica la pagina. Sul telefono la barra
  nasconde tema e lingua (`moduli.css`): lì resta Appearance.
- Bundle: `tools/bundle-fase2.mjs` (formati `en-GB` → `globalThis.__ilLocale` con `useGrouping: 'always'`, importo
  compatto «5,2k €», percentuali e variazioni con la virgola, ricerca ⌘K e Aiuto che accettano il testo tradotto, zona
  del catalogo riportata in inglese, `data-il-chiave` del pulsante «New»), applicato da
  `node tools/modifica-bundle.mjs applica|verifica`.
- Testi che il **server** manda in inglese (automazioni di marketing, avvisi e notifiche, catalogo delle app, 121 frasi del registro delle attività, cronologia degli ordini): voci e
  regole in `testi/moduli-dati.mjs`; i nomi dopo i due punti («Esaurito: <prodotto>») restano dati.
- Test: `verifiche/lingua.test.mjs` (nucleo, guardia, dizionari, copertura statica di ogni `t('…')` e `tr('…')`).
- Prove a schermo: `tools/prove-schermo/giro-lingua.js`, `clic-lingua.js`, `foto-lingue.js` + `affianca-lingue.py`
  (vedi `tools/prove-schermo/LEGGIMI.md`).
- Predefinito: italiano quando non c'è una scelta salvata (sezione «Decisioni» dell'avanzamento).

## Dizionari: `lingua/testi/<area>.mjs`

Ogni file esporta tre cose. **Ogni area ha un solo autore alla volta.**

```js
export const EN = { 'Frase italiana {n}': 'English sentence {n}' };     // chiavi di t()
export const IT = { 'English sentence': 'Frase italiana' };             // chiavi di tr() e dei bundle
export const REGOLE = [ [/^(\S+) orders in the last 30 days$/, '$1 ordini negli ultimi 30 giorni'] ];
export const REGOLE_ULTIME = [ /* regole larghe, provate dopo quelle di tutte le aree */ ];
```

- `REGOLE_ULTIME` (facoltativo): regole larghe che valgono solo se nessun'altra regola di nessuna area ha riconosciuto
  il testo. Esempio in `comuni.mjs`: il riassunto dei grafici per lettori di schermo («Anno per canale: Negozio online
  232.328 €, …»), di cui traduce titolo ed etichette e lascia i valori.
- Voci di contesto: `'<testo> (button)'` per `data-il-chiave`, `'<testo> (filter)'` per i chip, `'<testo> (badge)'`
  per il distintivo delle app (vedi sopra).

- Le chiavi sono il testo **esatto** come arriva a schermo (spazi iniziali e finali compresi, apostrofi tipografici ’,
  virgolette “ ”, lineette —). Gli escape JavaScript si scrivono già risolti.
- Stesso testo in due aree: ammesso solo con la stessa traduzione (il test lo controlla).
- `REGOLE`: espressione **ancorata** (`^…$`), senza flag `g`, sul testo come appare a schermo. I numeri possono arrivare
  formattati in inglese o in italiano (`1,234` / `1.234`): usare `(\S+)` o `([\d.,]+)`. I gruppi catturati passano così
  come sono (possono essere nomi di clienti); se un gruppo va tradotto, usare la forma funzione
  `(m, tr) => \`Ordine ${m[1]} · ${tr(m[2])}\``.
- Frammenti: React spezza le frasi (`["Saved ", ora, " by ", nome]`). Si traducono i pezzi (`'Saved '` → `'Salvata '`,
  `' by '` → `' da '`) in modo che la frase unita si legga bene.

## Regole per i moduli scritti a mano (`moduli/`, `catalogo/`, `connettori/`, `chat/`)

1. `import { t } from '../lingua/lingua.mjs';` (più `tr`, `soldi`, `data`… se servono). Ogni testo **visibile** passa
   da `t()` (moduli in italiano) o da `tr()` (testi in inglese, come `chat/`): nodi di testo, `aria-label`, `title`,
   `placeholder`, avvisi (`avviso(...)`), finestre di conferma, messaggi d'errore mostrati all'utente, intestazioni
   dei CSV esportati.
2. **Non** passano da `t()`: commenti, `console`, chiavi di `localStorage`, classi CSS, id, nomi di icone, percorsi delle
   API, valori inviati al server, valori confrontati nella logica, dati.
3. **Non cambiare la frase italiana** esistente: è la chiave, e i test in Node la confrontano.
4. Segnaposto al posto delle parti variabili: `` `Sposta in ${col}` `` → `t('Sposta in {colonna}', { colonna: col })`.
   Plurali con due chiavi: `n === 1 ? t('{n} articolo', { n }) : t('{n} articoli', { n })`.
5. HTML: se possibile fuori dalla chiave. Se la frase contiene `<b>…</b>`, la voce inglese ha lo stesso markup.
6. Date e importi: niente `'it-IT'` o `'en-GB'` scritti nel codice; usare gli aiuti di `lingua.mjs`.
7. **Ombra di `t`:** se il file usa già `t` come variabile o parametro (spesso il tempo), rinominare la variabile locale
   (es. `t` → `ts`), non l'import. Una `t('…')` dentro una funzione con parametro `t` si rompe solo a schermo.
8. Logica legata al testo: mai confrontare testi tradotti; se serve, confrontare con entrambe le lingue
   (`['New deal', tr('New deal')]`) o usare id e attributi `data-`.
9. Costanti calcolate all'import (`const COLONNE = [{ titolo: t('Da preparare') }]`) vanno bene: la lingua è fissa per
   tutta la visita.
10. Dopo le modifiche: `node --check <file>` per ogni file e `node --test verifiche/lingua.test.mjs` più i test del
    modulo (`verifiche/moduli-*.test.mjs`).

## Glossario (inglese del pannello ↔ italiano)

Tono: inglese britannico breve e cordiale come il pannello; italiano semplice, frasi corte, **tu** (come i moduli).

| English | Italiano |
|---|---|
| Overview | Panoramica |
| Orders / All orders | Ordini / Tutti gli ordini |
| Packing board | Preparazione |
| To pack · Packed · Shipped · Delivered | Da preparare · Preparati · Spediti · Consegnati (singolare: Preparato, Spedito, Consegnato) |
| Unfulfilled | Da preparare |
| Paid · Unpaid · Refunded · Partially refunded | Pagato · Non pagato · Rimborsato · Rimborsato in parte (plurali nei filtri: Non pagati, Rimborsati) |
| Drafts / Draft | Bozze / Bozza |
| Returns / Return | Resi / Reso |
| Requested · In transit · Received | Richiesti · In viaggio · Ricevuti |
| Products · Catalogue · Inventory · Collections | Prodotti · Catalogo · Inventario · Collezioni |
| In stock · Out of stock · Low stock · Running low | Disponibili · Esaurito · Scorte basse · Quasi finiti |
| Customers · People · Segments · Reviews | Clienti · Persone · Segmenti · Recensioni |
| Everyone · VIP · Regular · New · At risk | Tutti · VIP · Abituali · Nuovi · A rischio |
| Chats | Chat |
| Analytics · Sales · Visitors · Traffic · Checkout funnel | Analisi · Vendite · Visitatori · Visite · Percorso d'acquisto |
| Marketing · Campaigns · Automations | Marketing · Campagne · Automazioni |
| Money | Conti |
| Finances · Profit & loss · Payouts · Expenses | Finanze · Conto economico · Accrediti · Spese |
| Invoices / Invoice | Fatture / Fattura |
| Discounts · Codes · Gift cards | Sconti · Codici · Carte regalo |
| Sales channels · Online shop · Store · Till · Wholesale | Canali di vendita · Negozio online · Negozio · Cassa · Ingrosso |
| Stockist(s) · Deal(s) · New deal | Rivenditore/i · Trattativa/e · Nuova trattativa |
| Apps · Settings · Help · Appearance · Alerts · Team | App · Impostazioni · Aiuto · Aspetto · Avvisi · Team |
| Walk-in | Cliente al banco |
| Order #1234 | Ordine #1234 |
| Export · Import · New order · Save · Cancel · Delete · Edit · Close | Esporta · Importa · Nuovo ordine · Salva · Annulla · Elimina · Modifica · Chiudi |
| Live data · Demo data | Dati reali · Dati demo |
| Sounds · Language | Suoni · Lingua |
| Today · Yesterday · This month · Last 30 days | Oggi · Ieri · Questo mese · Ultimi 30 giorni |
