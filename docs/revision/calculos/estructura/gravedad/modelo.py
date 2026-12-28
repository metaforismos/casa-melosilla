"""Envoltorio de marco3d.py: secciones de cálculo, uniones que giran en una punta, y carga de pandeo del conjunto."""
import copy, sys
import numpy as np
sys.path.insert(0, '/Users/andresjohnson/proyectos/casa-melosilla/docs/revision/calculos/estructura')
from marco3d import Marco, expediente
from acero import perfil
EXP = expediente()

def secciones_calculo(exp, cambios=None):
    """Cambia las secciones (nominales y de esquina viva) por las de cálculo: 0,93 t y esquina redonda. Pilar 150x100x5: 15 cm en x, 10 cm en y."""
    for k, s in exp['secciones'].items():
        if s['tipo'] == 'tensor': continue
        p = dict(perfil((cambios or {}).get(k, k)))
        if k == '150x100x5': p.update(Iy=p['Iz'], Iz=p['Iy'], Wy=p['Wz'], Wz=p['Wy'], Zy=p['Zz'], Zz=p['Zy'], h=p['b'], b=p['h'])
        s.update({q: p[q] for q in ('A', 'Iy', 'Iz', 'J', 'Wy', 'Wz', 'Zy', 'Zz', 'h', 'b')}); s['kgm'] = p['kgm']
    return exp

class Casa(Marco):
    def __init__(self, cambios=None, giros=None, partir=0, nominal=False, por_pieza=None, **k):
        e = copy.deepcopy(EXP)
        if not nominal: secciones_calculo(e, cambios)
        if partir:
            nuevas = []
            for b in e['barras']:
                if b['tipo'] != 'pilar': nuevas.append(b); continue
                p, q = e['nudos'][b['i']], e['nudos'][b['j']]; ant = b['i']
                for n in range(1, partir + 1):
                    sig = b['j'] if n == partir else f"P{n}_{b['id'].split()[1]}"
                    if n < partir: e['nudos'][sig] = {c: p[c] + (q[c] - p[c]) * n / partir for c in 'xyz'}
                    nuevas.append({**b, 'id': f"{b['id']}#{n}", 'i': ant, 'j': sig}); ant = sig
            e['barras'] = nuevas
        super().__init__(e, **k); self.giros = giros or {}
        for b in self.barras:
            if por_pieza and b['pieza'] in por_pieza: b['perfil'] = por_pieza[b['pieza']]

    def _local(self, b):
        g = self.giros.get(b['id'])
        if not g: return super()._local(b)
        d = self.sueltos; self.sueltos = d - {b['tipo']}
        L, R, k, f, k0, f0, _ = super()._local(b); self.sueltos = d
        lib = g; fij = [i for i in range(12) if i not in lib]; inv = np.linalg.inv(k0[np.ix_(lib, lib)]); kc, fc = np.zeros((12, 12)), np.zeros(12)
        kc[np.ix_(fij, fij)] = k0[np.ix_(fij, fij)] - k0[np.ix_(fij, lib)] @ inv @ k0[np.ix_(lib, fij)]
        fc[fij] = f0[fij] - k0[np.ix_(fij, lib)] @ inv @ f0[lib]
        return L, R, kc, fc, k0, f0, lib

    def pandeo(self, r):
        """Factor por el que hay que multiplicar las cargas de `r` para que el conjunto se vuelque o pandee (elástico). Cruces: media rigidez, como en periodos()."""
        antes = {k: s['A'] for k, s in self.secc.items() if s['tipo'] == 'tensor'}
        for k in antes: self.secc[k]['A'] = antes[k] / 2
        C, _ = self._restricciones(); K, _ = self._armar({b['id'] for b in self.barras})
        for k in antes: self.secc[k]['A'] = antes[k]
        n = len(K); Kg = np.zeros((n, n))
        for b in self.barras:
            if self.secc[b['perfil']]['tipo'] == 'tensor': continue
            L, R = self.eje[b['id']]; P = r['barras'][b['id']]['N']; g = np.zeros((12, 12))
            for d, t, sg in ((1, 5, 1), (2, 4, -1)):
                i = [d, t, d + 6, t + 6]
                if b['tipo'] in self.sueltos: m = np.array([[1, 0, -1, 0], [0] * 4, [-1, 0, 1, 0], [0] * 4]) * P / L
                else:
                    a = sg * L / 10; m = P / L * np.array([[1.2, a, -1.2, a], [a, 2 * L * L / 15, -a, -L * L / 30], [-1.2, -a, 1.2, -a], [a, -L * L / 30, -a, 2 * L * L / 15]])
                g[np.ix_(i, i)] += m
            lib = self._local(b)[6]
            if lib and b['tipo'] not in self.sueltos:  # punta que gira: el giro liberado se escribe en función de los demás
                k0 = self._local(b)[4]; fij = [i for i in range(12) if i not in lib]; W = np.zeros((12, 12)); W[fij, fij] = 1; W[np.ix_(lib, fij)] = -np.linalg.solve(k0[np.ix_(lib, lib)], k0[np.ix_(lib, fij)]); g = W.T @ g @ W
            T = np.kron(np.eye(4), R); q = np.r_[6 * self.idx[b['i']]:6 * self.idx[b['i']] + 6, 6 * self.idx[b['j']]:6 * self.idx[b['j']] + 6]
            Kg[np.ix_(q, q)] += T.T @ g @ T
        Kr = C.T @ K @ C + np.eye(C.shape[1]) * 1e-6
        w, v = np.linalg.eig(-np.linalg.solve(Kr, C.T @ Kg @ C)); w, v = np.real(w), np.real(v); o = np.argsort(-w)[:4]
        sal = []
        for i in o:
            u = C @ v[:, i]; u = u / np.abs(u.reshape(-1, 6)[:, :3]).max()
            top = max(self.nudos, key=lambda k: np.abs(u[6 * self.idx[k]:6 * self.idx[k] + 3]).max()); sal.append((1 / w[i], top, u[6 * self.idx[top]:6 * self.idx[top] + 3].round(2), {k: u[6 * i2:6 * i2 + 6] for k, i2 in self.idx.items()}))
        return sal

if __name__ == '__main__':
    # Prueba del pandeo: columna articulada-articulada y voladizo, contra Euler.
    e = copy.deepcopy(EXP); s = e['secciones']['100x100x4']
    for base, dia, Kt in (('empotrada', 'ninguno', 2.0),):
        M = Marco(e); L = 3.0
        c = Casa(nominal=True, partir=4, base=base)
        c.nudos = {'B_a': np.array([0, 0, 0.]), 'P1': np.array([0, 0, 1.]), 'P2': np.array([0, 0, 2.]), 'T_a': np.array([0, 0, 3.])}
        c.barras = [dict(id=str(i), pieza='p', tipo='pilar', perfil='100x100x4', i=a, j=b) for i, (a, b) in enumerate((('B_a', 'P1'), ('P1', 'P2'), ('P2', 'T_a')))]
        c.idx = {k: i for i, k in enumerate(c.nudos)}; c.F = np.zeros(24); c.w = {b['id']: np.zeros(3) for b in c.barras}; c.eje = {b['id']: c._ejes(b) for b in c.barras}
        c.fuerza('T_a', fz=-1); r = c.resolver(); print('Voladizo: P crítica', round(c.pandeo(r)[0][0], 2), 'Euler', round(np.pi**2 * 2e8 * s['Iy'] / (Kt * L)**2, 2))
