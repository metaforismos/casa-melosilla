"""Qué tan firmes son los resultados: cambia lo supuesto y mira si cambia el veredicto."""
import zapatas as Z
from zapatas import *
i3 = [z['id'] for z in ZAP].index('Z3 (4.1; 9)'); FI = 27.8
def corre(ks=KS(1.2), fr=.6, ft=1., muro=1.):
    Z.FRANJA = fr; P = modelo([(V['D'], 1), (V['Lr'], 1)], muros=muro).resolver(ks); q = presiones(P)[i3]/KG; ND = modelo([(V['D'], 1)], muros=muro).resolver(ks).R
    E = sismo_parejo(FT*ft); M = 0; seg = set(); up = 0; k7 = '10.8_3.16'; j = next(j for j, z in enumerate(ZAP) if k7 in z['pilares'])
    for c in list(E.values())+list(sismo_marco(FT*ft, 1.).values()):
        U = modelo([(V['D'], .9), (c, 1.4)], .9*muro, .9, .9).resolver(ks, peso_zap=.9); M = max(M, U.peor()[0])
        for (a, b, hx), m in zip(U.el, U.M):
            if np.abs(m).max() > FI: seg.add(('y=%g x≈%.1f' % (U.xy[a][1], U.xy[a][0])) if hx else ('x=%g y≈%.1f' % (U.xy[a][0], U.xy[a][1])))
        up = max(up, modelo([(V['D'], .6), (c, 1)], .6*muro, .6, .6).resolver(ks, peso_zap=.6).w.max()*1e3)
    T = -min(c.get(k7, (0,))[0] for c in E.values()); Z.FRANJA = .6
    return q, T/(.6*ND[j])*100, M, M/FI*100, up, sorted(seg)
print(f"{'caso':<44}{'Z3 (4,1; 9)':>12}{'tirón logia':>12}{'Mu viga':>9}{'uso':>6}{'sube mm':>8}")
for nm, a in (('base', {}), ('suelo E → C (0,252)', dict(ft=.252/.312)), ('suelo 2 veces más blando', dict(ks=KS(.6))), ('suelo 2 veces más firme', dict(ks=KS(2.4))), ('radier que pesa en la viga: 0,25 m', dict(fr=.25)), ('radier que pesa en la viga: 1,0 m', dict(fr=1.)), ('muros 15 % más livianos', dict(muro=.85)), ('muros 15 % más pesados', dict(muro=1.15)), ('fuerza sísmica +15 %', dict(ft=1.15)), ('fuerza sísmica −15 %', dict(ft=.85))):
    r = corre(**a); print(f"{nm:<44}{r[0]:>8.2f} kg {r[1]:>10.0f}%{r[2]:>9.1f}{r[3]:>5.0f}%{r[4]:>8.1f}  {r[5] if nm == 'base' else ''}")
z = ZAP[26]; a, b = V['D']['12.7_0']+V['Lr']['12.7_0'], V['D']['13.55_0']+V['Lr']['13.55_0']; print(f"\nZ4: pie 12,7 = {a:.1f} kN, pie 13,55 = {b:.1f} kN; la resultante cae a {(a*-.425+b*.425)/(a+b):+.2f} m del centro (borde del tercio medio: {1.6/6:.2f})")
print('Zapatas vecinas a 1,32 m entre ejes (x = 0, 4,1 y 10,8; y = 3,16 y 4,48): quedan 0,72 m de tierra entre dos hoyos de 1,2 m')
D = .6; Q = .312/.013*D**(8/3)*.01**.5; print(f'Cauce: un tubo de 60 cm al 1 % lleva {Q:.2f} m³/s; con 40 mm/h y C = 0,4 [S], eso es una cuenca de {Q*360/(.4*40):.0f} hectáreas')
