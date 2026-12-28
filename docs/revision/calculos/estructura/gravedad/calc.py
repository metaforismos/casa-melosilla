"""Cálculo de gravedad y succión. Uso: /opt/homebrew/bin/python3.13 calc.py > resultados.txt"""
import math
import numpy as np
from acero import perfil, flexion, corte, compresion, interaccion, E, OM
from modelo import Casa, EXP

D, D2, LR, UP, WH, F8 = 0.24, 0.35, 0.72, 0.70, 0.85, 1.08
SEN = 0.12 / math.hypot(1, .12)
B = EXP['barras']; N = EXP['nudos']
def tit(t): print('\n' + '=' * 6, t)

def casa(q=0, pp=0, **k):
    M = Casa(**k); 
    if q: M.repartir_techo(q)
    if pp: M.peso_propio(pp)
    return M, M.resolver()

# ------------------------------------------------------------------ 1. vigas
tit('0. PESOS')
M = Casa(); anchos = M.anchos_techo(); print('ancho que carga cada viga de techo', {float(k): round(float(v), 3) for k, v in anchos.items()})
kg = {}
for b in M.barras: kg[b['tipo']] = kg.get(b['tipo'], 0) + M.eje[b['id']][0] * M.secc[b['perfil']]['kgm']
area = 18.2 * 9.2; techo_kg = sum(v for k, v in kg.items() if k not in ('pilar', 'cruz')) * F8
print('kg por tipo', {k: round(v) for k, v in kg.items()}, '| acero de techo con placas', round(techo_kg), f'kg = {techo_kg*9.81e-3/area:.3f} kN/m2')

tit('1. VIGAS DE TECHO 150x50x3 (a mano, tramo a tramo)')
s = perfil('150x50x3'); w0 = s['kgm'] * 9.81e-3
def viga_techo(perf, q, L, a, Fy=250):
    s = perfil(perf); w0 = s['kgm'] * 9.81e-3; w = q * a + w0; Mt = w * L * L / 8
    my, mz = Mt * math.cos(math.atan(.12)), Mt * SEN
    u = my / flexion(s, L, Fy) + mz / flexion(s, L, Fy, 'z'); fl = 5 * w * L**4 / (384 * E * s['Iy']); fz = 5 * w * SEN * L**4 / (384 * E * s['Iz'])
    return dict(w=w, M=Mt, u=u, fl=fl * 1e3, rel=L / fl, fz=fz * 1e3, R=w * L / 2, V=w * L / 2 / corte(s, Fy))
piezas = {}
for b in M.barras:
    if b['tipo'] == 'techo': piezas.setdefault(round(N[b['i']]['y'], 3), []).append((N[b['i']]['x'], N[b['j']]['x']))
peor = max((viga_techo('150x50x3', D + LR, j - i, anchos[y])['u'], y, i, j) for y, l in piezas.items() for i, j in l); print('más exigida: y %.2f, x %.1f a %.1f' % peor[1:])
Lp, ap = peor[3] - peor[2], anchos[peor[1]]
for nom, q in (('D+Lr', D + LR), ('D+Lr con D 0,35', D2 + LR), ('Lr sola', LR)):
    r = viga_techo('150x50x3', q, Lp, ap); print(f"{nom:<18} w {r['w']:.2f} kN/m  M {r['M']:.2f}  uso {r['u']*100:.0f} % (sin inclinar {r['M']/flexion(s, Lp)*100:.0f})  corte {r['V']*100:.0f} %  flecha {r['fl']:.1f} mm = L/{r['rel']:.0f} (de lado {r['fz']:.1f})  apoyo {r['R']:.2f} kN")
wD = D * ap + w0; Mp = wD * Lp**2 / 8 + 1.0 * Lp / 4; f1 = 1.0 * Lp**3 / (48 * E * s['Iy']); print(f'D + 1 kN al medio: M {Mp:.2f}, uso {Mp*(1/flexion(s,Lp)+SEN/flexion(s,Lp,eje="z"))*100:.0f} %, flecha del kN {f1*1e3:.1f} mm = L/{Lp/f1:.0f}')
r9 = viga_techo('150x50x3', D + LR, 4.1, anchos[9.0]); print(f"y = 9 sobre vidrios fijos: L/{r9['rel']:.0f}")
for extra in (0.33, 0.8): w = r9['w'] + extra; f = 5 * w * 4.1**4 / (384 * E * s['Iy']); print(f"   si además le cuelgan {extra} kN/m de muro o vidrio: {f*1e3:.1f} mm = L/{4.1/f:.0f}")
for t in ('150x50x2', '100x50x3', '100x50x4'):
    r = viga_techo(t, D + LR, Lp, ap); rl = viga_techo(t, LR - 0, Lp, ap); print(f"con {t}: uso {r['u']*100:.0f} %, L/{r['rel']:.0f}")
