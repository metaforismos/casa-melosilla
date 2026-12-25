// Luz de día en el pasillo con las opciones de Franklin (25-dic): túnel solar, tragaluz y corte del techo a todo el largo.
// Usa la escena de pasillo.mjs (V31; el pasillo mide lo mismo desde entonces). Cielo nublado, puertas cerradas. Uso: node franklin.mjs
import { escena, zona } from './pasillo.mjs';
const N = +(process.argv[2] ?? 30000), una = (x, w, y0 = 3.37, y1 = 4.27) => [x - w / 2, x + w / 2, y0, y1], lado = Math.sqrt(Math.PI * 0.175 ** 2), tubo = (x) => [x - lado / 2, x + lado / 2, 3.82 - lado / 2, 3.82 + lado / 2];
const casos = [['hoy', []], ['un túnel de 35 cm', [tubo(5.9)], 1], ['dos túneles de 35 cm', [tubo(5.9), tubo(9.2)], 1], ['una lucarna de 0,60 × 0,90 al fondo', [una(5.4, 0.6)]], ['dos lucarnas de 0,60 × 0,90', [una(5.9, 0.6), una(9.2, 0.6)]], ['corte a todo el largo, 6,40 × 0,60', [una(7.48, 6.4, 3.52, 4.12)]], ['corte a todo el largo y ancho, 6,40 × 1,10', [una(7.48, 6.4, 3.27, 4.37)]]];
for (const [n, luc, espejo] of casos) {
  const S = escena({ luc });
  if (espejo) for (const b of S.B) if (b[6] === 0.8 && b[5] === 3.4) b[6] = 0.95; // tubo de aluminio pulido
  const f = (a, b, k) => { const [v, , e] = zona(S, a, b, 3.3, 4.34, 0.02, k); return `${(v * 100).toFixed(2)} % ±${(e * 100).toFixed(2)}`; };
  const vidrio = luc.reduce((s, [a, b, c, d]) => s + (b - a) * (d - c), 0);
  console.log(`${n.padEnd(46)} vidrio ${vidrio.toFixed(2)} m² | promedio ${f(4.3, 10.7, N)} | al fondo ${f(4.3, 5.8, N / 2)} | a la entrada ${f(9.2, 10.7, N / 2)}`);
}

// Techo en dos alturas con una fila de vidrio fijo que mira al cerro. `y`: dónde va el escalón; `v`: alto del vidrio. El techo mide 24 cm, el forro contra la lluvia 10 y el dintel 11 (la V53 de prueba lleva 30 cm de vidrio: 75 en total).
for (const [n, y, v, alero] of [['escalón a 5 m del frente, vidrio de 20 cm', 4, 0.2, 0], ['escalón sobre el muro del pasillo, 20 cm', 3.16, 0.2, 0], ['lo mismo, con 15 cm de alero', 3.16, 0.2, 0.15], ['lo mismo, vidrio de 30 cm sin alero', 3.16, 0.3, 0], ['lo mismo, vidrio de 40 cm sin alero', 3.16, 0.4, 0], ['lo mismo, vidrio de 60 cm sin alero', 3.16, 0.6, 0]]) {
  const S = escena({}), z0 = 2.95 + 0.12 * y + 0.1, z1 = z0 + v, box = (...b) => S.B.push([...b, 0.75, 0]), alto = z1 - 0.12 * y;
  S.Q = S.Q.filter((q) => !(q[0] === 4.16 && q[2] === 3.16)); if (y > 3.2) S.Q.push([4.16, 10.8, 3.16, y, 2.55, 0]); S.Q.push([4.16, 10.8, y, 4.48, alto, 0.12]);
  const a = y - 0.06, b = y + 0.06, bajo = y > 3.2 ? 2.55 : 3.4;
  box(4.16, a, bajo, 10.8, b, z0); box(4.16, a, z1, 10.8, b, 4.2); box(4.1, a, z0, 4.42, b, z1); box(10.54, a, z0, 10.86, b, z1);
  box(4.16, 4.42, 3.4, 10.8, 4.54, 4.2); box(4.1, y, 3.4, 4.22, 4.48, 4.2); box(10.74, y, 3.4, 10.86, 4.48, 4.2); if (alero) box(4.1, a - alero, z1, 10.86, a, z1 + 0.24);
  S.P.push([1, y, 4.42, 10.54, z0, z1, 0.78 * 0.9 * 0.9]);
  const f = (p, q, k) => { const [w, , e] = zona(S, p, q, 3.3, 4.34, 0.02, k); return `${(w * 100).toFixed(2)} % ±${(e * 100).toFixed(2)}`; };
  console.log(`${n.padEnd(46)} vidrio ${(6.12 * v).toFixed(2)} m² | promedio ${f(4.3, 10.7, N)} | al fondo ${f(4.3, 5.8, N / 2)} | a la entrada ${f(9.2, 10.7, N / 2)} | el techo del frente sube ${(z1 + 0.11 - (2.95 + 0.12 * y - 0.24)).toFixed(2)} m`);
}
