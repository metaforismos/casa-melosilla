"""2. Tamaño y hondura mínimos, y tres esquemas comparados en costo, presión, tirón y momento."""
from zapatas import *
import copy
HOR, FIE, EXM, EMP, MOL, EST_, MAQ, FIJ = 180e3, 2000, 20e3, 137e3, 9e3, 60e3, 6e3, 35e3
# $/m³ hormigón (encargo) · $/kg fierro puesto [S] · $/m³ excavar a mano [S] · emplantillado y estabilizado: MINVU + IVA · $/m² moldaje [S] · $/m³ máquina · $ fijo por zapata (pernos, nivelar) [S]
kgz = lambda z: 24*(z['a']*z['b']*z['alto'])/.432 if z['a'] > .61 or z['alto'] > 1.21 else 24*(.35+.65*z['alto']/1.2)
def c_zap(z): v = z['a']*z['b']*z['alto']; return FIJ+v*(HOR+EXM)+kgz(z)*FIE
def c_viga(b, h, kgm): return b*h*HOR+kgm*FIE+2*h*MOL+b*.05*EMP
KG12, KG16 = 4*.888+(2*(.15+.30)+.1)*.395/.15, 4*1.578+(2*(.15+.30)+.1)*.395/.125
LV = lambda tr: sum(math.hypot(t[2]-t[0], t[3]-t[1]) for t in tr)
print(f"Calibración: zapata de 60 x 60 x 120 = ${c_zap(ZAP[0])/1e3:.0f} mil (encargo: 170); viga de 25 x 40 = ${c_viga(.25, .4, KG12)/1e3:.0f} mil por metro ({KG12:.1f} kg de fierro)")

print('\nHONDURA: a qué profundidad tiene que llegar la zapata del frente (y = 9), según lo gruesa que sea la tierra vegetal (tv)')
for p in (.35, .24, 1/9):
    s9 = suelo_nat(9, p); print(f"  pendiente {p*100:.0f} %: suelo natural en el frente {s9:+.2f}, en y=4,48 {suelo_nat(4.48, p):+.2f}, en y=3,16 {suelo_nat(3.16, p):+.2f}, en el muro del fondo {suelo_nat(0, p):+.2f} m sobre el piso")
    fila = []
    for y in (0, 3.16, 4.48, 5.94, 9):
        n = suelo_nat(y, p); fuera = min(n, -.15)   # suelo que queda afuera: el natural o el corte
        fila.append(f"y={y}: " + ', '.join(f"tv {tv}: {max(Z_TOP-(fuera-.6), Z_TOP-(min(n-tv, -.30)-.2)):.2f}" for tv in (.3, .4, .7, 1.1)))
    print('     alto de zapata que basta (0,20 dentro de suelo firme y 0,60 bajo el suelo):', ' | '.join(fila))
for p in (.35, .24, 1/9):
    y = np.linspace(0, 9, 9001); f = [v for v in y if suelo_nat(v, p)-.4 < -.30]; print(f"  pendiente {p*100:.0f} %: con 40 cm de tierra vegetal, bajo el radier hay que rellenar desde y = {min(f):.1f} hasta el frente ({(9-min(f))/9*100:.0f} % de la casa); espesor en el frente {-.30-(suelo_nat(9, p)-.4):.2f} m")

ks = KS(1.2); P = modelo([(V['D'], 1), (V['Lr'], 1)]).resolver(ks); N0 = P.R-np.array([z['a']*z['b']*z['alto']*G_H for z in ZAP])
print('\nLADO DE LA ZAPATA CUADRADA (m) si las vigas no ayudan, con peso y sobrecarga de techo; sin contar el peso propio va N')
g = {'frente': [i for i, z in enumerate(ZAP) if z['y'] == 9 and 4 <= z['x'] <= 15], 'esquinas del frente': [i for i, z in enumerate(ZAP) if z['y'] == 9 and z['x'] in (0, 18)], 'eje del medio (y = 4,48 y 5,94) y (18; 3,16)': [i for i, z in enumerate(ZAP) if z['y'] in (4.48, 5.94) or (z['x'], z['y']) == (18, 3.16)], 'Z2 (12,7; 3,16)': [13], 'resto de atrás': [i for i, z in enumerate(ZAP) if z['y'] <= 3.16 and i not in (13, 14, 26)]}
for k, ii in g.items():
    N = max(N0[ii]); print(f"  {k:<46} N = {N:4.1f} kN: " + '; '.join(f"suelo {a} → " + ', '.join(f"{math.sqrt(N/(a*KG-h*G_H)):.2f} a {h:.1f} m" for h in ((.7, 1.2) if 'frente' not in k else (.9, 1.6))) for a in (.5, 1.2, 2.0)))

