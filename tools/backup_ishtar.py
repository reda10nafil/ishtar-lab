"""Backup e verifica del ripristino dell'istanza locale Ishtar Lab (solo ishtar-lab-redx).

Uso (dalla cartella redx):
  python tools/backup_ishtar.py crea                # database + archivio foto + configurazione privata
  python tools/backup_ishtar.py verifica <cartella> # ripristino in un database e in un archivio temporanei, confronto, pulizia
  python tools/backup_ishtar.py elenco              # backup presenti
  python tools/backup_ishtar.py ripristina <cartella> --conferma-ripristino
                                                    # sostituisce DB e foto dell'istanza (prima crea un backup di sicurezza)

I backup restano in redx/backup/ (ignorato da Git). Contengono dati e configurazioni private: non pubblicarli.
Lo script non stampa segreti e non tocca istanze diverse da ishtar-lab-redx.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import socket
import subprocess
import sys
import time
import urllib.request
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BACKUP = ROOT / "backup"
PG = "ishtar-lab-redx-postgres-1"
STORAGE = "ishtar-lab-redx-storage-1"
STORAGE_IMAGE = "rustfs/rustfs:1.0.5@sha256:b81d16a90ee25bd9511280127ca1471788c6e874cf0f0da759645f46b2dc1d74"
PRIVATI = [
    ROOT / "backend/piattaforma/packages/api/.env",
    ROOT / "backend/.credenziali-locali.env",
    ROOT / "backend/infra/.env",
]
DB_PROVA = "ishtar_restore_prova"
BUCKET = "ishtar-lab-assets"


def esegui(comando: list[str], **extra) -> subprocess.CompletedProcess:
    return subprocess.run(comando, check=True, **extra)


def sh_pg(sql: str, db: str | None = None) -> str:
    destinazione = f'"{db}"' if db else '"$POSTGRES_DB"'
    script = f'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d {destinazione} -Atc "$SQL"'
    r = esegui(["docker", "exec", "-e", f"SQL={sql}", PG, "sh", "-c", script], capture_output=True, text=True)
    return r.stdout.strip()


def controlla_istanza() -> None:
    for nome in (PG, STORAGE):
        r = subprocess.run(["docker", "inspect", "-f", "{{.State.Running}} {{index .Config.Labels \"com.docker.compose.project\"}}", nome],
                           capture_output=True, text=True)
        if r.returncode or r.stdout.split() != ["true", "ishtar-lab-redx"]:
            raise SystemExit(f"Il contenitore {nome} dell'istanza ishtar-lab-redx non è attivo: avviare Ishtar Lab e riprovare.")


def sha256(percorso: Path) -> str:
    h = hashlib.sha256()
    with percorso.open("rb") as f:
        for blocco in iter(lambda: f.read(1 << 20), b""):
            h.update(blocco)
    return h.hexdigest()


def conteggi(db: str | None = None) -> dict[str, int]:
    tabelle = sh_pg("select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by 1", db).splitlines()
    sql = " union all ".join(f"select '{t}', count(*) from \"{t}\"" for t in tabelle if t.replace("_", "").isalnum())
    righe = sh_pg(sql, db).splitlines() if sql else []
    return {t: int(n) for t, n in (r.split("|") for r in righe)}


def crea(args) -> Path:
    controlla_istanza()
    cartella = BACKUP / datetime.now().strftime("%Y%m%d-%H%M%S")
    cartella.mkdir(parents=True)
    print(f"Backup in {cartella}")
    dump = cartella / "database.dump"
    with dump.open("wb") as out:
        esegui(["docker", "exec", PG, "sh", "-c", 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc --no-owner'], stdout=out)
    print(f"  database: {dump.stat().st_size} byte")
    archivio = cartella / "archivio"
    esegui(["docker", "cp", f"{STORAGE}:/data/.", str(archivio)], capture_output=True)
    file_archivio = [p for p in archivio.rglob("*") if p.is_file()]
    print(f"  archivio foto: {len(file_archivio)} file")
    privati = cartella / "configurazione-privata"
    privati.mkdir()
    copiati = []
    for p in PRIVATI:
        if p.is_file():
            destinazione = privati / p.relative_to(ROOT).as_posix().replace("/", "__")
            shutil.copy2(p, destinazione)
            copiati.append(p.relative_to(ROOT).as_posix())
    print(f"  configurazione privata: {len(copiati)} file (non stampati)")
    stato_browser = sorted((BACKUP / "browser").glob("*.json")) if (BACKUP / "browser").is_dir() else []
    if stato_browser:
        shutil.copy2(stato_browser[-1], cartella / "stato-browser.json")
    manifest = {
        "istanza": "ishtar-lab-redx",
        "creato": datetime.now().astimezone().isoformat(timespec="seconds"),
        "database": {"file": "database.dump", "sha256": sha256(dump), "byte": dump.stat().st_size, "righe_per_tabella": conteggi()},
        "archivio": {"cartella": "archivio", "file": len(file_archivio), "byte": sum(p.stat().st_size for p in file_archivio),
                     "sha256": {p.relative_to(archivio).as_posix(): sha256(p) for p in file_archivio}},
        "configurazione_privata": copiati,
        "stato_browser": "stato-browser.json" if stato_browser else None,
        "nota": "Contiene dati e configurazioni private. Non pubblicare. Verificare con: python tools/backup_ishtar.py verifica <cartella>",
    }
    (cartella / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    print("Backup completato. Verificarlo con: python tools/backup_ishtar.py verifica " + str(cartella))
    return cartella


def porta_libera() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def verifica(args) -> dict:
    controlla_istanza()
    cartella = Path(args.cartella).resolve()
    manifest = json.loads((cartella / "manifest.json").read_text(encoding="utf-8"))
    esito = {"cartella": cartella.name, "controlli": []}
    def annota(nome, ok, dettaglio=""):
        esito["controlli"].append({"controllo": nome, "ok": bool(ok), "dettaglio": dettaglio})
        print(("  OK  " if ok else "  NO  ") + nome + (f" — {dettaglio}" if dettaglio else ""))
    dump = cartella / "database.dump"
    annota("impronta del dump", sha256(dump) == manifest["database"]["sha256"])
    # 1) Database: ripristino in un database temporaneo dello stesso server, confronto, eliminazione.
    sh_pg(f'drop database if exists "{DB_PROVA}"', "postgres")
    sh_pg(f'create database "{DB_PROVA}"', "postgres")
    try:
        with dump.open("rb") as f:
            r = subprocess.run(["docker", "exec", "-i", PG, "sh", "-c", f'pg_restore -U "$POSTGRES_USER" -d {DB_PROVA} --no-owner --exit-on-error'],
                               stdin=f, capture_output=True, text=True)
        annota("pg_restore senza errori", r.returncode == 0, r.stderr.strip()[:300])
        ripristinate = conteggi(DB_PROVA)
        attese = manifest["database"]["righe_per_tabella"]
        diverse = {t: (attese.get(t), ripristinate.get(t)) for t in set(attese) | set(ripristinate) if attese.get(t) != ripristinate.get(t)}
        annota("tabelle e righe identiche al momento del backup", not diverse, f"{len(attese)} tabelle, {sum(attese.values())} righe" if not diverse else json.dumps(diverse)[:300])
        prodotti = sh_pg("select count(*) from product where deleted_at is null", DB_PROVA)
        annota("prodotti leggibili nel database ripristinato", prodotti.isdigit(), f"{prodotti} prodotti")
    finally:
        sh_pg(f'drop database if exists "{DB_PROVA}"', "postgres")
    # 2) Archivio: avvio di un archivio temporaneo sulla copia (porta casuale su 127.0.0.1), lettura di un oggetto, rimozione.
    archivio = cartella / "archivio"
    errati = [k for k, v in manifest["archivio"]["sha256"].items() if not (archivio / k).is_file() or sha256(archivio / k) != v]
    annota("impronte dei file dell'archivio", not errati, f"{manifest['archivio']['file']} file" if not errati else f"{len(errati)} diversi")
    copia = BACKUP / "_prova-archivio"
    shutil.rmtree(copia, ignore_errors=True)
    shutil.copytree(archivio, copia)
    porta = porta_libera()
    nome = f"ishtar-restore-prova-{porta}"
    try:
        esegui(["docker", "run", "-d", "--rm", "--name", nome, "-p", f"127.0.0.1:{porta}:9000",
                "-e", "RUSTFS_ACCESS_KEY=prova-ripristino", "-e", "RUSTFS_SECRET_KEY=prova-ripristino-solo-locale",
                "-v", f"{copia}:/data", STORAGE_IMAGE, "server", "/data"], capture_output=True)
        # Ogni oggetto è una cartella con xl.meta (e le parti): il nome dell'oggetto è il secondo segmento.
        foto = sorted({k.split("/")[1] for k in manifest["archivio"]["sha256"] if k.startswith(BUCKET + "/") and k.endswith("/xl.meta") and k.count("/") == 2})
        foto = [BUCKET + "/" + f for f in foto if f.lower().endswith((".png", ".jpg", ".jpeg", ".webp"))]
        letto = None
        for _ in range(40):
            time.sleep(0.5)
            try:
                if foto:
                    chiave = urllib.request.quote(foto[0].split("/", 1)[1])
                    with urllib.request.urlopen(f"http://127.0.0.1:{porta}/{BUCKET}/{chiave}", timeout=3) as risposta:
                        letto = risposta.status
                        break
            except Exception as errore:  # archivio ancora in avvio oppure oggetto non leggibile
                letto = getattr(errore, "code", None)
                if letto in (403, 404):
                    break
        annota("archivio temporaneo avviato e foto servita", letto == 200, f"HTTP {letto}" if foto else "nessuna foto nel backup")
    finally:
        subprocess.run(["docker", "rm", "-f", nome], capture_output=True)
        shutil.rmtree(copia, ignore_errors=True)
    annota("configurazione privata presente", bool(manifest["configurazione_privata"]), f"{len(manifest['configurazione_privata'])} file")
    esito["ok"] = all(c["ok"] for c in esito["controlli"])
    esito["verificato"] = datetime.now().astimezone().isoformat(timespec="seconds")
    (cartella / "verifica.json").write_text(json.dumps(esito, indent=2, ensure_ascii=False), encoding="utf-8")
    print("Verifica " + ("superata" if esito["ok"] else "NON superata") + f": {cartella / 'verifica.json'}")
    if not esito["ok"]:
        sys.exit(1)
    return esito


def ripristina(args) -> None:
    if not args.conferma_ripristino:
        raise SystemExit("Il ripristino sostituisce database e foto dell'istanza. Ripetere con --conferma-ripristino.")
    controlla_istanza()
    cartella = Path(args.cartella).resolve()
    if not json.loads((cartella / "verifica.json").read_text(encoding="utf-8")).get("ok"):
        raise SystemExit("Il backup non ha una verifica superata: eseguire prima «verifica».")
    print("Backup di sicurezza dello stato attuale prima del ripristino…")
    crea(args)
    print("Arrestare l'API (Ferma backend Ishtar Lab.cmd) prima di continuare; premere Invio quando è ferma.")
    input()
    with (cartella / "database.dump").open("rb") as f:
        esegui(["docker", "exec", "-i", PG, "sh", "-c", 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner --clean --if-exists --exit-on-error'], stdin=f)
    esegui(["docker", "cp", f"{cartella / 'archivio'}/.", f"{STORAGE}:/data"])
    print("Ripristino completato. Riavviare Ishtar Lab.")


def elenco(args) -> None:
    for c in sorted(BACKUP.glob("2*")):
        v = c / "verifica.json"
        stato = "verificato" if v.is_file() and json.loads(v.read_text(encoding="utf-8")).get("ok") else "non verificato"
        print(f"{c.name}  {stato}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="comando", required=True)
    sub.add_parser("crea").set_defaults(fn=crea)
    p = sub.add_parser("verifica"); p.add_argument("cartella"); p.set_defaults(fn=verifica)
    p = sub.add_parser("ripristina"); p.add_argument("cartella"); p.add_argument("--conferma-ripristino", action="store_true"); p.set_defaults(fn=ripristina)
    sub.add_parser("elenco").set_defaults(fn=elenco)
    args = parser.parse_args()
    args.fn(args)


if __name__ == "__main__":
    main()
