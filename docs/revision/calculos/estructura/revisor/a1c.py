from mio import *
q = 250; mu = {('x', 9.): 6.2 * q, ('x', 0.): 7.5 * q * 1.5, ('y', 0.): 6.7 * q * 1.3, ('y', 18.): 4.0 * q * 1.3}
c = Casa(postes=(), k_muro=mu, G_plancha=1300, kbase=1000).casos().preparar(list(HOY)); print('paneles al máximo + plancha + pies:', linea(c.probar(HOY)))
# estabilidad con peso propio: carga crítica λ (peso + sobrecarga 1,23 kN/m²; con muros colgados 1,72) sin cruces de techo
from a2 import di
for nm, dia, mp in (('dibujada, marco-pilar rígido', HOY, 1e9), ('dibujada, marco-pilar que gira', HOY, 1e-3), ('con la solución, marco-pilar que gira', di(), 1e-3)):
    def minimo(l):
        s = Casa(postes=() if dia is HOY else tuple(POSTES), pdelta=1.23 * l, marco_pilar=mp).casos(ejes='x', acc=(0,), sig=(1,)); K = s.K.copy(); f_ = s.preparar.__func__
        s.preparar(list(dia)); 
        for (n, i, j, L), b in zip(s.rod, s.Bt.T): K += .5 * E * math.pi * (dia[n] / 1000)**2 / 4 / L * np.outer(b, b)
        return np.linalg.eigvalsh(K[np.ix_(s.lib, s.lib)])[0]
    a, b = 0.01, 40.
    if minimo(a) < 0: print(nm, 'factor < 0,01'); continue
    for _ in range(12):
        m = (a + b) / 2
        if minimo(m) > 1e-9: a = m
        else: b = m
    print(nm, 'factor', round(a, 1))
