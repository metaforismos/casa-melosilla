"""La solución elegida, armada sobre el expediente, y las revisiones que comparten los demás scripts."""
from variantes import *

TECHOS = ['F1', 'F2', 'F4', 'F5', 'A2', 'A3', 'A5', 'P5']
NUEVAS = ['n8', 'n9', 'n10', 'n11b']

def solucion(d='Ø20', d18='Ø25', d448='Ø25', techos=TECHOS, muros=NUEVAS, patch15=True):
    c = arma(techos, muros, dt='Ø16', dm=d, dv=d, esp={'n11b': d18, 'n8': d448, 'n9': d448})
    if patch15:  # el pilar 15,35 se alarga 24 cm hasta la viga de techo y la cruz 6 llega ahí
        e = c.e; e['nudos']['T_15.35_0'] = dict(x=15.35, y=0, z=2.66)
        b = next(b for b in e['barras'] if b['tipo'] == 'techo' and b['i'] == 'T_14.1_0' and b['j'] == 'T_18_0'); c.sin.append(b['id'])
        c.extra += [dict(b, id=b['id'] + 'a', j='T_15.35_0', libera='i'), dict(b, id=b['id'] + 'b', i='T_15.35_0', libera='j'),
                    dict(id='alargue 15.35', pieza='alargue 15.35', tipo='pilar', perfil='100x100x4', i='D_15.35_0', j='T_15.35_0')]
        for q in e['barras']:
            if q.get('pieza') == 'cruz 6' and q['j'] == 'D_15.35_0': q['j'] = 'T_15.35_0'
        c.nuevos.append('T_15.35_0'); c.kg['alargue 15.35'] = 0.24 * e['secciones']['100x100x4']['kgm']
    c.kg['cruces 1–7 a ' + d] = sum(np.linalg.norm([e_['nudos'][b['i']][k] - e_['nudos'][b['j']][k] for k in 'xyz']) for e_ in (c.e,) for b in c.e['barras'] if b['tipo'] == 'cruz') * (c.e['secciones'][d]['kgm'] - 1.58)
    return c

def cap(s, L, Lz=None, Fy=FY):
    """Compresión y flexión admisibles (AISC 360, ASD). L: pandeo en el eje fuerte (y local); Lz: en el débil."""
    r1, r2 = np.sqrt(s['Iy'] / s['A']), np.sqrt(s['Iz'] / s['A']); el = max(L / r1, (Lz or L) / r2)
    Fe = np.pi**2 * E / el**2; Fcr = 0.658**(Fy / Fe) * Fy if Fy / Fe <= 2.25 else 0.877 * Fe
    return dict(Nc=Fcr * s['A'] / 1.67, Nt=Fy * s['A'] / 1.67, My=Fy * s['Zy'] / 1.67, Mz=Fy * s['Zz'] / 1.67, el=el)

def uso(M, k, v, Lz=None):
    s = M.secc[v['perfil']]; c = cap(s, v['L'], Lz)
    a = abs(v['N']) / (c['Nc'] if v['N'] < 0 else c['Nt']); m = abs(v['Mmax']) / c['My'] + abs(v['Mzmax']) / c['Mz']
    return a + 8 / 9 * m if a >= .2 else a / 2 + m

def carga(M, W, caso, D=1.0, Lr=0.0, q=0.24):
    """caso: None | (eje, signo, acc, factor) sismo | ('v'+eje, signo, 0, factor) viento"""
    M.limpiar()
    if D: M.repartir_techo(q * D); M.peso_propio(1.08 * D)
    if Lr: M.repartir_techo(Lr)
    if caso:
        eje, s, acc, f = caso
        if eje[0] == 'v': viento(M, eje[1], s * 1, q=QW * f) if f == 1 else viento(M, eje[1], s, q=QW * f)
        else: sismo(M, W, eje, s, acc, C_E * f)
