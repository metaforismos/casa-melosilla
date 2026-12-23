# Interiores, Casa Melosilla V23

## 1. Respuesta en 3 líneas
1. **Sí funciona por dentro.** Los pasos cumplen y las 7 puertas que giran abren a 90° sin topar. Lo débil es la cocina, el living sin muro para TV y el vestidor.
2. **El guardado no alcanza.** Faltan unos 4,5 m³ adentro y 6 m³ afuera. No hay nada para abrigos, aspiradora, herramientas ni bicicletas.
3. **Lo que más conviene:** un clóset de 2,65 m en la entrada. En los baños, además, hay que angostar dos ventanas, porque la mampara choca con el vidrio.

## 2. Recintos
Pasos **medidos** con script (±2 cm). Mínimos:
- **M:** cuadro normativo MINVU, abril 2026. 0,70 m de paso y 0,80 m entre muros o frente al mesón.
- **N:** guía NKBA 2022. 0,91 m de pasillo, 0,76 m frente a artefactos y 1,22 m para trabajar.
- **P:** criterio mío.

| Recinto | Medida y m² | Veredicto | Paso real (mínimo) | Problema |
|---|---|---|---|---|
| Galería | 14,00 × 1,20 · 16,80 | Bien | 1,20 (0,91 N) | No admite muebles: con 35 cm de fondo quedan 85 |
| Paso de la suite | 1,48 × 5,25 · 7,77 | Sobrado | 1,48 (0,91 N) | Pasillo sin uso; se aprovecha abriendo el vestidor hacia él |
| Dormitorio principal | 4,00 × 4,34 · 17,36 | Bien | 1,27 a cada lado de la cama (0,70 M); 1,78 a la TV | Ninguno; ojo a TV, 3,33 m |
| Vestidor | 2,44 × 2,58 · 6,30 | Mal usado | 1,91 frente al clóset (0,90 P) | Una barra: 1,11 m por persona |
| Baño suite | 2,44 × 4,04 · 9,86 | Bien | 1,26 frente al WC (0,76 N) | Caben tina y ducha |
| Dormitorios 2 y 3 | 3,18 × 3,88 · 12,34 c/u | Bien | 0,94 clóset–cama, 0,90 lado ventana, 1,14 pie | Con cama de 1,40 no cabe escritorio. Con una de 1,05 cabe bajo la ventana y deja 0,75 |
| Baño 2 | 2,28 × 3,88 · 8,85 | Sobrado | 1,56 frente al WC (0,76 N) | Ducha de 2,12 × 1,19, fuera de medida comercial |
| Oficina | 3,28 × 3,88 · 12,73 | Bien | 1,00 cama–escritorio (0,90 P) | La cama fija ocupa el lugar todo el año: mejor sofá cama. Clóset de solo 0,82 |
| Cocina | dentro de 63,03 | Chica de mesón | Isla–mesón 1,22 (1,22 N); isla–muro del hall 1,70; isla–muro de la logia 1,38 | Quedan 1,10 m libres en tres trozos (0,27, 0,65 y 0,18). No hay horno, campana ni lavavajillas dibujados |
| Comedor | dentro de 63,03 | Bien | Mesa–sofá 1,41; silla–sofá 0,85; silla–muro de la logia 0,76 (0,70 M) | Ninguno |
| Living | dentro de 63,03 | Falta muro | Sofá–ventana 1,75; sofá–terraza 1,56 | Ver punto 1 |
| Logia | 2,84 × 3,44 · 9,77 | Bien | 0,86 entre despensa y congelador (0,70 M) | No tiene lavadero |

1. **TV del living.** Frente al sofá hay solo ventana, a 2,20 m del ojo. El mayor muro ciego mide 1,30 m y una TV de 65" mide 1,45.
   - Corre la ventana del patio 52 cm hacia el comedor, de y 6,12–8,82 a **5,60–8,30**, sin achicarla. Quedan 1,80 m de muro.
   - Gira el sofá a `[21,00, 7,20, 21,90, 10,00]`. El ojo queda a 2,90 m, y la referencia para 65" es 2,69 m (SMPTE, vía AVPasión).
