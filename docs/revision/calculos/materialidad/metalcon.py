# ¿Alcanza el Metalcon en esta casa, con vigas de fierro en el living (Franklin, 28-dic)? Prueba rápida, no un cálculo firmado. Uso: python3 docs/revision/calculos/materialidad/metalcon.py > …/metalcon.txt
# Capacidades: Manual de Diseño Metalcon, Cintac 2012 (p. 28 a 41). OSB de 11,1 mm por una cara, sismo: 417 kgf/m con tornillo cada 150 mm; más juntos, la tabla de EE. UU. de la que sale (700, 915, 1.275 lb/pie, dividido por 2,5).
# Un pedazo de muro cuenta solo si su alto no pasa de 2 veces su ancho (Cintac, 1.5.2.1). R 2: la tabla 5.1 de la NCh433 no nombra el acero liviano y cae en la última fila; 5.7.2, si hay sistemas mezclados manda el R menor.
import json, pathlib
m = json.load(open(pathlib.Path(__file__).parents[4] / 'modelo/v58.json')); Q = m['estructuraMadera']
alto = lambda y: m['alturas']['techoAlto'] - m['alturas']['pendiente'] * y - m['alturas']['espesorTecho']
CAP = {150: 4.09, 100: 5.34, 75: 7.44}; PESO = dict(techo=40.6, vigas=18, tab=36.7, cer=7.7, ext=43.4); C = .468; V = C * sum(PESO.values())
L = {'x': {}, 'y': {}}; fuera = {}
for w in m['muros']:
    if not (w.get('ext') or w['id'] in Q['muros']) or w['id'] in Q['sinPlaca']: continue
    (x0, y0), (x1, y1) = w['de'], w['a']; h = y0 == y1; a, b = (x0, x1) if h else (y0, y1); d = y0 if h else x0; p = a; e = 'x' if h else 'y'; L[e].setdefault(d, [])
    for i, f in sorted({(v['de'], v['a']) for v in w.get('vanos', [])}) + [(b, b)]:
        H = alto(d if h else (p + i) / 2)
        if i - p > .3: (L[e][d] if H <= 2 * (i - p) else fuera.setdefault((e, d), [])).append((p, i, H))
        p = max(p, f)
print(f'Peso {sum(PESO.values()):.0f} kN. Sismo con R 2: {V:.0f} kN por lado; con acero y cruces (R 3), {V * 2 / 3:.0f}; con madera (R 5,5), {.208 * sum(PESO.values()):.0f}')
K = {e: {d: sum(t[1] - t[0] for t in q) for d, q in L[e].items()} for e in L}; cr = {e: sum(d * k for d, k in K[e].items()) / sum(K[e].values()) for e in K}
J = sum(k * (d - cr[e]) ** 2 for e in K for d, k in K[e].items()); centro = {'x': 4.35, 'y': 8.55}; largo = {'x': 9, 'y': 18}
print('Con el techo trabajando como una tapa rígida (placa atornillada y cruces en el living):')
for e in K:
    T = V * (abs(centro[e] - cr[e]) + .1 * largo[e])
    for d in sorted(K[e]):
        k = K[e][d]; no = ', '.join(f'{b - a:.2f}' for a, b, _ in fuera.get((e, d), []))
        if not k: print(f'  {e} {d:5.2f}: ningún pedazo cuenta (miden {no} m y piden {alto(d) / 2 if e == "x" else 1.5:.2f})'); continue
        v = (V * k / sum(K[e].values()) + T * k * abs(d - cr[e]) / J) / k; s = next(((c, s) for c in (1, 2) for s in CAP if v <= c * CAP[s]), None)
        print(f'  {e} {d:5.2f}: cuentan {k:4.2f} m, {v:4.1f} kN/m, ' + (f'placa por {s[0]} cara{"s" * (s[0] > 1)}, tornillo cada {s[1]} mm' if s else 'NO alcanza') + (f' | no cuentan {no} m' if no else ''))
print('Sin esa tapa, cada muro carga con lo suyo y el frente (y 9) no tiene con qué: le tocan', f"{C * ((sum(PESO.values()) - PESO['ext']) / 9 * 2.26 + PESO['ext'] / 54 * (2 * 2.26 + 18)):.0f} kN")
q = 110; print(f'\nVigas de techo, {q} kgf/m² (peso 37 + sobrecarga 73), tablas de las p. 40 y 41, límite L/300')
for n, luz, qt, qd in [('C 150 × 1,0 cada 40 cm, dormitorios', 4.36, 175, 124), ('C 150 × 0,85 cada 40 cm, dormitorios', 4.36, 140, 106), ('C 200 × 1,6 cada 60 cm, dormitorios', 4.36, 290, 257), ('C 150 × 0,85 cada 60 cm, lado del cerro', 3.0, 201, 223)]: print(f'  {n:42s} {luz:.2f} m: aguanta {min(qt, qd)} kgf/m²', 'sí' if min(qt, qd) >= q else 'NO')
print('Pie derecho del frente, 3,79 m, viento 74 kgf/m² (p. 33, a 70): 90 × 0,85 cada 40 cm llega a 3,86 m con h/200 y a 3,37 con h/300 → cada 30 cm, o perfil de 100 mm. Los demás, cada 40.')
