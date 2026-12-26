"""Percorsi del pannello nel ponte unito (moduli /api/m, connettori, copia del browser), contro l'API finta.

Esecuzione: python3 -m unittest verifiche/test_ponte_rotte_pannello.py
"""
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from test_ponte import ConAPIFinta, FintaAPI, Richiesta, ponte  # noqa: E402


class RottePannello(ConAPIFinta):
    def setUp(self):
        super().setUp()
        FintaAPI.validi, FintaAPI.ricevute = {"tok-1"}, []

    def chiedi(self, metodo, percorso, corpo=b"", tipo="application/json"):
        FintaAPI.ricevute = []
        richiesta = Richiesta(path=percorso, command=metodo, headers={"Content-Type": tipo}, corpo=corpo)
        ponte.handle(richiesta)
        return richiesta

    def test_moduli_inoltrati_con_parametri_ripuliti(self):
        richiesta = self.chiedi("GET", "/api/m/clienti?q=anna%26x%3D1&limit=5")
        self.assertEqual(richiesta.stato, 200)
        self.assertEqual(FintaAPI.ricevute, [("GET", "/admin/clienti?q=anna%26x%3D1&limit=5")])
        richiesta = self.chiedi("POST", "/api/m/ordini/ord_01ABC/annulla", b"{}")
        self.assertEqual(richiesta.stato, 200)
        self.assertEqual(FintaAPI.ricevute, [("POST", "/admin/ordini/ord_01ABC/annulla")])

    def test_moduli_rifiutati_in_json(self):
        casi = [("GET", "/api/m/clienti?q=a&q=b", 400), ("GET", "/api/m/clienti?segreto=1", 400),
                ("GET", "/api/m/inesistente", 404), ("GET", "/api/m/../catalogo", 404),
                ("GET", "/api/m/clienti%2F..", 404), ("DELETE", "/api/m/registro", 404)]
        for metodo, percorso, atteso in casi:
            richiesta = self.chiedi(metodo, percorso)
            self.assertEqual(richiesta.stato, atteso, percorso)
            self.assertTrue(richiesta.risposta().get("message"), percorso)
            self.assertEqual(FintaAPI.ricevute, [], percorso)

    def test_lunghezza_e_chiusura_in_http11(self):
        # Ticket 07: risposta inoltrata con la sua lunghezza; un rifiuto prima di leggere il corpo chiude la connessione.
        richiesta = self.chiedi("GET", "/api/m/clienti")
        self.assertEqual(richiesta.intestazioni.get("Content-Length"), str(len(richiesta.wfile.getvalue())))
        self.assertFalse(getattr(richiesta, "close_connection", False))
        rifiutata = self.chiedi("GET", "/api/m/inesistente")
        self.assertEqual((rifiutata.stato, rifiutata.intestazioni.get("Connection")), (404, "close"))
        self.assertTrue(rifiutata.close_connection)

    def test_moduli_solo_json_e_limite(self):
        self.assertEqual(self.chiedi("POST", "/api/m/clienti", b"x", tipo="text/plain").stato, 415)
        self.assertEqual(self.chiedi("POST", "/api/m/clienti", b"{" + b" " * (1024 * 1024) + b"}").stato, 413)
        self.assertEqual(FintaAPI.ricevute, [])

    def test_connettori(self):
        for metodo, percorso, atteso in [("GET", "/api/connectors", "/admin/connectors"),
                                         ("POST", "/api/connectors/shopify", "/admin/connectors/shopify"),
                                         ("DELETE", "/api/connectors/shopify", "/admin/connectors/shopify"),
                                         ("POST", "/api/connectors/woocommerce/importa/limp_01ABC",
                                          "/admin/connectors/woocommerce/importa/limp_01ABC")]:
            richiesta = self.chiedi(metodo, percorso, b"{}" if metodo == "POST" else b"")
            self.assertEqual(richiesta.stato, 200, percorso)
            self.assertEqual(FintaAPI.ricevute, [(metodo, atteso)], percorso)
        for metodo, percorso in [("POST", "/api/connectors"), ("GET", "/api/connectors?x=1"),
                                 ("GET", "/api/connectors/shopify/test"), ("POST", "/api/connectors/../m")]:
            richiesta = self.chiedi(metodo, percorso, b"{}" if metodo == "POST" else b"")
            self.assertEqual(richiesta.stato, 404, percorso)
            self.assertEqual(FintaAPI.ricevute, [], percorso)

    def test_copia_del_browser_su_disco_senza_api(self):
        originale = ponte.ROOT
        with tempfile.TemporaryDirectory() as cartella:
            ponte.ROOT = Path(cartella)
            try:
                richiesta = self.chiedi("POST", "/api/backup/stato-browser", json.dumps({"lumelle:data": "{}"}).encode())
                self.assertEqual(richiesta.stato, 200)
                # Server in HTTP/1.1 (ticket 07): ogni risposta dice la sua lunghezza.
                self.assertEqual(richiesta.intestazioni.get("Content-Length"), str(len(richiesta.wfile.getvalue())))
                salvati = list((Path(cartella) / "backup" / "browser").glob("stato-browser-*.json"))
                self.assertEqual(len(salvati), 1)
                rifiutata = self.chiedi("POST", "/api/backup/stato-browser", b"[]")
                self.assertEqual(rifiutata.stato, 400)
                self.assertTrue(rifiutata.risposta().get("message"))
            finally:
                ponte.ROOT = originale
        self.assertEqual(FintaAPI.ricevute, [])


if __name__ == "__main__":
    unittest.main()
