# Passaggio di consegne — 20 dicembre 2026

> **Esito (21 dicembre 2026):** punti 1 e 2 fatti e provati (pulsanti nella scheda ordine, evasione mista divisa in due movimenti). Punto 3: ramo `feat/annullo-resi-storico-dati-reali` pronto in locale in `_pr-github/ishtar-lab`, unito con il main del collaboratore; con il sì del titolare pubblicato e proposto con la pull request #13 (https://github.com/reda10nafil/ishtar-lab/pull/13). Dettagli in PROJECT.md (sezione del 21 dicembre).

Per la sessione che riprende il punto 6 dei piani. Leggere prima PROJECT.md (sezione del 20 dicembre), CHANGELOG.md e `_memoria/redx - Prossimi passi.md`.

## Stato

- Ishtar Lab avviato con `Avvia Ishtar Lab.bat` (API 127.0.0.1:9273, pannello 127.0.0.1:4273). Backup verificato: `backup/20261220-224050`. Prima di toccare backend o dati fare un nuovo `python tools/backup_ishtar.py crea` e `verifica`.
- Fatto e provato: collezioni nel database (rotte e pannello), storico di magazzino della cassa, correzione del doppio scarico in `conStorico`.
- Test: backend 500 (`TEST_TYPE=unit NODE_OPTIONS=--experimental-vm-modules node node_modules/jest/bin/jest.js --runInBand` da `backend/piattaforma/packages/api`), pannello 123 (`node --test verifiche/*.test.mjs` dalla radice), ponte 4 (`python -m unittest verifiche/test_ponte_moduli.py`), copia del repository 148 (`node --test verifiche/*.test.mjs` da `backend`).
- Dopo una modifica al backend: `node backend/infra/runtime.mjs stop` poi `start` (solo l'API). Dopo una rotta nuova riavviare anche `python avvia_pannello.py`: il ponte legge l'elenco delle rotte all'avvio.

## 1. Pulsanti di annullo e resi nella scheda ordine

- Le API e gli adattatori ci sono già: togliere un ordine dallo stato del pannello lo annulla (`/ordini/:id/annulla`, oppure `/cassa/vendite/:id/annulla` per il canale shop), aggiungere un reso lo crea (`POST /ordini/resi`). Uno alla volta: `unoAllaVolta` in `moduli/motore.mjs`.
- Manca l'interfaccia: la scheda ordine è il componente `Ze` in `frontend/ishtar-lab/assets/index-Bjs79DLG.js` (piè della scheda). Non patchare il bundle: iniettare i pulsanti nel DOM con le classi originali (`btn`, `btn--ghost`, dialog `il-dialog modal glass`), come fa `catalogo/catalogo.js`, riusando la sua re-iniezione.
- Regole: solo in modalità dati reali; conferma prima dell'annullo (non si può disfare); pulsanti solo negli stati in cui l'azione è valida; test in `verifiche/` prima del codice.

## 2. Controllo rimasto su `conStorico`

`movimentoEvasione` (`ordini/lib/storico-scorte.ts`) considera «già applicato» tutto il movimento quando la giacenza si è mossa. Se nella stessa preparazione arrivano una riga riservata e una no dello stesso articolo, la parte senza riserva non verrebbe scalata. Verificare se il caso può capitare; se sì, dividere in «cambio osservato, solo storico» più «resto, movimento vero». Provare poi un ordine online riservato sul database (preparazione e reso), con pulizia.

## 3. GitHub (ramo e pull request)

- Lavorare in un clone pulito da `origin/main` dopo un `fetch`, su un ramo nuovo, con pull request; mai su main.
- Non toccare l'indice già sporco di `backend/backend` (file dell'overlay in stage), lo stash `pre-update local overlay 2026-11-21` né il ramo `codex/pre-update-2026-11-21`.
- Il repository è pubblico: niente segreti, DB, `backup/`, log, dati privati o archivio storico. Controllo dei segreti prima del push.
- File di questa sessione (oltre a quelli del 21/11 ancora da portare):
  - `backend/piattaforma/packages/api/src/api/admin/catalogo/collezioni/` (route, `[id]/route.ts`, `lib/regole.ts`, `lib/scrittura.ts`, test);
  - `src/api/rotte/catalogo.ts`;
  - `src/workflows/catalogo/movimenti.ts` e test;
  - `src/api/admin/cassa/lib/storico.ts`, `vendita.ts` e test;
  - `src/api/admin/ordini/lib/evasione.ts`, `storico-scorte.ts` e test;
  - `frontend/ishtar-lab/moduli/` (`sistema.mjs`, `motore.mjs`, `moduli.js`, `ordini.mjs`, `elenco.mjs`) e `verifiche/moduli-sistema.test.mjs`, `verifiche/moduli.test.mjs`.

## Facoltativo

- Una vista del pannello per `/admin/magazzino/movimenti` (oggi lo storico si legge solo dall'API), con componenti e token originali.
- Il ponte rifiuta il parametro `riga` di `/cassa/anteprima`: non serve al pannello di oggi, servirà se la cassa passa dal ponte.