2. **Puerta de la logia.** La hoja corre por el lado de la cocina y deja una ranura de 14 cm junto al mesón. Hazla embutida en el tabique, hacia el comedor, y el mesón crece de 2,70 a **2,84 m**.
3. **Alto de puertas.** El modelo usa 2,10 m, pero las económicas miden 2,00 m (90 × 200 desde $41.990). Las de 2,10 que encontré parten en $144.990. Conviene hacer los vanos para hoja de 2,00.

## 3. Baño de la suite: tina y ducha caben juntas
| Pieza | Coordenadas |
|---|---|
| Tina empotrada 170 × 70 × 42, con base y faldón | `[0,10, 0,10, 0,90, 1,92]` |
| Ducha 120 × 80 | `[1,74, 0,10, 2,54, 1,30]` |
| WC (eje en y 1,95) | `[1,86, 1,75, 2,54, 2,15]` |
| Dos vanitorios de 80 juntos | `[0,10, 2,00, 0,58, 3,60]` |
| Torre de toallas | `[0,10, 3,64, 0,50, 4,12]` |

1. **Pasos comprobados:** tina–ducha 0,84; frente al WC 1,28; eje del WC a la ducha 0,65; hoja de la puerta abierta a vanitorio 1,10. Nada choca.
2. **Tina:** empotrada, de acrílico reforzado, 150 litros. La exenta cuesta más del doble y junta pelos y polvo por detrás.
3. **Ventana:** la tina queda en la esquina, con la ventana del costado casi centrada sobre ella y el vidrio desde 1,50 m.
4. **Cambio obligado:** la ventana del cerro (x 0,36–2,46) choca con la mampara en x 1,74. Déjala en **0,36–1,60**: baja de 1,47 a 0,87 m². Para energía: si una se abre, que sea esta, porque se alcanza sin pasar sobre la tina.
5. **Qué se pierde:** la ducha pasa de 2,22 × 1,25 a 1,20 × 0,80.
6. **Agua caliente:** llenar la tina a 40 °C pide unos 87 litros a 60 °C (cálculo mío, con agua fría a 12 °C). Energía debe dimensionarlo.

## 4. Baño 2 con shower door
1. **Ducha:** receptáculo 120 × 80 en `[12,34, 4,10, 13,14, 5,30]`, con mampara esquinada de dos hojas **correderas** de 1,98 m. La batiente ocuparía el paso. Es el mismo modelo de la suite: un repuesto sirve para los dos.
2. **Resto:** vanitorio de 120 en `[10,86, 1,52, 11,33, 2,72]` y WC en `[10,86, 3,02, 11,54, 3,42]`.
3. **Qué se gana:** la ducha libera 1,56 m². Ahí cabe un clóset de ropa blanca de 1,40 m en `[10,86, 3,90, 11,36, 5,30]`, con 0,98 m de paso.
4. **Cambio obligado:** la ventana pasa de x 11,40–12,60 a **11,42–12,24**, por la misma razón que en la suite.

## 5. Guardado
**Hoy.** Alto del modelo en clósets y despensa; el resto es supuesto. Cada clóset, con 2/3 de barra, 1/3 de repisas y maletero.

| Mueble | Frente × fondo × alto | m³ | Barra m | Repisa m |
|---|---|---|---|---|
| Vestidor | 2,22 × 0,58 × 2,30 | 2,96 | 1,48 | 5,9 |
| Clósets D2 y D3 | 1,84 × 0,56 × 2,30 c/u | 4,74 | 2,46 | 9,8 |
| Clóset oficina | 0,82 × 0,56 × 2,30 | 1,06 | 0,55 | 2,2 |
| Despensa logia | 1,65 × 0,41 × 2,10 | 1,42 | – | 8,3 |
| Bajo mesón e isla | 1,50 × 0,60 y 2,20 × 0,95, × 0,72 | 2,15 | – | 11,8 |
| Vanitorios | 1,60 × 0,45 y 1,08 × 0,48, × 0,60 | 0,74 | – | 2,7 |
| **Total** | | **13,1** | **4,5** | **40,7** |

**Lo que necesitan (estimado por mí, m³):**
1. **Adentro, 17,6:** ropa 5,5 · cama, toallas y temporada 1,6 · abrigos y botas 1,9 · aspiradora y limpieza 1,0 · despensa 1,5 · vajilla y ollas 1,8 · juguetes 1,0 · libros y papeles 1,0 · maletas y Navidad 1,5 · perro 0,25 · baños 0,5.
2. **Afuera, 6,0:** herramientas 2,0 · tres bicicletas 2,4 · una tonelada de pellet 1,5.
3. **Contraste externo:** la norma inglesa de vivienda pide 3,0 m² de guardado empotrado para 4 dormitorios. Aquí hay 1,96, el 65 %.

