"""Arma variantes: nudos nuevos, postes, cruces de muro y de techo, y las evalúa con sismo ± y torsión accidental."""
from comun import *
xf = lambda v: f'{v:g}'

class Casa:
    def __init__(self):
        self.e = base(); self.extra, self.sin, self.cambia, self.kg = [], [], {}, {}; self.nuevos = []
    def zt(self, y): return 2.66 + 0.12 * y
    def poste(self, x, y, perfil='75x75x4'):
        """Pilar nuevo bajo una viga de techo (y = línea de techo) o bajo un marco (x = línea de marco): parte la viga ahí."""
        e = self.e; T, B = f'T_{xf(x)}_{xf(y)}', f'B_{xf(x)}_{xf(y)}'
        e['nudos'][T] = dict(x=x, y=y, z=round(self.zt(y), 4)); e['nudos'][B] = dict(x=x, y=y, z=-0.1)
        for b in list(e['barras']) + self.extra:
            if b['tipo'] not in ('techo', 'marco') or b['id'] in self.sin: continue
            p, q = e['nudos'][b['i']], e['nudos'][b['j']]
            enx = abs(p['y'] - y) < 1e-3 and abs(q['y'] - y) < 1e-3 and p['x'] < x < q['x']
            eny = abs(p['x'] - x) < 1e-3 and abs(q['x'] - x) < 1e-3 and p['y'] < y < q['y']
            if enx or eny:
                self.sin.append(b['id'])
                for k, (i, j) in enumerate(((b['i'], T), (T, b['j']))):
                    d = dict(b, id=f"{b['id']}{'ab'[k]}", i=i, j=j)
                    if b['tipo'] == 'techo': d['libera'] = ''.join(c for c in ('i' if k == 0 else 'j') if c in b.get('libera', 'ij'))
                    self.extra.append(d)
                break
        else: raise ValueError((x, y))
        self.extra.append(dict(id=f'poste {xf(x)}_{xf(y)}', pieza=f'poste {xf(x)}_{xf(y)}', tipo='pilar', perfil=perfil, i=B, j=T))
        self.nuevos.append(T)
        self.kg[f'poste {xf(x)}_{xf(y)}'] = e['secciones'][perfil]['kgm'] * (self.zt(y) + .1)
    def equis(self, nombre, a, b, c, d, perfil='Ø16', tipo='cruz'):
        """Dos diagonales a–d y c–b entre los nudos a, b (un lado) y c, d (el otro)."""
        n = self.e['nudos']
        for k, (i, j) in enumerate(((a, d), (c, b))):
            self.extra.append(dict(id=f'{nombre} {"ab"[k]}', pieza=nombre, tipo=tipo, perfil=perfil, i=i, j=j))
            L = np.sqrt(sum((n[i][w] - n[j][w])**2 for w in 'xyz'))
            self.kg[nombre] = self.kg.get(nombre, 0) + self.e['secciones'][perfil]['kgm'] * L
    def muro(self, nombre, p, q, perfil='Ø16'):
        a, b = [f'{xf(v[0])}_{xf(v[1])}' for v in (p, q)]
        self.equis(nombre, 'B_' + a, 'T_' + a, 'B_' + b, 'T_' + b, perfil)
    def techo(self, nombre, x0, x1, y0, y1, perfil='Ø16'):
        t = lambda x, y: f'T_{xf(x)}_{xf(y)}'
        self.equis('techo ' + nombre, t(x0, y0), t(x1, y0), t(x0, y1), t(x1, y1), perfil, 'cruz techo')
    def cruz(self, k, perfil):  # cambia el perfil de una cruz existente
        for b in self.e['barras']:
            if b.get('pieza') == f'cruz {k}': b['perfil'] = perfil
    def marco(self, **o):
        M = Marco2(self.e, extra=self.extra, sin=self.sin, cambia=self.cambia, **o); M.sin_masa = set(self.nuevos); return M

