"""Elenco «Riferimento esterno - cosa manca»: conteggi ed elenchi rigenerati dalle tabelle (22/12/2026).

Le righe si scrivono a mano nelle tabelle delle sezioni numerate («## N. Titolo»). Questo script riscrive solo la coda,
da «## Senza ticket» alla fine: righe senza ticket, righe coperte solo «in blocco», conteggi per stato e per sezione,
quante voci mancano davvero. Il blocco «### Discordanze fra le fonti da chiudere» resta com'è.

Uso (dalla radice di redx):
  python tools/elenco_cosa_manca.py            controlla e riscrive la coda
  python tools/elenco_cosa_manca.py --prova    stampa i conteggi senza scrivere
  python tools/elenco_cosa_manca.py --voci T11 stampa le righe nominate dal ticket (per il file del ticket)
"""
from __future__ import annotations

import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

FILE = Path(__file__).resolve().parent.parent / "piani di implementazione" / "02 Roadmap" / "Riferimento esterno - cosa manca.md"
STATI = [
    ("fp", "fatto e provato"),
    ("fd", "fatto, forma diversa"),
    ("lm", "logica fatta, manca a schermo"),
    ("m", "manca"),
    ("dn", "deciso di non farlo"),
    ("b", "bloccato da"),
    ("dv", "da verificare"),
]
NOMI = dict(STATI)
CODA = "## Senza ticket"
DISCORDANZE = "### Discordanze fra le fonti da chiudere"


def stato_di(cella: str) -> str:
    c = cella.strip().lower()
    for chiave, nome in STATI:
        if c.startswith(nome):
            return chiave
    raise ValueError(f"stato sconosciuto: {cella!r}")


def leggi(testo: str):
    righe, sezione, titolo = [], None, ""
    for n, riga in enumerate(testo.split("\n")):
        if riga.startswith(CODA):
            break
        m = re.match(r"^## (\d+)\. (.+)$", riga)
        if m:
            sezione, titolo = int(m.group(1)), m.group(2).strip()
            continue
        if riga.startswith("## "):
            sezione = None
            continue
        if sezione is None or not riga.startswith("| ") or riga.startswith("| Voce del riferimento |") or riga.startswith("|---"):
            continue
        celle = [c.strip() for c in riga.strip().strip("|").split(" | ")]
        if len(celle) != 4:
            raise ValueError(f"riga {n + 1}: attese 4 colonne, trovate {len(celle)}")
        voce, stato, ticket, nota = celle
        righe.append({
            "n": n + 1, "sezione": sezione, "titolo": titolo, "voce": voce, "stato": stato_di(stato),
            "ticket": ticket, "nota": nota,
            "senza": ticket.lower().startswith("nessuno"), "blocco": "(in blocco)" in ticket,
        })
    return righe


def nomina(riga, ticket: str) -> bool:
    return re.search(rf"\b{re.escape(ticket)}\b", riga["ticket"]) is not None


