"""Uniones, techo de los autos, lo que sobra y comprobaciones a mano. Uso: /opt/homebrew/bin/python3.13 calc2.py > resultados2.txt"""
import math
import numpy as np
from acero import perfil, tubo, flexion, corte, compresion, E, OM
from modelo import Casa, EXP
D, D2, LR, UP, WH = 0.24, 0.35, 0.72, 0.70, 0.85
def tit(t): print('\n' + '=' * 6, t)

tit('5. ESTABILIDAD: cuánto depende de que marco y pilar queden rígidos')
tops = {b['id'] + '#3': [10, 11] for b in EXP['barras'] if b['tipo'] == 'pilar'}
for nom, op in (('marco–pilar rígido, techo sin cruces', {}), ('marco–pilar que gira, techo sin cruces', dict(giros=tops)), ('marco–pilar que gira, techo con cruces (plano rígido)', dict(giros=tops, diafragma='rigido'))):
    M = Casa(partir=3, **op); M.repartir_techo(D + LR); M.peso_propio(1.08); r = M.resolver(); p = M.pandeo(r)[0]; print(f'  {nom:<55} factor {p[0]:.2f}' + (f'  aumento de los momentos por moverse de lado × {1/(1-1.6/p[0]):.2f}' if p[0] > 1.6 else '  inestable o casi') + f'  se mueve {p[1]} {list(map(float, p[2]))}')
M = Casa(); M.repartir_techo(D + LR); M.peso_propio(1.08); r = M.resolver(); print('  Principal sin cortar: M sobre la maestra', round(r['barras']['principal x14.1 y0-9/3']['Mj'], 1), 'kN·m; tirón en cada ala', round(abs(r['barras']['principal x14.1 y0-9/3']['Mj']) / .23, 0), 'kN')
gr = {'principal x14.1 y0-9/3': [10, 11], 'principal x14.1 y0-9/4': [4, 5]}
for nom, g in (('sin cortar', {}), ('cortada (articulada)', gr)):
    M = Casa(giros=g)
    M.fuerza('T_14.1_9', fy=1); u = M.resolver()['u']['T_14.1_9'][1]; print(f'  Principal {nom}: 1 kN hacia el cerro en el pilar x 14,1 mueve {u*1e3:.2f} mm')

tit('6. UNIONES')
def perno(d, Fnv, Fnt, planos=1): A = math.pi * (d / 1e3)**2 / 4; return Fnv * 1e3 * A * planos / 2, Fnt * 1e3 * A / 2
# MPa: 8.8 / A325 con hilo en el corte 372 y 620; A36/A307 0,45 Fu y 0,75 Fu
for n, d, v, t in (('M12 8.8', 12, 372, 620), ('M16 8.8', 16, 372, 620), ('Ø16 A36', 16, 180, 300), ('M12 corriente (4.6)', 12, 180, 300)):
    a = perno(d, v, t); print(f'  {n:<20} corte {a[0]:.1f} kN, tracción {a[1]:.1f} kN por perno')
