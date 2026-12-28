"""Techo de los autos: cuerpo aparte de 11,9 × 6,1 m con cuatro pilares. Pesos por m² supuestos donde el expediente no los da."""
from comun import *
e0 = base(); S = e0['secciones']
A = 11.9 * 6.1; zinc = 7.0 * 6.1 * 4.9; poli = 4.9 * 6.1 * 2.0; pan = 15 * 28
ac = dict(largueros=2 * 11.84 * S['120x160x4v']['kgm'], travesaños=13 * 5.88 * S['60x120x3v']['kgm'], pilares=4 * 3.2 * S['120x120x4']['kgm'] / 2)
Wt = (zinc + poli + pan + 1.08 * sum(ac.values())) * 9.81e-3
print(f"Peso arriba: zinc {zinc:.0f}, policarbonato {poli:.0f}, paneles {pan} kg, acero {1.08*sum(ac.values()):.0f} kg → {Wt:.1f} kN ({Wt/A:.2f} kN/m²)")
xc = (zinc * 26.5 + poli * 20.5 + pan * 27.2 + 1.08 * sum(ac.values()) * 24.05) / (zinc + poli + pan + 1.08 * sum(ac.values())); print(f'centro de masas x {xc:.1f}; centro de los cuatro pilares x {(22.94+29.94)/2:.1f}')
def autos(pil, viga, base_, apoyo_casa=True, H=0.312, amarre=None):
    e = copy.deepcopy(e0); z = lambda y: 2.868 + .12 * (y + .1) - .16 - .08
    xs, ys = (18.1, 22.94, 24.45, 27.2, 29.94), (.06, 5.94)
    n = {f'T_{x}_{y}': dict(x=x, y=y, z=z(y)) for x in xs for y in ys}; b = []
    for x in xs[1::3]:
        for y in ys: n[f'B_{x}_{y}'] = dict(x=x, y=y, z=-.1); b.append(dict(id=f'p{x}_{y}', tipo='pilar', perfil=pil, i=f'B_{x}_{y}', j=f'T_{x}_{y}'))
    for y in ys:
        for i in range(4): b.append(dict(id=f'l{i}_{y}', tipo='marco', perfil=viga, i=f'T_{xs[i]}_{y}', j=f'T_{xs[i+1]}_{y}'))
        if apoyo_casa: n[f'B_c{y}'] = dict(x=18.1, y=y, z=-.1); b.append(dict(id=f'apoyo{y}', tipo='pilar', perfil='100x100x4', i=f'B_c{y}', j=f'T_18.1_{y}', articulada=True))
    for x in xs: b.append(dict(id=f't{x}', tipo='marco', perfil=viga if x in (22.94, 29.94) else '60x120x3v', i=f'T_{x}_0.06', j=f'T_{x}_5.94'))
    for i in range(4):  # el plano del techo se mueve como pieza: cruces de equivalencia
        for q in (0, 1): b.append(dict(id=f'd{i}{q}', tipo='marco', perfil='50x50x3', articulada=True, i=f'T_{xs[i]}_{ys[q]}', j=f'T_{xs[i+1]}_{ys[1-q]}'))
    e['nudos'], e['barras'] = n, b; M = Marco(e, base=base_)
    w = {}
    for k, p in n.items():
        if k[0] == 'T':
            i = xs.index(p['x']); tr = ((xs[i] - xs[i-1]) if i else 0) / 2 + ((xs[i+1] - xs[i]) if i < 4 else 0) / 2; w[k] = Wt * tr / 11.84 / 2
    T = M.periodos({k: v / 9.81 for k, v in w.items()}, 3); sal = [T[0]['T']]
    for eje in 'xy':
        M.limpiar()
        for k, v in w.items(): M.fuerza(k, **{'f' + eje: H * v * (1 + (0.06 * (n[k]['x'] - 24) if eje == 'y' else 0))})
        r = M.resolver(); u = max((abs(r['u'][k][0 if eje == 'x' else 1]), k) for k in w); h = 3.0
        mp = max(np.hypot(v['Mmax'], v['Mzmax']) for k, v in r['barras'].items() if v['tipo'] == 'pilar' and not k.startswith('apoyo'))
        sal += [1000 * u[0], u[0] / h / .002, mp]
    M.limpiar()
    for k, v in w.items(): M.fuerza(k, fz=-v * (1 + .72 / (Wt / A)))
    r = M.resolver(); lar = max(abs(v['Mmax']) for k, v in r['barras'].items() if k[0] == 'l'); caida = min(r['u'][k][2] for k in w)
    ap = [r['reac'][f'B_c{y}'][2] for y in ys] if apoyo_casa else None
    cp = S[pil]['Zy'] * FY / 1.67 if pil in S else None
    print(f"{pil:10s} {viga:12s} {base_:10s} {'apoyado en la casa' if apoyo_casa else 'suelto (volado 4,84 m)':24s} T {sal[0]:.2f} s | x {sal[1]:.0f} mm ({sal[2]:.1f} × límite) y {sal[4]:.0f} mm ({sal[5]:.1f} ×) | M pilar {max(sal[3], sal[6]):.1f} kN·m de {cp:.1f} | larguero {lar:.1f} kN·m de {S[viga]['Zy']*FY/1.67:.1f}, cae {1000*caida:.0f} mm" + (f' | carga sobre la casa {ap[0]:.1f} y {ap[1]:.1f} kN (D+Lr)' if ap else ''))
    return sal
C2 = .9 * 1.3 * .4
print(f"Fuerza: columnas en voladizo R=2, C {C2:.3f} → {C2*Wt:.1f} kN; marco soldado R=3, C 0,312 → {C_E*Wt:.1f} kN; si se amarra a la casa le suma {C_E*Wt:.1f} kN al borde x = 18 (casa: 51,6)")
print('Como está dibujado'); autos('120x120x4', '120x160x4v', 'empotrada', False, C2); autos('120x120x4', '120x160x4v', 'empotrada', True, C2); autos('120x120x4', '120x160x4v', 'articulada', True, C2)
print('Pilares mayores, marco soldado arriba y pie empotrado')
S['200x200x8'] = e0['secciones']['200x200x8'] = seccion_tubo(.2, .2, .008); S['120x200x5v'] = e0['secciones']['120x200x5v'] = seccion_tubo(.12, .2, .005)
for p, v in (('150x150x6', '120x160x4v'), ('200x200x6', '120x160x4v'), ('150x150x6', '120x200x5v'), ('200x200x5', '120x200x5v')): autos(p, v, 'empotrada', True, C_E)
print(f"kilos: de 120×120×4 a 150×150×6, +{4*3.2*(S['150x150x6']['kgm']-S['120x120x4']['kgm']):.0f} kg; a 200×200×6, +{4*3.2*(S['200x200x6']['kgm']-S['120x120x4']['kgm']):.0f} kg; largueros a 120×200×5, +{23.7*(S['120x200x5v']['kgm']-S['120x160x4v']['kgm']):.0f} kg")
k = 3 * E * S['120x120x4']['Iy'] / 3.0**3; print(f'A mano, pilar en voladizo de 3,0 m: k = 3EI/h³ = {k:.0f} kN/m; con {C2*Wt/4:.1f} kN cada uno, {1000*C2*Wt/4/k:.0f} mm')
print(f'Viento: levantamiento 0,70 × {A:.0f} m² = {.7*A:.0f} kN contra 0,6·{Wt:.0f} + 0,6·4 zapatas de 19,4 kN = {.6*Wt + .6*4*.9*.9*1*24:.0f} kN')
