# Casa Melosilla

Proyecto personal de Andrés: comprar un terreno en **Melosilla (Casablanca, no es Chiloé)** y construir la casa de
Carla, Alicia y él para los próximos 25 años. Esta carpeta tiene la página donde se itera el diseño.

**Estado (2026-12-23):** V08 cargada, página en local. Railway queda para cuando Andrés lo pida; no publicar antes.
**Repo:** `metaforismos/casa-melosilla` (privado). Al cerrar cada sesión, commit y push: ahí se respaldan también las notas.
Los archivos de `local/` no se suben.

## Cómo se itera

1. Andrés anota sobre el dibujo (planta, fachada o corte) o lo dice en el chat.
2. Claude lee `datos/notas.json`, cambia el modelo, contesta en la nota (`{de: "Claude", texto, fecha}`) y la deja
   `resuelta` cuando Andrés ya decidió. La página se actualiza sola en unos segundos.
3. Un cambio de diseño es una **versión nueva**: copiar `modelo/v08.json` a `v09.json` (con su `id`, `nombre`, `fecha`,
   `resumen`) y editar esa. Las anteriores no se tocan. Los errores de copia de la lámina sí se corrigen en la misma.
4. `npm test` antes de dar por listo: medidas, vanos, muebles y todas las vistas.

Se levanta con `preview_start` → `casa-melosilla` (puerto 4400; configuración en `~/proyectos/.claude/launch.json`).

## Cómo está hecho

- **Un solo modelo** (`modelo/vNN.json`, en metros) del que salen planta, 6 fachadas, cortes en cualquier posición y 3D.
  Nunca dibujar una vista aparte: si algo no calza, se corrige el modelo.
- Ejes: origen en la esquina ladera/suite; `x` hacia los autos, `y` hacia el frente, `z` desde el piso terminado.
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
- Falta: parcela elegida y precio, topografía, norte, normas de la comunidad y costo de obra.
- En Mando: `personales/casa-melosilla`. Terreno y obra no están en el plan de deudas ni en la meta de patrimonio.
