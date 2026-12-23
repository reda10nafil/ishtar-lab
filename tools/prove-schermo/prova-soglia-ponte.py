"""Punto di riordino dal vivo, attraverso il ponte (ticket 17, 23/12/2026). Uso, dalla radice: python tools/prove-schermo/prova-soglia-ponte.py
Senza argomenti non cambia nessun dato: valore già presente (200), partenza sbagliata (412), numero negativo (400).
Con --scrivi cambia 5 -> 6 su un prodotto segnato «(demo)», rilegge catalogo e magazzino, poi toglie la soglia propria e
controlla che tutto sia come prima. Ogni chiamata lascia una voce nel registro delle attività: tre, cinque con --scrivi."""
import json, sys, urllib.error, urllib.request

BASE, SKU = 'http://127.0.0.1:4273', 'VIS-001-2024'
INTESTAZIONI = {'X-Ishtar-Local': '1', 'Content-Type': 'application/json', 'Origin': BASE}


def chiama(via, corpo=None):
    r = urllib.request.Request(BASE + via, data=json.dumps(corpo).encode() if corpo is not None else None, headers=INTESTAZIONI)
    try:
        with urllib.request.urlopen(r, timeout=60) as x:
            return x.status, json.load(x)
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b'{}')


def prodotto():
    return next(p for p in chiama('/api/catalogo')[1]['products'] if p['sku'] == SKU)


def riga():
    return next(r for r in chiama('/api/m/magazzino?limit=200')[1]['righe'] if r['sku'] == SKU)


def modifica(p, prima, dopo):
    return chiama('/api/catalogo', {'modifica': {'id': p['id'], 'sku': SKU, 'campi': {'reorder': {'prima': prima, 'dopo': dopo}}, 'movimenti': []}})


def controlla(nome, vero):
    print('ok ' if vero else 'NO ', nome)
    return bool(vero)


p0, r0 = prodotto(), riga()
if '(demo)' not in p0['name']:
    sys.exit('Il prodotto della prova non è segnato «(demo)»: mi fermo.')
n, esiti = p0['reorder'], []
esiti.append(controlla('valore già presente: 200 e niente da scrivere', modifica(p0, [n], n)[0] == 200))
esiti.append(controlla('partenza sbagliata: 412', modifica(p0, [n + 90], n + 2)[0] == 412))
esiti.append(controlla('numero negativo: 400', modifica(p0, [n], -1)[0] == 400))
if '--scrivi' in sys.argv:
    if r0['origine_soglia'] != 'predefinita':
        sys.exit('Il prodotto ha già una soglia propria: non la tocco.')
    try:
        esiti.append(controlla('scrittura: 200', modifica(p0, [n], n + 1)[0] == 200))
        p1, r1 = prodotto(), riga()
        esiti.append(controlla('riletto in catalogo e magazzino', p1['reorder'] == r1['soglia'] == n + 1 and r1['origine_soglia'] == 'articolo'))
    finally:
        chiama(f"/api/m/magazzino/articoli/{r0['articolo_id']}/soglia", {'soglia': None})
esiti.append(controlla('alla fine tutto come prima', prodotto() == p0 and riga() == r0))
sys.exit(0 if all(esiti) else 1)
