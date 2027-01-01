"""Comprobación de la V59 tal como quedó dibujada: el living con fierro y el resto con Metalcon. Cada parte se sostiene sola, con su propio peso; unidas se ayudan. No es un cálculo firmado.
Uso: node expediente.mjs v59 && /opt/homebrew/bin/python3.13 verifica59.py > verifica59.txt   (el techo de los autos no cambió: verifica58.txt)
R 2 en toda la casa (sismo 1,5 veces el de la V58): la tabla 5.1 de la NCh433 no nombra el acero liviano, y si hay sistemas mezclados manda el R menor (5.7.2).
Metalcon: capacidades y perfiles del Manual de Diseño de Cintac (2012); cuánto se deforma un muro con placa, fórmula C2.1-1 de AISI S213."""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [AQUI, os.path.join(AQUI, 'lateral')]
import comun
from comun import *
V = sys.argv[1] if len(sys.argv) > 1 else 'v59'  # V60: misma estructura, otros vanos y pesos: python3 verifica59.py v60 > verifica60.txt
X = expediente(os.path.join(AQUI, f'expediente-{V}.json')); comun.expediente = lambda: X
MOD = json.load(open(os.path.join(AQUI, f'../../../../modelo/{V}.json'))); Q = MOD['estructura']['metalcon']; e0 = base(); e0['secciones']['Ø19'] = barra(.019); mal = []
C = C_E * 1.5; XV, XC = Q['vivo']; vivo = lambda x, y: x >= XV and (y >= 3.16 or x >= XC)
def dice(ok, t):
    print(('  ' if ok else '  NO CUMPLE  ') + t)
    if not ok: mal.append(t)

todo = pesos(e0); esLiving = [q for q in todo if q[0] == 'acero' or vivo(q[1], q[2])]
# ---------- 1. El living: el mismo programa de la V58, solo con su esqueleto y su peso ----------
print('LIVING COMEDOR Y COCINA, con su fierro')
M = Marco2(copy.deepcopy(e0), diafragma='ninguno'); M.sin_masa = {b[k] for b in e0['barras'] if 'libera' in b for k in 'ij' if k != b['libera']}; W = a_nudos(M, esLiving); print(f'  peso que se cuenta {sum(W.values()):.0f} kN; sismo {C * sum(W.values()):.0f} kN por lado')
def living(M, W, extra=1.4):  # kN que el techo de los autos le pasa en y a cada apoyo: 0,9 en verifica58, por 1,5
    for eje in 'xy':
        peor, cm, uso, P = (0, ''), 0, {}, {}
        for s in (1, -1):
            for acc in (-1, 0, 1):
                M.limpiar(); sismo(M, W, eje, s, acc, C)
                if eje == 'y':
                    for n in ('T_18_0', 'T_18_5.94'): M.fuerza(n, fy=s * extra)
                r = M.resolver(); d = derivas(M, r, W, eje); cm = max(cm, d['dcm']); peor = max(peor, (d['dpeor'], d['peor']))
                for i, v in r['barras'].items():
                    S = M.secc[v['perfil']]
                    if S['tipo'] == 'tensor': uso[i] = max(uso.get(i, 0), v['N'] / min(FY * S['A'] / 1.67, .75 * 400e3 * S['A'] / 2))
                    elif i.startswith('pilar'): P[i] = max(P.get(i, 0), abs(v['Mmax']) / (S['Zy'] * FY / 1.67) + abs(v['Mzmax']) / (S['Zz'] * FY / 1.67) + abs(v['N']) / (S['A'] * FY / 1.67))
        u = max((v, k) for k, v in uso.items()); p = max((v, k) for k, v in P.items())
        dice(cm <= .002 and peor[0] <= cm + .001, f'sismo en {eje}: centro {1e3 * cm:.2f} ‰ (tope 2), peor punto {1e3 * peor[0]:.2f} ‰ en {peor[1]} (tope {1e3 * cm + 1:.2f})'); dice(u[0] <= 1 and p[0] <= 1, f'cruz más exigida {100 * u[0]:.0f} % ({u[1]}); pilar más exigido {100 * p[0]:.0f} % ({p[1]})')
living(M, W)

