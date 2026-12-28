# Revisión adversarial de los tres cálculos

## Para el dueño
1. **La casa se sostiene con su propio peso, pero así como está dibujada no pasa la norma de sismo.** El «se corre 28 cm» es del esqueleto pelado. Con techo atornillado y pies de verdad serían 1 a 3 cm; lo permitido es 1,1. Igual faltan cruces.
2. **El arreglo de las cruces sirve y cuesta unos $3,1 millones**, no $3,4. Casi no se le puede sacar nada. Si el suelo cede, falta una cruz más junto a la terraza: guardar $0,55 millones.
3. **Los pies que «tiran hacia arriba» no son un problema grave:** las vigas de fundación los sujetan. Las zapatas de atrás pueden bajar a 70 cm y ese ahorro se mantiene.
4. **El techo de los autos sí hay que rehacerlo** (unos $3 millones): se mueve demasiado, y a los tres se les pasó que sus zapatas sueltas giran.
5. **No corten el cerro antes de medirlo y hacer calicatas.** Es lo único que puede costar más que todo lo demás junto.

## A. Afirmaciones
Modelo propio (`mio.py`), escrito desde cero. Con la solución da 1,10 / 1,98 ‰ contra 1,12 / 2,01 de «lateral».

| # | Veredicto | Mi número |
|---|---|---|
| 1. Sismo a lo largo | **Se sostiene que no cumple; los milímetros, exagerados** | Esqueleto pelado: 153 a 301 mm (ellos, 145 a 285). Con plancha y pies parciales, 9 a 28; sumando paneles de fachada, 6 a 21. Tope 11,5. Pies perfectos solos: 37 mm (a mano). La cruz 7 queda en 116–157 % y el costado x = 18 en 4 a 7 ‰ (tope 3). Ni con los paneles rindiendo al máximo pasa: la cruz 7 baja a 83 %, pero el borde queda en 1,44 contra 1,0. Con solo su peso, factor 5,0 si las uniones marco–pilar son rígidas; 0 si giran |
| 2. La solución alcanza | **Se sostiene con otro número: $3,1 M y 350 kg** | Las cruces 1 a 5 pueden seguir en Ø16 (6 y 7 en Ø20): cumple. De a una solo se pueden sacar las cruces 2 o 3, o los paños F2 o P5. Probé unas 29.000 combinaciones: la más barata cuesta $2,7 M (sin n9, ocho paños reubicados), pero queda en 0,99–1,00 de 1,00; no la recomiendo. Con suelo que cede (26 MN/m), el borde x = 18 llega a 1,47 contra 1,0: se arregla con n11 Ø20, +$0,55 M |
| 3. 10 a 14 pies tiran más que su zapata | **Cierta, pero exagerada como problema** | Zapata sola: 14 pasan (hasta 373 %). Con las vigas y muros que tiene encima: 4. Con la parrilla completa: ninguno se despega |
| 4. Techo de autos, $2,4 M | **Mitad supuesto, mitad real; el costo es mayor: $3,0 M** | Vigas: 121 % con 4 mm y cortadas; 68 % con 5 mm, continuas y sobrecarga rebajada por área. Zapata: 115 % continua, 89 % cortada. Esas dos «fallas» son del supuesto. Lo real es el movimiento: sin soldar arriba, ni 120×120×6 cumple (23 mm contra 9,3 en el borde) |
| 5. Viento: 117 kN, faltan 75 | **Exagerada** | Con los coeficientes de `normas.md` levanta 82 y faltan 40. De los pies cuelgan más de 600 kN útiles. Sigue siendo cierto que cada unión debe resistir el tirón |
| 6. Viga de arriba del frente, 147 % | **Exagerada** | 147 % solo en un paño ciego de 4,1 m, que no existe: hay ventana en todos. Con la carga entrando por los bordes de la ventana (los de C1), 88 % (64 % con viento de 0,60). Con la plancha atornillada, 0,78 de 2,1 kN/m. No cambiarla |
| 7. Talud de 45° | **Números ciertos; la conclusión depende del suelo y del dren** | Mojado: 0,64 a 1,40, y 1,96 en maicillo firme (pide 1,5). Bien drenado cumplen 4 de 6 suelos. Un muro de 1,5 m basta en maicillo y arcilla firme; en arcilla blanda, 2 m; en tierra suelta, ni con 2 m (1,23) |
| 8. Zapatas a 70 cm y viga de sobra | **Se sostiene** | Presión 1,13 de 1,2 kg/cm². Sin esa viga, el momento mayor baja de 29 a 27 kN·m. Vale si el cerro tiene pendiente: con 1 m en 9 hay que ahondar al medio |

