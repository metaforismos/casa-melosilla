# V60 · Informe de entrega

31-dic-2026. Brief de Andrés: «Refinamiento arquitectónico, compositivo y constructivo» sobre la V59.
Ocho especialistas revisaron la V59 por separado (`informe-1` a `informe-8`, en esta carpeta); aquí está el contraste, lo que se hizo y lo que no.

**Este informe no dice que la V60 sea mejor que la V59.** Dice qué cambió, por qué y cuánto cuesta. El juicio corresponde a una evaluación independiente.

## 1. Qué cambió, en una tabla

| # | Cambio | Dónde | Impacto arq. | Impacto funcional | Costo | Complejidad | Mantención | Riesgo |
|---|---|---|---|---|---|---|---|---|
| 1 | Siding modulado: 9 hiladas justas entre 0,80 y 2,20 m (15,6 cm a la vista en vez de 15,8) y arranque 13 cm bajo el piso | Cuatro muros | Alto | Menos tablas rebajadas a lo largo | Nulo: 255 tablas en el despiece, caben en los dos pallets ya contados | Baja: una regla de hiladas | Igual | Bajo; traslapo de 34 mm por confirmar con Volcan |
| 2 | Vidrios altos del frente a 2,667–3,289 m (antes 2,60–3,34), sobre hilada | V12, V17, V18; el del costado sube su antepecho | Medio | 12 cm menos de alto: −0,98 m² de vidrio | Ahorro de $200.156 | Nula | Igual | Bajo; el dintel lo confirma el calculista |
| 3 | Uniones del siding dibujadas: tabla cortada a 3,60 m, trabada a tercios, ninguna a menos de 40 cm de un vano | Cuatro muros, 230 uniones | Medio | Toda unión cae sobre un listón | Nulo | Baja | Menor | Bajo |
| 4 | Forro negro de vano por los cuatro lados, del vidrio al plomo del siding (10 cm de fondo) | 21 ventanas | Alto | El borde del muro queda cubierto | Nulo: ya estaba en «Forros, esquineros y remates» | Media: plantilla única | Baja | Medio: depende del hojalatero |
| 5 | Esquineros de 35 mm y cortagotera bajo el borde del techo | 4 esquinas; frente y cerro | Medio | Protege cantos; el agua no chorrea la tabla | Nulo: misma partida | Baja | Baja | Bajo |
| 6 | Entrada: paño de pino de 1,36 × 2,20 m junto a la puerta, con una banca de 1,16 m | Muro de la terraza, bajo techo | Alto | Se reconoce la puerta; lugar para dejar cosas | $55.950; la banca no tiene precio en la lista | Baja | Aceite anual | Bajo |
| 7 | Una sola línea a 2,20 m bajo el techo de afuera, y la cara de los autos del color de la casa | Muro de madera, baño exterior, bodega | Medio | Ninguno | Ahorro de $98.934; la pintura oscura no tiene precio en la lista | Baja | Repintar | Bajo |
| 8 | Piscina 2 m más lejos: a 4,70 m del muro | `piscina` | Alto | Pasto entre la casa y el agua; lejos de las gradas | Nulo | Nula | Igual | Bajo; el tocón del árbol 1 queda a 0,6 m |
| 9 | Zanja de coronación sobre la cresta del corte (57 m) y pozo 1 fuera de la copa del árbol gris | `lluvia` | Bajo | Alto: hoy la zanja caía en la cara del talud | $110.036 | Baja | Limpiar cada otoño | Bajo |
| 10 | Muro entre Alicia y el dormitorio 3 hasta el techo; muro del recibidor a 2,16 m (junta de tabla) | Dos tabiques | Bajo | Ruido entre dormitorios | $243.510 | Baja | — | Bajo |
| 11 | Lo estimado se rotula: banda de 24 a 49 % en los cortes, «sin topografía» en planta y supuestos | Cortes A, B, C; planta | — | Nadie toma el 35 % por dato | Nulo | Nula | — | — |

