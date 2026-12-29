"""Plano del claro a escala, a partir de las fotos de Andrés (23 y 28-dic-2026) y las medidas que anotó sobre ellas.

Las fotos no están en el repo (local/fotos): aquí van solo los puntos leídos en cada una, en píxeles. El ajuste busca a la vez
dónde estaba parado y dónde está cada cosa, para que todo calce en todas las fotos y con lo medido.
Uso: python3 herramientas/claro.py   (necesita numpy y scipy). Para sumar una foto: agregarla a FOTOS con un lugar aproximado en CAMARAS.
Ejes de salida: los de la casa (x hacia los autos, y hacia el frente), con el árbol en ARBOL.
"""
import numpy as np
from scipy.optimize import least_squares

ARBOL = (15.7, 11.8)  # dónde queda el árbol en el plano de la casa: frente al living, como dijo Andrés (desde la V27, la casa en rectángulo)
# foto: focal en px, centro, tipo (p plana, c panorámica), {punto: (px, py)}
FOTOS = {
    'ladera-medidas': (751, 1000, 750, 'p', dict(M=(45, 985), Y=(430, 975), B=(1010, 930), O=(985, 1070), R=(1660, 870), Dl=(685, 725), Dr=(1420, 685), H=(1490, 300), G=(195, 745))),
    'arbol-desde-el-frente': (751, 1000, 750, 'p', dict(M=(142, 730), Y=(353, 728), B=(689, 722), A=(950, 845), C=(1618, 802), H=(1105, 200), G=(205, 585), W=(1408, 697))),
    'claro-y-ladera': (751, 1000, 750, 'p', dict(M=(9, 944), Y=(411, 933), B=(856, 889), A=(1990, 1078), C=(1915, 945), H=(1230, 420), G=(105, 705), W=(1620, 797))),
    'arbol-mas-cerca': (563, 750, 562, 'p', dict(M=(148, 572), Y=(294, 567), B=(550, 561), A=(767, 667))),
    'ancho-11m': (751, 1000, 750, 'p', dict(A=(40, 985), L=(400, 870), F1=(575, 845), N1=(1205, 985))),
    'entre-arboles-7m': (1100, 1000, 750, 'p', dict(A=(195, 1105), L=(1890, 1215), Tw=(1370, 940), E=(960, 865))),
    'huella-20m': (751, 1000, 750, 'p', dict(A=(110, 1170), L=(1915, 1290), Tw=(1215, 955), E=(875, 850))),
    'entrada-16m': (1500, 1000, 750, 'p', dict(L=(735, 835), A=(1265, 795), T=(900, 695), B=(1060, 665))),
    'panorama-claro': (400, 800, 215, 'c', dict(M=(513, 263), Y=(595, 275), B=(805, 270), A=(1405, 365), Tw=(1600, 290), L=(1850, 330))),
    'ladera-desde-la-huella': (751, 1000, 750, 'p', dict(A=(217, 872), M=(739, 730))),
    # 28-dic, después de que el vendedor cortara: B son los tocones del arbusto grande
    'corte-tarde-derecha': (751, 1000, 750, 'p', dict(B=(230, 962), H=(925, 400), S=(510, 830), W=(1358, 872))),
    'corte-tarde-izquierda': (751, 1000, 750, 'p', dict(B=(814, 957), Y=(240, 1020), H=(1340, 400), S=(983, 850), G=(65, 843))),
    'corte-mediodia': (751, 1000, 750, 'p', dict(B=(690, 878), Y=(95, 960), H=(1108, 420))),
}
CAMARAS = {  # lugar y rumbo aproximados, con O = pie del cerro, u a la derecha y v hacia el cerro
    'ladera-medidas': (.7, -4.9, 0), 'arbol-desde-el-frente': (7.2, -12.4, 0), 'claro-y-ladera': (-.9, -9.4, 15), 'arbol-mas-cerca': (6.8, -12, 0), 'ancho-11m': (2.6, 2.3, 205),
    'entre-arboles-7m': (2.7, -11.3, 74), 'huella-20m': (3.8, -10.8, 81), 'entrada-16m': (10.4, -18.4, -26), 'panorama-claro': (2.1, -7, -10), 'ladera-desde-la-huella': (15.9, -4, -56),
    'corte-tarde-derecha': (4, -5, 20), 'corte-tarde-izquierda': (2, -5, -5), 'corte-mediodia': (3, -9, 5),
}
PUNTOS = dict(B=(0, 4.8, .4), M=(-10.3, 2.9, .1), Y=(-6, 2.8, .1), A=(6.8, -6, 0), R=(8.4, 4.7, 1), Dl=(-6.2, 9, 3), Dr=(7.4, 8, 3), C=(16.4, -1.4, 0), L=(6.2, -12.8, 0), Tw=(15, -11, 0), E=(25, -3.8, 0), F1=(3.7, -11.8, 0), N1=(-1, -2.2, 0), T=(2, -3.8, 0), H=(10, 8, 9), S=(3, 8, 2), G=(-9, 6, 1), W=(14, 2, .5))
# Por dónde va la orilla del bosque: el pie de la vegetación en el suelo plano, en píxeles de cada foto.
ORILLA = {
    'panorama-claro': [(40, 265), (92, 363), (200, 378), (290, 345), (340, 315), (400, 303), (450, 263), (510, 268), (1674, 276), (1832, 368), (1930, 365), (1965, 340)],
    'ancho-11m': [(575, 845), (750, 852), (900, 862), (1050, 872)],
    'huella-20m': [(1180, 975), (1060, 920), (960, 880), (780, 850), (640, 895), (420, 985)],
    'entrada-16m': [(420, 1100), (590, 880), (735, 835), (1390, 985), (1830, 1240), (1000, 700)],
    'ladera-desde-la-huella': [(350, 790), (560, 790)],
}
NOMBRES = dict(O='pie del cerro', B='arbusto grande', M='árbol gris de varios troncos', Y='arbusto amarillo', A='árbol que se conserva', L='árbol inclinado de dos troncos', Tw='árbol torcido', C='donde quedó el auto', E='final de los 20 m', F1='bosque del frente', R='final de los 10 m', H='copa del árbol alto', S='tronco blanco de la ladera', G='troncos inclinados junto al gris', W='árbol de dos troncos')
MEDIDAS = [('O', 'M', 11, .4), ('O', 'R', 10, .4), ('O', 'B', 5, .4), ('O', 'Dl', 12, .5), ('O', 'Dr', 12, .5), ('N1', 'F1', 11, .5), ('A', 'L', 7, .4)]
PLANO = dict(A=.4, L=.5, Tw=.6, F1=.4, N1=.3, T=.5, E=.7, C=.5, M=.5, Y=.5)  # cuánto puede salirse del suelo plano

