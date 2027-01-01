// El comedor del quincho de la V60 (Andrés, 1-ene-2027: «un comedor mas pequeño en el quincho y un set de terraza en el otro extremo […] dejando un pasillo natural […] para la entrada de personas desde el estacionamiento y desde la piscina […] nunca recibimos tanta gente y viviremos 3 personas allí»): mesa para seis. El estar lo prueba `v60-estar.test.mjs`.
// Y la entrada sin el paño de madera ni la banca que se probaron el 31-dic (Andrés, 1-ene-2027: «La madera en la entrada al lado de la puerta y ventana es una ridiculez, sacala»).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { piezasPiel } from '../publico/geometria.js';
import { planta } from '../publico/dibujo.js';
import { mover, solidos } from '../publico/paseo.js';
import { lista } from '../docs/materiales/cantidades.mjs';

const leer = (v) => JSON.parse(readFileSync(new URL(`../modelo/${v}.json`, import.meta.url)));
const m = leer('v60'), v59 = leer('v59'), T = m.exterior.find((e) => e.tipo === 'terraza').rect, D = m.divisor.rect, techo = m.techoAutos;
// El comedor: los muebles de la terraza que van bajo el techo. El estar: los que van pasado el techo.
const comedor = (n) => n.muebles.filter((q) => q.fuera && q.rect[0] >= T[0] && q.rect[2] <= D[0] && q.rect[3] <= techo.rect[3]), estar = (n) => n.muebles.filter((q) => q.fuera && q.rect[1] >= techo.rect[3]);
const mesa = comedor(m).find((q) => q.tipo === 'mesa'), sillas = comedor(m).filter((q) => q.tipo === 'silla'), entrada = m.muros.find((w) => w.id === 'autos').vanos.find((v) => v.tipo === 'puerta');

test('El comedor del quincho es para seis, al centro, y se pasa por los dos lados', () => {
  const [a, b, c, d] = mesa.rect; assert.equal(sillas.length, 6); assert.equal(comedor(v59).filter((q) => q.tipo === 'silla').length, 10, 'antes, diez');
  assert.ok(Math.abs(c - a - 1.8) < 1e-9 && Math.abs(d - b - 1) < 1e-9, 'mesa de 1,80 × 1,00 m'); assert.ok(Math.abs((a + c) / 2 - (T[0] + D[0]) / 2) < 0.02, 'al centro del quincho');
  for (const lado of ['N', 'S']) assert.equal(sillas.filter((q) => q.espalda === lado && q.rect[0] >= a && q.rect[2] <= c).length, 3, `tres por lado (${lado})`);
  assert.ok(a - T[0] >= 1.45 && D[0] - c >= 1.45, 'a los lados de la mesa'); assert.ok(Math.min(...sillas.map((q) => q.rect[1])) - m.quincho.rect[3] >= 1.5, 'frente al fuego');
  assert.ok(m.supuestos.at(-1).startsWith('Comedor del quincho (V60') && /mesa para seis/.test(m.supuestos.at(-1)));
});

test('La entrada queda sin paño de madera ni banca: ni en el modelo, ni en el 3D, ni en la planta, ni en la lista', () => {
  assert.ok(!('entrada' in m)); assert.equal(piezasPiel(m).filter((p) => p.es === 'entrada' || p.es === 'banca').length, 0);
  assert.ok(!/Paño de madera junto a la puerta/.test(JSON.stringify(lista(m))));
  const enPlanta = (n) => (planta(n).svg.match(/divisor-planta/g) ?? []).length; assert.equal(enPlanta(m), enPlanta(v59), 'en planta queda solo el muro de madera de los autos');
  assert.ok(!m.supuestos.some((s) => /paño de pino|banca/.test(s)));
});

test('Entre la mesa y el estar queda el paso de los autos a la puerta, y a ella se llega caminando desde los autos y desde la piscina', () => {
  const y0 = Math.max(...comedor(m).map((q) => q.rect[3])), y1 = Math.min(...estar(m).map((q) => q.rect[1])), pilar = techo.pilares[1][1];
  assert.ok(y0 <= D[3] + 1e-9 && pilar - y0 >= 1.5 - 1e-9, 'bajo techo, 1,50 m'); assert.ok(y1 - y0 >= 1.9 - 1e-9, 'de las sillas al estar');
  const s = solidos(m), puerta = [T[0] + 0.5, (entrada.de + entrada.a) / 2], recto = (p, [x, y]) => { for (let i = 0; i < 60; i++) p = mover(s, p, (x - p[0]) / 8, (y - p[1]) / 8); return Math.hypot(p[0] - x, p[1] - y) < 0.05; };
  const paso = (D[3] + pilar) / 2; assert.ok(recto([D[2] + 0.6, paso], [T[0] + 0.9, paso]) && recto([T[0] + 0.9, paso], puerta), 'de los autos');
  const x = T[0] + 1; assert.ok(recto([x, T[3] - 0.15], [x, paso]) && recto([x, paso], puerta), 'de las gradas, junto a la casa');
  assert.ok(recto([x, paso], [(mesa.rect[0] + mesa.rect[2]) / 2, paso]), 'y del paso a la mesa');
});
