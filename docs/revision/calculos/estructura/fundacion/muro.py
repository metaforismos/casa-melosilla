"""Muro al pie del corte: empuje por cuñas (Coulomb con cohesión y sismo), ancho de un muro de peso y orden de costo."""
from talud import *
def empuje(H, back, c, phi, g, kh=0., hs=0.):
    """fuerza horizontal kN/m sobre una cara vertical de alto H; back(x) = altura del terreno detrás, medida desde la corona"""
    t, d = math.radians(phi), math.radians(phi*2/3); m = 0
    for a in np.radians(np.arange(18, 80, .5)):
        x = np.linspace(0, 60, 6001); pl = x*math.tan(a); s = H+back(x); i = np.argmax(pl >= s)
        if i == 0: continue
        A = np.trapezoid(s[:i+1]-pl[:i+1], x[:i+1]); W = g*A; L = x[i]/math.cos(a)
        # equilibrio: P con δ hacia arriba, R inclinada φ, cohesión c·L que frena
        # horizontal: P cosδ + cL cosα + R... se elimina R proyectando perpendicular a ella
        w = a-t; P = (W*math.sin(w)+kh*W*math.cos(w)-c*L*math.cos(t))/math.cos(w-d); m = max(m, P*math.cos(d))
    return m
def ancho(H, back, c, phi, g, mu, gm, kh=0., fs_v=1.5, fs_d=1.5, D=.4):
    """ancho de base de un muro de peso (macizo rectangular equivalente, densidad gm) con D enterrado"""
    Ht = H+D; P = empuje(Ht, back, c, phi, g, kh)
    for B in np.arange(.4, 6, .05):
        W = gm*B*Ht*.8; h = kh*W; Kp = math.tan(math.radians(45+phi/2))**2; des = W*mu+.5*g*Kp*D*D/2
        if des >= fs_d*(P+h) and W*B*.45 >= fs_v*(P*Ht/3+h*Ht*.45): return P, B
    return P, 9.
if __name__ == '__main__':
    x = lambda a: (lambda v: a*v)
    print('Comprobación: Rankine/Coulomb sin cohesión, φ=30, δ=20, relleno plano, H=3: Ka·cosδ·γH²/2 =', round(.297*math.cos(math.radians(20))*18*4.5, 1), '; programa', round(empuje(3, x(0), 0, 30, 18), 1))
    HOR, FIE, MOL, EXM, MAQ = 180e3, 2000, 14e3, 9e3, 6e3; GAV = 140e3   # gavión: bolón MINVU $92.800 + malla $25.000, + IVA (fondo-8m/costos.py)
    print('\nEMPUJE Y MURO POR METRO (muro de peso de gaviones 17 kN/m³; hormigón armado con proporciones corrientes)')
    for p, nm in ((.49, '49 %'), (.35, '35 %'), (.24, '24 %'), (1/9, '1 en 9')):
        h0 = suelo_nat(-1, p)-PLAT
        for lab, H, back in ((f'muro completo de {h0:.1f} m, cerro intacto detrás', h0, x(p)), ('muro de 1,5 m y talud 1,5 : 1', 1.5, None), ('muro de 2,0 m y talud 1,5 : 1', 2.0, None)):
            if back is None:
                if h0 <= H: continue
                s = (h0-H)/(1/1.5-p); back = lambda v, H=H, s=s: np.where(v < s, v/1.5, s/1.5+p*(v-s)); 
            r = []
            for su in (SUELOS[0], SUELOS[1], SUELOS[3]):
                P1, B1 = ancho(H, back, su[1]*.85, su[2], su[3]+1, math.tan(math.radians(su[2])), 17); P2, B2 = ancho(H, back, su[1], su[2], su[3], math.tan(math.radians(su[2])), 17, .15, 1.15, 1.1)
                r.append(f"{su[0].split(' (')[0]}: P {max(P1, P2):4.0f} kN, base {max(B1, B2):.1f} m")
            tb = max(.2, H/10); v = (.2+tb)/2*(H+.3)+max(.3, H/9)*.75*(H+.4)+.1; ha = v*(HOR+90*FIE)+2*(H+.3)*MOL+v*.8*60e3+20e3
            Bg = .7*(H+.4); gv = .75*Bg*(H+.4)*GAV+20e3
            print(f"  {nm:<7}{lab:<48} {' | '.join(r)}\n{'':9}hormigón armado {v:.1f} m³/m → ${ha/1e6:.2f} M por metro; gaviones ${gv/1e6:.2f} M; largo 24 m (casa y vueltas) ${24*ha/1e6:.0f} / {24*gv/1e6:.0f} M; 37 m (con terraza y autos) ${37*ha/1e6:.0f} / {37*gv/1e6:.0f} M")
