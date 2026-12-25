"""Tamaño de inversor, paneles y baterías. Python puro; corre con:  python3 -I dimension.py
Usa clima, sombra, tarifa y consumo mensual de solar.py (copia sin cambios del repo).
Sol hora por hora (NASA 2021-2025, mes típico) y consumo minuto a minuto, simulado cada 10 minutos.
Todo lo que se puede discutir está en PARAMETROS.
"""
import os, sys, random, datetime as dt, json
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI); SEMILLA = int(sys.argv[1]) if len(sys.argv) > 1 else 7; sys.argv = sys.argv[:1]   # con número: solo repite los picos con otro sorteo
import solar as s
import math

# ======================= PARAMETROS =======================
W_PANEL = 615                    # JA Solar 615 W (lista de materiales)
CABEN_AUTOS = 10                 # con 2,382 x 1,134 m; lo demás va al techo de la casa
INV = [6, 8, 10, 12, 15]
PAN = [10, 15, 16, 20]
# baterías: kWh, A continuos (ficha), precio con IVA (lista de materiales)
BATS = {'2x5': (10.24, 200, 2*1099990), '3x5': (15.36, 300, 3*1099990), '4x5': (20.48, 400, 4*1099990),   # Pylontech Fidus: 100 A cada una
        '16': (16.08, 200, 2519000), '2x16': (32.15, 400, 2*2519000)}                                      # Pylontech Fidus Plus 16 kWh: 200 A
BAT = ['2x5', '3x5', '4x5']; DOD = 0.95
VBAT = 51.2
# A de batería del inversor: 6 = GoodWe GW6000-ES-20; 8 y 10 = GoodWe ES Uniq (Deye SG05LP1: 190 y 210); 12 = Deye SG01LP1; 15 = entre Deye 14K (250) y 16K (290)
AMP_INV = {6: 120, 8: 160, 10: 200, 12: 220, 15: 270}
def vacio(kw): return 35 + 3.5*kw                # W con respaldo encendido. Ajuste mío a mediciones de foro (5 kW ~54, 12 kW 72-90, 20 kW 102-110)
EF_INV = 0.97                                    # panel -> 220 V (igual que solar.py)
EF_CARGA = 0.975*0.98                            # panel -> batería
EF_DESC = 0.955*0.98                             # batería -> 220 V (GoodWe: 95,5 %)
RESERVA = 0.30                                   # parte de la batería que se guarda para cortes
AUTO_KW, AUTO_ANO = 7.4, 3000
AUTO_EN_CASA = {0, 2, 5, 6}                      # días con el auto en casa a mediodía (0 = lunes)
# --- plata (CLP con IVA) ---
P_PANEL = 128790 + 52580                         # panel + soporte (lista actual)
P_INV = {6: 1737400, 8: 1724310, 10: 1987300, 12: 2146790, 15: 2319490}   # GoodWe con IVA, leído 25-dic-2026. Monofásicos en Solares.cl (GW6000-ES-20 G2, GW8000-ES-C10, GW10K-ES-C10); 12 y 15, trifásicos de 48 V en Prodalam (GW12K y GW15K-ET-L-G10). Trifásico de 10: $1.977.990
P_INSTAL = 3900000 + 400000                      # lista actual: instalación y tablero de respaldo, para 10 paneles y 6 kW
P_PANEL_EXTRA = 150000                           # SUPUESTO: montar y cablear cada panel sobre 10
P_CABLE = {6: 0, 8: 100000, 10: 150000, 12: 250000, 15: 350000}           # SUPUESTO: más cable y protección de batería y de 220 V
def costo(kw, n, b): return n*P_PANEL + BATS[b][2] + P_INV[kw] + P_INSTAL + max(0, n-10)*P_PANEL_EXTRA + P_CABLE[kw]

