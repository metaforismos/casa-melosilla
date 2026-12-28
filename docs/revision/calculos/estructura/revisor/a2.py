from mio import *
import itertools, time, sys; t0 = time.time()
TE = ['F1', 'F2', 'F4', 'F5', 'A2', 'A3', 'A5', 'P5']; NU = ['n8', 'n9', 'n10', 'n11b']
c = Casa().casos().preparar(list(BAY) + list(MUR))
KG = {q: 0 for q in list(BAY) + list(MUR)}
for q, i, j, L in c.rod: KG[q] += L          # metros de barra por pieza
kgm = lambda d: math.pi * (d / 1000)**2 / 4 * 7850
PK = {'n8': 8.59 * 3.3, 'n9': 8.59 * 3.3, 'n11b': 11.73 * 3.0, 'n11': 11.73 * 3.35, 'n12': 8.59 * 3.0}
def costo(d):
    kg = 2.9; z = 0; n = 0
    for q, m in d.items():
        kg += KG[q] * (kgm(m) - (kgm(16) if q[0] == 'c' else 0))
        if q[0] != 'c': n += 1; kg += PK.get(q, 0) * 1.02; z += q in PK
    return kg, ((kg + 10 * n) * 5500 + 170e3 * z) / 1e6
def cumple(r, m=1.0): return max(r['cm'].values()) <= .002 * m and max(r['ex'].values()) <= .001 * m and max(v[0] for v in r['N'].values()) <= 1
def di(te=TE, nu=NU, dv=20, dt=16, **esp):
    d = {f'c{k}': dv for k in range(1, 8)}; d.update({q: dt for q in te}); d.update({q: {'n8': 25, 'n9': 25, 'n11b': 25}.get(q, 20) for q in nu}); d.update(esp); return d
def muestra(nm, d):
    r = c.probar(d); k, p = costo(d); print(f"{nm:44s} {'CUMPLE ' if cumple(r) else 'no     '} +{k:.0f} kg ${p:.2f} M | {linea(r)}"); return r
if __name__ == '__main__':
    print('n rods', len(c.rod), 'peso', round(c.P, 1)); r = muestra('Solución «lateral»', di())
    print({q: (round(100 * v[0]), round(v[1])) for q, v in r['N'].items()})
    print('--- sacar una'); 
    for q in TE + NU + ['c2', 'c3']: d = di(); d.pop(q); muestra('sin ' + q, d)
    print('--- adelgazar')
    muestra('las 7 en Ø16', di(dv=16)); muestra('las 7 en Ø16, menos c5 c6 c7 Ø20', di(dv=16, c5=20, c6=20, c7=20)); muestra('las 7 en Ø16, c6 c7 Ø20', di(dv=16, c6=20, c7=20))
    muestra('techo Ø12', di(dt=12)); muestra('n8 n9 Ø20', di(n8=20, n9=20)); muestra('7 en Ø16, techo Ø12', di(dv=16, dt=12))
    print(round(time.time() - t0, 1), 's')