Ninguno mueve una ventana a lo ancho, una puerta, un muro ni una pieza. Planta, superficie (162 m²), estructura, techo e instalaciones son los de la V59; hay prueba (`pruebas/v60.test.mjs`).

## 2. Diagnóstico de cada especialista

| Especialista | Lo que funciona | Lo que no | Fachada |
|---|---|---|---|
| 1 Composición | Tres líneas limpias (0,80 · 2,20 · vidrios altos); 30 % de vidrio; la casa manda sobre el techo liviano | El siding no calza con ningún vano; plomo del vidrio sin definir; alturas sueltas bajo el techo de autos | A, con la profundidad de C |
| 2 Rural y paisaje | Galpón largo y bajo al pie del cerro; terraza como corredor de entrada; instalaciones atrás | La puerta no se reconoce; piscina a 2,70 m; árbol gris con dren y pozo encima | B solo en terraza y puerta; frente en A |
| 3 Luz y espacio | Corte del living; pasillo con lucarnas; comedor con sol de invierno | Llegada de noche a oscuras; sol bajo por los vidrios altos sin lugar para cortina; luz fría y plana | A |
| 4 Habitabilidad | Pasos de la zona social; baño de visitas; piano sobre radier | Puertas escondidas sin sello; muro Alicia–dormitorio 3 cortado a 2,55; poco guardado | A |
| 5 Construcción y costo | Un volumen, un agua, bajadas atrás | Plano del vidrio sin detalle; siding sin modular; lucarnas caras y riesgosas; puerta de la lista no calza | C contenido sobre A |
| 6 Materialidad | Una piel y un metal; el muro ya da 10 cm de fondo | Hiladas, uniones, arranque, coronación y esquinas sin dibujar; canaleta café | A |
| 7 Bioclimático | Frente al oriente con control solar; lana por fuera | Techo negro sin ventilar; muros sin barrera de vapor; hojas sin malla | C con los medios de A |
| 8 Implantación y aguas | Piso 40 cm sobre el pasto; bajadas separadas del dren | Talud a 45° no cumple mojado (seguridad 0,63 a 1,36; se pide 1,5); zanja mal puesta; cauce sin estudio; frente dibujado como explanada | A |

## 3. Contradicciones y cómo se resolvieron

1. **Módulo del siding.** Composición pedía 14 cm (13 % más de tabla); materialidad, tres bandas de 16,0 · 15,6 · 15,9 cm; construcción, 15,6 parejo. **Se tomó 15,6 parejo**: no cuesta tabla, calza antepecho y dintel, y una sola medida no se nota en 18 m. Costo: los vidrios altos bajan 12 cm.
2. **Fondo del vano.** Cinco pedían A y dos C. No se contradicen: el muro ya tiene 10 cm entre el vidrio y la tabla. **A con ese fondo forrado en lata**, sin marcos salientes.
3. **Madera.** Paisaje la pedía en la entrada; construcción, materialidad y clima la rechazan al frente (sin alero, barniz cada dos años, fuego). **Madera solo bajo techo**: el paño de la entrada.
4. **Hojas de 70 cm en living y comedor** (composición). Se probó: pasa de 30 % el vidrio que se abre, y hay regla de Andrés («casi todo fijo»). **No se hizo.**
5. **Vidrios altos en los dormitorios 2 y 3** (ritmo) contra el cielo plano, el cálculo y el sueño. **No se hizo**; queda como alternativa.
6. **Alero al frente.** Paisaje y materialidad lo nombran; energía ya mostró que con sol bajo no sirve y cambia la cubierta decidida. **No.**

## 4. Fachada principal: tres alternativas

Las tres se dibujaron sobre el modelo, con el mismo siding modulado, y se sacaron con la misma cámara, luz y escala (`img/abc-*.jpg`; se rehacen con `alternativas.py`). La A de las imágenes va sin el paño de la entrada; la V60 es esa A más el paño.

