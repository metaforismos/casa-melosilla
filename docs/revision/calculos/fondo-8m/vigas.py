"""Predimensionamiento de las vigas de techo, casa de 9 m contra 8 m. No es memoria de cálculo.

Método: tensiones admisibles, NCh1198. Cargas: NCh1537 (techo 1,0 kPa reducido por pendiente).
Material: madera laminada Hilam, propiedades admisibles publicadas por Arauco según NCh2165:2023.
"""
from math import ceil

S = 1.20            # separación entre vigas, m (modelo)
PEND = 0.12         # pendiente del techo
# Peso propio del techo, kPa (supuesto, por capa)
CAPAS = {
    'plancha prepintada 0,4 mm': 0.04,
    'listones 2x2 y membrana': 0.02,
    'panel SIP 160 mm (2 OSB 11 mm + EPS)': 0.18,
    'cielo yeso-cartón RF 15 mm': 0.13,
    'estructura del cielo, focos y cables': 0.06,
}
D = sum(CAPAS.values())                 # 0,43 kPa
LR = 1.0 * (1 - 2.33 * PEND)            # NCh1537 7.2: C_alfa = 1 - 2,33 tg(alfa); A trib. < 20 m2 -> CA = 1
GAMA = 5.0                              # kN/m3, laminada de pino radiata (densidad de referencia 500 kg/m3)

MAT = {  # MPa. Arauco Hilam, «Propiedades admisibles 2026» (NCh2165:2023)
    'mle24c (a pedido)': dict(Ff=11.4, Fcz=1.7, Fcn=1.5, E=11000),
    'mle20h (estándar)': dict(Ff=9.5, Fcz=1.7, Fcn=1.5, E=8400),
}
KD_TOTAL, KD_PERM = 1.25, 0.90          # duración de la carga: sobrecarga de techo (días) y permanente


def revisar(b, h, L, mat, s=S, cont=1.0, flu=0.0):
    """b, h en mm; L en m. cont: factor de flecha por continuidad (1 = simplemente apoyada). flu: fluencia sobre la carga permanente."""
    m = MAT[mat]
    pp = b * h * 1e-6 * GAMA
    g, q = D * s + pp, LR * s
    w = g + q
    M, V = w * L**2 / 8, w * L / 2
    W, I = b * h**2 / 6, b * h**3 / 12
    khf = min(1.0, (300 / h) ** (1 / 9))
    sig, tau = M * 1e6 / W, 1.5 * V * 1e3 / (b * h)
    sig_g = g * L**2 / 8 * 1e6 / W
    fl = lambda carga: cont * 5 * carga * (L * 1e3) ** 4 / (384 * m['E'] * I)
    d_tot, d_q = fl(g) * (1 + flu) + fl(q), fl(q)
    usos = {
        'flexión': sig / (m['Ff'] * KD_TOTAL * khf),
        'flexión perm.': sig_g / (m['Ff'] * KD_PERM * khf),
        'corte': tau / (m['Fcz'] * KD_TOTAL),
        'flecha total L/300': d_tot / (L * 1e3 / 300),
        'flecha sobrecarga L/360': d_q / (L * 1e3 / 360),
    }
    return dict(w=w, g=g, q=q, M=M, V=V, sig=sig, d_tot=d_tot, usos=usos, manda=max(usos, key=usos.get), uso=max(usos.values()), razon=L * 1e3 / d_tot)


def minimo(b, L, mat, **k):
    for h in range(180, 901, 30):       # láminas de 30 mm: alturas en múltiplos de 30
        r = revisar(b, h, L, mat, **k)
        if r['uso'] <= 1.0:
            return h, r
    return None, None


print(f'Cargas: permanente {D:.2f} kPa + peso propio de la viga; sobrecarga de techo {LR:.2f} kPa; vigas cada {S} m')
for capa, v in CAPAS.items():
    print(f'   {capa}: {v:.2f}')

print('\n1. La viga de hoy (12 x 28) sin apoyo')
for nombre, L in (('casa 9 m, luz 8,9', 8.9), ('casa 8 m, luz 7,9', 7.9)):
    for mat in MAT:
        r = revisar(120, 280, L, mat)
        print(f'   {nombre} · {mat}: w = {r["w"]:.2f} kN/m, M = {r["M"]:.1f} kN·m, flexión {r["sig"]:.1f} MPa, flecha {r["d_tot"]:.0f} mm (L/{r["razon"]:.0f}); '
              + ', '.join(f'{k} {v*100:.0f} %' for k, v in r['usos'].items()))

print('\n2. Altura mínima sin apoyo intermedio (múltiplos de 30 mm)')
for mat in MAT:
    for b in (90, 120, 140, 160):
        fila = []
        for nombre, L in (('9 m', 8.9), ('8 m', 7.9)):
            for flu, et in ((0.0, 'sin fluencia'), (0.5, 'con fluencia 50 % de la permanente')):
                h, r = minimo(b, L, mat, flu=flu)
                fila.append(f'{nombre} {et}: {b}x{h} (manda {r["manda"]}, {r["uso"]*100:.0f} %)')
        print(f'   {mat} · ancho {b}: ' + ' | '.join(fila))

