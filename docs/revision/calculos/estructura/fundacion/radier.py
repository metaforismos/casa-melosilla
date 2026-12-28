"""4. Radier de 10 cm con malla C-188 sobre plumavit de 5 cm."""
import math, numpy as np
h, E, nu, fc = .10, 4700*math.sqrt(20)*1e3, .15, 20; fr = .62*math.sqrt(fc)*1e3
As = 188e-6; fy = 500e3   # malla AT560-500H, [M]
def mn(d): a = As*fy/(.85*fc*1e3); return .9*As*fy*(d-a/2)
Mcr = fr*h**2/6
print(f"Malla C-188: {As*1e6:.0f} mm²/m = {As/h*100:.2f} % (mínimo por retracción 0,18 %); fisura con {Mcr:.1f} kN·m/m; resiste φMn = {mn(.05):.1f} con la malla al medio, {mn(.035):.1f} a 3,5 cm de arriba (tira abajo), {mn(.065):.1f} a 3,5 cm de arriba (tira arriba)")
print('\nCARGAS PUNTUALES con el relleno sosteniendo (Westergaard, dentro y al borde); fr =', round(fr/1e3, 2), 'MPa')
def west(P, k, a):
    l = (E*h**3/(12*(1-nu**2)*k))**.25; b = math.sqrt(1.6*a*a+h*h)-.675*h if a < 1.724*h else a
    si = 3*P*(1+nu)/(2*math.pi*h**2)*(math.log(l/b)+.6159); se = .529*(1+.54*nu)*P/h**2*(math.log10(E*h**3/(k*b**4))-.71)*1.0
    return si, se, l, P/(8*l*l)
for nm, P in (('Piano de 230 kg, 4 ruedas; una carga el doble', 2*2.3/4), ('Piano de cola de 450 kg, 3 patas (por si acaso)', 4.5/3), ('Tina de 1,80 x 0,80: 350 l + tina 60 kg + 2 personas, 4 patas', (3.5+.6+1.6)/4), ('Estufa a pellet de 150 kg, sobre un punto', 1.5), ('Estante de libros, 600 kg en 2 m, por pata', 6/4)):
    r = []
    for k in (10e3, 20e3, 50e3):
        si, se, l, q = west(P*1.6, k, .03); r.append(f"k={k/1e3:.0f}: {si/1e3:.2f}/{se/1e3:.2f}")
    print(f"  {nm:<66} P = {P:.2f} kN; tensión MPa (x1,6) dentro/borde: {'; '.join(r)}; peor uso {west(P*1.6, 10e3, .03)[1]/(.55*fr)*100:.0f} % de 0,55·fr; bajo la pata, {P/.0036/1e3:.2f} MPa")
print(f"  Peso repartido sobre el plumavit: radier 2,85 + piso 2,0 = 4,9 kN/m²; tina llena {(3.5+.6+1.6)/1.44:.1f} kN/m² más el radier. Plumavit de 20 kg/m³: 95 a 100 kPa al 10 %; para carga permanente se usa cerca de un tercio, 30 kPa → uso {(2.85+4.0)/30*100:.0f} %; de 10 kg/m³ (corriente), unos 15 kPa → {(2.85+4.0)/15*100:.0f} %")
lam = (10e3/(4*E*h**3/12))**.25; print(f"  Tabique sobre el radier (x = 10,3; 1,07 kN/m): M = P/(4λ) = {1.2*1.07/(4*lam):.2f} kN·m/m, uso {1.2*1.07/(4*lam)/Mcr*100:.0f} % de la fisura")
print('\nSI EL RELLENO SE HUNDE: paño colgado entre vigas, 1,2·2,85 + 1,6·2,0 = 6,6 kN/m²')
w = 1.2*2.85+3.2; T = [(1, .0479), (1.1, .0554), (1.2, .0627), (1.3, .0694), (1.4, .0755), (1.5, .0812), (1.6, .0862), (1.7, .0908), (1.8, .0948), (1.9, .0985), (2, .1017), (3, .1189), (9, .125)]
for nm, a, b in (('Franja de 2,3 m del frente (cerro 35 %), paños de 3,9', 2.3, 3.9), ('3,0 m (cerro 24 %)', 3.0, 3.9), ('dormitorio completo 3,9 x 4,5 (1 m en 9 m)', 3.9, 4.52), ('dormitorio principal 4,1 x 4,5', 4.1, 4.52), ('living 3,9 x 4,5', 3.9, 4.52)):
    al = np.interp(b/a, *zip(*T)); M = al*w*a*a; f = al/9.6*5*0+.0041*np.interp(b/a, [1, 1.5, 2, 3], [1, 1.9, 2.5, 3])*4.85*a**4/(E*.25*h**3/12)*1e3
    print(f"  {nm:<56} M = {M:.1f} (simple) a {.65*M:.1f} (continuo) kN·m/m → uso {.65*M/mn(.05)*100:.0f} a {M/mn(.05)*100:.0f} %; una vez fisurado baja cerca de {f:.0f} mm")
print('\nCUÁNTO SE HUNDE EL RELLENO: espesor x compresión propia')
for e in (.25, .5, .9): print(f"  {e*100:.0f} cm de relleno: bien compactado (0,5 a 1 %) {e*5:.0f} a {e*10:.0f} mm; echado sin control (3 a 6 %) {e*30:.0f} a {e*60:.0f} mm")
print('\nJUNTAS: 24 a 36 veces el espesor =', 24*h, 'a', 36*h, 'm; paños de 3 x 3 m, corte de 2,5 a 3 cm. Acero que pide el roce para 9 m:', round(1.5*9*2.4/2/(2/3*500e3)*1e6), 'mm²/m; hay 188')
