"""Base común de la revisión lateral: expediente con espesor 0,93 t, pesos por nudo, casos de sismo y viento, y revisión de derivas.
Todo sale de expediente.json; se corre con /opt/homebrew/bin/python3.13."""
import copy, json, os, sys
import numpy as np
CASA = '/Users/andresjohnson/proyectos/casa-melosilla/docs/revision/calculos/estructura'
sys.path.insert(0, CASA)
from marco3d import Marco, expediente, rigidez_local


class Marco2(Marco):
    """Igual a Marco, con giros sueltos por punta (`libera`: 'i', 'j' o ambos) para vigas partidas por un poste nuevo que siguen siendo una sola pieza."""
    def _local(self, b):
        if 'libera' not in b: return super()._local(b)
        L, R = self.eje[b['id']]; s = self.secc[b['perfil']]
        k = rigidez_local(self.E, self.G, s, L); wl = R @ self.w[b['id']]; f = np.zeros(12)
        f[0:3] = wl * L / 2; f[6:9] = wl * L / 2
        f[4] = -wl[2] * L**2 / 12; f[10] = wl[2] * L**2 / 12; f[5] = wl[1] * L**2 / 12; f[11] = -wl[1] * L**2 / 12
        lib = ([4, 5] if 'i' in b['libera'] else []) + ([10, 11] if 'j' in b['libera'] else [])
        k0, f0 = k.copy(), f.copy()
        if lib:
            fij = [i for i in range(12) if i not in lib]; inv = np.linalg.inv(k[np.ix_(lib, lib)]); kc, fc = np.zeros((12, 12)), np.zeros(12)
            kc[np.ix_(fij, fij)] = k[np.ix_(fij, fij)] - k[np.ix_(fij, lib)] @ inv @ k[np.ix_(lib, fij)]
            fc[fij] = f[fij] - k[np.ix_(fij, lib)] @ inv @ f[lib]; k, f = kc, fc
        return L, R, k, f, k0, f0, lib


C_E, C_C = 0.312, 0.252          # coeficiente sísmico, suelo E y C, R = 3
QW = 0.85                         # viento horizontal kN/m²
SUC = 0.70                        # succión general del techo
FY, E = 250e3, 2e8                # kPa


def seccion_tubo(b, h, t, f=0.93):
    """b en y local, h en z local. Espesor de cálculo f·t."""
    kg = 7850 * (b * h - (b - 2 * t) * (h - 2 * t)); t = f * t
    I = lambda B, H: (B * H**3 - (B - 2 * t) * (H - 2 * t)**3) / 12
    Z = lambda B, H: (B * H**2 - (B - 2 * t) * (H - 2 * t)**2) / 4
    Am = (b - t) * (h - t)
    return dict(tipo='tubo', A=b * h - (b - 2 * t) * (h - 2 * t), Iy=I(b, h), Iz=I(h, b), J=4 * Am**2 * t / (2 * (b + h - 2 * t)),
                Wy=I(b, h) / (h / 2), Wz=I(h, b) / (b / 2), Zy=Z(b, h), Zz=Z(h, b), h=h, b=b, t=t, kgm=kg)


def barra(d):
    return dict(tipo='tensor', A=np.pi * d**2 / 4, kgm=np.pi * d**2 / 4 * 7850, soloTraccion=True)


def base():
    e = copy.deepcopy(expediente())
    for k, s in e['secciones'].items():
        if s['tipo'] == 'tubo':
            e['secciones'][k] = seccion_tubo(s['b'], s['h'], s['t'])
    for k, (b, h, t) in {'150x150x5': (.15, .15, .005), '200x150x5': (.20, .15, .005), '200x200x6': (.2, .2, .006), '200x100x5p': (.20, .10, .005),
                         '200x200x5': (.2, .2, .005), '200x100x6v': (.1, .2, .006), '150x100x5v': (.1, .15, .005), '120x120x4': (.12, .12, .004), '50x50x3': (.05, .05, .003),
                         '120x160x4v': (.12, .16, .004), '60x120x3v': (.06, .12, .003), '150x150x6': (.15, .15, .006), '100x100x5': (.1, .1, .005)}.items():
        e['secciones'][k] = seccion_tubo(b, h, t)
    for d in (10, 12, 16, 20, 22, 25):
        e['secciones'][f'Ø{d}'] = barra(d / 1000)
    return e


