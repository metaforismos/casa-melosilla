# Informe 4 · Habitabilidad (V59 → V60)

Medidas en metros, sacadas de `modelo/v59.json`.

## 1. Diagnóstico

**Funciona**

- **Zona social** (planta): mesón–isla 1,14; isla–logia 1,04; isla–muro del recibidor 0,95; isla–sofá 1,85; sofá–sillas 0,97; sillas–muro de la terraza 0,86 (fondo de saco); sofá–estufa 0,93; chaise–TV 0,97. Justo, sin nudos.
- **Acceso**: P2 (1,12) bajo techo y sin escalón. El muro `recibidor` (1,60 × 2,10) tapa la cocina; 1,61 entre el mueble y la silla de cabecera. Con la suite abierta, desde la entrada se ve el paso, no la cama.
- **Baño de visitas**: antesala, WC tras segunda puerta, ventana propia; vecinos logia y estudio.
- **Piano**: sobre radier; cruzando el pasillo queda el clóset de Alicia (x 5,40–7,94) como colchón. Los muros que cargan llevan OSB, yeso RF 15 y tabla por cara.

**No funciona o queda al límite**

1. **Las ocho puertas escondidas tienen junta de 4 mm y ningún sello** (supuesto 72). Son el punto débil acústico: piano (P6), TV del living hacia P9, y no hay puerta entre living y pasillo.
2. **Dormitorio 3** (2,68 × 4,36): 0,64 a los pies y 0,52 frente a la TV (corte F). Aceptable para visitas. Su TV y la del living quedan espalda con espalda en `t-d3-living` (y 6,25–7,13 coinciden): cajas eléctricas enfrentadas perforan el muro.
3. **`t-d2-d3`** (cabeceras de Alicia y de visitas, espalda con espalda): en el modelo no lleva `alto: techo`, a diferencia de `t-suite-d2` y `t-d3-living`. Si se corta a 2,55, el entretecho (0,70 a 1,24 de alto, corte E) comunica las dos piezas.
4. **Baño de visitas**: la hoja P7 (radio 0,70 desde x 10,12; y 3,10) pasa, según mi medida, a 0,68 de la esquina del lavamanos (9,55; 2,73): sin holgura; verificar con el espesor real de la hoja.
5. **Ventilación**: dormitorios 2 y 3 con una sola hoja de 0,70 al frente; 5 renovaciones/h con puerta cerrada (meta 6), con un viento supuesto de 1,7 m/s sin medir (supuesto 44). Pasillo sin ventana, lucarnas fijas.
6. **Amanecer**: el frente mira al oriente, sin alero; ventanas de 2,90 × 1,40 y vidrio alto en la suite, sin lugar previsto para oscurecer (por sueño, no por privacidad).
7. **Guardado**: solo 0,73 m de aéreo en la cocina; despensa de 0,98 en la logia (0,44 es pellet); nada para maletas ni abrigos.

## 2. Propuestas