print('Horizontal: si el muro del frente se apoya arriba en la viga y = 9 (paneles parados) o la del cerro en y = 0')
for y, h, L in ((9, 3.98, 4.1), (0, 2.9, 3.9)):
    for p in (WH, 0.60):
        w = p * h / 2; m = w * L * L / 8; f = 5 * w * L**4 / (384 * E * s['Iz']); v = viga_techo('150x50x3', D, L, anchos[float(y)])
        print(f"   y {y}: viento {p}: M de lado {m:.2f}, uso {m/flexion(s, L, eje='z')*100:.0f} % (+{v['u']*100:.0f} % del peso), flecha {f*1e3:.0f} mm = L/{L/f:.0f}  | mismo tubo acostado: uso {m/flexion(s, L)*100:.0f} %, L/{L/(5*w*L**4/(384*E*s['Iy'])):.0f}")

tit('2. MARCO ESPACIAL: vigas, D+Lr (secciones de cálculo)')
G = ('T_14.1_3.16',)
giro = {'principal x14.1 y0-9/3': [10, 11], 'principal x14.1 y0-9/4': [4, 5]}
giro_m = {**giro, 'maestra y3.16/1': [4, 5], 'maestra y3.16/2': [10, 11]}
hip = {'A techo simple, principal continua': dict(), 'B techo continuo, principal continua': dict(techo='continua'), 'C techo simple, principal articulada': dict(giros=giro), 'D como C y maestra articulada en pilares': dict(giros=giro_m), 'E como D con techo continuo': dict(giros=giro_m, techo='continua')}
apoyos = {(p['x'], p['y']) for p in EXP['pilares']} | {(14.1, 3.16), (14.1, 0)}
Lbs = {'marco': 1.13, 'principal': 1.13, 'maestra': 3.9, 'amarre': 1.32, 'dintel': 1.8}
def tramos(M, pieza):
    """nudos de la pieza en orden, y cortes donde hay apoyo"""
    bs = [b for b in M.barras if b['pieza'] == pieza]; ns = [bs[0]['i']] + [b['j'] for b in bs]; out, act = [], [0]
    for k in range(1, len(ns)):
        act.append(k); n = M.nudos[ns[k]]
        if (round(n[0], 3), round(n[1], 3)) in apoyos or k == len(ns) - 1:
            if pieza.startswith('maestra') and round(n[0], 1) == 14.1: continue
            out.append(([ns[i] for i in act], [bs[i] for i in act[:-1]])); act = [k]
    return out
def flecha(M, r, tr):
    P = np.array([M.nudos[n] for n in tr[0]]); d = np.linalg.norm(P - P[0], axis=1); L = d[-1]; u = np.array([r['u'][n][2] for n in tr[0]]); rel = u - (u[0] + (u[-1] - u[0]) * d / L)
    return float(np.abs(rel).max()) + max(r['barras'][b['id']]['flecha'] for b in tr[1]) * (1 if len(tr[1]) < 3 else 0), L