# ---------- pesos en el nivel del techo ----------
def pesos(e, q_techo=0.24, ceramica=True, f_placas=1.08):
    """Lista de (zona, x, y, kN) en el nivel del techo: cubierta, acero (mitad de arriba de los pilares) y mitad de arriba de los muros."""
    l, paso = [], 0.1
    X, Y = np.arange(-0.1, 18.1, 0.2) + 0.1, np.arange(-0.1, 9.1, 0.2) + 0.1
    for x in X:
        for y in Y:
            l.append(('techo', x, y, q_techo * 0.2 * 0.2))
    N = e['nudos']
    for b in e['barras']:
        p, q = N[b['i']], N[b['j']]
        L = np.sqrt(sum((p[k] - q[k])**2 for k in 'xyz'))
        w = e['secciones'][b['perfil']]['kgm'] * L * 9.81e-3 * f_placas
        if b['tipo'] in ('pilar', 'cruz'):
            l.append(('acero', q['x'], q['y'], w / 2))
        else:
            l.append(('acero', (p['x'] + q['x']) / 2, (p['y'] + q['y']) / 2, w))
    P = {k: v['kNm2'] for k, v in e['pesos'].items()}
    for m in e['muros']:
        (x0, y0), (x1, y1) = m['de'], m['a']
        L = np.hypot(x1 - x0, y1 - y0); n = max(1, int(round(L / paso)))
        for i in range(n):
            s = (i + .5) / n; u = (x0 if m['sigue'] == 'x' else y0) + s * L
            alto = m['altoEnDe'] + s * (m['altoEnA'] - m['altoEnDe'])
            med = alto / 2
            hv = sum(max(0, (v['z1'] + (v['z1enA'] - v['z1']) * (u - v['de']) / (v['a'] - v['de'])) - max(v['z0'], med)) for v in m['vanos'] if v['de'] <= u < v['a'] and v['tipo'] == 'ventana')
            hp = sum(max(0, v['z1'] - max(v['z0'], med)) for v in m['vanos'] if v['de'] <= u < v['a'] and v['tipo'] == 'puerta')
            w = ((med - hv - hp) * (P['muroExterior'] if m['exterior'] else P['tabique']) + (hv + (hp if m['exterior'] else 0)) * P['vidrio']) * L / n
            if m['id'] == 'sobre-suite' or m['id'] == 'sobre-pasillo':
                w = alto * P['tabique'] * L / n  # paños colgados del techo: van enteros
            l.append((('muro exterior' if m['exterior'] else 'tabiques'), x0 + s * (x1 - x0), y0 + s * (y1 - y0), w))
    if ceramica:  # baños de la suite, 2 y visitas: perímetro interior, 2,55 m de alto, sin descontar vanos; mitad de arriba
        suite = next(((w['de'][0], w['a'][0], 0, w['de'][1]) for w in e['muros'] if w['id'] == 't-bano-suite' and w['de'][1] < 3), (1.8, 4.1, 0, 3.16))  # V63: el baño de la suite ocupa todo el ancho
        for x0, x1, y0, y1 in (suite, (4.1, 6.3, 0, 3.16), (9.2, 10.3, 0, 3.16)):
            for xa, ya, xb, yb in ((x0, y0, x1, y0), (x1, y0, x1, y1), (x1, y1, x0, y1), (x0, y1, x0, y0)):
                l.append(('cerámica', (xa + xb) / 2, (ya + yb) / 2, np.hypot(xb - xa, yb - ya) * 2.55 / 2 * P['ceramica']))
    return l


def es_techo(b):
    return b['tipo'] == 'techo' or b.get('lineaTecho', False)


