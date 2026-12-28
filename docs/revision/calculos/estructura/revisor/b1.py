"""Parrilla de fundacion propia: vigas 25x40 sobre resortes que solo empujan. Cargas: reacciones de `lateral` (reacciones.json), muros, vigas, franja de radier y zapatas.
Agrega el momento H x 0,20 m (el empuje entra en la cara de arriba de la viga), que los otros no contaron."""
from mio import *
import sys, itertools
R = json.load(open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), '../lateral/reacciones.json')))['casos']
EC = 4700 * math.sqrt(20) * 1e3; KS = 120 * 1.2 * 98.07; GH = 25.; RAD = 2.85; FR = .6
FI12, FI16 = 27.8, 47.8        # kN·m, recalculados abajo
def fi(As, d, b=250): a = As * 420 / (.85 * 20 * b); return .9 * As * 420 * (d - a / 2) / 1e6
TR0 = EXP['fundacion']['vigas']['tramos']
Z0 = [dict(z, id='%s_%s' % (f(z['x']), f(z['y']))) for z in EXP['fundacion']['zapatas']]
def zap(nuevos=((5.3, 4.48), (1.35, 4.48), (18, 2.06)), alto=None, lado=None, hn=1.2):
    Z = [dict(z) for z in Z0] + [dict(tipo='N', x=x, y=y, a=.6, b=.6, alto=hn, id='%s_%s' % (f(x), f(y))) for x, y in nuevos]
    for z in Z:
        if alto and z['id'] in alto: z['alto'] = alto[z['id']]
        if lado and z['id'] in lado: z['a'] = z['b'] = lado[z['id']]
    return Z