# ======================= SOL: serie horaria en hora civil =======================
def cruda(incl, azs, y, z):
    """kW por kWp (lado 220 V, sin recorte) de cada hora 2021-2025; mismo cálculo que solar.simula con árboles de 8 m."""
    b = math.atan(incl/100); ga = s.R(azs)
    H = {a: s.horizonte(s.R(a), y, z, 8.0) for a in range(-180, 180, 5)}
    fc = sum(math.sin(h[0])**2 for h in H.values())/len(H); fa = sum(math.sin(h[1])**2 for h in H.values())/len(H)
    svf = 1-fc-(fa-fc)*0.8; suc = [.07, .07, .07, .06, .03, .02, .02, .02, .03, .05, .06, .07]; out = {}
    for yy, m, d, h, g, dn, df, t, v in s.horas:
        p = 0
        if g > 0:
            el, az, n, ts = s.sol(yy, m, d, h)
            if el > 0.02:
                e = s.esc[m-1]; dn *= e[1]; df *= e[2]; g = dn*math.sin(el)+df; t += s.dT[m-1]
                ci = max(0, math.sin(el)*math.cos(b)+math.cos(el)*math.sin(b)*math.cos(az-ga))
                iam = max(0, 1-0.05*(1/max(ci, .08)-1)) if ci > 0 else 0
                q = round(math.degrees(az)/5)*5; q = -180 if q == 180 else q; hc, ha = H[q]
                fb = 0 if el < hc else (.2 if el < ha else 1)
                poa = dn*ci*iam*fb+df*(1+math.cos(b))/2*.95*svf+g*.2*(1-math.cos(b))/2
                tc = t+poa/(25+6.84*v*.5)
                p = min(.97, poa/1000*(1+s.PANEL['gamma']*(tc-25))*(1-suc[m-1])*.97*.985*.985*.99*.99)
        utc = dt.datetime(yy, m, d, h); inv = dt.datetime(yy, 4, 5) <= utc < dt.datetime(yy, 9, 6)
        c = utc-dt.timedelta(hours=4 if inv else 3)
        if not (c.month == 2 and c.day == 29): out[(c.year, c.month, c.day, c.hour)] = p
    return out
def tipico(crudas):
    """año típico: de cada mes, el año más parecido al promedio de 5, escalado al promedio (mismo mes para los dos techos)."""
    base = crudas[0]; tot = {}
    for (y, m, d, h), p in base.items(): tot[y, m] = tot.get((y, m), 0)+p
    elegido = {}
    for m in range(1, 13):
        pr = sum(tot[y, m] for y in range(2021, 2026))/5; elegido[m] = min(range(2021, 2026), key=lambda y: abs(tot[y, m]-pr))
    res = []
    for c in crudas:
        t = {}
        for (y, m, d, h), p in c.items(): t[y, m] = t.get((y, m), 0)+p
        serie = []
        for m in range(1, 13):
            y = elegido[m]; f = sum(t[k, m] for k in range(2021, 2026))/5/t[y, m]
            serie += [min(.97, c.get((y, m, d, h), 0)*f) for d in range(1, s.DIAS[m-1]+1) for h in range(24)]
        res.append(serie)
    return res, elegido
CR = [cruda(5, 0, 3.0, 2.45), cruda(12, -90, 6.0, 3.75)]       # techo de autos; techo de la casa, franja del frente
(SOL_A, SOL_C), ELEGIDO = tipico(CR)
def sol_kw(n):
    a = min(n, CABEN_AUTOS)*W_PANEL/1000; c = max(0, n-CABEN_AUTOS)*W_PANEL/1000
    return [a*x+c*y for x, y in zip(SOL_A, SOL_C)]

