"""Mette accanto la stessa schermata in italiano e in inglese (fase 2 del rifacimento, lingue, 21/12/2026).
Uso, dalla radice di redx:  python tools/prove-schermo/affianca-lingue.py
Legge outputs/riferimento-fase2/foto/{it,en}/<pagina>-<w>.png e scrive outputs/riferimento-fase2/confronto/<pagina>-<w>.png
(a sinistra italiano, a destra inglese). Le schermate da 1920 si rimpiccioliscono a metà per restare leggibili in chat."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

RADICE = Path(__file__).resolve().parents[2]
FOTO = RADICE / 'outputs' / 'riferimento-fase2' / 'foto'
FUORI = RADICE / 'outputs' / 'riferimento-fase2' / 'confronto'
FASCIA, SPAZIO = 44, 24


def carattere(dimensione):
    for nome in ('segoeui.ttf', 'arial.ttf'):
        try:
            return ImageFont.truetype(nome, dimensione)
        except OSError:
            continue
    return ImageFont.load_default()


def affianca(nome):
    a, b = FOTO / 'it' / nome, FOTO / 'en' / nome
    if not (a.exists() and b.exists()):
        return None
    sx, dx = Image.open(a).convert('RGB'), Image.open(b).convert('RGB')
    if sx.width >= 1900:
        sx = sx.resize((sx.width // 2, sx.height // 2), Image.LANCZOS)
        dx = dx.resize((dx.width // 2, dx.height // 2), Image.LANCZOS)
    w, h = sx.width + SPAZIO + dx.width, FASCIA + max(sx.height, dx.height)
    tela = Image.new('RGB', (w, h), (24, 18, 22))
    tela.paste(sx, (0, FASCIA))
    tela.paste(dx, (sx.width + SPAZIO, FASCIA))
    d = ImageDraw.Draw(tela)
    f = carattere(22)
    d.text((12, 10), f'Italiano · {nome[:-4]}', fill=(240, 230, 235), font=f)
    d.text((sx.width + SPAZIO + 12, 10), f'English · {nome[:-4]}', fill=(240, 230, 235), font=f)
    FUORI.mkdir(parents=True, exist_ok=True)
    p = FUORI / nome
    tela.save(p, optimize=True)
    return p


if __name__ == '__main__':
    fatti = [affianca(p.name) for p in sorted((FOTO / 'it').glob('*.png'))]
    print(len([x for x in fatti if x]), 'confronti in', FUORI)
