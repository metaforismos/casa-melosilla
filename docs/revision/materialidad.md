# ¿Otra materialidad para la estructura?

28-dic-2026. Andrés: «Todo esto se podría hacer con otra materialidad y rebajar costos o tiene impactos estructurales relevantes dado el diseño de la casa?». Es una prueba rápida de Claude, **no un cálculo firmado**.

**Dibujada** el mismo día, a pedido de Andrés («Dibujala pero no reemplaces la versión, sino que sea una opción disponible en la vista de estructura»): V58 → 3D → «Estructura» → «Madera», y en «Planta» → «Fundaciones» y «Estructura». La V58 y su lista siguen en acero.

## Respuesta
1. **Sí se puede: muros de madera con placa estructural (OSB clavado), con fierro solo donde hace falta.** La planta, las ventanas y las alturas no cambian.
2. **Ahorra cerca de $7 M ($7,6 M con imprevistos), no los $8 a 15 M que se dijeron antes de dibujarla.** Si el suelo obliga a poner las zapatas de hoy, quedan $2 M.
3. **En materiales cuestan lo mismo** ($34,5 M en acero, $35,7 M en madera). Todo el ahorro es mano de obra: $24 M contra $16 M, y ninguna de las dos está cotizada.
4. **Se decide con una cotización:** si el acero montado sale a menos de $3.900 el kilo, conviene el acero. Hoy la lista usa $5.360. Si la mano de obra de la madera sale 40 % más cara, también.

### Qué se corrigió al dibujarla
- **Alto de los muros:** la primera cuenta usó 2,52 a 3,58 m y son 2,71 a 3,79. Con eso, el frente con placa por una cara y anclaje corriente se mueve 12 mm y el tope es 7,6: no pasaba. Va con **placa por las dos caras, clavo cada 75 mm y cuatro anclajes firmes** y queda en 6 mm.
- **Entramado con placa en todos los muros que cargan**, no el panel SIP de la V56 con placa encima: el panel no cuenta para el sismo.
- **Vigas:** pino de 2 × 8" cada 48 cm sobre los dormitorios (a 61 cm se hundía más de lo permitido); laminadas de 9 × 23 cm bastan en el living.

## Comparación
| Sistema | Costo contra el acero | Sismo (norma) | Veredicto |
|---|---|---|---|
| **Madera con placa** | −$2 a −7 M | La norma la nombra: R 5,5. Se calcula con un tercio menos de fuerza que el acero con cruces (R 3) | **Posible; se decide con las cotizaciones** |
| Panel SIP como estructura | Parecido a la madera | Sin valor propio en la norma: R 2, más del doble de fuerza. El frente no alcanza con una cara | Solo como cierre o si el calculista lo acepta |
| Acero liviano galvanizado | El entramado cuesta el doble que en madera (MINVU, por m²) | R 2 | No conviene |
| Albañilería | $50.000 el m² de muro, sin aislación ni techo | Pesa cerca del triple y el sismo crece con el peso | No: más fundación sobre un suelo vegetal |

## Qué se comprobó
1. **Muros:** alcanzan en los dos sentidos, aun contando el peso entero de los muros, y sin ninguna cruz. El clavo va cada 75 mm en el frente, cada 100 en el muro del cerro y en el de la logia con la cocina, y cada 150 en los demás; contando el peso entero, también se aprieta en los costados y el pasillo.
2. **El frente es lo delicado:** entre ventanas hay solo dos pedazos que cuentan (1,36 y 1,20 m). Los de 1,05 m son muy angostos para su alto. No se pueden achicar.
3. **Vigas:** ninguna pasa del 60 % ni se hunde más de L/340. La viga de fierro del living trabaja a menos de la mitad.
4. **Error de la V56:** el pino de 2 × 8" cada 1,22 m sobre los dormitorios no daba (145 %).

## Qué cambia
1. **Sigue en fierro:** la viga del living con sus dos postes, y el techo de los autos completo (cubre 7 m sin apoyos).
2. **Los muros del pasillo y los que separan suite, dormitorios y living pasan a sostener la casa:** después no se abren ni se mueven. Con esqueleto de acero eso es más libre.
3. **Suma anclajes** en las puntas de cada muro y amarras del techo contra el viento. Es lo que más se hace mal en obra: hay que inspeccionarlo antes de cerrar los muros.
4. **Pide cuidar la madera:** solera impregnada, barrera de humedad y control de termitas. Por fuera sigue el fibrocemento y el zinc, y por dentro el yeso-cartón resistente al fuego.
5. **No cambia:** calculista obligatorio, calicatas, el corte del cerro y el refuerzo a los lados de las ventanas altas, que está pendiente en los dos sistemas.

### Supuestos y vacíos
- Suelo sin medir → alto, $5 M → calicatas.
- Mano de obra: el muro que carga se contó a una vez y media un tabique; la placa, a $5.000 el m² → alto, decide cuál conviene → cotizar con un carpintero estructural.
- Peso que cuenta el calculista y valores de la placa chilena (se usaron los de la norma de EE. UU. con 5 % de rebaja) → medio → calculista.
- Anclajes, pino de 4 m y vigas laminadas: precio estimado, nadie lo publica en Chile → medio → pedir precio. Faltan las amarras del techo contra el viento (cerca de $0,5 M).
- El techo se contó con panel SIP de 160 mm, como la V56. Placa OSB con lana podría costar menos; no se estudió → medio → calculista.
- Norma de sismo nueva desde febrero de 2027: según una fuente, favorece más a la madera (R 6,5); no se leyó → medio → calculista.

Cuentas: `calculos/materialidad/madera.py` (resultado en `madera.txt`) y `costos.mjs`. Pesos y norma, de `calculos/estructura/`.
