"""Copie dei dati del browser nel ponte (S01a dei salvataggi, 26/12/2026): quali copie restano in backup/browser.
Il 26/12 un giro di prove a schermo aveva fatto una copia per profilo vuoto e in mezz'ora aveva fatto uscire quelle dei
giorni prima: ora restano le ultime 30 e la più recente di ognuno degli ultimi 30 giorni che hanno una copia.
Tutto in una cartella temporanea, mai in quella vera.
Uso: python -m unittest verifiche/test_ponte_copie.py (dalla cartella redx)."""
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import catalog_bridge as ponte  # noqa: E402


def nome(giorno, ora):
    return f"stato-browser-{giorno}-{ora}.json"


class DaTenere(unittest.TestCase):
    def test_ondata_di_oggi(self):
        # Un giorno per ognuno dei 40 giorni prima, poi 60 copie in mezz'ora (un giro di prove): restano le ultime 30
        # dell'ondata e una copia per ognuno dei 29 giorni prima più recenti, non solo l'ondata.
        giorni = [f"202610{d:02d}" for d in range(1, 32)] + [f"202611{d:02d}" for d in range(1, 10)]
        vecchie = [nome(g, "093000") for g in giorni]
        ondata = [nome("20261226", f"15{m:02d}{s:02d}") for m in range(30) for s in (0, 30)]
        tieni = ponte.da_tenere(vecchie + ondata)
        self.assertEqual(sorted(ondata)[-30:], sorted(tieni & set(ondata)))
        self.assertEqual(sorted(vecchie)[-29:], sorted(tieni & set(vecchie)))
        self.assertEqual(len(tieni), 59)

    def test_lunga_assenza(self):
        # Copie di ottobre, poi due mesi senza aprire il pannello, poi un'ondata in un giorno: i giorni di ottobre non sono
        # di calendario «degli ultimi 30 giorni», ma restano perché sono fra gli ultimi 30 giorni che hanno una copia.
        ottobre = [nome(f"202610{d:02d}", "120000") for d in range(1, 11)]
        ondata = [nome("20261226", f"16{m:02d}00") for m in range(45)]
        tieni = ponte.da_tenere(ottobre + ondata)
        self.assertTrue(set(ottobre) <= tieni)
        self.assertEqual(len(tieni & set(ondata)), 30)

    def test_nome_strano(self):
        # Nomi fuori schema: non si cancellano mai, e non contano fra le 30.
        strani = ["stato-browser-copia a mano.json", "stato-browser-20261226.json", "stato-browser-2026122-150000.json"]
        normali = [nome("20261226", f"15{m:02d}00") for m in range(40)]
        tieni = ponte.da_tenere(strani + normali)
        self.assertTrue(set(strani) <= tieni)
        self.assertEqual(len(tieni & set(normali)), 30)

    def test_piu_recente_del_giorno(self):
        # Dello stesso giorno resta la più recente (oltre alle ultime 30).
        copie = [nome("20261201", "080000"), nome("20261201", "230000")] + [nome("20261226", f"10{m:02d}00") for m in range(30)]
        tieni = ponte.da_tenere(copie)
        self.assertIn(nome("20261201", "230000"), tieni)
        self.assertNotIn(nome("20261201", "080000"), tieni)


class Cartella(unittest.TestCase):
    """La copia passa dal gestore del ponte, con un gestore finto, su una cartella temporanea."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        # Si sposta ROOT, come fanno gli altri test del ponte: la cartella delle copie lo segue.
        self.vera = ponte.ROOT
        ponte.ROOT = Path(self.tmp.name)
        self.cartella = Path(self.tmp.name) / "backup" / "browser"

    def tearDown(self):
        ponte.ROOT = self.vera
        self.tmp.cleanup()

    def salva(self, dati):
        corpo = json.dumps(dati).encode("utf-8")

        class Gestore:
            command = "POST"
            headers = {"Content-Length": str(len(corpo)), "Content-Type": "application/json"}
            rfile = io.BytesIO(corpo)
            wfile = io.BytesIO()
            esito = None

            def send_response(self, stato):
                self.esito = stato

            def send_header(self, *_):
                pass

            def end_headers(self):
                pass

            def send_error(self, stato, *_):
                self.esito = stato

        h = Gestore()
        ponte.salva_stato_browser(h)
        return h

    def test_ondata_nella_cartella(self):
        cartella = self.cartella
        cartella.mkdir(parents=True)
        giorni = [f"202611{d:02d}" for d in range(1, 21)]
        for g in giorni:
            (cartella / nome(g, "090000")).write_text("{}", encoding="utf-8")
        for m in range(40):
            (cartella / nome("20261125", f"15{m:02d}00")).write_text("{}", encoding="utf-8")
        (cartella / "stato-browser-copia a mano.json").write_text("{}", encoding="utf-8")
        (cartella / "altro.txt").write_text("x", encoding="utf-8")
        h = self.salva({"salvato": "2026-12-26T21:00:00.000Z", "chiavi": {}})
        self.assertEqual(h.esito, 200)
        nuovo = json.loads(h.wfile.getvalue())["salvato"]
        presenti = {p.name for p in cartella.iterdir()}
        self.assertIn(nuovo, presenti)
        # I 20 giorni di novembre restano tutti (uno per giorno), il nome strano e il file estraneo anche.
        self.assertTrue({nome(g, "090000") for g in giorni} <= presenti)
        self.assertIn("stato-browser-copia a mano.json", presenti)
        self.assertIn("altro.txt", presenti)
        # Dell'ondata del 25 restano le copie che stanno fra le ultime 30 (29 più la nuova di oggi).
        self.assertEqual(len([n for n in presenti if n.startswith("stato-browser-20261125-15")]), 29)

    def test_copia_non_valida(self):
        h = self.salva(["non", "un", "oggetto"])
        self.assertEqual(h.esito, 400)
        self.assertEqual(list(Path(self.tmp.name).iterdir()), [])


if __name__ == "__main__":
    unittest.main()