def a_nudos(M, lista):
    """Lleva cada peso a los nudos de las vigas de techo vecinas, conservando su centro."""
    ys = sorted({round(float(M.nudos[b['i']][1]), 3) for b in M.barras if es_techo(b)})
    fila = {y: sorted({(round(float(M.nudos[n][0]), 3), n) for b in M.barras if es_techo(b) and abs(M.nudos[b['i']][1] - y) < 1e-3 for n in (b['i'], b['j']) if n not in getattr(M, 'sin_masa', ())}) for y in ys}
    W = {}
    for _, x, y, w in lista:
        y = min(max(y, ys[0]), ys[-1]); j = max(0, min(len(ys) - 2, np.searchsorted(ys, y) - 1)); s = (y - ys[j]) / (ys[j + 1] - ys[j])
        for yy, fy in ((ys[j], 1 - s), (ys[j + 1], s)):
            if fy < 1e-9: continue
            xs = [p[0] for p in fila[yy]]; xx = min(max(x, xs[0]), xs[-1]); i = max(0, min(len(xs) - 2, np.searchsorted(xs, xx) - 1)); r = (xx - xs[i]) / (xs[i + 1] - xs[i])
            for k, f in ((i, 1 - r), (i + 1, r)):
                if f > 1e-9: W[fila[yy][k][1]] = W.get(fila[yy][k][1], 0) + w * fy * f
    return W


def centro(M, W):
    t = sum(W.values())
    return t, sum(w * M.nudos[k][0] for k, w in W.items()) / t, sum(w * M.nudos[k][1] for k, w in W.items()) / t


def sismo(M, W, eje, signo=1, acc=0, C=C_E):
    """Fuerza C·w en cada nudo; `acc` = ±1 agrega la torsión accidental de 0,1 b como variación lineal de la fuerza."""
    P, cx, cy = centro(M, W)
    k = 1 if eje == 'x' else 0; c0 = cy if eje == 'x' else cx; e_a = 0.1 * (9 if eje == 'x' else 18)
    I = sum(w * (M.nudos[n][k] - c0)**2 for n, w in W.items())
    for n, w in W.items():
        f = signo * C * w * (1 + acc * e_a * P * (M.nudos[n][k] - c0) / I)
        M.fuerza(n, **{'f' + eje: f})


def viento(M, eje, signo=1, succion=True, q=QW):
    """Mitad de arriba del muro que recibe el viento, a los nudos del borde. En y, más la componente horizontal de la succión del techo (hacia el cerro)."""
    if eje == 'x':
        x = 0 if signo > 0 else 18
        l = [('v', x, y, q * (2.95 + 0.12 * y + 0.1) / 2 * 0.1) for y in np.arange(0.05, 9, 0.1)]
    else:
        y = 0 if signo > 0 else 9
        h = 2.95 if signo > 0 else 4.03   # el lado bajo recibe menos, pero la diferencia de alto la toma el otro muro: se usa el alto mayor
        h = 4.03
        l = [('v', x, y, q * (h + 0.1) / 2 * 0.1) for x in np.arange(0.05, 18, 0.1)]
    W = a_nudos(M, l)
    for n, w in W.items():
        M.fuerza(n, **{'f' + eje: signo * w})
    tot = signo * sum(W.values())
    if eje == 'y' and signo < 0 and succion:
        T = a_nudos(M, [('s', x, y, SUC * 0.12 * 0.04) for x in np.arange(0, 18.2, .2) for y in np.arange(0, 9.2, .2)])
        for n, w in T.items():
            M.fuerza(n, fy=-w)
        tot -= sum(T.values())
    return tot


def alto(M, n):
    return M.nudos[n][2] + 0.1


def derivas(M, r, W, eje):
    d = 0 if eje == 'x' else 1
    t = {n: r['u'][n][d] for n in M.nudos if n.startswith('T_')}
    P = sum(W.values()); cm = sum(w * t[n] for n, w in W.items()) / P
    hcm = sum(w * alto(M, n) for n, w in W.items()) / P
    peor = max(t, key=lambda n: abs(t[n]) / alto(M, n))
    return dict(cm=cm, hcm=hcm, dcm=abs(cm) / hcm, peor=peor, upeor=t[peor], dpeor=abs(t[peor]) / alto(M, peor), t=t)


def linea_x(M, r, y):
    v = [r['u'][n][0] for n, p in M.nudos.items() if n.startswith('T_') and abs(p[1] - y) < .01]
    return max(v, key=abs)


def linea_y(M, r, x):
    v = [r['u'][n][1] for n, p in M.nudos.items() if n.startswith('T_') and abs(p[0] - x) < .01]
    return max(v, key=abs)