# ======================= CONSUMO minuto a minuto (W), año que parte un viernes =======================
rnd = random.Random(SEMILLA); N = 365*1440
MESDIA = [(m, d) for m in range(12) for d in range(s.DIAS[m])]
def cero(): return [0.0]*N
G = {k: cero() for k in ('frio', 'pc', 'luces', 'estufa', 'bomba', 'tv', 'cocina', 'lavado', 'otros', 'piscina', 'lavavajillas', 'splits', 'toalleros', 'calefont')}
def pon(g, dia, hora, minutos, w, carga=1.0):
    """carga = parte del tiempo encendido (ciclos de 1 min)"""
    a = G[g]; i0 = int(dia*1440+hora*60); acc = rnd.random()
    for i in range(i0, min(N, i0+int(minutos))):
        acc += carga
        if acc >= 1: acc -= 1; a[i] += w
B = {k: v[0] for k, v in s.BASE.items()}
def rep(mes_kwh, w, minutos): return mes_kwh*1000/(w*minutos/60)        # veces al mes
for dia, (m, _) in enumerate(MESDIA):
    fin = (dia+4) % 7 >= 5; dm = s.DIAS[m]; visita = rnd.random() < (0.16 if fin else 0.02)
    i0 = dia*1440
    # frío: compresores que parten y paran
    for w, kwh, per in ((130, 32, 55), (100, 25, 60)):
        on = kwh*1000/(dm*24)/w*per; f = rnd.random()*per
        for i in range(i0, i0+1440):
            if (i+f) % per < on: G['frio'][i] += w
    for i in range(i0, i0+1440): G['pc'][i] += 15; G['otros'][i] += 10
    pon('pc', dia, 9, 8*60*(1.0), (B['computadores e internet'][m]*1000/dm-360)/8)
    lw = B['luces'][m]*1000/dm
    for h, k in ((6.5, .08), (7.25, .07), (18, .10), (19, .15), (20, .18), (21, .18), (22, .15), (23, .09)): pon('luces', dia, h, 60 if h != 6.5 else 45, lw*k/(1 if h != 6.5 else .75))
    e = s.ENTRADAS['estufa_ab'][m]*1000/dm
    if e > 0:
        pon('estufa', dia, 17, 8, 400); pon('estufa', dia, 17.13, 6*60, max(20, (e-53)/6))
    if m in (3, 4, 5, 6, 7, 8, 9): pon('toalleros', dia, 6.75, 60, 500); pon('toalleros', dia, 7.0, 60, 500)
    for h in (7+rnd.random()*.8, 21+rnd.random()): pon('calefont', dia, h, 20, 60)
    for _ in range(int(s.pozo[m]/dm*1000/(1100*10/60)+rnd.random())): pon('bomba', dia, rnd.choice((7, 7.3, 8, 10, 12, 13.5, 16, 19, 20.5, 21.5))+rnd.random()*.8, 10, 1100)
    pon('tv', dia, 19.5, 240, B['TV'][m]*1000/dm/4)
    pon('piscina', dia, 11.5, s.piscina[m]*1000/dm/550*60, 550)
    # cocina
    pon('cocina', dia, 7+rnd.random()*.6, 4, 2200); pon('cocina', dia, 17.5+rnd.random(), 4, 2200)
    pon('cocina', dia, 13+rnd.random()*.5, 4, 1300); pon('cocina', dia, 20+rnd.random(), 4, 1300)
    ha, hc = 12.7+rnd.random()*.6, 19.6+rnd.random()*.8
    if visita:
        h = hc if rnd.random() < .5 else ha
        pon('cocina', dia, h, 6, 7200); pon('cocina', dia, h+.1, 40, 5000, .6); pon('cocina', dia, h-.2, 15, 3000); pon('cocina', dia, h+.05, 60, 3000, .45); pon('cocina', dia, h+.2, 5, 2200)
    else:
        pon('cocina', dia, ha, 6, 1800); pon('cocina', dia, ha+.1, 22, 1800, .45)
        pon('cocina', dia, hc, 8, 1800); pon('cocina', dia, hc+.13, 25, 1800, .45)
        if rnd.random() < .55: pon('cocina', dia, hc+.1, 18, 1400, .6)
        if rnd.random() < .20: h = hc-.3; pon('cocina', dia, h, 13, 3000); pon('cocina', dia, h+.22, 40, 3000, .4)
    for h in (ha, hc): pon('otros', dia, h, 30, 150)
    # lavado
    if rnd.random() < 4/7:
        h = 9+rnd.random()*10; pon('lavado', dia, h, 12, 2000); pon('lavado', dia, h+.2, 50, 200)
    if rnd.random() < rep(B['secadora'][m], 2400, 45)/dm: pon('lavado', dia, 11+rnd.random()*10, 45, 2400)
    if rnd.random() < 5/7: h = 21+rnd.random()*1.2; pon('lavavajillas', dia, h, 12, 2000); pon('lavavajillas', dia, h+.2, 50, 100); pon('lavavajillas', dia, h+1.03, 12, 2000)
    # otros
    pon('otros', dia, 7+rnd.random()*.7, 8, 1500)
    if rnd.random() < 1/7: pon('otros', dia, 17+rnd.random()*3, 25, 2000, .6)
    if rnd.random() < 2/7: pon('otros', dia, 10+rnd.random()*8, 30, 1200)
    # splits: no están en los 4.195 kWh
    frio = m in (5, 6, 7) and rnd.random() < .5; calor = m in (0, 1) and rnd.random() < .35
    if frio or calor:
        h = 20+rnd.random() if frio else 15+rnd.random()*2
        for u in range(2 if frio else 3): pon('splits', dia, h+u*.1, 20, 900); pon('splits', dia, h+u*.1+.33, 150, 350)
