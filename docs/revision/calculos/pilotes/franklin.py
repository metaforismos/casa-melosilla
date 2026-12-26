"""Medidas de Franklin para el piso en el aire (WhatsApp, 25-dic-2026) sobre la planta de la V53 de prueba.
Pilotes 150x150x4, viga maestra IPE 140, viguetas 150x50x4 cada 1,5 m, losa colaborante con 6 cm de hormigón sobre la cresta y plumavit.
Predimensión de Claude: sin sismo, viento, nieve ni uniones. No reemplaza al calculista. Correr: python3 franklin.py"""
E, FI = 200000, 0.9
# --- cargas, kPa ---
PLANCHA, HORM = 0.08, 0.095 * 25            # 95 L/m2: la de 5 cm sobre la cresta lleva 85 (lista de materiales) y suma 1 cm
D = HORM + PLANCHA + 0.40 + 0.50 + 0.10     # piso pegado, tabiques, aislante y viguetas
L = 2.0                                     # sobrecarga de vivienda, NCh1537
DT, LT = 0.43, 0.72                         # techo, los de ../escalon/vigas.py
MURO = 0.45 * 3.5                           # muro del frente, kN/m
LUZ, VUELO = 8.6 - 5.45, 9.0 - 8.6          # de la viga de fundación a la maestra, y lo que sobra hasta la fachada
TECHO = (8.9 - 5.3) / 2 + 0.2               # m de techo que llegan a la fachada
BRAZO = (LUZ + VUELO - 0.06) / LUZ          # la fachada va en la punta del vuelo
print(f'piso: propio {D:.2f} kPa, sobrecarga {L} kPa · luz de la vigueta {LUZ:.2f} m, vuelo {VUELO:.2f} m')


def tubo(h, b, t):
    r = 0.95                                # esquinas redondeadas, aproximado
    hi, bi = h - 2 * t, b - 2 * t
    return dict(I=(b * h**3 - bi * hi**3) / 12 * r, Z=(b * h * h - bi * hi * hi) / 4 * r, kg=(b * h - bi * hi) * 7.85e-3)


IPE = {'IPE 140': dict(I=541e4, Z=88.3e3, kg=12.9), 'IPE 180': dict(I=1317e4, Z=166e3, kg=18.8), 'IPE 200': dict(I=1943e4, Z=221e3, kg=22.4)}
flecha = lambda w, l, i: 5 * w * (l * 1e3)**4 / (384 * E * i)

print('\nVIGUETA 150x50x4 (Fy 270), apoyada en la viga de fundación y en la maestra')
v = tubo(150, 50, 4)
print(f'  {v["kg"]:.1f} kg/m, I {v["I"]/1e4:.0f} cm4, Z {v["Z"]/1e3:.0f} cm3')
for s in (1.0, 1.2, 1.5):
    wd, wl, wh = D * s, L * s, (HORM + PLANCHA) * s
    punta = 0.9 * (MURO + DT * TECHO) * s   # lo que descarga la fachada en la punta alivia el centro
    mu = (1.2 * wd + 1.6 * wl) * LUZ**2 / 8 - (0.9 * wd * VUELO**2 / 2 + punta * (VUELO - .06)) / 2
    print(f'  cada {s} m: resistencia {mu / (FI * 270 * v["Z"] / 1e6) * 100:.0f} % · baja {flecha(wd + wl, LUZ, v["I"]):.0f} mm en total (límite L/300 {LUZ*1e3/300:.0f}), '
          f'{flecha(wh, LUZ, v["I"]):.0f} al hormigonar, {flecha(wl, LUZ, v["I"]):.0f} con gente y muebles (límite L/360 {LUZ*1e3/360:.0f})')

print('\nMAESTRA bajo la casa (Fy 250)')
f = (LUZ + VUELO)**2 / (2 * LUZ)            # m de piso que carga
g = D * f + (MURO + DT * TECHO) * BRAZO + 0.13
q, qt = L * f, LT * TECHO * BRAZO
u = 1.2 * g + 1.6 * q + 0.5 * qt
print(f'  carga {f:.2f} m de piso, el muro del frente y {TECHO:.1f} m de techo: propio {g:.1f}, uso {q:.1f}, techo {qt:.1f} kN/m; mayorada {u:.1f}')
for n, p in IPE.items():
    for l in (2.4, 2.6, 2.7, 3.0, 3.6):
        r = lambda k: u * l * l / k / (FI * 250 * p['Z'] / 1e6) * 100
        serv = flecha(g + .75 * q + .75 * qt, l, p['I'])
        print(f'  {n}, pilotes cada {l} m: resistencia {r(8):.0f} % de un tramo, {r(10):.0f} % corrida · baja {serv:.0f} mm de un tramo, {serv*.55:.0f} corrida (límite L/300 {l*1e3/300:.0f})')
for n, p in IPE.items():
    cap = FI * 250 * p['Z'] / 1e6
    print(f'  {n}: hasta {(8*cap/u)**.5:.2f} m de un tramo, {(10*cap/u)**.5:.2f} corrida')

print('\nPILOTE Y BASE, cada 2,6 y 3,6 m')
for l in (2.6, 3.6):
    n = (g + q + qt) * l * 1.1
    print(f'  cada {l}: {n:.0f} kN por pilote, {n / (2336 * .95):.3f} kN/mm2 ({n*1e3/(2336*.95)/250*100:.0f} % de Fy) · base de 80x80: {n/.64:.0f} kPa')
