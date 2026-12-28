"""Secciones y capacidades del acero (tensiones admisibles, base AISC 360-16 = NCh427/1). Unidades: kN, m, salvo donde dice mm.
Tubos con espesor de cálculo 0,93 t y esquina de radio exterior 2t, como las tablas de normas.md."""
import math
E, G, OM = 2e8, 7.7e7, 1.67  # kN/m²

def _rect(B, H, R, n=3000):
    dy = H / n; A = I = Z = 0
    for k in range(n):
        y = -H / 2 + (k + .5) * dy; d = abs(y) - (H / 2 - R)
        w = B if d <= 0 else B - 2 * R + 2 * math.sqrt(max(R * R - d * d, 0))
        A += w * dy; I += w * y * y * dy; Z += w * abs(y) * dy
    return A, I, Z

_c = {}
def tubo(h, b, t_nom, f=0.93):
    """h = alto (eje fuerte), b = ancho, mm. Devuelve propiedades en m."""
    if (h, b, t_nom, f) in _c: return _c[h, b, t_nom, f]
    t = f * t_nom; s = dict(tipo='tubo', hmm=h, bmm=b, t=t / 1e3, tn=t_nom, h=h / 1e3, b=b / 1e3)
    for q, (B, H) in (('y', (b, h)), ('z', (h, b))):
        a, i = _rect(B, H, 2 * t), _rect(B - 2 * t, H - 2 * t, t)
        A, I, Z = (a[k] - i[k] for k in range(3))
        s.update({'A': A * 1e-6, 'I' + q: I * 1e-12, 'W' + q: I / (H / 2) * 1e-9, 'Z' + q: Z * 1e-9, 'r' + q: math.sqrt(I / A) * 1e-3})
    Am = (h - t) * (b - t); s['J'] = 4 * Am**2 * t / (2 * (h + b - 2 * t)) * 1e-12
    n = _rect(b, h, 2 * t_nom)[0] - _rect(b - 2 * t_nom, h - 2 * t_nom, t_nom)[0]
    s['kgm'] = n * 7.85e-3; _c[h, b, t_nom, f] = s
    return s

# IPE: tablas europeas corrientes, de memoria (IPE 240 calza con normas.md)
IPE = {240: dict(A=39.1, Iy=3892, Iz=284, Wy=324, Wz=47.3, Zy=367, Zz=73.9, J=12.9, Cw=37.4, h=240, b=120, tw=6.2, tf=9.8, R=15, kgm=30.7),
       220: dict(A=33.4, Iy=2772, Iz=205, Wy=252, Wz=37.3, Zy=285, Zz=58.1, J=9.07, Cw=22.7, h=220, b=110, tw=5.9, tf=9.2, R=12, kgm=26.2),
       200: dict(A=28.5, Iy=1943, Iz=142, Wy=194, Wz=28.5, Zy=221, Zz=44.6, J=6.98, Cw=13.0, h=200, b=100, tw=5.6, tf=8.5, R=12, kgm=22.4),
       180: dict(A=23.9, Iy=1317, Iz=101, Wy=146, Wz=22.2, Zy=166, Zz=34.6, J=4.79, Cw=7.43, h=180, b=91, tw=5.3, tf=8.0, R=9, kgm=18.8)}
def ipe(n):
    p = IPE[n]
    return dict(tipo='IPE', A=p['A'] * 1e-4, Iy=p['Iy'] * 1e-8, Iz=p['Iz'] * 1e-8, J=p['J'] * 1e-8, Wy=p['Wy'] * 1e-6, Wz=p['Wz'] * 1e-6, Zy=p['Zy'] * 1e-6, Zz=p['Zz'] * 1e-6,
                Iw=p['Cw'] * 1e-9, h=p['h'] / 1e3, b=p['b'] / 1e3, tw=p['tw'] / 1e3, tf=p['tf'] / 1e3, R=p['R'] / 1e3, ry=math.sqrt(p['Iy'] / p['A']) / 100, rz=math.sqrt(p['Iz'] / p['A']) / 100, kgm=p['kgm'])

def perfil(n):
    if n.startswith('IPE'): return ipe(int(n.split()[1]))
    h, b, t = (float(v) for v in n.split('x')); return tubo(h, b, t)

