# Informe 6 · Materialidad y detalles constructivos (V59 → V60)

Medidas de `modelo/v59.json`; precios de `docs/materiales/precios/`. Cotas z desde el piso terminado.

## 1. Diagnóstico

**Funciona**
- Una sola piel (siding pizarra, 131,61 m² netos) y un solo metal (zinc negro). Ningún tubo en el frente: las tres bajadas van en `norte` (x 2,00 · 9,10 · 13,40).
- Dinteles bajos a 2,20 y vidrios altos del frente a 2,60–3,34 (vista F1): hay orden para modular.
- El paquete (OSB 11 + lana 50 + listón 41 + tabla 6 mm) deja el vano unos 10 cm hundido sin costo.

**No funciona o está sin definir**
- **La hilada de 15,8 cm (`SIDING`) no calza con los vanos.** Los tramos 0,80→2,20 (1,40), 2,20→2,60 (0,40) y 2,60→3,34 (0,74) piden 8,86 · 2,53 · 4,68 hiladas. Ninguna exposición única ≤ 16 cm calza las cuatro líneas: 0,40 y 1,40 solo comparten 20, 10 o 5 cm.
- **3,66 m no es múltiplo del listón:** 3,66 / 0,40 = 9,15. Las juntas de tope caen en el aire.
- **En `frente` los pies de Metalcon van cada 30 cm y los listones cada 40:** tres de cada cuatro listones quedan atornillados solo al OSB, a través de 5 cm de lana.
- Sin dibujar: arranque inferior, coronación, esquinas, cortes en cuña de los costados (12 %), entrada y salida de la cámara, parteluz entre paño fijo sin marco y hoja de PVC.
- `frente` no tiene alero (`alero: 0`): toda la lluvia baja por la fachada sobre vidrios sin marco contra rodones de madera.
- La canaleta de la lista es de PVC café («no encontré negra»): contradice la perfilería oscura.

## 2. Propuestas

Rec. = ¿rehace el cálculo estructural?

| # | Qué | Dónde y medidas | Arq. | Funcional | Costo | Complejidad | Mantención | Riesgo | Rec. |
|---|---|---|---|---|---|---|---|---|---|
| 1 | **Modular desde z = 0,80, igual en los cuatro muros** | 6 hiladas de 160 mm (−0,16→0,80); 9 de 155,6 (0,80→2,20: antepecho y dintel exactos en V2, V4, V9, V11, V13–V16, V20, V21, P1, P2); en `frente`, 10 de 159 (2,20→3,79, bajo cubierta). 25 hiladas; diferencia máxima 4,4 mm | Alto | Sin tiras angostas ni rebajes frágiles en dinteles | Nulo: 2 pallets (300 tablas) alcanzan para unas 260 | Baja: regla de hiladas marcada en obra | Igual | Bajo | No |
| 2 | **Tabla cortada a 3,60 m y juntas en módulo de 1,20 m** | 3,60 = 9 × 0,40 = 12 × 0,30. Traba a tercios (1,20). Junta a tope de 3 mm sobre listón doble, con lámina negra detrás, sin sello a la vista. Ninguna junta en machones (0,72 a 1,36 m): piezas enteras. De una tabla salen 1,05 + 1,05 + 1,36 | Medio | Juntas firmes y secas | Nulo (1,6 % de recorte, dentro del 10 %) | Baja | Menor: sin sello | Bajo | No |
| 3 | **Listones del frente cada 30 cm, sobre los pies** | `frente`: 61 listones en vez de 46, tornillo largo al Metalcon | Bajo | Alto: la piel no cuelga del OSB | Bajo: +59 m de 2 × 2", unos $53.000 | Baja | — | Bajo | No |
| 4 | **Vano tipo, uno solo para los 21** | Vidrio en el plano del OSB; mocheta exterior de 10 cm forrada en lata negra. Botaguas con 15 % de caída, testeros doblados, sale 3 cm con doblez de 2,5 (`botaguas`); cinta de butilo bajo él. Cortagotera metido tras la membrana, con 10 mm libres a la tabla, sin sello. Parteluz de 5 cm forrado entre fijo y hoja nogal | Alto | Alto: es donde entra el agua | Bajo: ya está en «hojalatería» ($3.270/m, referencia) | Media: hojalatero con plantilla | Revisar sellos cada 5 años | **Medio-alto** | No |
| 5 | **Arranque con perfil perforado y goterón** | Canto inferior a −0,16: tapa 16 cm la unión solera–radier y queda 24 cm sobre la grava. Ranura continua de 10 mm con malla metálica. En `autos`, 5 hiladas de 150 y término a +0,05 sobre el porcelanato | Medio | Alto | Bajo | Baja | Baja | Bajo | No |
| 6 | **Coronación: un forro negro de 28 cm** | `frente`: 24 cm de canto más 4 de bajada con goterón, a 25 mm de la tabla; detrás, salida de aire de 15 mm con malla. `costado` y `autos`: mismo forro siguiendo el 12 %, bajando 8 cm para tapar las puntas de los cortes en cuña (ninguna de menos de 3 cm) | Alto | Ventila la cámara | Bajo: cabe en un desarrollo de 402 mm | Media | Baja | Medio | No |
| 7 | **Esquinero metálico negro de 35 × 35 mm** | Cuatro esquinas (2 de 3,95 y 2 de 2,87 m); tablas a tope con 3 mm. Sin inglete: en 6 mm se quiebra | Medio | Protege cantos | Nulo: en la lista | Baja | Baja | Bajo | No |
| 8 | **Canaleta y babeta de hojalatería negra** | `lluvia.canaletas[0]`, 18,2 m. Babeta de 15 cm tras el siding donde `techoAutos` toca `autos` (y 0→6) | Medio | Alto | Sin precio en la lista (la de PVC: $4.750/m) | Media | Limpiar antes del invierno | Bajo | No |
| 9 | Vidrios altos a 2,677–3,313 (4 hiladas justas) | V12, V17, V18: 63,6 cm en vez de 74; −0,74 m² de vidrio | Medio | Menos luz | Nulo | Baja | — | Bajo | **Sí** (cambia el vano) |

