# App: confronto con il riferimento (APPS)

Stato: riferimento letto il 22 dicembre 2026 a 1440 px, in sola lettura (Browse e Installed; nessun Install, Sync o Remove premuto). Il nostro pannello in «Dati demo» e codice di `frontend/ishtar-lab/connettori/`. Catture: `outputs/riferimento-elenco/riferimento/apps*`; `outputs/riferimento-elenco/nostro/apps-intera-1440.png`.

## Riferimento

Percorso: menu, voce Apps; sottopagine `#/apps/browse` e `#/apps/installed` (con contatore).

- Testata con sottotitolo: installare è un clic, togliere un'app non cancella i dati.
- **Browse:** un'app consigliata in evidenza («scelta per i negozi come il tuo») con Install; ricerca; filtri per categoria (spedizioni, marketing, pagamenti, analisi, assistenza, contabilità); schede con nome, descrizione, voto, numero di negozi che la usano, prezzo, categoria, stato (Installed / Install).
- **Installed:** per app nome, descrizione, «synced N min ago», Sync e Remove.

## Ishtar Lab oggi

Percorso: `#/apps` (gruppo Extend). Venti connettori veri (social, messaggi, spedizioni, pagamenti, contabilità, email, negozi online, IA, analisi), nessuno collegato.

- Testata «App e connettori» con «N collegati».
- Schede «Collegate» (con contatore) ed «Esplora»; ricerca; filtri per categoria.
- Schede con iniziale, nome, categoria e fornitore, stato «Non collegato», descrizione, limite dichiarato («per ora verifica soltanto l'accesso…»), modo di accesso, «Collega».
- Nel codice, non visto (nessuna app collegata): Importa (anteprima dai negozi), Disconnetti.

## Differenze da portare

1. App consigliata in evidenza: manca.
2. Voto, numero di negozi e prezzo: non ci sono dati veri per i nostri connettori; proposta da decidere: non farlo (sono numeri di un catalogo commerciale).
3. Collegate: ora dell'ultima sincronizzazione, Sincronizza, Rimuovi con la frase «togliere non cancella i dati»; da provare con un connettore finto collegato.
4. Collegare davvero un servizio resta bloccato dagli account del titolare.
