"""Solución elegida: sensibilidades, piezas exigidas, viento, robustez, reacciones.json y barras_nuevas.json."""
from solucion import *
import json
def suelo(c, kv, kz=None):
    """Suelo que cede: se ablanda cada pilar para que sume 1/kv de hundimiento (kN/m por zapata)."""
    for b in list(c.e['barras']) + c.extra:
        if b['tipo'] == 'pilar' and b['i'].startswith('B_'):
            p, q = c.e['nudos'][b['i']], c.e['nudos'][b['j']]; L = q['z'] - p['z']; s = dict(c.e['secciones'][b['perfil']]); s['A'] = 1 / (1 / s['A'] + E / (kv * L)); k = b['perfil'] + f'~{L:.2f}'; c.e['secciones'][k] = s; b['perfil'] = k
    return c
print('=== 1. Sensibilidad de la solución')
corto(solucion(), 'base: articulada, sin diafragma, suelo E')
corto(solucion(), 'suelo C', C=C_C)
corto(solucion(), 'base empotrada', base='empotrada')
corto(solucion(), 'techo rígido', diafragma='rigido')
corto(solucion(), 'peso literal de la norma (253 kN)', C=C_E * 253 / 165.3)
corto(solucion(), 'peso común del encargo (150 kN)', C=C_E * 150 / 165.3)
corto(solucion('Ø16', 'Ø20', 'Ø16'), 'todas las cruces Ø16 (x=18 en Ø20)')
corto(solucion(d448='Ø20'), 'n8 y n9 en Ø20')
corto(solucion(), 'sin conexiones que desarrollen la barra: R = 2 (C 0,468)', C=0.468)
corto(suelo(solucion(), 26000), 'suelo cede: zapata + viga de fundación (26 MN/m)')
corto(suelo(solucion(), 7200), 'suelo cede: solo zapata, ks 20 MN/m³ (7,2 MN/m)')
print('\n=== 3. Piezas más exigidas (peor de las combinaciones con sismo y viento)')
c = solucion(); M = c.marco(); W = a_nudos(M, pesos(base()))
casos = [(e, s, a, 1.0) for e in 'xy' for s in (1, -1) for a in (0, 1, -1)] + [('v' + e, s, 0, 1.0) for e in 'xy' for s in (1, -1)]
comb = [('D+E', 1, 0, 1), ('0,6D+E', .6, 0, 1), ('D+0,75E+0,75Lr', 1, .75 * .72, .75)]
peor, Nrod, empuje = {}, {}, {}
for ca in casos:
    for nom, D, Lr, f in comb:
        carga(M, W, (ca[0], ca[1], ca[2], f), D, Lr); r = M.resolver()
        for k, v in r['barras'].items():
            if v['perfil'].startswith('Ø'):
                if v['N'] > Nrod.get(k, (0,))[0]: Nrod[k] = (v['N'], v['perfil'], nom, ca[0], ca[1])
                continue
            if v['perfil'] == 'IPE 240': continue
            Lz = v['L'] if v['tipo'] != 'pilar' else None
            u = uso(M, k, v, Lz); g = (v['tipo'], v['perfil'])
            if u > peor.get(g, (0,))[0]: peor[g] = (u, k, nom.replace('E', 'W') if ca[0][0] == 'v' else nom, ca[0], ca[1], v['N'], v['Mmax'], v['Mzmax'])
            if v['tipo'] in ('techo', 'amarre') and v['N'] < empuje.get(v['tipo'], (0,))[0]: empuje[v['tipo']] = (v['N'], k, nom, ca[0], cap(M.secc[v['perfil']], v['L']))
for g, v in sorted(peor.items(), key=lambda t: -t[1][0]): print(f"  {g[0]:9s}{g[1]:11s} {100*v[0]:4.0f} %  {v[1]:28s} {v[2]:16s} {v[3]}{v[4]:+d}  N {v[5]:6.1f}  My {v[6]:5.1f}  Mz {v[7]:5.1f}")
for k, v in empuje.items(): print(f"  mayor empuje en {k}: {v[0]:.1f} kN en {v[1]} ({v[2]}, {v[3]}), aguanta {v[4]['Nc']:.0f} kN sin ayuda de la plancha (esbeltez {v[4]['el']:.0f})")
print('  cruces: ' + ' · '.join(f"{k} {v[1]} {v[0]:.0f} kN {100*v[0]/T_adm(v[1]):.0f}% ({v[3]})" for k, v in sorted(Nrod.items(), key=lambda t: -t[1][0] / T_adm(t[1][1]))[:12]))
print('  mismo cálculo, solo gravedad: ', end=''); carga(M, W, None, 1, .72); r = M.resolver(); print(' · '.join(f"{t} {100*max(uso(M,k,v) for k,v in r['barras'].items() if v['tipo']==t and v['perfil']!='IPE 240'):.0f}%" for t in ('techo', 'marco', 'pilar')), '(D + Lr 0,72)')

print('\n=== 4. Reacciones por caso')
def reac(D=0, Lr=0, caso=None, suc=0):
    carga(M, W, caso, D, Lr)
    if suc: M.repartir_techo(-suc)
    r = M.resolver(); return {k[2:]: [round(float(x), 2) for x in v[:3]] for k, v in r['reac'].items()}
