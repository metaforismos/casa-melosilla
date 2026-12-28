"""5. Corte del cerro: Bishop simplificado con búsqueda de círculos. El pie del talud está a 1 m del muro del fondo."""
import math, numpy as np, time
from datos import suelo_nat
PLAT = -0.15                                    # nivel del terreno plano, respecto del piso
def perfil(p, m=1.0, d=1.0, z0=0.0):
    """p: pendiente del cerro; m: talud vertical/horizontal; d: distancia del pie al muro; z0: muro bajo al pie. Devuelve alto H y función z(x), x desde el pie hacia el cerro."""
    h0 = suelo_nat(-d, p)-PLAT                  # alto del cerro natural sobre el pie
    if h0 <= z0: return max(h0, 0), 0, lambda x: np.where(x < 0, 0, h0+p*x)
    s = (h0-z0)/(m-p) if m > p else 1e9
    return z0+m*s, s, (lambda x: np.where(x < 0, 0, np.where(x < s, z0+m*x, z0+m*s+p*(x-s))))
def fs(f, H, S, c, phi, g, ru=0., kh=0., n=30, hondo=False, det=False):
    """Factor de seguridad mínimo. Barrido: salida del círculo (cerca del pie o en la cara), entrada (arriba) y hondura del arco."""
    t = math.tan(math.radians(phi)); mejor = (9e9,)
    xs = [0.] + [S*v for v in (.15, .3, .45, .6)] + ([-.15*H, -.4*H, -.8*H] if hondo else [])
    xe = S*np.linspace(.35, 1, 9); xe = np.r_[xe, S+H*np.linspace(.05, 3, 26)]
    A, B, D = np.meshgrid(xs, xe, np.linspace(.03, .60, 24), indexing='ij'); A, B, D = A.ravel(), B.ravel(), D.ravel()
    if H < .2: return 9.99
    k = B-A > .25*H/1; A, B, D = A[k], B[k], D[k]
    za, zb = f(A), f(B); L = np.hypot(B-A, zb-za); k = L > .3; A, B, D, za, zb, L = (v[k] for v in (A, B, D, za, zb, L))
    sag = D*L*.7; R = (L*L/4+sag*sag)/(2*sag); mx, mz = (A+B)/2, (za+zb)/2; nx, nz = -(zb-za)/L, (B-A)/L   # normal hacia arriba
    ox, oz = mx+nx*(R-sag), mz+nz*(R-sag); ok = oz-R > -3*H; 
    u = (np.arange(n)+.5)/n; x = A[:, None]+(B-A)[:, None]*u; dx = ((B-A)/n)[:, None]
    zf = oz[:, None]-np.sqrt(np.maximum(R[:, None]**2-(x-ox[:, None])**2, 0)); h = f(x)-zf
    ok = (h.min(1) > -.02) & (ox-A > -R) & (B-ox < R*.9999); h = np.maximum(h, 0)
    W = g*h*dx; sa = (x-ox[:, None])/R[:, None]; ca = np.sqrt(np.maximum(1-sa**2, 1e-4))
    M = (W*sa).sum(1)+(kh*W*(oz[:, None]-(zf+h/2))/R[:, None]).sum(1); ok &= M > 0
    F = np.ones(len(M))*1.5
    for _ in range(40):
        ma = ca+sa*t/F[:, None]; N = np.where(ma > .2, (c*dx+W*(1-ru)*t)/np.maximum(ma, .2), 1e9); F2 = N.sum(1)/np.where(ok, M, 1); 
        F2 = np.clip(np.where(np.isfinite(F2), F2, 1e3), .05, 1e3)
        if np.abs(F2-F).max() < 1e-4: break
        F = F2
    F = np.where(ok, F2, 1e9); i = int(F.argmin())
    return (float(F[i]), float(A[i]), float(B[i]), float((h[i]*dx[i]).sum())) if det else float(F[i])
