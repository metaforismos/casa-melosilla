# Aire que cruza la casa rectangular (V29) según qué hojas se abren. Mismas fórmulas y supuestos que calc2.py:
# proyectante abierta 25 cm, viento de día 1,7 m/s (un tercio del de la zona, por el cerro), de noche 0,4 m/s, 5 °C de diferencia. Meta: 6 renovaciones por hora.
import math
ser = lambda *a: 1/math.sqrt(sum(1/x**2 for x in a))
viento = lambda A, V, dc=.3: .6*A*V*math.sqrt(dc)*3600
sola = lambda A, H, dT=5: .6*A/3*math.sqrt(9.81*H*dT/295)*3600
hoja = lambda w, h, a=.25: a*(w+h)
DIA, NOCHE = 1.7, .4
v = dict(living=19.1*2.61+45.7*3.14, principal=17.44*3.22, dormitorio=13.95*2.55)
# V30: en los dormitorios la hoja abatible mide 0,70 x 1,40; abierta solo 25 cm ventila casi igual que la proyectante y abierta entera, el doble.
abatible, entera = hoja(.7, 1.4), .7*1.4
cuarto, cocina, logia, bs, b2 = hoja(.6, 1.4), hoja(.9, 1.1), hoja(.6, 1.1), hoja(1.2, .7), hoja(1.2, .6)
print('hoja 0,60 x 1,40 abierta 25 cm: %.2f m2' % cuarto)
for n, frente in (('una hoja al frente', cuarto), ('dos hojas al frente', 2*cuarto), ('tres hojas al frente', 3*cuarto)):
    print(f'living, {n}: de día {viento(ser(cocina+logia, frente), DIA)/v["living"]:.1f} con la logia abierta, {viento(ser(cocina, frente), DIA)/v["living"]:.1f} con la logia cerrada; de noche {viento(ser(cocina+logia, frente), NOCHE)/v["living"]:.1f} por viento y {(sola(frente, 1.4)+sola(cocina+logia, 1.1))/v["living"]:.1f} por temperatura')
for n in (1, 2):
    print(f'dormitorio principal, {n} hoja(s): cerrado {sola(n*cuarto, 1.4)/v["principal"]:.1f}; cruzando al baño {viento(ser(n*cuarto, bs, 1.9), DIA)/v["principal"]:.1f}')
print(f'dormitorios 2 y 3, una hoja: cerrado {sola(cuarto, 1.4)/v["dormitorio"]:.1f}; puerta abierta, cruzando al estudio y al baño {viento(ser(cuarto, (cuarto+b2)/2, 1.9), DIA)/v["dormitorio"]:.1f} cada uno')
for n, A in (('25 cm', abatible), ('entera', entera)):
    print(f'V30, abatible abierta {n}: dormitorios 2 y 3, cerrado {sola(A, 1.4)/v["dormitorio"]:.1f} y puerta abierta {viento(ser(A, (cuarto+b2)/2, 1.9), DIA)/v["dormitorio"]:.1f}; principal con su proyectante de 0,70, cerrado {(sola(A, 1.4)+sola(abatible, 1.4))/v["principal"]:.1f} y cruzando al baño {viento(ser(A+abatible, bs, 1.9), DIA)/v["principal"]:.1f}')
# Salida: con marco de 6 cm por lado y 5 cm de hoja abierta en la bisagra. Referencia: IRC R310 de EE. UU., 0,51 m de ancho, 0,61 de alto y 0,53 m2.
for w in (.6, .7): print(f'paso libre de una hoja de {w:.2f} x 1,40: {w-.17:.2f} x {1.4-.12:.2f} m = {(w-.17)*(1.4-.12):.2f} m2')
# V32: la hoja de la cocina baja a 0,90 x 0,80 y la del baño 2 pasa a 0,60 x 0,90.
c32, b32 = hoja(.9, .8), hoja(.6, .9)
print(f'V32, living con dos hojas al frente: de día {viento(ser(c32+logia, 2*cuarto), DIA)/v["living"]:.1f} con la logia abierta y {viento(ser(c32, 2*cuarto), DIA)/v["living"]:.1f} cerrada; dormitorios de Alicia y 3 con la puerta abierta {viento(ser(abatible, (cuarto+b32)/2, 1.9), DIA)/v["dormitorio"]:.1f}')
# V51: el espacio común baja a 7,20 m y la hoja de la cocina mide 0,60 x 0,80. Las dos del frente siguen iguales.
v51, c51 = 15.97*2.61+39.99*3.14, hoja(.6, .8)
print(f'V51, living con dos hojas al frente: de día {viento(ser(c51+logia, 2*cuarto), DIA)/v51:.1f} con la logia abierta y {viento(ser(c51, 2*cuarto), DIA)/v51:.1f} cerrada')
# V54: la hoja de la logia mide 0,50 x 1,10.
l54 = hoja(.5, 1.1)
print(f'V54, living con dos hojas al frente: de día {viento(ser(c51+l54, 2*cuarto), DIA)/v51:.1f} con la logia abierta y {viento(ser(c51, 2*cuarto), DIA)/v51:.1f} cerrada')
