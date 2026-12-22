"""Affianca le catture del riferimento e di Ishtar Lab alla stessa larghezza (fase 1 del rifacimento, 21/12/2026).
Uso, dalla radice di redx:  python tools/prove-schermo/affianca.py
Legge outputs/riferimento-accertamenti/riferimento/<pagina>-<w>.png e outputs/riferimento-fase1/nostro/<pagina>-<w>.png,
scrive outputs/riferimento-fase1/confronto/<pagina>-<w>.png (a sinistra il riferimento, a destra Ishtar Lab)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

RADICE = Path(__file__).resolve().parents[2]
RIF = RADICE / 'outputs' / 'riferimento-accertamenti' / 'riferimento'
NOSTRO = RADICE / 'outputs' / 'riferimento-fase1' / 'nostro'
FUORI = RADICE / 'outputs' / 'riferimento-fase1' / 'confronto'
PAGINE = ['finances', 'invoices', 'ordini-packing']
LARGHEZZE = [1280, 1440, 1920, 820, 390]
FASCIA, SPAZIO = 44, 24


def carattere(dimensione):
    for nome in ('segoeui.ttf', 'arial.ttf'):
        try:
            return ImageFont.truetype(nome, dimensione)
        except OSError:
            continue
    return ImageFont.load_default()


def affianca(pagina, w):
    a, b = RIF / f'{pagina}-{w}.png', NOSTRO / f'{pagina}-{w}.png'
    if not (a.exists() and b.exists()):
        return None
    sx, dx = Image.open(a).convert('RGB'), Image.open(b).convert('RGB')
    alto = max(sx.height, dx.height)
    tela = Image.new('RGB', (sx.width + SPAZIO + dx.width, alto + FASCIA), (24, 20, 24))
    tela.paste(sx, (0, FASCIA))
    tela.paste(dx, (sx.width + SPAZIO, FASCIA))
    d = ImageDraw.Draw(tela)
    f = carattere(22 if w > 500 else 16)
    d.text((12, 10), f'Riferimento · {w}px', fill=(235, 230, 235), font=f)
    d.text((sx.width + SPAZIO + 12, 10), f'Ishtar Lab · {w}px', fill=(255, 150, 190), font=f)
    FUORI.mkdir(parents=True, exist_ok=True)
    uscita = FUORI / f'{pagina}-{w}.png'
    tela.save(uscita, optimize=True)
    return uscita


if __name__ == '__main__':
    # Facoltativi (21/12 sera): --nostro <cartella> --fuori <cartella> --pagine a,b per altri giri (es. le board).
    # Ticket 10: --rif <cartella> per catture del riferimento in un'altra cartella, --larghezze 1920,1440,... per altre misure.
    import argparse
    a = argparse.ArgumentParser()
    a.add_argument('--nostro'); a.add_argument('--fuori'); a.add_argument('--pagine'); a.add_argument('--rif'); a.add_argument('--larghezze')
    arg = a.parse_args()
    if arg.rif:
        RIF = RADICE / arg.rif
    if arg.larghezze:
        LARGHEZZE = [int(x) for x in arg.larghezze.split(',')]
    if arg.nostro:
        NOSTRO = RADICE / arg.nostro
    if arg.fuori:
        FUORI = RADICE / arg.fuori
    if arg.pagine:
        PAGINE = arg.pagine.split(',')
    for p in PAGINE:
        for w in LARGHEZZE:
            u = affianca(p, w)
            print(u.relative_to(RADICE) if u else f'manca {p}-{w}')
