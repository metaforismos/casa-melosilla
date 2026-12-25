# Viga de fierro del living comedor (V53 de prueba): perfiles que caben sobre el cielo. Cargas de ../escalon/vigas.py. Correr: python3 viga-living.py
D,LR=0.43,0.72
# m de techo que carga la viga: mitad del tramo de cada lado de y 5,30 (cerro 0,1 y frente 8,9)
t=(8.9-0.1)/2; L=7.2
for nom,h,b,I,W,kg in (('IPE 270',270,135,57.9e6,429e3,36.1),('W250x38.5',262,147,60.1e6,459e3,38.5),('W200x46.1',203,203,45.5e6,448e3,46.1),('W200x59',210,205,61.1e6,582e3,59.0),('HEA 220',210,220,54.1e6,515e3,50.5)):
    for f,n in((1,'cortadas'),(1.25,'continuas')):
        g=D*t*f+kg/100;q=LR*t*f;d=lambda w:5*w*(L*1e3)**4/(384*200000*I)
        print(f'{nom} {n}: alto que ocupa {h/10+b/10*.12:.1f} de 28,7 cm · tensión {(g+q)*L*L/8*1e6/W/150*100:.0f} % · baja {d(g+q):.0f} mm (peso propio {d(g):.0f}, sobrecarga {d(q):.0f}; límite {L*1e3/300:.0f}) · {kg*L:.0f} kg · poste {(g+q)*L/2:.0f} kN')
GAM=5
for Lv in(5.2,3.6):
    w=(D*(1.5)+LR)*1.2+.12*.28*GAM*1.5; print('viga 12x28 de',Lv,'m baja',round(5*w*(Lv*1e3)**4/(384*8400*120*280**3/12)),'mm, límite',round(Lv*1e3/300))
