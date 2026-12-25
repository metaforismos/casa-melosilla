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

Franklin propuso por WhatsApp un túnel solar, un tragaluz o «hacerle un corte al techo». Andrés lo aterrizó: «Va la pendiente hasta 5 metros. Cambia 30 centímetros de altura hacia abajo y después continúa el techo con su pendiente. Y en esa separación vidrios fijos». Franklin mandó una referencia de ventanas altas en el escalón del techo (*clerestory*). **Se dibujó en la V53 de prueba y el mismo día se cambió por una lucarna** (última parte).

## Cuánta luz da cada una
Promedio en el piso del pasillo, cielo nublado y puertas cerradas (`calculos/luz/franklin.mjs`):

| Opción | Luz | Contra hoy |
|---|---|---|
| Hoy | 0,14 % | |
| Un túnel solar de 35 cm | 0,21 % | 1,5 veces |
| **Techo en dos alturas, 30 cm de vidrio** | **0,45 %** | **3 veces** |
| Una lucarna de 0,60 × 0,90 m | 0,72 a 0,78 % | 5 veces |
| Dos lucarnas | 1,36 a 1,39 % | 10 veces |
| Corte a todo el largo, con el vidrio mirando arriba, 6,40 × 0,60 m | 6,1 % | 40 veces |

El vidrio del escalón mira de lado, al cerro y al bosque; el de una lucarna mira al cielo. Con sol y puertas cerradas, el cálculo del 3D da en el pasillo 283 lux contra 116 al mediodía de verano, y 250 contra 147 en invierno. Entra sol directo entre 1 y 2 horas casi todo el año, sobre los muros.

## Por qué quedó distinto de lo que describió Andrés
1. **75 cm de escalón y no 30.** El techo mide 24 cm de espesor: con 30 de diferencia quedan 6 de vidrio. Son 24 de techo, 10 de forro contra la lluvia, 30 de vidrio y 11 de dintel.
2. **A 5,90 m del frente y no a 5.** Así cae sobre el muro del pasillo y todo el pasillo queda bajo el techo alto. A 5 m daría 0,25 % con 20 cm de vidrio, contra 0,32 % con el mismo vidrio sobre el muro.
3. **Sube el techo del frente; el del cerro no se mueve.** Si bajara el del cerro, chocaría con el cielo de los baños y la cocina.
4. **Sin alero sobre el vidrio:** 15 cm de alero quitan un tercio de la luz. Va con goterón.

## Qué cambia en la obra (sin cotizar)
1. Living comedor y dormitorio principal ganan 75 cm de alto; el frente llega a 4,78 m sobre el piso, 5,90 m sobre el suelo.
2. Más muro exterior: 39 m² con la banda del escalón (medido en el modelo por el arquitecto de obra), y 25 m² de tabique.
3. Una viga de unos 5,30 m sobre la cocina que recibe los dos techos, escondida en el escalón: la define el calculista. Sobre el pasillo el escalón se apoya en el muro, y eso responde la pregunta de quién sostiene ahí el techo.
4. El agua del techo alto cae sobre el bajo: el forro del encuentro es el punto delicado.