RES = {}
for nom, op in hip.items():
    M, r = casa(D + LR, F8, **op); RES[nom] = r; print('--', nom); 
    vis = {}
    for b in M.barras:
        if b['tipo'] in ('pilar', 'cruz', 'enlace'): continue
        x = r['barras'][b['id']]; s = perfil(b['perfil']); Lb = x['L'] if b['tipo'] == 'techo' else Lbs[b['tipo']]
        n = abs(x['N']) / compresion(s, x['L'], x['L']); u = interaccion(n, abs(x['Mmax']) / flexion(s, Lb), abs(x['Mzmax']) / flexion(s, Lb, eje='z')); u = max(u, x['V'] / corte(s))
        k = b['pieza'] if b['tipo'] != 'techo' else 'vigas de techo'
        if u > vis.get(k, (0,))[0]: vis[k] = (u, x['Mmax'], x['Mzmax'], x['V'], x['N'], b['id'])
    for k, v in sorted(vis.items(), key=lambda q: -q[1][0]):
        fl = ''
        if k != 'vigas de techo':
            fs = [flecha(M, r, t) for t in tramos(M, k)]; f = min(fs, key=lambda q: q[1] / max(q[0], 1e-9)); fl = f'flecha {f[0]*1e3:.1f} mm = L/{f[1]/max(f[0],1e-9):.0f} (L {f[1]:.2f})'
        else:
            q = min((x['L'] / x['flecha'], x['flecha'], i) for i, x in r['barras'].items() if x['tipo'] == 'techo'); fl = f'flecha {q[1]*1e3:.1f} mm = L/{q[0]:.0f} {q[2]}'
        print(f"  {k:<26} uso {v[0]*100:4.0f} %  M {v[1]:6.2f}  Mz {v[2]:5.2f}  V {v[3]:5.2f}  N {v[4]:6.2f}  {fl}  [{v[5]}]")

tit('2b. LO MISMO A MANO, como vigas de dos puntas sueltas (techo máximo para el tramo)')
pt = perfil('150x50x3')['kgm'] * 9.81e-3
def simple(nom, perf, L, a, q, P=(), Lb=1.13, extra=0, Fy=250):
    s = perfil(perf); w = q * a + s['kgm'] * 9.81e-3 * F8 + pt * a / 1.1 + extra; x = np.linspace(0, L, 801); m = w * x * (L - x) / 2; RA = w * L / 2
    for p, c in P: RA += p * (L - c) / L; m = m + np.where(x < c, p * (L - c) / L * x, p * c / L * (L - x))
    I = s['Iy']; k = m / (E * I); g = np.concatenate([[0], np.cumsum((k[1:] + k[:-1]) / 2 * np.diff(x))]); d = np.concatenate([[0], np.cumsum((g[1:] + g[:-1]) / 2 * np.diff(x))]); f = np.abs(d - d[-1] * x / L).max()
    RB = w * L + sum(p for p, _ in P) - RA; u = m.max() / flexion(s, Lb, Fy)
    print(f"  {nom:<44} {perf:<10} w {w:.2f}  M {m.max():5.1f}  uso {u*100:3.0f} %  flecha {f*1e3:4.1f} mm = L/{L/f:.0f}  apoyos {RA:.1f} / {RB:.1f}"); return dict(RA=RA, RB=RB, M=m.max(), u=u, f=f, w=w, rel=L / f)
for q, t in ((D + LR, 'D+Lr'), (D2 + LR, 'D 0,35 + Lr')):
    print(t); simple('Marco x 4,1, y 4,48 a 9 (carga 4,0 m)', '200x100x4', 4.52 * 1.0072, 4.0, q); simple('Marco x 8 (3,35 m)', '200x100x4', 4.55, 3.35, q); simple('   ídem x 4,1 con acero de 317', '200x100x4', 4.55, 4.0, q, Fy=317)
    simple('Marcos del cerro, x 9,2 (3,2 m)', '200x100x4', 3.18, 3.2, q)
    a = simple('Principal, tramo de 5,84 m (3,6 m)', 'IPE 240', 5.88, 3.6, q); b = simple('Principal, tramo de 3,16 m', 'IPE 240', 3.18, 3.6, q)
    P = a['RA'] + b['RB']; m = simple('Maestra con la principal encima, a 1,4 m', 'IPE 240', 5.3, 1.185 - 0, q, [(P, 1.4)], Lb=3.9); print('     carga de la principal sobre la maestra', round(P, 1), 'kN')
    simple('   ídem si la maestra girara libre 5,3 m', 'IPE 240', 5.3, 1.185, q, [(P, 1.4)], Lb=5.3)
    simple('Dintel, con la principal a 0,55 m', '200x100x4', 1.8, 0.0, q, [(b['RA'], .55)], Lb=1.8, extra=0.6); simple('Amarre 100x50x3', '100x50x3', 1.33, 0, q, extra=.2, Lb=1.33)