**Dónde ponerlo, por utilidad:**

| # | Lugar | Coordenadas | m³ | Para qué |
|---|---|---|---|---|
| 1 | Clóset de entrada | `[16,66, 1,50, 17,26, 4,15]` | 3,8 | Abrigos, botas, aspiradora, limpieza. Deja 1,10 m a la isla |
| 2 | Bodega metálica junto a los autos | `[37,20, 0,20, 39,33, 2,11]` | 7,9 | Herramientas, bicicletas, pellet. A 8 m del fuego |
| 3 | Despensa de cocina | `[21,49, 2,24, 21,94, 3,54]` | 1,4 | Comida. Deja 0,93 m a la isla |
| 4 | Vestidor en U | `[0,10, 4,26, 2,54, 4,84]` y `[0,10, 6,26, 2,54, 6,84]`, cajonera `[0,10, 4,90, 0,55, 6,20]` | +4,3 | De 2,22 a 4,88 m de frente |
| 5 | Ropa blanca del baño 2 | ver sección 4 | 1,7 | Sábanas y toallas |

1. Con el 1 y el 3 ya se cubre lo de adentro (18,3 m³). Con los cinco llegas a 24,3, holgado para 25 años.
2. El vestidor en U cierra el paso al dormitorio y abre 1,20 m hacia el paso de la suite (y 4,95–6,15). Uno se viste sin despertar al otro.
3. **Logia:**
   - Ducha de 80 × 80 para perro y botas en `[22,20, 0,10, 23,00, 0,90]`.
   - Mesón con lavadero en `[23,05, 0,10, 24,85, 0,70]`.
   - Secadora sobre la lavadora en `[24,10, 0,84, 24,79, 1,51]`.
   - Cama del perro en `[22,10, 2,22, 22,85, 2,95]`.
   - El saco de comida va en la despensa.

## 6. Insumos
Solo materiales, con IVA, **sin mano de obra, puertas ni artefactos que ya tengan**. Precios de easy.cl y sodimac.cl leídos el 23-dic-2026, varios en oferta. Las cantidades las confirma el constructor.

| Recinto | Para entrar a vivir | Subtotal | Definitivo (se suma) | Subtotal |
|---|---|---|---|---|
| Baño 2 | Shower door con receptáculo $204.990, columna $79.990, WC $79.990, vanitorio $199.990, griferías, espejo, extractor con sensor, porcelanato | $935.000 | Clóset de ropa blanca | $490.000 |
| Baño suite | Solo cañerías, puerta cerrada | $0 | Tina $259.990, shower door $204.990, WC $134.990, 2 vanitorios $239.980, cerámica, griferías, torre | $1.761.000 |
| Cocina | Bases de 120 y 80, cubierta postformada $164.990, lavaplatos, cocina a gas $189.990, campana, mesón inox de 180 como isla $219.990, despensa | $1.130.000 | Muebles a medida, cuarzo, encimera, horno, campana, lavavajillas | $5.473.000 |
| Logia | Ducha del perro, lavarropa, porcelanato, repisas | $543.000 | Mesón a medida y puertas | $977.000 |
| Clósets | Melamina y barras, con cortina | $408.000 | 12 m a medida más cajonera | $4.484.000 |
| Bodega | Metálica 213 × 191 | $350.000 | – | – |
| Piso y pintura | Radier afinado con sellador (149 m²), látex antihongos | $666.000 | Porcelanato símil madera $18.990/m², guardapolvo de PVC, esmalte al agua lavable | $5.093.000 |
| **Total** | | **$4,0 millones** | | **$18,3 millones** |

1. **Clósets y muebles a medida:** usé $350.000 por metro. Lo publicado va de $280.000 (un aviso, 2x3.cl) a $450.000 (Cronoshare, sin fecha). El cuarzo es estimación mía.
2. **Piso para perro, barro y 25 años:** porcelanato. El vinílico SPC de 5 mm cuesta lo mismo ($18.990/m²), pero se raya. Pide tránsito alto (PEI IV) y antideslizante: varios símil madera de tienda son de tránsito medio.