suma = lambda *g: [sum(x) for x in zip(*(G[k] for k in g))]
RESP = suma('frio', 'pc', 'luces', 'estufa', 'bomba', 'calefont')                       # tablero de respaldo pedido
CASA_B = suma('frio', 'pc', 'luces', 'estufa', 'bomba', 'calefont', 'tv', 'cocina', 'lavado', 'otros', 'piscina')
CASA = [a+b+c+d for a, b, c, d in zip(CASA_B, G['lavavajillas'], G['splits'], G['toalleros'])]  # la casa como está dibujada
def cada10(w): return [sum(w[i:i+10])/10000 for i in range(0, N, 10)]                    # kW
def ajusta(k10, metas):
    """deja cada mes en los kWh del informe previo"""
    out = []; i = 0
    for m in range(12):
        n = s.DIAS[m]*144; t = k10[i:i+n]; f = metas[m]/(sum(t)/6); out += [x*f for x in t]; i += n
    return out
C_B = ajusta(cada10(CASA_B), s.CASOS['b']['t'])
C_X = cada10(CASA)
def plano(mes_kwh, perfil_solar, corr=1):
    """reparte un consumo mensual con el perfil horario de solar.py (hora solar + ~1 h = hora civil)"""
    out = []
    for m in range(12):
        dd = [mes_kwh[m]/s.DIAS[m]*perfil_solar[(h-corr) % 24] for h in range(24)]
        for _ in range(s.DIAS[m]): out += [x for x in dd for _ in range(6)]
    return out
C_C = [a+b+c for a, b, c in zip(ajusta(C_B, [t-e for t, e in zip(s.CASOS['b']['t'], s.ENTRADAS['estufa_ab'])]), plano(s.cal_c, s.CAL), plano(s.acs_c, s.SOLAR))]

