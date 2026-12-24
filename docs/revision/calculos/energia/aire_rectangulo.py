# Aire que cruza la casa rectangular (V29) según qué hojas se abren. Mismas fórmulas y supuestos que calc2.py:
# proyectante abierta 25 cm, viento de día 1,7 m/s (un tercio del de la zona, por el cerro), de noche 0,4 m/s, 5 °C de diferencia. Meta: 6 renovaciones por hora.
import math
ser = lambda *a: 1/math.sqrt(sum(1/x**2 for x in a))
viento = lambda A, V, dc=.3: .6*A*V*math.sqrt(dc)*3600
sola = lambda A, H, dT=5: .6*A/3*math.sqrt(9.81*H*dT/295)*3600
hoja = lambda w, h, a=.25: a*(w+h)
DIA, NOCHE = 1.7, .4
v = dict(living=19.1*2.61+45.7*3.14, principal=17.44*3.22, dormitorio=13.95*2.55)
cuarto, cocina, logia, bs, b2 = hoja(.6, 1.4), hoja(.9, 1.1), hoja(.6, 1.1), hoja(1.2, .7), hoja(1.2, .6)
print('hoja 0,60 x 1,40 abierta 25 cm: %.2f m2' % cuarto)
for n, frente in (('una hoja al frente', cuarto), ('dos hojas al frente', 2*cuarto), ('tres hojas al frente', 3*cuarto)):
    print(f'living, {n}: de día {viento(ser(cocina+logia, frente), DIA)/v["living"]:.1f} con la logia abierta, {viento(ser(cocina, frente), DIA)/v["living"]:.1f} con la logia cerrada; de noche {viento(ser(cocina+logia, frente), NOCHE)/v["living"]:.1f} por viento y {(sola(frente, 1.4)+sola(cocina+logia, 1.1))/v["living"]:.1f} por temperatura')
for n in (1, 2):
    print(f'dormitorio principal, {n} hoja(s): cerrado {sola(n*cuarto, 1.4)/v["principal"]:.1f}; cruzando al baño {viento(ser(n*cuarto, bs, 1.9), DIA)/v["principal"]:.1f}')
print(f'dormitorios 2 y 3, una hoja: cerrado {sola(cuarto, 1.4)/v["dormitorio"]:.1f}; puerta abierta, cruzando al estudio y al baño {viento(ser(cuarto, (cuarto+b2)/2, 1.9), DIA)/v["dormitorio"]:.1f} cada uno')
