"""Búsqueda (4 minutos): qué paños del techo se pueden sacar sin pasarse de los límites. Orden al azar, 24 vueltas."""
from variantes import *
import random
random.seed(3)
opc = [k for k in BAHIAS if k not in ('P1', 'P4', 'P5')] + ['P5', 'n13', 'n14']
def prueba(s):
    c = arma([k for k in s if k in BAHIAS], ['n8', 'n9', 'n10', 'n11b'] + [k for k in s if k not in BAHIAS], dv='Ø20', dm='Ø20', esp={'n11b': 'Ø25', 'n8': 'Ø25', 'n9': 'Ø25'})
    r = evalua(c, verbo=False); p = r['peor']
    ok = max(p['x','cm'][0], p['y','cm'][0]) <= .002 and max(p['x','max'][0], p['y','max'][0]) <= .003 and max(p['x','exc'], p['y','exc']) <= .001 and r['R'][0] <= .65
    return ok, costo(c), p, r
vistos = {}
for v in range(24):
    s = list(opc); o = list(opc); random.shuffle(o)
    for k in o:
        t = tuple(x for x in s if x != k)
        if t not in vistos: vistos[t] = prueba(t)
        if vistos[t][0]: s = list(t)
buenos = sorted((v[1], k) for k, v in vistos.items() if v[0])[:8]
for c, k in buenos:
    p = vistos[k][2]; print(f"${c/1e6:.2f}M  {' '.join(k)}  x {1000*p['x','cm'][0]:.2f}/{1000*p['x','max'][0]:.2f} y {1000*p['y','cm'][0]:.2f}/{1000*p['y','max'][0]:.2f} {p['y','max'][1]} exc {1000*p['x','exc']:.2f}/{1000*p['y','exc']:.2f} R {vistos[k][3]['R'][0]:.2f}")
