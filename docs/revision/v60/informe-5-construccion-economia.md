# V60 · Informe 5: construcción y economía

Revisión independiente de la V59. Precios de `publico/materiales.json` y `docs/materiales/precios/`.

## 1. Diagnóstico

**Funciona.** Un volumen, un agua, sin alero (`alturas.alero: 0`) y toda el agua al cerro: canaleta de 18,2 m y tres bajadas de 110 mm en el muro `norte`, fuera de vista (F2). Canaleta de PVC a $4.750/m y bajadas a $5.000/m: lo más barato de la casa. En el frente (F1), antepechos a 0,80 y dinteles a 2,20 y 3,34 m: la alineación ya existe.

**No funciona o es frágil.**
- **Plano del vidrio sin definir.** El muro mide 0,20 m y el cerco de pino de 2 × 6" cubre 138 mm: faltan unos 6 cm de jamba sin detalle. En los renders de llegada y piscina los vanos se ven a ras: fachada plana.
- **Siding sin modular.** Con 16 cm a la vista, el antepecho (0,80) cae en junta y el dintel (2,20) no: 1,40 m son 8,75 tablas. Habrá tablas cortadas a lo largo sobre cada vano.
- **Paño fijo sin marco, sin alero, con rodón exterior de madera forrada** (supuesto 81): 28,1 m² a $42.744/m² más $35.000/m² de colocación. Barato, pero la estanqueidad depende de silicona y de un forro sobre madera.
- **Lucarnas** (`lucarnas`, 2 de 0,60 × 0,90, brocal 0,20): cerca de $1,87 M por 1,08 m² de vidrio (mano de obra $487.500 c/u, base $175.000, forro $65.000, vidrio $293.574/m²). El m² más caro y de mayor riesgo: 12 % de pendiente y 4,7 m de techo aguas arriba.
- **Techo de terraza** (`techoAutos`): zinc, policarbonato de 0,5 mm en siete filas de dos planchas con traslape de 20 cm, paño abierto y franjas de zinc, más `lluvia.canaletas[2]` de 2,92 m con tubo de 1,3 m casi horizontal: se tapa con hojas y rebalsa sobre el fuego.
- **Puerta de entrada**: vano de 1,12 × 2,20 (`autos`, 3,80–4,92); la primera opción de la lista es una hoja de 0,80 × 2,00 ($262.990). No calza.

## 2. Propuestas

