"""Anteprima locale della copia recuperata; nessuna dipendenza esterna."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import urlopen
import argparse
import threading
import webbrowser
from catalog_bridge import handle as handle_catalog

ROOT = Path(__file__).resolve().parent / "frontend"
HOST = "127.0.0.1"
PORT = 4273
URL = f"http://{HOST}:{PORT}/ishtar-lab/#/home"
IDENTIFIER = "redx-pannello-recuperato-2026-11-06"


def indirizzo_canonico(host, percorso):
    """Il ponte accetta solo l'host 127.0.0.1:4273: chi apre localhost:4273 viene reindirizzato lì."""
    if str(host).lower() == f"localhost:{PORT}":
        return f"http://{HOST}:{PORT}{percorso}"
    return None


class Handler(SimpleHTTPRequestHandler):
    # Ticket 07: in HTTP/1.0 ogni file apriva una connessione nuova (134 a ricarica) e Windows le teneva occupate per minuti
    # dopo la chiusura; con quattro prove insieme finivano e le pagine restavano ferme. In HTTP/1.1 il browser riusa poche
    # connessioni. Ogni risposta deve quindi dire la sua lunghezza (risposte del ponte, Content-Length: 0 nei 302) e una
    # connessione ferma da `timeout` secondi si chiude, così i thread non restano appesi.
    protocol_version = "HTTP/1.1"
    timeout = 30
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".css": "text/css",
        ".svg": "image/svg+xml",
        ".woff2": "font/woff2",
    }

    def end_headers(self):
        self.send_header("X-Redx-Recovery", IDENTIFIER)
        percorso = urlsplit(getattr(self, "path", "") or "").path
        # Le risposte del ponte portano i dati veri dei clienti: mai nella cache del browser, che resta su disco.
        self.send_header("Cache-Control", "no-store" if percorso.startswith("/api/") else "no-cache")
        # Nessun altro sito può mostrare il pannello in una cornice (clic nascosti su conversazioni, «Close», collegamenti).
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Content-Security-Policy", "frame-ancestors 'none'")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def log_error(self, format, *args):
        # Una connessione ferma che si chiude da sola non è un errore: niente riga nella finestra del server.
        if format.startswith("Request timed out"):
            return
        super().log_error(format, *args)

    def rimanda(self, destinazione):
        self.send_response(302)
        self.send_header("Location", destinazione)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self):
        canonico = indirizzo_canonico(self.headers.get("Host", ""), self.path)
        if canonico:
            self.rimanda(canonico)
            return
        if self.path.startswith("/api/"):
            handle_catalog(self)
            return
        path = urlsplit(self.path).path
        if path in ("/", "/ishtar-lab"):
            self.rimanda("/ishtar-lab/" + ("#/home" if path == "/" else ""))
            return
        if path == "/lumelle" or path.startswith("/lumelle/"):
            # Un Location senza frammento conserva #/products e gli altri bookmark.
            target = "/ishtar-lab" + self.path[len("/lumelle"):]
            if path == "/lumelle":
                parsed = urlsplit(self.path)
                target = "/ishtar-lab/" + ("?" + parsed.query if parsed.query else "")
            self.rimanda(target)
            return
        if path == "/connettori":
            query = urlsplit(self.path).query
            self.rimanda("/ishtar-lab/#/apps" + ("?" + query if query else ""))
            return
        super().do_GET()

    def do_POST(self):
        handle_catalog(self)

    def do_DELETE(self):
        # Solo il ponte: elimina una risposta rapida della casella; ogni altro indirizzo risponde 404 in JSON.
        handle_catalog(self)


class ServerPannello(ThreadingHTTPServer):
    """Il pannello chiede decine di moduli insieme all'apertura. Con la coda d'attesa predefinita (5) Windows rifiutava
    le connessioni in più (ERR_CONNECTION_REFUSED) e la pagina restava a metà, senza moduli (21/12/2026)."""
    request_queue_size = 128
    daemon_threads = True


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--open", action="store_true", help="Apre il browser")
    args = parser.parse_args()
    if not (ROOT / "ishtar-lab" / "index.html").is_file():
        raise SystemExit("Manca frontend/ishtar-lab/index.html: conservare la struttura delle cartelle.")
    try:
        server = ServerPannello((HOST, PORT), partial(Handler, directory=str(ROOT)))
    except OSError as error:
        try:
            with urlopen(f"http://{HOST}:{PORT}/ishtar-lab/", timeout=2) as response:
                existing = response.headers.get("X-Redx-Recovery") == IDENTIFIER
        except OSError:
            existing = False
        if existing:
            print(f"La copia del pannello è già aperta: {URL}")
            if args.open:
                webbrowser.open(URL)
            return
        raise SystemExit(f"Porta {PORT} non disponibile. Nessun processo è stato fermato. {error}")
    print(f"Pannello recuperato: {URL}", flush=True)
    print("Lascia aperta questa finestra. Per fermare questa copia premi Ctrl+C.", flush=True)
    if args.open:
        threading.Timer(0.5, webbrowser.open, args=(URL,)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
