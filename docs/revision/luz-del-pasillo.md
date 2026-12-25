# Ventanas altas en los dormitorios y ventana interior al pasillo

Idea de Andrés (24-dic-2026) sobre la V31. La revisaron tres agentes de IA con rol de arquitecto (luz natural, vivienda e interiores, obra), por separado y sin saber qué pensaba el resto. **Andrés todavía no decide.**

## En qué coinciden los tres
1. **Ventana interior: no.** Al pasillo casi solo le llega rebote: para que entre luz directa del cielo tendría que venir de menos de 13° de altura, y ahí hay bosque. A cambio, la luz y el ruido del pasillo entran a la pieza de quien duerme.
2. **Una lucarna fija en el pasillo rinde más** y no toca los dormitorios.
3. Con el cielo del pasillo a 2,55 m y los clósets a 2,30 m, la ventana interior no cabe: habría que subir también el cielo del pasillo.

## En qué no
**Ventanas altas en los dormitorios 2 y 3:** luz e interiores las harían (2,40 × 0,74 m, fijas, a plomo con las de abajo, cielo inclinado y tabiques hasta el techo). Obra no: sobre esas piezas está la única banda maciza del frente (7,75 × 1,58 m) y teme por el sismo. Lo resuelve un calculista, no una opinión.

## Números
Porcentaje de la luz de afuera que llega, con cielo nublado y puertas cerradas. Dos cálculos aparte, con supuestos distintos: el orden es el mismo, los valores no.

| | Arquitecto de luz | Cálculo de Claude |
|---|---|---|
| Pasillo, promedio, hoy | 0,14 | 0,3 |
| Con la idea | 0,17 | 0,4 |
| Con una lucarna de 0,60 × 0,90 m (0,55 × 1,00 en el de Claude) | 0,80 | 1,8 |
| Fondo del pasillo, hoy y con lucarna | 0,03 y 1,25 | 0,05 y 2,7 |

El de Claude es optimista: contaba el bosque más bajo y la lucarna sin su pozo. Para decidir, usar el del arquitecto (`calculos/luz/`).

## Costo, sin cotizar
1. Toda la idea: $2,9 a $3,7 millones, según si el calculista pide un marco de acero. Claude había dicho cerca de $2 millones: le faltaban dinteles, jambas y jornadas.
2. Solo las ventanas altas con su cielo y sus tabiques: $2,4 a $3,2 millones (resta sobre lo mismo).
3. Una lucarna de 0,60 × 0,60 m: $1,4 millones. Precios vistos en Sodimac el 24-dic: ventana de techo plana $445.990 y domo $329.990.

## Cuidados si se hace
1. **Lucarna:** el techo tiene 7° de caída, así que va sobre un brocal, no de montaje directo. Forro liso hasta la cumbrera, sacar hojas cada otoño, vidrio y no acrílico por las pavesas. Se decide antes de poner el zinc.
2. **Ventanas altas:** cortina que oscurezca arriba y abajo. Con el frente al oriente, en verano amanece dentro de la pieza.

## Lo que encontraron de paso
1. **Quién sostiene el techo sobre el pasillo.** En el modelo, los tabiques del pasillo llegan a 2,55 m y el techo pasa sobre ellos a 3,1 y 3,25 m. Falta dibujar ese apoyo, con esta idea o sin ella: es pregunta para el calculista.
2. Los dormitorios comparten entretecho y por ahí pasa el ruido: conviene subir los tabiques hasta el techo.

# Las opciones de Franklin (25-dic-2026): túnel solar, tragaluz o corte del techo

Franklin propuso por WhatsApp un túnel solar, un tragaluz o «hacerle un corte al techo». Andrés lo aterrizó: «Va la pendiente hasta 5 metros. Cambia 30 centímetros de altura hacia abajo y después continúa el techo con su pendiente. Y en esa separación vidrios fijos». Franklin mandó una referencia de ventanas altas en el escalón del techo (*clerestory*). **Está dibujado en la V53 de prueba, sin decidir.**

## Cuánta luz da cada una
Promedio en el piso del pasillo, cielo nublado y puertas cerradas (`calculos/luz/franklin.mjs`):

| Opción | Luz | Contra hoy |
|---|---|---|
| Hoy | 0,14 % | |
| Un túnel solar de 35 cm | 0,21 % | 1,5 veces |
| **Techo en dos alturas, 30 cm de vidrio (lo dibujado)** | **0,45 %** | **3 veces** |
| Una lucarna de 0,60 × 0,90 m | 0,72 a 0,78 % | 5 veces |
| Dos lucarnas | 1,36 a 1,39 % | 10 veces |
| Corte a todo el largo, con el vidrio mirando arriba, 6,40 × 0,60 m | 6,1 % | 40 veces |

El vidrio del escalón mira de lado, al cerro y al bosque; el de una lucarna mira al cielo. Con sol y puertas cerradas, el cálculo del 3D da en el pasillo 283 lux contra 116 al mediodía de verano, y 250 contra 147 en invierno. En las tardes de verano entra sol directo si el bosque lo deja pasar.

## Por qué quedó distinto de lo que describió Andrés
1. **75 cm de escalón y no 30.** El techo mide 24 cm de espesor: con 30 de diferencia quedan 6 de vidrio. Son 24 de techo, 10 de forro contra la lluvia, 30 de vidrio y 11 de dintel.
2. **A 5,90 m del frente y no a 5.** Así cae sobre el muro del pasillo y todo el pasillo queda bajo el techo alto. A 5 m daría 0,25 % con 20 cm de vidrio, contra 0,32 % con el mismo vidrio sobre el muro.
3. **Sube el techo del frente; el del cerro no se mueve.** Si bajara el del cerro, chocaría con el cielo de los baños y la cocina.
4. **Sin alero sobre el vidrio:** 15 cm de alero quitan un tercio de la luz. Va con goterón.

## Qué cambia en la obra (sin cotizar)
1. Living comedor y dormitorio principal ganan 75 cm de alto; el frente llega a 4,78 m sobre el piso, 5,90 m sobre el suelo.
2. Más muro exterior: cerca de 23 m² entre frente y costados, más la banda del escalón.
3. Una viga de unos 5,30 m sobre la cocina que recibe los dos techos, escondida en el escalón: la define el calculista. Sobre el pasillo el escalón se apoya en el muro, y eso responde la pregunta de quién sostiene ahí el techo.
4. El agua del techo alto cae sobre el bajo: el forro del encuentro es el punto delicado.

## Precios vistos (25-dic, sin instalación)
Túnel solar Velux para cubierta ondulada $519.990, flexible para techo plano $614.990, extensión de 124 cm $131.990 ([Sodimac](https://www.sodimac.cl/sodimac-cl/b/tunel-solar)). Una lucarna instalada, cerca de $1,4 M (estimación anterior, 0,60 × 0,60 m).