# ---------- 2. El resto: muros de Metalcon con placa y el techo entablado, que reparte ----------
alt = MOD['alturas']; techo = lambda y: alt['techoAlto'] - alt['pendiente'] * y; tope = lambda y: techo(y) - .201  # la viga de techo de 15 cm va encima del muro
CAP = {150: 4.09, 100: 5.34, 75: 7.44}  # kN/m, placa OSB de 11,1 mm por una cara, sismo (un pedazo más alto que 2 veces su ancho rinde 2·ancho/alto, y con más de 4 no cuenta)
AREA = {.09: 1.567, .06: 1.223}  # cm² de un pie de 0,85 mm
S = Q.get('sip')  # V60: muros de panel SIP. Se cuenta como muro de madera con placa OSB de 11,1 mm por las DOS caras, clavada a soleras y postes de pino (SDPWS: 3,5, 5,1 y 6,6 kN/m por cara con clavo cada 150, 100 y 75 mm; 0,95 por el pino). Es un supuesto: falta el ensayo del fabricante
MADERA = {.09: 41 * 90, .06: 41 * 65}  # mm² de un poste de pino: 2 × 4" en el panel de 114 mm y 2 × 3" en el de 92
if S: CAP = {k: 2 * .95 * v for k, v in {150: 3.5, 100: 5.1, 75: 6.6}.items()}
R_ = [q for q in todo if q[0] != 'acero' and not vivo(q[1], q[2])]; areaR = XV * 9.2 + (XC - XV) * 3.26
R_ += [('placa', q[1], q[2], q[3] / .24 * .12) for q in R_ if q[0] == 'techo']  # placa OSB y vigas livianas, kN/m²; la cubierta y el cielo ya van en `pesos`
Wr = sum(q[3] for q in R_); cx, cy = (sum(q[3] * q[k] for q in R_) / Wr for k in (1, 2)); V = C * Wr
print(f'\nRESTO, con {"panel SIP" if S else "Metalcon"}\n  peso que se cuenta {Wr:.0f} kN, centro en x {cx:.2f} y {cy:.2f}; sismo {V:.0f} kN por lado')

def flecha(v, H, b, ancho, s):  # mm que se corre arriba un pedazo de `b` × `H` m con `v` kN/m y tornillo cada `s` mm; el anclaje cede 3 mm a plena carga (supuesto)
    if S:  # SDPWS 4.3-1, en libras y pies como está escrita: dos postes en la punta (E 1,1e6 psi), 15, 22 y 28 kip/in por cara según el clavo, y el mismo anclaje
        vp, hp, bp = v * 68.52, H * 3.281, b * 3.281; return 25.4 * (8 * vp * hp**3 / (1.1e6 * 2 * MADERA[ancho] / 645.16 * bp) + vp * hp / (1000 * 2 * {150: 15, 100: 22, 75: 28}[s])) + H / b * 3 * min(1, v * H / Q['ancla'])
    w1, w2, w3 = s / 152.4, .838 / .85, (H / b / 2) ** .5
    return 2 * v * (1000 * H)**3 / (3 * 203000 * 2 * AREA[ancho] * 100 * 1000 * b) + w1 * w2 * v * 1000 * H / (1.05 * 13650) + w1**1.25 * w2 * w3 * (v / 1.91)**2 + H / b * 3 * min(1, v * H / 14.7)
ys = {w['id']: w['de'][1] for w in MOD['muros']}; yb, yp = ys['t-bano-suite'], ys['t-paso-dorm']; SUITE = {yb: yp / 2, yp: (9.2 - yb) / 2} if yb < 3 else {}; TOPE = max([2.92, *SUITE.values()])  # V63: la suite se apoya en otras dos líneas
PZ = []  # cada pedazo que resiste: hacia dónde trabaja, dónde está, de dónde a dónde, su alto, el ancho del pie y la separación de tornillos de su muro
for w in MOD['muros']:
    if not (w.get('ext') or w['id'] in Q['muros']) or w['id'] in Q['sinPlaca'] or w['de'][0] == w['a'][0] == 18: continue
    (x0, y0), (x1, y1) = w['de'], w['a']; h = y0 == y1; a, b = (x0, x1) if h else (y0, y1); d = y0 if h else x0; p = a
    if h: b = min(b, XC if d < 3 else XV)
    for i, f in sorted({(v['de'], v['a']) for v in w.get('vanos', []) if v['de'] < b}) + [(b, b)]:
        H = tope(d if h else (p + i) / 2)
        if i - p >= max(H / 4, .6): PZ.append(dict(e='x' if h else 'y', d=d, a=p, b=i, H=H, id=w['id'], ancho=.09 if w.get('ext') or w['esp'] > .14 else .06, s=Q['tornillo'].get(w['id'], 150)))
        p = max(p, f)
