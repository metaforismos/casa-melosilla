# Cómo se armó modelo/v60.json desde la V59, con cambios de texto para conservar el formato. Con una letra (a, b o c) escribe modelo/v60<letra>.json, una alternativa de fachada para comparar: borrarla después.
# Uso: python3 docs/revision/v60/alternativas.py [a|b|c]   ·   Sin letra reescribe la V60: no correrlo si el modelo ya se editó a mano.
import sys, json, re
alt = sys.argv[1] if len(sys.argv) > 1 else ''
import os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../modelo/')
s = open(R + 'v59.json').read()
def c(a, b, n=1):
    global s
    assert s.count(a) == n, (a, s.count(a))
    s = s.replace(a, b)
c('"id": "v59"', '"id": "v60%s"' % alt); c('"nombre": "V59"', '"nombre": "V60%s"' % (' · alternativa ' + alt.upper() if alt else '')); c('"fecha": "2026-12-28"', '"fecha": "2026-12-31"')
i = s.index('  "resumen": '); j = s.index('\n', i)
s = s[:i] + '  "resumen": "La V59 con la fachada afinada (brief de Andrés, 31-dic, y ocho revisiones): las hiladas del siding calzan con antepechos y dinteles, los vidrios altos bajan a esas líneas, cada vano lleva forro negro hasta el vidrio, hay esquineros y cortagotera, y la entrada se marca con un paño de madera y una banca. La piscina se aleja 2 m, el muro de los autos baja a 2,20 m y el agua del cerro se ataja más arriba. No cambian la planta, la estructura ni el techo.",' + s[j:]
forro = {'': '{ "material": "lata", "grueso": 0.004 }', 'a': '{ "material": "lata", "grueso": 0.004 }', 'b': '{ "material": "madera", "grueso": 0.02, "muros": ["frente","autos"] }', 'c': '{ "material": "lata", "grueso": 0.004, "sale": 0.03, "cara": 0.04 }'}[alt]
entrada = '' if alt in ('a', 'c') else '\n  "entrada": { "muro": "autos", "pano": [4.92,6.28,2.2], "grueso": 0.02, "banca": [5.02,6.18,0.4,0.45,0.05], "nombre": "Paño de madera y banca" },'
c('  "revestimiento": "pizarra",', '  "revestimiento": "pizarra",\n  "piel": { "desde": 0.8, "hasta": 2.2, "hiladas": 9, "bajo": 1, "largo": 3.6, "traba": 3, "libre": 0.4, "esquinero": 0.035, "corona": { "baja": 0.04, "sale": 0.025 } },\n  "forro": ' + forro + ',' + entrada)
c('"ante": 2.6, "dintel": 3.34', '"ante": 2.667, "dintel": 3.289', 3); c('"ante": 2.6, "dintel": 3.06', '"ante": 2.667, "dintel": 3.06')
pass
c('"base": 0.05, "alto": 2.31, "nombre": "Muro de madera"', '"base": 0.05, "alto": 2.2, "oscuro": true, "nombre": "Muro de madera"')
c('"rect": [22.99,0.02,24.05,2.48], "alto": 2.31', '"rect": [22.99,0.02,24.05,2.48], "alto": 2.2'); c('"rect": [23.97,0.02,27.1,1.04], "alto": 2.31', '"rect": [23.97,0.02,27.1,1.04], "alto": 2.2')
c('"de": [19.6,17.0,1.25], "a": [13.2,11.6,0.8], "fov": 66, "ancho": 78, "texto": "La piscina va al centro del living comedor, en medio del pasto. Medida de propuesta: 7 × 3 m."', '"de": [20.4,19.6,1.35], "a": [13.4,13.6,0.8], "fov": 66, "ancho": 78, "texto": "La piscina va al centro del living comedor, en medio del pasto y a 4,70 m de la casa. Medida de propuesta: 7 × 3 m."')
c('"piscina": { "rect": [10.9,11.8,17.9,14.8]', '"piscina": { "rect": [10.9,13.8,17.9,16.8]')
c('"esp": 0.12, "alto": 2.1, "vanos": [] }', '"esp": 0.12, "alto": 2.16, "vanos": [] }'); c('{ "id": "t-d2-d3", "de": [8,4.48], "a": [8,9], "esp": 0.12, "vanos": [] }', '{ "id": "t-d2-d3", "de": [8,4.48], "a": [8,9], "esp": 0.12, "alto": "techo", "vanos": [] }')
c('"terreno": { "pendiente": 0.35, "inicio": 9.6, "corte": 1, "piso": 0.25 }', '"terreno": { "pendiente": 0.35, "inicio": 9.6, "corte": 1, "piso": 0.25, "estimado": { "de": 0.24, "a": 0.49 } }')
m = json.loads(s); L = m['lluvia']
print(json.dumps(L['dren']), json.dumps(L['corona']), json.dumps(L['pozos']))
sep = lambda o: json.dumps(o, separators=(',', ':'))
i = s.index('"dren": '); j = s.index('"cerrado"', i)
dren = [L['dren'][0][:-1] + [[3, 14.5]], L['dren'][1]]
s = s[:i] + '"dren": ' + sep(dren) + ', ' + s[j:]
i = s.index('"corona": ', s.index('"lluvia"')); j = s.index('}', i)
s = s[:i] + '"corona": [[-4.6,2.6],[-4.6,-6.6],[34,-6.6],[34,2.6]], "pozos": ' + sep([[3, 14.5], L['pozos'][1]]) + ' ' + s[j:]
nuevos = [
 'Siding (V60): 15,6 cm a la vista, para que nueve hiladas llenen justo de 0,80 a 2,20 m; con tabla de 19 cm quedan 3,4 cm de traslapo. Falta confirmar en la ficha de Volcan que ese traslapo sirve. Tablas cortadas a 3,60 m para unir sobre un listón, uniones trabadas a tercios y ninguna a menos de 40 cm de un vano. Los antepechos de 1,10 a 1,50 m del cerro y los costados no calzan con hilada: ahí la tabla se rebaja',
 'Vidrios altos del frente (V60): bajan de 2,60–3,34 a 2,667–3,289 m para caer en hilada: 12 cm menos de alto. El calculista confirma el dintel',
 'Forro de vanos (V60): lata negra de 0,4 mm por los cuatro lados, del vidrio al plomo del siding (10 cm de fondo). Es la misma partida de forros que ya estaba en la lista; el detalle lo confirma el hojalatero',
 'Entrada (V60): paño de pino de 1,36 × 2,20 m entre la puerta y la ventana del comedor, con una banca de 1,16 m. Medidas de propuesta',
 'Piscina (V60): 2 m más lejos de la casa, a 4,70 m del muro. Sigue siendo propuesta: falta lugar para bomba y filtro, desagüe y cubierta',
 'Zanja de coronación (V60): sobre la cresta del corte, 57 m. Pozo 1 a más de 5 m de la casa y fuera de la copa del árbol gris. Los dos lugares se fijan con la topografía y un ensayo de infiltración',
 'Pendiente del cerro: 35 % es una estimación sin topografía; lo leído va de 24 a 49 %. El relleno del cauce y la excavación no están validados por ningún profesional']
i = s.index('  "supuestos": ['); j = s.index('\n  ],', i)
s = s[:j] + ''.join(',\n    ' + json.dumps(x, ensure_ascii=False) for x in nuevos) + s[j:]
json.loads(s)
open(R + 'v60%s.json' % alt, 'w').write(s)
print('v60' + alt, 'listo')
