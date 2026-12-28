"""3. Vigas de fundación: colgadas entre zapatas, asentamiento desigual, amarre y armadura."""
from zapatas import *
def cap(b, h, As, rec, phi_est=8, phi=12, fc=20, fy=420):
    d = h-rec-phi_est-phi/2; a = As*fy/(.85*fc*b); return .9*As*fy*(d-a/2)/1e6, d
A12, A16, A8 = 113.1, 201.1, 50.3
print('CAPACIDAD viga 25 x 40, 2 fierros por cara')
for nm, b, h, As, rec, ph in (('4 Ø12, recubrimiento 5', 250, 400, 2*A12, 50, 12), ('4 Ø12, recubrimiento 7', 250, 400, 2*A12, 70, 12), ('4 Ø16, recubrimiento 5', 250, 400, 2*A16, 50, 16), ('6 Ø12 (3+3)', 250, 400, 3*A12, 50, 12), ('30 x 60, 4 Ø16', 300, 600, 2*A16, 50, 16)):
    m, d = cap(b, h, As, rec, phi=ph); amin = max(.25*math.sqrt(20)/420, 1.4/420)*b*d; Vc = .75*.17*math.sqrt(20)*b*d/1e3; Vs = .75*2*A8*420*d/150/1e3
    print(f"  {nm:<26} φMn {m:5.1f} kN·m; mínimo por norma {amin:.0f} mm², hay {As:.0f}; φVc {Vc:.0f} + estribos {Vs:.0f} kN")
FI, FI16 = cap(250, 400, 2*A12, 50)[0], cap(250, 400, 2*A16, 50, phi=16)[0]
ks = KS(1.2)
print('\nMOMENTO ÚLTIMO (1,2 D + 1,6 Lr + 1,0 piso, y 1,2 D + 1,6 piso + 0,5 Lr); aguanta', round(FI, 1), 'kN·m')
def caso(nm, donde, kv, L=2.0, ks=ks, tramos=TR):
    out = []
    for fL, fR in ((1.0, 1.6), (1.6, .5)):
        P = Parrilla(tramos); P.muros(1.2); P.peso_vigas(1.2)
        for k, v in V['D'].items(): P.carga(*map(float, k.split('_')), 1.2*v+fR*V['Lr'][k])
        P.radier(1.2*RAD+fL*L, donde=donde)
        # donde el relleno sostiene al radier, igual pesa una franja sobre la viga
        for (i, j, _), l in zip(P.el, P.L):
            m = (P.xy[i]+P.xy[j])/2
            if not donde(*m): P.Fz[i] += FRANJA*(1.2*RAD+fL*L)*l/2; P.Fz[j] += FRANJA*(1.2*RAD+fL*L)*l/2
        P.resolver(ks, kviga=kv, peso_zap=1.2); out.append((P.peor(), P))
    (m, d, v), P = max(out, key=lambda r: r[0][0]); mal = sorted({(('y=%g' % P.xy[i][1]) if hx else ('x=%g' % P.xy[i][0])) for (i, j, hx), M in zip(P.el, P.M) if np.abs(M).max() > FI})
    larg = sum(l for (e, l, M) in zip(P.el, P.L, P.M) if np.abs(M).max() > FI)
    print(f"  {nm:<66} Mu {m:6.1f} en ({d[0]:.1f}; {d[1]:.1f}) uso {m/FI*100:4.0f} %; Vu {v:4.0f} kN; pasadas: {larg:4.1f} m {mal}; baja {-P.w.min()*1e3:.0f} mm")
    return P
fijo = lambda y0: (lambda x, y: y > y0); firme = lambda y0: (lambda x, y: ks if y < y0 else 0)
caso('A. Suelo firme bajo todas las vigas', lambda x, y: False, lambda x, y: ks)
caso('B. Vigas sin apoyo, radier sostenido por su relleno', lambda x, y: False, None)
caso('C. Cerro 35 %: solo la franja del frente (y > 6,7) se asienta', fijo(6.7), firme(6.7))
caso('D. Cerro 24 %: se asienta y > 6,0', fijo(6.0), firme(6.0))
caso('E. 1 m en 9 m: se asienta y > 3,6', fijo(3.6), firme(3.6))
caso('F. Se asienta todo el relleno: radier y piso colgados', lambda x, y: True, None)
SIN = [t for t in TR if t != [0, 4.48, 18, 4.48]]+[[0, 4.48, 10.8, 4.48]]
caso('C con la viga y=4,48 cortada en x=10,8 (sin tabique encima)', fijo(6.7), firme(6.7), tramos=SIN)
caso('E con la viga y=4,48 cortada en x=10,8', fijo(3.6), firme(3.6), tramos=SIN)
print('\nMetros de viga sin muro ni tabique encima y con zapata lejos: y=4,48 de x=10,8 a 18:', 7.2, 'm; x=14,1 de y=0 a 9:', 9.0, 'm; y=3,16 de x=12,7 a 16,3:', 3.6, 'm; total de vigas', round(sum(math.hypot(t[2]-t[0], t[3]-t[1]) for t in TR), 1), 'm')
print('\nA MANO: viga del frente entre x=0 y 4,1 colgada con su muro, vigas y media pieza de radier:')
w = 1.2*(31.809/18+2.5)+(1.2*RAD+2.0)*2.0; print(f"  w = 1,2(1,77+2,5)+(1,2·2,85+2,0)·2,0 = {w:.1f} kN/m; entre w·L²/12 = {w*4.1**2/12:.1f} y w·L²/8 = {w*4.1**2/8:.1f} kN·m")
# --- asentamiento desigual
print('\nASENTAMIENTO por zapata: s = q·B·(1-ν²)·0,88·0,85/E (E = rigidez del suelo, MPa)')
q = np.array(json.load(open('presiones.json'))['DLr'])*KG
def ase(E, i): z = ZAP[i]; return (q[i]-G_S*z['alto'])*math.sqrt(z['a']*z['b'])*.91*.88*.85/(E*1e3)*1e3
for nm, Ea, Ef in (('maicillo firme parejo', 40, 40), ('medio parejo', 15, 15), ('arcilla blanda pareja', 5, 5), ('cerro firme atrás, blando al frente', 40, 5), ('cerro firme atrás, tierra vegetal o relleno al frente', 40, 2)):
    s = np.array([ase(Ef if z['y'] > 6.7 else Ea, i) for i, z in enumerate(ZAP)]); fr = [i for i, z in enumerate(ZAP) if z['y'] == 9]; at = [i for i, z in enumerate(ZAP) if z['y'] in (4.48, 5.94)]
    ds = max(s[fr])-min(s[at]); print(f"  {nm:<56} atrás {s[at].max():4.1f} mm, frente {s[fr].max():5.1f} mm; diferencia {ds:5.1f} mm en 4,5 m = L/{4520/max(ds, .1):.0f}")
