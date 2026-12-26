# Ishtar Lab (redx) — puntatore per Claude Code

File sottile: le regole e lo stato stanno altrove e prevalgono su questo file. Leggerli in quest'ordine a ogni sessione e dopo una compattazione.

1. `AGENTS.md` — regole vincolanti del titolare (cosa non toccare, avvio, dati, licenza, GitHub).
2. `.ai-style-rules.md` — interfaccia: struttura, componenti e token originali; niente pagine sostitutive né design system nuovi.
3. `PROJECT.md` (stato) e il fondo di `CHANGELOG.md` (cronologia).
4. Vault `_memoria/`: `VAULT-INDEX.md` e l'ultimo diario in `01 - Daily Notes/`.
5. Vault dei piani: `piani di implementazione/00 Inizia qui.md`; lavoro in corso in `02 Roadmap/Riferimento esterno - piano di rifacimento.md` e `Riferimento esterno - avanzamento.md`.
6. Mappa delle attività (Wayfinder, tracker locale): `.scratch/riferimento-esterno/map.md`.

## Architettura in breve
- **Pannello**: bundle React/Vite compilati in `frontend/ishtar-lab/assets/` (recuperati, non c'è sorgente). Modifiche solo con `tools/modifica-bundle.mjs` (testo unico, originali in `backup/codice/`). Mai `?v=` sul kit `assets/kit-BLRx7j0_.js`.
- **Moduli aggiunti**: JavaScript senza build in `frontend/ishtar-lab/moduli/` (logica pura `*.mjs` con test, DOM in `*.js`), più `catalogo/`, `connettori/`, `chat/`.
- **Server del pannello e ponte**: `avvia_pannello.py` (127.0.0.1:4273) e `catalog_bridge.py` (rotte `/api/m/…` in allowlist, intestazione `X-Ishtar-Local: 1`).
- **Backend**: Medusa 2.22.3 / Mercur in `backend/piattaforma/packages/api` (127.0.0.1:9273), Postgres in Docker; runtime `backend/infra/runtime.mjs`.

## Comandi (dalla radice)
- Test pannello: `node --test verifiche/*.test.mjs`
- Test ponte e server del pannello: `python -m unittest verifiche/test_ponte_copie.py verifiche/test_ponte_moduli.py verifiche/test_ponte_connettori.py verifiche/test_server_pannello.py`
- Bundle: `node tools/modifica-bundle.mjs verifica|prova|applica|ripristina`
- Backup prima di toccare backend o dati: `python tools/backup_ishtar.py crea`, poi `verifica`
- Backend e typecheck: vedere la tabella «Procedura» in `Riferimento esterno - avanzamento.md`
- Prove a schermo: `node tools/prove-schermo/tutte.mjs --veloci` dopo ogni modifica, senza opzioni prima di chiudere un ticket; il resto in `tools/prove-schermo/LEGGIMI.md`

## Grafo del codice
`graphify-out/GRAPH_REPORT.md` (aggiornare con `graphify update .`; esclusioni in `.graphifyignore`, i bundle compilati sono fuori). Per orientarsi: `graphify query "<domanda>"`.

## Strumenti per questo progetto
- Context7 per la documentazione delle librerie (Medusa, Playwright, GSAP).
- Playwright MCP per le prove a schermo: alla fine profilo su «Dati reali», browser chiuso, `.playwright-mcp/` vuota.
- Skill di design dentro `.ai-style-rules.md`: `impeccable`, `make-interfaces-feel-better`, `frontend-design-direction`, `ui-ux-pro-max`; `i18n-sync` per le lingue; `dataviz` per i grafici.
- Fine lavoro: skill `checkpoint-sessione` con `--cwd C:/Users/reda_/Desktop/redx`.
