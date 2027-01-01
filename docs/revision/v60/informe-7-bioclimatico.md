# Informe 7 · Diseño bioclimático (V59 → V60)

Juicio independiente. Supone lo del modelo: frente al oriente, autos al norte, cerro al poniente, suite al sur. `terreno.frente` no está definido: con otro rumbo, este informe se rehace. [E] es estimación mía, sin simulación.

## 1. Diagnóstico

**Funciona**
- **Frente al oriente, sin alero** (F1): 21,8 m² de vidrio (16,5 abajo; 5,3 en V12, V17 y V18). El sol entra de mañana, con aire fresco; a mediodía la fachada queda en sombra. Un alero no serviría (ya calculado). El control solar del frente, ya en la lista, es la herramienta correcta.
- **Comedor al norte** (F4): V9 y V10 (4,4 m², y 6,28–8,48) quedan fuera del techo de la terraza, que llega a y = 6. Es la única ganancia de invierno.
- **Envolvente**: 10 cm de lana entre pies y 5 cm de lana rígida por fuera en los cuatro lados, que corta el puente del Metalcon y de los 14 pilares; siding sobre cámara ventilada; lana del techo corrida bajo las vigas; poliestireno bajo el radier.
- **Viento**: la suite cruza sola con el suroeste (V20 y V21 al sur, hoja de V11). La terraza queda a sotavento.

**No funciona o falta**
- **Techo negro sin cámara** (cortes A, B, C): desde la V57 el zinc va directo sobre el OSB. Con U 0,35 supuesto, 168,6 m² entregan cerca de 2,7 kW en la tarde de enero [E], sobre los dormitorios. Los 15 cm entre vigas, sobre la lana, están cerrados.
- **Poniente** (F2): V4 del estudio (2,66 m² en 8,3 m²) y V7 de la cocina (1,28 m²) llevan vidrio común y reciben sol de 15 a 17:30 h, hasta que lo tape el cerro [E].
- **Condensación en muros**: con las condiciones de la norma (19 °C y 75 %; 4,8 °C afuera) el OSB queda a unos 10 °C y el rocío es 14,5 °C [E]. El techo lleva polietileno; los muros, no.
- **Noche de verano**: 14 hojas proyectantes sin malla; en el bosque nadie duerme con ellas abiertas.
- **Dormitorio principal**: V12 (2,90 × 0,74 m, a 2,60 m) no tiene cómo oscurecerse.
- **Paneles**: con triángulos de 15° al norte cada panel sube 0,45 m y en junio sombrea 0,69 m de la fila siguiente; el modelo los dibuja a 2 cm.
- **Quincho**: el humo que no sale por el paño de 2,98 × 1,30 m corre bajo el policarbonato hacia la mesa. Del opal no hay ficha.
- **Franja del cerro**: sin sol en invierno y con aire frío de ladera: calefont y cañerías en el punto de helada.

## 2. Propuestas

| # | Qué | Dónde | Imp. arq. | Impacto funcional | Costo | Complejidad | Mantención | Riesgo | ¿Recalcular? |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Ventilar los 15 cm entre vigas: ranuras de 2 cm con malla de 3 mm, entrada en el cerro (z 2,95) y salida bajo el forro del frente (z 4,03) | Techo, 18,2 m por lado | Bajo | Alto: un tercio menos de calor [E]; seca el OSB | Bajo: malla $16.990; forros sin precio | Media | Revisar malla | Medio: pavesas | No; el calculista valida perforar `metalcon.bordes` |
| 2 | Polietileno de 0,2 mm por dentro de los muros exteriores, unido al del techo | 131,6 m² | Nulo | Alto: condensación y fugas | Bajo: $133.790 | Baja | — | Bajo | No |
| 3 | Mosquitero metálico interior desmontable | 14 hojas, 11,35 m² | Bajo | Alto: ventilar de noche | Bajo: malla $50.970; marcos sin precio | Baja | Limpieza | Bajo | No |
| 4 | Control solar al poniente | V4 y V7, 3,94 m² | Nulo | Medio-alto en el estudio | Bajo: $103 mil (Winko) a $293 mil (CYPE) | Nula | — | Bajo | No |
| 5 | 5 cm más de lana en el techo (17 cm) | 168,6 m² | Nulo | Medio: 25 % menos de flujo [E] | Bajo: $428.870 | Baja | — | Bajo | No |
| 6 | Fijar los paneles: 10 en dos filas a 15° norte, 0,70 m entre filas, 1 m retirados del borde del frente | Techo de autos, x 22,94–30 | Medio | Medio: sin sombra entre filas | Nulo | Baja | Lavado | Medio: viento | Solo la succión en ese techo |
| 7 | Faldón de plancha negra de 30 cm bajo la viga del paño abierto, lado mesa | y = 1,20; x 19,09–22,07 | Bajo | Medio: retiene el humo | Bajo: $13.363 | Baja | Hollín | Bajo: 2,2 m libres | No |
| 8 | Refuerzo de madera para roller de oscurecimiento | Sobre V11 a V14 y V12 | Bajo | Medio: sueño | Bajo; roller sin precio | Baja | — | Bajo | No |
| 9 | Una lucarna practicable, mismo tamaño | Lado suite, 0,60 × 0,90 m | Bajo | Medio: salida alta de aire | Medio, sin precio | Alta, por el 12 % | Sellos | Alto: filtración | No |

## 3. Fachada principal: A, B o C

- **A**: no aporta ni quita al clima; deja todo al vidrio y a la cortina.
- **B**: madera al oriente, a 4 m y sin alero, recibe sol y lluvia de frente: barniz cada dos o tres años y más carga de fuego junto al bosque. Solo se justifica bajo techo, donde ya está.
- **C**: sin alero, el retranqueo es la única sombra y el único resguardo de la junta. Con el vidrio en el plano del OSB quedan unos 10 cm de telar (lana, cámara y siding): a las 10 h de enero sombrean cerca de 19 de los 140 cm [E] y protegen el rodón.

**Elijo C, con los medios de A**: misma pizarra y forro negro, sin marcos agregados. La profundidad sale del espesor del muro y no mueve ningún vano.

## 4. No tocaría

- La lana rígida exterior en los cuatro lados y el poliestireno del radier.
- El vidrio claro de V9 y V10.
- La cámara del siding con malla contra pavesas.
- El paño abierto sobre el fuego y el opal.
- El frente sin alero.
- Pellet, aire en la suite y paneles de 1.000 W.

## 5. Alternativas no implementadas

- **Techo gris claro**: no se ve desde el frente y bajaría unos 25 °C la plancha [E]. Choca con «zinc negro».
- **Screen exterior enrollable** en V11 y V12: lo más eficaz contra el sol de mañana. Choca con «nada de cierros».
- **V12 proyectante**: tiro nocturno en la suite. Choca con fijas sin marco.
- **Paneles coplanares** (6,8° al poniente): más limpio, 6 % menos al año y más en invierno. Choca con «se ajustan con perfiles».

## 6. Validación profesional pendiente

- Rumbo real del frente; sombra del cerro y los árboles a las 16 h de enero y a mediodía de junio.
- Memoria de condensación (Res. 1802) y transmitancias del DS 15, por evaluador.
- Fichas: factor solar del vidrio (supuesto 0,38), transmisión del opal, densidad de la lana rígida que sostiene los listones.
- Calculista: perforación de bordes y succión de paneles inclinados.
- Viento y humo medidos en el lugar; calefont contra heladas, por el instalador.
