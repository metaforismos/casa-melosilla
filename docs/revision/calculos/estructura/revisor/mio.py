"""Marco espacial propio del revisor, escrito desde cero (no importa marco3d ni comun).
Metodo: deformaciones basicas (axial, torsion y giros de punta respecto de la cuerda) con resortes de punta sumados en FLEXIBILIDAD.
Las barras de cruz NO van en la rigidez: se resuelven aparte por fuerzas (S·N = d), solo a traccion. Asi probar combinaciones de cruces es barato."""
import json, math
import numpy as np
EXP = json.load(open('/Users/andresjohnson/proyectos/casa-melosilla/docs/revision/calculos/estructura/expediente.json'))
E, G = 2e8, 7.7e7
# propiedades nominales de normas.md §6 (esquina redonda) × 0,93: A cm2, Ix, Iy cm4 (x = lado alto), J aprox.
T = {'100x100x4': (14.95, 226, 226, 361), '75x75x4': (10.95, 90.2, 90.2, 146), '150x100x5': (23.36, 719, 384, 807), '200x100x4': (22.95, 1200, 411, 985), '150x50x3': (11.41, 299, 52.6, 150), '100x50x3': (8.41, 107, 36.1, 88)}
SEC = {k: tuple(v * .93 * s for v, s in zip(p, (1e-4, 1e-8, 1e-8, 1e-8))) for k, p in T.items()}
SEC['IPE 240'] = (39.1e-4, 3892e-8, 284e-8, 12.9e-8)
KGM = {'100x100x4': 11.73, '75x75x4': 8.59, '150x100x5': 18.3, '200x100x4': 18.0, '150x50x3': 8.96, '100x50x3': 6.6, 'IPE 240': 30.7}
POSTES = {'5.3_4.48': '75x75x4', '1.35_4.48': '75x75x4', '18_2.06': '100x100x4', '18_4.97': '100x100x4', '12.7_1.97': '75x75x4', '15.35_0': None}
BAY = dict(F1=(0, 4.1, 4.48, 9), F2=(4.1, 8, 4.48, 9), F3=(8, 10.8, 4.48, 9), F4=(10.8, 14.1, 4.48, 9), F5=(14.1, 18, 4.48, 9), A1=(0, 1.8, 0, 3.16), A2=(1.8, 4.1, 0, 3.16), A3=(4.1, 6.3, 0, 3.16),
           A4=(6.3, 9.2, 0, 3.16), A5=(9.2, 12.7, 0, 3.16), A6=(12.7, 14.1, 0, 3.16), A7=(14.1, 18, 0, 3.16), P1=(0, 4.1, 3.16, 4.48), P4=(10.8, 14.1, 3.16, 4.48), P5=(14.1, 18, 3.16, 4.48))
MUR = {'c1': ((0, 0), (0, 3.16)), 'c2': ((4.1, 0), (4.1, 3.16)), 'c3': ((4.1, 4.48), (4.1, 9)), 'c4': ((8, 4.48), (8, 9)), 'c5': ((10.8, 4.48), (10.8, 9)), 'c6': ((15.35, 0), (18, 0)), 'c7': ((10.8, 3.16), (12.7, 3.16)),
       'n8': ((5.3, 4.48), (8, 4.48)), 'n9': ((1.35, 4.48), (4.1, 4.48)), 'n10': ((9.2, 0), (9.2, 3.16)), 'n11': ((18, 4.97), (18, 5.94)), 'n11b': ((18, 2.06), (18, 3.16)), 'n12': ((12.7, 1.97), (12.7, 3.16)), 'n13': ((6.3, 0), (6.3, 3.16)), 'n14': ((1.8, 0), (1.8, 3.16))}
zt = lambda y: 2.66 + .12 * y
f = lambda v: f'{v:g}'

