from comun import *
e = base(); M = Marco(e)
for q in (0.24, 0.35):
    l = pesos(e, q); zonas = {}
    for z, x, y, w in l:
        a = zonas.setdefault(z, [0, 0, 0]); a[0] += w; a[1] += w * x; a[2] += w * y
    print(f'\nTecho {q} kN/m²')
    for z, (w, a, b) in zonas.items(): print(f'  {z:14s} {w:6.1f} kN   centro x {a/w:5.2f}  y {b/w:5.2f}')
    P = sum(v[0] for v in zonas.values()); print(f'  TOTAL          {P:6.1f} kN   centro x {sum(v[1] for v in zonas.values())/P:5.2f}  y {sum(v[2] for v in zonas.values())/P:5.2f}   Q suelo E {C_E*P:.1f} kN · suelo C {C_C*P:.1f} kN')
    W = a_nudos(M, l); print('  repartido a nudos:', [round(v, 2) for v in centro(M, W)])
# por franja
l = pesos(e)
print('\nPor franja (kN):')
for n, f in (('cerro  y 0–3,16', lambda x, y: y <= 3.16), ('pasillo 3,16–4,48', lambda x, y: 3.16 < y < 4.48), ('frente y 4,48–9', lambda x, y: y >= 4.48), ('poniente x 0–10,8', lambda x, y: x <= 10.8), ('living/cocina x 10,8–18', lambda x, y: x > 10.8)):
    print(f'  {n:26s} {sum(w for _, x, y, w in l if f(x, y)):6.1f}')
# muros enteros: lectura literal de «peso total sobre el nivel basal»
tot = 0.24 * 18.2 * 9.2 + e['aceroTotalKg'] * 9.81e-3 + sum(m['pesoTotal'] for m in e['muros']) + 2 * sum(w for z, *_, w in l if z == 'cerámica')
print(f'\nPeso entero sobre el radier (muros y pilares completos): {tot:.0f} kN → Q {C_E*tot:.0f} kN')
hand = 0.24 * 167.44; print('A mano: techo 0,24 × 18,2 × 9,2 =', round(hand, 1), '| muros exteriores enteros', round(sum(m['pesoTotal'] for m in e['muros'] if m['exterior']), 1), '| tabiques enteros', round(sum(m['pesoTotal'] for m in e['muros'] if not m['exterior']), 1))
