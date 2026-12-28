# ¿Otra materialidad para la estructura?

28-dic-2026. Andrés: «Todo esto se podría hacer con otra materialidad y rebajar costos o tiene impactos estructurales relevantes dado el diseño de la casa?». Es una prueba rápida de Claude, **no un cálculo firmado**.

## Respuesta
1. **Sí: muros de madera con placa estructural (OSB clavado), con fierro solo donde hace falta.** La planta, las ventanas y las alturas no cambian: es la casa de la V56, reforzada.
2. **Baja entre $8 y $15 M** ($9 a $16 M con imprevistos). Los $8 M son de la casa; los otros $6,6 M, de una fundación más liviana, solo si la calicata muestra suelo firme a poca hondura.
3. **Depende de una cotización:** si el acero montado sale a $3.700 el kilo, el piso de lo publicado, la ventaja queda entre $0 y $7 M. Hoy la lista usa $5.360. La mano de obra de la madera tampoco está cotizada: 50 % más cara resta $3 M.

## Comparación
| Sistema | Costo contra el acero | Sismo (norma) | Veredicto |
|---|---|---|---|
| **Madera con placa** | −$8 a −15 M | La norma la nombra: R 5,5. Se calcula con un tercio menos de fuerza que el acero con cruces (R 3) | **Recomendada** |
| Panel SIP como estructura | Parecido a la madera | Sin valor propio en la norma: R 2, más del doble de fuerza. El frente no alcanza con una cara | Solo como cierre o si el calculista lo acepta |
| Acero liviano galvanizado | El entramado cuesta el doble que en madera (MINVU, por m²) | R 2 | No conviene |
| Albañilería | $50.000 el m² de muro, sin aislación ni techo | Pesa cerca del triple y el sismo crece con el peso | No: más fundación sobre un suelo vegetal |

## Qué se comprobó
1. **Muros:** los que ya están alcanzan con placa por una cara, en los dos sentidos, aun contando el peso entero de los muros. No hace falta ninguna cruz.
2. **El frente queda justo:** se mueve 6,8 mm y el tope es 7,2. Los pedazos de muro entre ventanas no se pueden achicar.
3. **Vigas del living:** las laminadas de 12 × 28 cm trabajan al 19 % y la viga de fierro de 7,20 m a menos de la mitad.
4. **Error de la V56:** el pino de 2 × 8" cada 1,22 m sobre los dormitorios no da (145 %). Va cada 61 cm o en viga laminada; está sumado en la comparación (+$0,9 M).

## Qué cambia
1. **Sigue en fierro:** la viga del living con sus dos postes, y el techo de los autos completo (cubre 7 m sin apoyos).
2. **Los muros del pasillo y los que separan suite, dormitorios y living pasan a sostener la casa:** después no se abren ni se mueven. Con esqueleto de acero eso es más libre.
3. **Suma anclajes** en las puntas de cada muro y amarras del techo contra el viento. Es lo que más se hace mal en obra: hay que inspeccionarlo antes de cerrar los muros.
4. **Pide cuidar la madera:** solera impregnada, barrera de humedad y control de termitas. Por fuera sigue el fibrocemento y el zinc, y por dentro el yeso-cartón resistente al fuego.
5. **No cambia:** calculista obligatorio, calicatas, el corte del cerro y el refuerzo a los lados de las ventanas altas, que está pendiente en los dos sistemas.

### Supuestos y vacíos
- Suelo sin medir → alto, $6,6 M → calicatas.
- Peso que cuenta el calculista y valores de la placa chilena (se usaron los de la norma de EE. UU. con 5 % de rebaja) → medio → calculista.
- Anclajes, amarres y placa: $3,5 M estimados → medio → cotizar con un carpintero estructural.
- Norma de sismo nueva desde febrero de 2027: según una fuente, favorece más a la madera (R 6,5); no se leyó → medio → calculista.

Cuentas: `calculos/materialidad/madera.py` y `costos.mjs`. Pesos y norma, de `calculos/estructura/`.