| # | Qué | Dónde | Imp. arq. | Imp. funcional | Costo | Complejidad | Mantención | Riesgo | ¿Recalcula? |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Burlete en el tope que ya forma la tabla y sello inferior retráctil; hoja maciza | P6 primero; luego P4, P8, P9 | Bajo (no se ve) | Alto | Bajo; sin precio en la lista | Baja, detalle de taller | Reponer burlete | Bajo | No |
| 2 | Correr el lavamanos 10 cm hacia el WC (y 2,18–2,63) | Baño de visitas | Nulo | Medio: P7 abre libre | $0 | Nula antes del radier | — | Bajo | No |
| 3 | Desfasar cajas eléctricas ≥ 40 cm y sellarlas; lana continua; nada de parlantes fijos al muro | `t-d3-living`, y 5,47–7,21 | Nulo | Medio | $0 | Baja | — | Bajo | No |
| 4 | Piano a 5–10 cm del muro, sobre tacos de goma | Estudio, `pasillo-cerro` x 6,38–7,90 | Nulo | Medio | $0 | Nula | — | Nulo | No |
| 5 | Confirmar que sube forrado hasta el techo; si no, cerrar el entretecho con yeso-cartón y lana (≈ 4,4 m²) | Sobre `t-d2-d3`, y 4,48–9,00 | Nulo | Alto | Bajo: ≈ $130 mil (`mo-tabique`, 4 `yeso-st10`, 1 `lana-50`) | Baja | — | Bajo | No; avisar al calculista |
| 6 | Cajón embutido en el cielo (≈ 12 cm) para roller de oscurecimiento; definir el vidrio alto de la suite | Dormitorios, junto al muro `frente` (x 0,62–10,32) | Medio | Alto | Bajo; sin precio en la lista | Baja antes del cielo | Baja | Bajo | No |
| 7 | Clóset en obra de 1,70 × 0,30, piso a cielo; el paso queda en 0,90 | Paso de la suite, cara cerro de `t-paso-dorm`, x 1,30–3,00 (libre del barrido de P4) | Bajo | Medio: ≈ 1,3 m³ | Medio: $595.000 (`closet-medida` × 1,7 m) | Baja | Baja | Bajo | No |
| 8 | Aéreos junto a la campana y sobre el refrigerador; isla con cajones por dos caras | Muro `norte` x 15,25–17,20; isla 1,55 × 0,95 | Bajo | Medio | Confirmar si `muebles-cocina` ($450.000/m, «de abajo y de arriba») ya los cubre | Baja | Baja | Bajo | No |
| 9 | Dejar refuerzo para una futura puerta escondida en la boca del pasillo | Vano de 1,20 bajo `sobre-pasillo`, x 10,80 | Bajo hoy | Alto si se instala; quita luz | Bajo; sin precio | Baja | — | Bajo | No |

## 3. Fachada principal: A, B o C

- **A (estricto)**: que nada interior ensucie el frente: cortinas embutidas (propuesta 6) y antepechos parejos a 0,80. Costo casi nulo.
- **B (cálido)**: la madera ya está donde la mano toca: marcos nogal y puerta de entrada. Más madera en un frente oriente sin alero es mantención sin ganancia de uso.
- **C (tectónico)**: retranquear el vidrio protege la hoja de la lluvia, pero con muros de 0,20 y sol bajo de la mañana sombrea poco, y complica el vidrio fijo sin marco.

**Elijo A**, tomando de C solo la precisión de encuentros (botaguas, profundidad pareja del vidrio). La habitabilidad del frente se juega adentro: oscurecimiento y ventilación.

## 4. No tocaría

Pasillo de 1,20 y lucarnas; baño de visitas en dos partes; posición de P2 y muro del recibidor; mesa centrada en su ventana; isla de 1,55; logia; vestidor y baños contiguos; estudio sin clóset; vanos de `pasillo-cerro` y `pasillo-frente` (cargan).

## 5. Alternativas no implementadas

- **Clóset de abrigos en la entrada** (V32, «entrada sin clóset»): resolvería abrigos y aspiradora.
- **Una lucarna o un vidrio alto practicable** (decisiones: lucarnas fijas, proyectantes «lo justo»): tiraje nocturno si el viento medido sale bajo.
- **Dormitorio 3 más ancho** corriendo `t-d2-d3` (V33; además carga): a costa de Alicia.
- **Hoja de escape en dormitorios** (25-dic): solo constancia, por el entorno de bosque.

## 6. Validación profesional pendiente

- Medir viento en el claro (verano, tarde y noche) y rehacer las renovaciones.
- Detalle de taller de la puerta escondida con burlete y sello inferior; prueba en P6 antes de fabricar las ocho.
- Calculista: altura real y forro de `t-d2-d3`; cruce de la cruz de fierro con cajas y lana en `t-d3-living`.
- Instalador eléctrico (SEC): desfase de cajas. Mueblista: alcance de «arriba y abajo».
- Accesibilidad: el baño de visitas (0,70 y 0,65) no es accesible; lo es el baño 2 (P5 de 1,00).