class Casa:
    def __init__(s, kbase=0., postes=tuple(POSTES), marco_pilar=1e9, dint6=False, G_plancha=0., k_muro=None, pdelta=0., principal_corta=True):
        N = {k: (v['x'], v['y'], v['z']) for k, v in EXP['nudos'].items()}
        B = [dict(t=b['tipo'], p=b['perfil'], i=b['i'], j=b['j'], g=b['pieza']) for b in EXP['barras'] if b['tipo'] != 'cruz']
        for q in postes:
            x, y = map(float, q.split('_')); t = 'T_' + q; N[t] = (x, y, zt(y))
            for b in B:
                a, c = N[b['i']], N[b['j']]
                enx = b['t'] == 'techo' and abs(a[1] - y) < 1e-3 and a[0] < x < c[0]; eny = b['t'] == 'marco' and abs(a[0] - x) < 1e-3 and a[1] < y < c[1]
                if enx or eny:
                    B.remove(b); r = b.get('r', 'ij' if b['t'] == 'techo' else '')
                    B += [dict(b, j=t, r=r.replace('j', '')), dict(b, i=t, r=r.replace('i', ''))]; break
            if q == '15.35_0': B.append(dict(t='pilar', p='100x100x4', i='D_15.35_0', j=t, g='alargue'))
            else: N['B_' + q] = (x, y, -.1); B.append(dict(t='pilar', p=POSTES[q], i='B_' + q, j=t, g='poste ' + q))
        s.N = N; s.B = B; s.id = {k: n for n, k in enumerate(N)}; s.X = np.array(list(N.values())); n = 6 * len(N); K = np.zeros((n, n)); s.el = []
        for b in B:
            i, j = s.id[b['i']], s.id[b['j']]; d = s.X[j] - s.X[i]; L = np.linalg.norm(d); e1 = d / L; A, Ix, Iy, J = SEC[b['p']]
            if abs(e1[2]) > .99: ev, eh = np.array([0, 1., 0]), np.array([1., 0, 0]); Iv, Ih = (Iy, Ix) if b['p'] == '150x100x5' else (Ix, Iy)   # Iv: se dobla en el plano y; Ih: en el plano x
            else: ev = np.array([0, 0, 1.]) - e1[2] * e1; ev /= np.linalg.norm(ev); eh = np.cross(ev, e1); Iv, Ih = Ix, Iy
            r = b.get('r', 'ij' if b['t'] in ('techo', 'amarre') else '')
            ki = 1e-6 if 'i' in r else 1e12; kj = 1e-6 if 'j' in r else 1e12
            if b['t'] == 'principal' and principal_corta:
                if abs(s.X[j][1] - 3.16) < .01: kj = 1e-6
                if abs(s.X[i][1] - 3.16) < .01: ki = 1e-6
            if b['t'] == 'pilar' and b['j'][0] == 'T' and marco_pilar < 1e9: kj = marco_pilar
            Bm = np.zeros((6, 12)); Bm[0, :3] = -e1; Bm[0, 6:9] = e1; Bm[1, 3:6] = -e1; Bm[1, 9:12] = e1
            for q, (e, ) in enumerate(((ev, ), (eh, ))):       # giro de punta respecto de la cuerda en cada plano
                th = np.cross(e1, e); 
                for p, o in ((0, 3), (1, 9)): Bm[2 + 2 * q + p, o:o + 3] = th; Bm[2 + 2 * q + p, :3] += e / L; Bm[2 + 2 * q + p, 6:9] -= e / L
            kb = np.zeros((6, 6)); kb[0, 0] = E * A / L; kb[1, 1] = G * J / L
            for q, I in enumerate((Iv, Ih)):
                F = L / (6 * E * I) * np.array([[2, -1], [-1, 2.]]) + np.diag([1 / ki, 1 / kj]); kb[2 + 2 * q:4 + 2 * q, 2 + 2 * q:4 + 2 * q] = np.linalg.inv(F)
            g = np.r_[6 * i:6 * i + 6, 6 * j:6 * j + 6]; K[np.ix_(g, g)] += Bm.T @ kb @ Bm; s.el.append((b, g, Bm, kb, L))
            if pdelta and b['t'] == 'pilar' and b['i'][0] == 'B':    # rigidez geometrica de cuerda (P-Δ), peso repartido por area
                P = pdelta * s.trib(b['j']); 
                for a in (0, 1): K[6 * j + a, 6 * j + a] -= P / L
        # plancha del techo: paneles de corte puros entre vigas de techo y marcos
        s.pl = []
        if G_plancha:
            ys = [0, 1.05, 2.11, 3.16, 4.48, 5.61, 6.74, 7.87, 9]
            for y0, y1 in zip(ys, ys[1:]):
                xs = [0, 4.1, 14.1, 18] if y0 == 3.16 else [0, 1.8, 4.1, 6.3, 9.2, 12.7, 14.1, 18] if y1 < 3.2 else [0, 4.1, 8, 10.8, 14.1, 18]
                for x0, x1 in zip(xs, xs[1:]):
                    c = ['T_%s_%s' % (f(x), f(y)) for x, y in ((x0, y0), (x1, y0), (x0, y1), (x1, y1))]
                    if any(q not in s.id for q in c): continue
                    a, h = x1 - x0, y1 - y0; g = np.zeros(n)
                    for q, sx, sy in zip(c, (-1, -1, 1, 1), (-1, 1, -1, 1)): g[6 * s.id[q]] += sx / (2 * h); g[6 * s.id[q] + 1] += sy / (2 * a)
                    K += G_plancha * a * h * np.outer(g, g); s.pl.append(((x0, x1, y0, y1), g))
        for (eje, c), k in (k_muro or {}).items():      # muros como resorte horizontal repartido en los nudos de su linea
            q = [m for m in N if m[0] == 'T' and abs(N[m][1 if eje == 'x' else 0] - c) < .01]
            for m in q: K[6 * s.id[m] + (eje == 'y'), 6 * s.id[m] + (eje == 'y')] += k / len(q)
        fijo = []
        for k, i in s.id.items():
            if k[0] == 'B':
                fijo += [6 * i, 6 * i + 1, 6 * i + 2, 6 * i + 5]
                K[6 * i + 3, 6 * i + 3] += kbase; K[6 * i + 4, 6 * i + 4] += kbase
        s.lib = np.setdiff1d(np.arange(n), fijo); s.K = K; s.n = n; s.fijo = fijo
        s.Kr = K[np.ix_(s.lib, s.lib)] + 1e-7 * np.eye(len(s.lib)); s.bars = {}
        s.masa()
    def trib(s, k):
        x, y, _ = s.N[k]; fila = sorted({v[0] for m, v in EXP_T if abs(v[1] - y) < .01}); i = fila.index(x) if x in fila else 0
        w = ((fila[i] - fila[i - 1]) / 2 if i else .1) + ((fila[i + 1] - fila[i]) / 2 if i + 1 < len(fila) else .1)
        ys = [0, 3.16, 4.48, 9]; j = min(range(4), key=lambda q: abs(ys[q] - y)); h = [1.68, 2.24, 2.92, 2.36][j]
        return w * h
    def masa(s, qt=.24, ceram=True):
        """Pesos al nivel del techo, linea por linea desde el expediente."""
        P = []
        for x in np.arange(0, 18.2, .2) + .1 - .1:
            for y in np.arange(0, 9.2, .2) + .1 - .1: P.append((x, y, qt * .04))
        for b in EXP['barras']:
            if b['tipo'] == 'cruz': continue
            a, c = s.N[b['i']], s.N[b['j']]; L = math.dist(a, c); w = KGM[b['perfil']] * L * 9.81e-3 * 1.1
            P.append((c[0], c[1], w / 2) if b['tipo'] == 'pilar' else ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, w))
        for m in EXP['muros']:
            (x0, y0), (x1, y1) = m['de'], m['a']; alto = m['altoEnDe'] / 2 + m['altoEnA'] / 2; fr = 1. if m['id'].startswith('sobre') else .5
            for t in (np.arange(40) + .5) / 40: P.append((x0 + t * (x1 - x0), y0 + t * (y1 - y0), m['pesoTotal'] * fr / 40))
        if ceram:
            for x0, x1 in ((1.8, 4.1), (4.1, 6.3), (9.2, 10.3)):
                for xa, ya, l in (((x0 + x1) / 2, 0, x1 - x0), ((x0 + x1) / 2, 3.16, x1 - x0), (x0, 1.58, 3.16), (x1, 1.58, 3.16)): P.append((xa, ya, l * 2.55 / 2 * .2))
        ys = [0, 1.05, 2.11, 3.16, 4.48, 5.61, 6.74, 7.87, 9]; fila = {y: sorted((v[0], k) for k, v in EXP_T if abs(v[1] - y) < .01) for y in ys}; W = {}
        for x, y, w in P:
            y = min(max(y, 0), 9); j = max(0, min(7, int(np.searchsorted(ys, y)) - 1)); v = (y - ys[j]) / (ys[j + 1] - ys[j])
            for yy, a in ((ys[j], 1 - v), (ys[j + 1], v)):
                xs = [q[0] for q in fila[yy]]; xx = min(max(x, 0), 18); i = max(0, min(len(xs) - 2, int(np.searchsorted(xs, xx)) - 1)); r = (xx - xs[i]) / (xs[i + 1] - xs[i])
                for q, c in ((i, 1 - r), (i + 1, r)): W[fila[yy][q][1]] = W.get(fila[yy][q][1], 0) + w * a * c
        s.W = W; s.P = sum(W.values()); s.cx = sum(w * s.N[k][0] for k, w in W.items()) / s.P; s.cy = sum(w * s.N[k][1] for k, w in W.items()) / s.P
    def casos(s, C=.312, ejes='xy', acc=(0, 1, -1), sig=(1, -1)):
        F, nm = [], []
        for e in ejes:
            c0, k, ex = (s.cy, 1, .9) if e == 'x' else (s.cx, 0, 1.8); I = sum(w * (s.N[q][k] - c0)**2 for q, w in s.W.items())
            for a in acc:
                for g in sig:
                    v = np.zeros(s.n)
                    for q, w in s.W.items(): v[6 * s.id[q] + (e == 'y')] = g * C * w * (1 + a * ex * s.P * (s.N[q][k] - c0) / I)
                    F.append(v); nm.append((e, g, a))
        s.F = np.array(F).T; s.nm = nm; return s
    def preparar(s, nombres):
        """Trabajos unitarios de todas las diagonales posibles."""
        s.rod = []; Bt = []
        for q in nombres:
            if q in BAY:
                x0, x1, y0, y1 = BAY[q]; t = lambda x, y: 'T_%s_%s' % (f(x), f(y)); par = ((t(x0, y0), t(x1, y1)), (t(x0, y1), t(x1, y0)))
            else:
                a, b = ['%s_%s' % (f(p[0]), f(p[1])) for p in MUR[q]]; alto = lambda z: ('T_' if 'T_' + z in s.id else 'D_') + z
                par = (('B_' + a, alto(b)), ('B_' + b, alto(a)))
            for i, j in par:
                i_, j_ = s.id[i], s.id[j]; d = s.X[j_] - s.X[i_]; L = np.linalg.norm(d); v = np.zeros(s.n); v[6 * i_:6 * i_ + 3] = -d / L; v[6 * j_:6 * j_ + 3] = d / L
                Bt.append(v); s.rod.append((q, i, j, L))
        s.Bt = np.array(Bt).T; X = np.linalg.solve(s.Kr, np.c_[s.Bt[s.lib], s.F[s.lib]]); m = len(s.rod)
        s.UB = np.zeros((s.n, m)); s.UB[s.lib] = X[:, :m]; s.U0 = np.zeros((s.n, s.F.shape[1])); s.U0[s.lib] = X[:, m:]
        s.S = s.Bt.T @ s.UB; s.d = s.Bt.T @ s.U0; s.LL = np.array([r[3] for r in s.rod]); s.quien = np.array([r[0] for r in s.rod])
        s.ti = np.array([s.id[k] for k in s.W]); s.th = np.array([s.N[k][2] + .1 for k in s.W]); s.tw = np.array(list(s.W.values())); s.tn = list(s.W)
        return s
    def probar(s, dia):
        """dia: {pieza: mm}. Devuelve derivas, usos y tirones, peor de todos los casos."""
        EA = np.array([E * math.pi * (dia.get(q, 0) / 1000)**2 / 4 for q in s.quien]); hay = np.flatnonzero(EA > 0); r = dict(cm={}, mx={}, ex={}, N={}, u={}); s.sol = {}
        for c, (e, g, a) in enumerate(s.nm):
            act = hay
            for _ in range(40):
                N = np.linalg.solve(s.S[np.ix_(act, act)] + np.diag(s.LL[act] / EA[act]), s.d[act, c]) if len(act) else np.zeros(0)
                al = s.d[hay, c] - s.S[np.ix_(hay, act)] @ N; nu = hay[al > 0]       # alargamiento de la diagonal, activa o floja
                if len(nu) == len(act) and (nu == act).all(): break
                act = nu
            N_ = np.zeros(len(s.quien)); N_[act] = N; u = s.U0[:, c] - s.UB[:, act] @ N; s.sol[e, g, a] = (N_, u)
            ut = u[6 * s.ti + (e == 'y')]; cm = abs((ut * s.tw).sum() / s.P) / ((s.th * s.tw).sum() / s.P); dr = np.abs(ut) / s.th; k = dr.argmax()
            if cm > r['cm'].get(e, 0): r['cm'][e] = cm
            if dr[k] > r['mx'].get(e, (0,))[0]: r['mx'][e] = (dr[k], s.tn[k], 1000 * ut[k])
            r['ex'][e] = max(r['ex'].get(e, 0), dr[k] - cm)
            for q, v in zip(s.quien, N_):
                if v > 0:
                    A = math.pi * (dia[q] / 1000)**2 / 4; us = v / min(.75 * 400e3 * A / 2, 250e3 * A / 1.67)
                    if us > r['N'].get(q, (0,))[0]: r['N'][q] = (us, v, e, g, a)
        return r
    def reac(s, e, g, a):
        """Reaccion en los pies (kN) = K·u + Bt·N − F."""
        N, u = s.sol[e, g, a]; R = s.K @ u + s.Bt @ N - s.F[:, s.nm.index((e, g, a))]
        return {k[2:]: R[6 * i:6 * i + 3] for k, i in s.id.items() if k[0] == 'B'}
EXP_T = [(k, (v['x'], v['y'], v['z'])) for k, v in EXP['nudos'].items() if k[0] == 'T']
HOY = {f'c{k}': 16 for k in range(1, 8)}
def linea(r): return ' '.join(f"{e}: CM {1e3*r['cm'][e]:.2f} peor {1e3*r['mx'][e][0]:.2f} ({r['mx'][e][1][2:]} {abs(r['mx'][e][2]):.0f} mm) borde {1e3*r['ex'][e]:.2f}" for e in r['cm']) + ' | cruz más usada ' + ('%s %.0f %% (%.0f kN)' % ((lambda q: (q, 100 * r['N'][q][0], r['N'][q][1]))(max(r['N'], key=lambda q: r['N'][q][0]))) if r['N'] else '-')