class Fund:
    def __init__(s, Z, TR=TR0, apoyo=0., paso=.25, y_apoyo=99, b=.25, h=.4):
        s.Z, s.b, s.h = Z, b, h; pt = {}; s.xy = []; s.el = []
        def nd(x, y):
            k = (round(x, 3), round(y, 3))
            if k not in pt: pt[k] = len(s.xy); s.xy.append(k)
            return pt[k]
        P = [(p['x'], p['y']) for p in EXP['pilares']] + [(z['x'], z['y']) for z in Z] + [(5.3, 4.48), (1.35, 4.48), (18, 2.06)]
        for x0, y0, x1, y1 in TR:
            h_ = y0 == y1; c = y0 if h_ else x0; a0, a1 = (x0, x1) if h_ else (y0, y1); cu = {a0, a1}
            for x, y in P:
                if h_ and abs(y - c) < .01 and a0 <= x <= a1: cu.add(x)
                if not h_ and abs(x - c) < .01 and a0 <= y <= a1: cu.add(y)
            for q in TR:
                if (q[1] == q[3]) != h_:
                    v, r0, r1 = (q[0], q[1], q[3]) if h_ else (q[1], q[0], q[2])
                    if a0 <= v <= a1 and r0 <= c <= r1: cu.add(v)
            cu = sorted(cu)
            for p, q in zip(cu, cu[1:]):
                n = max(1, math.ceil((q - p) / paso - 1e-9)); g = np.linspace(p, q, n + 1)
                for u, v in zip(g, g[1:]): s.el.append((nd(u, c) if h_ else nd(c, u), nd(v, c) if h_ else nd(c, v), h_, v - u))
        s.n = len(s.xy); s.pt = pt; X = np.array(s.xy); s.X = X; s.K = np.zeros((3 * s.n, ) * 2); I = .5 * b * h**3 / 12; J = .1 * h * b**3 / 3; s.EI = EC * I
        s.tr = np.zeros(s.n)
        for i, j, hx, L in s.el:
            e = s.EI; k = e / L**3 * np.array([[12, 6 * L, -12, 6 * L], [6 * L, 4 * L * L, -6 * L, 2 * L * L], [-12, -6 * L, 12, -6 * L], [6 * L, 2 * L * L, -6 * L, 4 * L * L]])
            a, t = (2, 1) if hx else (1, 2); g = [3 * i, 3 * i + a, 3 * j, 3 * j + a]; s.K[np.ix_(g, g)] += k     # θ = dw/ds en cada direccion
            g = [3 * i + t, 3 * j + t]; s.K[np.ix_(g, g)] += EC / 2.4 * J / L * np.array([[1, -1], [-1, 1]]); s.tr[i] += L / 2; s.tr[j] += L / 2
        s.kv = np.array([apoyo * b * t if y < y_apoyo else 0 for t, (x, y) in zip(s.tr, s.xy)])
        # peso permanente en nudos (sin zapatas ni pies)
        s.D = s.tr * (b * h * GH + FR * RAD); s.Dm = np.zeros(s.n)
        for m in EXP['muros']:
            hx = m['sigue'] == 'x'; k = 0 if hx else 1; c = m['de'][1 - k]; u0, u1 = m['de'][k], m['a'][k]
            q = [i for i in range(s.n) if abs(X[i][1 - k] - c) < .06 and u0 - .01 <= X[i][k] <= u1 + .01]
            if len(q) > 2: w = s.tr[q] / s.tr[q].sum(); s.Dm[q] += m['pesoTotal'] * w
        s.D += s.Dm
    def carga(s, casos, fD, fz):
        """casos: [(nombre de reaccion, factor)]"""
        F = np.zeros(3 * s.n); F[::3] = -fD * s.D
        for z in s.Z: F[3 * s.pt[round(z['x'], 3), round(z['y'], 3)]] -= fz * z['a'] * z['b'] * z['alto'] * GH
        for nm, fa in casos:
            for k, (rx, ry, rz) in R[nm].items():
                x, y = map(float, k.split('_')); i = s.pt[round(x, 3), round(y, 3)]; F[3 * i] -= fa * rz
                # fuerza horizontal del pilar sobre la viga = −(rx, ry), 0,20 m sobre su eje: momento que gira la viga
                F[3 * i + 2] += -fa * rx * .2 * -1; F[3 * i + 1] += -fa * ry * .2 * -1
        return F
    def resolver(s, F, ks=KS):
        act = np.ones(len(s.Z), bool); av = s.kv > 0
        for _ in range(60):
            K = s.K + 1e-4 * np.eye(3 * s.n)
            for z, o in zip(s.Z, act):
                i = 3 * s.pt[round(z['x'], 3), round(z['y'], 3)]
                if o: K[i, i] += ks * z['a'] * z['b']; K[i + 2, i + 2] += ks * z['b'] * z['a']**3 / 12; K[i + 1, i + 1] += ks * z['a'] * z['b']**3 / 12
            i = 3 * np.arange(s.n); K[i, i] += s.kv * av; u = np.linalg.solve(K, F); w = u[::3]
            na = np.array([w[s.pt[round(z['x'], 3), round(z['y'], 3)]] < 0 for z in s.Z]); nv = (s.kv > 0) & (w < 0)
            if (na == act).all() and (nv == av).all(): break
            act, av = na, nv
        M = []
        for i, j, hx, L in s.el:
            a = 2 if hx else 1; v = u[[3 * i, 3 * i + a, 3 * j, 3 * j + a]]; e = s.EI
            M.append(max(abs(e / L**2 * (-6 * v[0] - 4 * L * v[1] + 6 * v[2] - 2 * L * v[3])), abs(e / L**2 * (6 * v[0] + 2 * L * v[1] - 6 * v[2] + 4 * L * v[3]))))
        s.M = np.array(M); s.w = w; s.act = act
        s.q = np.array([-ks * w[s.pt[round(z['x'], 3), round(z['y'], 3)]] * o / 98.07 for z, o in zip(s.Z, act)]); return s
