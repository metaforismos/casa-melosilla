"""Marco espacial elástico de primer orden para expediente.json. Solo numpy.

Uso:
    from marco3d import Marco, expediente
    M = Marco(expediente(), base='articulada', diafragma='ninguno')
    M.repartir_techo(1.0)            # kN/m² de planta, vertical hacia abajo, sobre las vigas de techo
    r = M.resolver()                 # r['u'][nudo] = (ux, uy, uz, rx, ry, rz); r['reac'][nudo]; r['barras'][id]

Unidades: m, kN. Ejes: x a lo largo, y del cerro al frente, z arriba.
Opciones:
    base        'articulada' | 'empotrada' (pie de los pilares)
    diafragma   'ninguno' (solo lo que hay dibujado) | 'rigido' (el techo se mueve en su plano como una pieza)
    techo       'simple' (cada tramo de viga de techo articulado en los marcos) | 'continua'
    sueltos     tipos de barra con las puntas articuladas en flexión
    sin         ids de pieza que se sacan (por ejemplo una cruz)
    extra       barras agregadas: dicts con id, i, j, perfil, tipo
Las cruces trabajan solo a tracción: se resuelve en vueltas, sacando las que quedan comprimidas.
No ve: pandeo, segundo orden, uniones, excentricidad de 17 cm entre viga de techo y marco, ni suelo flexible.
"""
import json
import os

import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))


def expediente(ruta=None):
    return json.load(open(ruta or os.path.join(AQUI, 'expediente.json')))


def rigidez_local(E, G, s, L):
    A, Iy, Iz, J = s['A'], s['Iy'], s['Iz'], s['J']
    k = np.zeros((12, 12))

    def pon(i, j, v):
        k[i, j] = v
        k[j, i] = v

    for g, r in ((0, E * A / L), (3, G * J / L)):
        pon(g, g, r); pon(g + 6, g + 6, r); pon(g, g + 6, -r)
    # Iy: flexión en el plano local x-z (desplaza en z, gira en y). Iz: plano local x-y.
    for d, g, I, sg in ((2, 4, Iy, -1), (1, 5, Iz, 1)):
        a, b, c, e = 12 * E * I / L**3, 6 * E * I / L**2, 4 * E * I / L, 2 * E * I / L
        pon(d, d, a); pon(d + 6, d + 6, a); pon(d, d + 6, -a)
        pon(d, g, sg * b); pon(d, g + 6, sg * b); pon(d + 6, g, -sg * b); pon(d + 6, g + 6, -sg * b)
        pon(g, g, c); pon(g + 6, g + 6, c); pon(g, g + 6, e)
    return k


