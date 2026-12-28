# ¿Aguanta la estructura de la V57?

27-dic-2026. Tres agentes calcularon por separado (peso y viento hacia arriba, sismo y viento de lado, fundación y cerro). Un cuarto intentó refutarlos con un programa propio. **No es un cálculo firmado:** los cuatro son Claude y usaron las mismas medidas del modelo. Sirve para llegar donde el ingeniero con los problemas ya encontrados.

**28-dic: las filas 1, 3 y 4 ya están dibujadas en la V58** (Andrés). Comprobada tal como quedó: se mueve 2,1 ‰ (tope 3) y la cruz más exigida va al 53 % (`calculos/estructura/verifica58.txt`). Los costos de esas tres filas son ahora los de la lista.

## Respuesta
1. **Con su propio peso, sí.** Ninguna viga ni pilar de la casa pasa de 60 % de lo que resiste, siempre que la unión de marco y pilar quede rígida.
2. **Con un sismo a lo largo de la casa, no cumple la norma.** En ese sentido hay solo dos cruces, las dos atrás, y nada une el frente con ellas.
3. **Se arregla sin mover ventanas, puertas ni muros:** cruces sobre el cielo y dentro de muros ciegos.
4. **Los arreglos suman cerca de $5 M** (± 30 %) sobre los $214,6 M de la obra. No incluyen el cerro.
5. **El cerro es lo que más plata puede mover:** de $0 a $20 M solo detrás de la casa, según lo que se mida.

## Qué hay que cambiar

| # | Qué | Por qué | $ M |
|---|---|---|---|
| 1 | Cruces en ocho paños del techo, cuatro cruces más en muros ciegos, tres postes escondidos con su zapata, y las cruces 6 y 7 de 16 a 19 mm (370 kg; la de 20 no se vende lisa) | Sismo a lo largo. El frente se mueve entre 9 y 28 mm (lo permitido es 11,5), y la cruz de la logia trabaja a entre 116 y 157 % | +2,6 |
| 2 | Pieza a cada lado de las ventanas del frente, de piso a cielo (278 kg si es de acero) | El viento sobre un muro de 4 m: la madera de 2×4 doble recibe dos a tres veces lo que resiste. **Falta saber si los paneles ya traen refuerzo** | +1,5 |
| 3 | Techo de los autos: vigas de fundación que unan sus cuatro zapatas | Sueltas, giran y el techo se mueve más de lo permitido | +1,0 |
| 4 | Techo de los autos: vigas de borde IPE 200, transversales 150×50×3, pilares 150×150×4 soldados arriba, apoyado en la casa a 4 cm, con unión que lo sujete a lo largo del muro y deslice solo hacia ella | Con los espesores supuestos no da. Pesa 1.940 kg contra 1.760 de la lista, y estos perfiles cuestan más por kilo | +1,8 |
| 5 | Fundación: zapatas de atrás a 70 cm de hondo en vez de 120 (menos la esquina 18; 0), las cuatro centrales del frente de 80 × 80 × 90, fuera la viga y 4,48 entre x 10,8 y 18, y fierro de 16 mm en 28 m de vigas | Más hondo no la hace más firme. **Vale solo si la calicata da suelo firme** (1,2 kg/cm²) | −1,4 |
| 6 | Viga principal a IPE 200 y los cinco marcos cortos a 3 mm (156 kg) | Sobran, una vez puestas las cruces | −0,3 |
| | **Total** | | **≈ +5** |

Aparte: una quinta cruz junto a la terraza si el suelo cede (+0,6), y refuerzo sobre y bajo las ventanas si los paneles no bastan (hasta +0,9). Acero puesto a $5.500 el kilo ($1.700 de material y $3.800 de montaje), sin cotizar.

## El cerro
1. Con la pendiente de las fotos (35 %), el corte de 45° a 1 m de la casa no cumple mojado, salvo en maicillo firme. Que se vea parado en verano no prueba nada.
2. Drenarlo bien ayuda mucho: así cumplen cuatro de seis suelos. Si no alcanza, un muro bajo (1,5 a 2 m) con el cerro más tendido encima.
3. Costo del muro detrás de la casa: $0 si el desnivel es el de la lámina de Franklin (1 m en 9), $0 a 10 M con 24 %, $7 a 20 M con 35 %. Siguiendo por la terraza y los autos, hasta $31 M. No está en el presupuesto. Reemplaza a los $25 a 90 M de `fondo-8m.md`, que eran con muro de alto completo.