# --- esquemas
FIRME = lambda x, y: ks
def evalua(nm, zap, tr, b, h, sec=None, kv=None, extra=0, com='', fi=27.8, franja=FRANJA, rad=RAD):
    o = {}
    def mod(D, cs, pz, L=0):
        P = Parrilla(tr, b, h, zapatas=zap, sec=sec); P.muros(D); P.peso_vigas(D)
        for (i, j, _), l in zip(P.el, P.L): P.Fz[i] += D*franja*rad*l/2; P.Fz[j] += D*franja*rad*l/2
        for c, f in cs:
            for k, v in c.items(): P.carga(*map(float, k.split('_')), f*(v[0] if isinstance(v, tuple) else v))
        return P.resolver(ks, kviga=kv, peso_zap=pz)
    def q(P):
        a = [r/(z['a']*z['b'])/KG for r, z in zip(P.R, P.zap)] or [0]; c = [r/(b*t)/KG for r, t, p in zip(P.Rv, P.trib, P.xy) if t > 0 and not P.en_zapata(*p)] if kv else [0]
        return max(a), max(c)
    o['q'] = q(mod(1, [(V['D'], 1), (V['Lr'], 1)], 1)); Mu = 0; up = 0; qe = 0
    for S in (sismo_parejo(), sismo_marco(ecc=1.0)):
        for c in S.values():
            P = mod(.6, [(V['D'], .6), (c, 1)], .6); up = max(up, P.w.max()*1e3); U = mod(.9, [(V['D'], .9), (c, 1.4)], .9); Mu = max(Mu, U.peor()[0]); qe = max(qe, max(q(mod(1, [(V['D'], 1), (c, 1)], 1))))
    cz = sum(map(c_zap, zap)); L = LV(tr); vz = sum(z['a']*z['b']*z['alto'] for z in zap)
    print(f"  {nm:<58} hormigón {vz+L*b*h:5.1f} m³; q zapata {o['q'][0]:.2f}, q viga {o['q'][1]:.2f}, con sismo {qe:.2f} kg/cm²; sube {max(0, up):4.1f} mm; Mu sismo {Mu:4.1f}; costo ${(cz+extra)/1e6:.1f} M")
    return cz+extra
print('\nESQUEMAS (mismo radier en todos; los costos son de fundación, sin tierra ni radier, ± 30 %)')
va = lambda tr, b=.25, h=.4, kg=KG12: LV(tr)*c_viga(b, h, kg)
A = evalua('(a) propuesta: 27 zapatas y 132 m de viga', ZAP, TR, .25, .4, extra=va(TR))
A2 = evalua('(a) idem, vigas apoyadas en suelo firme', ZAP, TR, .25, .4, kv=FIRME, extra=va(TR))
TR2 = [t for t in TR if t != [0, 4.48, 18, 4.48]]+[[0, 4.48, 10.8, 4.48]]
def bajas(h_at, h_fr, l_fr, l_med, cruz=1.2):
    s = []
    for z in ZAP:
        z = dict(z)
        if any(p in ('10.8_3.16', '15.35_0', '18_0') or z['tipo'] == 'Z2' for p in z['pilares']): z['alto'] = cruz
        elif z['y'] == 9: z['alto'] = h_fr; z['a'] = z['b'] = l_fr if 4 <= z['x'] <= 15 else .6
        else:
            z['alto'] = h_at
            if z['y'] in (4.48, 5.94) and z['x'] > 0 or (z['x'], z['y']) == (18, 3.16): z['a'] = z['b'] = l_med
        s.append(z)
    return s
