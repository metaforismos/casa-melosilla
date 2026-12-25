"""Subir el piso y apoyar en pilotes la parte que queda en el aire (idea de Franklin, 25-dic) contra meter la casa en el cerro.
Terreno y obra de modelo/v52.json, sin medir en terreno. Precios y fórmulas de muro de ../fondo-8m/costos.py (tabla MINVU, sin cotizar, ±30 %).
La losa y los pilotes son un predimensionamiento mío, no un cálculo estructural. Uso: python3 pilotes.py"""
import contextlib, importlib.util, io, json, math, pathlib
AQUI = pathlib.Path(__file__).resolve().parent
s = importlib.util.spec_from_file_location('costos', AQUI.parent / 'fondo-8m' / 'costos.py')
c = importlib.util.module_from_spec(s)
with contextlib.redirect_stdout(io.StringIO()):
    s.loader.exec_module(c)
c.LARGO = 32.2
m = json.loads((AQUI.parents[3] / 'modelo' / 'v52.json').read_text())
INI, CURVA = m['terreno']['inicio'], 3
OBRA = [q['rect'] for q in m['cuerpos'] + m['exterior']] + [m['gas']['gabinete']['rect']]
CASA = (-0.1, -0.1, 18.1, 9.1)                       # por fuera de los muros
RADIER = 14.71e6 / 167.44                            # partida «Fundación y radier» de la lista, por m2


def alto(y, p):
    d = max(0, INI - y)
    return p * (d * d / (2 * CURVA) if d < CURVA else d - CURVA / 2)


def dist(x, y):
    return min(math.hypot(max(a - x, 0, x - k), max(b - y, 0, y - d)) for a, b, k, d in OBRA)


def corte(p, z, q=0.25):
    """m3 que se sacan con talud de 45° desde 1 m, y con un muro a 1 m."""
    talud = muro = 0
    for i in range(int(60 / q)):
        x = -12 + (i + .5) * q
        for j in range(int(28 / q)):
            y = -15 + (j + .5) * q
            h = alto(y, p) - z
            if h <= 0:
                continue
            d = dist(x, y)
            talud += max(0, h - max(0, d - 1)) * q * q
            muro += h * q * q if d <= 1 else 0
    return talud, muro


def losa(alto_medio):
    """$/m2 de losa de 15 cm con vigas de 20 x 40, sobre pilotes de 30 cm cada 3 m con zapata."""
    uf = lambda m3, kg, mold: m3 * (c.HORM + kg * c.FIERRO) + mold * c.MOLDAJE
    viga = 2 / 3                                      # m de viga por m2 con malla de 3 x 3
    pil = 1 / 9
    t = uf(.15, 90, 1) + uf(viga * .2 * .25, 120, viga * .5) + pil * (uf(.0707 * (alto_medio + .6), 120, .94 * alto_medio) + uf(.8 * .8 * .4, 60, 1.28) + .8 * .8 * 1.0 * c.EXC)
    return t * c.UF * c.IVA


for nombre, p in (('Cerro de 35 % (fotos)', .35), ('Cerro de 49 % (marcas de las fotos)', 4 / 8.1)):
    print(f'\n{nombre}')
    for z in (0, .5, 1, 1.5, 2):
        t, mu = corte(p, z)
        ys = [-.1 + (k + .5) * .02 for k in range(460)]
        aire = [z - alto(y, p) for y in ys if z - alto(y, p) > 0.05]
        f = len(aire) / len(ys)
        H = alto(-1.1, p) - z
        ret = 0
        while alto(-1.1 + ret, p) - z > .3:
            ret += .05
        r = c.costo(H, ret)
        extra = 167.44 * f * (losa(sum(aire) / len(aire)) - RADIER) if z else 0
        exc = mu * 5950
        print(f'piso +{z:.1f} m | se saca {t:4.0f} m3 con talud, {mu:3.0f} con muro | sostener {H:.2f} m: hormigón ${r["ha"]/1e6:.0f} M, gaviones ${r["gv"]/1e6:.0f} M | '
              f'frente de la casa a {z - alto(9.1, p):.1f} m del suelo, {f*100:.0f} % en el aire | losa y pilotes en vez de radier ${extra/1e6:+.0f} M | '
              f'suma (muro + losa + tierra): ${(r["ha"]+extra+exc)/1e6:.0f} M / ${(r["gv"]+extra+exc)/1e6:.0f} M')