def ks_E(Ea, Ef): return lambda z: (Ef if z['y'] > 6.7 else Ea)*1e3/(.91*.88*.85*math.sqrt(z['a']*z['b']))
for nm, Ea, Ef in (('parejo E = 15', 15, 15), ('atrás 40, frente 5', 40, 5), ('atrás 40, frente 2', 40, 2)):
    P = modelo([(V['D'], 1.2), (V['Lr'], 1.6)], 1.2, 1.2, 1.2, L=.5).resolver(ks_E(Ea, Ef), kviga=lambda x, y: Ea*1e3/(.91*1.5*.25) if y < 6 else 0, peso_zap=1.2)
    print(f"  las vigas con ese suelo ({nm}): Mu {P.peor()[0]:.1f} kN·m en {tuple(float(a) for a in P.peor()[1])}, uso {P.peor()[0]/FI*100:.0f} %; frente baja {-P.w[P.cerca(4.1, 9)]*1e3:.1f} mm")
# --- amarre
N = max(modelo([(V['D'], 1), (V['Lr'], 1)]).resolver(ks).R)
print(f"\nAMARRE: OGUC 5.7.12 pide el 10 % de la carga del apoyo más cargado: {N*.1:.1f} kN; empuje de la cruz más cargada 23,5 kN (parejo). La viga aguanta a tracción 0,6·fy·4Ø12 = {.6*420*4*A12/1e3:.0f} kN (admisible). Uso {23.5/(.6*420*4*A12/1e3)*100:.0f} %")
print('Estribos: ACI para vigas de amarre pide s ≤ la mitad del lado menor = 12,5 cm; hay 15')
# --- sismo: la viga de la cruz 7 reforzada
print('\nCRUZ 7 (logia): opciones con 0,9 D ± 1,4 E y 0,6 D ± E')
sec = lambda b, h, x0, x1: (lambda x, y, hx: (b, h) if hx and abs(y-3.16) < .01 and x0 < x < x1 else None)
def cruz(nm, sc, cap_, zap=ZAP):
    r = []
    for S in (sismo_parejo(), sismo_marco(ecc=1.0)):
        for k, c in S.items():
            if 'x' not in k: continue
            for D, e, pz in ((.9, 1.4, .9), (.6, 1., .6)):
                P = Parrilla(sec=sc, zapatas=zap); P.muros(D); P.peso_vigas(D)
                for (i, j, _), l in zip(P.el, P.L): P.Fz[i] += D*FRANJA*RAD*l/2; P.Fz[j] += D*FRANJA*RAD*l/2
                for kk, v in V['D'].items(): P.carga(*map(float, kk.split('_')), D*v)
                for kk, v in c.items(): P.carga(*map(float, kk.split('_')), e*v[0])
                P.resolver(ks, peso_zap=pz)
                a = [np.abs(M).max() for M, bh in zip(P.M, P.bh) if bh != (BV, HV)]; o = [np.abs(M).max() for M, bh in zip(P.M, P.bh) if bh == (BV, HV)]
                r.append((max(a+[0]) if e > 1 else 0, max(o) if e > 1 else 0, P.w.max()*1e3 if e == 1 else -9, (P.R/np.array([z['a']*z['b'] for z in zap])).max()/KG if e == 1 else 0))
    r = np.array(r).max(0); print(f"  {nm:<52} Mu en el refuerzo {r[0]:5.1f} (aguanta {cap_:.1f}), en el resto {r[1]:5.1f} (aguanta {FI:.1f}); se levanta {max(0, r[2]):.1f} mm; q {r[3]:.2f}")
cruz('como está', None, FI)
cruz('4 Ø16 en y=3,16 de x=9,2 a 18 (25 x 40)', sec(.2501, .4, 9.2, 18), FI16)
cruz('viga 30 x 60 con 4 Ø16 de x=9,2 a 14,1', sec(.3, .6, 9.2, 14.1), cap(300, 600, 2*A16, 50, phi=16)[0])
