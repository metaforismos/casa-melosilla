from mio import *
def corre(nm, C=.312, **o):
    c = Casa(postes=(), **o).casos(C=C).preparar(list(HOY)); r = c.probar(HOY); fr = [1000 * max(abs(c.sol['x', 1, a][1][6 * c.id[k]]) for k in c.W if c.N[k][1] == 9) for a in (-1, 0, 1)]
    print(f'{nm:74s} frente {fr[0]:.0f}/{fr[1]:.0f}/{fr[2]:.0f} mm (tope 11,5) | CM x {1e3*r["cm"]["x"]:.1f} y {1e3*r["cm"]["y"]:.1f} ‰ (2) | x=18 {1e3*r["mx"]["y"][0]:.1f} ‰ (3) | c6 {100*r["N"]["c6"][0]:.0f} % c7 {100*r["N"]["c7"][0]:.0f} %')
corre('esqueleto pelado')
# paneles: k por metro de paño ciego (kN/m por m). Bajo 60, alto 250 (alto 3,9 m, paño de 1 m: SIP bien atornillado rinde ~0,85 kN/mm·m en 2,44 m; × 2,44/3,9 y /2 a /5 por esbeltez y anclaje)
for n, q in (('bajo', 60), ('alto', 250)):
    mu = {('x', 9.): 6.2 * q, ('x', 0.): 7.5 * q * 1.5, ('y', 0.): 6.7 * q * 1.3, ('y', 18.): 4.0 * q * 1.3}
    corre(f'solo paneles de fachada, valor {n}', k_muro=mu); corre(f'paneles {n} + plancha 1300 + pies 1000', k_muro=mu, G_plancha=1300, kbase=1000)
corre('paneles bajo + plancha 300 + pies 500', k_muro={('x', 9.): 370, ('x', 0.): 675, ('y', 0.): 520, ('y', 18.): 310}, G_plancha=300, kbase=500)
corre('plancha 1300 + pies 1000', G_plancha=1300, kbase=1000)
c = Casa(postes=()); k = 6 * 3 * E * 719e-8 * .93 / 3.84**3; Ff = .312 * sum(w for q, w in c.W.items() if c.N[q][1] > 6.7); print(f'a mano: 6 pilares del frente con pie perfecto k = {k:.0f} kN/m; toman {Ff:.1f} kN → {1e3*Ff/k:.0f} mm contra 7,7 (CM) y 11,5 (borde)')
T = 2 * math.pi * math.sqrt(1 / 9.81 * .0) if 0 else 1.48
for s_, S_, To, n in (('C', 1.05, .45, 1.4), ('D', 1.2, .85, 1.8), ('E', 1.3, 1.35, 1.8)): cc = max(.4 * S_ / 6, min(.6 * S_ * .4, 2.75 * S_ * .4 / 3 * (To / T)**n)); print(f'suelo {s_}: C con T 1,48 s = {cc:.3f}; frente del esqueleto pelado ≈ {227*cc/.312:.0f} mm')
print('\nB3: principal IPE 200 y marcos del cerro a 3 mm, con la solución lateral')
from a2 import di
def b3(nm, ch):
    import mio
    B0 = [dict(b) for b in EXP['barras']]; SEC['IPE 200'] = (28.5e-4, 1943e-8, 142e-8, 7e-8); SEC['200x100x3'] = tuple(v * .76 for v in SEC['200x100x4']); KGM.update({'IPE 200': 22.4, '200x100x3': 13.7})
    for b in EXP['barras']:
        for k, p in ch.items():
            if b['pieza'].startswith(k): b['perfil'] = p
    c = Casa().casos().preparar(list(BAY) + list(MUR)); r = c.probar(di()); print(f'  {nm:40s}', linea(r)); N = {}
    for (b, g, Bm, kb, L) in c.el:
        for q in c.sol.values(): v = kb @ Bm @ q[1][g]; N[b['g']] = np.maximum(N.get(b['g'], 0), np.abs(np.r_[v[0], max(abs(v[2:4])), max(abs(v[4:6]))]))
    print('     sismo solo: N, M fuerte, M débil:', {k: tuple(round(float(x), 1) for x in N[k]) for k in N if k.startswith('principal') or 'y0-3.16' in k}); EXP['barras'][:] = B0
b3('como está', {}); b3('principal IPE 200', {'principal': 'IPE 200'}); b3('+ 5 marcos del cerro a 3 mm', {'principal': 'IPE 200', **{f'marco x{x} y0-3.16': '200x100x3' for x in ('1.8', '4.1', '6.3', '9.2', '12.7')}})
