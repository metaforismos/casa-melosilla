"""Datos y cargas comunes de la fundación. Todo sale de expediente.json y encargo.md; lo supuesto va marcado con [S]."""
import sys, math
import numpy as np
EST = '/Users/andresjohnson/proyectos/casa-melosilla/docs/revision/calculos/estructura'
sys.path.insert(0, EST); sys.dont_write_bytecode = True
from marco3d import Marco, expediente
X = expediente()
G_H, G_S = 25.0, 18.0            # hormigón y suelo, kN/m³ [S]
KG = 98.07                       # 1 kg/cm² en kPa
Z_TOP = -0.10                    # cara de arriba de zapatas y vigas
F = X['fundacion']; ZAP = F['zapatas']; TR = F['vigas']['tramos']; BV, HV = F['vigas']['ancho'], F['vigas']['alto']
for i, z in enumerate(ZAP): z['id'] = f"{z['tipo']} ({z['x']:g}; {z['y']:g})"
FT = 47.0                        # fuerza sísmica total por dirección (encargo)
CIEGA = {1: 'x=0', 2: 'x=4,1 atrás', 3: 'x=4,1 frente', 4: 'x=8', 5: 'x=10,8', 6: 'y=0 cocina', 7: 'y=3,16 logia'}

def suelo_nat(y, p):
    """Suelo natural respecto del PISO TERMINADO. `altoTerreno` del modelo mide desde 15 cm más abajo: se le restan 0,15."""
    d = max(0, 9.6 - y); return p * (d*d/6 if d < 3 else d - 1.5) - 0.25 - 0.15

def reac(M):
    r = M.resolver(); return r, {k[2:]: v for k, v in r['reac'].items()}

def verticales(q_techo=0.24):
    """Reacción vertical en cada pie por peso (D), sobrecarga (Lr, 0,72 porque cada pie recoge < 20 m²) y succión (W)."""
    s = {}
    M = Marco(X); M.repartir_techo(q_techo); M.peso_propio(); s['D'] = {k: v[2] for k, v in reac(M)[1].items()}
    M = Marco(X); M.repartir_techo(0.72); s['Lr'] = {k: v[2] for k, v in reac(M)[1].items()}
    M = Marco(X); M.repartir_techo(-0.70); s['W'] = {k: v[2] for k, v in reac(M)[1].items()}
    return s

def cruces():
    """Cada cruz: pies, altos y largo. Un tiro H hacia +: la diagonal levanta el pie de atrás y carga el de adelante."""
    d = {}
    for b in X['barras']:
        if b['tipo'] == 'cruz': d.setdefault(int(b['pieza'].split()[1]), []).append(b)
    s = []
    for n, (a, b) in sorted(d.items()):
        A, B = X['nudos'][a['i']], X['nudos'][b['i']]; ta, tb = X['nudos'][b['j']], X['nudos'][a['j']]
        L = math.hypot(A['x']-B['x'], A['y']-B['y'])
        s.append(dict(n=n, dir='x' if A['y'] == B['y'] else 'y', a=a['i'][2:], b=b['i'][2:], L=L, ha=ta['z']+0.1, hb=tb['z']+0.1))
    return s

def sismo_parejo(FT=FT):
    """Fuerza total repartida en partes iguales entre las cruces de cada dirección. Devuelve casos {pie: (Fvertical +abajo, H en el pie)}."""
    cr = cruces(); casos = {}
    for d in 'xy':
        g = [c for c in cr if c['dir'] == d]; H = FT/len(g)
        for sg in (1, -1):
            c = {}
            for k in g:
                # hacia +: sube 'a' (la diagonal nace en a y llega arriba de b, alto hb); baja b
                lev, car, h = (k['a'], k['b'], k['hb']) if sg > 0 else (k['b'], k['a'], k['ha'])
                T = H*h/k['L']
                v = c.get(lev, (0, 0)); c[lev] = (v[0]-T, v[1]+H)
                v = c.get(car, (0, 0)); c[car] = (v[0]+T, v[1])
            casos[f"E{'+' if sg>0 else '-'}{d}"] = c
    return casos

def sismo_marco(FT=FT, ecc=0.0):
    """Contraste: marco3d con techo rígido (que hoy NO existe) y la fuerza en el centro de la planta."""
    casos = {}; T = [k for k in X['nudos'] if k.startswith('T_')]
    P = np.array([[X['nudos'][k]['x'], X['nudos'][k]['y']] for k in T])
    # pesos por nudo que dejan la resultante en (9; 4,5): mínimos cuadrados con signo positivo casi siempre
    A = np.vstack([np.ones(len(T)), P[:, 0], P[:, 1]]);
    for d in 'xy':
        for sg in (1, -1):
            for e in ((0,) if not ecc else (ecc, -ecc)):
                cx, cy = (9, 4.5+e*0.9) if d == 'x' else (9+e*1.8, 4.5)
                w0 = np.ones(len(T))/len(T); w = w0 + A.T @ np.linalg.solve(A@A.T, np.array([1, cx, cy]) - A@w0)
                M = Marco(X, diafragma='rigido')
                for k, wi in zip(T, w): M.fuerza(k, **{'f'+d: sg*FT*wi})
                r, R = reac(M)
                casos[f"M{'+' if sg>0 else '-'}{d}{e:+g}"] = {k: (v[2], math.hypot(v[0], v[1])) for k, v in R.items()}
    return casos

def muro_en_viga(w):
    """¿El muro cae sobre una viga de fundación? Devuelve el tramo o None (va sobre el radier)."""
    e = w['sigue']; u0, u1 = (w['de'][0], w['a'][0]) if e == 'x' else (w['de'][1], w['a'][1]); c = w['de'][1] if e == 'x' else w['de'][0]
    for t in TR:
        h = t[1] == t[3]
        if (e == 'x') == h and abs((t[1] if h else t[0]) - c) < 0.05 and min(t[0], t[2]) - .3 <= u0 and u1 <= max(t[0], t[2]) + .3 or (e == 'y' and not h and abs(t[0]-c) < .05 and t[1] <= u0+.01 and u1 <= t[3]+.01): return t
    return None
