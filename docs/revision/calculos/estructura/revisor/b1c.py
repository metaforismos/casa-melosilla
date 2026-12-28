from b1 import *
import b1
TR2 = [t for t in TR0 if t != [0, 4.48, 18, 4.48]] + [[0, 4.48, 10.8, 4.48]]
atras = [z['id'] for z in Z0 if z['y'] < 7]; fr = {z['id']: .9 for z in Z0 if z['y'] == 9}; la = {k: .8 for k in ('4.1_9', '8_9', '10.8_9', '14.1_9')}
def tramos(nm, Z, lim=.75 * FI12, **kw):
    A, up = envolvente(Z, nm, TR=TR2, ver=False, **kw); d = {}
    for (i, j, hx, L), m in zip(A.el, A.Mx):
        if m > lim: k = ('y=%g' if hx else 'x=%g') % A.X[i][1 if hx else 0]; e = 0 if hx else 1; v = d.setdefault(k, [99, 0, 0]); v[0] = min(v[0], A.X[i][e]); v[1] = max(v[1], A.X[j][e]); v[2] += L
    print(f"{nm:58s} Mu {A.Mx.max():.1f} ({A.Mx.max()/FI12*100:.0f} % Ø12, {A.Mx.max()/FI16*100:.0f} % Ø16) | sobre 3/4: {sum(v[2] for v in d.values()):.1f} m " + ' · '.join(f'{k} {v[0]:.1f}–{v[1]:.1f}' for k, v in d.items()) + (f" | despega {max(up.values()):.1f} mm {max(up, key=up.get)}" if up else ''))
P7 = zap(alto={**{z: .7 for z in atras}, **fr}, lado=la, hn=.7); PM = zap(alto={**{z: .7 for z in atras if z not in ('12.7_3.16', '10.8_3.16', '15.35_0', '18_0')}, **fr}, lado=la, hn=.7)
Pg = zap(alto={**{z: .7 for z in atras}, **fr, '18_3.16': 1.2, '8_4.48': 1.2, '4.1_4.48': 1.2, '18_0': 1.2}, lado=la, hn=1.2)
for nm, Z in (('todas atrás 0,70', P7), ('b fundacion', PM), ('n8 n9 n11b y 18_0 en 1,20', Pg)):
    for t, kw in (('aire', {}), ('apoyadas', dict(apoyo=KS, y_apoyo=6.7)), ('aire, peso 253', dict(esc=1.53)), ('apoyadas, peso 253', dict(esc=1.53, apoyo=KS, y_apoyo=6.7))): tramos(nm + ' · ' + t, Z, **kw)
b1.KS = KS * .4167
def con_ks(k):
    o = Fund.resolver
    Fund.resolver = lambda s, F, ks=KS * k: o(s, F, ks)
    tramos(f'todas atrás 0,70 · aire · suelo ×{k}', P7); Fund.resolver = o
for k in (.42, 3): con_ks(k)
# rigidez vertical real de cada pie de cruz (parrilla, 1 kN)
A = Fund(P7); A.resolver(A.carga([('permanente', 1)], 1, 1)); w0 = A.w.copy()
for ap in (0, KS):
    A = Fund(P7, apoyo=ap, y_apoyo=6.7); F0 = A.carga([('permanente', 1)], 1, 1); A.resolver(F0); w0 = A.w.copy(); o = {}
    for q in ('18_2.06', '18_3.16', '8_4.48', '5.3_4.48', '1.35_4.48', '4.1_4.48', '18_0', '15.35_0', '12.7_3.16'):
        x, y = map(float, q.split('_')); F = F0.copy(); i = A.pt[round(x, 3), round(y, 3)]; F[3 * i] += 5; A.resolver(F); o[q] = round(5 / (A.w[i] - w0[i]) / 1e3, 1)
    print('rigidez vertical por pie, MN/m', 'vigas apoyadas' if ap else 'vigas en el aire', o)
