# Informe 3 · Luz natural y experiencia espacial (V59)

Medidas de `modelo/v59.json`; lux de `publico/dia.js` sobre la V59 (cielo despejado, sin bosque, frente al oriente: pueden errar al doble).

## 1. Diagnóstico

**Funciona**
1. **Corte del living** (corte C): cielo de 2,42 m en la cocina a 3,48 m al frente en 8,80 m. El espacio crece hacia el claro y la cocina baja queda como fondo. No necesita más vidrio (29 % sobre piso).
2. **Pasillo** (corte D): boca de 2,55 m (`sobre-pasillo`), después 3,09 a 3,25 m con dos lucarnas. Comprimir y soltar con luz cenital es el mejor momento interior de la casa. Al centro, unos 200 lux en la mañana y más de 1.100 al mediodía de verano.
3. **Eje de entrada**: la puerta (y 3,80–4,92) queda casi en línea con el pasillo (y 3,22–4,42); el living se abre a la izquierda.
4. **V9 y V10** (comedor, costado) quedan fuera del techo de la terraza, que termina en y = 6,00: reciben cielo abierto y sol de invierno.

**No funciona**
1. **Llegada de noche**: el sensor prende solo las siete luces del garage (x ≥ 24,14). Las dos del paso a la puerta (`terraza`, [19,09; 4,90] y [22,07; 4,90]) dependen del interruptor de adentro (x 17,9). Los últimos 5 m se caminan a oscuras.
2. **Sol bajo por los vidrios altos**: a las 9 h del equinoccio (sol a 16°) entra 11,2 m desde el dintel de 3,34 m: cruza los 8,80 m. En diciembre a las 9 h llega 6,2 m y cae sobre la cama de la suite. Sobre los vidrios altos quedan 14 cm de muro: la cortina no cabe si no se prevé hoy.
3. **TV del living** (muro x 10,8): tiene a V9/V10 justo enfrente, a 7,2 m, y recibe sol de mañana en invierno (5.300 lux en junio, 10 h).
4. **Luz artificial plana**: todo en cielo, 4000 K, sin atenuación, a 2,4–3,5 m. De noche, los 28 m² de vidrio fijo son espejos negros.
5. **Estudio**: 380–870 lux en la mañana; V4 (1,90 × 1,40) mira al talud y al poniente: sol sobre el escritorio en tardes de verano (17 h).
6. **Alturas sueltas**: recibidor 2,10 · puertas 2,16 · dinteles 2,20 · muro de madera 2,31 · boca del pasillo 2,55 · vidrios altos 2,60.
7. **Gradas y terraza descubierta** (y 6,00–9,10): sin ninguna luz.

## 2. Propuestas

Ninguna obliga a rehacer el cálculo estructural.

