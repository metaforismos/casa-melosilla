// Huella de cada versión ya dibujada: planta, fachadas, cortes y sus guías. Sirve para comprobar que un cambio de código no altera las anteriores.
// Uso: node herramientas/huella.mjs > antes.txt (antes de tocar publico/), y después: node herramientas/huella.mjs | diff antes.txt -
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { planta, fachada, corte, guia } from '../publico/dibujo.js';

const modelos = new URL('../modelo/', import.meta.url);
for (const f of readdirSync(modelos).filter((x) => /^v\d+\.json$/.test(x)).sort()) {
  const m = JSON.parse(readFileSync(new URL(f, modelos)));
  const todo = [planta(m), m.fachadas.map((q) => [fachada(m, q), guia(m, q, 'fachada')]), m.cortes.map((c) => [corte(m, c), guia(m, c, 'corte')])];
  console.log(f, createHash('sha256').update(JSON.stringify(todo)).digest('hex').slice(0, 16));
}
