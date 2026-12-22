---
title: "Provenienza delle vendite - progetto del grafico"
updated: 2026-12-21
type: progetto
tags: [ishtar-lab, grafici, analisi, provenienza]
---

# Chi compra e da dove arriva: progetto del grafico

Richiesta del titolare (21/12 sera): un grafico delle **vendite per provenienza** (motore di ricerca, social, diretto, marketplace, email…) accanto a quello delle visite, con **TikTok, X** e gli altri social tra le fonti, e una spiegazione onesta di quanto il dato è attendibile. Ticket `.scratch/riferimento-esterno/issues/07-provenienza-progetto-grafico.md`. Si fa nella fase 7, dopo le lingue.

## Cosa c'è oggi (verificato nel codice il 21/12)

- **Nessun ordine registra da dove arriva il cliente.** Il backend distingue solo **cassa** e **ingrosso** (`metadata.canale`); tutto il resto è chiamato «online» per esclusione, comprese le bozze fatte a mano. Non esistono campi UTM, referrer o pagina d'ingresso.
- **Le fonti della dashboard sono finte.** In Analytics le quote (Instagram 34%, Google 27%, Newsletter 17%, Diretto 14%, Pinterest e altri 8%) sono scritte nel bundle; le «visite» sono calcolate dagli ordini con una formula. Non c'è un negozio online collegato (`online: false`).
- **Gli ordini importati** da Shopify o WooCommerce dicono solo da quale negozio vengono, non da quale fonte, e non si vedono ancora nel pannello.
- **Le email di marketing** sanno a chi sono partite, non chi le ha aperte né se hanno portato un ordine.

Quindi oggi, nei «Dati reali», l'unico grafico vero possibile è **Negozio (cassa) · Ingrosso · Online senza provenienza**. Tutto il resto, finché non si collega un negozio, è demo e va scritto sul grafico.

## Fonti proposte

Raggruppate in famiglie, ognuna con le sue voci:

| Famiglia | Voci |
|---|---|
| Ricerca | Google, Bing, altri motori |
| Social | Instagram, Facebook, TikTok, X, Pinterest, YouTube, altri social |
| Email | Newsletter, email automatiche (carrello abbandonato, richiesta recensione…) |
| Marketplace | Etsy, Amazon, Zalando, Vinted, altri |
| Siti che rimandano | blog, giornali, siti di partner |
| Diretto | indirizzo scritto a mano, segnalibro, QR senza parametri |
| Negozio | vendita alla cassa (dato vero già oggi) |
| Ingrosso | rivenditori (dato vero già oggi) |
| Non registrata | ordini online senza nessuna informazione: si mostra, non si nasconde |

## Il grafico

- **Dove:** nell'Overview, accanto al riquadro delle visite, nella stessa scheda glass (`card`, `chead`) e con lo stesso periodo; in Analytics › Traffic accanto a «visite per fonte», così visite e vendite della stessa fonte si confrontano.
- **Forma:** barre orizzontali ordinate per valore, una riga per famiglia che si apre nelle sue voci (Social → Instagram, TikTok, X…). Per ogni riga: fatturato, numero di ordini, quota del totale e scontrino medio. Interruttore **Fatturato / Ordini**.
- **Confronto con le visite:** per le fonti online, una colonna «conversione» (ordini ÷ visite della stessa fonte) solo quando entrambi i numeri sono veri.
- **Primo o ultimo contatto:** selettore che compare solo quando i dati ci sono (vedi sotto). Predefinito: ultimo contatto.
- **Etichetta di attendibilità** sotto il titolo, sempre visibile: «Dati dimostrativi» nella demo; nei dati reali «Provenienza registrata per N ordini su M» con un collegamento alla spiegazione.
- **Demo:** fonti dimostrative per tutte le famiglie, TikTok e X compresi, ricavate dagli ordini della demo in modo fisso (lo stesso ordine ha sempre la stessa fonte), dichiarate come demo.
- **Lingue:** etichette nelle due lingue con lo strato della fase 2; i nomi propri delle piattaforme (TikTok, X, Instagram) non si traducono.

## Quanto è attendibile, detto in parole semplici

- **UTM** (i parametri aggiunti ai link, per esempio `?utm_source=instagram&utm_campaign=natale`): sono il dato più affidabile, **ma solo sui link che si etichettano**. Bio di Instagram, post, newsletter, annunci: se il link non ha i parametri, la visita finisce in «diretto» o in «non registrata».
- **Referrer** (il sito da cui arriva il clic, che il browser comunica da solo): utile per Google e per i siti che rimandano, **spesso assente** per i social. Le app di Instagram, TikTok e X aprono i link nel loro browser interno e a volte non lo passano; molti browser lo riducono per privacy. Senza UTM, una parte delle vendite dai social sembrerà «diretta».
- **Primo contatto o ultimo contatto:** sono due domande diverse. Il primo dice chi ti ha fatto **scoprire** (spesso un social), l'ultimo chi ha fatto **comprare** (spesso una ricerca su Google o una newsletter). Nessuno dei due è «quello vero»: si sceglie quale domanda si fa.
- **Il primo contatto richiede di ricordare il visitatore** tra più visite (un identificativo nel browser): serve il **consenso ai cookie** e chi rifiuta resta senza primo contatto. L'ultimo contatto si può salvare sul carrello nella stessa visita. Quanto serve il consenso per l'uno e per l'altro è una questione legale da decidere con chi segue la privacy del negozio.
- **Cassa e ingrosso** sono certi. Al banco si può aggiungere una domanda facoltativa «come ci hai conosciuto?»: è un dato **dichiarato**, utile ma da leggere come tale.
- **Marketplace** importati (Shopify, Etsy…): la piattaforma sa da dove arriva l'ordine; si legge con l'import.

## Cosa serve per misurarla davvero

1. **Negozio online collegato in HTTPS** (decisione del titolare già in attesa: dominio, hosting). La vetrina, al primo arrivo, salva UTM, referrer e pagina d'ingresso nel `metadata` del carrello: l'API negozio di Medusa lo accetta e il flusso Mercur lo copia su ogni ordine (verificato nel codice). Il backend li legge e il pannello li raggruppa.
2. **Link etichettati:** un piccolo generatore di link con UTM in Marketing (bio, post, newsletter, QR del negozio), così i link si etichettano senza scriverli a mano.
3. **Import da Shopify** (se il negozio resta lì): l'API Admin di Shopify dà per ogni ordine `sourceName` (web, pos, app…) e `customerJourneySummary` con primo e ultimo contatto (fonte, referrer, UTM, pagina d'ingresso) — verificato sulla documentazione 2026-01 — ma richiede il permesso sui dati protetti dei clienti. Oggi l'import non chiede questi campi.
4. **Consenso ai cookie** nella vetrina, se si vuole il primo contatto.
5. **Cassa:** campo facoltativo «come ci hai conosciuto?».

## Da decidere

- Con il consulente (fase 7): famiglie e voci definitive, posizione esatta nell'Overview, interruttori.
- Con il titolare: se e quando collegare il negozio online; se vuole il primo contatto (consenso ai cookie, parte legale); se aggiungere la domanda al banco.
