"""Ponte same-origin del solo pannello locale al backend isolato autenticato.
Le credenziali rimangono sul server. Nessun proxy aperto verso URL arbitrari.
"""
import json
import re
import threading
import time
from pathlib import Path
from urllib.parse import parse_qs, parse_qsl, urlencode, urlsplit
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

ROOT = Path(__file__).resolve().parent
API = "http://127.0.0.1:9273"
ORIGIN = "http://127.0.0.1:4273"
_lock = threading.Lock()
_token = ""
_until = 0

# Ticket 05 dei piani (IMP-06): una foto per richiesta, in JSON, controllata e registrata dal server; non più /admin/uploads.
CATALOGO = {"/api/catalogo": "/admin/ishtar/catalogo", "/api/foto": "/admin/ishtar/foto"}
_ID = "[0-9A-Za-z]{8,64}"
# Casella dei clienti (pagina Chats): metodi, percorso del pannello, destinazione nell'API, parametri ammessi.
# Gli id si riconoscono dal prefisso: un percorso con «..», caratteri codificati o un id di un altro tipo non passa.
CASELLA = [
    ({"GET"}, re.compile(r"/api/conversazioni"), "/admin/conversazioni", {"stato", "canale", "q", "limit", "offset"}),
    ({"GET"}, re.compile(rf"/api/conversazioni/(conv_{_ID})"), "/admin/conversazioni/{0}", set()),
    ({"POST"}, re.compile(rf"/api/conversazioni/(conv_{_ID})/(messaggi|stato|letta|cliente)"), "/admin/conversazioni/{0}/{1}", set()),
    ({"GET", "POST"}, re.compile(r"/api/risposte-rapide"), "/admin/risposte-rapide", set()),
    ({"POST", "DELETE"}, re.compile(rf"/api/risposte-rapide/(rrap_{_ID})"), "/admin/risposte-rapide/{0}", set()),
    ({"GET"}, re.compile(r"/api/clienti"), "/admin/clienti", {"q", "limit"}),
    ({"GET"}, re.compile(rf"/api/clienti/(cus_{_ID})"), "/admin/clienti/{0}", set()),
]
LIMITE_CATALOGO = 25 * 1024 * 1024
LIMITE_FOTO = 15 * 1024 * 1024
LIMITE_CASELLA = 64 * 1024
LIMITE_MODULI = 1024 * 1024
NON_RICONOSCIUTO = "Indirizzo del ponte non riconosciuto"


class Rifiuto(Exception):
    def __init__(self, codice, messaggio):
        super().__init__(messaggio)
        self.codice = codice


def instrada(metodo, indirizzo):
    """Destinazione nell'API e limite del corpo per un indirizzo previsto; Rifiuto per tutto il resto."""
    parti = urlsplit(indirizzo)
    if parti.path in CATALOGO:
        if parti.query or metodo not in ("GET", "POST") or (parti.path == "/api/foto" and metodo != "POST"):
            raise Rifiuto(404, NON_RICONOSCIUTO)
        return CATALOGO[parti.path], LIMITE_FOTO if parti.path == "/api/foto" else LIMITE_CATALOGO
    for metodi, modello, destinazione, ammessi in CASELLA:
        trovato = modello.fullmatch(parti.path)
        if not trovato:
            continue
        if metodo not in metodi or (parti.query and not ammessi):
            raise Rifiuto(404, NON_RICONOSCIUTO)
        # Parametri riletti e ricodificati: un «&» codificato resta dentro il suo valore, niente chiavi in più o ripetute.
        parametri = parse_qs(parti.query, keep_blank_values=True)
        if any(k not in ammessi or len(v) != 1 or len(v[0]) > 200 for k, v in parametri.items()):
            raise Rifiuto(400, "Parametro non ammesso dal ponte")
        query = urlencode({k: v[0] for k, v in parametri.items()})
        return destinazione.format(*trovato.groups()) + (f"?{query}" if query else ""), LIMITE_CASELLA
    if parti.path.startswith("/api/connectors"):
        destinazione = destinazione_connettori(parti.path, metodo, bool(parti.query))
        if destinazione:
            return destinazione, LIMITE_MODULI
        raise Rifiuto(404, NON_RICONOSCIUTO)
    if parti.path.startswith("/api/m/"):
        try:
            coppie = parse_qsl(parti.query, keep_blank_values=True, max_num_fields=12)
        except ValueError:
            raise Rifiuto(400, "Parametri non consentiti") from None
        parametri = dict(coppie)
        if len(parametri) != len(coppie):
            raise Rifiuto(400, "Parametri ripetuti non consentiti")
        try:
            destinazione = destinazione_modulo(parti.path, metodo, parametri)
        except ValueError:
            raise Rifiuto(400, "Parametri non consentiti") from None
        if destinazione:
            return destinazione, limite_richiesta(parti.path)
    raise Rifiuto(404, NON_RICONOSCIUTO)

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

