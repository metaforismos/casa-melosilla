# ¿Alcanzan los muros y las vigas si la casa fuera de madera con placa estructural en vez de esqueleto de acero? Prueba rápida, no un cálculo firmado.
# Uso: python3 docs/revision/calculos/materialidad/madera.py   (kN, m). Medidas de modelo/v58.json; pesos y norma de ../estructura/.
import json, pathlib
m = json.load(open(pathlib.Path(__file__).parents[4] / 'modelo/v58.json'))
alto = lambda y: 2.52 + (3.58 - 2.52) * y / 9                       # del piso a la solera de arriba: cielo de 2,42 y 3,48 m, más 10 cm
CORTE = {150: 3.5, 100: 5.1, 75: 6.6}                               # kN/m admisibles con sismo, OSB de 11,1 mm y clavo de 8d cada 150, 100 y 75 mm (SDPWS), de un solo lado
PINO = 0.95                                                          # rebaja por densidad del pino radiata

def tramos(w):                                                       # pedazos de muro llenos de piso a techo
    (x0, y0), (x1, y1) = w['de'], w['a']; h = y0 == y1; a, b = (x0, x1) if h else (y0, y1); q = []; p = a
    for d, f in sorted({(v['de'], v['a']) for v in w.get('vanos', [])}):
        if d > p: q.append((p, d))
        p = max(p, f)
    if b > p: q.append((p, b))
    return h, (y0 if h else x0), q
lineas = {'x': {}, 'y': {}}
for w in m['muros']:
    if 'base' in w or not (w.get('ext') or w.get('alto') == 'techo'): continue
    h, donde, q = tramos(w)
    for a, b in q:
        H = alto(donde if h else (a + b) / 2); L = b - a
        if H / L <= 3.5: lineas['x' if h else 'y'].setdefault(donde, []).append((a, b, L * min(1, 2 * L / H), H))  # angosto: se rebaja 2b/h

for nombre, C, pesos in [('madera (R 5,5), peso del informe', .208, dict(techo=40.6, vigas=18, tab=36.7, cer=7.7, ext=43.4)), ('madera, contando los muros enteros', .208, dict(techo=40.6, vigas=18, tab=73.4, cer=15.4, ext=86.8)),
                         ('panel SIP sin clasificar (R 2), peso del informe', .468, dict(techo=40.6, vigas=18, tab=36.7, cer=7.7, ext=43.4))]:
    P = sum(pesos.values()); print(f'\n{nombre}: peso {P:.0f} kN, sismo {C * P:.0f} kN por lado')
    for eje, largo, ancho in [('x', 9, 18), ('y', 18, 9)]:
        L = lineas[eje]; ys = sorted(L); par = (pesos['techo'] + pesos['vigas'] + pesos['tab'] + pesos['cer']) / largo; ml = pesos['ext'] / 54
        K = {y: sum(t[2] for t in L[y]) for y in ys}; Kt = sum(K.values()); cr = sum(y * k for y, k in K.items()) / Kt; J = sum(k * (y - cr) ** 2 for y, k in K.items()); V = C * P
        for i, y in enumerate(ys):
            a = (ys[i - 1] + y) / 2 if i else 0; b = (ys[i + 1] + y) / 2 if i < len(ys) - 1 else largo
            flex = C * (par * (b - a) + ml * (2 * (b - a) + (ancho if i in (0, len(ys) - 1) else 0)))        # techo blando: cada muro toma lo suyo
            e = abs(largo / 2 - cr) + .1 * largo; rig = V * K[y] / Kt + V * e * K[y] * abs(y - cr) / J                # techo rígido con torsión
            v = max(flex, rig) / K[y]; clavo = next((s for s, c in CORTE.items() if v <= c * PINO), None)
            H = L[y][0][3]; peor = max(L[y], key=lambda t: v * t[2] / (t[1] - t[0]) * t[3]); tiron = v * peor[2] / (peor[1] - peor[0]) * peor[3]
            print(f'  {eje}: muro en {y:5.2f} | lleno {K[y]:5.2f} m | pide {max(flex, rig):5.1f} kN = {v:4.1f} kN/m | ' + (f'un lado, clavo cada {clavo} mm' if clavo else 'NO alcanza con una placa' + (', con dos sí' if v <= 2 * CORTE[75] * PINO else ' ni con dos')) + f' | anclaje de punta hasta {tiron:.0f} kN')

print('\nMovimiento del frente (y 9), techo blando, límite 0,002 h en el centro y 0,003 h en el borde')
F = lineas['x'][9]
Kf = sum(t[2] for t in F); ysx = sorted(lineas['x']); dem = .208 * ((40.6 + 18 + 36.7 + 7.7) / 9 * (9 - (9 + ysx[-2]) / 2) + 43.4 / 54 * (2 * (9 - (9 + ysx[-2]) / 2) + 18))
for a, b, ef, H in F:
    L = b - a; v = dem * ef / Kf / L                                     # kN/m en ese pedazo
    vp, hp, bp = v * 68.52, H * 3.281, L * 3.281                        # a pulgadas y libras: la fórmula de SDPWS 4.3-1 está así
    d = 8 * vp * hp ** 3 / (1.1e6 * 16.5 * bp) + vp * hp / (1000 * 15) + hp * (vp * hp / 40000) / bp  # 2 pies derechos de 2×6; Ga 15 (clavo cada 150); anclaje de 40 kip/in, holgado
    print(f'  de {a:5.2f} a {b:5.2f}: {v:4.1f} kN/m, se mueve {d * 25.4:4.1f} mm; límites {2 * H:.1f} y {3 * H:.1f}')

ang = sum(t[2] for t in F if t[1] - t[0] > 1.1); print(f'  sin contar los dos pedazos de 1,05 m: {dem / ang:.1f} kN/m; admite {CORTE[75] * PINO:.1f} con clavo cada 75 mm')

print('\nVigas (peso 0,24 + madera 0,12; sobrecarga 0,72 kN/m²; tensión admisible con sobrecarga de techo: pino G1 9,4 MPa, laminada 12 MPa)')
for n, b, h, L, s, f, E in [('pino 2×8" cada 1,22 m, dormitorios', .041, .185, 4.40, 1.22, 9.4, 9e6), ('pino 2×8" cada 0,61 m, dormitorios', .041, .185, 4.40, .61, 9.4, 9e6), ('pino 2×8" cada 1,22 m, lado del cerro', .041, .185, 3.04, 1.22, 9.4, 9e6),
                            ('laminada 12×28 cada 1,22 m, living', .12, .28, 4.60, 1.22, 12, 1e7), ('laminada 9×23 cada 1,22 m, dormitorios', .09, .23, 4.40, 1.22, 12, 1e7)]:
    q = 1.08 * s; M = q * L * L / 8; S = b * h * h / 6; I = S * h / 2
    print(f'  {n:40s} {M / S / 1000:5.1f} MPa = {100 * M / S / 1000 / f:3.0f} % | baja {5 * q * L ** 4 / 384 / E / I * 1000:4.1f} mm = L/{L / (5 * q * L ** 4 / 384 / E / I):.0f}')
q = 4.6 * 1.08; L = 7.2; M = q * L * L / 8; print(f'  viga de fierro del living W250×38,5, 7,2 m: {M:.0f} kN·m = {M / 457e-6 / 1000:.0f} MPa de 150 | baja {5 * q * L ** 4 / 384 / 2e8 / 6e-5 * 1000:.0f} mm = L/{L / (5 * q * L ** 4 / 384 / 2e8 / 6e-5):.0f}')