fotos, pts = list(FOTOS), list(PUNTOS)
ix, nP = {p: i for i, p in enumerate(pts)}, len(pts)
obs = [(i, ix.get(p, -1), *FOTOS[f][4][p]) for i, f in enumerate(fotos) for p in FOTOS[f][4]]
I, J, U = np.array([o[0] for o in obs]), np.array([o[1] for o in obs]), np.array([o[2:] for o in obs], float)
f, cx, cy = (np.array([FOTOS[q][k] for q in fotos], float) for k in range(3))
cil = np.array([FOTOS[q][3] == 'c' for q in fotos])[I]

def separar(x): return np.vstack([x[:3 * nP].reshape(-1, 3), [0, 0, 0]]), x[3 * nP:-2].reshape(-1, 6), np.exp(x[-2]), np.exp(x[-1])
def ver(x):
    X, C, fp, _ = separar(x); c = C[I]; d = X[J] - c[:, :3]; y, p, r = c[:, 3], c[:, 4], c[:, 5]
    a, b, z = d[:, 1] * np.cos(y) + d[:, 0] * np.sin(y), d[:, 0] * np.cos(y) - d[:, 1] * np.sin(y), d[:, 2]
    a2, z2 = a * np.cos(p) - z * np.sin(p), z * np.cos(p) + a * np.sin(p)
    a2 = np.where(a2 > .5, a2, .5 * np.exp(np.clip(a2 / .5 - 1, -6, 0))); k = np.where(cil, fp, f[I]); P, Q = k * b / a2, -k * z2 / a2
    return np.where(cil, cx[I] + k * np.arctan2(b, a), cx[I] + P * np.cos(r) - Q * np.sin(r)), np.where(cil, cy[I] - k * z / np.hypot(a, b) + k * p, cy[I] + P * np.sin(r) + Q * np.cos(r))
def error(x):
    X, C, fp, e = separar(x); px, py = ver(x); q = lambda a: X[ix.get(a, -1)]; cam = lambda n: C[fotos.index(n)]
    suelo = np.where(C[:, 1] < 0, 0, .12 * C[:, 1])
    return np.concatenate([(px - U[:, 0]) / 12, (py - U[:, 1]) / 19, (C[:, 2] - suelo - 1.5) / .15, C[:, 4] / .3, C[:, 5] / .03,
        [(np.linalg.norm(q(a) - q(b)) - d * e) / s for a, b, d, s in MEDIDAS], [q(p)[2] / s for p, s in PLANO.items()],
        [np.log(e) / .25, (np.log(fp) - np.log(400)) / .25, np.linalg.norm((q('A') + q('L')) / 2 - q('E')) - 20 * e, (np.linalg.norm(cam('entrada-16m')[:2] - q('T')[:2]) - 16 * e - 1.2) / .8,
         (np.linalg.norm(q('C')[:2] - cam('arbol-desde-el-frente')[:2]) - 14.3) / .8,  # el ancho del auto (1,82 m) da la escala
         np.mean([cam(n)[3] for n in ('ladera-medidas', 'arbol-desde-el-frente', 'arbol-mas-cerca')]) / .02]])  # «hacia el cerro» es a donde miran esas tres

