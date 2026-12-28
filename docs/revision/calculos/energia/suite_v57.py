# Calor que pide la suite de la V57 y con qué conviene darlo. Correr desde esta carpeta: python3 -I suite_v57.py
# Usa el clima y el modelo horario de base_calc.py. Medidas: modelo/v57.json. Frente al oriente, costado (x = 0) al sur, cerro al poniente.
import io, contextlib, json
with contextlib.redirect_stdout(io.StringIO()): exec(open('base_calc.py').read())
m = json.load(open('../../../../modelo/v57.json'))
R = {z['id']: z['rects'] if 'rects' in z else [z['rect']] for z in m['recintos']}
piso = {k: sum((c-a)*(d-b) for a, b, c, d in R[k]) for k in ('dorm-1', 'paso-suite', 'vestidor', 'bano-suite')}
al, bajo = m['alturas'], m['cieloRaso']['bajo']
cielo = lambda y: al['techoAlto'] - al['pendiente']*y - al['espesorTecho'] - bajo   # dormitorio: cielo inclinado
def vidrio(pieza):
    r = {}
    for w in m['muros']:
        for v in w['vanos']:
            if v['tipo'] == 'ventana' and v['recinto'].split(',')[0] == pieza:
                r[w['ext']] = r.get(w['ext'], 0) + (v['a']-v['de'])*(v['dintel']-v['ante'])
    return r
a, b, c, d = R['dorm-1'][0]
hm = (cielo(b)+cielo(d))/2
vd = vidrio('Dormitorio principal'); vp, vv, vb = vidrio('Paso de la suite'), vidrio('Vestidor'), vidrio('Baño suite')
muroD = (c-a)*cielo(d) + (d-b)*hm - sum(vd.values()); volD = piso['dorm-1']*hm
h0 = al['cielo']
muroS = muroD + 1.32*h0 + 3.12*h0 + 1.64*h0 + 2.165*h0 - sum(vp.values()) - sum(vv.values()) - sum(vb.values())
pisoS = sum(piso.values()); volS = volD + (pisoS-piso['dorm-1'])*h0
vidS = sum(sum(x.values()) for x in (vd, vp, vv, vb))
print('piso', {k: round(v, 1) for k, v in piso.items()}, 'suite', round(pisoS, 1), 'm2')
print(f'dormitorio: alto {cielo(b):.2f} a {cielo(d):.2f} m, volumen {volD:.0f} m3, vidrio {sum(vd.values()):.1f} m2, muro {muroD:.1f} m2 | suite: volumen {volS:.0f}, vidrio {vidS:.1f}, muro {muroS:.1f}')
# U: muro del peor paño (panel de 114 sin lana), techo de 12 cm de lana bajo vigas de acero, termopanel corriente
UMU, UTE, UVI, UPI = UM['SIP 114 + YC'], .35, 2.8, Upiso(162, 54, .05/.038)
print(f'U muro {UMU:.2f}, techo {UTE}, vidrio {UVI}, piso {UPI:.2f}')
BTU = 3412
def perdida(muro, techo, vid, vol, te, ti=20, ach=.6):
    return (UMU*muro*1.05 + UTE*techo*1.05 + UVI*vid + .33*ach*vol)*(ti-te) + UPI*techo*(ti-10)
for n, g in (('dormitorio', (muroD, piso['dorm-1'], sum(vd.values()), volD)), ('suite entera', (muroS, pisoS, vidS, volS))):
    for te, ach in ((5, .6), (0, .6), (-3, .6), (-3, 1.2)):
        q = perdida(*g, te, ach=ach); print(f'  {n:13s} afuera {te:3d} °C, {ach} renovaciones/h: {q/1000:.2f} kW = {q/1000*BTU:,.0f} BTU/h')
