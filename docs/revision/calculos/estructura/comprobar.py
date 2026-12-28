"""Comprueba marco3d.py contra casos con respuesta conocida y contra el equilibrio de la casa entera.
Uso: /opt/homebrew/bin/python3.13 comprobar.py"""
import copy

import numpy as np

from marco3d import Marco, expediente

EXP = expediente()
malos = 0


def ok(que, hay, debe, tol=0.01):
    global malos
    bien = abs(hay - debe) <= tol * max(abs(debe), 1e-9)
    malos += not bien
    print(f"{'bien' if bien else 'MAL '}  {que:<62} {hay:12.5g}  esperado {debe:12.5g}")


def mini(nudos, barras, **k):
    e = copy.deepcopy(EXP)
    e['nudos'] = {n: dict(x=p[0], y=p[1], z=p[2]) for n, p in nudos.items()}
    e['barras'] = barras
    return Marco(e, **k)


s = EXP['secciones']['200x100x4']
E = 2e8
# 1. Voladizo vertical empotrado, con fuerza en x: usa la inercia del lado que corresponde.
for perfil, eje in (('150x100x5', 'x'), ('150x100x5', 'y')):
    M = mini({'B_a': (0, 0, 0), 'T_b': (0, 0, 3)}, [dict(id='p', tipo='pilar', perfil=perfil, i='B_a', j='T_b')], base='empotrada')
    M.fuerza('T_b', **{'f' + eje: 10})
    r = M.resolver()
    b, h, t = (0.15, 0.10, 0.005) if eje == 'x' else (0.10, 0.15, 0.005)  # en x, los 15 cm van en el sentido de la fuerza
    I = (h * b**3 - (h - 2 * t) * (b - 2 * t)**3) / 12
    ok(f'Voladizo {perfil}, fuerza en {eje}: desplazamiento', r['u']['T_b'][0 if eje == 'x' else 1], 10 * 27 / (3 * E * I))
    ok('  momento en el pie', abs(r['barras']['p']['Mzmax' if eje == 'x' else 'Mmax']), 30)
# 2. Viga de dos puntas articuladas, con carga pareja.
M = mini({'B_a': (0, 0, 0), 'B_b': (4, 0, 0)}, [dict(id='v', tipo='amarre', perfil='200x100x4', i='B_a', j='B_b')])
M.repartida('v', wz=-5)
r = M.resolver()['barras']['v']
ok('Viga simple: momento al medio', abs(r['Mmax']), 5 * 16 / 8)
ok('Viga simple: flecha', r['flecha'], 5 * 5 * 4**4 / (384 * E * s['Iy']), 0.02)
ok('Viga simple: corte', r['V'], 10)
# 3. Viga continua de dos tramos: momento en el apoyo del medio wL²/8, sobre pilares muy cortos articulados.
M = mini({'B_a': (0, 0, -1), 'B_b': (0, 4, -1), 'B_c': (0, 8, -1), 'T_a': (0, 0, 0), 'T_b': (0, 4, 0), 'T_c': (0, 8, 0)},
         [dict(id='1', tipo='marco', perfil='200x100x4', i='T_a', j='T_b'), dict(id='2', tipo='marco', perfil='200x100x4', i='T_b', j='T_c')] +
         [dict(id='p' + k, tipo='pilar', perfil='100x100x4', i='B_' + k, j='T_' + k, articulada=True) for k in 'abc'] + [dict(id='x', tipo='amarre', perfil='100x100x4', i='B_a', j='T_b')])
for b in '12':
    M.repartida(b, wz=-5)
r = M.resolver()
ok('Dos tramos: momento sobre el apoyo', abs(r['barras']['1']['Mj']), 5 * 16 / 8, 0.03)
# 4. Paño con cruz: solo trabaja la diagonal tirada, N = H / cos.
nd = {'B_a': (0, 0, 0), 'B_b': (3, 0, 0), 'T_a': (0, 0, 3), 'T_b': (3, 0, 3)}
br = [dict(id='pa', tipo='pilar', perfil='100x100x4', i='B_a', j='T_a', articulada=True), dict(id='pb', tipo='pilar', perfil='100x100x4', i='B_b', j='T_b', articulada=True),
      dict(id='v', tipo='amarre', perfil='100x100x4', i='T_a', j='T_b'), dict(id='d1', tipo='cruz', perfil='Ø16', i='B_a', j='T_b'), dict(id='d2', tipo='cruz', perfil='Ø16', i='B_b', j='T_a')]
M = mini(nd, br)
M.fuerza('T_a', fx=10)
r = M.resolver()
ok('Cruz: fuerza en la diagonal tirada', r['barras']['d1']['N'], 10 * np.sqrt(2))
ok('Cruz: la otra queda floja', r['barras']['d2']['N'], 0)
ok('Cruz: tira del pie del pilar contrario', r['reac']['B_b'][2], 10)
# 5. Pórtico de pies articulados y viga muy rígida: Δ = H·h³ / (2·3EI).
e2 = copy.deepcopy(EXP)
M = mini(nd, [dict(id='pa', tipo='pilar', perfil='100x100x4', i='B_a', j='T_a'), dict(id='pb', tipo='pilar', perfil='100x100x4', i='B_b', j='T_b'), dict(id='v', tipo='marco', perfil='rig', i='T_a', j='T_b')])
M.secc['rig'] = dict(tipo='tubo', A=1, Iy=1, Iz=1, J=1, kgm=0)
M.fuerza('T_a', fx=10)
ok('Pórtico articulado: desplazamiento', M.resolver()['u']['T_b'][0], 10 * 27 / (6 * E * EXP['secciones']['100x100x4']['Iy']), 0.02)
# 6. Periodo de un voladizo con masa en la punta.
M = mini({'B_a': (0, 0, 0), 'T_b': (0, 0, 3)}, [dict(id='p', tipo='pilar', perfil='100x100x4', i='B_a', j='T_b')], base='empotrada')
ok('Periodo de una masa en la punta', M.periodos({'T_b': 2.0})[0]['T'], 2 * np.pi * np.sqrt(2 * 27 / (3 * E * EXP['secciones']['100x100x4']['Iy'])))
# 7. La casa: lo que entra por el techo sale por los pies, en cada dirección y con cada opción.
for op in (dict(), dict(base='empotrada', techo='continua'), dict(diafragma='rigido')):
    M = Marco(EXP, **op)
    M.repartir_techo(1.0)
    r = M.resolver()
    ok(f'Casa {op or "tal cual"}: suma vertical con 1 kN/m²', sum(v[2] for v in r['reac'].values()), 18 * 9.2, 0.001)
M = Marco(EXP, diafragma='rigido')
for k in [k for k in M.nudos if k.startswith('T_')]:
    M.fuerza(k, fx=1)
r = M.resolver()
ok('Casa: suma en x con 1 kN por nudo de techo', -sum(v[0] for v in r['reac'].values()), len([k for k in M.nudos if k.startswith('T_')]), 0.001)
# 8. La viga de techo más cargada, contra la cuenta a mano (previo.mjs): 1,45 kN/m² en 1,13 m y 4,1 m de luz.
M = Marco(EXP)
M.repartir_techo(1.45)
r = M.resolver()
ok('Viga de techo del dormitorio principal: momento', max(abs(v['Mmax']) for k, v in r['barras'].items() if k == 'techo y6.74/1'), 1.45 * 1.13 * 4.1**2 / 8, 0.01)
print('\nTODO BIEN' if not malos else f'\n{malos} MAL')
