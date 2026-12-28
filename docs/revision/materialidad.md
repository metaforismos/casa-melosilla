# ¿Otra materialidad para la estructura?

28-dic-2026. Andrés: «Todo esto se podría hacer con otra materialidad y rebajar costos o tiene impactos estructurales relevantes dado el diseño de la casa?». Es una prueba rápida de Claude, **no un cálculo firmado**.

**Dibujada** el mismo día, a pedido de Andrés («Dibujala pero no reemplaces la versión, sino que sea una opción disponible en la vista de estructura»): V58 → 3D → «Estructura» → «Madera», y en «Planta» → «Fundaciones» y «Estructura». La V58 y su lista siguen en acero.

**Decidido el mismo día** (Andrés: «Dibujala como la opción definitiva»): **fierro en el living comedor y Metalcon en el resto**, dibujado en la V59. Ya dibujada baja $5,3 M ($5,9 M con imprevistos) contra la V58, no los $3 a 6 M a ojo de más abajo. Dos cosas cambiaron al dibujarla: el techo de los dormitorios va con vigas de 150 × 0,85 cada 30 cm, y el frente se resuelve con el techo como tapa rígida, que lleva la fuerza a los muros del pasillo. Cuenta: `calculos/estructura/verifica59.py`.

**Ojo con la V58:** `verifica58.py` usó un tope fijo de 3 ‰. La NCh433 (5.9.3) pide que ningún punto se mueva más de 1 ‰ sobre el centro; con esa regla, la V58 a lo ancho y con el techo de los autos empujando se pasa cerca de 5 % (1,87 contra 1,78 ‰). La V59 está revisada con la regla completa.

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
| **Vigas de fierro en el living y Metalcon en el resto** (Franklin, 28-dic) | −$3 a −6 M | La norma no lo nombra: R 2, 50 % más fuerza que el acero con cruces | **Posible, con tres condiciones** (abajo) |
| Albañilería | $50.000 el m² de muro, sin aislación ni techo | Pesa cerca del triple y el sismo crece con el peso | No: más fundación sobre un suelo vegetal |

## Vigas en el living y Metalcon en el resto (Franklin, 28-dic)
Andrés: «Franklin dice que usará vigas en living comedor pero en el resto de la estructura metalcon». Se leyó como que el Metalcon sostiene el techo y las vigas son de fierro; falta que lo confirme. **Corrige lo que decía esta tabla** («el entramado cuesta el doble que en madera; no conviene»): con precios de tienda, los perfiles son $1,5 M y casi no pesan en el total.

1. **Costo:** $52,6 M contra $58,6 M del acero y $51,7 M de la madera. Ahorra $6 M, o $3 M si el suelo pide las zapatas de hoy. Con el acero montado a $3.700 el kilo, $2 M; con la mano de obra del Metalcon 50 % más cara, $2 M.
2. **Sismo:** la tabla 5.1 de la NCh433 no nombra el acero liviano y cae en R 2; si se mezclan sistemas, manda el menor (5.7.2). También sube lo que se le pide al fierro del living, y eso no está costeado.
3. **El frente no se sostiene con Metalcon:** Cintac cuenta solo los pedazos cuyo alto no pasa de dos veces su ancho. Ahí piden 1,90 m y el más ancho mide 1,36.

**Tres condiciones para que alcance:** el techo como una tapa rígida (placa OSB atornillada, con las cruces de la V58 en el living), placa OSB de 11,1 mm con anclajes de punta en los muros que cargan, y un calculista que fije el R y revise cuánto se mueve el frente.
**Perfiles que dan:** pie derecho de 90 × 0,85 cada 40 cm (cada 30 en el frente, o de 100 mm); techo de los dormitorios, 150 × 1,0 cada 40 (el de 0,85 no pasa); lado del cerro, 150 × 0,85 cada 60.
**A favor frente a la madera:** no lo atacan las termitas, no se tuerce y hay más maestros. **En contra:** el fierro deja pasar el frío, así que pide aislación continua por fuera (contada, 5 cm: engrosa el muro y hay que revisar el encuentro con las ventanas), y refuerzo donde se cuelgan muebles.
Cuentas: `calculos/materialidad/metalcon.py` (resultado en `metalcon.txt`) y `metalcon.mjs`. Fuente: Manual de Diseño Metalcon, Cintac 2012 (hay que confirmar si existe una edición nueva).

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
