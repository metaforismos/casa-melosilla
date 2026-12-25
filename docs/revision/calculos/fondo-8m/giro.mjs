import { readFileSync } from 'node:fs';
// Corte del cerro con fondo de 9 y de 8 m, y con la casa girada en la esquina del árbol gris como en el croquis de Andrés del 25-dic.
// El cerro del modelo no gira: es un plano con las curvas de nivel paralelas a la fachada de la V50.
const R = new URL('../../../../', import.meta.url).pathname;
const { altoTerreno, aLaObra } = await import(`${R}publico/geometria.js`);
const base = JSON.parse(readFileSync(`${R}modelo/v50.json`));
// Fondo F con el frente fijo: el muro del fondo avanza 9 − F. En ejes de la casa eso es correr el cerro (inicio) y acortar la obra por el frente.
const caso = (F, g) => {
  const m = structuredClone(base), k = 9 - F; m.terreno.inicio = +(base.terreno.inicio - k).toFixed(2);
  for (const o of [...m.cuerpos, ...m.exterior]) if (o.rect[3] > F) o.rect = [o.rect[0], o.rect[1], o.rect[2], +(o.rect[3] - k).toFixed(2)];
  const t = (g * Math.PI) / 180, [c, s] = [Math.cos(t), Math.sin(t)], p = 0.25; let v = 0, h = 0;
  const nat = (x, y) => altoTerreno(m, F + x * s + (y - F) * c);
  for (let y = -14; y < 14; y += p) for (let x = -8; x < 48; x += p) { const n = nat(x + p / 2, y + p / 2), q = Math.min(n, Math.max(0, aLaObra(m, x + p / 2, y + p / 2) - 1) * m.terreno.corte), d = n - q; if (d > 0.05) { v += d * p * p; h = Math.max(h, d); } }
  return `fondo ${F} m, giro ${String(g).padStart(2)}°: ${String(Math.round(v)).padStart(4)} m³ · más hondo ${h.toFixed(2)} m · muro del fondo: ${nat(0, 0).toFixed(2)} m (suite) ${nat(9.5, 0).toFixed(2)} m (medio) ${nat(19, 0).toFixed(2)} m (cocina)`;
};
for (const F of [9, 8]) for (const g of [0, 10, 19]) console.log(caso(F, g));
