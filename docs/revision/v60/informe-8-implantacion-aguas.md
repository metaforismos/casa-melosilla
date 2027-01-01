# Informe 8 · Implantación, pendientes y aguas (V59)

Juicio independiente. Medidas de `modelo/v59.json` y `altoTerreno`. Ninguna cota del terreno está medida: todo es geometría estimada por fotos (±1 a 3 m).

## 1. Diagnóstico

**Funciona.** Piso 40 cm sobre el pasto; autos y terraza a nivel (entrada: 38 cm en 7,5 m, 5 %). Bajadas en tubo cerrado, aparte del dren; malla contra hojas; dren partido en x = 11,5. Ningún tubo al frente.

**No funciona o no está demostrado.**
1. **Corte** (cortes A, B, C; vista Terreno): 660 m³ en 471 m². El cerro queda a +2,58 en el muro del fondo; el talud de 45° nace a 1 m y sube 4,5 m hasta y = −5,6: su cresta queda 1,6 m sobre el alero trasero (2,95). `talud.py`: seguridad mojada 0,63 a 1,36 (se pide 1,5). Los «siete escalones de 30 cm» suman 2,1 m, menos de la mitad.
2. **Zanja de coronación mal ubicada**: `lluvia.corona` (y = −3,3; x = −3 y 32,4) cae en la cara del talud (+2,30 cortado contra +3,74 natural), no sobre la cresta.
3. **Pasillo trasero**: 1 m, plano, solo 15 cm bajo el piso terminado. Ahí llega toda el agua de unos 280 m² de techo, la filtración del talud y cualquier desprendimiento. Sin pendientes ni cuneta.
4. **Pozos**: el 1 (−2,4; 11,9) a 3,6 m del tronco del árbol gris y 3,8 m de la casa; el 2 (32; 7,2) a 2 m de la losa de autos, junto al relleno. Sin ensayo de infiltración.
5. **Estanque** (26; −22): 5,5 t en ladera de 35 % (84 cm de desnivel bajo su radier de 2,4 m), justo sobre el corte; la planza cruza la cara del talud (x = 23,6). Una fuga satura la cresta.
6. **Cauce**: la huella de 20 m por donde llegan los autos. En el modelo es un rótulo: sin eje, sección, cuenca ni caudal. Rellenarlo sin obra de paso embalsa el agua contra la entrada y el frente.
7. **Frente**: −0,25 parejo desde y = 9,6, una explanada perfecta que no existe. Piscina (1,5 m de hondo, a 2,7 m del muro) sin desagüe. **Fosa y drenes no están en el modelo**, solo en la lista ($2,2 M).

## 2. Propuestas

| Qué | Dónde | Arq. | Funcional | Costo | Complejidad | Mantención | Riesgo | ¿Recalcular? |
|---|---|---|---|---|---|---|---|---|
| Topografía antes de cualquier máquina | Tres perfiles hasta 15 m tras el fondo; cauce; frente | Bajo | Decide todo | Bajo, $450.000 | Baja | – | Bajo | No |
| No rellenar el cauce sin estudio hidráulico ni respuesta de la DGA; rotular «condicionado» | `claro.puntos`, `exterior` acceso | Bajo | Alto | Bajo; estudio sin precio en la lista | Baja | – | Alto si se omite | No |
| Zanja de coronación sobre la cresta, revestida, salida sobre bolón | `lluvia.corona`: y = −6,6; x = −4,6 a 34 (57 m; hoy 47) | Bajo | Alto | Bajo, $342.000 a $6.000/m; revestir, sin precio | Baja | Limpiar cada otoño | Bajo | No |
| Pasillo trasero 30 cm bajo el piso, 2 % hacia cuneta al pie del talud y 1 % desde x = 11,5 a cada costado | Franja y = −1 a 0 y vueltas | Bajo | Alto | Bajo (≈ 8 m³ a $5.000) | Baja | Baja | Bajo | No; avisar al calculista |
| Rebalses en los extremos de las canaletas | `canaletas[0]` x = −0,1; `[1]` x = 30 | Bajo | Medio | Bajo | Baja | Baja | Bajo | No |
| Pozo 1 fuera de la copa y a más de 5 m de la casa; lado autos: descarga con disipador al cauce | `pozos[0]` → (3; 14,5); `[1]` según topografía | Bajo | Medio | Bajo ($250.000 c/u, ya contado) | Baja | Baja | Medio | No |
| Estanque y planza fuera de la vertical del corte | `estanque.en` → x ≥ 34; planza por el costado | Bajo | Medio | Bajo | Baja | Flotador | Medio | No |
| Terrazas reales: bermas de 1 m con contrapendiente cada 1,5 m, definidas por el mecánico de suelos | y = −1 hacia atrás | Medio | Alto | Medio a alto: a 1,5 : 1 el corte sube a 6,2 m y llega 10,3 m atrás | Media | Media | Alto | No la casa; sí el corte |
| Dibujar fosa, drenes y desagüe de piscina; pasto 2 % alejándose; borde de piscina 5 cm sobre el pasto | Elementos nuevos; `piscina` | Bajo | Medio | Bajo | Baja | Baja | Bajo | No |

