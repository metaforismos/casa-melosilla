import math
print('A5'); A = 18.2 * 9.2; D = .24 * A + 3030 * 9.81e-3
for n, q in (('0,70 parejo (envolvente adoptada)', .7), ('coeficientes de normas.md: franja extrema 1,8 m a 0,68 y resto 0,47', (.68 * 1.8 + .47 * 16.4) / 18.2)): print(f'  {n}: levanta {q*A:.0f} kN; 0,6·techo {.6*D:.0f}; falta {q*A-.6*D:.0f} kN')
print(f'  colgado de los pies: zapatas 340 + vigas y radier 557 + muros 148 kN → 0,6 × {340+557+148} = {.6*1045:.0f} kN: la casa no se vuela; el tema es la cadena de uniones')
print('A6 viga de arriba y=9, 150×50×3 de lado')
t = 2.79; E = 2e5; Fy = 250; bt = (150 - 3 * t) / t; lr = 1.4 * math.sqrt(E / Fy); be = 1.92 * t * math.sqrt(E / Fy) * (1 - .38 / bt * math.sqrt(E / Fy)); falta = (150 - 3 * t) - be
I = 52.6 * .93 * 1e4; Aq = 11.41 * 93; y = 25.; A2 = Aq - falta * t; yb = (Aq * 25 - falta * t * (50 - t / 2)) / A2; Ie = I + Aq * (25 - yb)**2 - falta * t * (50 - t / 2 - yb)**2; Se = Ie / (50 - yb) / 1e3
Mc = Fy * Se / 1.67 / 1e3; Mf = 23.5 * .93 * .25 / 1.67
print(f'  cara de 150: b/t {bt:.0f} > {lr:.0f} → esbelta; Se {Se:.1f} cm³, admisible {Mc:.2f} kN·m (sin rebaja {Mf:.2f})')
L = 4.1; peso = .06
for q in (.85, .60):
    w = q * 4.03 / 2; M1 = w * L * L / 8
    # con ventana 0,62–3,52: solo la franja sobre 3,34 llega repartida; el resto llega por las jambas
    wa = q * (4.03 - 3.34) / 2 + q * (4.03 - 3.34) * 0; P = (w - wa) * 2.9 / 2; R = None
    import numpy as np
    x = np.linspace(0, L, 4101); ww = np.where((x > .62) & (x < 3.52), wa, w); dx = x[1]; tot = ww.sum() * dx + 2 * P; RA = ((ww * (L - x)).sum() * dx + P * (L - .62) + P * (L - 3.52)) / L
    M = np.array([RA * v - (ww[x <= v] * (v - x[x <= v])).sum() * dx - P * max(0, v - .62) - P * max(0, v - 3.52) for v in x[::50]]); M2 = M.max()
    print(f'  viento {q}: paño ciego M {M1:.2f} → {100*(M1/Mc+peso):.0f} %; con la ventana y jambas M {M2:.2f} → {100*(M2/Mc+peso):.0f} %')
    print(f'     jamba de ventana: ancho 1,45 + 0,3 = 1,75 m × {q} → w {1.75*q:.2f} kN/m, M {1.75*q*3.9**2/8:.2f} kN·m; 100×50×3 aguanta {26.7*.93*.25/1.67:.2f} ({100*1.75*q*3.9**2/8/(26.7*.93*.25/1.67):.0f} %), flecha L/{3.9/(5*1.75*q*3.9**4/384/2e8/(107e-8*.93)):.0f}; doble pie derecho 2×4: {1.75*q*3.9**2/8/(2*38*89**2/6)*1e6:.0f} MPa (madera corriente da 7 a 10 con viento)')
print(f'  plancha: 1,71 × 4,1/2 / 4,52 = {1.71*4.1/2/4.52:.2f} kN/m contra 2,1')
n = 10; m = n * 3.9; print(f'C1 jambas: {n} × 3,9 m de 100×50×3 = {m*6.6*1.08:.0f} kg, ${m*6.6*1.08*5500/1e6:.1f} M; antepecho y dintel de cada una de las 5 ventanas (2 × 2,1–2,9 m): {2*(2.9+2.9+1.8+2.1+2.1)*6.6*1.08:.0f} kg')