def coda(righe, discordanze: str) -> str:
    da_fare = {"fd", "lm", "m", "dv", "b"}
    senza = [r for r in righe if r["senza"] and r["stato"] not in {"fp", "dn"}]
    blocco = [r for r in righe if r["blocco"] and r["stato"] in da_fare]
    per_stato = Counter(r["stato"] for r in righe)
    per_sezione = defaultdict(Counter)
    titoli = {}
    for r in righe:
        per_sezione[r["sezione"]][r["stato"]] += 1
        titoli[r["sezione"]] = r["titolo"]
    t = [CODA, "", "Generato da `tools/elenco_cosa_manca.py` sulle tabelle qui sopra: non modificare a mano (si riscrive).", ""]
    t.append(f"**Regola.** Ogni riga che non è «fatto e provato» o «deciso di non farlo» deve nominare un ticket o una fase. Righe senza ticket da sistemare: **{len(senza)}**.")
    t.append("")
    for r in senza:
        t.append(f"- Sezione {r['sezione']}: {r['voce']} ({NOMI[r['stato']]})")
    if senza:
        t.append("")
    t += ["### Coperte solo «in blocco» e non fatte", "",
          "Il ticket rimanda alla nota o alla fase senza nominare la voce: quando si apre, la voce va scritta nel ticket e qui si toglie «(in blocco)».", ""]
    if blocco:
        gruppi = defaultdict(list)
        for r in blocco:
            gruppi[r["ticket"].replace(" (in blocco)", "")].append(r)
        for chiave, rs in gruppi.items():
            t.append(f"- **{chiave}** ({len(rs)}): " + "; ".join(f"{r['voce']} ({r['stato']})" for r in rs) + ".")
    else:
        t.append("Nessuna: ogni voce non fatta è nominata dal suo ticket.")
    t.append("")
    t.append(discordanze.rstrip())
    t += ["", "## Conteggio per stato", "",
          f"Righe delle sezioni, contate dallo script: **{len(righe)}**.", "", "| Stato | Righe |", "|---|---|"]
    for chiave, nome in STATI:
        t.append(f"| {nome} | {per_stato[chiave]} |")
    t.append(f"| **Totale** | **{len(righe)}** |")
    t += ["", "Per sezione (" + ", ".join(f"{k} = {v}" for k, v in STATI) + "):", "",
          "| Sezione | " + " | ".join(k for k, _ in STATI) + " | Totale |", "|---|" + "---|" * (len(STATI) + 1)]
    for s in sorted(per_sezione):
        c = per_sezione[s]
        t.append(f"| {s} {titoli[s]} | " + " | ".join(str(c[k]) for k, _ in STATI) + f" | {sum(c.values())} |")
    nominate = sum(1 for r in righe if not r["senza"] and not r["blocco"])
    t += ["", f"Copertura: {sum(1 for r in righe if r['senza'])} righe senza ticket (di cui {len(senza)} da sistemare), "
          f"{sum(1 for r in righe if r['blocco'])} coperte solo in blocco, {nominate} nominate da un ticket o da una fase.", "",
          "## Quante voci mancano davvero", "",
          f"- **Da fare per intero: {per_stato['m'] + per_stato['lm']}** (manca {per_stato['m']}, logica fatta ma non a schermo {per_stato['lm']}).",
          f"- Da portare alla forma del riferimento: {per_stato['fd']} (la funzione c'è già; per alcune la proposta è tenerle così).",
          f"- Da guardare a schermo, con il motivo nella riga: {per_stato['dv']}.",
          f"- Bloccate da cose esterne (negozio online, pagamenti, account, risposte del titolare): {per_stato['b']}.",
          f"- Decise di non farle: {per_stato['dn']}.",
          f"- Fatte e provate: {per_stato['fp']}.", ""]
    return "\n".join(t)


def main(argv: list[str]) -> int:
    grezzo = FILE.read_bytes().decode("utf-8")
    a_capo = "\r\n" if "\r\n" in grezzo else "\n"
    testo = grezzo.replace("\r\n", "\n")
    righe = leggi(testo)
    if "--voci" in argv:
        ticket = argv[argv.index("--voci") + 1]
        for r in righe:
            if nomina(r, ticket):
                print(f"- [{'x' if r['stato'] in {'fp', 'dn'} else ' '}] Sezione {r['sezione']}: {r['voce']} — {NOMI[r['stato']]}")
        return 0
    i = testo.find(CODA)
    j = testo.find(DISCORDANZE)
    if i < 0 or j < i:
        print("Manca «## Senza ticket» o il blocco delle discordanze.")
        return 1
    fine = testo.find("\n## ", j)
    discordanze = testo[j:fine if fine > 0 else len(testo)]
    nuova = coda(righe, discordanze)
    if "--prova" in argv:
        print(nuova[nuova.find("## Conteggio"):])
        return 0
    FILE.write_bytes((testo[:i] + nuova).replace("\n", a_capo).encode("utf-8"))
    print(f"Coda riscritta: {len(righe)} righe.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
