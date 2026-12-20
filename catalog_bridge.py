"""Ponte same-origin del solo pannello locale al backend isolato autenticato.
Le credenziali rimangono sul server. Nessun proxy aperto verso URL arbitrari.
"""
import json
import re
import threading
import time
from pathlib import Path
from urllib.parse import parse_qsl, unquote, urlencode, urlsplit
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

ROOT = Path(__file__).resolve().parent
API = "http://127.0.0.1:9273"
ORIGIN = "http://127.0.0.1:4273"
_lock = threading.Lock()
_token = ""
_until = 0

def env(path):
    return dict(line.strip().split("=", 1) for line in path.read_text(encoding="utf-8-sig").splitlines()
                if "=" in line and not line.lstrip().startswith("#"))

def credentials():
    config = env(ROOT / "backend/piattaforma/packages/api/.env")
    if config.get("ISHTAR_INSTANCE_ID") != "ishtar-lab-redx" or ":55730/ishtar_lab_redx" not in config.get("DATABASE_URL", ""):
        raise ValueError("Il backend non appartiene alla copia Ishtar Lab")
    return env(ROOT / "backend/.credenziali-locali.env")

def token():
    global _token, _until
    with _lock:
        if _token and time.time() < _until:
            return _token
        c = credentials()
        request = Request(API + "/auth/user/emailpass", data=json.dumps({"email": c["ADMIN_EMAIL"], "password": c["ADMIN_PASSWORD"]}).encode(), headers={"Content-Type":"application/json"})
        with urlopen(request, timeout=15) as response:
            _token = json.load(response)["token"]
        _until = time.time() + 1800
        return _token

# Moduli del pannello collegati alle API (/api/m/<percorso> -> /admin/<percorso>). L'elenco nasce dai file route.ts
# esistenti nei soli gruppi qui sotto e dai metodi che esportano: nessun percorso inventato, nessun proxy generico.
GRUPPI_MODULI = ("clienti", "sconti", "carte-regalo", "ingrosso", "team", "impostazioni", "avvisi", "registro",
                 "assistenza", "magazzino", "ordini", "cassa", "analisi", "marketing", "negozio-online", "evasioni",
                 "catalogo/collezioni", "permessi/me")
PARAMETRI_MODULI = {"q", "limit", "offset", "stato", "canale", "tipo", "azienda", "segmento", "periodo", "da", "a",
                    "fase", "ordine", "ordina", "citta", "gruppo", "tutte", "cliente", "giorni", "mese", "anno", "pagina", "filtro", "vista"}
_ROTTE_MODULI = None


def rotte_moduli():
    global _ROTTE_MODULI
    if _ROTTE_MODULI is None:
        base = ROOT / "backend/piattaforma/packages/api/src/api/admin"
        rotte = []
        for gruppo in GRUPPI_MODULI:
            for file in sorted((base / gruppo).rglob("route.ts")):
                relativo = file.parent.relative_to(base).as_posix()
                testo = file.read_text(encoding="utf-8")
                metodi = {m for m in ("GET", "POST", "DELETE") if re.search(r"export\s+(async\s+)?(function|const)\s+" + m + r"\b", testo)}
                if not metodi:
                    continue
                modello = "/".join(r"([A-Za-z0-9_-]{1,80})" if p.startswith("[") else re.escape(p) for p in relativo.split("/"))
                rotte.append((metodi, re.compile(modello), relativo))
        # I percorsi fissi prima di quelli con parametri: /ordini/bozze non deve finire in /ordini/[id].
        rotte.sort(key=lambda r: r[2].count("["))
        _ROTTE_MODULI = rotte
    return _ROTTE_MODULI


# Connettori: solo queste azioni, con questi metodi. «importa/<lotto>» applica un'anteprima già preparata.
AZIONI_CONNETTORI = {None: ("POST", "DELETE"), "test": ("POST",), "login": ("POST",), "collega": ("POST",),
                     "app": ("POST", "DELETE"), "importa": ("GET", "POST")}


