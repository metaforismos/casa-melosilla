from b1 import *
# pruebas: equilibrio y viga conocida
A = Fund(zap()); F = A.carga([('permanente', 1), ('sismo +x', 1)], 1, 1); A.resolver(F); print('equilibrio: carga', round(-F[::3].sum(), 1), 'reacción', round((A.q * 98.07 * np.array([z['a'] * z['b'] for z in A.Z])).sum(), 1))
B = Fund([dict(x=0, y=0, a=.6, b=.6, alto=0, id='a'), dict(x=4, y=0, a=.6, b=.6, alto=0, id='b')], TR=[[0, 0, 4, 0]]); FF = np.zeros(3 * B.n); FF[::3] = -10 * B.tr; B.resolver(FF, ks=2e3)
print('viga 4 m, 10 kN/m sobre 2 zapatas (giro casi libre: ks alto da algo de empotre): M =', round(B.M.max(), 1), '; wL²/8 = 20')

atras = [z['id'] for z in Z0 if z['y'] < 7]; cruz = {'0_0', '0_3.16', '4.1_0', '4.1_3.16', '4.1_4.48', '4.1_9', '8_4.48', '8_9', '10.8_4.48', '10.8_9', '15.35_0', '18_0', '10.8_3.16', '12.7_3.16', '5.3_4.48', '1.35_4.48', '9.2_0', '9.2_3.16', '18_2.06', '18_3.16'}
print('zapatas de atrás sin cruz:', [z for z in atras if z not in cruz])
TR2 = [t for t in TR0 if t != [0, 4.48, 18, 4.48]] + [[0, 4.48, 10.8, 4.48]]
fr = {z['id']: .9 for z in Z0 if z['y'] == 9}; la = {k: .8 for k in ('4.1_9', '8_9', '10.8_9', '14.1_9')}
dejar = {'10.8_3.16', '15.35_0', '18_0', '12.7_3.16'}
b_ = {z: .7 for z in atras if z not in dejar}; todas = {z: .7 for z in atras}; soloSin = {z: .7 for z in atras if z not in cruz}
for ap, t in ((0, 'vigas en el aire'), (KS, 'vigas apoyadas atrás')):
    print('=====', t); kw = dict(apoyo=ap, y_apoyo=6.7)
    envolvente(zap(), '(a) 1,20 + 3 nuevas de 1,20', **kw)
    envolvente(zap(alto={**b_, **fr}, lado=la, hn=.7), '(b) de «fundacion»: 0,70 atrás salvo 4, nuevas 0,70, frente 0,90 y 80×80', **kw)
    envolvente(zap(alto={**b_, **fr}, lado=la, hn=.7), '(b) sin la viga y=4,48 de 10,8 a 18', TR=TR2, **kw)
    envolvente(zap(alto={**todas, **fr}, lado=la, hn=.7), 'todas las de atrás en 0,70', TR=TR2, **kw)
    envolvente(zap(alto={**soloSin, **fr}, lado=la), 'solo baja lo que no tiene cruz', TR=TR2, **kw)