## Antes de comprar acero u hormigón
1. **Medir el perfil del cerro** en tres líneas, hasta 15 m detrás del muro del fondo.
2. **Cuatro calicatas:** dos en el corte y dos al frente, de 2,5 m, con un mecánico de suelos.
3. **Preguntar a Franklin** si los paneles van parados y si traen refuerzo a los lados de las ventanas.
4. **Ingeniero calculista** con `calculos/estructura/expediente.json` y este informe. La ley pide su firma (la casa pasa de 100 m²). Tiene que comparar además con la V56, de madera y panel, que cuesta $17 M menos y tampoco está calculada.
5. **Fecha del permiso:** en febrero de 2027 empiezan a regir normas nuevas de sismo y viento, que no se leyeron.

En la obra: primero las cruces de muro y techo, después los paneles. Hasta entonces, tirantes provisorios.

## Dónde van las cruces nuevas
Comprobado contra el modelo: las cuatro caen en muro sin puertas ni ventanas.

| Cruz | Muro | Entre | Fierro y poste |
|---|---|---|---|
| n8 | Pasillo, lado de los dormitorios (y 4,48) | x 5,30 y 8,00 | 25 mm; poste 75×75×4 en x 5,30, a 2 cm de la puerta de Alicia |
| n9 | Paso de la suite (y 4,48) | x 1,35 y 4,10 | 25 mm; poste 75×75×4 en x 1,35 |
| n10 | Estudio–logia (x 9,20) | y 0 y 3,16 | 19 mm; pilares que ya están |
| n11b | Terraza (x 18), entre la ventana de la cocina y la puerta | y 2,08 y 3,16 | 25 mm; poste 100×100×4 en y 2,08 |

En el techo, 16 mm: cuatro paños al frente (x 0–4,1; 4,1–8; 10,8–14,1; 14,1–18), tres sobre el cerro (x 1,8–4,1; 4,1–6,3; 9,2–12,7) y uno sobre el pasillo (x 14,1–18). No tocan las lucarnas. El pilar x 15,35 sube 24 cm hasta la viga de techo.

## En qué se corrigió a los calculistas
1. «El frente se corre 28 cm» era del esqueleto pelado. Con la plancha atornillada y pies de verdad son 1 a 3 cm: igual no cumple. Ni contando los paneles en su mejor caso: el borde se mueve 1,44 veces lo permitido.
2. Las zapatas que «tiran hacia arriba» no son grave: las vigas de fundación las sujetan.
3. Cambiar la viga de arriba del frente no hace falta.
4. El viento levanta el techo menos de lo que decían (82 kN, no 117). Igual cada unión tiene que quedar apernada hasta la zapata, no solo apoyada.
5. El revisor contaba $3 M por el techo de los autos y la primera versión de este informe lo bajó a $0,9 M, diciendo que el acero ya estaba presupuestado. **Estaba mal:** comparaba 1.670 kg sin las vigas chicas bajo la plancha con 1.760 que sí las traían. Pieza por pieza son $2,8 M.
6. El revisor dejaba el techo de los autos libre a lo largo del muro. Así la punta junto a la casa se corre 37 mm y el centro 3,1 ‰ (tope 2). Sujeto en ese sentido, 1,2 ‰, y empuja a la casa menos de 1 kN por apoyo.

## Qué sigue sin saberse
- Suelo y pendiente → impacto: alto, muro del cerro, hondura de zapatas y quinta cruz → cómo se cierra: medir y calicatas.
- Peso que se cuenta para el sismo: 162 kN o, leyendo la norma a la letra, 253 → impacto: alto, faltarían cruces → cómo se cierra: decide el calculista.
- Placas, soldaduras y anclajes, sin dibujar → impacto: alto, todo lo anterior supone que resisten más que las barras → cómo se cierra: calculista.
- Refuerzo en los bordes de ventana, y si una pieza de 100 mm cabe en un panel de 114 → impacto: alto, $1,5 a 2,4 M → cómo se cierra: Franklin y ficha del panel.
- Cañerías en el muro de los baños, donde va la cruz 2 (se podría sacar) → impacto: bajo → cómo se cierra: al dibujar.

**Informes y cuentas:** `calculos/estructura/` (`gravedad`, `lateral`, `fundacion` y `revisor`, cada uno con `informe.md`; normas usadas en `normas.md`). `comprobar.py` prueba el programa contra 18 casos conocidos y `verifica.py` corre las cruces del revisor en el programa de los otros: 2,1 ‰ de movimiento (tope 3) y la cruz más exigida al 47 %.