## Precios vistos (25-dic, sin instalación)
Túnel solar Velux para cubierta ondulada $519.990, flexible para techo plano $614.990, extensión de 124 cm $131.990 ([Sodimac](https://www.sodimac.cl/sodimac-cl/b/tunel-solar)). Una lucarna instalada, cerca de $1,4 M (estimación anterior, 0,60 × 0,60 m).

# Techo en dos alturas o lucarnas: qué dicen los arquitectos (25-dic-2026)

Andrés: «Qué dicen los arquitectos?». Tres agentes de IA con rol de arquitecto (luz, vivienda, obra), por separado. Compararon el techo en dos alturas de la V53 de prueba contra dos lucarnas fijas de 0,60 × 0,90 m. **Los tres eligen las lucarnas. Andrés: «sí, dibuja la lucarna en la V53 de prueba».**

| | Hoy | Dos alturas | Una lucarna | Dos lucarnas |
|---|---|---|---|---|
| Luz en el pasillo, cielo nublado | 0,18 % | 0,42 % | 0,98 % | 1,53 % |
| Nublado de invierno, 13:00, tramo más oscuro | 4 lux | unos 35 lux | unos 75 lux | unos 185 lux |
| Costo contra la V52, **sin cotizar** | | $7 a 11 M (centro $8 M) | cerca de $1,5 M | $2,1 a 4,4 M (centro $2,4 M) |
| Trabajo de la cuadrilla | | unos 21 días | unos 3 a 4 | unos 6 |

Con unos 50 lux se cruza sin prender la luz (criterio del arquitecto). Las lucarnas van con el cielo del pasillo pegado al techo. A la cifra del arquitecto de obra le sumé $0,33 M por subir los muros del pasillo hasta el techo, que él dejó aparte. La columna de una lucarna es cálculo de Claude con los modelos de ellos (`una.mjs`, centrada en x = 6,2).

## Lo que quedó dibujado
1. **Una lucarna fija de 0,60 × 0,90 m** con su centro a 2 m del fondo del pasillo (x de 5,90 a 6,50), centrada en su ancho y con el lado largo hacia donde cae el techo. El techo vuelve a una sola caída y el cielo del pasillo sube a unos 3,17 m.
2. **Base de 20 cm** y no de 10 como en la tabla, por el agua. Con eso la luz baja de 0,98 a **0,84 %** (0,67 % con hojas y polvo), cerca de 5 veces la de hoy; el tramo más oscuro queda en unos 70 lux. El 3D supone cielo despejado, más oscuro arriba, y da un aumento algo menor: 0,45 puntos contra 0,67.
3. El foco del fondo, el detector de humo y la antena de wifi se corrieron para no quedar bajo el vidrio. De noche el pasillo baja de 130 a 93 lux, porque el cielo queda más alto; la regla propia pide 80 de promedio.
4. El ancho cabe entre dos vigas del techo, que la lista de materiales supone cada 1,22 m. Lo confirma el calculista.

## Por qué
1. **Luz:** el vidrio del escalón mira a las copas, que tapan el cielo hasta unos 44°. Probó el bosque más alto y más bajo, y las lucarnas ganan siempre, entre 1,5 y 4 veces. Subir el techo no aclara living ni dormitorios (entre −2 y +4 %).
2. **Vivienda:** por el vidrio del escalón no se ve afuera desde el centro del pasillo. El pasillo queda de 3,9 m de alto por 1,20 de ancho. Al frente suma 75 cm de muro ciego: los vidrios altos quedan donde están.
3. **Obra:** la estructura se resuelve en los dos casos, porque los muros del pasillo pueden subir hasta el techo y recibirlo. Dos tercios del techo botan el agua justo sobre el vidrio del escalón.

## Cuidados de la lucarna
1. **El agua es su punto débil.** El techo tiene 6,8° de caída: brocal de 15 a 20 cm, desvío de agua por arriba y un hojalatero que lo garantice. La guía neozelandesa pide diseño específico bajo 10° ([BRANZ 567](https://d39d3mj7qio96p.cloudfront.net/media/documents/BU567_E2_AS1_flashing_requirements.pdf)).
2. **Vidrio, no domo acrílico:** templado afuera y laminado adentro, por las brasas. Se limpia de hojas antes del verano.
3. **Calor:** dos lucarnas meten unos 5 kWh en un día despejado de diciembre; una, cerca de la mitad. Vidrio con control solar.

## Si Andrés quiere el living alto por gusto
Ahí el techo en dos alturas se justifica, con arreglos: subir los vidrios altos del frente junto con el techo, canaleta en el borde del techo alto y forro de 15 cm. Vivienda propone además bajar la pendiente del techo del frente de 12 a 5 %, para que no pese tanto; **sin revisar por obra**.

## ¿Se vende lista? ¿Cómo se hace? (Andrés, 25-dic)
Andrés, al verla: «Está buenísima la lucarna… el pasillo gana muchísima luz y la simplicidad del volumen completo no se ve afectada». Desde el frente no se ve: su borde de arriba queda a 3,66 m y el del techo del frente, a 4,03.

1. **Lista: Velux CFP**, fija, para techos de 0 a 15° (el nuestro tiene 6,8°). En Sodimac solo está la de 60 × 60 cm: [ventana $445.990](https://www.sodimac.cl/sodimac-cl/articulo/110277439/ventana-techo-plana-fija-cfp-60x60cm-madera-blanco/110277441) más domo acrílico $329.990, que se compra aparte. Suman $775.980 sin instalar.
2. **El marco se come el vidrio:** la de 60 × 60 deja 0,19 m² de vidrio y la dibujada tiene 0,54. Daría cerca de un tercio de la luz. Para igualarla hay que ir a la de 90 × 90 (0,54 m²).
3. El catálogo de Velux España trae 60 × 90, 90 × 90 y una tapa de vidrio plano templado (ISD 2093) en vez del domo. No las encontré a la venta en Chile: hay que preguntarle a Velux Chile.
4. **A medida (recomendado):** termopanel fijo, templado afuera y laminado adentro, sobre una base hecha en obra. Es lo dibujado, sin domo acrílico. El vidrio solo, unos 0,70 × 1,00 m, sale cerca de $100.000 (estimado con los precios por m² de la lista, sin cotizar y sin el recargo del laminado).
5. **La base y las hojalaterías se hacen en obra en los dos casos:** la Velux viene pensada para techos con membrana, no para plancha de zinc.

Orden de la obra, antes de poner el zinc: hueco entre dos vigas con travesaños · base de madera aislada, 20 cm sobre la plancha · zinc doblado que sube por la base, metido bajo la plancha de arriba y sobre la de abajo, con desvío de agua al lado del cerro · vidrio con sello y tapa de aluminio con goterón · forro blanco liso por dentro.

## Dos lucarnas (Andrés, 25-dic: «añade otra lucarna»)
Dos iguales de 0,60 × 0,90 m, simétricas: a 2 m de cada extremo del pasillo. Lux de invierno a las 13 h en el tramo más oscuro, con la base de 20 cm:

| Pasillo | Lux |
|---|---|
| V52, sin lucarna | 4 |
| Una lucarna | 75 |
| **Dos lucarnas** | **148** (116 con hojas y polvo) |

Costo de las dos: cerca de $1,9 M con mano de obra, todo estimado y sin cotizar. Cálculo: `calculos/luz/lucarna-o-escalon/dos.mjs`.

Fuentes: ficha de Sodimac y [catálogo Velux de cubierta plana](https://documentacion.generadordeprecios.info/documentaciontecnica/velux/velux_vent_cubp_cat.pdf) (superficie efectiva de iluminación por medida), vistos el 25-dic.

## Supuestos y vacíos
1. Alto del bosque leído de dos fotos: cambia cuánto ganan las lucarnas, no quién gana. Los lux pueden errar al doble.
2. Costos con mano de obra supuesta. Que Franklin cotice las dos.
3. Vigas y sismo, predimensionados: los define el calculista. La viga sobre la cocina con techo de una sola caída (dos de 12 × 28 cm, tapadas por el cielo) queda sin holgura.
4. Las lucarnas están en la lista de materiales de la V53 de prueba con precios estimados; falta cotizarlas.

Cálculos: `calculos/luz/lucarna-o-escalon/` y `calculos/escalon/`. Los del techo en dos alturas leen ese modelo: correrlos en el commit `9876814`.
