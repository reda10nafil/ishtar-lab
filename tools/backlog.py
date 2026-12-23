"""Backlog: backlog.csv è l'unica fonte degli stati; da qui escono le tabelle delle note del vault dei piani.

Uso, dalla radice:
  python tools/backlog.py scrivi      riscrive «Backlog completo.md» e lo stato nelle note di categoria
  python tools/backlog.py verifica    esce con 1 se una nota non corrisponde al CSV, o se una voce chiusa non ha prova
  python tools/backlog.py da-fare     elenca ciò che si può fare solo su questo PC, per priorità
Uno stato si cambia nel CSV, sempre con la sua prova (colonna proof), poi si lancia «scrivi».
"""
from pathlib import Path
import collections
import csv
import re
import sys

VAULT = Path(__file__).resolve().parents[1] / "piani di implementazione"
CSV = VAULT / "02 Roadmap" / "backlog.csv"
NOTA = VAULT / "02 Roadmap" / "Backlog completo.md"
CATEGORIE = VAULT / "01 Piani per categoria"
INIZIO, FINE = "<!-- backlog: inizio, scritto da tools/backlog.py -->", "<!-- backlog: fine -->"
STATI = ("fatto", "parziale", "da fare")
LOCALE = "questo PC"
COLONNE = ["id", "category", "priority", "title", "acceptance", "status", "depends_on", "proof", "missing", "checked"]


def leggi():
    with CSV.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def cella(testo):
    return testo.replace("|", "\\|").strip()


def errori(righe):
    fuori = []
    for r in righe:
        if r["status"] not in STATI:
            fuori.append(f"{r['id']}: stato sconosciuto «{r['status']}»")
        if r["status"] != "da fare" and not r["proof"]:
            fuori.append(f"{r['id']}: «{r['status']}» senza prova")
        if r["status"] == "fatto" and r["missing"]:
            fuori.append(f"{r['id']}: fatto, ma manca ancora qualcosa")
        if r["status"] != "fatto" and not (r["missing"] and r["depends_on"]):
            fuori.append(f"{r['id']}: aperto senza dire cosa manca o da chi dipende")
    return fuori


def riga(r):
    prova = f"{r['proof']} " if r["proof"] else ""
    manca = f"**Manca ({r['depends_on']}):** {r['missing']}" if r["missing"] else ""
    return f"| {r['id']} | {r['priority']} | {cella(r['title'])} | {r['status'].capitalize()} | {cella(prova + manca)} |"


TESTA = "| ID | Priorità | Intervento | Stato | Prova e cosa manca |\n|---|---|---|---|---|"


def quadro(righe):
    n = collections.Counter(r["status"] for r in righe)
    aperte = [r for r in righe if r["status"] != "fatto"]
    chi = collections.Counter(r["depends_on"] for r in aperte)
    return (f"{len(righe)} voci: {n['fatto']} fatte, {n['parziale']} parziali, {n['da fare']} da fare. "
            f"Delle {len(aperte)} aperte dipendono da: " + ", ".join(f"{k} {c}" for k, c in chi.most_common()) + ".")


def blocco(testo):
    return f"{INIZIO}\n{testo}\n{FINE}"


def sostituisci(testo, nuovo):
    if INIZIO not in testo or FINE not in testo:
        raise SystemExit("Mancano i segnaposto del blocco generato")
    return re.sub(re.escape(INIZIO) + r".*?" + re.escape(FINE), lambda _: nuovo, testo, count=1, flags=re.S)


def attesi(righe):
    """Testo atteso di ogni nota: {percorso: blocco}."""
    fuori = {NOTA: blocco(quadro(righe) + "\n\n" + TESTA + "\n" + "\n".join(riga(r) for r in righe))}
    per = collections.defaultdict(list)
    for r in righe:
        per[r["category"]].append(r)
    for nome, voci in per.items():
        nota = CATEGORIE / f"{nome}.md"
        if nota.exists():
            fuori[nota] = blocco(quadro(voci) + "\n\n" + TESTA + "\n" + "\n".join(riga(r) for r in voci))
    return fuori


def main():
    comando = sys.argv[1] if len(sys.argv) > 1 else ""
    righe = leggi()
    if comando == "da-fare":
        for r in sorted((r for r in righe if r["status"] != "fatto" and r["depends_on"] == LOCALE), key=lambda r: r["priority"]):
            print(f"{r['priority']} {r['id']} {r['status']}: {r['title']} — manca: {r['missing']}")
        return 0
    problemi = errori(righe)
    if comando == "scrivi" and not problemi:
        for nota, nuovo in attesi(righe).items():
            testo = nota.read_text(encoding="utf-8")
            nota.write_text(sostituisci(testo, nuovo), encoding="utf-8", newline="\n")
    elif comando == "verifica":
        for nota, nuovo in attesi(righe).items():
            if nuovo not in nota.read_text(encoding="utf-8").replace("\r\n", "\n"):
                problemi.append(f"{nota.name}: tabella diversa dal CSV, lanciare «scrivi»")
    elif comando != "scrivi":
        print(__doc__)
        return 2
    print("\n".join(problemi) or quadro(righe))
    return 1 if problemi else 0


if __name__ == "__main__":
    sys.exit(main())