SIS = [k for k in R if k.startswith('sismo')]
def envolvente(Z, nm, TR=TR0, apoyo=0., y_apoyo=99, ver=True, esc=1.0):
    A = Fund(Z, TR, apoyo, y_apoyo=y_apoyo); Mx = np.zeros(len(A.el)); up = {}; qx = 0; caso = {}
    for k in SIS:
        for fD, fe in ((.9, 1.4), (1.2, 1.4)):
            A.resolver(A.carga([('permanente', fD), (k, fe * esc)], fD, fD)); 
            for q in np.flatnonzero(A.M > Mx): caso[q] = k
            Mx = np.maximum(Mx, A.M)
        A.resolver(A.carga([('permanente', .6), (k, esc)], .6, .6))
        for z in Z:
            w = 1e3 * A.w[A.pt[round(z['x'], 3), round(z['y'], 3)]]
            if w > up.get(z['id'], 0): up[z['id']] = w
        A.resolver(A.carga([('permanente', 1), (k, esc)], 1, 1)); qx = max(qx, A.q.max())
    A.Mx = Mx
    if ver:
        ln = {}
        for (i, j, hx, L), m in zip(A.el, Mx):
            k = ('y=%g' if hx else 'x=%g') % A.X[i][1 if hx else 0]; d = ln.setdefault(k, [0, 0, None, 1e9, -1e9])
            if m > d[0]: d[0] = m; d[2] = tuple(np.round((A.X[i] + A.X[j]) / 2, 1))
            if m > FI12: d[1] += L; e = 0 if hx else 1; d[3] = min(d[3], A.X[i][e]); d[4] = max(d[4], A.X[j][e])
        print(f"{nm}: Mu {Mx.max():.1f} = {Mx.max()/FI12*100:.0f} % de 4 Ø12, {Mx.max()/FI16*100:.0f} % de 4 Ø16; metros pasados {sum(v[1] for v in ln.values()):.1f}; q sismo {qx:.2f} kg/cm²")
        print('    ', ' · '.join(f"{k} {v[0]:.0f}{' ← pasa %.1f m, de %.1f a %.1f' % (v[1], v[3], v[4]) if v[1] else ''}" for k, v in ln.items()))
        print('     se despegan (mm): ', {k: round(float(v), 1) for k, v in sorted(up.items(), key=lambda t: -t[1])})
    return A, up
if __name__ == '__main__':
    print('φMn 4Ø12', round(fi(226.2, 336), 1), '4Ø16', round(fi(402.1, 334), 1))
    print('peso total: vigas+radier+muros', round(Fund(zap()).D.sum(), 1), 'muros', round(Fund(zap()).Dm.sum(), 1))
    # tiron neto pie por pie contra lo que tiene encima (0,6 D), con mi modelo y con el de lateral
    c = Casa().casos().preparar(list(MUR) + ['F1', 'F2', 'F4', 'F5', 'A2', 'A3', 'A5', 'P5']); d = {f'c{k}': 20 for k in range(1, 8)}; d.update({q: 16 for q in ('F1', 'F2', 'F4', 'F5', 'A2', 'A3', 'A5', 'P5')}); d.update(n8=25, n9=25, n11b=25, n10=20); c.probar(d)
    mi = {}
    for nm in c.nm:
        for k, v in c.reac(*nm).items(): mi[k] = min(mi.get(k, 0), v[2])
    su = {k: min(R[q][k][2] for q in SIS) for k in R['permanente']}; Z = zap(); A = Fund(Z); 
    cerca = np.array([np.argmin([math.dist(p, (z['x'], z['y'])) for z in Z]) for p in A.xy]); enc = np.bincount(cerca, A.D, len(Z))
    print('pie: tirón sismo mío | de lateral | peso muerto: pie, zapata, lo que cae cerca de la viga | uso contra 0,6 del peso solo zapata+pie | con vigas y muros')
    cu = [0, 0]
    for z, e in sorted(zip(Z, enc), key=lambda t: su.get(t[0]['id'], 0)):
        if z['id'] not in su or su[z['id']] > -4: continue
        pd = R['permanente'][z['id']][2]; W = z['a'] * z['b'] * z['alto'] * GH; u1 = -su[z['id']] / (.6 * (W + pd)); u2 = -su[z['id']] / (.6 * (W + pd + e)); cu[0] += u1 > 1; cu[1] += u2 > 1
        print(f"  {z['id']:10s} {mi[z['id']]:6.1f} | {su[z['id']]:6.1f} | {pd:4.1f} {W:5.1f} {e:5.1f} | {100*u1:4.0f} % | {100*u2:4.0f} %")
    print('pasan solas:', cu[0], ' con vigas y muros:', cu[1])
    envolvente(zap(), 'Zapatas como están (1,20) + 3 nuevas, vigas en el aire')
    envolvente(zap(), 'ídem, vigas sobre suelo firme atrás (y<6,7)', apoyo=KS, y_apoyo=6.7)
