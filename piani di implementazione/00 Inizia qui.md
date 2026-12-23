---
title: "Ishtar Lab - Inizia qui"
updated: 2026-12-21
type: documentazione-progetto
tags: [ishtar-lab, indice]
---

# Ishtar Lab - Inizia qui

**Stato al 23 dicembre 2026:** il rifacimento sul riferimento esterno è chiuso, tranne due ticket che aspettano il titolare o servizi esterni. Gli stati di ogni voce, con prova e cosa manca, sono in [[Backlog completo]] (fonte `backlog.csv`, strumento `python tools/backlog.py`) e in [[Stato delle funzioni]]. In «Dati reali» il pannello legge e scrive nel database; in «Dati demo» non tocca niente di vero. Nessun account esterno è collegato.

**Riferimento esterno (21 dicembre 2026):** il piano da seguire è [[Riferimento esterno - piano di rifacimento]] (menu, lingue IT/EN, layout, Customers, Orders, Finances, Invoices come nel riferimento); prove e backup in [[Riferimento esterno - avanzamento]]; note di analisi in `02 Roadmap/Riferimento esterno - analisi/`.

**Connettori (21 novembre, notte):** accesso semplificato e import dai negozi in [[Connettori - accesso semplice e import dai negozi]].

**Com’era al 21 novembre (superato dalla riga del 23 dicembre):** backend locale allineato al main GitHub `c7020bf` (PR #12 incluse), migrazioni eseguite, CRM Chats e pagina App e connettori della v2 aperti nella UI locale. Il ponte restituisce 20 connettori. Nessun account è collegato; la sezione gestisce credenziali e prove ma non equivale a sincronizzare vendite o pubblicare contenuti. Docker/API/pannello avviati. Connessioni reali a sito, account Google, clienti e commercianti ancora da configurare; Home e molti moduli restano demo. Per capire come passare da demo ad attività collegata iniziare da [[Piano collegamento end-to-end]].

Questo vault raccoglie **a cosa serve Ishtar Lab, come è costruito, cosa funziona davvero e cosa manca**. Lo stato delle funzioni è aggiornato con le verifiche locali del 21 novembre e con gli aggiornamenti CRM confluiti nel main il 14 novembre. Le note mantengono anche verifiche storiche datate: non equivalgono a un collaudo completo ripetuto oggi.

> [!important] Punto di partenza
> «Dati reali» mostra solo ciò che c’è nel database; dove manca una fonte (visite, pagamenti) la pagina lo dice. Vedere una pagina o un grafico non significa che sia collegato al sito.

## Percorso di lettura

0. [[Dalla A alla Z - completare Ishtar Lab]] — stato al 21/11 sera e passi consigliati in ordine.
1. [[Usi e vantaggi]] — impieghi concreti, benefici e limiti.
2. [[Stato delle funzioni]] — operativo, parziale, demo e non verificato.
3. [[Piano collegamento end-to-end]] — sito, contatti, commercianti, CRM, Google e processo completo.
4. [[Architettura e dati]] — componenti, cartelle e dove restano i dati.
5. [[Roadmap per fasi]] — ordine ragionato dei prossimi interventi.
6. [[Backlog completo]] — attività di categoria e integrazione ordinate per priorità.
7. [[Licenza - guida pratica]] — uso personale per terzi, nome e restituzione del codice.
8. [[Sicurezza Cloudflare]] — audit mirato Turnstile, gap da verificare e piano per il deployment.

## Categorie dei piani
- [[Catalogo e varianti]]
- [[Importazione CSV e immagini]]
- [[Magazzino e acquisti]]
- [[Ordini vendite e resi]]
- [[Siti e canali di vendita]]
- [[Analisi vendite e visite]]
- [[Ricerca di mercato]]
- [[Clienti e marketing]]
- [[Prezzi costi e finanza]]
- [[Sicurezza backup e continuita]]
- [[Interfaccia e qualita]]
- [[Automazioni e assistenza IA]]

## Materiali e continuità

- [[GitHub e collaborazione]]
- [[Avvio e uso del vault]]
- [[Decisioni e criteri di consegna]]
- [[Verifiche e fonti]]
- [[Mappa architettura.canvas|Mappa visiva dei componenti]]
- [[Questioni aperte]]

I riquadri descrivono proposte, non lavori eseguiti. Le caselle aperte restano aperte finché non esistono prove. La memoria operativa canonica del progetto resta PROJECT.md con CHANGELOG.md nella cartella superiore; questo vault organizza i piani e non sostituisce la loro storia.
