"""Búsqueda: cualquier juego de 5 a 7 paños de techo de los 15, con las cruces de muro en Ø16 o Ø20 y sacando cruces nuevas. Lista lo más barato que cumple."""
from a2 import *
import sys
modo = sys.argv[1]; sal = []; t0 = time.time(); n = 0
muros = {'A': (NU, dict(dv=16)), 'B': (['n8', 'n10', 'n11b'], dict(dv=20)), 'C': (['n9', 'n10', 'n11b'], dict(dv=20)), 'D': (['n8', 'n9', 'n11b'], dict(dv=16)), 'E': (['n8', 'n9', 'n10'], dict(dv=20))}[modo]
rng = {'A': (5, 6, 7), 'B': (8, ), 'C': (8, ), 'D': (6, 7), 'E': (7, )}[modo]
for k in rng:
    for te in itertools.combinations(BAY, k):
        if modo in 'AD' and time.time() - t0 > 52: break
        if not ({'A1', 'A2'} & set(te)) or not ({'A2', 'A3', 'A4'} & set(te)): continue
        d = di(te=te, nu=muros[0], **muros[1]); r = c.probar(d); n += 1
        if cumple(r): sal.append((costo(d)[1], te, d))
sal.sort(key=lambda t: t[0]); print(modo, n, 'probadas;', len(sal), 'cumplen;', round(time.time() - t0), 's')
for p, te, d in sal[:6]: muestra(' '.join(te), d)
