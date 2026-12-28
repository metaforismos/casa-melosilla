# ¿Sirven 6 baterías para calefaccionar los dormitorios y usar la red solo de respaldo? (idea de Franklin, 27-dic-2026)
# Sol y consumo: dimension.py. Calor de cada pieza: calor_dormitorios.json, que escribe ../energia/dormitorios_v57.py. Correr: python3 -I seis_baterias.py
import inspect, json, os, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
import dimension as d
COP = 3.0
calor = json.load(open(os.path.join(AQUI, 'calor_dormitorios.json')))      # kW de calor promedio [mes][hora] por pieza
# la misma simulación, pero que además entregue lo de cada mes y las horas con batería llena o en el piso
fuente = inspect.getsource(d.simula).replace('return dict(', 'return dict(mi=mi, ma=ma, me=me, ')
exec(fuente, d.__dict__)
d.BATS.update({'2x5': (10.24, 200, 0), '4x5': (20.48, 400, 0), '6x5': (30.72, 600, 0)})        # '16' es una sola de 16 kWh
sin = d.cada10([a-b for a, b in zip(d.CASA, d.G['splits'])])                # casa dibujada, sin los aires supuestos de antes
luz = [[sum(calor[p][m][h] for p in calor)/COP for h in range(24)] for m in range(12)]
aire = [luz[m][h] for m, _ in d.MESDIA for h in range(24) for _ in range(6)]
casa = [a+b for a, b in zip(sin, aire)]
dias, meses = d.s.DIAS, 'E F M A M J J A S O N D'.split()
def mensual(k10):
    out, i = [], 0
    for n in dias: out.append(sum(k10[i:i+n*144])/6/n); i += n*144
    return out
ca, ai = mensual(casa), mensual(aire)
print('kWh al día   ', ' '.join(f'{x:>5}' for x in meses))
print('casa entera  ', ' '.join(f'{x:5.1f}' for x in ca)); print('  solo aires ', ' '.join(f'{x:5.1f}' for x in ai))
for n in (10, 16):
    p, i, o = d.sol_kw(n), 0, []
    for q in dias: o.append(sum(p[i:i+q*24])/q); i += q*24
    print(f'sol {n} paneles', ' '.join(f'{x:5.1f}' for x in o))
print(f'consumo al año {sum(casa)/6:.0f} kWh, de aires {sum(aire)/6:.0f}')
INV = (5, 6, 7)
print('\npaneles, baterías, reserva | propio al año | propio jun-ago | compra jun-ago | ahorro al año')
R = {}
for n in (10, 16):
    for b in ('2x5', '16', '4x5', '6x5'):
        for res in (.30, .10):
            r = d.simula(10, n, b, casa, reserva=res); R[n, b, res] = r
            pr = 1-r['comp']/r['cons']; inv = 1-sum(r['mi'][m] for m in INV)/sum(r['ma'][m] for m in INV)
            print(f"  {n} {b} {res:.0%} | {pr:4.0%} | {inv:4.0%} | {sum(r['mi'][m] for m in INV):5.0f} kWh | ${r['ahorro']:,.0f}")
print('\nqué agrega pasar de 2 a 6 baterías (reserva 30 %) y en cuánto se paga')
for n in (10, 16):
    a, b = R[n, '2x5', .30], R[n, '6x5', .30]; dif = b['ahorro']-a['ahorro']
    for nom, precio in (('Dyness DL5.0C', 950000), ('Pylontech Fidus', 1099990)): print(f"  {n} paneles, {nom}: +${4*precio:,.0f}, ahorra ${dif:,.0f} más al año -> {4*precio/dif:.0f} años")
a, b, c, e = R[10, '2x5', .30], R[16, '2x5', .30], R[16, '16', .30], R[16, '6x5', .30]; seis = 6*(d.P_PANEL+d.P_PANEL_EXTRA)
print(f"  6 paneles más con 2 baterías: ${seis:,.0f}, ahorra ${b['ahorro']-a['ahorro']:,.0f} más al año -> {seis/(b['ahorro']-a['ahorro']):.1f} años; si no pagan el saldo, ${(b['ahorro']-b['saldo'])-(a['ahorro']-a['saldo']):,.0f}")
print(f"  16 paneles: de una de 16 kWh a seis de 5, ahorra ${e['ahorro']-c['ahorro']:,.0f} más al año")
# De noche, los aires: cuánto gastan entre 22 y 6 h en julio y en junio-agosto
noche = lambda m, ps: sum(calor[p][m][h] for p in ps for h in (22, 23, 0, 1, 2, 3, 4, 5))/COP
print('  aires de 22 a 6 h, julio promedio: suite %.1f kWh, los tres %.1f; el día entero, %.1f y %.1f' % (noche(6, ['suite']), noche(6, calor), sum(calor['suite'][6])/COP, sum(sum(calor[p][6]) for p in calor)/COP))
# Corte de luz en invierno, de noche y sin sol: cuánto dura la batería con lo básico y los aires de los dormitorios
resp = d.RESP
aireMin = [x*1000 for x in aire for _ in range(10)]
suite = [calor['suite'][m][h]/COP*1000 for m, _ in d.MESDIA for h in range(24) for _ in range(60)]
for b in ('2x5', '16', '4x5', '6x5'):
    print(f"  corte sin sol, {b} llenas: lo básico {d.horas_resp(10, b, resp)[0]:.0f} h; más el aire de la suite {d.horas_resp(10, b, [x+y for x, y in zip(resp, suite)])[0]:.0f} h; más los tres aires {d.horas_resp(10, b, [x+y for x, y in zip(resp, aireMin)])[0]:.0f} h")
