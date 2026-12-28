"""Talud propio: cuña plana por el pie (Culmann con cerro inclinado) y Bishop con círculos por el pie buscados al azar. No usa talud.py."""
import numpy as np, math
rng = np.random.default_rng(7)
def geom(p, corr=.15, z0=0., m=1.):
    d = 9.6 + 1; nat = lambda y: p * ((9.6 - y) - 1.5) - .25 - corr       # suelo natural sobre el piso
    h0 = nat(-1) + .15                       # el plano de corte va 0,15 bajo el piso
    if z0: h0v = h0 - z0
    else: h0v = h0
    s = h0v / (m - p); return h0, s, z0 + m * s
def zsup(x, p, s, H, z0=0., m=1.): return np.where(x < 0, 0, np.where(x < s, z0 + m * x, H + p * (x - s)))
def cuna(p, c, phi, g, ru=0, kh=0, **k):
    h0, s, H = geom(p, **k); t = math.tan(math.radians(phi)); best = 9e9
    for a in np.radians(np.arange(math.degrees(math.atan(p)) + 1, 80, .5)):
        x2 = (H - p * s) / (math.tan(a) - p); 
        if x2 < s: continue
        xs = np.linspace(0, x2, 200); A = np.trapezoid(zsup(xs, p, s, H, k.get('z0', 0), k.get('m', 1.)) - xs * math.tan(a), xs); W = g * A; L = x2 / math.cos(a)
        best = min(best, (c * L + max(W * math.cos(a) - kh * W * math.sin(a) - ru * W / math.cos(a), 0) * t) / (W * math.sin(a) + kh * W * math.cos(a)))
    return best
def bishop(p, c, phi, g, ru=0, kh=0, n=12000, z0=0., m=1., corr=.15):
    h0, s, H = geom(p, corr, z0, m); t = math.tan(math.radians(phi))
    xe = s * .3 + rng.random(n) * (s * .7 + 4 * H); ze = zsup(xe, p, s, H, z0, m); L = np.hypot(xe, ze); sag = L * rng.uniform(.02, .5, n); R = (L * L / 4 + sag**2) / (2 * sag)
    nx, nz = -ze / L, xe / L; ox, oz = xe / 2 + nx * (R - sag), ze / 2 + nz * (R - sag)      # centro
    u = (np.arange(40) + .5) / 40; x = xe[:, None] * u; dx = (xe / 40)[:, None]; zb = oz[:, None] - np.sqrt(np.maximum(R[:, None]**2 - (x - ox[:, None])**2, 1e-9)); h = zsup(x, p, s, H, z0, m) - zb
    ok = (h.min(1) > -.01) & (xe < ox + R) & (ox > -R) & (oz > ze) ; x, zb, h, dx, R, ox, oz = x[ok], zb[ok], np.maximum(h[ok], 0), dx[ok], R[ok], ox[ok], oz[ok]
    sa = (x - ox[:, None]) / R[:, None]; ca = np.sqrt(1 - sa**2); W = g * h * dx; dr = (W * sa).sum(1) + kh * (W * (oz[:, None] - zb - h / 2)).sum(1) / R; k = dr > 1e-6; sa, ca, W, dx, dr = sa[k], ca[k], W[k], dx[k], dr[k]; F = np.ones(len(dr))
    for _ in range(40): F = ((c * dx + W * (1 - ru) * t) / (ca + sa * t / F[:, None])).sum(1) / dr
    return float(F.min())
S = {'tierra suelta': (3, 28, 17), 'arcilla blanda': (8, 22, 18), 'arcilla firme': (15, 25, 19), 'maicillo limoso': (13, 28, 19), 'maicillo arenoso': (13, 33, 19), 'maicillo firme': (22, 37, 20)}
if __name__ == '__main__':
    print('control Taylor φ=20, c=5,58, H 5, γ 18, 45°, cerro plano:', end=' ')
    G = geom; geom = lambda *a, **k: (5., 5., 5.); print(round(bishop(0., 5.58, 20, 18), 2), '(debe dar 1,00)'); geom = G
    for p in (.35, .24, 1 / 9):
        print(f'== cerro {100*p:.0f} %: alto del corte {geom(p)[2]:.2f} m')
        for n, (c, f, g) in S.items(): print(f"  {n:18s} seco {bishop(p,c,f,g):.2f} | mojado {bishop(p,.85*c,f,g,.3):.2f} (cuña {cuna(p,.85*c,f,g,.3):.2f}) | mojado leve ru 0,15 {bishop(p,c,f,g,.15):.2f} | sismo 0,15 {bishop(p,c,f,g,0,.15):.2f}")
    print('== 35 % con muro bajo y talud 1,5:1 encima, mojado: solo lo que queda sobre el muro')
    for z in (1., 1.5, 2.):
        h0, sg, H = G(.35, z0=z, m=1 / 1.5); geom = lambda *a, **k: (0, sg, H - z)
        print(z, 'm:', {n: round(bishop(.35, .85 * c, f, g, .3, m=1 / 1.5), 2) for n, (c, f, g) in S.items()})