## 7. Por etapas
1. **Primer día:** baño 2 completo, cocina simple, logia con ducha del perro, clósets sin puertas, bodega y radier sellado.
2. **Dejar hecho aunque no se vea:**
   - Desagües y agua de la suite, el lavavajillas y la ducha del perro.
   - Ductos de extracción de los dos baños.
   - Enchufe en la isla y tubo para la TV del living.
   - Refuerzo de madera en los tabiques donde cuelgan muebles, TV y barra de apoyo.
3. **Mover ahora en el plano:** las tres ventanas, el vano del vestidor y la puerta de la logia. Después es romper.
4. **Comprar tina y receptáculos antes de vaciar la losa:** el desagüe cambia según el modelo.
5. **Puede esperar:** baño de la suite, muebles a medida, cuarzo, porcelanato en seco. Cuelga las puertas con 2 cm de holgura abajo para no cortarlas después.

## 8. Preguntas
1. ¿Pueden vivir un tiempo con un solo baño? **Recomiendo sí:** la suite queda con cañerías y se termina después.
2. ¿Quieren TV en el living? **Sí, de 65"**, corriendo la ventana 52 cm.
3. ¿De qué tamaño es el perro y duerme adentro? **Ducha a piso en la logia**, sirve para cualquiera.
4. ¿Les acomoda entrar al vestidor desde el paso y no desde el dormitorio? **Sí:** duplica el clóset.
5. ¿Para quién son el dormitorio 3 y la oficina? **Visitas y ropa de temporada** en el 3; sofá cama en la oficina.
6. ¿Qué artefactos traen y la lavadora es de carga frontal? **Traer todo** y medirlo. Si es de carga superior, la secadora no va encima.

### Supuestos y vacíos
- Volúmenes de guardado estimados por mí, sin inventario → impacto: medio, largo de clósets → cómo se cierra: preguntar al dueño.
- Bodega afuera, sin revisar permiso ni terreno → impacto: medio, lugar 2 → cómo se cierra: investigar (arquitecto).
- Calefacción y equipo de agua caliente sin definir; pueden ocupar la logia o pedir piso radiante → impacto: alto, logia, losa y tina → cómo se cierra: investigar (energía).
- Ventanas movidas o angostadas: falta ver estructura, luz y ventilación → impacto: medio, fachadas y baños → cómo se cierra: investigar (arquitecto y energía).
- Mano de obra no incluida → impacto: alto, los 60 millones → cómo se cierra: cotizar (constructor).
- No pude confirmar que el vanitorio de 80 (Emilia) traiga lavamanos → impacto: bajo, precio de la suite → cómo se cierra: cotizar.
- Muebles a medida y cuarzo con pocas fuentes → impacto: medio, nivel definitivo → cómo se cierra: cotizar.

### Reglas propuestas
- Ninguna mampara llega a una ventana: al menos 10 cm de muro entre las dos.
- Tina y receptáculos se compran antes de vaciar la losa.
- Vanos interiores para hoja comercial de 2,00 m.

**Fuentes:** [MINVU 2026](https://www.minvu.gob.cl/wp-content/uploads/2026/04/Cuadro-Normativo-Abreviado-Llamado-Adquisicion-Terrenos-2026.pdf) · [NKBA 2022](https://kb.nkba.org/uploads/2023/05/2023-DC-Guidelines-1.pdf) · [Norma inglesa de espacio](https://www.gov.uk/government/publications/technical-housing-standards-nationally-described-space-standard/technical-housing-standards-nationally-described-space-standard) · [AVPasión](https://www.avpasion.com/que-tamano-de-televisor-comprar-segun-smpte-thx) · [Shower door](https://www.easy.cl/shower-rectangular-style-blanco-198x120x80-cm-receptaculo-1513332/p) · [Tina](https://www.easy.cl/tina-70x170-cm-logic-norglas-1311819/p) · [Cronoshare](https://www.cronoshare.cl/cuanto-cuesta/hacer-vestidor) · [2x3](https://www.2x3.cl/servicios/articulo/STTVJlE-diseno-fabricacion-muebles-medida)

**Scripts:** en `/private/tmp/claude-501/s/160865240599/scratchpad/revision/interiores/`: `medir.py`, `propuesta.py`, `guardado.py`, `areas.py`, `insumos.py` y `precios.py`.