# ------------------------------------------------------------------ 2. succión
tit('3. SUCCIÓN')
def p_viento(x, y, a=0.9, z=(0.70, 1.00, 1.50)):
    ex = x < -.1 + a or x > 18.1 - a; ey = y < -.1 + a or y > 9.1 - a; return z[int(ex) + int(ey)]
s = perfil('150x50x3'); juntas = {}; peorM = (0,)
ys = sorted(piezas); lim = [-.1] + [(ys[i] + ys[i + 1]) / 2 for i in range(len(ys) - 1)] + [9.1]
for j, y in enumerate(ys):
    yy = np.linspace(lim[j], lim[j + 1], 41); yy = (yy[1:] + yy[:-1]) / 2; dy = (lim[j + 1] - lim[j]) / 40
    for (i, k) in piezas[y]:
        L = k - i; xx = np.linspace(i, k, 401); xm = (xx[1:] + xx[:-1]) / 2; dx = L / 400
        w = np.array([sum(p_viento(x, v) for v in yy) * dy for x in xm]) - .6 * (D * (lim[j + 1] - lim[j]) + w0); wg = np.array([UP * (lim[j + 1] - lim[j])] * 400) - .6 * (D * (lim[j + 1] - lim[j]) + w0)
        RA = (w * (k - xm)).sum() * dx / L; RB = w.sum() * dx - RA; V = np.concatenate([[RA], RA - np.cumsum(w) * dx]); m = np.concatenate([[0], np.cumsum((V[1:] + V[:-1]) / 2) * dx]).max()
        if i == 0: RA += w[0] * .1
        if k == 18: RB += w[-1] * .1
        peorM = max(peorM, (m, y, i, k, m / flexion(s, L))); juntas[(i, y)] = juntas.get((i, y), 0) + RA; juntas[(k, y)] = juntas.get((k, y), 0) + RB
print('Viga de techo, succión de bordes y esquinas − 0,6D: M %.2f kN·m en y %.2f, x %.1f a %.1f, uso %.0f %%' % (*peorM[:4], peorM[4] * 100))
top = sorted(juntas.items(), key=lambda q: -q[1])[:4]; print('Tirón por unión viga de techo–marco (tramo suelto):', [(k, round(float(v), 2)) for k, v in top], 'kN; continua × 1,2')
aprieta = max((viga_techo('150x50x3', D + LR, j - i, anchos[y])['R'], y) for y, l in piezas.items() for i, j in l); down = {}
for y, l in piezas.items():
    for i, j in l:
        R = viga_techo('150x50x3', D + LR, j - i, anchos[y])['R']; down[(i, y)] = down.get((i, y), 0) + R; down[(j, y)] = down.get((j, y), 0) + R
k = max(down, key=down.get); print('Aprieta por unión, D+Lr: %.2f kN en' % down[k], k)
Wt = UP * area; Dt = D * area + techo_kg * 9.81e-3; print(f'Total: succión {Wt:.0f} kN; peso del techo {Dt:.0f} kN (0,6D {0.6*Dt:.0f}); falta sujetar {Wt-.6*Dt:.0f} kN. Con D 0,35: {Wt-.6*(Dt+.11*area):.0f}. Pilares {kg["pilar"]*9.81e-3:.0f} kN')
Mu, ru = casa(1.0, 0, giros=giro_m); Md, rd = casa(D, F8, giros=giro_m); Muc, ruc = casa(1.0, 0, techo='continua'); Mdc, rdc = casa(D, F8, techo='continua')
print('Tirón en el pie de cada pilar (0,7 W − 0,6 D) contra 0,6 del peso de su zapata, y contra zapata + 1,5 m de viga de fundación por lado no contado')
zap = {q: (z, len(z['pilares'])) for z in EXP['fundacion']['zapatas'] for q in z['pilares']}; TIR = {}
for p in EXP['pilares']:
    b = p['base']; t = max(UP * ru['reac'][b][2] - .6 * rd['reac'][b][2], UP * ruc['reac'][b][2] - .6 * rdc['reac'][b][2]); q = b[2:]; z, n = zap[q]; Wz = z['a'] * z['b'] * z['alto'] * 24 / n; TIR[q] = t
    p['tiron'], p['wz'] = t, Wz