| | A · estricto | B · cálido | C · tectónico |
|---|---|---|---|
| Qué es | Forro negro de 0,4 mm en el fondo del vano; nada asoma | Fondo de los vanos del frente y la terraza en madera de 2 cm; paño de madera en la entrada | Forro negro más un marco de 4 cm que sale 3 cm del muro |
| Lectura | Una banda de vidrio en un muro oscuro; la sombra es la del muro | Cada ventana queda con cerco claro: compite con las hojas nogal | Cada vano se recorta; más sombra y más líneas |
| Costo sobre A | — | Madera expuesta en 8 vanos del frente: sin precio de colocación en la lista | Marco: unos 120 m más de lata doblada; mano de obra de hojalatería sin precio en la lista |
| Mantención | Baja | Barniz cada dos o tres años, al oriente y sin alero | Media: el marco es una repisa para agua y hojas |
| Riesgo | Sellos de esquina | Madera a la lluvia; carga de fuego junto al bosque | Un encuentro más que sellar por vano |

**Se dibujó A en el frente, con el paño de madera de B solo en la entrada.** Argumentos: arquitectónico, el frente ya tiene tres ritmos (vidrios altos, hojas nogal, salida de la estufa) y pide menos elementos; funcional, el forro cubre el borde del muro, que es por donde entra el agua; económico, no agrega ninguna partida.

## 5. Acceso, terraza y quincho

- **Acceso.** La puerta sigue donde la decidió Andrés (V24). Se reconoce por el paño de madera y la banca, bajo techo. No se hizo: correr la mesa 40 cm y prender con sensor las dos luces del paso (sección 8).
- **Terraza, quincho y autos.** Los tres cuerpos bajo el techo terminan a 2,20 m, la línea de los dinteles, y la cara que se ve al llegar va oscura. El techo no cambia. No se hizo: faldón contra el humo, canaleta del fuego sin tubo, paneles en dos filas a 15° (sección 8).

## 6. Presupuesto

Con los precios y cubicaciones de `docs/materiales/`; nada inventado.

| Partida | V59 | V60 | Diferencia |
|---|---|---|---|
| Ventanas (menos vidrio alto) | $9.519.878 | $9.319.722 | −$200.156 |
| Muros y techo de Metalcon | $15.982.949 | $16.110.725 | +$127.776 |
| Terreno, agua, fosa y luz (zanja y dren más largos) | $10.852.553 | $10.962.589 | +$110.036 |
| Tabiques, cielos y yeso-cartón | $10.076.985 | $10.169.528 | +$92.543 |
| Puertas (paño de la entrada) | $3.360.054 | $3.416.004 | +$55.950 |
| Bodega, baño exterior y muro de la terraza (bajan a 2,20) | $9.784.327 | $9.685.393 | −$98.934 |
| Siding y techo | $13.985.239 | $14.014.378 | +$29.139 |
| Pisos, pintura y tabla interior | $19.383.199 | $19.406.390 | +$23.191 |
| **Total de la obra** | **$213.378.263** | **$213.517.808** | **+$139.545 (0,07 %)** |

Sin precio en la lista, y por eso fuera del total: la banca, la pintura oscura del fibrocemento, la mano de obra del hojalatero (la lista trae solo el material) y el revestimiento de la zanja.

## 7. Comparación visual

Mismas cámaras en las dos versiones: 14 vistas (`CRITICA` en `publico/tresd.js`), en la página bajo «Para comparar versiones». Pares V59 | V60 en `img/`.

| Vista | Archivo |
|---|---|
| 1 Fachada frontal, de frente | `img/01.jpg` |
| 2 De frente, a la altura de una persona | `img/02.jpg` |
| 3 Desde el extremo de la suite | `img/03.jpg` |
| 4 Desde la llegada de los autos | `img/04.jpg` |
| 5 Desde el jardín y la piscina | `img/05.jpg` |
| 6 Desde la entrada | `img/06.jpg` |
| 7 Del quincho al jardín | `img/07.jpg` |
| 8 De los autos a la puerta | `img/08.jpg` |
| 9 Desde el cerro | `img/09.jpg` |
| 10 Desde el aire | `img/10.jpg` |
| 11 Living hacia el jardín | `img/11.jpg` |
| 12 Cocina hacia el living | `img/12.jpg` |
| 13 Pasillo con luz cenital | `img/13.jpg` |
| 14 Dormitorio principal | `img/14.jpg` |