print('\n3. Con vigas más juntas (cada 0,60 m), mle24c')
for b in (65, 90):
    for nombre, L in (('9 m', 8.9), ('8 m', 7.9)):
        h, r = minimo(b, L, 'mle24c (a pedido)', s=0.6, flu=0.5)
        print(f'   {nombre}: {b}x{h} cada 0,60 m (manda {r["manda"]})')

print('\n4. Con apoyo al medio (dos tramos continuos): la viga')
for nombre, L in (('9 m, tramos de 4,45', 4.45), ('8 m, tramos de 3,95', 3.95)):
    # dos tramos iguales continuos: momento máx. (negativo) = wL²/8, flecha = 0,415 de la simple
    for b, h in ((120, 280), (90, 180), (120, 180), (120, 210)):
        r = revisar(b, h, L, 'mle20h (estándar)', cont=0.415, flu=0.5)
        print(f'   {nombre}: {b}x{h} mle20h -> uso {r["uso"]*100:.0f} % (manda {r["manda"]})')

print('\n5. La viga maestra que daría ese apoyo en el living (6,1 m entre el muro del costado y el tabique del hall), mle24c')
for nombre, Lt in (('9 m', 4.45), ('8 m', 3.95)):
    R = 1.25 * (D + LR) * Lt            # kN por metro de maestra: reacción central de dos tramos continuos, por metro de ancho
    Rg, Rq = 1.25 * D * Lt, 1.25 * LR * Lt
    for b in (140, 185):
        for h in range(300, 901, 30):
            pp = b * h * 1e-6 * GAMA
            L = 6.2
            w = R + pp
            M = w * L**2 / 8
            m = MAT['mle24c (a pedido)']
            khf = min(1, (300 / h) ** (1 / 9))
            sig = M * 1e6 / (b * h**2 / 6)
            I = b * h**3 / 12
            d = 5 * ((Rg + pp) * 1.5 + Rq) * (L * 1e3) ** 4 / (384 * m['E'] * I)
            if sig <= m['Ff'] * KD_TOTAL * khf and d <= L * 1e3 / 300:
                print(f'   casa {nombre}: carga {w:.1f} kN/m -> maestra {b}x{h} (flexión {sig:.1f} MPa, flecha {d:.0f} mm = L/{L*1e3/d:.0f}); reacción en cada extremo {w*L/2:.0f} kN')
                break

print('\n6. Reacciones sobre los muros (viga sin apoyo, 12 x 42 / 12 x 36)')
for nombre, L, h in (('9 m', 8.9, 420), ('8 m', 7.9, 360)):
    r = revisar(120, h, L, 'mle24c (a pedido)')
    print(f'   casa {nombre}: {r["V"]:.1f} kN por viga en cada muro; aplastamiento en 120 x 90 mm de apoyo: {r["V"]*1e3/(120*90):.2f} MPa (admisible 1,5)')

print('\n7. Madera de las vigas del living (5 vigas) y costo con el precio del proyecto ($1.484.500 por m3, estimado)')
P = 1_484_500
for nombre, b, h, L in (('hoy 12x28 x 8,8 m', .12, .28, 8.8), ('9 m sin apoyo 12x42 x 8,8 m', .12, .42, 8.8), ('8 m sin apoyo 12x36 x 7,8 m', .12, .36, 7.8), ('8 m con fluencia 12x39 x 7,8 m', .12, .39, 7.8), ('9 m con fluencia 12x45 x 8,8 m', .12, .45, 8.8)):
    v = 5 * b * h * L
    print(f'   {nombre}: {v:.2f} m3 -> ${v*P/1e6:.1f} M')

print('\n8. Vigas secundarias de pino 2x8 (41 x 185 mm, C24: Ff 9,3 MPa, E 10.200) cada 1,22 m sobre los dormitorios')
for nombre, L in (('franja del frente de 4,36 m (casa 9 m)', 4.5), ('franja de 3,36 m (si el metro sale de ahí)', 3.5), ('franja del cerro de 3,0 m', 3.2)):
    b, h, E, Ff = 41, 185, 10200, 9.3
    pp = b * h * 1e-6 * GAMA
    w = (D + LR) * 1.22 + pp
    M = w * L**2 / 8
    sig = M * 1e6 / (b * h**2 / 6)
    d = 5 * w * (L * 1e3) ** 4 / (384 * E * b * h**3 / 12)
    khf = (50 / h) ** (1 / 9)
    print(f'   {nombre}: flexión {sig:.1f} MPa (admisible {Ff*1.25*khf:.1f}), flecha {d:.0f} mm = L/{L*1e3/d:.0f} (simplemente apoyada)')