apl = lambda d, t, Fu=400: 2.4 * d * t * Fu / 2 / 1e3
soldadura = lambda a, L: .6 * 480 * .707 * a * L / 2 / 1e3
T1 = 2.6 * 1.2; print(f'Viga de techo–marco: tirón {T1:.1f} kN (con techo continuo), aprieta 5,1 a 6,1. 2 M12 8.8 al corte {2*perno(12,372,620)[0]:.0f} kN; aplastamiento de la pared de 2,8 mm {2*apl(12,2.79):.0f} kN; filete de 4 mm × 100 {soldadura(4,100):.0f} kN')
Hs = .312 * (D * 1.225 * 4.0 + .09 * 4); Hv = WH * 2.0 * 4.0
pl = lambda t, b: 250 * b * t * t / 4 / OM / 1e6; 
print(f'   volcamiento de la viga parada sobre 5 cm: sismo {Hs:.2f} kN × 0,15 m = {Hs*.15:.3f} kN·m; viento en y = 9 si el muro se apoya arriba {Hv:.1f} kN × 0,075 = {Hv*.075:.2f}. Placa lisa 6 × 100: {pl(6,100):.3f}; 8 × 100: {pl(8,100):.3f}; el peso solo devuelve {(D*1.225*4+.36)*.025:.3f}')
S = math.pi and 6 * 60**2 / 6; print(f'   escuadra con costilla de 6 × 60 mm: {250*6*60**2/4/OM/1e6:.2f} kN·m')
V = 13.1; e = .06; Mc = V * e; h0 = 190; Zc = 6.2 * h0**2 / 4; print(f'Principal–maestra: V {V} kN por el lado largo (D 0,35 + Lr), 7,1 por el corto. 2 M16 8.8 un plano {2*perno(16,372,620)[0]:.0f} kN; aplastamiento alma 6,2 {2*apl(16,6.2):.0f}; alma despatinada arriba y abajo: M {Mc:.2f} contra {250*Zc/OM/1e6:.1f} kN·m; filete 5 mm × 2 × 150 {2*soldadura(5,150):.0f} kN')
x = V * .05 / .07; print(f'   con la carga a 5 cm de los pernos (separados 7 cm): cada perno lleva {math.hypot(V/2, x):.1f} kN de {perno(16,372,620)[0]:.0f}')
print(f'Marco–pilar: aprieta 23 kN, levanta 7,8; 4 M12 8.8 aguantan {4*perno(12,372,620)[1]:.0f} kN; aplastamiento del marco sobre el pilar: {250*2*3.72*(100+5*7.4)/1.5/1e3:.0f} kN')
Hb = WH * 4.0 * 3.84 / 2; Ncmp = 22.5; Apl = 200 * 200; m = (200 - .95 * 75) / 2; fp = Ncmp / Apl * 1e3; print(f'Pie: 4 Ø16 a tracción {4*perno(16,180,300)[1]:.0f} kN contra 7,8 de succión; corte {4*perno(16,180,300)[0]:.0f} contra {Hb:.1f} de viento; placa 200×200: hormigón {fp:.2f} MPa, espesor que pide {m*math.sqrt(2*OM*fp/250):.1f} mm')
b = 7.8 / 4; md = b * 45; print(f'   con tirón: {b:.1f} kN por perno a 4,5 cm del pilar pide {math.sqrt(md*1e3*4*OM/(250*60)):.1f} mm → placa de 12 mm sobra; anclaje liso Ø16 con gancho ≥ 40 cm, adentro de la canasta')

tit('7. TECHO DE LOS AUTOS')
t = EXP['techoAutos']; p = t['paneles']; Lx = 3 * 1.72 + 2 * .02; Ly = 5 * 1.13 + 4 * .02
pan = 15 * 28 * 9.81e-3 / (Lx * Ly) + .03; cub = .05; tr = tubo(120, 60, 3); wt = tr['kgm'] * 9.81e-3 / .992 * 6.1 / 2; a = 3.05
print(f'Paneles {Lx:.2f} × {Ly:.2f} m, {pan:.3f} kN/m² con rieles (rieles 0,03 supuestos); cubierta 0,05 supuesta')
x0, x1, x2 = 18.1, 22.94, 29.94; px0, px1 = p['desde'][0], p['desde'][0] + Lx
def dos_tramos(w, EI, cont):
    """viga x0–x1–x2 con carga w(x); momentos y flecha por integración. cont: continua sobre el pilar del medio."""
    xs = [np.linspace(x0, x1, 1201), np.linspace(x1, x2, 1201)]; res = []
    for x in xs:
        L = x[-1] - x[0]; q = w(x); u = x - x[0]; dx = u[1]; RA = np.trapezoid(q * (L - u), u) / L; V = RA - np.concatenate([[0], np.cumsum((q[1:] + q[:-1]) / 2 * dx)]); m = np.concatenate([[0], np.cumsum((V[1:] + V[:-1]) / 2 * dx)]); res.append([u, L, m, RA, np.trapezoid(q, u) - RA])
    X = 0
    if cont:
        (u, L1, m1, *_), (v, L2, m2, *_) = res; X = -(np.trapezoid(m1 * u, u) / L1 + np.trapezoid(m2 * (L2 - v), v) / L2) / ((L1 + L2) / 3)
    out = []
    for i, (u, L, m, RA, RB) in enumerate(res):
        mm = m + X * (u / L if i == 0 else 1 - u / L); k = mm / EI; g = np.concatenate([[0], np.cumsum((k[1:] + k[:-1]) / 2 * u[1])]); d = np.concatenate([[0], np.cumsum((g[1:] + g[:-1]) / 2 * u[1])]); out.append((mm.max(), np.abs(d - d[-1] * u / L).max(), L, RA + (X / L if i == 0 else -X / L), RB - (X / L if i == 0 else -X / L)))
    return X, out