for p in sorted(EXP['pilares'], key=lambda p: -p['tiron'] / p['wz'])[:8]: print(f"   {p['base'][2:]:<10} tirón {p['tiron']:5.1f} kN  zapata {p['wz']:4.1f}  uso {p['tiron']/(.6*p['wz'])*100:4.0f} %")
Mv, rv = casa(0, 0, giros=giro_m); Mv.repartir_techo(-UP); Mv.limpiar(); Mv.repartir_techo(-UP + .6 * D); Mv.peso_propio(.6); rv = Mv.resolver()
for pz, Lb in (('principal x14.1 y0-9', 5.88), ('marco x4.1 y4.48-9', 4.55), ('maestra y3.16', 5.3)):
    m = max(abs(rv['barras'][b['id']]['Mmax']) for b in Mv.barras if b['pieza'] == pz); sc = perfil('IPE 240' if 'marco' not in pz else '200x100x4'); print(f'   {pz}: M levantando {m:.1f}, uso {m/flexion(sc, Lb)*100:.0f} % con el ala de abajo suelta en todo el largo')

# ------------------------------------------------------------------ 3. pilares
tit('4. PILARES')
print('Pandeo del conjunto con D+Lr (pies articulados). Factor mínimo sano ≈ 4,8 (con menos, los efectos de segundo orden pasan de 50 %)')
LAM = {}
for nom, op in (('tal cual', {}), ('tal cual, techo continuo', dict(techo='continua')), ('techo arriostrado en su plano', dict(diafragma='rigido')), ('pies empotrados', dict(base='empotrada'))):
    M, r = casa(D + LR, F8, partir=3, **op); pd = M.pandeo(r); LAM[nom] = pd[0][0]; l = pd[0]
    mov = sorted(((np.abs(v[:2]).max(), k, v[:3].round(2)) for k, v in l[3].items() if k.startswith('T_')), key=lambda q: -q[0])[:3]
    print(f"  {nom:<32} factores {[round(float(q[0]), 1) for q in pd]}  se va primero: {[(k, list(map(float, v))) for _, k, v in mov]}")
xsN = {0: sorted(p['x'] for p in EXP['pilares'] if p['y'] == 0), 9: sorted(p['x'] for p in EXP['pilares'] if p['y'] == 9)}; ysN = {0: sorted(p['y'] for p in EXP['pilares'] if p['x'] == 0), 18: sorted(p['y'] for p in EXP['pilares'] if p['x'] == 18)}
def trib(l, v): i = l.index(v); return ((v - l[i - 1]) / 2 if i else .1) + ((l[i + 1] - v) / 2 if i + 1 < len(l) else .1)
sets = []
for op in (dict(), dict(giros=giro_m), dict(techo='continua'), dict(giros=giro_m, techo='continua')):
    sets.append((casa(D, F8, **op)[1], casa(LR, 0, **op)[1], casa(1.0, 0, **op)[1]))
