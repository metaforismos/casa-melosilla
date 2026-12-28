"""Techo de autos: vigas de borde según espesor, corte, sobrecarga y acero; pórticos con pie que gira; zapata. Todo a mano o con un marco plano propio."""
import math, numpy as np
E = 2e8
def tubo(b, h, t):      # b ancho, h alto, mm; espesor de cálculo 0,93 t; radio exterior 2t (se descuenta con la aproximación de esquina)
    t *= .93; I = (b * h**3 - (b - 2 * t) * (h - 2 * t)**3) / 12 * .97; Z = (b * h * h - (b - 2 * t) * (h - 2 * t)**2) / 4 * .97; return I * 1e-12, Z * 1e-9, (b / t - 3)
def Madm(b, h, t, Fy=250):
    I, Z, bt = tubo(b, h, t); lp, lr = 1.12 * math.sqrt(2e5 / Fy), 1.4 * math.sqrt(2e5 / Fy); S = I / (h / 2000); Mp, My = Fy * 1e3 * Z, Fy * 1e3 * S
    M = Mp if bt < lp else Mp - (Mp - My) * min(1, (bt - lp) / (lr - lp)); return M / 1.67
print('Borde 120×160 en 7 m. D 1,04 kN/m; Lr 0,72×3,06 = 2,20 o rebajada por área (21 m²: ×0,83) 1,83')
for t in (3, 4, 5, 6):
    I = tubo(120, 160, t)[0]; o = []
    for nm, Lr in (('Lr entera', 2.2), ('Lr rebajada', 1.83)):
        w = 1.04 + Lr; M1 = w * 49 / 8
        # continua en 2 tramos 4,84 y 7: M apoyo = w(a³+b³)/(8(a+b)); M tramo
        Ma = w * (4.84**3 + 343) / (8 * 11.84); R = w * 3.5 - Ma / 7; Mt = R * R / 2 / w; M2 = max(Ma, Mt)
        for Fy in (250, 317): o.append(f"{nm} Fy{Fy}: cortada {100*M1/Madm(120,160,t,Fy):.0f} %, continua {100*M2/Madm(120,160,t,Fy):.0f} %")
    f = 5 * 3.24 * 7**4 / 384 / E / I; print(f"  {t} mm: " + ' | '.join(o) + f" | flecha cortada L/{7/f:.0f}")
def marco(Ip, hs, Iv, L, P, kth, frac=.5, xm=None):
    """Portico: pilares en x=0 y sum(L), viga a tramos; giros en pie con resorte kth (kN·m/rad). Devuelve desplazamiento (m) con fuerza P arriba. Rigidez por giros."""
    n = len(hs); N = 2 * n + 1; K = np.zeros((N, N)); u = 2 * n    # giros pie i, cabeza n+i, u
    for i, h in enumerate(hs):
        e = E * Ip; g = [i, n + i, u]; K[np.ix_(g, g)] += e / h * np.array([[4, 2, -6 / h], [2, 4, -6 / h], [-6 / h, -6 / h, 12 / h / h]]); K[i, i] += kth
    for i, l in enumerate(L): e = E * Iv; g = [n + i, n + i + 1]; K[np.ix_(g, g)] += e / l * np.array([[4, 2], [2, 4]])
    F = np.zeros(N); F[u] = P; v = np.linalg.solve(K, F); return v[u], [E * Ip / h * (4 * v[i] + 2 * v[n + i] - 6 * v[u] / h) for i, h in enumerate(hs)], v
print('\nPórticos de autos, F = 0,312·W (R 3), W = 19,6 kN; dos pórticos por dirección; excentricidad 1,5 m + accidental 1,2 m sobre 7 m de separación en y')
W = 19.6; F = .312 * W; ks = 14100
for nm, b, t in (('120×4', 120, 4), ('120×6', 120, 6), ('150×4', 150, 4), ('150×5', 150, 5), ('150×6', 150, 6), ('200×5', 200, 5)):
    I = tubo(b, b, t)[0]; s = []
    for zt, a in (('pie fijo', None), ('zapata 0,9', .9), ('zapata 1,1', 1.1)):
        k = 1e9 if a is None else ks * a**4 / 12
        Iv = tubo(100, 200, 4)[0]; ux = marco(I, [2.73], 0, [], 1, k) if 0 else None
        # y (hacia el frente): pilares 2,73 y 3,46 con viga 200x100x4 de 5,88; el pórtico x=22,94 toma F(0,5+2,7/7)
        dy = marco(I, [2.73, 3.46], Iv, [5.88], F * (.5 + 2.7 / 7), k)[0]; dx = marco(I, [3.46, 3.46], 1943e-8, [7.0], F * .55, k)[0]; dm = marco(I, [2.73, 3.46], 1e-12, [5.88], F * (.5 + 2.7 / 7), k)[0]
        s.append(f"{zt}: y {1e3*dy:.1f} x {1e3*dx:.1f} mm (sin soldar arriba {1e3*dm:.0f})")
    print(f"  {nm}: " + ' | '.join(s) + ' | tope 5,5 a 6,9')
print('con R = 2 (mástil) todo × 1,5; suelo C × 0,81. kθ zapata 0,9:', round(ks * .9**4 / 12), 'kN·m/rad; pilar 150×4: 3EI/h =', round(3 * E * tubo(150, 150, 4)[0] / 3.1))
print('\nZapata del medio, succión 0,70 kN/m²: ancho 3,04 m')
for nm, L in (('cortada', (4.84 + 7) / 2), ('continua', (4.84**3 + 343) / (8 * 11.84) * (1 / 4.84 + 1 / 7) + (4.84 + 7) / 2)):
    A = L * 3.04; T = .7 * A - .6 * .2 * A; print(f"  {nm}: recoge {A:.1f} m², tira {T:.1f} kN neto contra 0,6×19,4 = 11,7 (solo hormigón) → {100*T/11.7:.0f} %; con 0,6 kN/m²: {100*(.6-.12)*A/11.7:.0f} %")