def carga(q, own, cD=1.0, pn=True): return lambda x: cD * (cub * a + wt + own + (pan * Ly / 2 * ((x >= px0) & (x <= px1)) if pn else 0 * x)) + q * a
LRr = LR * (1 - .008 * 21.4); BAJA = .54 * .85 * 1.2; print(f'Peso {float(carga(0, .16)(np.array([26.]))[0]):.2f} kN/m bajo paneles y {float(carga(0, .16)(np.array([20.]))[0]):.2f} donde no; sobrecarga {LR*a:.2f} kN/m ({LRr*a:.2f} si se reduce por área); viento hacia abajo de techo abierto {BAJA:.2f} kN/m² (de memoria)')
print(f"{'viga de borde':<16}{'kg/m':>6} | tramo suelto 7 m: uso, flecha | continua en el pilar del medio: uso, flecha")
opc = [('160x120x%d' % k) for k in (3, 4, 5, 6, 8, 10)] + ['200x100x4', '200x100x5', '150x150x5', 'IPE 180', 'IPE 200', 'IPE 220', 'IPE 240']; AUT = {}
for n in opc:
    s = perfil(n); own = s['kgm'] * 9.81e-3; EI = E * s['Iy']; Lb = 1.0; sal = []
    for cont in (0, 1):
        X, o = dos_tramos(carga(LR, own), EI, cont); m = max(o[0][0], o[1][0], abs(X)); sal += [m / flexion(s, Lb), o[1][2] / o[1][1], o[1][1] * 1e3]; AUT[n, cont] = (X, o)
    X, o = dos_tramos(lambda x: carga(.75 * LR + .75 * BAJA, own)(x), EI, 1); v = max(o[1][0], abs(X)) / flexion(s, Lb)
    print(f"{n:<16}{s['kgm']:6.1f} |  {sal[0]*100:4.0f} %  {sal[2]:5.1f} mm L/{sal[1]:.0f}  |  {sal[3]*100:4.0f} %  {sal[5]:5.1f} mm L/{sal[4]:.0f}  | con viento abajo {v*100:.0f} %")
s = perfil('160x120x4'); X, o = AUT['160x120x4', 0]; print('   a mano, 7 m con carga pareja de', round(float(carga(LR, .16)(np.array([26.]))[0]), 2), 'kN/m: M', round(float(carga(LR, .16)(np.array([26.]))[0]) * 49 / 8, 1), 'I', round(s['Iy'] * 1e8), 'cm4, Madm', round(flexion(s, 1), 1))
print('   solo peso, sin sobrecarga: ', *(f"{n} suelto {dos_tramos(carga(0, .16), E*perfil(n)['Iy'], 0)[1][1][1]*1e3:.0f} mm, continua {dos_tramos(carga(0, .16), E*perfil(n)['Iy'], 1)[1][1][1]*1e3:.0f} mm;" for n in ('160x120x4', 'IPE 200')))
print('Transversales, 5,88 m cada 0,992 m, con paneles y sin paneles')
for n in ('120x60x2', '120x60x3', '120x60x4', '150x50x3', '150x50x4', '150x100x3', '150x100x4'):
    s = perfil(n); w = lambda q, pn: (cub + pan * pn + q) * .992 + s['kgm'] * 9.81e-3; f = lambda w: 5 * w * 5.88**4 / (384 * E * s['Iy']); W = w(LR, 1); W0 = w(LR, 0); print(f"  {n:<11}{s['kgm']:5.1f} kg/m  uso {W*5.88**2/8*(1/flexion(s,5.88)+.119/flexion(s,5.88,eje='z'))*100:4.0f} %  {f(W)*1e3:5.1f} mm L/{5.88/f(W):.0f}   sin paneles L/{5.88/f(W0):.0f}   solo peso {f(w(0,1))*1e3:.0f} mm")
