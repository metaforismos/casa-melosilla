from mio import *
import time; t0 = time.time()
c = Casa(postes=()); print(f'Peso sísmico mío: {c.P:.1f} kN en x {c.cx:.2f}, y {c.cy:.2f}; Q = {.312*c.P:.1f} kN')
yf = sum(w for k, w in c.W.items() if c.N[k][1] > 4.6); print('peso y>4,6:', round(yf, 1))
def corre(nm, **o):
    c = Casa(postes=(), **o).casos().preparar(list(HOY)); r = c.probar(HOY)
    fr = {a: 1000 * max(abs(c.sol['x', 1, a][1][6 * c.id[k]]) for k in c.W if c.N[k][1] == 9) for a in (0, 1, -1)}
    print(f'{nm:62s} frente {fr[-1]:.0f}/{fr[0]:.0f}/{fr[1]:.0f} mm |', linea(r), '| c6 %.0f %% c7 %.0f %%' % (100 * r['N']['c6'][0], 100 * r['N']['c7'][0])); return c
corre('Como está, pies articulados')
corre('ídem, principal continua', principal_corta=False)
corre('ídem + segundo orden (D 1,0)', pdelta=165 / 165.6 * 1.0)
for kb in (500, 1000, 2000, 4000, 1e8): corre(f'pies con resorte {kb:g} kN·m/rad', kbase=kb)
for g in (300, 1300, 5250): corre(f"plancha G' {g} kN/m, pies articulados", G_plancha=g)
for g in (300, 1300, 5250): corre(f"plancha G' {g} kN/m, pies 1000", G_plancha=g, kbase=1000)
print(round(time.time() - t0, 1), 's')
