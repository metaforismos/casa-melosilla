# Informe 1 · Composición y proporciones (V59 → V60)

Medido sobre `modelo/v59.json`; vistas F1 a F4 y «Llegada».

## 1. Diagnóstico

**Funciona**
- **Tres líneas limpias en F1**: antepecho 0,80, dintel 2,20 y vidrios altos 2,60–3,34 en los 18 m. Cada vidrio alto mide lo mismo que su ventana (V12 = V11 = 2,90; V17 = V15 y V18 = V16 = 2,10).
- **Proporción vidrio/muro**: 21,8 m² de vidrio en 72,5 m² (18 × 4,03): 30 %. En la franja 0,80–2,20 el vidrio ocupa 11,8 de 18 m (66 %): se lee como banda, no como perforaciones.
- **Machones**: 0,62 · 1,05 · 1,05 · 1,36 · 1,20 · 0,92 m. El más ancho (1,36) cae en el muro `t-d3-living` y marca el paso de dormitorios a zona social; el de 1,20 es el eje de la estufa.
- **Volumen y cubierta liviana**: 18 m macizos contra 12 m abiertos (3:2); el techo de terraza y autos llega a 3,60 m, 43 cm bajo los 4,03, y su borde queda en y = 6, 3 m detrás del frente. La casa manda.

**No funciona**
- **El siding no calza con los vanos**: con 158 mm a la vista (`SIDING`), 0,80, 2,20, 2,60 y 3,34 caen a media tabla (5,06 · 13,9 · 16,5 · 21,1 hiladas).
- **Jerarquía invertida**: la suite tiene 38 % de vidrio (6,21 m² en 4,10 m), la zona social 31 % (8,99 m² en 7,20 m) y Alicia con el dormitorio 3, 24 %. Las ventanas más anchas (2,90) son de dormitorio.
- **Tres anchos** (2,90 · 1,80 · 2,10): 1,80 y 2,10 se parecen demasiado para leerse como intención.
- **Paño ciego superior**: 8,16 m (x 3,52–11,68) por 1,59 m de siding sobre Alicia y dormitorio 3; es el 45 % del largo. Es honesto (cielo plano a 2,55), pero pide una piel impecable.
- **Hojas nogal sin regla**: cinco marcos de 10,5 cm (`MARCO`) en x 2,82 · 6,77 · 8,52 · 11,68 · 16,48, con dos anchos (0,70 en dormitorios, 0,60 en living y comedor).
- **Profundidad sin definir**: el modelo no fija el plomo del vidrio; sin alero, una fachada de 4 m con vidrio a ras queda plana y expuesta.
- **F3**: V19 (0,86 × 1,10, antepecho 1,10) a 51 cm de V20 (0,70 × 1,40, antepecho 0,80): dos formas distintas pegadas.
- **Bajo el techo de autos**: baño exterior, bodega y muro de madera llegan a 2,31–2,36 m; clóset solar y dinteles, a 2,20.

## 2. Propuestas