print('Succión'); WD = {}
for up in (UP, 1.0):
    X, o = dos_tramos(lambda x: up * a - carga(0, .16, .6)(x), 1, 1); Rm = o[0][4] + o[1][3]; Re = o[1][4]; Rc = o[0][3]
    X2, o2 = dos_tramos(lambda x: up * a - carga(0, .16, .6, pn=False)(x), 1, 1); Rm2 = o2[0][4] + o2[1][3]
    zz = .9 * .9 * 1.0 * 24; print(f"  {up}: tirón por pilar x 22,94: {Rm:.1f} kN (sin paneles puestos {Rm2:.1f}); x 29,94: {Re:.1f}; contra la casa {Rc:.1f}. Zapata 90×90×100 pesa {zz:.1f}, × 0,6 = {.6*zz:.1f} → uso {Rm/(.6*zz)*100:.0f} % (sin paneles {Rm2/(.6*zz)*100:.0f} %)")
X, o = dos_tramos(carga(LR, .16), 1, 1); print(f"Aprieta D+Lr: pilar x 22,94 {o[0][4]+o[1][3]:.1f} kN, x 29,94 {o[1][4]:.1f}, contra la casa {o[0][3]:.1f} en cada borde (continua); suelta {dos_tramos(carga(LR,.16),1,0)[1][0][3]:.1f}")
Rcasa = max(o[0][3], dos_tramos(carga(LR, .16), 1, 0)[1][0][3])
print('Pilares 120x120x4 sin cruces, pies empotrados (mástil), alto hasta el eje de la viga, desde z −0,10')
hc, hf = [z - .035 - .12 - .08 + .1 for z in (t['alturaCubierta']['cerro'], t['alturaCubierta']['frente'])]
Atot = 11.9 * 6.1; P = cub * Atot + pan * Lx * Ly + tr['kgm'] * 9.81e-3 * 6.1 * 13 + 2 * 11.84 * .16 + 4 * .14 * 1.6; print(f'  altos {hc:.2f} y {hf:.2f} m; peso {P:.1f} kN')
for n in ('120x120x4', '120x120x5', '150x150x4', '150x150x5', '200x200x5'):
    s = perfil(n); k = [3 * E * s['Iy'] / h**3 for h in (hc, hf)]; Kt = 2 * sum(k); sal = []
    for R, C in ((3, .312), (2, .468), ('3, suelo C', .252)):
        F = C * P; d = F / Kt; Mb = d * k[0] * hc; N = o[0][4] + o[1][3]; Nd = .35 * N; sal.append(f"R={R}: F {F:.1f} kN, pie {Mb:.1f} kN·m ({(Mb/flexion(s, 3) + Nd/compresion(s, 2.1*hf, 2.1*hf)/2)*100:.0f} %), se corre {d*1e3:.0f} mm (tope {2*hc:.1f})")
    print(f"  {n:<11} {s['kgm']:.1f} kg/m | D+Lr con K 2,1: {N/compresion(s, 2.1*hf, 2.1*hf)*100:.0f} % | " + ' | '.join(sal))
