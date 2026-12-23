# Retomar

Punto de partida para seguir otro día. Al 23-dic-2026.

## Dónde quedó
- **V25** publicada en https://casa-melosilla.up.railway.app, sin clave. Falta que la validen Andrés y Carla.
- Casa de un piso de 192 m² en U: suite, dos dormitorios y una oficina que puede ser el cuarto, galería al bosque, living-comedor-cocina, logia. Al costado, terraza con quincho y autos bajo un solo techo; piscina adelante.
- Cinco expertos la revisaron por etapas y costos (`revision-expertos.md`). Sus arreglos **no están dibujados**: son propuestas.
- Todavía no hay parcela elegida: las candidatas son la 31, la 32 y la 33.

## Qué decide Andrés
1. **Salida al patio.** En la V25 el patio interior quedó sin puerta: desde la entrada hay que rodear el living, unos 15 m. Se arregla haciendo corredera la ventana del living al patio.
2. **¿Los $60 M pagan solo la construcción?** Recomendado: sí; agua, fosa, luz y permisos aparte.
3. **¿Se parte por los dormitorios?** Recomendado: sí. Entonces la puerta antigua del patio se deja mientras dure la primera etapa, porque es su única entrada, y se cierra al hacer la segunda.
4. ¿Compra y dirige él, o una constructora? Con constructora la primera etapa no cabe en 60.
5. Galería con tres ventanas (más barata y segura contra el fuego) o cinco (más bosque).
6. Qué arreglos de los expertos se dibujan. Lista en `revision-expertos.md`.

## Qué falta averiguar
1. Parcela y precio; levantamiento del terreno, suelo y dónde está el árbol que se conserva.
2. Origen y litros de agua; distancia al empalme de luz.
3. Zona en el plan regulador nuevo (en consulta hasta el **7-ene-2027**) y si otra casa del loteo tiene permiso y recepción.
4. Reglamento de la comunidad: distancias a los vecinos y si acepta construir por etapas.
5. Tres cotizaciones de la primera etapa e ingeniero calculista.
6. Boleta de luz de la casa actual, para afinar los paneles.

## Qué sigue
1. Respuesta de Carla y Andrés a la V25.
2. V26 con los arreglos que Andrés elija y una vista de la primera etapa.
3. Con la parcela elegida: ubicar y girar la casa (15° hacia el norte da cerca de 50 % más de sol en invierno) y dibujar el desnivel real.

Notas abiertas en la página: 6 (canaletas y drenaje), 8 (parcela y norte) y 11 (ventana alta del costado; no volver a preguntarla).

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Cómo se trabaja y cómo está hecho | `CLAUDE.md` |
| Qué decidió Andrés, qué descartó y qué trajo cada versión | `docs/decisiones.md` |
| Etapas, costos, permisos y arreglos propuestos | `docs/revision-expertos.md` |
| Informe completo de cada experto | `docs/revision/informe-*.md` |
| Costos que se pueden recalcular | `docs/revision/costos/` |
| Sol, calor, paneles, guardado y pasos libres | `docs/revision/calculos/` |
| Terraza, privacidad, humo e incendio | `docs/terraza-y-asado.md` |
| Medidas de cada versión y lo que se supuso | `modelo/vNN.json` (`supuestos`) |
| Plano de venta, presentación del loteo y clave | `local/` (no se sube) |

## Herramientas
- `npm test`: medidas, vanos, muebles y vistas.
- `node herramientas/laminas.mjs v25 <carpeta>`: planta, fachadas y cortes en imágenes.
- `node herramientas/huella.mjs`: una huella por versión. Antes y después de tocar el código deben ser iguales.
- `python3 herramientas/formato.py modelo/vNN.json`: ordena un modelo nuevo.
- `python3 herramientas/verificar_publicada.py`: espera el despliegue y compara lo publicado con esta carpeta.
