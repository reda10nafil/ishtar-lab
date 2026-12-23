# Impostazioni: confronto con il riferimento (SETTINGS)

Stato: riferimento letto il 22 dicembre 2026 a 1440 px, in sola lettura (Store, Team, Appearance, Notifications, Data; nessun salvataggio, invito, export o reset). Il nostro pannello in «Dati demo» (finestra «Invita» aperta e chiusa senza inviare). Catture: `outputs/riferimento-elenco/riferimento/settings*`; `outputs/riferimento-elenco/nostro/settings*`, `finestra-invito-1440.png`.

## Riferimento

Percorso: Settings fisso in fondo al menu; `#/settings/store`, `team`, `appearance`, `alerts` (Notifications), `data`.

- **Store:** nome del negozio, ragione sociale, email di contatto, telefono, indirizzo, fuso orario; sezione «Selling» con spedizione gratuita oltre una cifra, obiettivo di vendita **mensile**, valuta e regola delle tasse; riga che ripete l'obiettivo attuale; «Save changes».
- **Team:** «N persone possono entrare»; per persona iniziali, nome, ruolo e email, accesso modificabile (Admin / Staff), Remove; titolare senza modifica. Riquadro «Invite someone»: nome, email, accesso con la descrizione di ciascun livello, «Send invite» (email per scegliere la password).
- **Appearance:** tema chiaro / scuro / come il sistema (salvato sul dispositivo); barra laterale compatta con scorciatoia; riga «riduci movimento» che segue il sistema.
- **Notifications:** per la persona collegata; interruttori per nuovi ordini, scorte basse, recensioni da approvare, chat, versamenti, riepilogo del mattino, suono.
- **Data:** esporta (prodotti, clienti, ultimi 500 ordini in JSON), ripristina i dati demo, attività recente del team.

## Ishtar Lab oggi

Percorso: `#/settings`, schede Negozio, Team, Spedizioni (in più), Avvisi, Aspetto, Dati.

- **Negozio:** nome, email, telefono, indirizzo, partita IVA (in più), obiettivo di vendita **giornaliero**, «Prezzi IVA inclusa» al 20%, «Salva i dati». Mancano ragione sociale, fuso orario, valuta scritta. La spedizione gratuita è in Spedizioni.
- **Team:** persone con ruolo, email e accesso modificabile; quattro livelli (Titolare, Admin, Staff, Limitato) con la tabella di cosa può fare ciascuno (in più); «Invita» apre una finestra con nome, email, accesso.
- **Aspetto:** tema, lingua (in più), barra laterale Completa / Icone con scorciatoia, suoni (in più). Manca «riduci movimento».
- **Avvisi:** nuovi ordini, quasi finiti, resi (in più), recensioni, riepilogo del mattino. Mancano chat e versamenti; il suono è in Aspetto.
- **Dati:** esporta tutto in JSON, ripristina i dati demo. L'attività del team è nel feed della Panoramica e nel registro, non qui.

## Differenze da portare

1. Negozio: ragione sociale, fuso orario, valuta scritta con la regola dell'IVA; obiettivo mensile (va con l'obiettivo del mese della Dashboard).
2. Aspetto: riduci movimento.
3. Avvisi: chat; versamenti quando ci sarà un sistema di pagamento.
4. Dati: attività recente del team anche qui (o un collegamento al registro).
5. Team: «Rimuovi» non visto nel nostro elenco; inviti senza email reale.

## Aggiornamento del 23 dicembre 2026 (ticket 21)

Punti 1, 2, 4 e 5 chiusi: ragione sociale, fuso orario, valuta e regola dell'IVA scritte (senza la percentuale fissa), «Riduci movimento» che segue il dispositivo, attività recente in Dati, «Togli» nel team. Punto 3: avviso per le chat fatto; i versamenti aspettano un sistema di pagamento (T22). Nei «Dati reali» la scheda Dati non propone più «Ripristina i dati demo». Dettagli nel ticket 21.
