"""Server del pannello in HTTP/1.1 (ticket 07): le connessioni si riusano e ogni risposta dice la sua lunghezza.
Uso: python -m unittest verifiche/test_server_pannello.py (dalla cartella redx). Il server dei dati del negozio è finto:
nessuna richiesta esce dal processo e nessun file del progetto viene scritto."""
import io
import json
import socket
import sys
import threading
import time
import unittest
from functools import partial
from http.client import HTTPConnection
from pathlib import Path
from urllib.error import HTTPError, URLError

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import avvia_pannello as pannello  # noqa: E402
import catalog_bridge as ponte  # noqa: E402

INTESTAZIONI = {"Host": "127.0.0.1:4273", "X-Ishtar-Local": "1"}
ATTESA = 1  # secondi: la connessione ferma si chiude prima nei test che nel pannello (30)


class RispostaFinta:
    def __init__(self, stato, corpo, tipo="application/json; charset=utf-8"):
        self.status, self._corpo, self.headers = stato, corpo, {"Content-Type": tipo}

    def read(self):
        return self._corpo

    def __enter__(self):
        return self

    def __exit__(self, *errore):
        return False


class ServerFinto:
    """Il server del pannello vero su una porta libera, con il server dei dati sostituito da una funzione."""

    def __init__(self):
        self.richieste = []
        self.risposta = lambda richiesta: RispostaFinta(200, b'{"ok":true}')
        self.connessioni = 0

    def urlopen(self, richiesta, timeout=None):
        self.richieste.append((richiesta.get_method(), richiesta.full_url, richiesta.data))
        esito = self.risposta(richiesta)
        if isinstance(esito, Exception):
            raise esito
        return esito

    def __enter__(self):
        finto = self

        class Gestore(pannello.Handler):
            timeout = ATTESA

            def setup(self):
                finto.connessioni += 1
                super().setup()

            def log_message(self, *argomenti):
                pass

        self._urlopen, self._token = ponte.urlopen, ponte.token
        ponte.urlopen, ponte.token = self.urlopen, lambda: "prova"
        self.server = pannello.ServerPannello(("127.0.0.1", 0), partial(Gestore, directory=str(pannello.ROOT)))
        self.porta = self.server.server_address[1]
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        return self

    def __exit__(self, *errore):
        self.server.shutdown()
        self.server.server_close()
        ponte.urlopen, ponte.token = self._urlopen, self._token
        return False

    def connessione(self):
        return HTTPConnection("127.0.0.1", self.porta, timeout=10)


def chiedi(conn, metodo, percorso, corpo=None, intestazioni=None):
    conn.request(metodo, percorso, body=corpo, headers={**INTESTAZIONI, **(intestazioni or {})})
    r = conn.getresponse()
    dati = r.read()
    return r, dati


