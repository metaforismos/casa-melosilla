"""Comprobación de la V58 tal como quedó dibujada (expediente-v58.json), con el programa de los agentes: movimiento y cruces de la casa, y el techo de los autos pieza por pieza.
Uso: node expediente.mjs v58 && /opt/homebrew/bin/python3.13 verifica58.py"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [AQUI, os.path.join(AQUI, 'lateral')]
import comun
from comun import *
X = expediente(os.path.join(AQUI, 'expediente-v58.json')); comun.expediente = lambda: X
e0 = base(); e0['secciones']['Ø19'] = barra(.019); S = e0['secciones']
topes = {'x': 3, 'y': 3}; mal = []
def dice(ok, t):
    print(('  ' if ok else '  NO CUMPLE  ') + t)
    if not ok: mal.append(t)

def casa(extra_y=0.0, rig='ninguno'):
    """`extra_y`: kN que el techo de los autos le pasa en y a cada uno de sus dos apoyos en x = 18."""
    M = Marco2(copy.deepcopy(e0), diafragma=rig); sal = {}
    # El peso va a los marcos, como en la revisión de los agentes: en un poste a mitad de una viga de techo solo mediría cómo se dobla esa viga entre dos marcos, no cuánto se ladea la casa.
    M.sin_masa = {b[k] for b in e0['barras'] if 'libera' in b for k in 'ij' if k != b['libera']}; W = a_nudos(M, pesos(e0))
    for eje in 'xy':
        peor, cm, uso = (0, ''), 0, {}
        for s in (1, -1):
            for acc in (-1, 0, 1):
                M.limpiar(); sismo(M, W, eje, s, acc)
                if eje == 'y' and extra_y:
                    for n in ('T_18_0', 'T_18_5.94'): M.fuerza(n, fy=s * extra_y)
                r = M.resolver(); d = derivas(M, r, W, eje); cm = max(cm, d['dcm']); peor = max(peor, (d['dpeor'], d['peor']))
                for i, v in r['barras'].items():
                    s_ = M.secc[v['perfil']]
                    if s_['tipo'] == 'tensor': uso[i] = max(uso.get(i, 0), v['N'] / min(FY * s_['A'] / 1.67, .75 * 400e3 * s_['A'] / 2))
        sal[eje] = (peor, cm, max((v, k) for k, v in uso.items()))
    return sal, sum(W.values())

print('CASA'); s, W = casa(); print(f'  peso que se cuenta {W:.0f} kN')
for eje, (p, cm, u) in s.items():
    dice(p[0] <= .003 and cm <= .002, f'sismo en {eje}: centro {1e3*cm:.2f} ‰ (tope 2), peor punto {1e3*p[0]:.2f} ‰ en {p[1]} (tope 3)'); dice(u[0] <= 1, f'cruz más exigida {100*u[0]:.0f} %: {u[1]}')

def autos(sujeto_y, amarre=True, C=.312):
    """Ejes reales. `sujeto_y`: el apoyo en la casa lo frena a lo largo del muro (y) y lo deja libre hacia la casa (x)."""
    A = X['techoAutos']; H = lambda y: A['alturaCubierta']['cerro'] + .12 * (y + .1); e = copy.deepcopy(e0); N, B = {}, []; yb, yf = A['vigas'][1]['en'], A['vigas'][0]['en']
    entre = sorted([v for v in A['vigas'] if v['eje'] == 'y'], key=lambda v: v['en']); xs = [v['en'] for v in entre]; fu = [v['en'] for v in entre if v['id'] == 'fuerte']; hueco = next(v for v in A['vigas'] if v['id'] == 'entre' and v['eje'] == 'x')
    n = lambda k, x, y, z: (N.setdefault(k, dict(x=x, y=y, z=z)), k)[1]
    zb, zf = H(yb) - .27, H(yf) - .12
    for x in xs: n(f'T_{x}_b', x, yb, zb); n(f'T_{x}_f', x, yf, zf)
    for a, b in zip(xs, xs[1:]):
        for q in 'bf': B.append(dict(id=f'orilla {q} {a}', tipo='marco', perfil='IPE 200', i=f'T_{a}_{q}', j=f'T_{b}_{q}'))
    for x in fu:
        for q, y in (('b', yb), ('f', yf)):
            pie = n(f'B_{x}_{q}', x, y, -.15); cab = f'T_{x}_{q}'
            if q == 'b': n(f'T_{x}_c', x, y, H(y) - .12); B.append(dict(id=f'cabeza {x}', tipo='pilar', perfil='150x150x4', i=cab, j=f'T_{x}_c'))
            B.append(dict(id=f'pilar {x}_{q}', tipo='pilar', perfil='150x150x4', i=pie, j=cab))
        B.append(dict(id=f'fuerte {x}', tipo='marco', perfil='200x100x4', i=f'T_{x}_c', j=f'T_{x}_f'))
    corta = [v['en'] for v in entre if v['id'] == 'entre' and v['de'] > 1]; yh = hueco['en']
    lados = [x for x in xs if x not in fu and x not in corta]; ha, hb = max(x for x in lados if x < min(corta)), min(x for x in lados if x > max(corta)); cad = [ha, *corta, hb]
    for x in cad: n(f'T_{x}_h', x, yh, H(yh) - .1)
    for a, b in zip(cad, cad[1:]): B.append(dict(id=f'hueco {a}', tipo='marco', perfil='150x50x3', i=f'T_{a}_h', j=f'T_{b}_h'))
    for x in lados + corta:
        puntos = ['h', 'f'] if x in corta else ['b', 'h', 'f'] if x in cad else ['b', 'f']
        for a, b in zip(puntos, puntos[1:]): B.append(dict(id=f'entre {x} {a}', tipo='marco' if (x in cad and x not in corta) else 'amarre', perfil='150x50x3', i=f'T_{x}_{a}', j=f'T_{x}_{b}'))
    # pies: con las vigas de fundación, la zapata no gira sola (25 × 40 fisurada, EI 14.013 kN·m²)
    S_ = e['secciones']; S_['fund'] = dict(tipo='tubo', A=.1, Iy=14013 / 2e8, Iz=14013 / 2e8, J=1e-5, Wy=1, Wz=1, Zy=1, Zz=1, h=.4, b=.25, kgm=0)
    if amarre:
        for q in 'bf': B.append(dict(id=f'fund {q}', tipo='marco', perfil='fund', i=f'B_{fu[0]}_{q}', j=f'B_{fu[1]}_{q}'))
        for x in fu: B.append(dict(id=f'fund {x}', tipo='marco', perfil='fund', i=f'B_{x}_b', j=f'B_{x}_f'))
    x0 = xs[0]
    for q, y in (('b', yb), ('f', yf)):  # apoyo en la casa: biela vertical y, si se pide, biela a lo largo del muro
        n(f'B_casa_{q}', x0, y, -.1); B.append(dict(id=f'apoyo {q}', tipo='amarre', perfil='100x100x4', i=f'B_casa_{q}', j=f'T_{x0}_{q}'))
        if sujeto_y: n(f'B_lado_{q}', x0, y - 1, N[f'T_{x0}_{q}']['z']); B.append(dict(id=f'lado {q}', tipo='amarre', perfil='100x100x4', i=f'B_lado_{q}', j=f'T_{x0}_{q}'))
    # la plancha de zinc atornillada a las costaneras hace trabajar junta la parte de los autos; el policarbonato no
    z0 = [x for x in xs if x >= fu[0]]
    for a, b in zip(z0, z0[1:]): B += [dict(id=f'zinc {a} {k}', tipo='amarre', perfil='50x50x3', i=f'T_{a}_{k[0]}', j=f'T_{b}_{k[1]}') for k in ('bf', 'fb')]
    e['nudos'], e['barras'] = N, B; M = Marco(e, base='articulada')
    kg, w = 9.81e-3, {}
    def pesa(k, v): w[k] = w.get(k, 0) + v
    for b in B:
        if b['id'].split()[0] in ('orilla', 'fuerte', 'entre', 'hueco', 'pilar'):
            L, f = M.eje[b['id']][0], (1 if b['id'][0] != 'p' else .5)
            for k in ((b['j'],) if b['id'][0] == 'p' else (b['i'], b['j'])): pesa(k, S_[b['perfil']]['kgm'] * L * 1.08 * kg * f / (1 if b['id'][0] == 'p' else 2))
    r_ = A['rect']; P = A['paneles']; p0 = P['desde'][0]; p1 = p0 + P['columnas'] * (P['medida'][0] + P['junta'])
    m = [r_[0]] + [(a + b) / 2 for a, b in zip(xs, xs[1:])] + [r_[2]]
    for i, x in enumerate(xs):
        an = m[i + 1] - m[i]; q = ((4.9 if x >= fu[0] - .01 else 2.0) + 2.4) * 6.1 * an + 15 * 28 * max(0, min(m[i + 1], p1) - max(m[i], p0)) / (p1 - p0)   # 2,4: costaneras
        ks = [f'T_{x}_{"h" if x in corta else "b"}', f'T_{x}_f']
        for k in ks: pesa(k, q * kg / 2)
    Wt = sum(w.values()); xc = sum(v * N[k]['x'] for k, v in w.items()) / Wt
    print(f'  pesa {Wt:.1f} kN; centro en x {xc:.1f}' + ('; lo frena la casa a lo largo del muro' if sujeto_y else '; suelto de lado'))
    peor_u = {}
    for eje in 'xy':
        c0, k_, b_ = (xc, 'x', 1.19) if eje == 'y' else (3.0, 'y', .61); I = sum(v * (N[k][k_] - c0)**2 for k, v in w.items()); mv = {}; cm = 0; m1 = 0; emp = {}
        for acc in (-1, 0, 1):
            M.limpiar()
            for k, v in w.items(): M.fuerza(k, **{'f' + eje: C * v * (1 + acc * b_ * Wt * (N[k][k_] - c0) / I)})
            r = M.resolver(); d = 0 if eje == 'x' else 1; cm = max(cm, abs(sum(v * r['u'][k][d] for k, v in w.items()) / Wt))
            for k in w: mv[k] = max(mv.get(k, 0), abs(r['u'][k][d]))
            for i, v in r['barras'].items():
                t = i.split()[0]
                if t in ('pilar', 'orilla', 'fuerte', 'entre'):
                    sc = S_[v['perfil']]; peor_u[t] = max(peor_u.get(t, 0), abs(v['Mmax']) / (sc['Zy'] * FY / 1.67) + abs(v['Mzmax']) / (sc['Zz'] * FY / 1.67))
                if t == 'lado': emp[i] = max(emp.get(i, 0), abs(v['N']))
        pil = max(v / (N[k]['z'] + .15) for k, v in mv.items() if any(k == f'T_{x}_{q}' for x in fu for q in 'bf')); pta = max(v for k, v in mv.items() if N[k]['x'] == x0)
        dice(cm / 3.2 <= .002 and pil <= .003, f'sismo en {eje}: centro {1e3*cm:.1f} mm ({1e3*cm/3.2:.2f} ‰, tope 2); peor pilar {1e3*pil:.2f} ‰ (tope 3)'); print(f'    la punta junto a la casa se corre {1e3*pta:.0f} mm' + (f'; empuja a la casa {max(emp.values()):.1f} kN por apoyo' if emp else ''))
    print('    lo más exigido, solo sismo: ' + ', '.join(f'{k} {100*v:.0f} %' for k, v in peor_u.items()))
    # peso, sobrecarga de techo 0,72 kN/m² (se rebaja a 0,58 por área en las orillas) y viento que levanta 1,1
    for nm, f, q in (('peso + sobrecarga', 1, .58), ('viento que levanta', .6, -1.1 * .6)):
        M.limpiar()
        for k, v in w.items(): M.fuerza(k, fz=-f * v)
        for i, x in enumerate(xs):
            for a in ([yh, yf] if x in corta else [yb, yf],): 
                for k in ([f'T_{x}_h', f'T_{x}_f'] if x in corta else [f'T_{x}_b', f'T_{x}_f']): M.fuerza(k, fz=-q * 6.1 / 2 * (m[i + 1] - m[i]))
        r = M.resolver(); us = {}
        for i, v in r['barras'].items():
            t = i.split()[0]
            if t in ('orilla', 'pilar', 'fuerte'): sc = S_[v['perfil']]; us[t] = max(us.get(t, 0), abs(v['Mmax']) / (sc['Zy'] * FY / 1.67) + abs(v['Mzmax']) / (sc['Zz'] * FY / 1.67) + abs(v['N']) / (sc['A'] * FY / 1.67))
        L = 5.9; wq = (abs(q) if q < 0 else .72) * 1.11 + (.12 if q > 0 else -.07); us['entre'] = wq * L**2 / 8 / (S_['150x50x3']['Wy'] * FY / 1.67)
        baja = min(r['u'][k][2] for k in w); sube = max(r['u'][k][2] for k in w); ap = [r['reac'][f'B_casa_{q_}'][2] for q_ in 'bf']; pies = min(r['reac'][k][2] for k in r['reac'] if 'casa' not in k and 'lado' not in k)
        dice(max(us.values()) <= 1, f'{nm}: ' + ', '.join(f'{k} {100*v:.0f} %' for k, v in us.items()) + f'; se mueve {1e3*(baja if q > 0 else sube):.0f} mm; en la casa {ap[0]:.1f} y {ap[1]:.1f} kN; pie que menos carga {pies:.1f} kN')
    return max(emp.values()) if emp else 0

antes = list(mal); print('TECHO DE LOS AUTOS, con las zapatas sueltas'); autos(True, amarre=False)
print('TECHO DE LOS AUTOS, con ellas pero suelto a lo largo del muro (así se corre la punta: por eso el apoyo lo frena)'); autos(False); mal.clear()
print('TECHO DE LOS AUTOS como quedó: vigas de fundación y apoyo que lo frena a lo largo del muro'); f = autos(True)
print(f'CASA con ese empuje ({f:.1f} kN por apoyo)'); s, W = casa(f)
for eje, (p, cm, u) in s.items(): dice(p[0] <= .003 and cm <= .002 and u[0] <= 1, f'sismo en {eje}: centro {1e3*cm:.2f} ‰, peor punto {1e3*p[0]:.2f} ‰ en {p[1]}; cruz {100*u[0]:.0f} % {u[1]}')
mal += antes
print('\n' + ('TODO CUMPLE' if not mal else f'{len(mal)} NO CUMPLE:\n  ' + '\n  '.join(mal)))