def destinazione_connettori(path, method, con_query):
    """Percorso dell'API per una rotta connettori del pannello, oppure None. Niente query, id senza barre o punti."""
    if con_query:
        return None
    if path == "/api/connectors":
        return "/admin/connectors" if method == "GET" else None
    match = re.fullmatch(r"/api/connectors/([A-Za-z0-9_-]{1,160})(?:/(test|login|collega|app|importa)(?:/([A-Za-z0-9_-]{1,80}))?)?", path)
    if not match:
        return None
    connettore, azione, lotto = match.groups()
    if lotto is not None:
        return f"/admin/connectors/{connettore}/importa/{lotto}" if azione == "importa" and method == "POST" else None
    if method not in AZIONI_CONNETTORI[azione]:
        return None
    return f"/admin/connectors/{connettore}" + (f"/{azione}" if azione else "")


def destinazione_modulo(path, method, params):
    if not path.startswith("/api/m/"):
        return None
    resto = path[len("/api/m/"):]
    if ".." in resto or "//" in resto or "%" in resto:
        return None
    for metodi, modello, _ in rotte_moduli():
        if modello.fullmatch(resto) and method in metodi:
            if set(params) - PARAMETRI_MODULI or len(params) > 12 or any(len(v) > 200 for v in params.values()):
                raise ValueError("parametri")
            return "/admin/" + resto + ("?" + urlencode(params) if params else "")
    return None


def salva_stato_browser(handler):
    """Salva il JSON inviato dal pannello con data e ora; tiene le ultime 30 copie."""
    try:
        length = int(handler.headers.get("Content-Length", "0"))
    except ValueError:
        length = -1
    if not 0 < length <= 30 * 1024 * 1024 or not handler.headers.get("Content-Type", "").startswith("application/json"):
        handler.send_error(400, "Copia del browser non valida")
        return
    try:
        dati = json.loads(handler.rfile.read(length).decode("utf-8"))
        if not isinstance(dati, dict):
            raise ValueError
    except ValueError:
        handler.send_error(400, "Copia del browser non valida")
        return
    cartella = ROOT / "backup" / "browser"
    cartella.mkdir(parents=True, exist_ok=True)
    nome = time.strftime("stato-browser-%Y%m%d-%H%M%S.json")
    (cartella / nome).write_text(json.dumps(dati, ensure_ascii=False), encoding="utf-8")
    for vecchio in sorted(cartella.glob("stato-browser-*.json"))[:-30]:
        vecchio.unlink()
    handler.send_response(200)
    handler.send_header("Content-Type", "application/json")
    handler.end_headers()
    handler.wfile.write(json.dumps({"salvato": nome}).encode())


