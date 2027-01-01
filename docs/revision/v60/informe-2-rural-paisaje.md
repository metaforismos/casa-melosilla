# V60 · Informe 2: vivienda rural y paisaje

Revisión independiente de la V59. Medidas en metros, en ejes del modelo.

## 1. Diagnóstico

**Funciona**

- La casa se lee como galpón largo y bajo al pie del cerro: 30 m en una sola línea (18 + 5 + 7), un agua, piel oscura que retrocede contra el bosque (F1, «Llegada»).
- La terraza de 4,90 × 9,10 hace de corredor lateral: lugar intermedio, techado, por donde se entra. Las gradas de 4,30 m sirven de asiento hacia el claro.
- Instalaciones atrás y agrupadas entre x 11,9 y 17,2 (planza, calefont, bajada, gas). El frente queda limpio.
- Franja de grava de 1,03 m: corta el fuego y recibe el agua de un muro de 4,03 m sin alero.

**No funciona**

- **Árbol gris en riesgo.** Tronco en (−1,2; 8,5), ±1 m. El dren del costado (`lluvia.dren[0]`) corre por x = −0,5: a 0,7 m del eje del tronco. El cimiento corrido de orilla pasa a cerca de 1 m y el pozo de infiltración (−2,4; 11,9) queda a 3,6 m, bajo la copa (6,5 m de diámetro). La obra le corta raíces por dos lados y después las satura.
- **La puerta principal no se reconoce.** P2 está en el muro `autos`, y 3,80–4,92, perpendicular a la llegada: desde la huella (19,3; 29,4) no se ve. El frente de 18 m no tiene puerta. Al llegar a ella, el eje (y 4,36) coincide con la fila de sillas del quincho (y 4,35) y la cabecera de la mesa queda a 0,90 m: se lee como puerta de cocina al quincho.
- **Piscina pegada a la casa.** `piscina.rect` parte en y 11,8: 2,70 m del muro y 1,25 m de pasto entre su borde y la grava. La esquina del borde (18,3; 11,4) queda a 1,6 m del pie de las gradas. Sin cierre ni cubierta, y sin lugar para bomba y filtro.
- **Atrás, pasillo de servicio estrecho.** El corte es plano solo 1 m; el radier del gas llega a y −0,72: quedan unos 40 cm para pasar, con el dren debajo y un talud de 45° de 2,5 m (corte C, F2).
- **Agua.** 226 m² de pasto piden 1.100 a 1.400 l/día: un cuarto del estanque (5.400 l) cada día, más unos 29 m³ de piscina. No se conoce el caudal de la planza.
- **Primera cara.** Lo primero que se ve desde la huella es la boca de los autos: fibrocemento gris, clóset solar y 15 paneles con soportes sobre un techo que cae al otro lado.

## 2. Propuestas

| Qué | Dónde | Imp. arq. | Imp. funcional | Costo | Complejidad | Mantención | Riesgo | ¿Rehace cálculo? |
|---|---|---|---|---|---|---|---|---|
| Proteger el árbol gris | `lluvia.dren[0]`, tramo y 3,0–10,0: tubo cerrado en zanja a mano, pegado al sobrecimiento. Pozo de (−2,4; 11,9) a (1,0; 15,5), a 7,3 m del tronco. Cerco de obra de 3,25 m de radio | Alto | Alto | Bajo (dren: $17.000/m) | Baja | Nula | Bajo | No; el calculista detalla el cimiento junto a raíces |
| Piscina 2 m hacia el claro | `piscina.rect` a [10,9; 13,8; 17,9; 16,8]: 4,70 m al muro. Sigue centrada en el living. Definir lugar de bomba y filtro | Alto | Alto | Nulo | Nula | Igual | Bajo (tocón del árbol 1 a 0,6 m) | No |
| Sembrar el pasto y regar por sectores | `pasto`: mismos 226 m². Semilla en vez de rollo; un sector junto a casa y piscina y otro para el fondo, que se cierra en sequía | Bajo | Alto | Ahorro: rollo ≈ $997.000 contra 3 sacos ≈ $192.000 | Baja | Menor | Bajo (dos meses en cerrar) | No |
| Dar umbral a la puerta | P2: hoja de madera natural a medida. Mesa a x 19,40–22,40 (1,30 m libres). Una de las 13 lámparas sobre el eje y 4,36. Banco en el paño ciego de 1,36 m (y 4,92–6,28) | Alto | Medio | Bajo a medio; hoja a medida sin precio en la lista (oregón de 0,80: $262.990) | Baja | Aceite anual | Bajo | No |
| Ensanchar el pasillo de atrás | `terreno.corte` de 1,0 a 1,5 m entre x 11 y 18,2 | Medio | Alto | Bajo; cubicar la excavación adicional | Baja | Menor | Medio (talud sin estudio) | No |
| Oscurecer la boca de los autos | Cara de autos de `divisor`, `banoAfuera`, `bodega` y `closetSolar`: mismo tono pizarra | Medio | Nulo | Bajo; pintura sin precio en la lista | Baja | Repintar | Bajo | No |
| Cubierta de seguridad en la piscina | A ras, sobre `piscina.borde` de 0,40 | Bajo | Alto | Sin precio en la lista | Media | Media | Bajo | No |

## 3. Fachada principal: A, B o C

- **A.** Desde el paisaje es lo que el frente necesita: los 18 m ya son sobrios. Trabajaría solo el zócalo (sobrecimiento de 40 cm recto y a la vista entre matas) y los botaguas alineados.
- **B.** Madera solo donde hay mano y cuerpo: la puerta, el banco y el muro de la terraza, que ya es de madera. Es la lógica rural: galpón oscuro, corredor cálido.
- **C.** Retranqueos y marcos piden más espesor que los 0,20 del muro y obligan a tocar vanos calculados. Suma costo y juntas.

**Elijo B, acotado a la terraza y la puerta; el frente queda en A.** La calidez marca la entrada, que hoy no se reconoce, sin agregar nada a la fachada.

## 4. No tocaría

La línea de 30 m al pie del cerro; el techo único; la terraza como corredor de acceso; las gradas de 4,30 m; la grava de 1,03 m con su fila de matas; las instalaciones atrás; la ausencia de cierros; la entrada de autos libre.

## 5. Alternativas no implementadas

- **Pasto en unos 100 m²** junto a casa y piscina, y el resto como pradera sin riego. Baja el agua a menos de la mitad. Choca con «deja todo el espacio disponible con pasto».
- **Alero o corredor al frente.** Respuesta tradicional al sol y la lluvia; cambia la cubierta.
- **Reja en la piscina.** Es lo más seguro con niños; choca con «nada de cierros».
- **Puerta al frente.** Reabre la decisión de la V24 y el cálculo.

## 6. Validación profesional pendiente

- Topografía y mecánica de suelos: pendiente real (24 a 35 %), talud y dren.
- Arborista: especie, raíces y poda del árbol gris; replanteo de la esquina con él presente.
- CONAF: los árboles 2, 7 y 9 pueden ser nativos (quillay, maitén); verificar si su corta pide plan de manejo.
- Caudal y presión de la planza; agua disponible para riego y piscina.
- Reglamento de la comunidad y ordenanza municipal: distancias y cierre de piscinas.
- Norte real del terreno: sol sobre piscina, terraza y paneles.
- Calculista (cimiento junto al árbol) e instaladores SEC (gas, eléctrico).