s = perfil('120x120x4'); k = [3 * E * s['Iy'] / h**3 for h in (hc, hf)]; F = .312 * P; Mb = F / (2 * sum(k)) * k[0] * hc; Nz = P / 4 + .81 * 24; ez = (Mb + F / (2 * sum(k)) * k[0] * 1.0) / Nz; print(f'  volcamiento de la zapata de 90 en el pilar corto (R 3): momento abajo {ez*Nz:.1f} kN·m, carga {Nz:.1f}, excentricidad {ez:.2f} m (tercio central {0.9/6:.2f}, borde {.45:.2f})')
print('  si los pies fueran articulados y sin cruces: no hay nada que lo pare de lado (mecanismo)')
q = perfil('100x100x4'); print(f'  Colgarlo de los pilares x 18 (y 0 y 5,94) les suma {Rcasa:.1f} kN: 18_5.94 pasa de 7,5 a {7.5+Rcasa:.1f} kN; con 10 cm de excentricidad +{Rcasa*.1:.2f} kN·m ({Rcasa*.1/flexion(q,3.47)*100:.0f} % más)')

tit('8. LO QUE SOBRA')
def ahorro(nom, de, a_, m): 
    k = m * (perfil(de)['kgm'] - perfil(a_)['kgm']); print(f'  {nom:<46} {de} → {a_}: {k*1.08:5.0f} kg, solo material ${k*1.08*1700/1e3:,.0f} mil, con la tarifa entera ${k*1.08*5500/1e3:,.0f} mil')
ahorro('Vigas de techo', '150x50x3', '150x50x2', 163.8); ahorro('Principal', 'IPE 240', 'IPE 200', 9); ahorro('Principal y maestra', 'IPE 240', 'IPE 200', 14.3); ahorro('Marcos cortos del cerro (5)', '200x100x4', '200x100x3', 5 * 3.18); ahorro('Todos los marcos', '200x100x4', '200x100x3', 49.16); ahorro('Pilares del pasillo', '75x75x4', '75x75x3', 27.83); ahorro('Dintel', '200x100x4', '150x50x3', 1.8)
for nom, L, ac, perf, Pp, Lb in (('Principal 5,88 m con IPE 200', 5.88, 3.6, 'IPE 200', (), 1.13), ('Maestra con IPE 200', 5.3, 1.185, 'IPE 200', ((18.4, 1.4),), 3.9), ('Maestra con IPE 220', 5.3, 1.185, 'IPE 220', ((18.4, 1.4),), 3.9), ('Marco x 4,1 con 200x100x3', 4.55, 4.0, '200x100x3', (), 1.13), ('Marco cerro x 9,2 con 200x100x3', 3.18, 3.2, '200x100x3', (), 1.13), ('Marco cerro x 9,2 con 150x50x3', 3.18, 3.2, '150x50x3', (), 1.13)):
    s = perfil(perf); w = (D + LR) * ac + s['kgm'] * .0106 + .08 * ac; x = np.linspace(0, L, 801); m = w * x * (L - x) / 2
    for p_, c in Pp: m = m + np.where(x < c, p_ * (L - c) / L * x, p_ * c / L * (L - x))
    k = m / (E * s['Iy']); g = np.concatenate([[0], np.cumsum((k[1:] + k[:-1]) / 2 * x[1])]); d = np.concatenate([[0], np.cumsum((g[1:] + g[:-1]) / 2 * x[1])]); f = np.abs(d - d[-1] * x / L).max(); print(f'  {nom:<34} uso {m.max()/flexion(s, Lb)*100:.0f} %  flecha L/{L/f:.0f}')