print('24.000 BTU/h =', round(24000/BTU, 1), 'kW')
# Año completo con el clima (al clima se le resta 1 °C, como en el informe)
Te0 = Te[:]; Te[:] = [t-1 for t in Te]
o = {'N': ('N', 0), 'S': ('S', 0), 'E': ('E', 0), 'O': ('O', 35)}   # 'ext' del modelo no es el norte real
real = {'S': 'E', 'O': 'S', 'N': 'O', 'E': 'N'}
def vent(*vs): return [(*o[real[e]], x, .8) for v in vs for e, x in v.items()]
def zona(n, muro, p, vol, vs): return Z(n, p, muro, p, 4, vs, 0, vol)
casos = {'dormitorio': zona('d', muroD, piso['dorm-1'], volD, vent(vd)), 'suite entera': zona('s', muroS, pisoS, volS, vent(vd, vp, vv, vb))}
res = {}
print('mínima del clima usado: %.1f °C' % min(Te))
for n, z in casos.items():
    for et, sd, sn in (('20 de día y 18 de noche', 20, 18), ('20 todo el día', 20, 20)):
        _, Q = sim(z, UMU, UTE, UPI, Uw=UVI, g=.7, ach=.6, setd=sd, setn=sn)
        noche = [sum(Q[i:i+8])/1000 for i in range(N-8) if hora[i] == 22]
        jul = [sum(Q[i:i+8])/1000 for i in range(N-8) if hora[i] == 22 and mes[i] == 7]
        tot = sum(Q)/1000/5; res[n, et] = (tot, max(noche), sum(jul)/len(jul), max(Q)/1000)
        print(f'  {n:13s} {et:24s} año {tot:5.0f} kWh de calor · hora peor {max(Q)/1000:.1f} kW · 8 h de noche: julio {sum(jul)/len(jul):.1f}, la peor {max(noche):.1f} kWh')
# Con qué: tarifa Edecsa dic-2026 con IVA (informe-energia.md) y pellet Easy
LUZ, SACO = 276, 4990
cop, ren, kwhkg, kg = 3.0, .87, 4.9, 15   # COP 3,0: el de la ficha es 3,61 con 7 °C afuera (Midea 9.000 BTU) y baja con el frío
print(f'costo por kWh de calor: split ${LUZ/cop:.0f} (${LUZ/3.5:.0f} con COP 3,5), eléctrica ${LUZ}, pellet ${SACO/(kg*kwhkg*ren):.0f} (saco de {kg} kg)')
for z in casos:
    tot, peor, julio, pico = res[z, '20 de día y 18 de noche']
    print(f'{z}: al año split ${tot*LUZ/cop:,.0f}, eléctrica ${tot*LUZ:,.0f}, pellet ${tot*SACO/(kg*kwhkg*ren):,.0f}')
    print(f'  luz en 8 h de noche: split {julio/cop:.1f} kWh en julio y {peor/cop:.1f} la peor; eléctrica {julio:.1f} y {peor:.1f}. Hora peor: split {pico/cop:.1f} kW, eléctrica {pico:.1f} kW')
# De dónde pueden salir las dos baterías de Franklin (supuesto): 24.000 BTU a fondo las 8 horas
print(f'24.000 BTU a fondo 8 h: {24000/BTU/cop*8:.0f} kWh')
# Lo que entrega un equipo con frío: tabla del Bosch Climate 5000 de 12.000 BTU, 20 °C adentro (ficha ene-2026, a su máximo)
BOSCH = {8.3: (15442, 1.28), 7: (14786, 1.32), 0: (12362, 1.40), -2.8: (11600, 1.33)}
for te, (b, w) in BOSCH.items(): print(f'Bosch 12.000 a {te} °C: {b/BTU:.1f} kW con {w} kW de luz, COP {b/BTU/w:.1f}')
f = BOSCH[-2.8][0]/BOSCH[7][0]
for btu, kw in ((9000, 2.67), (12000, 12000/BTU)): print(f'equipo de {btu}: {kw:.2f} kW a 7 °C, {kw*f:.1f} kW a -3 °C (misma baja que el Bosch)')
print('peor noche con COP 2,6: dormitorio %.1f kWh, suite %.1f kWh' % (res['dormitorio', '20 de día y 18 de noche'][1]/2.6, res['suite entera', '20 de día y 18 de noche'][1]/2.6))