**Modelo honesto**: `terreno.pendiente` como rango (24 a 49 %, banda en los cortes) y rótulo «estimado, sin topografía»; frente «sin medir», no plano; cauce como línea con ancho «sin medir»; talud «geometría por definir», no 45° como solución.

## 3. Fachada principal: A, B o C

- **A**: cuida el encuentro con el suelo: zócalo continuo de 40 cm, grava de 1 m, suelo que aleja el agua.
- **B**: madera al pie de un cerro sombrío y húmedo es mantención; solo sobre 0,80 m, donde ya está el nogal.
- **C**: retranqueos y marcos son repisas para agua y hojas; exigen goterones precisos.

**Elijo A**, tomando de C solo el goterón y el zócalo. La plata debe ir al cerro, no a la fachada.

## 4. No tocaría

Piso 40 cm sobre el pasto; autos y terraza a nivel; bajadas separadas del dren; dren en dos ramas; malla contra hojas; árbol gris; muros y vanos.

## 5. Alternativas no implementadas

- **Muro bajo de 1,5 a 2 m con talud 1,5 : 1**: lo único que `talud.py` hace cumplir en suelo medio. Choca con «sin muro de contención».
- **Cauce abierto con alcantarilla o badén**. Choca con «el cauce se rellena».
- **Separar la casa del cerro o reducir el fondo**. Choca con 18 × 9 m y el árbol gris como esquina.
- **Techo hacia el frente**: saca el agua del pie del talud. Choca con la cubierta decidida y «ningún tubo al frente».

## 6. Validación profesional pendiente

En orden; nada se excava ni rellena antes del punto 5:
1. **Topógrafo**: curvas cada 0,5 m, perfiles, eje y sección del cauce ($450.000).
2. **Ingeniero hidráulico**: cuenca, caudal de crecida, eje hidráulico, obra de cruce; consulta a la DGA (Código de Aguas, arts. 41 y 171; confirmar). Sin precio en la lista.
3. **Mecánico de suelos**: calicatas en corte, frente, cauce y estanque; cohesión, fricción, napa, infiltración; estabilidad seca, saturada y sísmica ($550.000 es el estudio básico; el de talud, sin precio).
4. **Calculista**: fundación, terrazas, piscina, radier del estanque, cruce ($1.100.000, solo la casa).
5. **Permisos**: DGA (cauce); CONAF (corta de nativo, Ley 20.283; el vendedor ya cortó tres el 28-dic: aclarar); DOM (edificación con cálculo y suelos; condición rural); SEREMI de Salud (fosa).
6. **En obra**: compactación ensayada por capa; visto bueno del mecánico de suelos al corte antes de fundar.
