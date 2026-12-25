"""Viga del escalón (A), viga a ras (B) y vigas que llegan a ella. Cargas y material iguales a docs/revision/calculos/fondo-8m/vigas.py"""
D, LR, GAM = 0.43, 0.72, 5.0           # kPa, kPa, kN/m3
MAT = {'20h estándar': (9.5, 1.7, 8400), '24c a pedido': (11.4, 1.7, 11000)}
def rev(b, h, L, g, q, mat, n=1, flu=0.5):
    Ff, Fc, E = MAT[mat]; pp = n*b*h*1e-6*GAM; w = g+q+pp; B = n*b
    M, V = w*L*L/8, w*L/2; khf = min(1, (300/h)**(1/9)); I = B*h**3/12
    f = M*1e6/(B*h*h/6)/(Ff*1.25*khf); c = 1.5*V*1e3/(B*h)/(Fc*1.25)
    d = 5*((g+pp)*(1+flu)+q)*(L*1e3)**4/(384*E*I)
    return dict(w=round(w,2), M=round(M,1), V=round(V,1), flex=round(f*100), corte=round(c*100), flecha=round(d), uso_flecha=round(d/(L*1e3/300)*100), L_sobre=round(L*1e3/d))
trib = 2.96/2 + 5.68/2                  # m de techo que carga la línea del pasillo (cerro 0,1-3,06; frente 3,22-8,9)
Lm = 18 - 12.72                         # del muro logia-cocina al muro de la terraza
gm, qm = D*trib, LR*trib
print(f'Línea y=3,16 sobre cocina y living: luz {Lm:.2f} m, ancho tributario {trib:.2f} m, {gm:.2f}+{qm:.2f} kN/m')
gA = gm + 1.02*0.45                     # muro del escalón 1,02 m a 0,45 kPa (SIP+zinc+yeso, supuesto)
for mat in MAT:
    for h in (300, 330, 360, 390, 420, 480): print(' A 12x%d'%(h//10), mat, rev(120, h, Lm, gA, qm, mat))
for mat in MAT:
    for n in (1, 2, 3): print(' B a ras', n, 'de 12x28', mat, rev(120, 280, Lm, gm, qm, mat, n))
    for b in (185, 240): print(' B a ras %dx28'%(b//10), mat, rev(b, 280, Lm, gm, qm, mat))
s = 1.20
for mat in MAT:
    print(' viga 12x28, luz 5,68', mat, rev(120, 280, 5.68, D*s, LR*s, mat))
    print(' viga 12x28, luz 8,80 (V52 sin apoyo)', mat, rev(120, 280, 8.80, D*s, LR*s, mat))
    for h in (390,420,450): print(f' viga 12x{h//10}, luz 8,80', mat, rev(120, h, 8.80, D*s, LR*s, mat))
# secundarias de los dormitorios, pino 2x8 (41x185, Ff 9,3; E 10200): luz 4,42 en A y B
def sec(b,h,L,s,E=10200,Ff=9.3):
    w=(D+LR)*s+b*h*1e-6*GAM; M=w*L*L/8; k=(50/h)**(1/9); d=5*w*(L*1e3)**4/(384*E*b*h**3/12)
    return round(M*1e6/(b*h*h/6)/(Ff*1.25*k)*100), round(L*1e3/d)
for b,h,s2 in ((41,185,1.22),(41,185,.61),(41,235,.61),(82,235,1.22)): print(f' dormitorios {b}x{h} cada {s2}: flexión {sec(b,h,4.42,s2)[0]} %, flecha L/{sec(b,h,4.42,s2)[1]}')
print(' cerro 2x8 cada 1,22 luz 3,0:', sec(41,185,3.0,1.22), ' pasillo luz 1,32:', sec(41,185,1.32,1.22))
# reacción en el poste
r=rev(120,360,Lm,gA,qm,'20h estándar'); print('poste recibe', r['V'],'kN')
# sismo, orden de magnitud: NCh433 zona 3, Ao 0,40 g, R 5,5 madera: Cmáx 0,35·S·Ao/g
A_alto=18.2*(9.1-3.12); A_bajo=18.2*3.22
muroAlto = 0.45*((18.2+2*5.98)*4.54/2 + 18.2*1.02)     # mitad de arriba de los muros altos + escalón
P=A_alto*D+muroAlto; 
for S,suelo in ((1.05,'C'),(1.20,'D')):
    C=0.35*S*0.40; Q=C*P
    macizo = 18-6.12; sobre_muro = 12.72-6.12
    print(f' techo alto {A_alto:.0f} m², P {P:.0f} kN, suelo {suelo}: C {C:.3f}, corte {Q:.1f} kN; mitad al escalón {Q/2:.1f} kN = {Q/2/sobre_muro:.2f} kN/m en los {sobre_muro:.2f} m macizos sobre muro')
print(' alto libre del frente: V52', round(2.95+.12*9-.24,2),' A', round(2.95+.12*9-.24+.75,2), 'momento por viento x', round((4.54/3.79)**2,2))
print(' agua del techo alto', round(A_alto), 'm² de', round(A_alto+A_bajo))
print(' escalón: zinc bajo en y=3,10', round(2.95+.12*3.10,3), ' vidrio parte en 3,43 → forro', round((3.43-(2.95+.12*3.10))*100,1),'cm; techo por dentro cerro/frente en y=3,16', round(2.95+.12*3.16-.24,2), round(2.95+.12*3.16-.24+.75,2))
print(' lado cerro muros hasta el techo en B: y=3,16 sube', round(2.95+.12*3.16-.24-2.55,2), 'm; y=4,48 sube', round(2.95+.12*4.48-.24-2.55,2),'m; pozo de la lucarna centro y=3,82', round(2.95+.12*3.82-2.55,2))
