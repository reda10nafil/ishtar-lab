"""Ripristino sicuro di un backup di backup_ishtar.py sull'istanza Ishtar Lab.

`backup_ishtar.py ripristina` fallisce sull'istanza viva (pg_restore --clean non toglie il vincolo ereditato
cat_seller_pkey). Questo script ripristina in un database nuovo, confronta i conteggi con il manifest e solo allora
scambia i nomi; il database precedente resta come <nome>_prima_ripristino, da eliminare a mano dopo i controlli.

Uso, con l'API ferma (node backend/infra/runtime.mjs stop) e Postgres acceso:
    python tools/ripristina_sicuro.py backup/<cartella>
Prima: python tools/backup_ishtar.py crea && python tools/backup_ishtar.py verifica (copia dello stato attuale).
"""
import json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import backup_ishtar as b

cartella = Path(sys.argv[1]).resolve()
manifest = json.loads((cartella / "manifest.json").read_text(encoding="utf-8"))
nome = b.sh_pg("select current_database()")
tmp, vecchio = "ishtar_ripristino_tmp", f"{nome}_prima_ripristino"
print("database:", nome)
b.sh_pg(f'drop database if exists "{tmp}"', "postgres")
b.sh_pg(f'create database "{tmp}"', "postgres")
with (cartella / "database.dump").open("rb") as f:
    r = subprocess.run(["docker", "exec", "-i", b.PG, "sh", "-c", f'pg_restore -U "$POSTGRES_USER" -d {tmp} --no-owner --exit-on-error'], stdin=f, capture_output=True, text=True)
if r.returncode:
    print("pg_restore fallito:", r.stderr[:500]); sys.exit(1)
attese, trovate = manifest["database"]["righe_per_tabella"], b.conteggi(tmp)
diverse = {t: (attese.get(t), trovate.get(t)) for t in set(attese) | set(trovate) if attese.get(t) != trovate.get(t)}
if diverse:
    print("conteggi diversi:", json.dumps(diverse)[:500]); sys.exit(1)
print(f"ripristino nel database nuovo identico al backup: {len(attese)} tabelle, {sum(attese.values())} righe")
altre = b.sh_pg(f"select count(*) from pg_stat_activity where datname = '{nome}' and pid <> pg_backend_pid()", "postgres")
if altre != "0":
    print("connessioni ancora aperte sul database:", altre); sys.exit(1)
b.sh_pg(f'drop database if exists "{vecchio}"', "postgres")
b.sh_pg(f'alter database "{nome}" rename to "{vecchio}"', "postgres")
b.sh_pg(f'alter database "{tmp}" rename to "{nome}"', "postgres")
print("scambio fatto; vecchio database conservato come", vecchio)