| Qué | Dónde | Imp. arq. | Imp. funcional | Costo | Complejidad | Mantención | Riesgo | ¿Recalcular? |
|---|---|---|---|---|---|---|---|---|
| 1. Paso a la puerta con el sensor | Pasar los focos [19,09; 4,90] y [22,07; 4,90] del grupo `terraza` a un grupo con sensor propio | Medio | Alto: se llega con luz | Bajo: un sensor, $7.990 | Baja | Nula | Bajo | No |
| 2. Luz cálida | Focos IDUN-E 74104 (3000 K) en vez de 74111; sellados en cálido; afuera, cálida | Alto de noche | Medio | Nulo: $1.870 contra $1.910 c/u. Afuera, sin precio en la lista (BOSCHETTO es 4000 K) | Nula | Igual | Bajo | No |
| 3. Luz baja en living, comedor y suite | Colgante sobre la mesa en vez del foco [16,53; 6,80] (cielo ahí 3,24 m); un enchufe comandado en living y otro en suite | Alto | Alto: escala y menos reflejo en los vidrios | Bajo: enchufe $3.850, interruptor $4.990; lámparas sin precio en la lista | Baja | Baja | Bajo | No |
| 4. Prever cortinas antes de cerrar muros | Refuerzo en los 40 cm entre 2,20 y 2,60 del muro `frente` (V11–V18) y sobre V9; en V12, V17 y V18, canal para roller en los 14 cm sobre el vidrio, con punto eléctrico | Medio | Alto: dormir, TV, sol bajo | Bajo hoy (refuerzos); cortinas sin precio en la lista | Media | Baja | Medio: si no se prevé, se improvisa | No |
| 5. Franja clara al pie del cerro | 18 × 1 m tras el muro `norte`, maicillo claro | Bajo | Medio: rebote a estudio, baños, logia, cocina | Bajo: $4.243/m², ≈ $76.000 | Baja | Barrer hojas | Bajo | No |
| 6. Una sola altura interior | Muro `recibidor` de 2,10 a 2,16 m (20 tablas, igual a las puertas) | Medio | Nulo | Nulo | Nula | – | Nulo | No |
| 7. Gradas con luz rasante | Dos puntos bajos en el canto de la terraza (y ≈ 9,10), con interruptor aparte | Medio | Medio: seguridad | Bajo; luminaria sin precio en la lista | Baja | Baja | Bajo | No |
| 8. Control solar solo donde rinde | Mantenerlo en V12, V17, V18 (5,25 m²) y lucarnas; decidir V11, V13–V16 (16,52 m²) al medir el rumbo | Medio: vidrio bajo sin tinte | Depende del rumbo | Ahorro posible: 16,52 × $62.500 ≈ $1,03 M | Nula | – | Medio: calor de verano; verlo con energía | No |

## 3. Fachada principal: A, B o C

- **A, estricto**: ordenar lo que ya hay. Todo el vidrio del frente en un mismo plano, dintel corrido en 2,20, forro negro mínimo. De noche la fachada es su interior: tabla blanca con luz cálida.
- **B, cálido**: la madera ya está, y contenida: doce marcos nogal y el muro de la terraza. Más madera al oriente, sin alero, es mantención sin ganancia de luz.
- **C, tectónico**: un retranqueo de 15 cm no da sombra útil (protege solo con sol sobre 78° en un vidrio de 0,74 m) y quita luz rasante. Marcos añadidos contradicen el vidrio sin marco ya decidido.

**Elijo A.** La fachada tiene ya tres ritmos (vidrios altos solo en suite y living, hojas nogal, salida de estufa): pide menos elementos, no más. La calidez la pone la luz (propuestas 2 y 3), casi sin costo.

## 4. No tocaría

Pendiente y corte del living · boca del pasillo en 2,55 · lucarnas, medida y lugar · V9 y V10 fuera del techo · policarbonato opal sobre la entrada · frente a oscuras, sin bañadores de fachada ni luz en el pasto: el bosque de noche es parte de la casa.

## 5. Alternativas no implementadas

1. **Vidrios altos en Alicia y dormitorio 3**: ordenarían la fachada, pero tocan la banda maciza del frente (rehace el cálculo) y despiertan a quien duerme.
2. **Alero o quiebravista al oriente**: no sirve con sol bajo (informe de energía) y choca con «la casa se abre».
3. **TV del living en otro muro**: evitaría el reflejo de V9; es decisión de Andrés. Se resuelve con cortina.
4. **Focos atenuables**: el IDUN-E elegido no atenúa; cambiar de modelo reabre una elección hecha.

## 6. Validación profesional pendiente

1. **Rumbo real del frente** (`terreno.frente`) y alto del bosque al frente: toda conclusión de sol y deslumbramiento depende de eso.
2. Estudio de luz natural con el bosque medido; los lux de aquí son guía.
3. Hojalatero que garantice las lucarnas con 12 %.
4. Instalador SEC: grupo con sensor, enchufes comandados, certificación de las luminarias.
5. Cotización de cortinas, colgante y luz de gradas: sin precio en la lista.
