"""La plancha PV-4 como diafragma: cada paño entre marcos y vigas de techo se cambia por un par de tirantes de rigidez equivalente (solo uno trabaja: EA = G'·L³/(a·b)).
G' y corte admisible de una plancha parecida (U-Panel 26 ga, ICC-ES/IAPMO ER 0270, tabla 25): 30 kip/in = 5.250 kN/m; 144 lb/ft = 2,1 kN/m con sismo, tornillos cada 30 cm y traslapos cosidos cada 50."""
from solucion import *
GP, QADM = 5250.0, 2.1
def con_plancha(c, gp=GP, lucarnas=True):
    M0 = c.marco(); n = M0.nudos; ys = sorted({round(float(n[b['i']][1]), 3) for b in M0.barras if es_techo(b)})
    fila = {y: sorted({round(float(n[k][0]), 3) for b in M0.barras if es_techo(b) and abs(n[b['i']][1] - y) < 1e-3 for k in (b['i'], b['j'])}) for y in ys}
    k = 0
    for y0, y1 in zip(ys, ys[1:]):
        xs = [x for x in fila[y0] if x in fila[y1] and f'T_{xf(x)}_{xf(y0)}' not in c.nuevos and f'T_{xf(x)}_{xf(y1)}' not in c.nuevos]
        for x0, x1 in zip(xs, xs[1:]):
            if lucarnas and y0 == 3.16 and x0 >= 4.1 and x1 <= 10.8: continue   # las dos lucarnas cortan este paño
            a, b = x1 - x0, (y1 - y0) * np.sqrt(1 + .12**2); L = np.hypot(a, b); A = gp * L**3 / (a * b) / E; p = f'pl{k}'; k += 1
            c.e['secciones'][p] = dict(tipo='tensor', A=A, kgm=0.0, soloTraccion=True)
            t = lambda x, y: f'T_{xf(x)}_{xf(y)}'
            for q, (i, j) in enumerate(((t(x0, y0), t(x1, y1)), (t(x1, y0), t(x0, y1)))):
                c.extra.append(dict(id=f'plancha x{x0:g}-{x1:g} y{y0:g}-{y1:g} {q}', pieza=p, tipo='plancha', perfil=p, i=i, j=j))
    return c
def corre(c, t, **o):
    M = c.marco(**o); W = a_nudos(M, pesos(base())); q, dr = {}, {}
    for eje in 'xy':
        for s in (1, -1):
            for acc in (0, 1, -1):
                M.limpiar(); sismo(M, W, eje, s, acc); r = M.resolver(); d = derivas(M, r, W, eje)
                dr[eje] = max(dr.get(eje, (0, 0, '')), (d['dpeor'], d['dcm'], d['peor']))
                for k, v in r['barras'].items():
                    if v['tipo'] == 'plancha' and v['N'] / v['L'] > q.get(eje, (0,))[0]: q[eje] = (v['N'] / v['L'], k)
                    if v['tipo'] in ('cruz',) and v['N'] / T_adm(v['perfil']) > q.get('c' + eje, (0,))[0]: q['c' + eje] = (v['N'] / T_adm(v['perfil']), k)
    print(f"{t:52s} corte plancha x {q['x'][0]:.2f} kN/m ({q['x'][1]}) y {q['y'][0]:.2f} ({q['y'][1]}) = {100*max(q['x'][0], q['y'][0])/QADM:.0f} % | deriva CM/peor ‰ x {1000*dr['x'][1]:.2f}/{1000*dr['x'][0]:.2f} {dr['x'][2]} y {1000*dr['y'][1]:.2f}/{1000*dr['y'][0]:.2f} {dr['y'][2]} | cruz más exigida {max(q['cx'], q['cy'])[0]*100:.0f} % {max(q['cx'], q['cy'])[1]}")
    return q
if __name__ == '__main__':
    for gp in (GP, GP / 4):
        c = Casa(); corre(con_plancha(c, gp), f"Lo dibujado + plancha, G' {gp:.0f}")
        c = arma([], NUEVAS, dv='Ø20', dm='Ø20', esp={'n11b': 'Ø25'}); corre(con_plancha(c, gp), f"Cruces de muro nuevas + plancha, G' {gp:.0f}")
        c = solucion(); corre(con_plancha(c, gp), f"Solución (cruces de techo) + plancha, G' {gp:.0f}")
    # borde de arriba del muro del frente con viento: la viga de techo y = 9 doblada de lado entre pilares
    s = base()['secciones']['150x50x3']; w, L = QW * 4.03 / 2, 4.1
    print(f"Viga y = 9 sola, de lado, con viento: w {w:.2f} kN/m, M {w*L*L/8:.2f} kN·m contra {FY*s['Zz']/1.67:.2f} = {100*w*L*L/8/(FY*s['Zz']/1.67):.0f} %, flecha {1000*5*w*L**4/(384*E*s['Iz']):.0f} mm; en la plancha: corte {w*L/2/4.52:.2f} kN/m")
    c = Casa(); m = c.marco(); W = a_nudos(m, pesos(base()))
    f = sum(w for k, w in W.items() if m.nudos[k][1] > 4.4); print(f'A mano: el paño del frente (y ≥ 4,48) mueve {C_E*f:.1f} kN en x; sobre 18 m de plancha son {C_E*f/18:.2f} kN/m, más el giro que toman los marcos')
