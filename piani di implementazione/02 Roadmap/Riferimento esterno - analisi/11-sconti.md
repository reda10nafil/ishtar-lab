# Sconti: confronto con il riferimento (DISCOUNTS)

Stato: riferimento letto il 22 dicembre 2026 a 1440 px, in sola lettura (finestre «New code» e «New campaign» aperte e chiuse con Esc, nulla creato). Il nostro pannello letto in «Dati demo» alla stessa misura (finestra «Nuovo codice» e «Nuova campagna» aperte e chiuse senza salvare). Script: `tools/prove-schermo/leggi-sei-pagine-riferimento.js`, `leggi-sottopagine-riferimento.js`, `leggi-sei-pagine-nostre.js`. Catture: `outputs/riferimento-elenco/riferimento/discounts*`, `finestra-discounts-*`; `outputs/riferimento-elenco/nostro/discounts*`, `finestra-codice-1440.png`, `finestra-campagna-1440.png`.

## Riferimento

Percorso: menu Money › Discounts, due sottopagine `#/discounts/codes` e `#/discounts/campaigns`.

- Testata «Discounts» con sottotitolo (i codici che i clienti scrivono al pagamento e le campagne che li distribuiscono) e pulsante «New code» (su Campaigns diventa «New campaign»).
- Schede Codes e Campaigns, ognuna col suo contatore.
- **Codes.** Tre riquadri in testa: ordini con un codice (ultimi 120 giorni), vendite portate dopo lo sconto, sconto regalato con la sua % sul prezzo di listino.
- Ogni codice è una scheda: codice grande, offerta (percentuale, importo, spedizione gratuita), riga con l'occasione e la condizione (primo ordine, minimo d'ordine), tre numeri (usato, vendite portate, costo dello sconto), utilizzi sul limite («N of M uses») quando c'è un limite, stato (Live, Paused, programmato con «Starts…») e data di fine («Ends…», «No end date», «Ended…»). Pulsante per copiare il codice e interruttore attivo.
- **Campaigns.** Filtri All / Live / Scheduled / Ended con conteggi. Ogni campagna: nome, canale (Email, Instagram, Site banner, Market) e codice collegato, stato, date di inizio e fine con i giorni che mancano, quattro numeri (raggiunti, budget, vendite, ritorno come multiplo del budget), azione secondo lo stato («End early» per le attive, «Launch now» per le programmate).
- **Finestra nuovo codice:** codice, tipo (percentuale, importo, spedizione gratuita), valore, minimo d'ordine, limite di utilizzi, durata (7, 14, 30 giorni o senza fine).
- **Finestra nuova campagna:** nome, canale, budget, durata, codice da collegare (o nessuno), data d'inizio; pulsante «Schedule».

## Ishtar Lab oggi

Percorso: `#/discounts` (gruppo Money), sottopagine `#/discounts/codes` e `#/discounts/gift`.

- Testata «Sconti» con «N codici attivi al pagamento» e «Nuovo codice».
- Schede Codici e Carte regalo (in più rispetto al riferimento), senza contatori.
- Codici in tabella: codice con descrizione, offerta, utilizzi (con il limite: «18 / 250»), scadenza («Ancora 62 giorni», «Nessuna scadenza»), interruttore Attivo; pulsante Copia; filtri Attivo / In pausa e scaduti / Tutti; ricerca dei codici (in più).
- Nessun riquadro in testa; nessun dato per codice su vendite portate e costo dello sconto.
- Le campagne stanno in Marketing › Campagne (`#/marketing/campaigns`): riquadri incassato, apertura, iscritti, prossimo invio; filtri Tutti / In programma / Inviata senza conteggi; per campagna canale e data, pubblico, aperture, clic, incassato e ordini; «Invia ora» e «Duplica»; grafico «Quanto ha reso ogni invio». Nessun codice collegato, nessun budget né ritorno, nessun «termina prima». Gli invii restano simulati (niente invii reali).
- Finestra «Nuovo codice»: codice con «Genera», tipo (percentuale, fisso, spedizione gratuita), valore, limite di utilizzi. Mancano minimo d'ordine e durata.
- Finestra «Nuova campagna»: nome, canale (Email, Instagram, SMS), quando inviarla, oggetto. Mancano budget e codice collegato.

## Differenze da portare

1. Riquadri in testa ai Codici (ordini con un codice, vendite portate, sconto regalato con %).
2. Per codice: vendite portate e costo dello sconto; scheda invece della riga di tabella (forma).
3. Stato «programmato» con data d'inizio, e data di fine scritta.
4. Contatori sulle schede Codici e Campagne.
5. Campagne legate a un codice, con budget e ritorno; «termina prima». Da decidere col consulente se spostarle sotto Sconti o lasciarle in Marketing con il collegamento al codice.
6. Finestra nuovo codice: minimo d'ordine e durata.

Grafici: nel riferimento nessun grafico in Discounts; da noi il grafico delle campagne in Marketing (in più).
