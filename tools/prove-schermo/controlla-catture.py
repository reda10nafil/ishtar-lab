"""Catture rotte (23/12/2026, ticket 13): a volte il browser senza finestra ripete gli stessi riquadri su tutta l'immagine.

Cerca in ogni PNG tre pezzi della pagina (60x24 px, non uniformi) ripetuti identici altrove e stampa i file da rifare.
Uso (dalla radice): python tools/prove-schermo/controlla-catture.py outputs/riferimento-t13/nostro [altre cartelle]
"""
import sys,pathlib,numpy as np
from PIL import Image
sys.stdout.reconfigure(encoding='utf8')
def ripetuta(f):
    a=np.asarray(Image.open(f).convert('RGB')).astype(np.uint32); g=(a[...,0]<<16)|(a[...,1]<<8)|a[...,2]
    H,W=g.shape; esiti=set()
    for (y,x) in ((20,40),(H//2,60),(110,W//3)):
        p=g[y:y+24,x:x+60]
        if p.shape!=(24,60) or len(np.unique(p))<60: continue
        c=np.argwhere(g[:H-24,:W-60]==p[0,0])
        for d in ((0,59),(23,0),(23,59),(12,30),(7,45)):
            if len(c): c=c[g[c[:,0]+d[0],c[:,1]+d[1]]==p[d]]
        for cy,cx in c:
            if (cy,cx)!=(y,x) and np.array_equal(g[cy:cy+24,cx:cx+60],p): esiti.add((int(cx-x),int(cy-y)))
    return esiti
n=0
for d in sys.argv[1:]:
    for f in sorted(pathlib.Path(d).rglob('*.png')):
        n+=1; e=ripetuta(f)
        if e: print(f.as_posix(),Image.open(f).size,sorted(e)[:4])
print('controllate',n)