| Qué | Dónde | Imp. arq. | Imp. funcional | Costo incremental | Complejidad | Mantención | Riesgo | ¿Recalcular? |
|---|---|---|---|---|---|---|---|---|
| Un solo plano de vidrio, en el OSB: retranqueo exterior de ~10 cm, con jamba y dintel en una lata negra en U con cortagotera y botaguas de 3 cm | 21 vanos; primero los 8 del `frente` | Alto | Membrana, cinta y botaguas en un plano; menos sellos | Bajo: los 37 m de jamba y dintel del frente ya están en «hojalatería» ($3.030/m) | Media: plantilla única | Baja | Medio: hojalatero | No |
| Modular el siding a 15,6 cm vistos: junta en 0,80 y 2,20, arranque en −0,13 | Cuatro muros exteriores, 131,6 m² | Alto | Menos cortes | Nulo: dos pallets cubren ~171 m² contra 145 con pérdida ($2.397.980) | Baja: tira de replanteo | Igual | Bajo; confirmar traslape con Volcan | No |
| Rodón exterior de perfil metálico negro en vez de madera forrada; el de pino queda adentro | Paños fijos del `frente` y `costado` | Medio | Sin madera a la lluvia | Sin precio en la lista (sale rodón de $583/m y barniz) | Baja | Menor | Bajo | No |
| Coronación frontal: una pieza de 24 cm con goterón de 3 cm, juntas en ejes de vano | Borde alto, y = 9,1, 18,2 m | Medio | No chorrea el siding | Bajo: ~$55.000 en lata | Baja | Baja | Bajo | No |
| Canaleta del fuego con caída a los dos lados, que descargue sobre las franjas de zinc; sin tubo | `lluvia.canaletas[2]` | Bajo | No se tapa | Nulo o negativo | Baja | Menor | Bajo | No |
| Policarbonato: traslape sobre costanera y butilo doble; cotizar plancha de un largo (6,1 m) | `techoAutos`, x 18,1–23 | Medio | Menos goteras | Sin precio para largo especial; hoy $133.560 | Media | Media | Medio | No |
| Lucarnas: planchas PV4 al largo (9,3 m), bandeja superior hasta el borde alto, lucarna entre nervios | `lucarnas` | Bajo | Estanqueidad | Sin precio (zinc liso extra) | Alta | Limpieza anual | Alto | No; confirmar vigas |
| Celosías a una sola altura (1,72–2,02) y puertas a ras | `banoAfuera`, `closetSolar`, `bodega` | Medio | Igual | Nulo | Baja | Igual | Bajo | No |
| Puerta de entrada de 1,00 × 2,20 en oregón, con fijo ciego de 12 cm | `autos`, vano 3,80–4,92 | Medio | Paso accesible | +$267.000 ($529.990) | Baja | Barniz | Bajo | No |
| Terraza con 1 % de caída hacia afuera y juntas cada 3 m | `exterior` terraza, 44,6 m² | Bajo | No entra agua bajo P2 | Nulo | Baja | Menor | Medio si se omite | No |
| Alero frontal de 40 cm (no recomendado) | Borde y = 9 | Medio | Sombra mínima | Medio: ≥ $220.000 en zinc, fondo y mano de obra, más refuerzo sin precio | Alta | Media | Medio | **Sí** (succión de viento) |
| Cielo bajo el techo de los autos (no recomendado) | `techoAutos`, 42 m² | Bajo | Esconde cables | Medio-alto: ~$1,3 M con fibrocemento de 8 mm | Media | Media | Medio | **Sí** (peso) |

## 3. Fachada principal: A, B o C

- **A, estricto:** siding modulado y coronación. Casi gratis, pero deja el vidrio a ras, sin sombra.
- **B, cálido:** madera al frente, sin alero, es barniz cada pocos años. Solo se justifica bajo techo: puerta de entrada y muro divisor ($216.000, ya en la lista).
- **C, tectónico:** aquí el retranqueo es gratis, porque el muro ya tiene 10 cm por fuera del OSB. Marcos salientes no: sin precio en la lista y otro encuentro que sellar.

**Elijo C, contenido, sobre la base de A**. De B, solo la puerta. La profundidad sale del orden de montaje, no de material.

## 4. No tocaría

Canaleta y bajadas al cerro; techo sin alero; posición de los vanos; PVC nogal en las hojas (la madera cuesta $290.000/m² contra $238.000 y pide barniz); techo exterior sin cielo, con fierro negro mate; grava en los autos.

## 5. Alternativas no implementadas

- **Una lucarna menos o ninguna**: ahorra hasta $1,87 M y el mayor riesgo de filtración. Choca con lo decidido (dos de 60 × 90).
- **Zinc en vez de policarbonato** sobre la mesa: un solo material, sin traslapes frágiles. Andrés eligió policarbonato.
- **Fijos con marco**: sello de fábrica; a $238.000/m² serían cerca de $5,5 M más. Decidido sin marco.

## 6. Validación profesional pendiente

- Calculista: firma de la estructura y vigas junto a las lucarnas.
- Hojalatero: detalle y garantía escrita de lucarnas, coronación y forro deslizante en la junta de 4 cm con la casa.
- Volcan: traslape mínimo y separación de listones para 15,6 cm vistos.
- Vidriero: calzos y drenaje del paño de 2,20 × 1,40 (77 kg) sin marco.
- DVP: largo máximo y fijación del policarbonato a 12 %.
- Hojalatería: la lista trae el material, no la mano de obra.