x = np.concatenate([np.array(list(PUNTOS.values()), float).ravel(), np.array([(u, v, 1.5, np.radians(r), 0, 0) for u, v, r in (CAMARAS[n] for n in fotos)], float).ravel(), [np.log(400), 0]])
s = least_squares(error, x, loss='soft_l1', x_scale='jac', max_nfev=100); X, C, fp, e = separar(s.x)
# Margen de cada punto: cuánto se puede mover sin que el calce empeore de verdad.
var = np.sqrt(np.diag(np.linalg.pinv(s.jac.T @ s.jac))[:3 * nP].reshape(-1, 3)) * np.sqrt(2 * s.cost / max(1, len(s.fun) - len(s.x)))
dx, dy = ARBOL[0] - X[ix['A']][0], ARBOL[1] + X[ix['A']][1]
def al_suelo(foto, px, py):
    i = fotos.index(foto); c = C[i]; y, p, r = c[3:]
    if FOTOS[foto][3] == 'c': a = y + (px - cx[i]) / fp; k = (py - cy[i]) / fp - p; d = c[2] / k if k > .02 else np.nan; return c[0] + d * np.sin(a) + dx, dy - c[1] - d * np.cos(a)
    P, Q = px - cx[i], py - cy[i]; P, Q = (P * np.cos(r) + Q * np.sin(r)) / f[i], (Q * np.cos(r) - P * np.sin(r)) / f[i]
    a, z = np.cos(p) - Q * np.sin(p), -Q * np.cos(p) - np.sin(p); t = c[2] / -z if z < -.02 else np.nan
    return c[0] + t * (a * np.sin(y) + P * np.cos(y)) + dx, dy - c[1] - t * (a * np.cos(y) - P * np.sin(y))
def rayo(foto, px, py):
    """Desde dónde y hacia dónde mira un píxel de una foto: el lugar de la cámara y la dirección, en los ejes de salida, con el alto al final."""
    i = fotos.index(foto); c = C[i]; y, p, r = c[3:]
    if FOTOS[foto][3] == 'c': a = y + (px - cx[i]) / fp; d = np.array([np.sin(a), np.cos(a), p - (py - cy[i]) / fp])
    else:
        P, Q = px - cx[i], py - cy[i]; P, Q = (P * np.cos(r) + Q * np.sin(r)) / f[i], (Q * np.cos(r) - P * np.sin(r)) / f[i]
        a, z = np.cos(p) - Q * np.sin(p), -Q * np.cos(p) - np.sin(p); d = np.array([a * np.sin(y) + P * np.cos(y), a * np.cos(y) - P * np.sin(y), z])
    return np.array([c[0] + dx, dy - c[1], c[2]]), np.array([d[0], -d[1], d[2]])
# Árboles que no entran al ajuste, porque no se les ve el pie en dos fotos: salen de cruzar el rumbo de su tronco en fotos tomadas de lados distintos.
# El alto de la ladera se ve entero desde el claro, pero las dos fotos están casi en línea con él: la distancia la da la del frente, donde asoma sobre el árbol del living.
RUMBOS = {
    'árbol alto': [('corte-tarde-derecha', 925, 400), ('corte-tarde-izquierda', 1340, 400), ('corte-mediodia', 1108, 420), ('ladera-medidas', 1490, 300), ('claro-y-ladera', 1230, 420), ('arbol-desde-el-frente', 1105, 200)],
    'árbol de dos troncos': [('corte-tarde-derecha', 1358, 872), ('claro-y-ladera', 1620, 797), ('arbol-desde-el-frente', 1408, 697)],
    'árbol delgado': [('ladera-desde-la-huella', 1150, 700), ('arbol-desde-el-frente', 1215, 500)],
}
def cruzar(vistas):
    """El punto del plano más cercano a todos los rumbos."""
    A, b = np.zeros((2, 2)), np.zeros(2)
    for o, d in (rayo(*v) for v in vistas): u = d[:2] / np.hypot(*d[:2]); n = np.array([-u[1], u[0]]); A += np.outer(n, n); b += n * (n @ o[:2])
    return np.linalg.solve(A, b)
if __name__ == '__main__':
    px, py = ver(s.x); print('calce: %.0f px de error típico; lo anotado son %.2f m por unidad' % (np.median(np.hypot(px - U[:, 0], py - U[:, 1])), e))
    for p in ['O'] + pts:
        q = X[ix.get(p, -1)]; print('%-3s x %5.1f  y %5.1f  alto %+.1f  ±%.1f  %s' % (p, q[0] + dx, dy - q[1], q[2], np.hypot(*var[ix[p]][:2]) if p in ix else 0, NOMBRES.get(p, '')))
    for i, n in enumerate(fotos): print('cámara %-24s x %5.1f  y %5.1f  rumbo %4.0f°' % (n, C[i][0] + dx, dy - C[i][1], np.degrees(C[i][3])))
    for n, l in ORILLA.items(): print('orilla  %-24s' % n, '  '.join('(%.1f, %.1f)' % al_suelo(n, *q) for q in l))
    for n, v in RUMBOS.items(): q = cruzar(v); print('%-14s x %5.1f  y %5.1f  ±%.1f  (por rumbos; el margen es leer 40 px distinto la foto que da la distancia)' % (n, *q, max(np.hypot(*(cruzar(v[:-1] + [(v[-1][0], v[-1][1] + k, v[-1][2])]) - q)) for k in (-40, 40))))