R = {'permanente': reac(1), 'permanente_techo_0,35': None, 'sobrecarga_0,72': reac(0, .72)}
carga(M, W, None, 1, 0, .35); r = M.resolver(); R['permanente_techo_0,35'] = {k[2:]: [round(float(x), 2) for x in v[:3]] for k, v in r['reac'].items()}
for e in 'xy':
    for s, t in ((1, '+'), (-1, '-')):
        for a, tt in ((0, ''), (1, ' torsion+'), (-1, ' torsion-')): R[f'sismo {t}{e}{tt}'] = reac(caso=(e, s, a, 1.0))
        R[f'viento {t}{e}'] = reac(caso=('v' + e, s, 0, 1.0))
R['levantamiento_0,70'] = reac(suc=SUC)
for k, v in R.items(): print(f"  {k:24s} ΣX {sum(q[0] for q in v.values()):7.1f}  ΣY {sum(q[1] for q in v.values()):7.1f}  ΣZ {sum(q[2] for q in v.values()):7.1f}   mín Z {min(v.items(), key=lambda t: t[1][2])}")
neto = {}
for k in R['permanente']:
    neto[k] = min((0.6 * R['permanente'][k][2] + R[q][k][2], q) for q in R if q[:3] in ('sis', 'vie'))
    neto[k] = min(neto[k], (0.6 * R['permanente'][k][2] + R['levantamiento_0,70'][k][2], 'levantamiento'))
print('  tirón neto en el pie, 0,6D + caso (sin contar zapata):'); print('   ', ' · '.join(f'{k} {v[0]:.0f} ({v[1]})' for k, v in sorted(neto.items(), key=lambda t: t[1][0])[:14]))
comp = {k: max((R['permanente'][k][2] + max(R[q][k][2], .75 * R[q][k][2] + .75 * R['sobrecarga_0,72'][k][2]), q) for q in R if q[:3] in ('sis', 'vie')) for k in R['permanente']}
print('  compresión mayor en el pie, D + caso:'); print('   ', ' · '.join(f'{k} {v[0]:.0f} ({v[1]})' for k, v in sorted(comp.items(), key=lambda t: -t[1][0])[:10]))
hor = {k: max(np.hypot(*R[q][k][:2]) for q in R if q[:3] in ('sis', 'vie')) for k in R['permanente']}
print('  empuje de lado mayor en el pie:', ' · '.join(f'{k} {v:.0f}' for k, v in sorted(hor.items(), key=lambda t: -t[1])[:8]))
json.dump(dict(que='Fuerza del suelo sobre el pie de cada pilar (kN; x, y, z; z + = el suelo empuja hacia arriba; z − = el pie tira). Clave: x_y del pilar. Solución con cruces nuevas (barras_nuevas.json). Base articulada, sin diafragma.',
    ojo=['Sismo a nivel admisible, C 0,312, P 165 kN. Suelo C: × 0,81. Peso literal de la norma (253 kN): × 1,53.', 'Los casos «torsion±» son los del 10 % de excentricidad accidental: usar el peor de los tres por signo.', 'Las cruces solo tiran: no sumar casos ±; cada caso se resolvió solo y la superposición con el peso es aproximada.',
         'Permanente = techo 0,24 kN/m² + acero con 8 % de placas. NO incluye muros ni tabiques: se apoyan en vigas de fundación y radier (mitad de abajo y de arriba).', 'Viento horizontal 0,85 kN/m² en la mitad de arriba de los muros; el −y suma la componente de la succión del techo. El levantamiento va aparte: 0,70 kN/m².', 'Pies nuevos: 5.3_4.48, 1.35_4.48 y 18_2.06.'],
    casos=R), open('reacciones.json', 'w'), ensure_ascii=False, indent=1)
viejas = {b['id'] for b in expediente()['barras']}
nn = [{k: v for k, v in b.items()} for b in c.extra]
json.dump(dict(que='Piezas nuevas de la solución lateral, para pasar a marco3d como `extra` (con los nudos nuevos agregados al expediente) y `sin`.', nudos_nuevos={k: v for k, v in c.e['nudos'].items() if k not in expediente()['nudos']},
    sin=c.sin, cambia_perfil={f'cruz {i}': 'Ø20 (era Ø16)' for i in range(1, 8)}, cruz_6='la diagonal que llegaba a D_15.35_0 llega a T_15.35_0', secciones_nuevas={k: {q: float(w) if not isinstance(w, (str, bool)) else w for q, w in c.e['secciones'][k].items()} for k in ('Ø20', 'Ø25')}, extra=nn, kg={k: round(float(v), 1) for k, v in c.kg.items()}), open('barras_nuevas.json', 'w'), ensure_ascii=False, indent=1)
print('\nkg nuevos:', {k: round(float(v)) for k, v in c.kg.items()}, 'suma', round(sum(c.kg.values())), '· costo aprox $', round(costo(c) / 1e6, 2), 'M (con 10 kg de placas y tensor por cruz nueva)')
