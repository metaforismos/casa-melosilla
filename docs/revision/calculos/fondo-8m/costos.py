"""Orden de magnitud del costo de sostener el corte. No es presupuesto: falta topografía, suelo y cálculo.

Precios unitarios: Tabla de precios referenciales MINVU DS27, Región de Valparaíso 2026, zona 1 (costo directo, sin IVA),
UF de referencia $40.798,57. Partidas B 06 04 00 (muro de contención H.A.), B 06 07 00 (mampostería de bolón),
B 05 02 05 / 04 (excavación con máquina / en roca), B 05 04 03 (relleno estabilizado).
"""
UF = 40798.57
IVA = 1.19
HORM, FIERRO, MOLDAJE = 5.7449, 0.0602, 0.3263      # UF por m3, kg, m2
BOLON = 2.2748                                       # UF/m3 mampostería de piedra
EXC, ROCA, ESTAB = 0.1431, 0.4468, 1.388             # UF/m3
DREN = 17000                                         # $/m con IVA, precio del proyecto (estimado)
KG_M3 = 90                                           # supuesto: cuantía de un muro en voladizo en zona sísmica 3
MALLA_GAVION = 25000                                 # $/m3 neto, supuesto (canasto de 2x1x1 m)

LARGO = 33.2                                         # de 1 m antes de la casa a 1 m después de los autos


def muro_ha(H):
    """Muro en voladizo, proporciones de predimensionamiento con cerro inclinado detrás y sismo. Devuelve m3 y m2 de moldaje por metro."""
    tb = max(0.25, H / 10)                           # espesor del fuste en la base
    fuste = (0.20 + tb) / 2 * (H + 0.2)
    tf = max(0.35, H / 9)
    B = 0.70 * (H + 0.5)
    zapata = B * tf + 0.1                            # con dentellón
    return fuste + zapata, 2 * (H + 0.2) + 2 * tf, B


def gavion(H):
    """Muro de gravedad escalonado: ancho medio 0,45 H (base 0,65 H), con 0,5 m enterrado."""
    return 0.45 * H * (H + 0.5), 0.65 * (H + 0.5)


def costo(H, retorno):
    v, mold, B = muro_ha(H)
    uf_m3 = HORM + KG_M3 * FIERRO + mold / v * MOLDAJE
    largo = LARGO + 2 * retorno * 0.4                # cada retorno baja de H a 0: ~40 % del volumen de un tramo entero
    extra = (largo * DREN) + (v * largo * 0.8 * ESTAB * UF * IVA)   # dren y relleno drenante detrás del muro
    ha = v * largo * uf_m3 * UF * IVA + extra
    vg, Bg = gavion(H)
    gv = vg * largo * (BOLON * UF + MALLA_GAVION) * IVA + largo * DREN
    return dict(v=v, B=B, uf_m3=uf_m3, largo=largo, m3=v * largo, ha=ha, ha_m=ha / largo, vg=vg, Bg=Bg, gv=gv, gv_m=gv / largo)


CASOS = [  # nombre, alto a 1 m del muro del fondo (terreno.mjs), largo de cada retorno
    ('35 % · casa 9 m', 3.22, 8.4), ('35 % · casa 8 m', 2.87, 7.4),
    ('~4 m · casa 9 m', 4.54, 8.8), ('~4 m · casa 8 m', 4.05, 7.8),
    ('35 % · 9 m · piso +0,5', 2.72, 6.9), ('35 % · 9 m · piso +1,0', 2.22, 5.5), ('35 % · 8 m · piso +1,0', 1.87, 4.5),
    ('~4 m · 9 m · piso +1,0', 3.54, 6.6),
]
print('Muro independiente a 1 m del muro del fondo, 33 m más dos retornos. Con IVA, comprando el dueño (sin gastos generales de constructora).')
for nombre, H, ret in CASOS:
    c = costo(H, ret)
    print(f'{nombre}: H = {H:.2f} m | H.A.: {c["v"]:.2f} m3/m, zapata {c["B"]:.1f} m, {c["uf_m3"]:.1f} UF/m3, {c["m3"]:.0f} m3 -> ${c["ha"]/1e6:.0f} M (${c["ha_m"]/1e6:.2f} M por metro) '
          f'| gavión/bolón: {c["vg"]:.1f} m3/m, base {c["Bg"]:.1f} m -> ${c["gv"]/1e6:.0f} M (${c["gv_m"]/1e6:.2f} M por metro)')

print('\nMovimiento de tierra (talud 1:1 sin sostener), excavación con máquina MINVU 0,1431 UF/m3 + IVA; en roca 0,4468')
for nombre, v in (('35 % · 9 m', 802), ('35 % · 8 m', 631), ('~4 m · 9 m', 1516), ('~4 m · 8 m', 1188), ('35 % · 9 m con muro a 1 m', 485), ('35 % · 8 m con muro a 1 m', 385)):
    print(f'{nombre}: {v} m3 -> ${v*EXC*UF*IVA/1e6:.1f} M en tierra, ${v*ROCA*UF*IVA/1e6:.1f} M si fuera roca')

print(f'\nUnitarios en pesos sin IVA: hormigón de muro ${HORM*UF:,.0f}/m3, fierro ${FIERRO*UF:,.0f}/kg, moldaje ${MOLDAJE*UF:,.0f}/m2, bolón ${BOLON*UF:,.0f}/m3, excavación ${EXC*UF:,.0f}/m3')