def handle(handler):
    if handler.headers.get("Host") != "127.0.0.1:4273" or handler.headers.get("Origin", ORIGIN) != ORIGIN or handler.headers.get("Sec-Fetch-Site", "same-origin") not in ("same-origin", "none"):
        handler.send_error(403, "Accesso solo dal pannello locale")
        return
    if handler.headers.get("X-Ishtar-Local") != "1":
        handler.send_error(403, "Aprire il catalogo dal pannello Ishtar Lab")
        return
    route = urlsplit(handler.path)
    path = route.path
    method = handler.command
    target = None
    query = parse_qsl(route.query, keep_blank_values=True, max_num_fields=8)
    params = dict(query)
    if len(params) != len(query):
        handler.send_error(400, "Parametri ripetuti non consentiti")
        return

    # Copia su disco dei dati salvati nel browser (lumelle:data e affini): resta in redx/backup/browser, fuori da Git.
    if path == "/api/backup/stato-browser" and method == "POST" and not route.query:
        salva_stato_browser(handler)
        return

    # Solo API CRM e connettori noti e con i metodi previsti. L'ID non può contenere slash o segmenti di percorso.
    identita = r"([A-Za-z0-9_-]{1,160})"
    if path == "/api/catalogo" and method in ("GET", "POST") and not route.query:
        target = "/admin/ishtar/catalogo"
    elif path == "/api/foto" and method == "POST" and not route.query:
        target = "/admin/uploads"
    elif path == "/api/conversazioni" and method == "GET":
        if set(params) - {"stato", "canale", "q", "limit", "offset"}:
            handler.send_error(400, "Filtro non consentito")
            return
        if params.get("stato", "aperte") not in ("aperte", "chiuse"):
            handler.send_error(400, "Stato non valido")
            return
        if params.get("canale", "") not in ("", "telegram", "email", "sito"):
            handler.send_error(400, "Canale non valido")
            return
        try:
            limit = int(params.get("limit", "50"))
            offset = int(params.get("offset", "0"))
        except ValueError:
            handler.send_error(400, "Paginazione non valida")
            return
        if not 1 <= limit <= 200 or not 0 <= offset <= 1000000 or len(params.get("q", "")) > 200:
            handler.send_error(400, "Filtro o paginazione fuori limite")
            return
        target = "/admin/conversazioni?" + urlencode(params)
    elif path == "/api/clienti" and method == "GET":
        if set(params) - {"q", "limit"} or len(params.get("q", "")) > 200:
            handler.send_error(400, "Ricerca non valida")
            return
        try:
            limit = int(params.get("limit", "8"))
        except ValueError:
            handler.send_error(400, "Limite non valido")
            return
        if not 1 <= limit <= 8:
            handler.send_error(400, "Limite fuori intervallo")
            return
        target = "/admin/clienti?" + urlencode(params)
    elif path == "/api/risposte-rapide" and method in ("GET", "POST") and not route.query:
        target = "/admin/risposte-rapide"
    elif path.startswith("/api/connectors"):
        target = destinazione_connettori(path, method, bool(route.query))
    else:
        match = re.fullmatch(r"/api/conversazioni/" + identita + r"(?:/(letta|messaggi|stato|cliente))?", path)
        if match:
            conversation_id, action = match.groups()
            if not route.query and ((action is None and method == "GET") or (action in ("letta", "messaggi", "stato", "cliente") and method == "POST")):
                target = "/admin/conversazioni/" + conversation_id + ("/" + action if action else "")
        else:
            match = re.fullmatch(r"/api/clienti/" + identita, path)
            if match and method == "GET" and not route.query:
                target = "/admin/clienti/" + match.group(1)
            else:
                match = re.fullmatch(r"/api/risposte-rapide/" + identita, path)
                if match and method in ("POST", "DELETE") and not route.query:
                    target = "/admin/risposte-rapide/" + match.group(1)

    if target is None:
        try:
            target = destinazione_modulo(path, method, params)
        except ValueError:
            handler.send_error(400, "Parametri non consentiti")
            return
    if target is None:
        handler.send_error(404)
        return
    try:
        length = int(handler.headers.get("Content-Length", "0"))
        limite = 25 * 1024 * 1024 if path == "/api/foto" else 1024 * 1024
        if length < 0 or length > limite:
            handler.send_error(413, "La richiesta supera il limite consentito")
            return
        body = handler.rfile.read(length) if method in ("POST", "PUT", "PATCH") else None
        content_type = handler.headers.get("Content-Type", "application/json")
        if path != "/api/foto" and method in ("POST", "PUT", "PATCH") and not content_type.startswith("application/json"):
            handler.send_error(415)
            return
        request = Request(API + target, data=body, method=method,
                          headers={"Authorization": "Bearer " + token(), "Content-Type": content_type})
        with urlopen(request, timeout=180) as response:
            payload = response.read()
            handler.send_response(response.status)
            handler.send_header("Content-Type", response.headers.get("Content-Type", "application/json; charset=utf-8"))
            handler.end_headers()
            handler.wfile.write(payload)
    except HTTPError as error:
        handler.send_response(error.code)
        handler.send_header("Content-Type", "application/json")
        handler.end_headers()
        handler.wfile.write(error.read())
    except (URLError, TimeoutError, OSError):
        handler.send_response(503)
        handler.send_header("Content-Type", "application/json")
        handler.end_headers()
        handler.wfile.write(json.dumps({"message":"Backend Ishtar Lab non disponibile. Avviare Avvia Ishtar Lab.cmd e riprovare."}).encode())
    except (ValueError, KeyError):
        handler.send_error(503, "Configurazione locale non valida")