# ======================= SIMULACION cada 10 minutos =======================
def simula(kw, n, mods, casa, auto=None, tar=s.TARIFA, vac=True, reserva=RESERVA):
    """auto: None | 'noche' (7,4 kW desde las 00 h) | 'sol' (sigue el sobrante; si no alcanza, red)"""
    H = 1/6; pan = sol_kw(n); cap, amp_b, _ = BATS[mods]; piso = cap*max(1-DOD, reserva); soc = soc0 = cap*.6
    amp = min(amp_b, AMP_INV[kw]); pb = amp*VBAT/1000; id_ = vacio(kw)/1000 if vac else 0
    gen = auto_c = iny = rec = comp = cons = desc = perd = car = red_vac = sal = 0.0; deuda = 0.0; mi = [0.0]*12; me = [0.0]*12; ma = [0.0]*12; lleno = 0
    k = 0
    for dia, (m, _) in enumerate(MESDIA):
        deuda += AUTO_ANO/365 if auto else 0
        en_casa = (dia+4) % 7 in AUTO_EN_CASA
        noche = auto == 'noche' and deuda >= 24
        fuerza = auto == 'sol' and deuda >= 40
        for h in range(24):
            pv = pan[dia*24+h]/EF_INV                  # kW en corriente continua
            for _ in range(6):
                L = casa[k]; k += 1; pac = pv*EF_INV
                ev = 0.0
                if deuda > 0:
                    if noche or (fuerza and h < 7): ev = min(AUTO_KW, deuda/H)
                    elif auto == 'sol' and en_casa and 9 <= h < 19:
                        x = min(pac, kw)-L
                        if x >= 1.4: ev = min(AUTO_KW, x, deuda/H)
                    deuda -= ev*H
                L += ev; cons += L*H; ma[m] += L*H
                a = min(L, pac, kw); r = pv-a/EF_INV
                c = min(r, pb, (cap-soc)/(EF_CARGA*H)); soc += c*EF_CARGA*H; car += c*H; r = (r-c)*EF_INV
                x = min(r, kw-a); rec += (r-x)*H; iny += x*H; me[m] += x*H
                # vacío: con sol ya está en el rendimiento; de noche sale de la batería o de la red
                v = id_ if pac < .15 else 0.0; disp = max(0, soc-piso)/H
                bv = min(v, disp); disp -= bv; red = v-bv; perd += v*H; red_vac += red*H
                d = min(L-a, kw-a, (pb-bv)*EF_DESC if pb > bv else 0, disp*EF_DESC); soc -= (bv+d/EF_DESC)*H; sal += (bv+d/EF_DESC)*H
                red += L-a-d; comp += red*H; mi[m] += red*H; desc += d*H; gen += pac*H
                auto_c += (a+d)*H
    # balances: sol = directo + a batería + inyectado + recortado; consumo = propio + comprado; batería cierra
    assert abs(gen-(auto_c-desc+car*EF_INV+iny+rec)) < 1 and abs(cons-(auto_c+comp-red_vac)) < 1 and abs(soc-soc0-car*EF_CARGA+sal) < .01
    saldo = c1 = c0 = 0
    for m in range(12):
        c0 += ma[m]*tar['compra']; cu = mi[m]*tar['compra']; cr = me[m]*tar['venta']+saldo; u = min(cu, cr); saldo = cr-u; c1 += cu-u
    return dict(gen=gen, auto=auto_c, iny=iny, rec=rec, comp=comp, cons=cons, desc=desc, vacio=perd, ahorro=c0-c1+saldo, saldo=saldo, cuenta0=c0, cuenta1=c1)