def flexion(s, Lb, Fy=250, eje='y', Cb=1.0, det=False):
    """Momento admisible, kN·m. eje 'y' = fuerte (carga vertical), 'z' = débil."""
    F = Fy * 1e3
    if s['tipo'] == 'IPE':
        if eje == 'z': return min(F * s['Zz'], 1.6 * F * s['Wz']) / OM
        Mp = F * s['Zy']; r, Sx = s['rz'], s['Wy']; h0 = s['h'] - s['tf']; rts = math.sqrt(math.sqrt(s['Iz'] * s['Iw']) / Sx)
        Lp = 1.76 * r * math.sqrt(E / F); a = s['J'] / (Sx * h0); Lr = 1.95 * rts * E / (.7 * F) * math.sqrt(a + math.sqrt(a * a + 6.76 * (.7 * F / E)**2))
        if Lb <= Lp: M = Mp
        elif Lb <= Lr: M = min(Mp, Cb * (Mp - (Mp - .7 * F * Sx) * (Lb - Lp) / (Lr - Lp)))
        else: M = min(Mp, Cb * math.pi**2 * E / (Lb / rts)**2 * math.sqrt(1 + .078 * a * (Lb / rts)**2) * Sx)
        return (M / OM, Lp, Lr) if det else M / OM
    t = s['t']; H, B, Z, W, I = (s['h'], s['b'], s['Zy'], s['Wy'], s['Iy']) if eje == 'y' else (s['b'], s['h'], s['Zz'], s['Wz'], s['Iz'])
    Mp = F * Z; q = math.sqrt(E / F); bt, ht = (B - 3 * t) / t, (H - 3 * t) / t; M = Mp
    if bt > 1.40 * q:  # ala esbelta: ancho eficaz
        be = min(1.92 * t * q * (1 - .38 / bt * q), B - 3 * t); d = (B - 3 * t - be) * t; y = H / 2 - t / 2
        A = s['A'] - d; yc = -d * y / A; Ie = I - d * y * y - A * yc * yc; M = min(M, F * Ie / (H / 2 - yc))
    elif bt > 1.12 * q: M = min(M, Mp - (Mp - F * W) * (3.57 * bt / q - 4.0))
    if ht > 2.42 * q: M = min(M, Mp - (Mp - F * W) * (.305 * ht / q - .738))
    if eje == 'y' and s['h'] > s['b']:  # pandeo lateral del tubo
        k = math.sqrt(s['J'] * s['A']); Lp, Lr = .13 * E * s['rz'] * k / Mp, 2 * E * s['rz'] * k / (.7 * F * W)
        if Lb > Lp: M = min(M, Cb * (Mp - (Mp - .7 * F * W) * (Lb - Lp) / (Lr - Lp)))
    return M / OM

def corte(s, Fy=250):
    F = Fy * 1e3
    if s['tipo'] == 'IPE': return .6 * F * s['h'] * s['tw'] / 1.5
    t = s['t']; h = s['h'] - 3 * t; l = 1.10 * math.sqrt(5 * E / F); cv = min(1, l / (h / t))
    return .6 * F * 2 * h * t * cv / OM

def compresion(s, KLy, KLz, Fy=250, Pe=None):
    """Carga axial admisible. KLy = largo de pandeo flectando en el eje fuerte. Pe: carga crítica elástica si viene de un análisis."""
    F = Fy * 1e3; Fe = min(math.pi**2 * E / (KLy / s['ry'])**2, math.pi**2 * E / (KLz / s['rz'])**2) if Pe is None else Pe / s['A']
    Fcr = .658**(F / Fe) * F if F / Fe <= 2.25 else .877 * Fe; A = s['A']
    if s['tipo'] == 'tubo':
        t = s['t']
        for lado in (s['h'], s['b']):
            c = (lado - 3 * t); lr = 1.40 * math.sqrt(E / F)
            if c / t > lr * math.sqrt(F / Fcr):
                Fel = (1.38 * lr / (c / t))**2 * F; A -= 2 * t * c * (1 - min(1, (1 - .20 * math.sqrt(Fel / Fcr)) * math.sqrt(Fel / Fcr)))
    return Fcr * A / OM

def interaccion(n, my, mz):
    return n + 8 / 9 * (my + mz) if n >= .2 else n / 2 + my + mz

if __name__ == '__main__':
    print('Contraste con normas.md (nominales, f = 1)')
    for h, b, t, A, Ix, Zx, Iy in ((100, 100, 4, 14.95, 226, 53.3, 226), (75, 75, 4, 10.95, 90.2, 28.8, 90.2), (150, 100, 5, 23.36, 719, 117, 384), (200, 100, 4, 22.95, 1200, 148, 411), (150, 50, 3, 11.41, 299, 51.4, 52.6)):
        s = tubo(h, b, t, 1.0); print(f"{h}x{b}x{t}: A {s['A']*1e4:.2f}/{A}  I {s['Iy']*1e8:.1f}/{Ix}  Z {s['Zy']*1e6:.1f}/{Zx}  Id {s['Iz']*1e8:.1f}/{Iy}  {s['kgm']:.2f} kg/m")
    for n, L in (('150x50x3', 4.1), ('200x100x4', 4.52), ('IPE 240', 5.84), ('IPE 240', 1.13), ('100x100x4', 3.5), ('150x100x5', 3.84)):
        s = perfil(n); print(n, L, f"Mfuerte {flexion(s, L):.2f}  Mdebil {flexion(s, L, eje='z'):.2f}  V {corte(s):.1f}  P {compresion(s, L, L):.1f}")