## 3. Fachada principal: A, B o C

- **A, minimalismo estricto.** Propuestas 1 a 7: hiladas que calzan, juntas en módulo, mocheta negra de 10 cm, forro único. No agrega material.
- **B, minimalismo cálido.** La madera ya está: marcos nogal y rodón interior. Más madera en un frente sin alero y junto al bosque es barniz cada dos años y carga de fuego.
- **C, minimalismo tectónico.** Marcos salientes o retranqueos nuevos suman dobleces, sellos y puntos de falla; la sombra que busca ya la da el espesor de la cámara.

**Elijo A.** La precisión de los encuentros es todo el proyecto de fachada; la profundidad de C viene incluida en el muro y la calidez de B está en las hojas nogal.

## 4. No tocaría

- Siding pizarra horizontal, zinc negro y cámara ventilada con lana mineral por fuera.
- Posición de los vanos y simetría del living.
- Bajadas solo en el cerro; alero cero (lo resuelve la hojalatería).
- Borde de cubierta de 24 cm (`espesorTecho`): adelgazarlo es cambiar la cubierta.

## 5. Alternativas no implementadas

- **Alero de 40–60 cm al frente:** protegería los vidrios sin marco, pero cambia volumen y cubierta.
- **Marco perimetral de aluminio en los paños fijos del frente:** más seguro que el rodón; contradice «fijas sin marco».
- **Calce exacto de 2,60 y 3,34 con hiladas de 133 y 148 mm:** la franja angosta se nota en 18 m; descartada.

## 6. Validación profesional pendiente

- Ficha Volcan: traslape mínimo (supuse 30 mm), distancia de listones, junta de tope sin sello, tornillo.
- Calculista: fijación del listón a través de 5 cm de lana (peso de la piel, viento, sismo) y propuesta 9.
- Fabricante de ventanas: V12 (54 kg) sobre rodón, drenaje, parteluz y ancho real del marco nogal.
- Hojalatero: plantillas de botaguas, cortagotera y coronación.
- Prueba de manguera en un vano del frente.
