"""Zapatas del techo de autos: 90 x 90 x 100, cuatro pilares, sin cruces. Peso del techo sin definir en el expediente: 0,15 a 0,25 kN/m² [S] más los paneles."""
from datos import *
A = X['techoAutos']; z = A['zapatas']['medida']; W = z[0]*z[1]*z[2]*G_H; pan = 15*28*9.81e-3
print('Zapata', z, f'pesa {W:.1f} kN')
Kp = math.tan(math.radians(45+14))**2
for g in (.15, .20, .25):
    for x, tr in ((22.94, (4.84+7)/2), (29.94, 3.56)):
        ar = tr*3.05; pp = pan/4 if x < 25 else pan/4; D = g*ar+pan*(.55 if x < 25 else .45)/2+.5; N = D+W
        E = .468*(g*ar+pan/4+.25); h = 3.6+.05
        q = (D+W+.72*ar)/z[0]/z[1]/KG
        r = f"  techo {g} kN/m², pilar x={x}: recoge {ar:.1f} m²; presión con peso+sobrecarga {q:.2f} kg/cm²; "
        r += ' '.join(f"succión {s}: tira {s*ar:.1f} contra 0,6·{N:.1f} = {.6*N:.1f} kN ({s*ar/(.6*N)*100:.0f} %);" for s in (.7, 1.1))
        M = E*(h+z[2]); Nn = .6*N; ep = .5*17*Kp*z[2]**2*z[0]*z[2]/3/1.5; e = max(0, M-ep)/Nn; 
        q2 = 2*N/(3*z[0]*max(1e-3, (z[0]/2-max(0, M-ep)/N)))/KG
        r += f" sismo (R = 2, C = 0,468): {E:.1f} kN a {h:.1f} m → M = {M:.1f} kN·m en la base, el suelo del costado quita {ep:.1f}; e = {e:.2f} m de {z[0]/2:.2f} ({e/(z[0]/2)*100:.0f} %), presión {q2:.2f}"
        print(r)
I = (0.12**4-0.112**4)/12; print(f"  Pilar 120x120x4 en voladizo: se mueve {1.9*3.6**3/(3*2e8*I)*1e3:.0f} a {3.4*3.6**3/(3*2e8*I)*1e3:.0f} mm con 1,9 a 3,4 kN; la norma deja {.002*3600:.0f} mm")
