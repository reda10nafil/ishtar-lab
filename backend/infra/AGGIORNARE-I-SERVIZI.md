# Aggiornare i servizi Docker e tornare indietro

I servizi del negozio stanno in `compose.yaml` (progetto Docker `ishtar-lab-redx`): `postgres`, `redis`, `storage` (RustFS) e `mailpit`. `runtime.mjs` li avvia con `--pull never`: usa solo immagini già presenti sul PC e non scarica mai nulla. Elenco completo con versioni e licenze: `INVENTARIO-COMPONENTI.md` nella radice.

## Stato al 26/12/2026

| Servizio | Immagine | Versione | Come è fissata |
|---|---|---|---|
| postgres | `postgres:17.12-alpine3.24` | 17.12 | impronta `sha256:b1a82bbd…`, letta nel registro il 26/12/2026 |
| redis | `redis:7-alpine` | 7.4.11 | impronta `sha256:858f009f…`, trovata nel registro il 25/12/2026 |
| mailpit | `axllent/mailpit:latest` | v1.31.6 | impronta `sha256:23fe39e8…`, trovata nel registro il 25/12/2026 |
| storage | `rustfs/rustfs:1.0.5` | 1.0.5 | impronta `sha256:b81d16a9…`, trovata nel registro il 25/12/2026 |

Fino al 26/12/2026 Postgres era sull'etichetta `17-alpine`, con la 17.11 costruita il 17/09/2026 (`sha256:d013b659…`), sparita dal registro (le etichette della 17.11 erano state ricostruite il 5/11/2026). Il titolare ha scelto di passare a una build pubblica: com'è andata è in fondo.

## Perché l'impronta e perché tenere l'immagine vecchia

Un'etichetta (`7-alpine`, `latest`) cambia contenuto nel tempo; l'impronta dell'indice (`@sha256:…`) indica sempre la stessa immagine. Il registro però non conserva per sempre le build vecchie (è successo a Postgres 17.11). Per tornare indietro conta quindi l'immagine già sul PC: non cancellarla (niente `docker image prune -a` o `docker system prune -a`) finché quella nuova non è provata. Volendo, si salva in un file accanto al backup: `docker save -o <cartella del backup>/postgres-17.11.tar postgres:17-alpine`.

## Procedura, un servizio alla volta

