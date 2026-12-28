"""Robustez de la solución y de dos versiones más baratas: peso 253 kN, R = 2, suelo que cede, y con más cruces donde falta."""
import mio
from a2 import *
class CasaS(Casa):
    pass
def con_suelo(kz):
    s = Casa(); q = [6 * i + 2 for k, i in s.id.items() if k[0] == 'B']; K = s.K.copy(); s.fijo = [d for d in s.fijo if d not in q]
    for d in q: K[d, d] += kz
    s.K = K; s.lib = np.setdiff1d(np.arange(s.n), s.fijo); s.Kr = K[np.ix_(s.lib, s.lib)] + 1e-7 * np.eye(len(s.lib)); return s
VER = {'lateral': di(), 'cruces 1-7 en Ø16': di(dv=16), 'c1-c5 Ø16, c6 c7 Ø20': di(dv=16, c6=20, c7=20), 'sin n9, F2F3F4 A2A3A5 P4P5': di(te=['F2', 'F3', 'F4', 'A2', 'A3', 'A5', 'P4', 'P5'], nu=['n8', 'n10', 'n11b']),
       'sin P5, 1-5 Ø16': di(te=['F1', 'F2', 'F4', 'F5', 'A2', 'A3', 'A5'], dv=16, c6=20, c7=20), 'lateral + n11 Ø20': di(nu=NU + ['n11'])}
esc = {'base': (None, .312), 'suelo C': (None, .252), 'P 253': (None, .312 * 1.53), 'R 2': (None, .468), 'cede 26 MN/m': (26e3, .312), 'cede 7,2 MN/m': (7.2e3, .312)}
for e, (kz, C) in esc.items():
    c_ = (con_suelo(kz) if kz else Casa()).casos(C=C).preparar(list(BAY) + list(MUR)); print('==', e)
    for v, d in VER.items(): r = c_.probar(d); print(f"  {v:30s} {'CUMPLE' if cumple(r) else 'no    '} ${costo(d)[1]:.2f} M | {linea(r)}")
