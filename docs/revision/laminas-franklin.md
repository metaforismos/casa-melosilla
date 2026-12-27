# Las 31 láminas de Franklin (27-dic-2026)

Fuente: `docs/fuentes/laminas-franklin-2026-12-27.pdf` (Ciavatt Constructora). Todas dicen «preliminar, no apto para construir sin revisión del calculista».
**La planta de las láminas no vale:** es la antigua de 19 m (Andrés, 27-dic: «trae el plano antiguo, no lo tomes como referencia respecto a la planta»). Manda la V56, de 18 × 9 m. De aquí se usa solo lo técnico. Nada de esto está todavía en el modelo ni en la lista.

## Cuánto cambia el costo
En millones de pesos, sin imprevistos, sobre los $198,8 M de la V56. Se recalcula con `node docs/revision/calculos/laminas-franklin/costos.mjs`: los kilos y m³ salen de los perfiles que da cada lámina, llevados a 18 m; los precios son los de la lista. Es orden de magnitud, no cotización.

| Láminas | Qué propone | Más que la V56 | Qué hacer |
|---|---|---|---|
| 5, 7, 8, 10, 11 | Esqueleto de acero completo (34 pilares, 5,5 t), techo de lana y PV-4, y muros SIP de 160 mm | 7 a 17 | Preguntar por qué, si el SIP carga. Alternativa: acero solo en el living, como en la V56 |
| 21 a 26 | Techo de quincho y autos de 14 × 6,9 m con 12 pilares y 12 zapatas de 90 × 90 × 100 | 6,5 a 9 | Seguir con la V56 (73 m², 4 pilares) |
| 1 a 3 | 28 zapatas de 1,20 a 1,60 m y 130 m de vigas de fundación | 5 a 6 | Depende del suelo y de si van los pilares de acero |
| 12, 19, 20, 29 | Ventanales de piso a cielo al frente, correderas y todo con marco | 2,5 a 5,5 | Seguir con las ventanas de la V56 |
| 30 | Escalones de 7 m con jardineras y muro de contención | 3 a 5 | No tomarlo: hoy son tres gradas, $0,2 M |
| 21, 23, 24 | 16 paneles y 20 kWh | 3,3 | Partir con 10 paneles y dejar lugar para 16 |
| 13, 15 | Riego con aguas grises (filtro, 1.000 litros, bomba) | 1,5 a 2,5 | Dejar solo el tubo separado bajo el radier; el resto, después |
| 14, 19 | Segundo calefont, en el muro del vestidor | 0,5 a 0,7 | No tomarlo: le quita la ventana al vestidor (V48) |
| 4 | Canal de hormigón y vereda en vez de canaleta | 1 a 2 | Pedir precio |
| 15, 17, 18 | Fosa a 30 m y dos drenes de 30 m | 1 a 2 | Tomarlo: la lista trae $2,2 M y puede quedar corta |

Todo junto: **$31 M a $52 M más** ($34 M a $58 M con imprevistos). La estructura de la V56 tampoco está calculada, así que su costo también puede subir.

## Lo que puede bajar el costo
1. **El desnivel.** La lámina 3 pone 1 m entre el cerro y el frente, en 9 m: 49 m³ de corte. Nuestro modelo usa 35 %, leído de las fotos: cerca de 660 m³ y hasta 3,1 m de alto. Si el metro de Franklin está medido, bajan unos $2 M de tierra y casi desaparece lo que cuesta sostener el corte ($25 M a $90 M, que no está en la lista). **Es el dato que más plata mueve.** Ojo: la lámina 6 propone además correr la casa 3,5 m hacia el frente, y eso toca lo decidido el 25-dic (esquina en el árbol gris).
2. **Terciado ranurado de 9 mm en vez de tabla** (lámina 31): $1 M a $2 M menos con la mano de obra (plancha a $17.950 a $18.990 en [Sodimac](https://www.sodimac.cl/sodimac-cl/b/terciado-ranurado-de-9-mm), por confirmar). Las ranuras van paradas cada 10 cm, y las puertas escondidas hay que pensarlas de nuevo. Lo decide Andrés: la tabla horizontal es suya (V31).
3. **Muros en múltiplos de 1,22 m** (lámina 7): 2,44 m atrás y 3,66 m adelante, sin recortes. Son unos $0,2 M y menos trabajo. Largo que calza: 18,30 m, no 18.

## Lo que conviene tomar, casi sin costo
1. Orden y cuidados del radier: capas, cortes cada 3 m, siete días de curado, tubos probados antes de hormigonar (láminas 2 y 16).
2. Topes de acero para que un auto no golpee los equipos ni el baño (láminas 21 y 23).
3. Medir puertas y ventanas desde el piso terminado, que sube 1,5 a 2 cm, y esperar 28 días antes del porcelanato (lámina 31).
4. **Fuego:** tiene razón, la casa pasa de 140 m². Hasta esa superficie bastaba F-15; sobre ella se pide F-30 en lo que sostiene la casa y F-15 en el techo ([OGUC 4.3.3 y 4.3.4](https://modulor.cl/oguc/titulo-4/capitulo-3/de-las-condiciones-de-seguridad-contra-incendio/)). El arquitecto elige la solución del listado oficial.
5. **Batería:** la que dibuja (4 módulos, 71 × 19 cm, 1,30 m, 20 kWh) calza con la [Growatt ALP 20.0L-E1](https://solarproof.com.au/datasheets/battery_datasheet_ALP_LV_Battery202308.pdf): 69 × 18,5 × 118 cm más la base, IP66, sirve afuera, y la serie ALP está en la lista que aprueba Growatt. Falta que lo confirme y su precio. Se compra por módulos: con dos son 10 kWh. No cabe en el clóset de la V56 sin moverlo.
6. El recinto de equipos de la lámina 23 deja cerca de 1 m frente al inversor: resuelve los 50 cm que pide su manual y que el clóset no da.

## Lo que choca con lo decidido por Andrés
1. Siding tono madera (lámina 28): va pizarra.
2. Ventanas al suelo, correderas y vidrio satinado en baños: van desde 80 cm, proyectantes y transparentes. Las láminas dicen «ventanas aprobadas».
3. Autos 33 cm más abajo, con dos escalones: van a nivel, sin escalón. Y 5,5 m de ancho en vez de 7 (V55).
4. Pozo y bomba (láminas 14, 15 y 17): el agua llega por la planza de la parcelación a un estanque en el cerro. Preguntar si hay un pozo.
5. Riego con aguas grises: pide proyecto y autorización de la SEREMI ([Decreto 40](https://www.bcn.cl/leychile/navegar?idNorma=1203416)).

## Preguntas para Franklin
1. ¿El desnivel de 1 m en los 9 m de fondo lo midió? ¿Dónde? ¿Propone correr la casa 3,5 m hacia el frente?
2. ¿Por qué un esqueleto de acero completo si los muros SIP cargan? ¿Cuánto cuesta esa opción y cuánto con acero solo en el living?
3. ¿Las 28 zapatas salen de un estudio de suelo? Con SIP que carga, ¿basta un cimiento corrido?
4. ¿Hay un pozo en el terreno?
5. ¿La batería es la Growatt ALP? ¿Cuánto cuesta partir con 10 kWh y 10 paneles?
6. ¿Cuánto cuesta dejar ahora solo el tubo de aguas grises?
7. ¿Qué calculista firma, cuándo y cuánto cobra?
8. ¿De cuántos amperes es el empalme?
9. Precio por partida sobre la V56, materiales y mano de obra por separado.
