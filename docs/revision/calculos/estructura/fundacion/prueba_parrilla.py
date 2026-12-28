"""Comprueba la parrilla contra fórmulas cerradas."""
from parrilla import *
z = lambda x: dict(x=x, y=0, a=1e-3, b=1e-3, alto=0)
def ok(q, h, d, tol=.02): print('bien' if abs(h-d) <= tol*abs(d) else 'MAL ', f'{q:<52}{h:9.3f}  a mano {d:9.3f}')
P = Parrilla([[0, 0, 4, 0]], zapatas=[z(0), z(4)], paso=.1); P.lineal([0, 0, 4, 0], 10); P.resolver(1e12)
ok('Viga simple 4 m, 10 kN/m: momento', P.peor()[0], 20); ok('  flecha, mm', -P.w.min()*1e3, 5*10*4**4/(384*EC*P.I)*1e3)
P = Parrilla([[0, 0, 8, 0]], zapatas=[z(0), z(4), z(8)], paso=.1); P.lineal([0, 0, 8, 0], 10); P.resolver(1e12)
ok('Dos tramos: momento sobre el apoyo', P.peor()[0], 20); ok('  reacción del medio (10/8·wL)', P.R[1], 50); ok('  reacción de punta (3/8·wL)', P.R[0], 15)
P = Parrilla([[0, 0, 20, 0]], zapatas=[], paso=.05); P.carga(10, 0, 50); P.lineal([0, 0, 20, 0], 5); P.resolver(0, kviga=lambda x, y: 20000); lam = (20000*BV/(4*EC*P.I))**.25
ok('Viga larga sobre suelo: M = P/(4λ)', P.peor()[0], 50/(4*lam)); ok('  hundimiento = Pλ/(2kb) + w/(kb), mm', -P.w.min()*1e3, (50*lam/(2*20000*BV)+5/(20000*BV))*1e3)
P = Parrilla(); f = P.muros(); P.peso_vigas(); P.resolver(20000); T = P.Fz.sum()+sum(z[4] for z in P.zdat)
ok('Casa: lo que entra sale por las zapatas', P.R.sum(), T, .001); print('   muros que van sobre el radier, no sobre vigas:', round(f, 1), 'kN; en vigas', round(sum(w['pesoTotal'] for w in X['muros'])-f, 1), 'kN; nudos', P.n)