| # | Qué | Dónde y medidas | Impacto arq. | Impacto funcional | Costo | Complejidad | Mantención | Riesgo | ¿Recalcular? |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Modular el siding con los vanos | Tabla a la vista de 140 mm (traslapo 50), arranque en z = −0,04. Juntas en 0,80 y 2,20 exactas; vidrios altos V12, V17, V18 de 2,60–3,34 a **2,62–3,32** | Alto | −0,28 m² de vidrio alto (4 %) | Bajo: 13 % más de tabla; 145 → 163 m², caben en dos pallets si rinden 87 m² (con 70, no). Mano de obra ≈ $0,29 M (13 % de $17.000 × 131,6 m²) | Baja: trazado previo | Igual | Bajo | No (anchos iguales); avisar |
| 2 | Un solo plomo de vidrio, retranqueado | Los 21 vanos: vidrio al eje del perfil de 90 mm, unos 10 cm detrás de la cara del siding (listón 41 + placa 11 + tabla). Jambas y dintel en forro negro liso, botaguas ya previsto | Alto | Sombra propia; sello y rodón protegidos | Bajo: forro más ancho; sin precio en la lista para ese desarrollo | Media | Menor | Medio: sellos de esquina | No |
| 3 | Sombra bajo la casa | `frente` y costados: sobrecimiento de 0,40 a plomo de la estructura; el siding baja 4 cm y vuela unos 6 cm | Medio | Cortagotera | Nulo | Baja | Menor | Bajo | No |
| 4 | Paño ciego sin parches | `frente`, x 3,52–11,68, z 2,20–3,79: traba regular de juntas, ninguna en línea con una jamba; machones en piezas enteras (todos miden menos de 3,66 m) | Medio | — | Nulo | Baja | Igual | Bajo | No |
| 5 | Una sola hoja en el frente | V15 hoja 11,68–**12,38**; V16 hoja **16,38**–17,08 (0,70 como los dormitorios) | Medio | Más aire; quedan a 2,00 m de la salida de la estufa | Bajo: +0,28 m² × ($238.000 − $93.000) ≈ $41.000 | Baja | Igual | Bajo | No |
| 6 | Tres ventanas iguales en F3 | `costado`, V19: de 0,86 × 1,10 a 0,70 × 1,40 fija, y 3,48–4,18, antepecho 0,80 | Medio (F3) | Luz equivalente (0,98 contra 0,95 m²); revisar muebles bajo 1,10 | Nulo | Baja | Igual | Bajo | El vano se angosta: avisar |
| 7 | Línea de 2,20 bajo el techo de autos | `banoAfuera`, `bodega` y `divisor`: tope a 2,20 | Bajo | Ninguno (puertas a 2,00) | Ahorro menor | Baja | Igual | Bajo | No |

## 3. Fachada principal: A, B o C

- **A, estricto**: propuestas 1, 3, 4, 5 y 6. Ordena con trazado, casi sin plata.
- **B, cálido**: la madera ya está: cinco hojas nogal, 4,9 m² (7 % del frente). Sumar más rompería el silencio; B se reduce a disciplinarlas (5).
- **C, tectónico**: marcos salientes o cajones serían ornamento y costo. Lo único que vale es el retranqueo parejo (2) y el vuelo sobre el sobrecimiento (3).

**Elijo A, con la profundidad de C (propuesta 2).** A la fachada le falta precisión, no recursos: tabla, vano y sombra alineados envejecen bien y los ejecuta la mano de obra disponible.

## 4. No tocaría

- Dintel 2,20 y antepecho 0,80 corridos; anchos y simetría del living.
- V12 sobre la suite: con V17 y V18 enmarca el paño ciego.
- El paño ciego: no se «rellena».
- Borde de 0,24 sin alero ni canaleta; retiro de 3 m del techo de terraza.
- Grava de 1 m y plantas de 0,50 m.

## 5. Alternativas no implementadas

- **Vidrio alto solo en la zona social** (quitar V12) o **vidrios altos sobre Alicia y dormitorio 3**: darían jerarquía o ritmo. Chocan con «vidrios altos en living y dormitorio principal» y con el cielo plano; lo segundo suma vidrio y rehace vigas.
- **Ventanas de dormitorio más angostas que las del living**: choca con «la del frente es igual a la de Alicia» y con los 2,10 simétricos.
- **Marco oscuro por fuera en las proyectantes**: el frente sería más silencioso; choca con el nogal decidido.
- **V14 a 2,10 m** (dos anchos en vez de tres): deja un machón de 0,90 m, bajo los 0,95 que necesita para resistir. Obliga a recalcular; descartada.

## 6. Validación profesional pendiente

- Calculista: nuevos altos de V12, V17, V18 y V19.
- Volcan: traslapo de 50 mm y fijación a 140 mm.
- Proveedor de ventanas y hojalatero: detalle del retranqueo, apertura de la proyectante dentro de él y sellos.
- Paño de prueba en obra (un machón con ventana) antes de comprar.
- Rendimiento real del pallet.