BAHIAS = dict(F1=(0, 4.1, 4.48, 9), F2=(4.1, 8, 4.48, 9), F3=(8, 10.8, 4.48, 9), F4=(10.8, 14.1, 4.48, 9), F5=(14.1, 18, 4.48, 9),
              A1=(0, 1.8, 0, 3.16), A2=(1.8, 4.1, 0, 3.16), A3=(4.1, 6.3, 0, 3.16), A4=(6.3, 9.2, 0, 3.16), A5=(9.2, 12.7, 0, 3.16), A6=(12.7, 14.1, 0, 3.16), A7=(14.1, 18, 0, 3.16),
              P1=(0, 4.1, 3.16, 4.48), P4=(10.8, 14.1, 3.16, 4.48), P5=(14.1, 18, 3.16, 4.48))

def T_adm(p):  # rosca/barra: 0,75·Fu·A/2 con Fu 400, no más que Fy·A/1,67
    d = int(p[1:]) / 1000; A = np.pi * d**2 / 4
    return min(0.75 * 400e3 * A / 2, 250e3 * A / 1.67)

def evalua(c, W_=None, C=C_E, verbo=True, titulo='', **o):
    M = c.marco(**o); W = a_nudos(M, pesos(base())); P, cx, cy = centro(M, W)
    peor, Nm, up, lin = {}, {}, {}, {}
    for eje in 'xy':
        for s in (1, -1):
            for acc in (0, 1, -1):
                M.limpiar(); sismo(M, W, eje, s, acc, C); r = M.resolver(); d = derivas(M, r, W, eje)
                k = (eje,)
                if d['dcm'] > peor.get((eje, 'cm'), (0,))[0]: peor[eje, 'cm'] = (d['dcm'], d['cm'])
                if d['dpeor'] > peor.get((eje, 'max'), (0,))[0]: peor[eje, 'max'] = (d['dpeor'], d['peor'], d['upeor'])
                exc = max(abs(v) / alto(M, n) for n, v in d['t'].items()) - d['dcm']
                peor[eje, 'exc'] = max(peor.get((eje, 'exc'), 0), exc)
                for b, v in r['barras'].items():
                    if v['perfil'].startswith('Ø') and v['N'] > Nm.get(b, (0,))[0]: Nm[b] = (v['N'], v['perfil'], eje, s, acc)
                for n, v in r['reac'].items():
                    if v[2] < up.get(n, (0,))[0]: up[n] = (v[2], eje, s, acc)
                if acc == 0 and s == 1:
                    for y in (0, 3.16, 4.48, 9): lin.setdefault('x', {})[f'y{y}'] = 1000 * linea_x(M, r, y) if eje == 'x' else lin['x'][f'y{y}']
                    if eje == 'y':
                        for x in (0, 4.1, 8, 9.2, 10.8, 12.7, 14.1, 18): lin.setdefault('y', {})[f'x{x}'] = 1000 * linea_y(M, r, x)
    R = max((v[0] / T_adm(v[1]), k) for k, v in Nm.items())
    sal = dict(peor=peor, N=Nm, up=up, lin=lin, kg=sum(c.kg.values()), R=R, P=P)
    if verbo:
        print(f"\n## {titulo}  ({o or 'articulada, sin diafragma'})  +{sal['kg']:.0f} kg")
        for eje in 'xy':
            print(f"  {eje}: CM {1000*peor[eje,'cm'][1]:+.1f} mm = {peor[eje,'cm'][0]*1000:.2f} ‰ (lím 2) · peor {peor[eje,'max'][1]} {1000*peor[eje,'max'][2]:.1f} mm = {peor[eje,'max'][0]*1000:.2f} ‰ (lím 3) · exceso borde {1000*peor[eje,'exc']:.2f} ‰ (lím 1) | " + ' '.join(f'{k}:{v:.1f}' for k, v in lin[eje].items()))
        u = {}
        for k, v in Nm.items():
            q = k.rsplit(' ', 1)[0]
            if v[0] > u.get(q, (0,))[0]: u[q] = v
        print('  barras: ' + ' · '.join(f"{k} {v[1]} {v[0]:.0f} kN {100*v[0]/T_adm(v[1]):.0f}%({v[2]})" for k, v in u.items()))
        print('  tirón mayor (solo sismo): ' + ' · '.join(f'{k[2:]} {v[0]:.0f}' for k, v in sorted(up.items(), key=lambda t: t[1][0])[:8]))
    return sal