1. **Scegliere l'impronta nuova** e leggerla nel registro: `docker buildx imagetools inspect <immagine>:<etichetta>` (riga `Digest`). Per Postgres restare nella stessa versione principale: passare per esempio dalla 17 alla 18 chiede un dump e un ripristino dei dati e non è questa procedura. Restare anche sulla stessa Alpine (etichetta `17.x-alpine3.NN`, non `17-alpine`, che cambia Alpine da sola): un'altra Alpine può portare un altro ICU o un'altra musl, cioè un altro ordinamento del testo e indici da rifare. Leggere le note di rilascio della versione minore (sezione «Migration to Version …») per gli indici da ricostruire.
2. **Scaricarla**, l'unico passo che usa la rete: `docker pull <immagine>@sha256:<impronta>`.
3. **Scriverla in `compose.yaml`**: riga `image: <immagine>:<etichetta>@sha256:<impronta>` e, nel commento sopra, versione e data del controllo.
4. **Backup**: `python tools/backup_ishtar.py crea`, poi `python tools/backup_ishtar.py verifica <cartella>`.
5. **Provarla su un progetto separato**: `node backend/infra/prova-immagini.mjs --dati <cartella del backup>`. Avvia le immagini del compose in un progetto Docker a parte (volumi e rete propri, nessuna porta sul PC, valori di prova), controlla che rispondano, ripristina nel Postgres di prova il database del backup (tabelle e righe uguali al backup, registro senza «version mismatch», impronta dell'ordinamento del testo da confrontare con quella del motore vero) e alla fine lo toglie con i suoi volumi. Deve finire con `ESITO tutti`. Senza `--dati` prova solo che i servizi partono. Non usare mai `docker compose -p <altro nome> -f backend/infra/compose.yaml`: il compose vero ha nomi fissi di volumi e rete e toccherebbe i dati veri.
6. **Annotare lo stato di prima**: `docker inspect ishtar-lab-redx-<servizio>-1 --format "{{.Image}} {{range .Mounts}}{{.Name}} {{end}}"`.
7. **Cambiare**, in due tempi: `node backend/infra/runtime.mjs stop`, poi `node backend/infra/runtime.mjs services` (solo i servizi, il server dei dati resta spento). Docker ricrea solo i contenitori il cui compose è cambiato, con gli stessi volumi. Per Postgres, prima di accendere il server dei dati: `.Image` uguale all'impronta nuova, stesso volume, `select version()`, nel registro del contenitore «Skipping initialization» (non un database nuovo), conteggi delle tabelle uguali a quelli presi subito prima di `stop`. Poi `node backend/infra/runtime.mjs start`.
8. **Controllare**: contenitori `healthy`, stessi volumi, `.Image` uguale all'impronta nuova, `http://127.0.0.1:9273/health` risponde 200, nel pannello con «Dati reali» Impostazioni › Dati › Stato del server tutto «In ordine» (prova a schermo `node tools/prove-schermo/tutte.mjs salute`), `node --test verifiche/*.test.mjs` verde. Dopo un riavvio di Postgres il server dei dati può metterci più di 3 minuti a rispondere: `runtime.mjs` smette di aspettare a 180 s e scrive «API non pronta», ma il processo continua; aspettare `/health` prima di concludere che non parte.
9. **Inventario**: `node tools/inventario-componenti.mjs scrivi`, poi `registro`, poi `verifica`.

## Tornare indietro

1. Rimettere in `compose.yaml` la riga `image:` di prima (è nel ramo GitHub e in `INVENTARIO-COMPONENTI.json`), **sempre con l'impronta**: per Postgres, prima del 26/12/2026, `postgres@sha256:d013b659d65b19a13b3c367e0e36e12a42b35512d26da464d3db07da5aac459e` (17.11 su Alpine 3.24.2, ancora su questo PC). Mai solo `postgres:17-alpine`: nel registro quell'etichetta oggi è un'altra immagine (17.12 su Alpine 3.25) e un `pull` cambierebbe in silenzio che cosa vuol dire «indietro».
2. Se l'immagine di prima non è più sul PC: `docker pull <immagine>@sha256:<impronta di prima>` se il registro la conserva ancora, altrimenti `docker load -i <file salvato>`. La 17.11 di prima non è più nel registro: non cancellarla dal PC.
3. `node backend/infra/runtime.mjs stop` e `start`, poi gli stessi controlli del punto 8.
4. Solo se i dati risultano danneggiati: `python tools/backup_ishtar.py ripristina <cartella del punto 5> --conferma-ripristino`. Sostituisce database e foto (prima fa un altro backup dello stato attuale): va deciso con il titolare.

## Fatto il 25/12/2026 (ticket 07)

- Redis e Mailpit fissati sull'impronta delle immagini già in uso: nessun download, prova separata 16 controlli su 16, backup `20261225-142926` verificato.
- Contenitori di Redis e Mailpit ricreati: stessa immagine, stessi volumi; Postgres e archivio non ricreati; conteggi del database uguali prima e dopo; server dei dati sano e Stato del server tutto in ordine.
- Postgres lasciato sull'etichetta, con il motivo scritto qui, nel compose e in `tools/inventario-componenti.mjs` (`ECCEZIONI`).

## Fatto il 26/12/2026 (ticket 07): Postgres su una build pubblica

- **Scelta del titolare:** «Passa alla build»; poi, in chat, il sì al download di `postgres:17.12-alpine3.24` (circa 123 MB).
- **Perché questa:** la 17.x più recente (17.12, uscita il 12/11/2026, build del 16/12/2026) sulla stessa Alpine 3.24 dell'immagine che ha scritto i dati. Controllato dentro le due immagini: prima Alpine 3.24.2, musl 1.2.6-r2, ICU 78.1; ora Alpine 3.24.4, musl 1.2.6-r3, ICU 78.1. Stessi `PGDATA` (`/var/lib/postgresql/data`), utente (uid 70) e `LANG` (`en_US.utf8`).
- **Ordinamento del testo:** i database usano il fornitore libc (`en_US.utf8` di musl) e musl non dichiara una versione dell'ordinamento, quindi Postgres non ne registra nessuna e un «collation version mismatch» non può comparire, né nella prova né dopo il cambio. Nessuna colonna e nessun indice usa collazioni ICU. La prova vera è un'altra: stesse musl e ICU, e la stessa **impronta dell'ordinamento** (titoli, handle, SKU e categorie ordinati dal motore, `47b96773ea7faa63`) sul motore vecchio, sulla prova separata e sul motore nuovo.
- **Note di rilascio della 17.12:** nessun dump e ripristino. Indici da ricostruire solo in casi che qui non ci sono: btree su `bpchar` senza lunghezza (0 colonne), `gist_trgm_ops` (0 indici, anche se c'è `pg_trgm`); per i 19 indici GIN solo «se si sospetta» un danno (nessun segno: non ricostruiti). I backup incrementali di Postgres non si usano (il backup è `pg_dump`).
- **Passi:** download per impronta (l'etichetta locale `postgres:17-alpine` resta sulla 17.11: la usano anche altri progetti di questo PC, non toccati); backup `20261226-065331` verificato (266 tabelle, 5.798 righe, 82 prodotti, foto servita); `prova-immagini.mjs --dati` sul compose nuovo 23 su 23 (dati del backup ripristinati sulla 17.12, tabelle e righe uguali, progetto di prova tolto); cambio in due tempi: con il server dei dati spento la 17.12 è partita sullo stesso volume (`ishtar_lab_redx_postgres`, «Skipping initialization»), conteggi uguali a quelli di un minuto prima (266 tabelle, 5.798 righe), stessa impronta dell'ordinamento, registro senza avvisi; poi `start`: `/health` 200 (dopo circa 3 minuti e mezzo), Stato del server con i quattro servizi «ok», prova a schermo `salute` verde.
- **Inventario:** rigenerato, 4 immagini su 4 fissate per impronta e trovate nel registro; `ECCEZIONI` in `tools/inventario-componenti.mjs` ora è vuoto.
