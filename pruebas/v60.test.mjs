// V60 (Andrés, 1-ene-2027: «un comedor mas pequeño en el quincho y un set de terraza en el otro extremo […] dejando un pasillo natural […] para la entrada de personas desde el estacionamiento y desde la piscina»): mesa para seis, set mirando a la piscina y los dos pasos libres.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cajas, largoCasa } from '../publico/geometria.js';
import { planta } from '../publico/dibujo.js';
import { mover, solidos } from '../publico/paseo.js';
import { paradas } from '../publico/tresd.js';

const leer = (v) => JSON.parse(readFileSync(new URL(`../modelo/${v}.json`, import.meta.url)));
const m = leer('v60'), v59 = leer('v59'), T = m.exterior.find((e) => e.tipo === 'terraza').rect, D = m.divisor.rect, techo = m.techoAutos.rect;
const enTerraza = (n) => n.muebles.filter((q) => q.fuera && q.rect[0] >= largoCasa(n) && q.rect[2] <= n.divisor.rect[0]), de = (tipo) => enTerraza(m).filter((q) => q.tipo === tipo);
const [mesa, centro] = de('mesa'), sofas = de('sofa'), sillas = de('silla'), set = [...sofas, centro].map((q) => q.rect);
const entrada = m.muros.find((w) => w.id === 'autos').vanos.find((v) => v.tipo === 'puerta');

test('Lo demás es la V59: cambian solo los muebles de la terraza, sus rótulos y sus paradas', () => {
  const casa = ({ id, nombre, fecha, resumen, supuestos, miradas, rotulos, ...n }) => ({ ...n, muebles: n.muebles.filter((q) => !enTerraza(n).includes(q)), techoAutos: { ...n.techoAutos, rotulo: 0 }, exterior: n.exterior.map(({ rotulo, ...e }) => e) });
  assert.deepEqual(casa(m), casa(v59)); for (const t of v59.supuestos) assert.ok(m.supuestos.includes(t), t.slice(0, 40)); assert.equal(m.supuestos.length, v59.supuestos.length + 1);
  assert.deepEqual(m.rotulos.map((r) => r.texto), v59.rotulos.map((r) => r.texto)); assert.deepEqual(m.miradas.filter((q) => !['terraza', 'estar'].includes(q.id)), v59.miradas.filter((q) => q.id !== 'terraza'));
});

test('El comedor del quincho es para seis, al centro, y se pasa por los dos lados', () => {
  const [a, b, c, d] = mesa.rect; assert.equal(sillas.length, 6); assert.equal(enTerraza(v59).filter((q) => q.tipo === 'silla').length, 10, 'antes, diez');
  assert.ok(Math.abs(c - a - 1.8) < 1e-9 && Math.abs(d - b - 1) < 1e-9, 'mesa de 1,80 × 1,00 m'); assert.ok(Math.abs((a + c) / 2 - (T[0] + D[0]) / 2) < 0.02, 'al centro del quincho');
  for (const lado of ['N', 'S']) assert.equal(sillas.filter((q) => q.espalda === lado && q.rect[0] >= a && q.rect[2] <= c).length, 3, `tres por lado (${lado})`);
  assert.ok(a - T[0] >= 1.45 && D[0] - c >= 1.45, 'a los lados de la mesa'); assert.ok(Math.min(...sillas.map((q) => q.rect[1])) - m.quincho.rect[3] >= 1.5, 'frente al fuego');
  assert.ok([mesa, ...sillas].every((q) => q.rect[3] <= techo[3] && q.rect[3] <= D[3] + 1e-9), 'bajo techo y sin pisar el paso');
});

test('El set va en el extremo abierto, y entre la mesa y él queda el paso de los autos a la puerta', () => {
  assert.equal(sofas.length, 2); assert.deepEqual(sofas.map((q) => q.espalda).sort(), ['E', 'N'], 'abierto hacia la piscina'); assert.ok(cajas(centro).every((k) => k.z1 <= 0.4 + 1e-9) && m.muebles.indexOf(centro) > m.muebles.indexOf(mesa), 'mesa de centro, baja y después de la del comedor');
  const y0 = Math.min(...set.map((r) => r[1])), y1 = Math.max(...set.map((r) => r[3])), x0 = Math.min(...set.map((r) => r[0])), x1 = Math.max(...set.map((r) => r[2]));
  assert.ok(y0 >= techo[3] + 0.3 && m.supuestos.some((t) => t.startsWith('Quincho para una casa de tres personas') && /no lleva techo/.test(t) && /propuesta/.test(t)), 'a cielo abierto, y dicho');
  assert.ok(y0 - Math.max(...sillas.map((q) => q.rect[3])) >= 2 && y0 - entrada.a >= 1.5, 'el paso, entre los dos'); assert.ok(x1 <= T[2] - 0.1 && T[3] - y1 >= 0.3 - 1e-9, 'dentro de la terraza');
  // De la piscina se sube por las gradas y se sigue junto al muro de la casa.
  assert.ok(x0 - T[0] >= 2 && m.escalera.rect[0] === T[0], 'lado libre junto a la casa'); for (let i = 0; i < set.length; i++) for (let j = i + 1; j < set.length; j++) { const [p, q] = [set[i], set[j]]; assert.ok(Math.min(p[2], q[2]) - Math.max(p[0], q[0]) <= 1e-9 || Math.min(p[3], q[3]) - Math.max(p[1], q[1]) <= 1e-9, 'no se montan'); }
  for (const r of sofas.map((q) => q.rect)) { const k = Math.hypot(Math.max(centro.rect[0] - r[2], r[0] - centro.rect[2], 0), Math.max(centro.rect[1] - r[3], r[1] - centro.rect[3], 0)); assert.ok(k >= 0.4 && k <= 0.6, `de la mesa de centro al sofá: ${k.toFixed(2)} m`); }
});