print(f'\nLosa con pilotes de 1 m: ${losa(1):,.0f} por m2, contra ${RADIER:,.0f} del radier')
for corre in (6, 7.6):
    print(f'Casa entrando {INI - corre:.1f} m al cerro y a nivel: alto a sostener {.35 * ((INI - corre + 1.1) - 1.5):.2f} m')

# Franklin, 25-dic: pilotes y vigas de fierro sobre fundaciones de hormigón, con el radier encima. Kilos por m2 supuestos (25 a 35, malla de 3 m
# con pilotes y arriostres); $5.007 por kilo puesto y pintado es lo que paga la lista por el acero del techo de la terraza.
KG, PUESTO = (25, 35), 5007
encima = (.12 * (c.HORM + 40 * c.FIERRO) + .3 * c.MOLDAJE) * c.UF * c.IVA + 16000   # losa de 12 cm, borde, y placa colaborante de $16.000 (supuesta)
zap = (1 / 9) * (.8 * .8 * .4 * (c.HORM + 60 * c.FIERRO) + 1.28 * c.MOLDAJE + .64 * c.EXC) * c.UF * c.IVA
aislar = 950612 / 167.44                                                            # el aislante del radier, que sigue haciendo falta
fierro = [k * PUESTO + encima + zap + aislar for k in KG]
print(f'\nPiso de hormigón sobre estructura de fierro: ${fierro[0]:,.0f} a ${fierro[1]:,.0f} por m2 (losa y placa ${encima:,.0f}, zapatas ${zap:,.0f}), contra ${RADIER:,.0f} del radier')
for nombre, p in (('35 %', .35), ('49 %', 4 / 8.1)):
    base = None
    for z in (0, 1, 2):
        _, mu = corte(p, z)
        ys = [-.1 + (k + .5) * .02 for k in range(460)]
        f = sum(z - alto(y, p) > .05 for y in ys) / len(ys) if z else 0
        H, ret = alto(-1.1, p) - z, 0
        while alto(-1.1 + ret, p) - z > .3:
            ret += .05
        r = c.costo(H, ret)
        out = []
        for parte in ((f, 1) if z else (0,)):
            out.append([[(r[k] + mu * 5950 + 167.44 * parte * (q - RADIER)) / 1e6 for q in fierro] for k in ('gv', 'ha')])
        txt = ' | '.join(f'{t}: gaviones ${o[0][0]:.0f} a {o[0][1]:.0f} M, hormigón ${o[1][0]:.0f} a {o[1][1]:.0f} M' for t, o in zip(('solo la parte en el aire', 'toda la casa'), out))
        print(f'  cerro {nombre}, piso +{z} m ({f*100:.0f} % en el aire) · {txt}')

# ¿Entra más luz? Cielo que ve una ventana de atrás (centro a 1,80 m del piso), según lo que tapa el corte: con muro a 1 m o con talud de 45°.
print('\nCielo que ven las ventanas del lado del cerro (100 = sin nada delante)')
for nombre, p in (('35 %', .35), ('49 %', 4 / 8.1)):
    for z in (0, 1, 2):
        def tapa(perfil):
            return max(math.atan2(perfil(d) - z - 1.8, d) for d in [k * .05 for k in range(20, 800)])
        muro = tapa(lambda d: alto(-.1 - d, p))
        talud = tapa(lambda d: min(alto(-.1 - d, p), z + max(0, d - 1)))
        print(f'  cerro {nombre}, piso +{z} m: con muro {100 * (1 - math.sin(max(0, muro))):.0f}, con talud {100 * (1 - math.sin(max(0, talud))):.0f}')
