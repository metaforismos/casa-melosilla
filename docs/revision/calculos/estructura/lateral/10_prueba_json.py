"""barras_nuevas.json leído con el marco3d.py común, sin mis clases: tiene que dar lo mismo."""
import json, sys
from comun import *
n = json.load(open('barras_nuevas.json')); e = base(); e['nudos'].update(n['nudos_nuevos'])
for b in e['barras']:
    if b['tipo'] == 'cruz': b['perfil'] = 'Ø20'
    if b.get('pieza') == 'cruz 6' and b['j'] == 'D_15.35_0': b['j'] = 'T_15.35_0'
M = Marco(e, extra=n['extra'], sin=n['sin']); M.sin_masa = {k for k in n['nudos_nuevos'] if k[0] == 'T'}
W = a_nudos(M, pesos(base())); sismo(M, W, 'x', -1, 0); r = M.resolver()
print('ΣX', round(sum(v[0] for v in r['reac'].values()), 1), '| y = 9 se corre', round(1000 * linea_x(M, r, 9), 2), 'mm | n8 b', round(r['barras']['n8 b']['N'], 1), 'kN | pies', len(r['reac']))
from solucion import *
c = solucion(); M = c.marco(); W = a_nudos(M, pesos(base())); sismo(M, W, 'x', -1, 0); r = M.resolver(); print('con solucion.py:', round(1000 * linea_x(M, r, 9), 2), 'mm | n8 b', round(r['barras']['n8 b']['N'], 1), 'kN')
