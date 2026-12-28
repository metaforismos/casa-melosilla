# Materiales y cotizaciones

Página privada (solo la cuenta de Andrés): https://claude.ai/artifact/274jn5SDtUFBVQQx8GjAvU. Aquí van la mano de obra y el total. El sitio del plano, que es abierto, muestra solo los materiales (`publico/materiales.json`, que escribe el mismo `armar.mjs`).

- `cantidades.mjs`: cuánto se necesita de cada cosa. Sale del modelo; lo que no está dibujado dice «estimado».
- `cortes.mjs`: cuántas barras de acero se compran, cortando las piezas del modelo. `node docs/materiales/cortes.mjs` imprime la lista de corte para pedir cotizaciones.
- `tablas.mjs`: cuenta las tablas de las paredes fila por fila, con lo que avanza cada una (ficha de Arauco) y los retazos aprovechados en la misma pieza.
- **Opciones y «Elegido»** (Andrés, 24-dic-2026): en cada material se compara producto y proveedor, el total se recalcula y se marca el elegido. Una alternativa es un precio con `opcion_de: ["id"]` (las nuevas, en `precios/opciones.json`), `corto` para el nombre y la misma unidad de medida que el original; `flotante` es un piso sin adhesivo ni fragüe; `elegido: true` es lo que Andrés ya decidió en el chat.
  Lo que él marca queda en la base de la página, colección `elecciones` (id = id del precio de partida): **leerla antes de cambiar precios o decir un total**. No cambiar ni reciclar ids.
- `precios/*.json`: un precio por material, con tienda, link y fecha. `tipo`: `pagina` (leído en la tienda), `buscador` (visto sin abrir la página) o `estimado` (la nota dice de dónde sale). `propios.json` son estimaciones nuestras. `rinde` es cuánto cubre un envase. `iva_incluido: false` suma 19 %, menos en la mano de obra (`mo-…`), que se paga con boleta.
- `igual_a: "id"`: el mismo producto en otra partida (el hormigón de la piscina es el del radier). Toma su precio y se cuenta aparte; no hereda opciones ni lo elegido.
- **Siempre la última versión:** `node docs/materiales/armar.mjs` arma la lista de la más nueva, en el sitio y en la página privada. Las partidas «Piso en el aire», «Lucarnas del pasillo», «Baranda, escalera y listones», «Piscina» y «Pasto y plantas» salen solo si el modelo las trae; sus precios están en `precios/v53.json`.
- `precios/mejores.json`: alternativas más baratas de la búsqueda del 24-dic-2026, en unas 40 tiendas. Las que dicen «por confirmar» cambian algo del material o les falta un dato (la nota dice cuál). Resumen, con a quién cotizar y qué partidas están cortas: https://claude.ai/artifact/3tFxbEQVkYNiv8ipaMoAQ8 (privada).
- `cotizacion-estructura.md`: proveedores y precios de la estructura (28-dic-2026), a quién pedirle precio y qué falta confirmar; sus alternativas, en `precios/cotizacion-estructura.json`.
- `armar.mjs`: une las dos cosas y arma la página desde `pagina.html`. `PRECIOS=<carpeta>` prueba con otros precios.

Cambió el plano o un precio: `node docs/materiales/armar.mjs`, `npm test` y volver a publicar `local/materiales/index.html` en el mismo Artifact (slug `08f1e795-228d-4926-918a-59dedd9f2881`, capacidad `db`).

Las cotizaciones que anota Andrés viven en la base de la página, colección `cotizaciones`: `partida`, `proveedor`, `monto` con IVA, `cubre` (`materiales`, `obra` o `todo`), `nota`, `fecha`, `usar`. No se pierden al volver a publicar, pero dependen del `id` de la partida: no cambiarlo.

Reglas (de la revisión de números del 23-dic):
1. Un precio «colocado» o «instalado» no lleva pérdida ni mano de obra aparte, y no se compara con uno de solo material.
2. Todo material que se instala tiene un renglón de mano de obra que lo nombra.
3. Lo que calculó un agente de IA se presenta así, nunca como «el constructor».