# ======================= RESPALDO =======================
def horas_resp(kw, mods, w, desde=1.0):
    """horas sin sol, corte que parte a cualquier hora de junio-agosto: (mediana, peor 10 %). desde = carga al cortarse la luz"""
    k10 = cada10(w); ini, fin = 151*144, 243*144; E = BATS[mods][0]*(desde-(1-DOD)); R = []
    for st in range(ini, fin, 36):
        e = E; i = st
        while e > 0: e -= (min(k10[i % len(k10)], kw)/EF_DESC+vacio(kw)/1000)/6; i += 1
        R.append((i-st)/6)
    R.sort(); return R[len(R)//2], R[len(R)//10]
def aguanta(kw, n, mods, w, horas=72, desde=0.6):
    """% de cortes de 72 h que parten 18 h, junio-agosto de los 5 años reales, en que el respaldo no se apaga"""
    k10 = cada10(w); kh = [sum(k10[i:i+6])/6 for i in range(0, len(k10), 6)]; cap = BATS[mods][0]; piso = cap*(1-DOD); ok = tot = 0
    a = min(n, CABEN_AUTOS)*W_PANEL/1000; c = max(0, n-CABEN_AUTOS)*W_PANEL/1000
    for y in range(2021, 2026):
        se = [a*CR[0].get((y, m+1, d+1, h), 0)+c*CR[1].get((y, m+1, d+1, h), 0) for m in (5, 6, 7, 8) for d in range(s.DIAS[m]) for h in range(24)]
        for d in range(92):
            e = cap*desde; vivo = True
            for j in range(horas):
                i = d*24+18+j; g = se[i]/EF_INV; L = min(kw, kh[151*24+i]); g_ac = min(L, g*EF_INV)
                e += (g-g_ac/EF_INV)*EF_CARGA-(L-g_ac)/EF_DESC-(vacio(kw)/1000 if g < .15 else 0); e = min(e, cap)
                if e < piso: vivo = False; break
            tot += 1; ok += vivo
    return 100*ok/tot

# ======================= INFORME =======================
def picos(w, nombre):
    dias = sorted(max(w[i:i+1440]) for i in range(0, N, 1440)); o = sorted(w)
    print(f"{nombre:34} {sum(w)/60000:6.0f} kWh/año | máx. de un día normal {dias[182]/1000:4.1f} kW | 1 día de cada 20: {dias[346]/1000:4.1f} | peor minuto del año {o[-1]/1000:4.1f} | días al año con más de " +
          ' · '.join(f"{k} kW: {sum(x > k*1000 for x in dias)}" for k in (6, 8, 10, 12, 15)) + f" | horas sobre 6 kW {sum(x > 6000 for x in w)/60:.1f}")
f0 = lambda x: f'{x:,.0f}'.replace(',', '.')
if __name__ == '__main__':
    print('control: sol sobre autos', round(sum(SOL_A)), 'kWh/kWp (solar.py: 1424); techo casa', round(sum(SOL_C)), '; año de cada mes', ELEGIDO)
    print('control: consumo caso b', round(sum(C_B)/6), '; dibujada (con lavavajillas, splits, toalleros)', round(sum(C_X)/6), '; toda eléctrica', round(sum(C_C)/6))
    print('potencia de sol máxima por kWp: autos', round(max(SOL_A), 3), 'casa', round(max(SOL_C), 3), '| 10 paneles', round(max(sol_kw(10)), 2), '| 16:', round(max(sol_kw(16)), 2), '| 20:', round(max(sol_kw(20)), 2), 'kW')
    for n in PAN: print(f'  {n} paneles: horas al año sobre', {k: sum(x > k for x in sol_kw(n)) for k in (5, 6, 7, 8, 9, 10)})
    print('\n1. PICOS (minuto a minuto)')
    picos(RESP, 'Tablero de respaldo'); picos(CASA, 'Casa como está dibujada'); picos(CASA_B, 'Casa b (sin splits ni lavavaj.)')
    if SEMILLA != 7: sys.exit()
    inv_ = [a for i, a in enumerate(CASA) if 151 <= i//1440 < 243]; print('promedio jun-ago W: respaldo', round(sum(RESP[151*1440:243*1440])/(92*1440)), 'casa', round(sum(inv_)/len(inv_)))
    print('\n2. TABLA (reserva 30 %, tarifa sep-2026)')
    R = {}
    for esc, au in (('b', None), ('b+auto noche', 'noche'), ('b+auto sol', 'sol')):
        print(f'\n[{esc}]  inv pan bat | genera autoc. inyecta recorta compra vacío | ahorro/año | costo')
        for n in PAN:
            for m in BAT:
                if au and not (m == '4x5' or (n, m) in ((10, '2x5'), (16, '3x5'))): continue
                for kw in INV:
                    r = simula(kw, n, m, C_B, au); R[esc, kw, n, m] = r
                    print(f"  {kw:3} {n:3} {m:>4} | {f0(r['gen']):>6} {f0(r['auto']):>6} {f0(r['iny']):>6} {f0(r['rec']):>5} {f0(r['comp']):>6} {f0(r['vacio']):>4} | {f0(r['ahorro']/1000):>5} mil | {costo(kw, n, m)/1e6:5.1f} M")
    print('\n2b. QUE AGREGA CADA KW DE INVERSOR (10 paneles, 10 kWh)')
    a = R['b', 6, 10, '2x5']
    for kw in INV[1:]:
        r = R['b', kw, 10, '2x5']; q = simula(kw, 10, '2x5', C_B, vac=False); q0 = simula(6, 10, '2x5', C_B, vac=False)
        print(f"  6->{kw}: recorte evitado {a['rec']-r['rec']:.0f} kWh, ahorro {f0(r['ahorro']-a['ahorro'])} $/año (sin contar el vacío {f0(q['ahorro']-q0['ahorro'])}), costo +{(costo(kw, 10, '2x5')-costo(6, 10, '2x5'))/1e6:.2f} M")
    print('\n2c. HORAS DE RESPALDO EN INVIERNO SIN SOL (mediana; peor 10 %)')
    for m in ('2x5', '16', '4x5', '2x16'):
        for kw in (6, 8, 10, 15):
            print(f"  {m} kWh, {kw} kW: respaldo, llena", '%.0f;%.0f' % horas_resp(kw, m, RESP), '| respaldo, con 30 %', '%.0f;%.0f' % horas_resp(kw, m, RESP, .30), '| casa entera, llena', '%.0f;%.0f' % horas_resp(kw, m, CASA))
    print('  cortes de 72 h en invierno con sol real, partiendo a las 18 h con 60 %: % que aguanta el tablero de respaldo / la casa entera')
    for kw, n, m in ((6, 10, '2x5'), (6, 10, '16'), (8, 10, '16'), (8, 16, '16'), (8, 16, '2x16'), (10, 16, '4x5'), (15, 16, '4x5')): print(f"   {kw} kW {n} pan {m}: {aguanta(kw, n, m, RESP):.0f} % / {aguanta(kw, n, m, CASA):.0f} %")
    print('\n3. LIMITE DE POTENCIA DESDE LA BATERIA (sin sol, kW a 220 V)')
    for m, (e, am, _) in BATS.items():
        P = {kw: min(kw, min(am, AMP_INV[kw])*VBAT/1000*.955) for kw in INV}
        print(f"  {m:>4} ({am} A):", {k: round(v, 1) for k, v in P.items()}, '| minutos a tope', {k: round(e*DOD*.955/v*60) for k, v in P.items()})
    print('  un solo par de cables 4 AWG (100 A recomendados, 125 A máximo):', round(100*VBAT/1000*.955, 1), 'a', round(125*VBAT/1000*.955, 1), 'kW')
    print('  rendimiento batería->casa a baja carga:', {kw: {p: f"{p/(p/.955+vacio(kw))*100:.0f}%" for p in (100, 250, 500, 1000, 3000)} for kw in INV})
    print('  vacío W y kWh/año si nunca se apaga:', {kw: (vacio(kw), round(vacio(kw)*8.76)) for kw in INV})
    print('\n4. OPCIONES (reserva 30 %)')
    OPC = [('A', 6, 10, '2x5'), ('A bat. 16', 6, 10, '16'), ('A 16 pan.', 6, 16, '16'), ('M', 8, 10, '16'), ('M ampliada', 8, 16, '16'), ('M amp. 2 bat.', 8, 16, '2x16'), ('10 kW', 10, 16, '16'), ('F con 10 kW', 10, 16, '4x5'), ('F con 12 kW', 12, 16, '4x5'), ('F con 15 kW', 15, 16, '4x5')]
    T27 = s.TARIFA27
    for nom, kw, n, m in OPC:
        li = [simula(kw, n, m, C_B), simula(kw, n, m, C_B, 'noche'), simula(kw, n, m, C_B, 'sol'), simula(kw, n, m, C_C), simula(kw, n, m, C_C, 'sol'), simula(kw, n, m, C_X)]
        l27 = [simula(kw, n, m, C_B, tar=T27), simula(kw, n, m, C_B, 'sol', tar=T27)]
        print(f"  {nom:15} {kw:2} kW {n} pan {m:>4} costo {costo(kw, n, m)/1e6:5.1f} M | ahorro miles $/año: b {f0(li[0]['ahorro']/1e3)}, auto noche {f0(li[1]['ahorro']/1e3)}, auto sol {f0(li[2]['ahorro']/1e3)}, eléctrica {f0(li[3]['ahorro']/1e3)}, eléct.+auto sol {f0(li[4]['ahorro']/1e3)}, dibujada {f0(li[5]['ahorro']/1e3)} | 2027: b {f0(l27[0]['ahorro']/1e3)}, auto sol {f0(l27[1]['ahorro']/1e3)} | recorte b {li[0]['rec']:.0f}, compra auto noche {li[1]['comp']:.0f}, auto sol {li[2]['comp']:.0f}")
    print('\n   si el saldo a favor NO se paga en plata (solo descuenta la cuenta): ahorro miles $/año sin auto / auto con sol')
    for nom, kw, n, m in OPC: print(f"    {nom:14}", ' / '.join(f0((q['ahorro']-q['saldo'])/1e3) for q in (simula(kw, n, m, C_B), simula(kw, n, m, C_B, 'sol'))), '| de 2,38 x 1,13 m:', n, 'paneles =', round(n*2.382*1.134, 1), 'm2')
    print('\n   frente a A: cuánto más cuesta, cuánto más ahorra al año y en cuántos años se paga la diferencia')
    A0 = OPC[0]; S0 = {e: simula(*A0[1:], c, au)['ahorro'] for e, c, au in (('b', C_B, None), ('auto sol', C_B, 'sol'), ('eléct.+auto sol', C_C, 'sol'))}
    for nom, kw, n, m in OPC[1:]:
        dc = costo(kw, n, m)-costo(*A0[1:]); li = []
        for e, c, au in (('b', C_B, None), ('auto sol', C_B, 'sol'), ('eléct.+auto sol', C_C, 'sol')):
            da = simula(kw, n, m, c, au)['ahorro']-S0[e]; li.append(f"{e}: +{f0(da/1e3)} mil, {dc/da:.0f} años" if da > 0 else f'{e}: no se paga')
        print(f"    {nom:14} +{dc/1e6:.2f} M | "+' | '.join(li))
    print('\n   mismo inversor, sin vacío distinto: lo que aporta la potencia sola en 16 paneles, 20 kWh, eléctrica + auto sol')
    b0 = simula(6, 16, '4x5', C_C, 'sol', vac=False)['ahorro']
    print('  ', {kw: f0(simula(kw, 16, '4x5', C_C, 'sol', vac=False)['ahorro']-b0) for kw in INV})
    print('   sensibilidad reserva 10 % / 50 %: A', [f0(simula(6, 10, '2x5', C_B, reserva=x)['ahorro']) for x in (.1, .3, .5)], 'F10', [f0(simula(10, 16, '4x5', C_B, reserva=x)['ahorro']) for x in (.1, .3, .5)])
    print('   desde cuántos paneles se usa un inversor grande (toda eléctrica + auto con sol, 20 kWh): ahorro miles $/año y kWh recortados')
    for n in (16, 20, 25, 30): print(f'   {n} paneles ({n*W_PANEL/1000:.1f} kWp):', {kw: (f0(q['ahorro']/1e3), round(q['rec'])) for kw in INV for q in [simula(kw, n, '4x5', C_C, 'sol')]})
