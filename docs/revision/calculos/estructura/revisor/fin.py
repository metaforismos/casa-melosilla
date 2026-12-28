from b1 import *
from a2c import con_suelo
from a2 import *
TR2 = [t for t in TR0 if t != [0, 4.48, 18, 4.48]] + [[0, 4.48, 10.8, 4.48]]
atras = [z['id'] for z in Z0 if z['y'] < 7]; fr = {z['id']: .9 for z in Z0 if z['y'] == 9}; la = {k: .8 for k in ('4.1_9', '8_9', '10.8_9', '14.1_9')}; med = {k: .7 for k in ('4.1_4.48', '8_4.48', '10.8_4.48', '18_5.94', '18_3.16')}
print('PRESIÓN con peso + sobrecarga (kg/cm², admisible 1,2; +20 % con sismo)')
for nm, Z in (('como está', zap()), ('0,70 atrás, frente 0,90 y 80×80', zap(alto={**{z: .7 for z in atras}, **fr}, lado=la, hn=.7)), ('ídem con 5 de 70×70 al medio', zap(alto={**{z: .7 for z in atras}, **fr}, lado={**la, **med}, hn=.7))):
    for ap, t in ((0, 'aire'), (KS, 'apoyadas')):
        A = Fund(Z, TR2, ap, y_apoyo=6.7); A.resolver(A.carga([('permanente', 1), ('sobrecarga_0,72', 1)], 1, 1)); k = np.argsort(-A.q)[:4]; print(f'  {nm:34s} {t:9s}', {Z[i]['id']: round(float(A.q[i]), 2) for i in k}, 'pasan', int((A.q > 1.2).sum()))
kg = lambda z: 24 * (z['a'] * z['b'] * z['alto']) / .432 if z['a'] > .61 or z['alto'] > 1.21 else 24 * (.35 + .65 * z['alto'] / 1.2)
cz = lambda z: 35e3 + z['a'] * z['b'] * z['alto'] * 200e3 + kg(z) * 2000
a = sum(map(cz, zap(nuevos=()))); b = sum(map(cz, zap(nuevos=(), alto={**{z: .7 for z in atras}, **fr}, lado={**la}))); b2 = sum(map(cz, zap(nuevos=(), alto={**{z: .7 for z in atras}, **fr}, lado={**la, **med}))); n = [z for z in zap(hn=.7) if z['tipo'] == 'N']
print(f'zapatas hoy ${a/1e6:.2f} M; todas 0,70 atrás ${b/1e6:.2f} M (−{(a-b)/1e6:.2f}); con 5 de 70×70 (−{(a-b2)/1e6:.2f}); 3 nuevas de 0,70 ${sum(map(cz, n))/1e6:.2f} M en vez de 0,51')
print('4 Ø16 en vez de 4 Ø12: 28 m ×', round((4 * (1.578 - .888) + 1.0 * .395 * (1 / .125 - 1 / .15)) * 2000), '$/m')
print('\nCOSTADO x=18 con suelo que cede')
V = {'lateral': di(), 'c1-c5 Ø16': di(dv=16, c6=20, c7=20), 'c1-c5 Ø16 + n11 Ø16': di(nu=NU + ['n11'], dv=16, c6=20, c7=20, n11=16), 'c1-c5 Ø16 + n11 Ø20': di(nu=NU + ['n11'], dv=16, c6=20, c7=20), 'todo Ø20 + n11 Ø20': di(nu=NU + ['n11'])}
for kz in (0, 26e3, 15e3):
    c_ = (con_suelo(kz) if kz else Casa()).casos().preparar(list(BAY) + list(MUR)); print('  kz', kz)
    for v, d in V.items():
        r = c_.probar(d); up = min(c_.reac(*q)['18_2.06'][2] for q in c_.nm) if not kz else 0; print(f"    {v:22s} {'CUMPLE' if cumple(r) else 'no    '} +{costo(d)[0]:.0f} kg ${costo(d)[1]:.2f} M | {linea(r)} | tirón 18_2.06 {up:.0f}")