print('  Lo que se agrega: viga acostada 150x50x3 en y = 9:', round(18 * perfil('150x50x3')['kgm'] * 1.08), 'kg = $', round(18 * perfil('150x50x3')['kgm'] * 1.08 * 5.5), 'mil; en y = 0 lo mismo')
for n in ('IPE 200', 'IPE 220', '200x100x5'): print(f"  Autos, bordes a {n}: {2*11.84*(perfil(n)['kgm']-perfil('160x120x4')['kgm'])*1.08:+.0f} kg = $ {2*11.84*(perfil(n)['kgm']-perfil('160x120x4')['kgm'])*1.08*5.5:+.0f} mil")
for n in ('150x100x3', '150x50x4', '150x50x3'): print(f"  Autos, transversales a {n}: {13*6*(perfil(n)['kgm']-perfil('120x60x3')['kgm'])*1.08:+.0f} kg = $ {13*6*(perfil(n)['kgm']-perfil('120x60x3')['kgm'])*1.08*5.5:+.0f} mil")
print(f"  Autos, pilares a 150x150x5: {sum((hc, hf))*2*(perfil('150x150x5')['kgm']-perfil('120x120x4')['kgm'])*1.08:+.0f} kg = $ {sum((hc, hf))*2*(perfil('150x150x5')['kgm']-perfil('120x120x4')['kgm'])*1.08*5.5:+.0f} mil")

tit('9. BORDE DE ARRIBA DE LOS MUROS (viento contra el muro, paneles parados del piso al techo)')
for y, h, L, an in ((9, 3.98, 4.1, .665), (0, 2.9, 3.9, .625)):
    for n in ('150x50x3', '150x100x3', '150x100x4'):
        s = perfil(n); pp = s['kgm'] * 9.81e-3; f = lambda w: 5 * w * L**4 / (384 * E * s['Iz']); u = lambda wv, wh: (wv * L * L / 8) / flexion(s, L) + (wh * L * L / 8 + .119 * wv * L * L / 8) / flexion(s, L, eje='z')
        sal = [f"viento {p}: uso {max(u(D*an+pp, p*h/2), u((D+.75*LR)*an+pp, .75*p*h/2))*100:.0f} %, L/{L/f(p*h/2):.0f}" for p in (WH, .60)]; print(f"  y {y} {n:<10} {' | '.join(sal)} | suma {18*(s['kgm']-perfil('150x50x3')['kgm'])*1.08:.0f} kg, $ {18*(s['kgm']-perfil('150x50x3')['kgm'])*1.08*5.5:.0f} mil")
s = perfil('200x100x4'); w = WH * 3.4 / 2; m = w * 4.55**2 / 8; print(f"  Marco x 0 (200x100x4) recibiendo el muro del costado: uso {m/flexion(s,4.55,eje='z')*100:.0f} % de lado, L/{4.55/(5*w*4.55**4/(384*E*s['Iz'])):.0f} (más {19} % del peso)")

tit('10. AUTOS CON PÓRTICOS: pilares empotrados abajo y soldados arriba a la viga')
def portico(col, viga, L, h, F):  # F por pórtico de 2 pilares
    c, v = perfil(col), perfil(viga); k = (v['Iy'] / L) / (c['Iy'] / h); K = 24 * E * c['Iy'] / h**3 * (1 + 6 * k) / (4 + 6 * k); return F / K * 1e3, k
for col in ('120x120x4', '120x120x5', '150x150x4', '150x150x5'):
    for R, C in ((3, .312), (2, .468)):
        F = C * P / 2; dy, k = portico(col, '200x100x4', 5.88, (hc + hf) / 2, F); dx = portico(col, 'IPE 200', 7.0, hf, F)[0]; print(f'  {col} R={R}: hacia el frente {dy:.1f} mm, a lo largo {dx:.1f} mm (tope {2*(hc+hf)/2:.1f} y {2*hf:.1f})')
print(f"  Dos vigas 200x100x4 en vez de dos transversales: +{2*5.88*(perfil('200x100x4')['kgm']-perfil('150x50x3')['kgm'])*1.08:.0f} kg = $ {2*5.88*(perfil('200x100x4')['kgm']-perfil('150x50x3')['kgm'])*1.08*5.5:.0f} mil")
kc = portico('120x120x4', '200x100x4', 5.88, (hc + hf) / 2, 1)[1]
for lado in (1.0, 1.1, 1.2): print(f'  zapata {lado:.1f} × {lado:.1f} × 1,0: 0,6 × peso {lado*lado*24*.6:.1f} kN contra 12,8 a 13,7 de tirón')
print(f"  Dos pilares propios junto a la casa: {2*(hc+hf)/2*perfil('120x120x4')['kgm']*1.08:.0f} kg = $ {2*(hc+hf)/2*perfil('120x120x4')['kgm']*1.08*5.5:.0f} mil, más dos zapatas (≈ $ 340 mil a la tarifa de una de 60)")