Además: maqueta blanca (vistas 1, 2, 4, 5 y 10), sin muebles ni plantas (2, 6, 11 y 12) y mañana, mediodía, atardecer y noche (2 y 11). En la página, cualquier vista se puede ver en cualquier modo y hora.

Límites del render, iguales en las dos versiones: una línea clara vertical donde un tabique llega al muro del frente (defecto de luz del visor, no de la casa); las uniones del siding miden 3 mm y de lejos no se ven; las vistas 1 y 9 esconden el bosque, que desde ahí tapa la casa; en la 9 se ve cuánto entierra el cerro el muro de atrás, con la pendiente estimada.

## 8. Recomendado y no hecho

Cosas que los especialistas piden, no chocan con nada decidido y no entraron en la V60. Cada una la decide Andrés.

| Qué | Quién | Costo con precios de la lista |
|---|---|---|
| Las dos luces del paso a la puerta con sensor | Luz | $7.990 |
| Focos cálidos (3000 K, el gemelo 74104) | Luz | −$40 por foco |
| Mesa del quincho 40 cm hacia los autos | Paisaje | Nulo |
| Lavamanos de visitas 10 cm hacia el WC | Habitabilidad | Nulo; verificar con el espesor real de la hoja |
| Burlete y sello inferior en las puertas escondidas | Habitabilidad | Sin precio en la lista |
| Refuerzos para cortinas sobre las ventanas del frente | Luz, habitabilidad, clima | Bajo; cortinas sin precio |
| Listones del frente cada 30 cm, sobre los pies | Materialidad | $53.000 |
| Polietileno por dentro de los muros de afuera | Clima | $133.790 |
| Ventilar el techo entre vigas | Clima | Malla $16.990; forros sin precio |
| Mosquiteros en las 14 hojas | Clima | Malla $50.970; marcos sin precio |
| Control solar en el estudio y la cocina (poniente) | Clima | $103.000 a $293.000 |
| Faldón de 30 cm contra el humo del quincho | Clima | $13.363 |
| Canaleta negra de hojalatería en vez de PVC café | Materialidad | Sin precio en la lista |
| Dren junto al árbol gris en tubo cerrado, zanja a mano | Paisaje | $17.000/m |
| Pasillo de atrás con caída a una cuneta | Aguas | ≈ 8 m³ a $5.000 |
| Estanque fuera de la vertical del corte | Aguas | Bajo |
| Dibujar fosa, drenes y desagüe de la piscina | Aguas | Ya están en la lista ($2,2 M) |
| Pasto sembrado en vez de rollo | Paisaje | Ahorro ≈ $805.000 |

## 9. Alternativas que chocan con algo decidido

Documentadas, no dibujadas. La decisión vigente se mantiene.

| Alternativa | Razón del especialista | Choca con |
|---|---|---|
| Alero de 40 a 60 cm al frente | Protege vidrios sin marco de la lluvia | Volumen y cubierta; rehace cálculo (viento) |
| Vidrios altos en los dormitorios 2 y 3, o quitar el de la suite | Ritmo o jerarquía del frente | Cielo plano; cálculo; sueño |
| Ventana del dormitorio 3 de 2,10 m | Dos anchos en vez de tres | El machón baja de lo que resiste |
| Paso de la suite: ventana de 0,70 × 1,40 | Tres ventanas iguales al costado | Cambia un vano: avisar al calculista |
| Clóset en el paso de la suite | 1,3 m³ de guardado | $595.000; planta decidida |
| Techo claro | 25 °C menos en la plancha | «Zinc negro» |
| Screen exterior en la suite | Sol de la mañana | «Nada de cierros» |
| Una lucarna practicable | Salida alta de aire | Lucarnas fijas; riesgo de filtración |
| Muro bajo de contención con talud 1,5 : 1 | Lo único que cumple mojado en suelo medio | «Sin muro de contención» |
| Cauce abierto con badén o alcantarilla | No embalsar agua contra la entrada | «El cauce se rellena» |
| Pasto solo en 100 m² | Menos de la mitad del agua | «Todo el espacio con pasto» |
| Reja en la piscina | Niños | «Nada de cierros» |
| Cielo bajo el techo de los autos | Esconde cables | ≈ $1,3 M; rehace cálculo (peso) |