## B. Choques
| # | Decisión | Número |
|---|---|---|
| 1. Zapatas y cruces | **Bajan a 70 cm todas las de atrás y las 3 nuevas, menos la esquina (18; 0), que queda en 1,20. Ninguna crece por tirón**; las 4 centrales del frente van de 80×80×90 por peso | Con 4 Ø12 las vigas llegan a 99 %, sin margen, y con menos fierro que el mínimo. **4 Ø16 en 28 m**: y 4,48 de 0 a 8; y 3,16 de 9,2 a 18; y 0 de 12,7 a 18; x 18 de 0 a 5,94. Quedan en 58 %. Con el peso de 253 kN, 74 %, y se suman tramos en x 8, 10,8 y 14,1. **El ahorro se mantiene: $1,3 M en zapatas**, menos $0,2 M de fierro |
| 2. Pilares de autos | **150×150×4, con las cuatro zapatas de 90 unidas por vigas de 25×40. Techo apoyado en la casa** en (18; 0) y (18; 5,94), con agujero alargado que deslice de lado y sujete hacia arriba; 4 cm de separación | Los dos supusieron pie fijo. En zapata suelta de 90 el borde se mueve 13,8 mm (×4) o 12,3 (×6); tope 9,3. El ×6 con zapata de 110 da 9,2 solo en suelo bueno. Con vigas, el ×4 da 7,0 hasta en suelo blando, y cuesta lo mismo ($1,15 M contra 1,18) |
| 3. Sobran 156 kg | **Sigue cierto** | Deriva 2,03 en vez de 1,98 ‰; el sismo suma 10 kN a los marcos. Ahorro realista: $0,26 M (material), no $0,86 M |

## C. Lo que a los tres se les pasó
1. **Bordes de las ventanas del frente.** Hay cinco vanos de 1,8 a 2,9 m en un muro de 4 m y nadie puso la pieza que lleva ese viento al piso y al techo. Doble pie derecho de 2×4: 20 a 28 MPa, contra 7 a 10 que resiste. Con 100×50×3, 76 %. Son 278 kg, **$1,5 M**; antepechos y dinteles en acero, hasta $0,9 M más.
2. **Las zapatas de los autos giran** y duplican el movimiento (ver B2). Ahí el suelo es el peor: junto al cauce que se rellena. **+$0,86 M** en vigas, y ya no hace falta agrandarlas.
3. **Orden de montaje.** Sin cruces de techo el esqueleto casi no tiene firmeza de lado. Cruces de muro y techo primero, paneles después, con tirantes provisorios. Casi no cuesta; es seguridad de la gente en obra.

## Neto de lo que hay que cambiar
| Partida | kg | $ M |
|---|---|---|
| Cruces y postes (con 3 zapatas a precio de 1,20) | +350 | +3,1 |
| Fundación: zapatas −1,3; nuevas a 70 cm −0,15; viga −0,3; 4 Ø16 +0,2; estribos cada 12,5 cm +0,15 | – | −1,4 |
| Principal y marcos más livianos | −156 | −0,3 |
| Bordes de ventanas del frente | +278 | +1,5 |
| **Casa** | **+472** | **≈ +3,0** |
| Techo de autos: bordes IPE 200 0,79; transversales 0,44; dos vigas 0,63; pilares 0,28; vigas de fundación 0,86 | +389 | +3,0 |
| **Total** | **+861** | **≈ +6,0 (± 30 %)** |

Aparte: quinta cruz en x = 18, +$0,55 M si el suelo cede; dinteles, hasta +$0,9 M; muro del cerro, de $0 a 20 M según medición. El de los autos se compara con espesores que nadie definió.

### Supuestos y vacíos
- Suelo y pendiente sin medir → impacto: alto, muro, quinta cruz y hondura de zapatas → cómo se cierra: perfil del cerro y calicatas, también bajo los autos.
- Rigidez de paneles (60 a 250 kN/m por metro), plancha y pies: estimada, sin ensayo → impacto: medio, solo el «cuánto se mueve de verdad»; la solución no cuenta con ellos. Se sabe que el panel angosto rinde menos ([FPL](https://research.fs.usda.gov/treesearch/50046), por extracto) → cómo se cierra: ficha del fabricante.
- Peso sísmico: usé 162 kN. Con 253 (lectura literal) las cruces resisten (74 %), pero el borde llega a 1,39 contra 1,0, y a 1,36 en la versión de «lateral» → impacto: alto, más cruces → cómo se cierra: decide el calculista.
- Si se exige 2 ‰ en cada línea por no haber diafragma rígido (5.9.4), la solución de «lateral» pasa raspando (1,98) y la mía no (2,04) → impacto: medio, $0,26 M → cómo se cierra: calculista.
- No sé si los paneles ya traen refuerzo en las ventanas → impacto: alto, $1,5 a 2,4 M → cómo se cierra: preguntar al constructor.
- Placas, soldaduras y anclajes siguen sin calcular → impacto: alto, de eso depende R = 3 → cómo se cierra: calculista.
- No revisé el deslizamiento por debajo del muro del cerro, ni las normas que rigen desde febrero de 2027 → impacto: alto y medio → cómo se cierra: mecánico de suelos; fecha del permiso.
- Uso las reacciones de «lateral» en la parrilla (las mías difieren hasta 1,5 kN) y precios de «fundacion» → impacto: bajo → cómo se cierra: cotizar.

Scripts: `mio.py` (modelo), `a1.py`, `a1b.py` (también B3), `a1c.py`, `a2.py`, `a2b.py A…E`, `a2c.py`, `a4.py`, `a56.py`, `a7.py`, `b1.py`, `b1b.py`, `b1c.py`, `b2.py`, `fin.py`. Con `/opt/homebrew/bin/python3.13`; ninguno pasa de 30 s.