def risposta_json(handler, codice, corpo, chiudi=False):
    # Solo ASCII (accenti come \u00e0): qualunque testo arrivato dal backend resta codificabile.
    dati = json.dumps(corpo).encode()
    handler.send_response(codice)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    handler.send_header("Content-Length", str(len(dati)))
    if chiudi:
        # Server in HTTP/1.1 (ticket 07): un corpo non letto resterebbe nella connessione e diventerebbe la richiesta dopo.
        handler.send_header("Connection", "close")
        handler.close_connection = True
    handler.end_headers()
    handler.wfile.write(dati)

def errore(handler, codice, messaggio, chiudi=False):
    """Errori del ponte sempre in JSON: il pannello mostra il motivo invece di un codice generico. `chiudi` quando il
    corpo della richiesta non è stato letto."""
    risposta_json(handler, codice, {"message": messaggio}, chiudi)

def dimentica_token():
    global _token, _until
    with _lock:
        _token, _until = "", 0

def inoltra(metodo, destinazione, corpo, tipo):
    request = Request(API + destinazione, data=corpo, method=metodo,
                      headers={"Authorization": "Bearer " + token(), "Content-Type": tipo})
    with urlopen(request, timeout=180) as response:
        return response.status, response.read()

# Moduli del pannello collegati alle API (/api/m/<percorso> -> /admin/<percorso>). L'elenco nasce dai file route.ts
# esistenti nei soli gruppi qui sotto e dai metodi che esportano: nessun percorso inventato, nessun proxy generico.
GRUPPI_MODULI = ("clienti", "sconti", "carte-regalo", "ingrosso", "team", "impostazioni", "avvisi", "registro",
                 "assistenza", "magazzino", "ordini", "cassa", "analisi", "marketing", "negozio-online", "evasioni",
                 "catalogo/collezioni", "permessi/me", "recensioni", "spese", "fatture",
                 "ishtar/lotti", "ishtar/profili", "ishtar/foto", "ishtar/catalogo/esporta")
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


def limite_richiesta(path):
    """Byte ammessi nel corpo: 1 MB, tranne una foto di un prodotto e il file della ricevuta di una spesa (10 MB in base64)."""
    if path == "/api/foto":
        return LIMITE_FOTO
    if re.fullmatch(r"/api/m/spese/[A-Za-z0-9_-]{1,80}/ricevuta", path):
        return 15 * 1024 * 1024
    return 1024 * 1024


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


# Copie dei dati del browser (S01a dei salvataggi, 26/12/2026). Prima restavano solo le ultime 30: un giro di prove a schermo,
# con un profilo vuoto per prova, ne faceva una per profilo e in mezz'ora aveva fatto uscire tutte quelle dei giorni prima.
NOME_COPIA = re.compile(r"stato-browser-(\d{8})-(\d{6})\.json")


def da_tenere(nomi, ultime=30, giorni=30):
    """Nomi delle copie da tenere: le ultime `ultime` e la più recente di ognuno degli ultimi `giorni` giorni che hanno una
    copia. Giorni con una copia, non di calendario: dopo una lunga assenza un'ondata di copie in un giorno solo non cancella i
    giorni di prima. Il giorno si legge dal nome; un nome fuori schema non si cancella mai."""
    nomi = list(nomi)
    validi = sorted(n for n in nomi if NOME_COPIA.fullmatch(n))
    tieni = {n for n in nomi if not NOME_COPIA.fullmatch(n)}
    tieni.update(validi[-ultime:] if ultime > 0 else [])
    ultima_del_giorno = {}
    for n in validi:  # in ordine: resta l'ultima di ogni giorno
        ultima_del_giorno[NOME_COPIA.fullmatch(n).group(1)] = n
    tieni.update(ultima_del_giorno[g] for g in (sorted(ultima_del_giorno)[-giorni:] if giorni > 0 else []))
    return tieni