for q in PZ: q['cap'] = CAP[q['s']] * min(1, 2 * (q['b'] - q['a']) / q['H']); q['F'] = 0
def reparte(vuelta):
    for q in PZ: v = max(.5, q['F'] / (q['b'] - q['a'])) if vuelta else q['cap'] * .7; q['k'] = v * (q['b'] - q['a']) / flecha(v, q['H'], q['b'] - q['a'], q['ancho'], q['s'])
    for q in PZ: q['F'] = 0
    X, Y = [q for q in PZ if q['e'] == 'x'], [q for q in PZ if q['e'] == 'y']; kx, ky = sum(q['k'] for q in X), sum(q['k'] for q in Y); yr, xr = sum(q['k'] * q['d'] for q in X) / kx, sum(q['k'] * q['d'] for q in Y) / ky; J = sum(q['k'] * (q['d'] - yr)**2 for q in X) + sum(q['k'] * (q['d'] - xr)**2 for q in Y); mov = {}
    for eje, brazo, lado in (('x', cy - yr, 9), ('y', cx - xr, XV)):
        m = mov[eje] = dict(c=0, p=(0, ''))
        for s in (-1, 0, 1):
            g = V * (brazo + s * .1 * lado) / J; u = V / (kx if eje == 'x' else ky); c0 = yr if eje == 'x' else xr
            for q in PZ: q['F'] = max(q['F'], abs((u if q['e'] == eje else 0) + g * (q['d'] - (yr if q['e'] == 'x' else xr))) * q['k'])
            m['c'] = max(m['c'], abs(u + g * brazo) / techo(cy)); m['p'] = max(m['p'], *((abs(u + g * (z - c0)) / techo(z if eje == 'x' else 4.5), f'orilla {"y" if eje == "x" else "x"} {z}') for z in (0, lado)))
    return mov
for vuelta in range(12): mov = reparte(vuelta)
for (e, d) in sorted({(q['e'], q['d']) for q in PZ}):
    l = [q for q in PZ if (q['e'], q['d']) == (e, d)]; u = max(l, key=lambda q: q['F'] / (q['b'] - q['a']) / q['cap']); v = u['F'] / (u['b'] - u['a']); t = max(q['F'] / (q['b'] - q['a']) * q['H'] for q in l)
    trib = {0: 1.68, 3.16: 2.24, 4.48: 2.92, 9: 2.36, **SUITE}.get(d, 0) if e == 'x' else 0  # m de techo que apoyan en ese muro
    T = max(q['F'] / (q['b'] - q['a']) * q['H'] - .6 * (.35 * q['H'] + .36 * trib) * (q['b'] - q['a']) / 2 for q in l); P = t + 1.1 * trib * .4  # lo que tira del anclaje, con 0,6 del peso propio a favor, y lo que aprieta la punta, con su techo cargado
    n = max(Q['puntas'].get(q['id'], 2) for q in l); pie = {.09: 966, .06: 452}[l[0]['ancho']] * 9.81e-3 * n * 4 / 3  # un pie de 9 cm y 3,8 m (Cintac) y uno de 6 cm y 3,4 m (AISI E3, con el mismo descuento)
    if S: pie = n * MADERA[l[0]['ancho']] * 2.5e-3  # panel: manda el aplastamiento de la solera bajo los postes (2,5 MPa, pino); las dos placas no los dejan pandearse (supuesto)
    dice(v <= u['cap'] and T <= Q['ancla'] and P <= pie, f'muros en {"y" if e == "x" else "x"} = {d}: {len(l)} pedazos, {sum(q["b"] - q["a"] for q in l):.2f} m; el peor lleva {v:.1f} kN/m de {u["cap"]:.1f}, con {"clavo" if S else "tornillo"} cada {u["s"]} mm; tira del anclaje {T:.1f} kN de {Q["ancla"]} y aprieta la punta {P:.1f} de {pie:.1f} ({n} {"postes" if S else "pies"} juntos)')
    # Que el muro no se levante con su cimiento: su faja, 1 m de radier a cada lado y 1,5 m de las fajas que lo cruzan en las puntas.
    for q in l:
        L = q['b'] - q['a']; c = Q['cimiento']; faja = 24 * (c['ancho'] * c['alto'] + c['sobre'][0] * c['sobre'][1] if d in (0, 9) else c['adentro'][0] * c['adentro'][1]); W = (faja + 24 * .1 * 1 + .35 * q['H'] + .36 * trib) * L; q['vuelca'] = (W * L / 2 + 1.5 * 2 * faja * L) / (q['F'] * (q['H'] + .6))
    w = min(l, key=lambda q: q['vuelca']); dice(w['vuelca'] >= 1.5, f'    no se levanta con su cimiento: {w["vuelca"]:.1f} veces (mínimo 1,5), el pedazo de {w["b"] - w["a"]:.2f} m')