class ServerPannello(unittest.TestCase):
    def test_stessa_connessione_per_file_rimandi_e_ponte(self):
        with ServerFinto() as s:
            conn = s.connessione()
            r, dati = chiedi(conn, "GET", "/ishtar-lab/index.html")
            self.assertEqual(r.status, 200)
            self.assertEqual(int(r.getheader("Content-Length")), len(dati))
            presa = conn.sock
            r, dati = chiedi(conn, "GET", "/")
            self.assertEqual((r.status, r.getheader("Location"), r.getheader("Content-Length"), dati), (302, "/ishtar-lab/#/home", "0", b""))
            r, _ = chiedi(conn, "GET", "/lumelle/#/products")
            self.assertEqual((r.status, r.getheader("Content-Length")), (302, "0"))
            r, _ = chiedi(conn, "GET", "/connettori?esito=ok")
            self.assertEqual((r.status, r.getheader("Location"), r.getheader("Content-Length")), (302, "/ishtar-lab/#/apps?esito=ok", "0"))
            r, dati = chiedi(conn, "GET", "/api/m/clienti")
            self.assertEqual((r.status, dati, int(r.getheader("Content-Length"))), (200, b'{"ok":true}', len(dati)))
            self.assertIs(conn.sock, presa, "le cinque richieste devono passare dalla stessa connessione")
            self.assertEqual(s.connessioni, 1)
            self.assertEqual(s.richieste[-1][:2], ("GET", ponte.API + "/admin/clienti"))
            conn.close()

    def test_errori_del_server_dei_dati_con_lunghezza(self):
        with ServerFinto() as s:
            conn = s.connessione()
            s.risposta = lambda richiesta: HTTPError(richiesta.full_url, 412, "cambiato", {}, io.BytesIO(b'{"message":"cambiato altrove"}'))
            r, dati = chiedi(conn, "POST", "/api/catalogo", corpo=b'{"modifica":{}}', intestazioni={"Content-Type": "application/json"})
            self.assertEqual((r.status, json.loads(dati), int(r.getheader("Content-Length"))), (412, {"message": "cambiato altrove"}, len(dati)))
            # Ticket 10a dei piani: il pannello riconosce «chi si è tolto» dal codice del rifiuto, che deve arrivare com'è.
            rifiuto = b'{"code":"consenso_tolto","type":"not_allowed","message":"This address asked to stop marketing emails"}'
            s.risposta = lambda richiesta: HTTPError(richiesta.full_url, 400, "rifiutato", {}, io.BytesIO(rifiuto))
            r, dati = chiedi(conn, "POST", "/api/m/clienti/cus_1", corpo=b'{"newsletter":true}', intestazioni={"Content-Type": "application/json"})
            self.assertEqual((r.status, json.loads(dati)), (400, json.loads(rifiuto)))
            s.risposta = lambda richiesta: URLError("spento")
            r, dati = chiedi(conn, "GET", "/api/m/ordini")
            self.assertEqual(r.status, 503)
            self.assertEqual(int(r.getheader("Content-Length")), len(dati))
            self.assertIn("non disponibile", json.loads(dati)["message"])
            self.assertEqual(s.connessioni, 1, "un errore del server dei dati non chiude la connessione")
            conn.close()

    @unittest.skipUnless(hasattr(pannello, "indirizzo_canonico"), "il rimando da localhost c'è solo nel ramo GitHub")
    def test_rimando_da_localhost_con_lunghezza(self):
        with ServerFinto() as s:
            conn = s.connessione()
            r, dati = chiedi(conn, "GET", "/ishtar-lab/", intestazioni={"Host": f"localhost:{pannello.PORT}"})
            self.assertEqual((r.status, r.getheader("Location"), r.getheader("Content-Length"), dati),
                             (302, f"http://127.0.0.1:{pannello.PORT}/ishtar-lab/", "0", b""))
            presa = conn.sock
            r, _ = chiedi(conn, "GET", "/ishtar-lab/index.html")
            self.assertEqual(r.status, 200)
            self.assertIs(conn.sock, presa, "dopo il rimando la connessione resta aperta")
            conn.close()

    def test_rifiuti_chiudono_la_connessione(self):
        with ServerFinto() as s:
            conn = s.connessione()
            r, _ = chiedi(conn, "GET", "/api/m/inesistente")
            self.assertEqual((r.status, r.getheader("Connection")), (404, "close"))
            r, _ = chiedi(conn, "GET", "/api/m/clienti")  # http.client riapre da solo
            self.assertEqual(r.status, 200)
            self.assertEqual(s.connessioni, 2)
            conn.close()

    def test_corpo_troppo_grande_rifiutato_prima_di_leggerlo(self):
        with ServerFinto() as s:
            presa = socket.create_connection(("127.0.0.1", s.porta), timeout=10)
            presa.sendall(b"POST /api/catalogo HTTP/1.1\r\nHost: 127.0.0.1:4273\r\nX-Ishtar-Local: 1\r\nContent-Type: application/json\r\n"
                          b"Content-Length: 50000000\r\n\r\n{\"inizio\":")  # 50 MB: sopra ogni limite del ponte (anche i 25 MB del catalogo nel ramo)
            ricevuto = b""
            while True:
                pezzo = presa.recv(65536)
                if not pezzo:
                    break
                ricevuto += pezzo
            presa.close()
            testa = ricevuto.split(b"\r\n\r\n", 1)[0].decode()
            self.assertTrue(testa.startswith("HTTP/1.1 413"), testa)
            self.assertIn("Connection: close", testa)
            self.assertEqual(s.richieste, [], "nulla arriva al server dei dati")

    def test_connessione_ferma_poi_una_scrittura_arriva_una_volta(self):
        with ServerFinto() as s:
            conn = s.connessione()
            r, _ = chiedi(conn, "GET", "/api/m/clienti")
            self.assertEqual(r.status, 200)
            time.sleep(ATTESA + 1)  # il server chiude la connessione ferma
            corpo = b'{"nome":"Prova"}'
            scritte = lambda: [x for x in s.richieste if x[0] == "POST"]
            try:
                r, _ = chiedi(conn, "POST", "/api/m/clienti", corpo=corpo, intestazioni={"Content-Type": "application/json"})
                riuscita = r.status
            except (ConnectionError, OSError):
                # Come fa il browser: la richiesta mandata su una connessione già chiusa non è arrivata, si rimanda.
                self.assertEqual(scritte(), [], "sulla connessione chiusa non deve arrivare nulla")
                conn.close()
                conn = s.connessione()
                r, _ = chiedi(conn, "POST", "/api/m/clienti", corpo=corpo, intestazioni={"Content-Type": "application/json"})
                riuscita = r.status
            self.assertEqual(riuscita, 200)
            self.assertEqual(scritte(), [("POST", ponte.API + "/admin/clienti", corpo)])
            conn.close()


if __name__ == "__main__":
    unittest.main()