tit('11. COMPROBACIÓN A MANO')
s = perfil('150x50x3'); w = (.24 + .72) * 1.225 + 8.96 * .00981; print(f'a) Viga de techo y 4,48: w = 0,96 × 1,225 + 0,088 = {w:.3f}; M = wL²/8 = {w*4.1**2/8:.2f} kN·m (el marco espacial da 2,67). Capacidad: 0,93 × 51,4 cm³ × 250 / 1,67 = {.93*51.4*250/1.67/1e3:.2f} (el programa, con pandeo lateral, {flexion(s,4.1):.2f})')
print(f'b) Pilar x 4,1 del frente: w = 0,85 × 4,0 = 3,4; M = 3,4 × 3,84²/8 = {3.4*3.84**2/8:.2f}; capacidad 0,93 × 88,3 × 250 / 1,67 = {.93*88.3*250/1.67/1e3:.2f} (programa {flexion(perfil("150x100x5"),3.84,eje="z"):.2f})')
print(f'c) Maestra: P = 18,4 a 1,4 m de 5,3 → M = 18,4 × 1,4 × 3,9 / 5,3 = {18.4*1.4*3.9/5.3:.1f}; más 1,56 × 1,4 × 3,9 / 2 = {1.56*1.4*3.9/2:.1f} → {18.4*1.4*3.9/5.3+1.56*1.4*3.9/2:.1f} (programa 23,2)')
print(f'd) Succión: 0,70 × 18,2 × 9,2 = {.7*18.2*9.2:.0f} kN; peso 0,24 × 167,4 + 3.030 kg × 9,81 = {.24*167.4+3030*.00981:.0f}; 0,6 × 70 = 42; faltan 75')
print(f'e) Viga de 7 m de los autos: 3,23 × 7²/8 = {3.23*49/8:.1f} contra 16,5; flecha 5wL⁴/384EI = {5*3.23*7**4/(384*2e8*743e-8)*1e3:.0f} mm (con la carga exacta por tramos, 67)')

tit('12. COSTO DEL ARREGLO DE LOS AUTOS (contra los espesores supuestos) Y RIGIDEZ DEL PROGRAMA COMÚN')
kgs = {'bordes a IPE 200': 2 * 11.84 * (perfil('IPE 200')['kgm'] - perfil('160x120x4')['kgm']), 'transversales a 150x50x3': 13 * 6 * (perfil('150x50x3')['kgm'] - perfil('120x60x3')['kgm']),
       'dos vigas 200x100x4 entre pilares': 2 * 5.88 * (perfil('200x100x4')['kgm'] - perfil('150x50x3')['kgm']), 'pilares a 150x150x4': 2 * (hc + hf) * (perfil('150x150x4')['kgm'] - perfil('120x120x4')['kgm'])}
for k, v in kgs.items(): print(f'  {k:<36} +{v*1.08:.0f} kg = $ {v*1.08*5.5:.0f} mil')
z = 4 * (1.1**2 - .9**2) * 1.0; tot = sum(kgs.values()) * 1.08 * 5.5 + z * 180; print(f'  zapatas de 90 a 110: +{z:.1f} m³ = $ {z*180:.0f} mil\n  total +{sum(kgs.values())*1.08:.0f} kg, $ {tot:.0f} mil')
for n in ('150x50x3', '200x100x4', '100x100x4', 'IPE 240'): print(f"  {n}: I del expediente / I de cálculo = {EXP['secciones'][n]['Iy']/perfil(n)['Iy']:.2f}")
s = perfil('150x100x5'); print(f"  Pilar del frente con acero de 317: {57*flexion(s,3.84,eje='z')/flexion(s,3.84,317,'z'):.0f} % en vez de 57 %")