for e, m in mov.items(): dice(m['c'] <= 2 and m['p'][0] <= m['c'] + 1, f'sismo en {e}: centro {m["c"]:.2f} ‰ (tope 2), peor punto {m["p"][0]:.2f} ‰ en la {m["p"][1]} (tope {m["c"] + 1:.2f})')
fr = 0
for e, total, largo in (('x', 9.2, XV), ('y', XV, 9.2)):  # corte en la placa a cada lado de cada línea de muros: lo que empuja hasta ahí menos lo que ya tomaron
    F = {}; [F.__setitem__(q['d'], F.get(q['d'], 0) + q['F']) for q in PZ if q['e'] == e]; f = V / sum(F.values()); S_ = 0
    for d in sorted(F): fr = max(fr, abs(V * d / total - S_) / largo, abs(V * d / total - S_ - F[d] * f) / largo); S_ += F[d] * f
dice(fr <= 2.98, f'placa del techo: a lo más {fr:.1f} kN/m de 3,0, sin cadenetas')
# ---------- 3. Lo que carga el Metalcon: 110 kgf/m² de techo (35 de peso con su cielo y 75 de sobrecarga, NCh1537) ----------
print('\nCARGA DEL TECHO, en kgf')
q_, MADM, FLE = 110, {'c-150x100': 169.6, 'c-150x085': 135.6}, {'c-150x100': 526.8, 'c-150x085': 451.6}  # por perfil C de 15 cm: momento admisible en kgf·m y carga por metro que lo dobla L/300 a 2,00 m (Cintac, vigas de piso)
def viga(L, clave, n=1): return min(8 * MADM[clave] / L**2, FLE[clave] * (2 / L)**3) * n
for v in Q['vigas']:
    L = v['y'][1] - v['y'][0] - .1; w = q_ * v['cada'] / 100; dice(w <= viga(L, v['clave']), f'{v["nombre"].lower()}: {L:.2f} m, lleva {w:.0f} por metro de {viga(L, v["clave"]):.0f}')
sobre = {0: 1.68, 9: 2.36, 3.16: 2.24, 4.48: 2.92, **SUITE}
for w in MOD['muros']:
    if w['de'][1] == w['a'][1] and (w.get('ext') or w['id'] in Q['muros']) and w.get('vanos'):
        d = w['de'][1]; L = max(v['a'] - v['de'] for v in w['vanos'] if v['de'] < (XC if d < 3 else XV)) + .1; c = q_ * sobre[d]; n = 2 if w.get('ext') else 1; dice(c <= viga(L, 'c-150x100', n), f'dintel más largo en y = {d}, {"dos C" if n == 2 else "una C"} de 15 cm: {L:.2f} m, lleva {c:.0f} por metro de {viga(L, "c-150x100", n):.0f}')
        if d == 9 and S: P = c * L / 2 + c * .3; dice(P <= 2 * MADERA[.09] * 2.5 / 9.81, f'los dos postes de pino que lo reciben, sobre su solera: {P:.0f} de {2 * MADERA[.09] * 2.5 / 9.81:.0f}')
        elif d == 9: P = c * L / 2 + c * .3; dice(P <= 770 * 2, f'los dos pies que lo reciben, de 3,8 m y con viento: {P:.0f} de {770 * 2}')
for (x0, y0), (x1, y1) in Q['dinteles']: L = x1 - x0; c = q_ * sobre[y0]; dice(c <= viga(L, 'c-150x100', 2), f'dintel sobre el paso en y = {y0}: {L:.2f} m, lleva {c:.0f} de {viga(L, "c-150x100", 2):.0f}')
if S: dice(q_ * TOPE <= 1530, f'panel de 92 mm {"del vestidor" if SUITE else "del pasillo"}, por metro: {q_ * TOPE:.0f} de 1530 (15 kN/m, supuesto prudente: lo certifica el fabricante)')
else: dice(q_ * 2.92 * .4 <= 452, f'pie de 6 cm del pasillo, cada 40 cm: {q_ * 2.92 * .4:.0f} de 452')
dice(max(q_ * TOPE + 130 + 24 * 102 * .15, q_ * 2.36 + 150 + 2400 * (.16 + .09)) / 1e4 / min(.3, .4) <= 1, f'suelo bajo el cimiento: {(q_ * 2.36 + 150 + 2400 * .25) / 4000:.2f} y {(q_ * TOPE + 130 + 2400 * .15) / 3000:.2f} kgf/cm² (hasta 1)')
print('\n' + ('TODO CUMPLE' if not mal else f'{len(mal)} NO CUMPLE:\n  ' + '\n  '.join(mal)))