test('Se llega caminando a la puerta desde los autos y desde la piscina, sin rodear muebles', () => {
  const s = solidos(m), puerta = [T[0] + 0.5, (entrada.de + entrada.a) / 2], recto = (p, [x, y]) => { for (let i = 0; i < 60; i++) p = mover(s, p, (x - p[0]) / 8, (y - p[1]) / 8); return Math.hypot(p[0] - x, p[1] - y) < 0.05; };
  const paso = (D[3] + m.techoAutos.pilares[1][1]) / 2; assert.ok(recto([D[2] + 0.6, paso], [T[0] + 0.5, paso]) && recto([T[0] + 0.5, paso], puerta), 'de los autos');
  for (const x of [T[0] + 0.5, T[0] + 1, T[0] + 1.5]) assert.ok(recto([x, T[3] - 0.15], [x, paso]) && recto([x, paso], puerta), `de las gradas, a ${x.toFixed(1)}`);
  assert.ok(recto([T[0] + 1, paso], [(mesa.rect[0] + mesa.rect[2]) / 2, paso]) && recto([T[0] + 1, T[3] - 0.15], [centro.rect[0] - 0.3, centro.rect[3] + 0.2]), 'y del paso, a la mesa y al set');
});

test('Desde el set se ve la piscina; desde la mesa, apenas', () => {
  const P = m.piscina.rect, tapa = m.cuerpos.map((q) => { const k = 0.1; return [q.rect[0] - k, q.rect[1] - k, q.rect[2] + k, q.rect[3] + k]; }); // la casa, por fuera de sus muros
  const cruza = ([x, y], [u, v], [a, b, c, d]) => { let t0 = 0, t1 = 1; for (const [p, q] of [[x - u, x - a], [u - x, c - x], [y - v, y - b], [v - y, d - y]]) { if (!p) { if (q < 0) return false; } else if (p < 0) t0 = Math.max(t0, q / p); else t1 = Math.min(t1, q / p); } return t0 < t1; };
  const seVe = (ojo) => { let n = 0, v = 0; for (let i = 0; i < 28; i++) for (let j = 0; j < 12; j++) { const q = [P[0] + ((i + 0.5) * (P[2] - P[0])) / 28, P[1] + ((j + 0.5) * (P[3] - P[1])) / 12]; n++; if (!tapa.some((r) => cruza(ojo, q, r))) v++; } return v / n; };
  // Un asiento cada 80 cm a lo largo de cada sofá, a 50 cm del respaldo.
  const asientos = sofas.flatMap(({ rect: [a, b, c, d], espalda }) => (espalda === 'N' ? [a + 0.45, c - 0.45].map((x) => [x, b + 0.5]) : [b + 0.5, (b + d) / 2, d - 0.35].map((y) => [c - 0.45, y])));
  const partes = asientos.map(seVe); assert.ok(Math.min(...partes) >= 0.7 && Math.max(...partes) > 0.99, partes.map((x) => x.toFixed(2)).join(' '));
  const deLaMesa = seVe([(mesa.rect[0] + mesa.rect[2]) / 2, mesa.rect[3] + 0.28]); assert.ok(deLaMesa < 0.35, `desde la mesa se ve ${deLaMesa.toFixed(2)}`);
  for (const k of ['73', '100', '26']) assert.ok(m.supuestos.find((t) => t.startsWith('Quincho para una casa de tres personas')).includes(k), `el supuesto dice ${k} %`);
  assert.equal(Math.round(Math.min(...partes) * 100), 73); assert.equal(Math.round(deLaMesa * 100), 26);
});

test('El set sale con su nombre en la planta y tiene su parada, después de la terraza', () => {
  assert.match(planta(m).svg, />Set de terraza</); const l = paradas(m).map((q) => q.id), p = paradas(m).find((q) => q.id === 'estar');
  assert.equal(l.indexOf('estar'), l.indexOf('terraza') + 1); assert.ok(p.a[0] < p.de[0] && p.a[1] > p.de[1], 'mirando hacia la piscina');
  assert.ok(!set.some(([a, b, c, d]) => p.de[0] > a && p.de[0] < c && p.de[1] > b && p.de[1] < d), 'no parte dentro de un mueble');
});