class Marco:
    def __init__(self, exp, base='articulada', diafragma='ninguno', techo='simple', sueltos=('amarre',), sin=(), extra=(), cambia=None):
        self.exp, self.base, self.diafragma, self.techo = exp, base, diafragma, techo
        self.sueltos = set(sueltos) | ({'techo'} if techo == 'simple' else set())
        self.E, self.G = exp['materiales']['acero']['E'] * 1e3, exp['materiales']['acero']['G'] * 1e3
        self.nudos = {k: np.array([v['x'], v['y'], v['z']], float) for k, v in exp['nudos'].items()}
        self.barras = [dict(b) for b in list(exp['barras']) + list(extra) if b.get('pieza', b['id']) not in sin and b['id'] not in sin]
        for b in self.barras:
            if cambia and b['perfil'] in cambia:
                b['perfil'] = cambia[b['perfil']]
        self.secc = dict(exp['secciones'])
        for s in self.secc.values():
            if s['tipo'] == 'tensor':
                s.update(Iy=1e-12, Iz=1e-12, J=1e-12)
        self.idx = {k: i for i, k in enumerate(self.nudos)}
        self.F = np.zeros(6 * len(self.nudos))
        self.w = {b['id']: np.zeros(3) for b in self.barras}  # carga repartida global por metro de barra
        self.eje = {b['id']: self._ejes(b) for b in self.barras}

    def _ejes(self, b):
        p, q = self.nudos[b['i']], self.nudos[b['j']]
        L = np.linalg.norm(q - p)
        ex = (q - p) / L
        if abs(ex[2]) > 0.99:  # pilar: su z local (el lado «alto», con Wy) va según el lado ancho del perfil en planta
            # En el expediente 150x100x5 trae b = 0,15 (a lo largo del muro, en x) y h = 0,10 (en y).
            ez = np.array([0.0, 1.0, 0.0])
        else:
            ez = np.array([0, 0, 1.0]) - ex[2] * ex
            ez /= np.linalg.norm(ez)
        ey = np.cross(ez, ex)
        return L, np.vstack([ex, ey, ez])

    # ---------- cargas ----------
    def fuerza(self, nudo, fx=0, fy=0, fz=0):
        i = 6 * self.idx[nudo]
        self.F[i:i + 3] += (fx, fy, fz)

    def repartida(self, barra, wx=0, wy=0, wz=0):
        self.w[barra] += (wx, wy, wz)

    def anchos_techo(self):
        ys = sorted({round(self.nudos[b['i']][1], 3) for b in self.barras if b['tipo'] == 'techo'})
        a = {}
        for i, y in enumerate(ys):
            izq = (y - ys[i - 1]) / 2 if i else 0.1
            der = (ys[i + 1] - y) / 2 if i + 1 < len(ys) else 0.1
            a[y] = izq + der
        return a

    def repartir_techo(self, q, donde=None):
        """q en kN/m² de planta; positivo = hacia abajo. `donde(x, y)` puede devolver un factor."""
        a = self.anchos_techo()
        for b in self.barras:
            if b['tipo'] == 'techo':
                p, r = self.nudos[b['i']], self.nudos[b['j']]
                f = donde((p[0] + r[0]) / 2, p[1]) if donde else 1
                self.repartida(b['id'], wz=-q * f * a[round(p[1], 3)])

    def peso_propio(self, f=1.0):
        for b in self.barras:
            s = self.secc[b['perfil']]
            self.repartida(b['id'], wz=-f * s.get('kgm', s['A'] * 7850) * 9.81e-3)

    def limpiar(self):
        self.F[:] = 0
        for v in self.w.values():
            v[:] = 0

    # ---------- solución ----------
    def _local(self, b):
        """Rigidez y cargas de empotramiento locales, con las puntas articuladas condensadas."""
        L, R = self.eje[b['id']]
        s = self.secc[b['perfil']]
        k = rigidez_local(self.E, self.G, s, L)
        wl = R @ self.w[b['id']]
        f = np.zeros(12)  # fuerzas que la barra ejerce sobre los nudos por la carga repartida
        f[0:3] = wl * L / 2; f[6:9] = wl * L / 2
        f[4] = -wl[2] * L**2 / 12; f[10] = wl[2] * L**2 / 12
        f[5] = wl[1] * L**2 / 12; f[11] = -wl[1] * L**2 / 12
        lib = []
        if b['tipo'] in self.sueltos or s['tipo'] == 'tensor' or b.get('articulada'):
            lib = [4, 5, 10, 11]
        k0, f0 = k.copy(), f.copy()
        if lib:
            fij = [i for i in range(12) if i not in lib]
            inv = np.linalg.inv(k[np.ix_(lib, lib)])
            kc, fc = np.zeros((12, 12)), np.zeros(12)
            kc[np.ix_(fij, fij)] = k[np.ix_(fij, fij)] - k[np.ix_(fij, lib)] @ inv @ k[np.ix_(lib, fij)]
            fc[fij] = f[fij] - k[np.ix_(fij, lib)] @ inv @ f[lib]
            k, f = kc, fc
        return L, R, k, f, k0, f0, lib

    def _armar(self, activas):
        n = 6 * len(self.nudos)
        K, F = np.zeros((n, n)), self.F.copy()
        for b in self.barras:
            if b['id'] not in activas:
                continue
            L, R, k, f, *_ = self._local(b)
            T = np.zeros((12, 12))
            for i in range(4):
                T[3 * i:3 * i + 3, 3 * i:3 * i + 3] = R
            g = np.r_[6 * self.idx[b['i']]:6 * self.idx[b['i']] + 6, 6 * self.idx[b['j']]:6 * self.idx[b['j']] + 6]
            K[np.ix_(g, g)] += T.T @ k @ T
            F[g] += T.T @ f
        return K, F

    def _restricciones(self):
        """Matriz C tal que u = C·v. Fija los pies y, si se pide, amarra el techo como diafragma rígido."""
        n = 6 * len(self.nudos)
        fijos = []
        for k, i in self.idx.items():
            if k.startswith('B_'):
                fijos += [6 * i + d for d in ((0, 1, 2) if self.base == 'articulada' else range(6))]
                if self.base == 'articulada':
                    fijos.append(6 * i + 5)  # el pilar no gira sobre su eje
        esclavos, filas = {}, []
        if self.diafragma == 'rigido':
            cx, cy = 9.0, 4.5
            for k, i in self.idx.items():
                if k.startswith('T_'):
                    x, y, _ = self.nudos[k]
                    esclavos[6 * i] = [(0, 1.0), (2, -(y - cy))]
                    esclavos[6 * i + 1] = [(1, 1.0), (2, x - cx)]
        libres = [d for d in range(n) if d not in set(fijos) and d not in esclavos]
        C = np.zeros((n, len(libres) + (3 if esclavos else 0)))
        for c, d in enumerate(libres):
            C[d, c] = 1
        for d, l in esclavos.items():
            for m, v in l:
                C[d, len(libres) + m] = v
        return C, fijos

    def resolver(self, vueltas=30, solo_traccion=True):
        C, fijos = self._restricciones()
        cruces = [b for b in self.barras if self.secc[b['perfil']]['tipo'] == 'tensor']
        activas = {b['id'] for b in self.barras}
        vistas = set()
        for _ in range(vueltas):
            K, F = self._armar(activas)
            Kr = C.T @ K @ C
            Kr += np.eye(len(Kr)) * 1e-6  # giros sin rigidez en nudos donde solo llegan puntas articuladas
            u = C @ np.linalg.solve(Kr, C.T @ F)
            if not solo_traccion or not cruces:
                break
            nuevas = {b['id'] for b in self.barras if b not in cruces}
            for b in cruces:
                L, R = self.eje[b['id']]
                i, j = 6 * self.idx[b['i']], 6 * self.idx[b['j']]
                if R[0] @ (u[j:j + 3] - u[i:i + 3]) >= -1e-12:
                    nuevas.add(b['id'])
            if nuevas == activas:
                break
            marca = frozenset(nuevas)
            if marca in vistas:
                break
            vistas.add(marca)
            activas = nuevas
        K, F = self._armar(activas)
        reac = K @ u - F
        sal = {'u': {k: u[6 * i:6 * i + 6] for k, i in self.idx.items()}, 'activas': activas, 'barras': {}}
        sal['reac'] = {k: reac[6 * i:6 * i + 6] for k, i in self.idx.items() if k.startswith('B_')}
        for b in self.barras:
            sal['barras'][b['id']] = self._esfuerzos(b, u) if b['id'] in activas else dict(N=0.0, Mmax=0.0, Mzmax=0.0, V=0.0, Vy=0.0, flecha=0.0, L=self.eje[b['id']][0], perfil=b['perfil'], tipo=b['tipo'])
        return sal

    def _esfuerzos(self, b, u):
        """N (+ tracción), M y V máximos a lo largo de la barra, y flecha propia respecto de la cuerda."""
        L, R, k, f, k0, f0, lib = self._local(b)
        g = np.r_[6 * self.idx[b['i']]:6 * self.idx[b['i']] + 6, 6 * self.idx[b['j']]:6 * self.idx[b['j']] + 6]
        T = np.zeros((12, 12))
        for i in range(4):
            T[3 * i:3 * i + 3, 3 * i:3 * i + 3] = R
        d = T @ u[g]
        q = k @ d - f  # fuerzas de los nudos sobre la barra
        wl = R @ self.w[b['id']]
        x = np.linspace(0, L, 41)
        N = -(q[0] + wl[0] * x)
        Vz, Vy = q[2] + wl[2] * x, q[1] + wl[1] * x
        My = q[4] + q[2] * x + wl[2] * x**2 / 2      # M(x), signo: + comprime la cara de arriba (z+) cuando la carga baja
        Mz = q[5] - q[1] * x - wl[1] * x**2 / 2
        # flecha propia: integra M/EI con cuerda en cero
        s = self.secc[b['perfil']]
        def cuerda(M, I):
            c = M / (self.E * I)
            gi = np.concatenate([[0], np.cumsum((c[1:] + c[:-1]) / 2 * np.diff(x))])
            de = np.concatenate([[0], np.cumsum((gi[1:] + gi[:-1]) / 2 * np.diff(x))])
            return de - de[-1] * x / L
        fl = np.abs(cuerda(My, s['Iy'])).max() if s['tipo'] != 'tensor' else 0.0
        iN = np.argmax(np.abs(N))
        return dict(N=float(N[iN]), Mmax=float(My[np.argmax(np.abs(My))]), Mzmax=float(Mz[np.argmax(np.abs(Mz))]), V=float(np.abs(Vz).max()), Vy=float(np.abs(Vy).max()),
                    flecha=float(fl), L=float(L), perfil=b['perfil'], tipo=b['tipo'], Mi=float(My[0]), Mj=float(My[-1]), Mzi=float(Mz[0]), Mzj=float(Mz[-1]))

    # ---------- dinámica ----------
    def periodos(self, masas, n=6):
        """masas: {nudo: toneladas}, en x e y. Cruces: una de cada par trabaja, así que se cuentan a media rigidez."""
        antes = {}
        for k, s in self.secc.items():
            if s['tipo'] == 'tensor':
                antes[k] = s['A']; s['A'] = s['A'] / 2
        C, _ = self._restricciones()
        K, _ = self._armar({b['id'] for b in self.barras})
        for k, a in antes.items():
            self.secc[k]['A'] = a
        Kr = C.T @ K @ C + np.eye(C.shape[1]) * 1e-6
        Md = np.zeros(6 * len(self.nudos))
        for k, m in masas.items():
            i = 6 * self.idx[k]
            Md[i] += m; Md[i + 1] += m
        Mr = C.T @ (Md[:, None] * C)
        # K⁻¹M: los modos lentos son sus valores propios grandes
        w, v = np.linalg.eig(np.linalg.solve(Kr, Mr))
        w, v = np.real(w), np.real(v)
        o = np.argsort(-w)[:n]
        sal = []
        tot = Md[::6].sum()
        for i in o:
            if w[i] <= 1e-12:
                continue
            f = C @ v[:, i]
            mg = f @ (Md * f)
            px, py = (Md[::6] * f[::6]).sum(), (Md[1::6] * f[1::6]).sum()
            sal.append(dict(T=float(2 * np.pi * np.sqrt(w[i])), masa_x=float(px**2 / mg / tot), masa_y=float(py**2 / mg / tot)))
        return sal
