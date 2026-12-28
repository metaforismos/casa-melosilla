"""Qué hacer con el frente (y = 9) y con el costado de la terraza (x = 18): alternativas con el mismo resto de la solución."""
from solucion import *
def frente_marco(c, pil, viga):
    for b in c.e['barras']:
        if b.get('pieza') == 'techo y9': b['tipo'] = 'marco'; b['lineaTecho'] = True; b['perfil'] = viga
        if b['tipo'] == 'pilar' and b['id'].endswith('_9'): b['perfil'] = pil
    s = c.e['secciones']; h = 3.84
    c.kg['marco frente'] = 18 * (s[viga]['kgm'] - s['150x50x3']['kgm']) + 6 * h * (s[pil]['kgm'] - s['150x100x5']['kgm'])
    # soldar el IPE y los marcos a los pilares ya está supuesto rígido en marco3d
def seccionar(c):
    c.e['secciones'].update({'250x100x6p': seccion_tubo(.25, .1, .006), '300x100x6p': seccion_tubo(.30, .1, .006), '200x100x6p': seccion_tubo(.2, .1, .006), '250x150x6p': seccion_tubo(.25, .15, .006), '300x150x6p': seccion_tubo(.30, .15, .006), '300x150x8p': seccion_tubo(.30, .15, .008),
      '250x100x6v': seccion_tubo(.1, .25, .006), '300x100x6v': seccion_tubo(.1, .30, .006), '300x150x6v': seccion_tubo(.15, .30, .006), '300x150x8v': seccion_tubo(.15, .30, .008)})
def linea9(c, **o):
    M = c.marco(**o); W = a_nudos(M, pesos(base())); v = 0
    for s in (1, -1):
        for a in (0, 1, -1): M.limpiar(); sismo(M, W, 'x', s, a); v = max(v, abs(linea_x(M, M.resolver(), 9)))
    return 1000 * v
sin_x = [k for k in NUEVAS if k not in ('n8', 'n9')]
ref = costo(solucion(muros=sin_x))
def fila(c, t, **o):
    corto(c, t, **o); print(f"{'':10s}frente se corre {linea9(c, **o):.1f} mm · cuesta ${(costo(c) - ref) / 1e6:+.1f} M sobre no hacer nada en esta dirección")
print('FRENTE (los números: deriva CM/peor en ‰, exceso de borde, uso de la cruz más cargada, tirón, kilos y costo del total)')
fila(solucion(muros=sin_x), 'a0) solo cruces de techo hacia los muros que hay')
fila(solucion(techos=list(BAHIAS), muros=sin_x), 'a0) ídem, con cruces en los 15 paños del techo')
fila(solucion(muros=[k for k in NUEVAS if k != 'n9']), 'a1) techo + n8')
fila(solucion(), 'a2) techo + n8 + n9  << elegida')
for ba in ('articulada', 'empotrada'):
    for p, v in (('150x100x5', '200x100x4'), ('250x100x6p', '250x100x6v'), ('300x150x8p', '300x150x8v')):
        c = solucion(muros=sin_x); seccionar(c); frente_marco(c, p, v); fila(c, f'b) marco {p} + {v}, {ba}', base=ba)
P = {'p2': (3.59, 4.50), 'p3': (7.54, 8.45), 'p4': (10.39, 11.61), 'p5': (13.85, 14.91)}
for d in ('Ø20', 'Ø25'):
    for g in (['p4', 'p5'], ['p4', 'p5', 'p2', 'p3']):
        c = solucion(muros=sin_x)
        for k in g:
            for x in P[k]: c.poste(x, 9, '100x100x4')
            c.muro(k, (P[k][0], 9), (P[k][1], 9), d)
        c.n += len(g); c.postes += 2 * len(g); fila(c, f'c) cruces en {len(g)} paños ciegos del frente, {d}')
print('\nCOSTADO x = 18')
r18 = costo(solucion(muros=['n8', 'n9', 'n10']))
for m, d, t in ((['n8', 'n9', 'n10'], 'Ø25', 'nada en x = 18'), (NUEVAS, 'Ø20', 'n11b (y 2,06–3,16) Ø20'), (NUEVAS, 'Ø25', 'n11b Ø25  << elegida'), (['n8', 'n9', 'n10', 'n11'], 'Ø25', 'n11 (y 4,97–5,94)'), (['n8', 'n9', 'n10', 'n11', 'n11b'], 'Ø20', 'las dos Ø20'), (['n8', 'n9', 'n10', 'n12'], 'Ø25', 'en vez de eso, n12 en x = 12,7')):
    c = solucion(muros=m, d18=d); corto(c, t); print(f"{'':10s}${(costo(c) - r18) / 1e6:+.2f} M")
print('\nSOBRA')
for q in (['cruz 2'], ['cruz 3'], ['cruz 2', 'cruz 3']):
    c = solucion(); c.sin += q; corto(c, 'sin ' + ' ni '.join(q))
