"""Parrilla de vigas de fundación (w, θx, θy por nudo) sobre resortes de zapata y, si se pide, sobre el suelo. Resortes solo a compresión."""
import numpy as np, math
from datos import *
EC = 4700*math.sqrt(20)*1e3      # kPa

class Parrilla:
    def __init__(s, tramos=TR, b=BV, h=HV, paso=0.25, zapatas=ZAP, fis=0.5, sec=None):
        s.tr, s.b, s.h, s.zap = tramos, b, h, zapatas; s.P = {}; s.xy = []; s.el = []
        s.I = fis*b*h**3/12; s.J = 0.1*min(b, h)**3*max(b, h)/3; s.GJ = EC/2.4*s.J
        for t in tramos:
            hx = t[1] == t[3]; a, z = (t[0], t[2]) if hx else (t[1], t[3]); c = t[1] if hx else t[0]
            u = {a, z}
            for q in tramos:
                if (q[1] == q[3]) != hx:
                    v, r0, r1 = (q[0], q[1], q[3]) if hx else (q[1], q[0], q[2])
                    if a <= v <= z and r0 <= c <= r1: u.add(v)
            for f in zapatas:
                cu, cc = (f['x'], f['y']) if hx else (f['y'], f['x'])
                if abs(cc-c) < 1e-6 and a <= cu <= z: u.add(cu)
            for k in X['pilares']:
                cu, cc = (k['x'], k['y']) if hx else (k['y'], k['x'])
                if abs(cc-c) < 1e-6 and a <= cu <= z: u.add(cu)
            u = sorted(u); pts = [u[0]]
            for p, q in zip(u, u[1:]):
                n = max(1, math.ceil((q-p)/paso - 1e-9)); pts += [p+(q-p)*i/n for i in range(1, n+1)]
            ids = [s.nudo(*( (v, c) if hx else (c, v))) for v in pts]
            s.el += [(i, j, hx) for i, j in zip(ids, ids[1:])]
        s.fis = fis
        s.n = len(s.xy); s.xy = np.array(s.xy); s.Fz = np.zeros(s.n)
        s.trib = np.zeros(s.n)
        s.L = np.array([np.hypot(*(s.xy[j]-s.xy[i])) for i, j, _ in s.el])
        for (i, j, _), L in zip(s.el, s.L): s.trib[i] += L/2; s.trib[j] += L/2
        # sección por tramo: sec(x, y, hx) → (b, h) o None
        s.bh = [(sec(*((s.xy[i]+s.xy[j])/2), hx) if sec else None) or (b, h) for i, j, hx in s.el]
    def nudo(s, x, y):
        k = (round(x, 3), round(y, 3))
        if k not in s.P: s.P[k] = len(s.xy); s.xy.append(k)
        return s.P[k]
    def cerca(s, x, y): return int(np.argmin(np.hypot(s.xy[:, 0]-x, s.xy[:, 1]-y)))
    def lineal(s, t, w, u0=None, u1=None):
        """carga w (kN/m, + abajo) en el tramo de muro"""
        hx = t[1] == t[3]; c = t[1] if hx else t[0]; k = 0 if hx else 1
        for (i, j, e), L in zip(s.el, s.L):
            if e != hx or abs(s.xy[i][1-k]-c) > 1e-6: continue
            m = (s.xy[i][k]+s.xy[j][k])/2
            if (u0 is None or m > u0) and (u1 is None or m < u1): s.Fz[i] += w*L/2; s.Fz[j] += w*L/2
    def en_zapata(s, x, y):
        return any(abs(x-f['x']) < f['a']/2-1e-6 and abs(y-f['y']) < f['b']/2-1e-6 for f in s.zap)
    def peso_vigas(s, f=1.0):
        for (i, j, _), L in zip(s.el, s.L):
            m = (s.xy[i]+s.xy[j])/2
            if not s.en_zapata(*m): B, H = s.bh[s.el.index((i, j, _))]; s.Fz[i] += f*B*H*G_H*L/2; s.Fz[j] += f*B*H*G_H*L/2
    def muros(s, f=1.0):
        fuera = 0
        for w in X['muros']:
            e = w['sigue']; k = 0 if e == 'x' else 1; u0, u1 = w['de'][k], w['a'][k]; t = muro_en_viga(w)
            if t is None: fuera += w['pesoTotal']; continue
            c = w['de'][1-k]; ids = [q for q in range(s.n) if abs(s.xy[q][1-k]-c) < .06 and u0-1e-6 <= s.xy[q][k] <= u1+1e-6]
            r = np.array([s.trib[q] for q in ids]); s.Fz[ids] += f*w['pesoTotal']*r/r.sum()
        return fuera
    def radier(s, q, f=1.0, donde=lambda x, y: True, paso=0.1):
        """q (kN/m²) del radier llevado al nudo de viga más cercano, donde el relleno dejó de sostenerlo"""
        gx, gy = np.meshgrid(np.arange(paso/2, 18, paso), np.arange(paso/2, 9, paso)); g = np.c_[gx.ravel(), gy.ravel()]
        g = g[[bool(donde(*p)) for p in g]]
        if not len(g): return
        for k in range(0, len(g), 2000):
            d = np.hypot(g[k:k+2000, None, 0]-s.xy[None, :, 0], g[k:k+2000, None, 1]-s.xy[None, :, 1]); np.add.at(s.Fz, d.argmin(1), f*q*paso**2)
    def carga(s, x, y, P): s.Fz[s.cerca(x, y)] += P
    def resolver(s, ks, kviga=None, peso_zap=1.0, vueltas=60, baja=None):
        """ks: kN/m³ de cada zapata (número o función(z)). kviga: función(x,y) → kN/m³ bajo la viga. peso_zap: factor del peso propio de la zapata (0 = no la cuenta)."""
        N = 3*s.n; K = np.zeros((N, N)); F0 = np.zeros(N); F0[::3] = -s.Fz
        EI = EC*s.I
        for (i, j, hx), L, (B, H) in zip(s.el, s.L, s.bh):
            EI = EC*s.fis*B*H**3/12; a, b, c, d = 12*EI/L**3, 6*EI/L**2, 4*EI/L, 2*EI/L; t = s.GJ/L
            r, q = (2, 1) if hx else (1, 2)      # giro que flecta y giro que tuerce
            g = [3*i, 3*i+r, 3*j, 3*j+r]
            K[np.ix_(g, g)] += np.array([[a, b, -a, b], [b, c, -b, d], [-a, -b, a, -b], [b, d, -b, c]])
            g = [3*i+q, 3*j+q]; K[np.ix_(g, g)] += t*np.array([[1, -1], [-1, 1]])
        zs = []
        for f in s.zap:
            k = (ks(f) if callable(ks) else ks); W = peso_zap*f['a']*f['b']*f['alto']*G_H
            n = s.cerca(f['x'], f['y'])
            if (abs(s.xy[n]-[f['x'], f['y']]) > 1e-3).any(): n = s.cerca(f['x'], f['y'])
            F0[3*n] -= W; zs.append((n, k*f['a']*f['b'], k*f['b']*f['a']**3/12, k*f['a']*f['b']**3/12, W))
        kv = np.array([kviga(*p)*s.b*t if kviga and not s.en_zapata(*p) else 0. for p, t in zip(s.xy, s.trib)])
        ac = np.ones(len(zs), bool); av = kv > 0
        for _ in range(vueltas):
            Kt = K.copy()
            for (n, k, kx, ky, _), o in zip(zs, ac):
                if o: Kt[3*n, 3*n] += k; Kt[3*n+2, 3*n+2] += kx; Kt[3*n+1, 3*n+1] += ky
            q = np.arange(s.n)*3; Kt[q, q] += kv*av
            Kt += np.eye(N)*1e-3
            u = np.linalg.solve(Kt, F0); w = u[::3]
            na = np.array([w[z[0]] < 0 for z in zs]); nv = (kv > 0) & (w < 0)
            if (na == ac).all() and (nv == av).all(): break
            ac, av = na, nv
        s.w = w; s.R = np.array([-k*w[n]*o for (n, k, *_), o in zip(zs, ac)]); s.Rv = -kv*av*w; s.ac = ac
        M = []; V = []
        for (i, j, hx), L, (B, H) in zip(s.el, s.L, s.bh):
            EI = EC*s.fis*B*H**3/12; a, b, c, d = 12*EI/L**3, 6*EI/L**2, 4*EI/L, 2*EI/L; r = 2 if hx else 1
            v = u[[3*i, 3*i+r, 3*j, 3*j+r]]; f = np.array([[a, b, -a, b], [b, c, -b, d], [-a, -b, a, -b], [b, d, -b, c]]) @ v
            M.append((-f[1], f[3])); V.append(abs(f[0]))
        s.M = np.array(M); s.V = np.array(V); s.zdat = zs
        return s
    def peor(s):
        k = np.abs(s.M).max(1).argmax(); i, j, _ = s.el[k]; return float(np.abs(s.M[k]).max()), tuple(np.round((s.xy[i]+s.xy[j])/2, 2)), float(s.V.max())
