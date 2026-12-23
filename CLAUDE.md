# Casa Melosilla

Proyecto personal de Andrés: comprar un terreno en **Melosilla (Casablanca, no es Chiloé)** y construir la casa de
Carla, Alicia y él para los próximos 25 años. Esta carpeta tiene la página donde se itera el diseño.

**Estado (2026-12-23):** V12 (la V11 más un techo de vidrio sobre el patio de acceso); V08 a V11 para comparar. Página en local. Railway queda para cuando Andrés lo pida; no publicar antes.
**Repo:** `metaforismos/casa-melosilla` (privado). Al cerrar cada sesión, commit y push: ahí se respaldan también las notas.
Los archivos de `local/` no se suben.

## Cómo se itera

1. Andrés anota sobre el dibujo (planta, fachada o corte) o lo dice en el chat.
2. Claude lee `datos/notas.json`, cambia el modelo, contesta en la nota (`{de: "Claude", texto, fecha}`) y la deja
   `resuelta` cuando Andrés ya decidió. La página se actualiza sola en unos segundos.
3. Un cambio de diseño es una **versión nueva**: copiar el último `modelo/vNN.json` al número siguiente (con su `id`, `nombre`, `fecha`,
   `resumen`) y editar esa. Las anteriores no se tocan. Los errores de copia de la lámina sí se corrigen en la misma.
4. `npm test` antes de dar por listo: medidas, vanos, muebles y todas las vistas.

Se levanta con `preview_start` → `casa-melosilla` (puerto 4400; configuración en `~/proyectos/.claude/launch.json`).

## Cómo está hecho

- **Un solo modelo** (`modelo/vNN.json`, en metros) del que salen planta, 6 fachadas, cortes en cualquier posición y 3D.
  Nunca dibujar una vista aparte: si algo no calza, se corrige el modelo.
- Techos: `alturas.techoAlto` es el alto en el bosque (y = 0) y `pendiente` positiva baja hacia el frente (V08), negativa hacia
  el bosque (V09). `techoAutos` es un plano aparte que baja hacia la derecha; la V08 no lo tiene.
- Techo de vidrio del patio (`techoPatio`, V12): se apoya en el muro del patio y baja hacia el frente; los pilares van frente a muro,
  no frente a ventanas (hay prueba). «Patio interior», para Andrés, es el patio de acceso.
- Cielo: plano a `alturas.cielo`, salvo los recintos de `cieloInclinado` (V11: `comun` y `dorm-1`), que quedan abiertos hasta el techo. Los tabiques que dan
  a ellos llevan `alto: "techo"`; `base` es para un muro que parte más arriba del piso (`sobre-galeria`).
- Vanos: `dintelA` inclina el borde de arriba (alto en el extremo `a`); dos vanos pueden ir uno sobre otro con 30 cm entre ellos.
  Desde `ante` 1,90 cuentan como altos y en la planta van en trazos por fuera del muro.
- `vigas`: `tramos` son `[x, y0, y1]`; corren del bosque al frente y calzan con los palillos de los vidrios altos (hay prueba).
  Si se mueve un vidrio alto, se mueven sus vigas. La sección es de referencia, no de cálculo.
- Ventana triangular: `dintel` igual a `ante` y `dintelA` según la pendiente del techo.
- `revestimiento`: `zinc` (V10) o madera si no se pone.
- Ejes: origen en la esquina ladera/suite; `x` hacia los autos, `y` hacia el frente, `z` desde el piso terminado.
- Cerro del 3D: `altoTerreno` en `geometria.js`. Sin parcela elegida usa 24 % (la 32 en el plano de venta; la 31 y la 33 suben más);
  al ubicar la casa, poner `terreno: { pendiente, inicio }` en el modelo.
- `publico/geometria.js` (cálculo, sin pantalla) → `dibujo.js` (SVG) y `tresd.js` (three.js). `app.js`: página.
- `servidor.mjs`: Node sin dependencias; solo escucha en este computador y no tiene clave. **Antes de Railway**: poner
  clave y mover las notas a un lugar que no se borre en cada deploy.

## Lo que pidió Andrés

Un piso integrado a la ladera · cuatro dormitorios · acceso central sin escalones · intervenir lo mínimo el bosque ·
galería que se sienta dentro del bosque · conservar el árbol de la derecha · estudiar un patio de luz · trabajar primero
la planta · **no inventar medidas** (lo supuesto se declara en `supuestos` del modelo) · mostrar siempre desde dónde se
mira · los renders anteriores se descartaron por errores.

## Fuentes y cuidados

- `docs/fuentes/Casa-U-V08.pdf`: láminas V08 (dicen «Chiloé» por error). `local/` (no se versiona): traspaso del 21-dic,
  presentación de Bosques de Melosilla y plano de venta de las parcelas 31, 32 y 33, que trae RUT de terceros.
- La planilla «Cubicación Casa Melosilla V17» (artifact `Rokz7yzAM3dJ26f4qug9Yx`) es de **otra casa**: sobre 17 pilares
  de acero, 128,8 m² interiores. No usar sus cantidades para la casa en U.
- **Terreno** (plano de venta, jun-2026, vectorial): el norte está arriba de la hoja; en la vista grande 250 m = 864,5 pt del PDF;
  curvas cada 2 m (duplicadas en el PDF) con cotas escritas como trazos cada 10 m. El cerro sube hacia el poniente: ≈ 360 m
  junto al camino de abajo (oriente) y más de 420 m arriba. En las tres parcelas lo más plano está en los primeros 60 m
  desde ese camino (menos de 4 m de desnivel bajo una casa de 31 × 12 m). Es lectura del plano, no levantamiento.
- Si la casa da la espalda al poniente, su derecha (los autos) queda al norte.
- Falta: parcela elegida y precio, ubicación y giro de la casa, normas de la comunidad y costo de obra.
- En Mando: `personales/casa-melosilla`. Terreno y obra no están en el plan de deudas ni en la meta de patrimonio.