SUELOS = [('Coluvión o tierra suelta', 3, 28, 17), ('Arcilla húmeda y blanda', 8, 22, 18), ('Arcilla firme', 15, 25, 18.5), ('Maicillo limoso (promedio)', 13, 28, 18.5), ('Maicillo arenoso, bajo', 3, 32, 18.5), ('Maicillo arenoso (promedio)', 13, 33, 19), ('Maicillo firme', 22, 37, 20)]
if __name__ == '__main__':
    t0 = time.time()
    # comprobación: talud de 45° y 5 m con plano arriba; ábaco de Taylor: c/(F·γ·H) = 0,083 con φ = 15°, 0,062 con 20°, 0,044 con 25° (φ con el mismo F)
    f0 = lambda x: np.where(x < 0, 0, np.where(x < 5, x, 5.))
    for ph, Nt in ((15, .083), (20, .062), (25, .044)): print(f"Comprobación Taylor φ={ph}°: con c = {Nt*18*5:.2f} kPa debe dar F = 1,00 → {fs(f0, 5, 5, Nt*18*5, ph, 18):.3f}")
    c, ph, g = 10, 30, 18; b = np.radians(np.arange(31, 45, .05)); f = math.radians(ph)
    cul = min((c*5/np.sin(q)+.5*g*25*(1/np.tan(q)-1)*np.cos(q)*math.tan(f))/(.5*g*25*(1/np.tan(q)-1)*np.sin(q)) for q in b)
    print(f"Comprobación plano (Culmann) c=10, φ=30, H=5: {cul:.2f}; círculos {fs(f0, 5, 5, c, ph, g):.2f} (el círculo debe dar igual o menos)")
    P = (('49 % (marcas de 12 m)', .49), ('35 % (fotos)', .35), ('24 % (plano de venta)', .24), ('1 m en 9 m (láminas)', 1/9))
    print('\nGEOMETRÍA DEL CORTE A 45°, pie a 1 m del muro'); G = {}
    for nm, p in P:
        H, S, f = perfil(p)
        G[nm] = (H, S, f, p); print(f"  {nm:<24} cerro en el muro del fondo {suelo_nat(0, p):+.2f} m sobre el piso; alto del talud {H:.2f} m; termina {1+S:.1f} m detrás de la casa; distancia que pide el código de EE.UU. (H/2): {min(H/2, 4.6):.1f} m")
    print('\nFACTOR DE SEGURIDAD del talud de 45° (pide 1,5 seco y mojado; 1,1 con sismo 0,15 g; 1,0 con 0,20 g)')
    print(f"  {'suelo (c kPa, φ°)':<40}"+''.join(f"{nm.split(' (')[0]:>34}" for nm, _ in P)); print(' '*42+'   seco mojado s0,15 s0,20 moj+sis'*4)
    for nm, c, ph, g in SUELOS:
        r = ''
        for q, _ in P:
            H, S, f, p = G[q]; v = [fs(f, H, S, *a, hondo=True) for a in ((c, ph, g), (c*.85, ph, g+1, .3), (c, ph, g, .1, .15), (c, ph, g, .1, .20), (c*.85, ph, g+1, .3, .15))]
            r += '  '+' '.join(f"{min(x, 9.99):6.2f}" for x in v)
        print(f"  {nm+f' ({c}, {ph})':<38}{r}")
    print('\nCOHESIÓN que tendría que tener el suelo (kPa) para que 45° cumpla, mojado 1,5 y con sismo 0,15 g 1,1')
    for ph in (25, 30, 35):
        r = []
        for q, _ in P:
            H, S, f, p = G[q]; a, b = 0, 80
            for _ in range(14):
                m = (a+b)/2; good = fs(f, H, S, m, ph, 19, .3, hondo=True) >= 1.5 and fs(f, H, S, m, ph, 18, .1, .15, hondo=True) >= 1.1; a, b = (a, m) if good else (m, b)
            r.append(f"{q.split(' (')[0]}: {b:.0f}")
        print(f"  φ = {ph}°: ", '; '.join(r))
    print('\nSI SE CAE: masa crítica en el caso mojado con sismo, y hasta dónde llega')
    for nm, c, ph, g in (SUELOS[0], SUELOS[1], SUELOS[3], SUELOS[5]):
        for q, _ in P[1:3]:
            H, S, f, p = G[q]; F, a, b, A = fs(f, H, S, c*.85, ph, g+1, .3, .15, hondo=True, det=True)
            # la masa queda en reposo formando un prisma a 27° (1 en 2) desde el pie: área extra delante ~ la mitad de A con esponjamiento 1,2
            run = math.sqrt(2*1.2*A*.5*2); print(f"  {nm:<30}{q:<24} FS {F:.2f}; se mueven {A:.1f} m³ por metro de casa; la punta avanza cerca de {run:.1f} m (la casa está a 1,0 m)")
    print('\nALTERNATIVAS con el cerro de 35 % y de 24 %')
    HV = suelo_nat
    for q, p in (P[1], P[2]):
        for nm, m, d, z0 in (('45° a 1 m (dibujado)', 1, 1, 0), ('1,25 horizontal : 1', .8, 1, 0), ('1,5 : 1 (34°)', 1/1.5, 1, 0), ('2 : 1 (27°)', .5, 1, 0), ('45° a 2,3 m', 1, 2.3, 0), ('muro de 1,2 m y 1,5 : 1', 1/1.5, 1, 1.2), ('muro de 1,5 m y 1,5 : 1', 1/1.5, 1, 1.5), ('muro de 2,0 m y 1,5 : 1', 1/1.5, 1, 2.0)):
            H, S, f = perfil(p, m, d, z0)
            if H <= z0: print(f"  {q.split(' (')[0]:<5}{nm:<26} el muro alcanza a sostener todo"); continue
            x = np.linspace(-d, S, 3000); nat = np.array([suelo_nat(-d-v, p)-PLAT for v in x]); area = np.trapezoid(np.maximum(nat-f(x), 0), x)
            base = lambda x, z0=z0, f=f: np.maximum(f(x)-z0, 0)  # el círculo se busca sobre el muro bajo, que se calcula aparte
            r = [min(fs(base, H-z0, S, *a, hondo=False), 9.99) for su in (SUELOS[0], SUELOS[1], SUELOS[3], SUELOS[5]) for a in ((su[1]*.85, su[2], su[3]+1, .3), (su[1], su[2], su[3], .1, .15))]
            print(f"  {q.split(' (')[0]:<5}{nm:<26} alto {H:.1f} m, llega a {d+S:4.1f} m detrás; tierra detrás del muro {area:4.1f} m³/m; FS mojado/sismo: suelta {r[0]:.2f}/{r[1]:.2f}, arcilla {r[2]:.2f}/{r[3]:.2f}, maicillo limoso {r[4]:.2f}/{r[5]:.2f}, arenoso {r[6]:.2f}/{r[7]:.2f}")
    print('segundos', round(time.time()-t0, 1))