R16 = 13*(KG16-KG12)*FIE
B1 = evalua('(b) 70 cm atrás, 90 al frente; 80 x 80 las 4 del frente', bajas(.7, .9, .8, .6), TR2, .25, .4, kv=lambda x, y: ks if y < 6.7 else 0, extra=va(TR2)+R16)
B1s = evalua('(b) la misma, sin que las vigas ayuden', bajas(.7, .9, .8, .7), TR2, .25, .4, extra=va(TR2)+R16)
B2 = evalua('(b) 70 cm atrás, 120 al frente (tierra vegetal de 70 cm)', bajas(.7, 1.2, .8, .6), TR2, .25, .4, kv=lambda x, y: ks if y < 6.7 else 0, extra=va(TR2)+R16)
# (c1) viga corrida 40 x 60 sin zapatas; al frente (y > 6) hormigón pobre hasta el suelo firme: 0,40 m más hondo con 40 cm de tierra vegetal
kgc = 4*1.578+2*.888+(2*(.30+.50)+.1)*.395/.15; lf = 18+3*4+2.3; pobre = lf*.4*.40*(EMP+EXM)
C1 = evalua('(c1) viga corrida de 40 x 60 sin zapatas', [], TR2, .40, .60, kv=FIRME, extra=va(TR2, .4, .6, kgc)+pobre+28*FIJ*.6)
C1b = evalua('(c1) idem de 30 x 60', [], TR2, .30, .60, kv=FIRME, extra=va(TR2, .3, .6, kgc-.5)+pobre*.75+28*FIJ*.6)
# (c2) losa de 15 cm con doble malla y nervios de 30 x 50 en el borde y bajo las cruces; se paga la losa que reemplaza al radier de 10
ner = [[0, 0, 18, 0], [0, 9, 18, 9], [0, 0, 0, 9], [18, 0, 18, 9], [0, 3.16, 18, 3.16], [0, 4.48, 10.8, 4.48], [4.1, 0, 4.1, 9], [10.8, 3.16, 10.8, 9], [8, 4.48, 8, 9], [14.1, 0, 14.1, 9]]
losa = 162*(.05*HOR+3.02*1.1*FIE)
C2 = evalua('(c2) losa de 15 cm con nervios de 30 x 50', [], ner, .30, .50, kv=FIRME, extra=va(ner, .3, .35, KG16)+losa+162*.25*EST_, franja=1.5, rad=3.75+.35)
print(f"  Ahorro contra (a): (b) 70/90 ${(A-B1)/1e6:.1f} M; (b) 70/120 ${(A-B2)/1e6:.1f} M; (c1) 40 x 60 ${(A-C1)/1e6:.1f} M; (c1) 30 x 60 ${(A-C1b)/1e6:.1f} M; (c2) ${(A-C2)/1e6:.1f} M")
print(f"  En (a): zapatas ${sum(map(c_zap, ZAP))/1e6:.1f} M, vigas ${va(TR)/1e6:.1f} M. Quitar la viga y=4,48 entre 10,8 y 18: ${7.2*c_viga(.25, .4, KG12)/1e6:.2f} M. Fierro de las zapatas: {sum(map(kgz, ZAP)):.0f} kg, ${sum(map(kgz, ZAP))*FIE/1e6:.1f} M. Refuerzo de 13 m a 4 Ø16: ${R16/1e6:.2f} M")
z8 = dict(ZAP[0], a=.8, b=.8, alto=1.6); print(f"  Agrandar las 4 del frente a 80 x 80 x 160: ${4*(c_zap(z8)-c_zap(ZAP[21]))/1e6:.2f} M; a 80 x 80 x 90: ${4*(c_zap(dict(z8, alto=.9))-c_zap(ZAP[21]))/1e6:+.2f} M")
# (d) zapatas en suelo de 0,5
print('\nCON SUELO DE 0,5 kg/cm² (arcilla húmeda): zapatas sueltas de 1,2 a 1,3 m de lado o esquema corrido')
for nm, tr, b, h in (('(c1) 40 x 60', TR2, .4, .6), ('(c1) 50 x 60', TR2, .5, .6), ('(c2) nervios 30 x 50 + losa', ner, .3, .5)):
    P = Parrilla(tr, b, h, zapatas=[]); P.muros(); P.peso_vigas()
    fr = FRANJA if 'c1' in nm else 1.5; rr = RAD if 'c1' in nm else 4.1
    for (i, j, _), l in zip(P.el, P.L): P.Fz[i] += fr*rr*l/2; P.Fz[j] += fr*rr*l/2
    for k in V['D']: P.carga(*map(float, k.split('_')), V['D'][k]+V['Lr'][k])
    be = b if 'c1' in nm else 1.5   # la losa reparte la carga en su franja
    P.resolver(0, kviga=lambda x, y: KS(.5)*be/b); q = P.Rv/(be*P.trib)/KG; print(f"  {nm:<30} q máx {q.max():.2f}, media {q.mean():.2f} kg/cm²; Mu {1.4*P.peor()[0]:.1f}")