def salva_stato_browser(handler):
    """Salva il JSON inviato dal pannello con data e ora; tiene le copie scelte da `da_tenere`."""
    try:
        length = int(handler.headers.get("Content-Length", "0"))
    except ValueError:
        length = -1
    if not 0 < length <= 30 * 1024 * 1024 or not handler.headers.get("Content-Type", "").startswith("application/json"):
        errore(handler, 400, "Copia del browser non valida", chiudi=True)
        return
    try:
        dati = json.loads(handler.rfile.read(length).decode("utf-8"))
        if not isinstance(dati, dict):
            raise ValueError
    except ValueError:
        errore(handler, 400, "Copia del browser non valida")
        return
    cartella = ROOT / "backup" / "browser"
    cartella.mkdir(parents=True, exist_ok=True)
    nome = time.strftime("stato-browser-%Y%m%d-%H%M%S.json")
    (cartella / nome).write_text(json.dumps(dati, ensure_ascii=False), encoding="utf-8")
    presenti = [p.name for p in cartella.glob("stato-browser-*.json")]
    tieni = da_tenere(presenti)
    for vecchio in presenti:
        if vecchio not in tieni:
            (cartella / vecchio).unlink()
    risposta_json(handler, 200, {"salvato": nome})


def handle(handler):
    if handler.headers.get("Host") != "127.0.0.1:4273" or handler.headers.get("Origin", ORIGIN) != ORIGIN or handler.headers.get("Sec-Fetch-Site", "same-origin") not in ("same-origin", "none"):
        errore(handler, 403, "Accesso solo dal pannello locale", chiudi=True)
        return
    if handler.headers.get("X-Ishtar-Local") != "1":
        errore(handler, 403, "Aprire il catalogo dal pannello Ishtar Lab", chiudi=True)
        return
    route = urlsplit(handler.path)
    # Copia su disco dei dati salvati nel browser (lumelle:data e affini): resta in redx/backup/browser, fuori da Git.
    if route.path == "/api/backup/stato-browser" and handler.command == "POST" and not route.query:
        salva_stato_browser(handler)
        return
    try:
        destinazione, limite = instrada(handler.command, handler.path)
    except Rifiuto as rifiuto:
        errore(handler, rifiuto.codice, str(rifiuto), chiudi=True)
        return
    letto = False
    try:
        length = int(handler.headers.get("Content-Length", "0"))
        if length < 0 or length > limite:
            errore(handler, 413, "Il caricamento supera 25 MB" if limite == LIMITE_CATALOGO else "Il caricamento supera 15 MB" if limite == LIMITE_FOTO else "Richiesta troppo grande per il ponte", chiudi=True)
            return
        # Anche un corpo che non serve si legge: in HTTP/1.1 resterebbe nella connessione.
        body = handler.rfile.read(length)
        letto = True
        if handler.command != "POST":
            body = None
        content_type = handler.headers.get("Content-Type", "application/json")
        if handler.command == "POST" and not content_type.startswith("application/json"):
            errore(handler, 415, "Il catalogo accetta solo dati JSON" if destinazione == CATALOGO["/api/catalogo"]
                   else "La casella accetta solo dati JSON" if limite == LIMITE_CASELLA else "Il ponte accetta solo dati JSON")
            return
        try:
            stato, payload = inoltra(handler.command, destinazione, body, content_type)
        except HTTPError as scaduto:
            # Accesso scaduto o revocato: si rinnova il token una sola volta e si ripete la richiesta (le risposte della
            # casella hanno un id: ripetute non partono due volte).
            if scaduto.code != 401:
                raise
            dimentica_token()
            stato, payload = inoltra(handler.command, destinazione, body, content_type)
        handler.send_response(stato)
        handler.send_header("Content-Type", "application/json; charset=utf-8")
        handler.send_header("Content-Length", str(len(payload)))
        handler.end_headers()
        handler.wfile.write(payload)
    except HTTPError as error:
        dati = error.read()
        try:
            corpo = json.loads(dati or b"{}")
            if not isinstance(corpo, dict) or not corpo.get("message"):
                raise ValueError
        except ValueError:
            corpo = {"message": f"Il backend ha risposto con l'errore {error.code}"}
        risposta_json(handler, error.code, corpo)
    except (URLError, TimeoutError, OSError):
        errore(handler, 503, "Backend Ishtar Lab non disponibile. Avviare Ishtar Lab (Avvia Ishtar Lab.bat su Windows, ./avvia-ishtar-lab.sh su Linux/macOS) e riprovare.", chiudi=not letto)
    except (ValueError, KeyError):
        errore(handler, 503, "Configurazione locale non valida", chiudi=not letto)
