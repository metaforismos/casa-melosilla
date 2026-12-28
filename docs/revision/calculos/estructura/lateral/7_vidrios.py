"""Cuánto se deforman ventanas y baños, y la holgura que pide cada vidrio fijo. Movimiento real = 2R/3 = 2 veces el calculado (NCh433 8.4.3 con Kd = 1)."""
from solucion import *
AMP = 2.0
def peores(c, **o):
    M = c.marco(**o); W = a_nudos(M, pesos(base())); d = {}
    for eje, i in (('x', 0), ('y', 1)):
        for s in (1, -1):
            for a in (0, 1, -1):
                M.limpiar(); sismo(M, W, eje, s, a); r = M.resolver()
                for n in M.nudos:
                    if n[0] == 'T': d[n, eje] = max(d.get((n, eje), 0), abs(r['u'][n][i]) / alto(M, n))
    return M, d
VID = [('frente, ventana 2,10 × 1,40', 'x', lambda p: p[1] == 9, 2.1, 1.4), ('frente, vidrio alto 2,90 × 0,74', 'x', lambda p: p[1] == 9, 2.9, .74), ('frente, dormitorio 2,90 × 1,40', 'x', lambda p: p[1] == 9, 2.9, 1.4),
       ('comedor a la terraza 2,20 × 1,40', 'y', lambda p: p[0] == 18 and p[1] >= 5.94, 2.2, 1.4), ('cocina a la terraza 1,70 × 0,80', 'y', lambda p: p[0] == 18 and p[1] <= 3.16, 1.7, .8)]
SOL = [('Lo dibujado, sin diafragma', Casa(), {}), ('Lo dibujado, techo rígido (optimista)', Casa(), dict(diafragma='rigido')), ('Solución', solucion(), {})]
for t, c, o in SOL:
    M, d = peores(c, **o); print('\n' + t)
    for nom, eje, f, b, h in VID:
        v = max(x for (n, e), x in d.items() if e == eje and f(M.nudos[n])); dr = AMP * v * h * 1000; hol = dr / (2 * (1 + h / b))
        print(f'  {nom:36s} deriva calculada {1000*v:5.2f} ‰ · el vano se ladea {dr:5.1f} mm · holgura mínima por lado {hol:4.1f} mm · si toda la deformación se junta en el vano {hol*3.84/h if eje == "x" else hol*3.3/h:4.1f} mm')
    for nom, xs, y0, y1 in (('baño suite y baño 2 (x 1,8–6,3)', (1.8, 4.1, 6.3), 0, 3.16), ('baño visitas (x 9,2)', (9.2,), 0, 3.16)):
        for e in 'xy': print(f"  {nom:36s} sismo {e}: {1000*max(x for (n, k), x in d.items() if k == e and float(M.nudos[n][0]) in xs and y0 <= M.nudos[n][1] <= y1):.2f} ‰ (hasta 1 ‰ la norma no pide más)", end='')
        print()
h, b, c = 1.4, 2.1, 5
print(f'\nLímite por vidrio: con {c} mm de holgura por lado, la de 2,10 × 1,40 aguanta {2*c*(1+h/b):.0f} mm en {h} m = {2*c*(1+h/b)/h:.1f} ‰ real = {2*c*(1+h/b)/h/AMP:.1f} ‰ calculado. Sin holgura (apretada contra el rodón): 0.')
c = solucion(); M = c.marco(); W = a_nudos(M, pesos(base())); T = M.periodos({n: w / 9.81 for n, w in W.items()}, 6)
print('Periodos de la solución:', ' | '.join(f"{t['T']:.2f} s (x {100*t['masa_x']:.0f} %, y {100*t['masa_y']:.0f} %)" for t in T))
# techo de autos amarrado a la casa
M.limpiar(); sismo(M, W, 'y', 1, 1); M.fuerza('T_18_0', fy=2.9); M.fuerza('T_18_5.94', fy=2.9); r = M.resolver(); d = derivas(M, r, W, 'y'); print(f"Con el techo de los autos amarrado (+5,8 kN en x = 18): peor {1000*d['dpeor']:.2f} ‰, exceso {1000*(d['dpeor']-d['dcm']):.2f} ‰; tirón en 18_2.06 {r['reac']['B_18_2.06'][2]:.0f} kN")
