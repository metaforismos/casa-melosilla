"""1. Carga y presión de cada zapata, levantamiento, deslizamiento y volcamiento."""
from parrilla import *
import json
V = verticales(); V35 = verticales(0.35); CR = cruces()
FRANJA = 0.60   # [S] ancho de radier que pesa sobre la viga cuando el relleno lo sostiene
RAD = 2.5+0.35  # radier de 10 cm + porcelanato y pegamento [S]
KS = lambda adm: 120*adm*KG   # Bowles: ks = 40·FS·q_adm, con FS 3 [S]
nombre = {f"{p['x']:g}_{p['y']:g}": p['zapata'] for p in X['pilares']}
def modelo(casos_v, muros=1., viga=1., rad=1., L=0., zap=ZAP, tramos=TR, b=BV, h=HV):
    """casos_v: lista de (dict pie→kN, factor)"""
    P = Parrilla(tramos, b, h, zapatas=zap); P.muros(muros); P.peso_vigas(viga)
    for (i, j, _), l in zip(P.el, P.L):
        w = FRANJA*(rad*RAD+L*2.0)*l/2; P.Fz[i] += w; P.Fz[j] += w
    for c, f in casos_v:
        for k, v in c.items():
            x, y = map(float, k.split('_')); P.carga(x, y, f*(v[0] if isinstance(v, tuple) else v))
    return P
def presiones(P):
    q = P.R/np.array([f['a']*f['b'] for f in P.zap]); return q