## 10. Riesgos pendientes

1. **El corte del cerro.** `talud.py`: a 45° la seguridad con suelo mojado va de 0,63 a 1,36 y se pide 1,5. Las terrazas no están definidas. Nada en la V60 lo resuelve.
2. **El cauce.** Rellenarlo sin estudio hidráulico puede embalsar agua contra la entrada y el frente. Ni el relleno ni la excavación están validados.
3. **Pendiente sin medir.** 35 % estimado por fotos; lo leído va de 24 a 49 %. Cambia la excavación, el estanque y el corte.
4. **Estructura al límite.** Se volvió a correr la comprobación con los vanos y pesos de la V60 (`verifica60.txt`): cumple, con el muro del pasillo a 98 % en el apriete de su punta (17,4 de 17,7 kN; en la V59, 17,1). Sin firma.
5. **Estanqueidad del frente.** Paños fijos sin marco, sin alero: depende del forro y del sello. El detalle del vano es propuesta hasta que lo haga un hojalatero.
6. **Traslapo del siding.** 34 mm con tabla de 19 cm; falta la ficha de Volcan.
7. **Árbol gris.** El dren pasa a 0,7 m del tronco. La V60 solo aleja el pozo.
8. **Lucarnas.** 12 % de caída: el m² más caro y con más riesgo de filtración. No se tocaron (decisión vigente).

## 11. Validación profesional

En este orden; nada se excava ni se rellena antes del punto 5.

| # | Quién | Qué | Precio en la lista |
|---|---|---|---|
| 1 | Topógrafo | Curvas cada 0,5 m, perfiles del cerro, eje del cauce, rumbo real del frente | $450.000 |
| 2 | Ingeniero hidráulico y DGA | Cuenca, caudal, obra de cruce del cauce | Sin precio |
| 3 | Mecánico de suelos | Calicatas, talud seco, mojado y con sismo, infiltración | $550.000 el básico; el de talud, sin precio |
| 4 | Calculista | Firma de la estructura; dintel de los vidrios altos; listón a través de la lana; terrazas del corte | $1.100.000, solo la casa |
| 5 | Permisos | DOM, CONAF (corta de nativos), SEREMI de Salud (fosa) | — |
| 6 | Volcan | Traslapo mínimo y distancia de listones para 15,6 cm vistos | — |
| 7 | Hojalatero | Vano tipo, cortagotera, esquineros, lucarnas, con garantía escrita | Sin precio de mano de obra |
| 8 | Vidriero | Calzos y drenaje del paño fijo sin marco | — |
| 9 | Instaladores SEC | Eléctrico y gas | — |
| 10 | Arborista | Raíces del árbol gris frente al cimiento y al dren | — |

## 12. Cómo se comprobó

- `npm test`: 264 pruebas, todas pasan; 12 nuevas en `pruebas/v60.test.mjs`.
- `node herramientas/huella.mjs`: las versiones V56 a V59 no cambian.
- Estructura: `node expediente.mjs v60` y `python3 verifica59.py v60` terminan en «TODO CUMPLE»; el mismo programa reproduce `verifica59.txt` sin diferencias.
- Visor: escritorio (1440 × 900) y teléfono (390 × 844). Abre en la V60, cambia a la V59, pasa por los tres modos y lista las 14 vistas, sin errores.
- La V59 queda intacta: mismo archivo, misma huella. Se elige en la lista de versiones o con `?version=v59`.

Qué no se comprobó: nada de esto está publicado (ver la rama); en un teléfono real; con un navegador distinto de Chromium.
