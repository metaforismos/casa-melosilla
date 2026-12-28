# Calor promedio por mes y hora de la suite, la pieza de Alicia y el dormitorio 3 (V57), para simular los aires con el sistema solar.
# Mismos supuestos que suite_v57.py: 20 °C de 7 a 23 h y 18 de noche, 0,6 renovaciones por hora, clima menos 1 °C. Correr desde esta carpeta: python3 -I dormitorios_v57.py
import io, contextlib, json
with contextlib.redirect_stdout(io.StringIO()): exec(open('suite_v57.py').read())
def pieza(id_, nombre):
    x0, y0, x1, y1 = R[id_][0]; p = piso[id_] = (x1-x0)*(y1-y0); v = vidrio(nombre)
    return zona(id_, (x1-x0)*h0-sum(v.values()), p, p*h0, vent(v))        # solo el muro del frente da afuera
casos = {'suite': casos['suite entera'], 'alicia': pieza('dorm-2', 'Dormitorio Alicia'), 'dormitorio 3': pieza('dorm-3', 'Dormitorio 3')}
sale = {}
for n, z in casos.items():
    _, Q = sim(z, UMU, UTE, UPI, Uw=UVI, g=.7, ach=.6, setd=20, setn=18)
    t = [[0]*24 for _ in range(12)]; c = [[0]*24 for _ in range(12)]
    for i in range(N): t[mes[i]-1][hora[i]] += Q[i]/1000; c[mes[i]-1][hora[i]] += 1
    sale[n] = [[round(a/b, 4) for a, b in zip(x, y)] for x, y in zip(t, c)]
    print(f'{n}: {sum(Q)/1000/5:.0f} kWh de calor al año, hora peor {max(Q)/1000:.1f} kW')
json.dump(sale, open('../fotovoltaico/calor_dormitorios.json', 'w'))