def sup(c): return {k: (v[0], v[1]) for k, v in c.items()}
if __name__ == '__main__':
    E = sismo_parejo(); EM = sismo_marco(); EMe = sismo_marco(ecc=1.0)
    print('CRUCES: tirón y empuje en el pie con la fuerza repartida en partes iguales (kN)')
    for c in CR:
        H = FT/sum(k['dir'] == c['dir'] for k in CR); print(f"  cruz {c['n']} {CIEGA[c['n']]:<12} dir {c['dir']} L {c['L']:.2f} alto {c['ha']:.2f}/{c['hb']:.2f}  H {H:5.1f}  T en pie {c['a']}: {H*c['hb']/c['L']:5.1f}, en pie {c['b']}: {H*c['ha']/c['L']:5.1f}")
    env = {}
    for nm, S in (('parejo', E), ('marco rígido', EM), ('marco rígido + torsión', EMe)):
        t = {}
        for c in S.values():
            for k, v in c.items(): t[k] = (min(t.get(k, (0, 0, 0))[0], v[0]), max(t.get(k, (0, 0, 0))[1], v[0]), max(t.get(k, (0, 0, 0))[2], abs(v[1])))
        env[nm] = t
    print('\nPIE: (levanta, carga, empuje) según reparto parejo | marco con techo rígido | idem con torsión de norma')
    for k in sorted({k for c in CR for k in (c['a'], c['b'])}, key=lambda s: tuple(map(float, s.split('_')))):
        print(f"  {k:>10} {nombre[k]:<14}", ' | '.join('%6.1f %6.1f %5.1f' % env[n].get(k, (0, 0, 0)) for n in env))
    # --- presión, vigas colgadas (todo a las zapatas) y vigas apoyadas
    ks = KS(1.2)
    R = {}
    for nm, args in dict(
        D=([(V['D'], 1)], {}), DLr=([(V['D'], 1), (V['Lr'], 1)], dict(L=0)), DLrL=([(V['D'], 1), (V['Lr'], .75)], dict(L=.75)), D35=([(V35['D'], 1), (V35['Lr'], 1)], {})).items():
        P = modelo(args[0], **args[1]).resolver(ks); R[nm] = presiones(P)/KG; R[nm+'_ap'] = presiones(modelo(args[0], **args[1]).resolver(ks, kviga=lambda x, y: ks))/KG
    qE = np.zeros(len(ZAP)); qEm = np.zeros(len(ZAP))
    for c in E.values(): qE = np.maximum(qE, presiones(modelo([(V['D'], 1), (c, 1)]).resolver(ks))/KG)
    for c in list(EM.values())+list(EMe.values()): qEm = np.maximum(qEm, presiones(modelo([(V['D'], 1), (c, 1)]).resolver(ks))/KG)
    # carga directa por área de influencia, sin parrilla (lo que haría a mano un calculista) para el sismo: zapata suelta
    P0 = modelo([(V['D'], 1)]).resolver(ks); ND = P0.R
    print('\nPRESIÓN DE CONTACTO kg/cm² (incluye el peso de la zapata; suelo de 1,2). «ap» = vigas también apoyadas en suelo firme')
    print(f"{'zapata':<17}{'pie D':>7}{'pie Lr':>7}{'N con D':>8}{'propia':>7}{'D':>6}{'D+Lr':>6}{'D+.75L':>7}{'0,35':>6}{'D+Lr ap':>8}{'D+E':>6}{'D+E*':>6}{'E sola':>7}")
    NT = []
    for i, z in enumerate(ZAP):
        A = z['a']*z['b']; pd = sum(V['D'][k] for k in z['pilares']); pl = sum(V['Lr'][k] for k in z['pilares'])
        Tm = max([sum(c.get(k, (0, 0))[0] for k in z['pilares']) for c in E.values()]+[0]); sola = (ND[i]+Tm)/A/KG
        NT.append(ND[i]); print(f"{z['id']:<17}{pd:7.1f}{pl:7.1f}{ND[i]:8.1f}{z['alto']*G_H/KG:7.2f}{R['D'][i]:6.2f}{R['DLr'][i]:6.2f}{R['DLrL'][i]:7.2f}{R['D35'][i]:6.2f}{R['DLr_ap'][i]:8.2f}{qE[i]:6.2f}{qEm[i]:6.2f}{sola:7.2f}")
    print('Peso total de techo+acero D', round(sum(V['D'].values()), 1), ' Lr', round(sum(V['Lr'].values()), 1), ' W', round(sum(V['W'].values()), 1), ' muros', round(sum(w['pesoTotal'] for w in X['muros']), 1), ' zapatas', round(sum(z['a']*z['b']*z['alto'] for z in ZAP)*G_H, 1), 'kN (', round(sum(z['a']*z['b']*z['alto'] for z in ZAP), 2), 'm³)', 'suma N', round(sum(NT), 1))
    print('\n¿Cuántas zapatas pasan el límite según el suelo?')
    for adm in (.5, 1.2, 2.0):
        a = R['DLr']; b = np.maximum(R['D'], qE); print(f"  {adm} kg/cm²: con peso+techo {(a > adm).sum()} de 27 (peor {a.max()/adm*100:.0f} %), con sismo sobre {1.2*adm:.2f}: {(b > 1.2*adm).sum()} (peor {b.max()/1.2/adm*100:.0f} %); descontando la tierra que se saca (neta, {G_S} kN/m³ x hondura): {(a-np.array([z['alto'] for z in ZAP])*G_S/KG > adm).sum()} (peor {(a-np.array([z['alto'] for z in ZAP])*G_S/KG).max()/adm*100:.0f} %)")
    json.dump(dict(DLr=R['DLr'].tolist(), DE=qE.tolist(), DEm=qEm.tolist()), open('presiones.json', 'w'))
    # --- comprobación a mano: Z3 (4,1; 9)
    i = [z['id'] for z in ZAP].index('Z3 (4.1; 9)'); z = ZAP[i]
    fr = next(w for w in X['muros'] if w['id'] == 'frente')['pesoTotal']/18; d2 = next(w for w in X['muros'] if w['id'] == 't-suite-d2')['pesoTotal']/4.52
    lx, ly = (4.1+3.9)/2, 4.52/2
    mano = V['D']['4.1_9']+V['Lr']['4.1_9']+fr*lx+d2*ly+(BV*HV*G_H+FRANJA*RAD)*(lx+ly)-BV*HV*G_H*.9+.36*1.6*G_H
    print(f"\nA MANO Z3 (4,1; 9), D+Lr: pie {V['D']['4.1_9']:.1f}+{V['Lr']['4.1_9']:.1f}; muros {fr:.2f}x{lx}+{d2:.2f}x{ly}; vigas y radier {(BV*HV*G_H+FRANJA*RAD):.2f}x{lx+ly:.2f}; zapata {.36*1.6*G_H:.1f} → {mano:.1f} kN = {mano/.36/KG:.2f} kg/cm²; programa {R['DLr'][i]:.2f}")
    # --- levantamiento
    print('\nLEVANTAMIENTO (0,6 D + E), cada pie de cruz por su cuenta y con la parrilla de vigas')
    print(f"{'pie':>10} {'zapata':<14}{'tirón':>7}{'0,6·N':>7}{'falta':>7}{'roce lateral':>13}{'  uso solo peso':>15}{'  hondura que lo pesa':>20}")
    for k in sorted(env['parejo'], key=lambda s: tuple(map(float, s.split('_')))):
        i = next(j for j, z in enumerate(ZAP) if k in z['pilares']); z = ZAP[i]; T = -env['parejo'][k][0]; N = .6*ND[i]
        per = 2*(z['a']+z['b']); roce = .5*.5*17*z['alto']**2*math.tan(math.radians(20))*per/1.5
        extra = max(0, T-N)/(.6*z['a']*z['b']*G_H); print(f"{k:>10} {ZAP[i]['id']:<14}{T:7.1f}{N:7.1f}{max(0, T-N):7.1f}{roce:13.1f}{T/N*100:14.0f}%{z['alto']+extra:17.1f} m   (marco rígido: {-env['marco rígido'].get(k, (0,))[0]:.1f}; con torsión {-env['marco rígido + torsión'].get(k, (0,))[0]:.1f})")
    print('\nParrilla con 0,6 D ± E (estabilidad) y 0,9 D ± 1,4 E (momento último en las vigas):')
    for S, nm in ((E, 'parejo'), (EM, 'marco rígido'), (EMe, 'con torsión')):
        for k, c in S.items():
            P = modelo([(V['D'], .6), (c, 1)], .6, .6, .6).resolver(ks, peso_zap=.6); sub = max(0, P.w.max()*1e3); sueltas = [ZAP[i]['id'] for i, a in enumerate(P.ac) if not a]
            U = modelo([(V['D'], .9), (c, 1.4)], .9, .9, .9).resolver(ks, peso_zap=.9)
            print(f"  {nm:<13}{k:<7} sube {sub:5.1f} mm; zapatas en el aire: {len(sueltas)} {sueltas}; Mu {U.peor()[0]:5.1f} kN·m en {tuple(float(t) for t in U.peor()[1])}; Vu {U.peor()[2]:.0f} kN; q máx {(presiones(P)/KG).max():.2f}")
    # viento
    print('\nVIENTO: succión 0,70 en todo el techo y 0,6 D')
    P = modelo([(V['D'], .6), (V['W'], 1)], .6, .6, .6).resolver(ks, peso_zap=.6); N = np.array([.6*ND[i]+sum(V['W'][k] for k in z['pilares']) for i, z in enumerate(ZAP)])
    print('  peor pie suelto:', ZAP[int(N.argmin())]['id'], round(N.min(), 1), 'kN de sobra; zapatas en el aire con parrilla:', (~P.ac).sum(), '; succión total', round(sum(V['W'].values())), 'kN contra 0,6·peso total', round(.6*sum(ND)))
    for d, Hw in (('x', .85*9*3.49/2), ('y', .85*18*4.03/2)):
        c = {k: v for k, v in sismo_parejo(Hw).items() if k[-1] == d}
        for q, cc in c.items():
            t = [(ZAP[i]['id'], .6*ND[i]+sum(V['W'][k]+cc.get(k, (0, 0))[0] for k in z['pilares'])) for i, z in enumerate(ZAP)]; m = min(t, key=lambda r: r[1])
            P = modelo([(V['D'], .6), (V['W'], 1), (cc, 1)], .6, .6, .6).resolver(ks, peso_zap=.6)
            print(f"  viento {q}: fuerza {Hw:.1f} kN (sismo {FT:.0f}); peor pie suelto {m[0]} {m[1]:.1f} kN; con parrilla sube {max(0, P.w.max()*1e3):.1f} mm, en el aire {(~P.ac).sum()}")
    # --- deslizamiento y volcamiento
    print('\nEMPUJE: el pie que se levanta es el mismo que recibe el empuje de la cruz')
    phi = math.radians(28); Kp = math.tan(math.pi/4+phi/2)**2
    for k in sorted(env['parejo'], key=lambda s: tuple(map(float, s.split('_')))):
        i = next(j for j, z in enumerate(ZAP) if k in z['pilares']); z = ZAP[i]; T, C, H = env['parejo'][k]; b = z['b'] if H > 20 else z['a']; d = z['alto']
        Ep = .5*17*Kp*(d**2)*b; Nn = max(0, .6*ND[i]+T)
        M = H*d; e = M/max(Nn, 1e-6); print(f"  {k:>10} {z['id']:<14} H {H:5.1f}; roce {Nn*.45:5.1f} + empuje del suelo {Ep/2:5.1f} (FS 2) → uso {H/(Nn*.45+Ep/2)*100:4.0f} %; suelta y sin viga que la ayude: M = {M:5.1f} kN·m, N = {Nn:5.1f}, e = {min(e, 99):.2f} m contra {z['a']/2:.2f} m del borde → {'vuelca' if e > z['a']/2 else 'no vuelca'}")
    tot = .6*(sum(ND)); print(f'  Casa entera: {FT} kN contra roce 0,45·0,6·{sum(ND):.0f} = {.45*tot:.0f} kN (sin contar el resto del radier)')