FILAS = []
for p in EXP['pilares']:
    q = p['base'][2:]; s = perfil(p['perfil']); L = p['largo']; id_ = 'pilar ' + q; frente = p['perfil'] == '150x100x5'
    vy = trib(xsN[p['y']], p['x']) if p['y'] in xsN else 0; vx = trib(ysN[p['x']], p['y']) if p['x'] in ysN else 0
    # descarga despareja de las vigas de techo sobre el canto del marco (5 cm)
    R = {}
    for i, k in piezas.get(p['y'], []):
        if k == p['x']: R['i'] = (k - i) / 2 * anchos[p['y']]
        if i == p['x']: R['d'] = (k - i) / 2 * anchos[p['y']]
    ecc = abs(R.get('d', 0) - R.get('i', 0)) * .05
    if q in ('12.7_3.16', '18_3.16'): ecc += 0
    best = (0,)
    for rD, rL, r1 in sets:
        g = lambda r: (-r['barras'][id_]['N'], r['barras'][id_]['Mj'], r['barras'][id_]['Mzj']); (nD, mD, zD), (nL, mL, zL), (n1, m1, z1) = g(rD), g(rL), g(r1)
        for nom, cL, cW, fD, cU in (('D+Lr', 1, 0, 1, 0), ('D+0,75W+0,75Lr', .75, .75, 1, 0), ('D+W', 0, 1, 1, 0), ('0,6D+W', 0, 1, .6, 1)):
            for dirv in ('y', 'x'):
                w = cW * WH * (vy if dirv == 'y' else vx); 
                if cW and not w: continue
                P = fD * nD + cL * nL - cU * UP * n1; my = abs(fD * mD + cL * mL - cU * UP * m1); mz = abs(fD * zD + cL * zL - cU * UP * z1) + ecc * abs(fD * D + cL * LR - cU * UP); Mv = w * L * L / 8
                cap_y, cap_z = (flexion(s, L, eje='z'), flexion(s, L)) if frente else (flexion(s, L), flexion(s, L, eje='z'))
                for my_, mz_ in ((my, mz), (my / 2 + Mv * (dirv == 'y'), mz / 2 + Mv * (dirv == 'x'))):
                    Iy = s['Iz'] if frente else s['Iy']; b1 = 1 / max(.05, 1 - 1.6 * max(P, 0) / (math.pi**2 * E * Iy / L**2)); n = max(P, 0) / compresion(s, L, L) if P > 0 else -P / (250e3 * s['A'] / OM)
                    u = interaccion(n, b1 * my_ / cap_y, b1 * mz_ / cap_z)
                    if u > best[0]: best = (u, nom + ' ' + (dirv if cW else ''), P, my_ * b1, mz_ * b1)
    Nmax = max(-(a['barras'][id_]['N'] + b['barras'][id_]['N']) for a, b, _ in sets); K1 = compresion(s, L, L); 
    lam = {k: v for k, v in LAM.items()}; Pe = lam['tal cual'] * Nmax; un = Nmax / compresion(s, L, L, Pe=Pe) if Nmax > .5 else 0
    w = WH * max(vy, vx); I = (s['Iz'] if frente else s['Iy']); fv = 5 * w * L**4 / (384 * E * I); FILAS.append((q, p['perfil'], L, L / min(s['ry'], s['rz']), Nmax, Nmax / K1, best, fv, L / fv if fv else 0, un, max(vy, vx)))
    p['N'] = Nmax
print(f"{'pilar':<11}{'perfil':<11}{'largo':>5}{'esb.':>5}{'N D+Lr':>8}{'uso N':>7}{'uso total':>10}  manda{'':<16}{'P':>6}{'My':>6}{'Mz':>6}  flecha viento   carga critica conjunto")
for f in sorted(FILAS, key=lambda f: -f[6][0]): print(f"{f[0]:<11}{f[1]:<11}{f[2]:5.2f}{f[3]:5.0f}{f[4]:8.1f}{f[5]*100:6.0f}%{f[6][0]*100:9.0f}%  {f[6][1]:<21}{f[6][2]:6.1f}{f[6][3]:6.2f}{f[6][4]:6.2f}  {f[7]*1e3:4.1f} mm L/{f[8]:.0f}  uso {f[9]*100:.0f}%  ancho {f[10]:.2f}")
print('Sumas N:', round(sum(f[4] for f in FILAS)), 'kN')
s = perfil('150x100x5'); print('Frente x 4,1 con viento de 0,60 en vez de 0,85: M', round(.6 * 4 * 3.84**2 / 8, 2), '| acero de 317:', round(flexion(s, 3.84, 317, 'z'), 1), 'kN·m | girado (15 cm hacia el viento):', round(flexion(s, 3.84), 1))
print('   si además el muro cuelga del pilar a 10 cm: +', round(31.809 / 18 * 4.0 * .1, 2), 'kN·m')
for alt in ('100x100x4', '100x100x5', '150x100x4', '150x100x3'):
    a = perfil(alt); I = a['Iz']; f = 5 * WH * 4 * 3.84**4 / (384 * E * I); print(f"   con {alt}: flexión sola {WH*4*3.84**2/8/flexion(a, 3.84, eje='z')*100:.0f} %, flecha L/{3.84/f:.0f}")
for q in ('12.7_3.16', '4.1_4.48', '8_4.48'):
    p = next(p for p in EXP['pilares'] if p['base'] == 'B_' + q); s = perfil(p['perfil']); print(f"   {q} si el techo se puede ir de lado (K 2,1): esbeltez {2.1*p['largo']/s['ry']:.0f}, aguanta {compresion(s, 2.1*p['largo'], 2.1*p['largo']):.0f} kN contra {p['N']:.0f}; sujeto (K 1): {compresion(s, p['largo'], p['largo']):.0f}")
