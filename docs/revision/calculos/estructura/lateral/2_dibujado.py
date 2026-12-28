from comun import *
e = base()
def corre(base_, dia, C=C_E, detalle=False):
    print(f'\n=== base {base_} · techo {"rígido" if dia=="rigido" else "sin diafragma"} · C {C}')
    M = Marco(e, base=base_, diafragma=dia); W = a_nudos(M, pesos(e)); P, cx, cy = centro(M, W)
    m = {n: w / 9.81 for n, w in W.items()}
    T = M.periodos(m, 4); print('  periodos:', ' | '.join(f"{t['T']:.2f} s (x {t['masa_x']*100:.0f} %, y {t['masa_y']*100:.0f} %)" for t in T))
    N = {}
    for eje in 'xy':
        for s in (1, -1):
            for acc in (0, 1, -1):
                M.limpiar(); sismo(M, W, eje, s, acc, C); r = M.resolver(); d = derivas(M, r, W, eje)
                for k, b in r['barras'].items():
                    if b['tipo'] == 'cruz' and abs(b['N']) > abs(N.get((eje, k), (0,))[0]): N[eje, k] = (b['N'], s, acc)
                if s == 1:
                    if eje == 'x': li = ' '.join(f'y{y}:{1000*linea_x(M,r,y):.0f}' for y in (0, 3.16, 4.48, 6.74, 9))
                    else: li = ' '.join(f'x{x}:{1000*linea_y(M,r,x):.0f}' for x in (0, 1.8, 4.1, 6.3, 8, 9.2, 10.8, 12.7, 14.1, 18))
                    print(f"  sismo {eje} acc {acc:+d}: CM {1000*d['cm']:.0f} mm (h/{1/d['dcm']:.0f}) · peor {d['peor']} {1000*d['upeor']:.0f} mm = {d['dpeor']/0.002:.1f} × 0,002h | {li}")
    for eje in 'xy':
        print(f'  cruces, sismo {eje}: ' + ' · '.join(f"{k} {v[0]:.0f}" for (ee, k), v in N.items() if ee == eje and v[0] > .5), '(kN)')
def tirones():
    print('\n=== tirón hacia arriba en cada pie (kN; sismo solo, peor signo y torsión) y neto con 0,6 del peso')
    for dia in ('ninguno', 'rigido'):
        M = Marco(e, diafragma=dia); W = a_nudos(M, pesos(e)); M.limpiar(); M.repartir_techo(.24); M.peso_propio(1.08); D = {k: v[2] for k, v in M.resolver()['reac'].items()}; up = {}
        for eje in 'xy':
            for s in (1, -1):
                for acc in (0, 1, -1):
                    M.limpiar(); sismo(M, W, eje, s, acc); r = M.resolver()
                    for k, v in r['reac'].items(): up[k] = min(up.get(k, 0), v[2])
        print('  techo', dia, ' · '.join(f'{k[2:]} {v:.0f} (neto {v + .6 * D[k]:.0f})' for k, v in sorted(up.items(), key=lambda t: t[1]) if v < -3))
        M.limpiar(); sismo(M, W, 'x', -1, 0); r = M.resolver(); print('     sismo −x: momento en el apoyo de la viga principal sobre el dintel', round(max(abs(v['Mzmax']) + abs(v['Mmax']) for k, v in r['barras'].items() if k.startswith('apoyo')), 1), 'kN·m, corte', round(max(v['Vy'] + v['V'] for k, v in r['barras'].items() if k.startswith('apoyo')), 1), 'kN')
tirones()
for b in ('articulada', 'empotrada'):
    for d in ('ninguno', 'rigido'): corre(b, d)
