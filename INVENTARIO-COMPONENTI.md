# Inventario dei componenti

Generato il 2026-12-26 da `node tools/inventario-componenti.mjs scrivi`; `node tools/inventario-componenti.mjs verifica` dice se lockfile o compose sono cambiati da allora, se un'immagine è senza impronta e senza motivo scritto o se un'impronta non è stata trovata nel registro (lo controlla anche `verifiche/inventario-componenti.test.mjs`; il controllo nel registro si rifà con `registro`). Elenco completo in `INVENTARIO-COMPONENTI.json`. Dice che cosa c'è e che licenza dichiara ogni pezzo: non è un parere legale (vedi THIRD_PARTY_NOTICES.md e LICENSING-SCOPE.md). Come aggiornare un'immagine e tornare indietro: `backend/infra/AGGIORNARE-I-SERVIZI.md`.

## Immagini Docker dei servizi (`backend/infra/compose.yaml`)

| Servizio | Immagine | Versione | Impronta | Licenza dichiarata |
| --- | --- | --- | --- | --- |
| postgres | postgres:17.12-alpine3.24 | 17.12 | `sha256:b1a82bbd00d3…` (nel registro il 2026-12-26) | PostgreSQL License |
| redis | redis:7-alpine | 7.4.11 | `sha256:858f009f9709…` (nel registro il 2026-12-26) | RSALv2 o SSPLv1 (Redis dalla 7.4): da verificare per l’uso scelto |
| storage | rustfs/rustfs:1.0.5 | 1.0.5 | `sha256:b81d16a90ee2…` (nel registro il 2026-12-26) | Apache-2.0 |
| mailpit | axllent/mailpit:latest | v1.31.6 | `sha256:23fe39e81bde…` (nel registro il 2026-12-26) | MIT |


Ogni immagine contiene anche un sistema di base (per esempio Alpine) con pacchetti e licenze propri.

## Server dei dati (Medusa e Mercur): 1771 pacchetti (`backend/piattaforma/bun.lock`)

| Licenza dichiarata | Pacchetti |
| --- | ---: |
| MIT | 1382 |
| non installato (per un altro sistema) | 120 |
| Apache-2.0 | 108 |
| ISC | 66 |
| BSD-3-Clause | 31 |
| BSD-2-Clause | 16 |
| BlueOak-1.0.0 | 14 |
| SEE LICENSE IN LICENSE | 10 |
| non dichiarata | 9 |
| (MIT OR CC0-1.0) | 3 |
| 0BSD | 2 |
| MIT-0 | 2 |
| MPL-2.0 | 2 |
| (MIT OR EUPL-1.1+) | 1 |
| (MPL-2.0 OR Apache-2.0) | 1 |
| Apache-2.0 AND MIT | 1 |
| CC-BY-4.0 | 1 |
| OFL-1.1 | 1 |
| Python-2.0 | 1 |

120 sono fatti per altri sistemi operativi o processori: bun non li installa su questo PC, quindi la licenza non si legge qui.

Da guardare prima di distribuire (22: licenze con obblighi in più, rimandi a un file o licenza non dichiarata):

- @fontsource-variable/urbanist 5.3.0: OFL-1.1
- @medusajs/admin-bundler 2.22.3: non dichiarata
- @medusajs/admin-sdk 2.22.3: non dichiarata
- @medusajs/admin-shared 2.22.3: non dichiarata
- @medusajs/admin-vite-plugin 2.22.3: non dichiarata
- @medusajs/auth-oidc 2.22.3: SEE LICENSE IN LICENSE
- @medusajs/core-flows 2.22.3: SEE LICENSE IN LICENSE
- @medusajs/dashboard 2.22.3: SEE LICENSE IN LICENSE
- @medusajs/framework 2.22.3: SEE LICENSE IN LICENSE
- @medusajs/js-sdk 2.22.3: SEE LICENSE IN LICENSE
- @medusajs/link-modules 2.22.3: SEE LICENSE IN LICENSE
- @medusajs/medusa 2.22.3: SEE LICENSE IN LICENSE
- @medusajs/rbac 2.22.3: SEE LICENSE IN LICENSE
- @medusajs/types 2.22.3: SEE LICENSE IN LICENSE
- @medusajs/utils 2.22.3: SEE LICENSE IN LICENSE
- @mercurjs/admin 2.4.1: non dichiarata
- @mercurjs/cli 2.4.1: non dichiarata
- @mercurjs/dashboard-sdk 2.4.1: non dichiarata
- @mercurjs/dashboard-shared 2.4.1: non dichiarata
- @mercurjs/vendor 2.4.1: non dichiarata
- lightningcss 1.33.0: MPL-2.0
- lightningcss-win32-x64-msvc 1.33.0: MPL-2.0

## Widget della chat del sito: 9 pacchetti (`chat-sito/widget/bun.lock`)

| Licenza dichiarata | Pacchetti |
| --- | ---: |
| MIT | 8 |
| 0BSD | 1 |

Da guardare prima di distribuire (0: licenze con obblighi in più, rimandi a un file o licenza non dichiarata):

- nessuno

I pacchetti di Medusa che dicono «SEE LICENSE IN LICENSE» rimandano al file di licenza del pacchetto, che distingue la parte MIT dai materiali Enterprise: vedi THIRD_PARTY_NOTICES.md.

## Pannello recuperato

24 file in `frontend/ishtar-lab/assets`: i bundle compilati del pannello originale, modificati solo con tools/modifica-bundle.mjs. Diritti sul pannello: avviso originale in testa a index.html, stato in THIRD_PARTY_NOTICES.md. Librerie che contengono:

- React e React DOM 19.3.0 (assets/index-*.js e kit): MIT
- GSAP 3.15.0 (kit): licenza GSAP «Standard No Charge», non MIT: condizioni da leggere sul sito di GSAP
- Urbanist (carattere) v18 (Google Fonts, richiamato da index.html): OFL-1.1 come dichiara il pacchetto @fontsource-variable/urbanist del server dei dati; l’avviso del file di Google Fonts è ancora da recuperare (THIRD_PARTY_NOTICES.md)

I moduli aggiunti (frontend/ishtar-lab/moduli, catalogo, connettori, chat) sono JavaScript senza dipendenze esterne.

## Strumenti e programmi del PC

- Pillow 12.0.0, tools/analizza_materiali.py (solo strumento, non nel pannello né nel server): MIT-CMU
- Server del pannello e ponte (avvia_pannello.py, catalog_bridge.py): solo la libreria standard di Python.
- Rilevati il 2026-12-26, non fissati (si aggiornano col PC): Node 24.21.0, bun 1.4.4, Python 3.13.16, Docker 29.8.2.
