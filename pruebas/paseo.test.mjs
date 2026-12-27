// Caminar por el 3D: se pasa por todas las puertas, no se atraviesa ningún muro y ninguna parada parte metida en uno.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { RADIO, solidos, puertas, mover, librar, nivel, bajoTecho, destino, bajada, mirarAbierto, despejado, esRueda, ruta } from '../publico/paseo.js';
import { paradas } from '../publico/tresd.js';
import { ultima } from '../herramientas/ficha.mjs';
import { largoCasa } from '../publico/geometria.js';

const versiones = readdirSync(new URL('../modelo/', import.meta.url)).filter((f) => /^v\d+p?\.json$/.test(f)).map((f) => JSON.parse(readFileSync(new URL(`../modelo/${f}`, import.meta.url))));
const hoy = versiones.find((m) => m.id === ultima());
const adentro = (s, [x, y], e = 0) => s.some(([a, b, c, d]) => x > a - e && x < c + e && y > b - e && y < d + e);
const recinto = (m, id) => m.recintos.find((r) => r.id === id);
const en = (m, id, [x, y]) => recinto(m, id).rects.some(([a, b, c, d]) => x > a && x < c && y > b && y < d);

test('Toda puerta de toda versión se cruza caminando derecho, en los dos sentidos', () => {
  for (const m of versiones) {
    const s = solidos(m);
    for (const p of puertas(m)) for (const lado of [1, -1]) {
      const [x, y] = p.centro, k = 0.6 * lado, [a, b] = p.h ? [x, y - k] : [x - k, y];
      const f = mover(s, [a, b], p.h ? 0 : 2 * k, p.h ? 2 * k : 0);
      assert.ok(Math.abs((p.h ? f[1] - y : f[0] - x) - k) < 0.02, `${m.id}: no se cruza la puerta en ${p.centro} (${lado})`);
    }
  }
});

test('Ningún muro se atraviesa, ni de un salto largo', () => {
  for (const m of versiones) {
    const s = solidos(m);
    for (const p of paradas(m).filter((q) => q.de[2] < 3)) for (let i = 0; i < 24; i++) {
      const g = (i * Math.PI) / 12;
      let q = [p.de[0], p.de[1]];
      for (let j = 0; j < 12; j++) { q = mover(s, q, 1.3 * Math.cos(g), 1.3 * Math.sin(g)); assert.ok(!adentro(s, q), `${m.id}: ${p.id} termina dentro de un muro en ${q}`); }
    }
  }
});

test('Las paradas a pie parten fuera de los muros', () => {
  for (const m of versiones) for (const p of paradas(m).filter((q) => q.de[2] < 3)) assert.ok(!adentro(solidos(m), p.de), `${m.id}: ${p.id}`);
});

for (const v of versiones) test(`${v.id}: de los autos se entra por la puerta y se llega caminando a cada pieza`, () => {
  const s = solidos(v), pasos = new Set(), clave = ([x, y]) => `${Math.round(x * 5)},${Math.round(y * 5)}`;
  let borde = [paradas(v).find((p) => p.id === 'autos').de.slice(0, 2)];
  pasos.add(clave(borde[0]));
  const vistos = [], P = puertas(v);
  while (borde.length) {
    const q = borde.pop(); vistos.push(q);
    // Una puerta de 65 o 70 cm se cruza por el medio, no por donde caiga la grilla.
    for (const { h, centro: [x, y] } of P) {
      const [al, fr] = h ? [x - q[0], y - q[1]] : [y - q[1], x - q[0]]; if (Math.abs(al) > 0.4 || Math.abs(fr) > 0.7 || Math.abs(fr) < 0.3) continue;
      let n = h ? mover(s, q, al, 0) : mover(s, q, 0, al); for (let i = 0; i < 5; i++) n = h ? mover(s, n, 0, fr / 2.5) : mover(s, n, fr / 2.5, 0);
      if (!pasos.has(clave(n))) { pasos.add(clave(n)); borde.push(n); }
    }
    for (const [dx, dy] of [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]]) {
      const n = mover(s, q, dx, dy), c = clave(n);
      if (!pasos.has(c) && n[0] > -1 && n[0] < 40 && n[1] > -1 && n[1] < 14) { pasos.add(c); borde.push(n); }
    }
  }
  for (const r of v.recintos.filter((q) => q.rects?.length)) assert.ok(vistos.some((p) => en(v, r.id, p)), `no se llega a ${r.nombre ?? r.id}`);
});

test('Un clic en el piso lleva ahí; en una puerta, al otro lado mirando hacia adentro; en un muro, antes de tocarlo', () => {
  const s = solidos(hoy), L = largoCasa(hoy), p = puertas(hoy).find((q) => q.centro[0] === L), [x, y] = p.centro, afuera = [L + 3.5, y];
  assert.deepEqual(destino(hoy, s, afuera, [L + 2, 5.2, -0.02]), { en: [L + 2, 5.2], piso: true });
  const d = destino(hoy, s, afuera, [x + 0.05, y, 1.2]);
  assert.ok(d.en[0] < x - 0.8 && Math.cos(d.giro) < -0.8, JSON.stringify(d));
  const vuelta = destino(hoy, s, d.en, [x, y, 1.2]);
  assert.ok(vuelta.en[0] > x + 0.8 && vuelta.giro === 0);
  const muro = destino(hoy, s, [L + 3.5, 5.6], [x + 0.1, 5.6, 1.5]);
  assert.ok(muro.en[0] > x + 0.7 && !muro.piso);
  assert.equal(destino(hoy, s, [15, 4], [15.5, 5, 3.3]), null); // el cielo no lleva a ninguna parte
});

test('Al cruzar una puerta se pasa por su centro y se llega mirando el lugar, nunca hacia atrás', () => {
  const v = versiones.at(-1), s = solidos(v), pieza = ([x, y]) => v.recintos.find((r) => r.rects?.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d));
  let cruces = 0;
  for (const p of puertas(v)) for (const lado of [1, -1]) for (const corrido of [-0.8, 0, 0.8]) {
    const k = p.h ? 1 : 0, desde = [...p.centro]; desde[k] -= lado * 1.6; desde[1 - k] += corrido;
    const d = destino(v, s, desde, [...p.centro, 1.2]), nombre = `${p.centro} hacia ${lado}`, va = [Math.cos(d.giro), Math.sin(d.giro)];
    assert.ok((d.en[k] - p.fijo) * lado > 0.3, `${nombre}: queda al otro lado`);
    assert.ok(va[k] * lado > -1e-6, `${nombre}: no se da vuelta`);
    const r = pieza(d.en), [a, b, c, e] = r?.rects.find(([a, b, c, e]) => d.en[0] >= a && d.en[0] <= c && d.en[1] >= b && d.en[1] <= e) ?? [];
    if (r) { const x = d.en[0] + va[0] * 0.5, y = d.en[1] + va[1] * 0.5; assert.ok(x > a && x < c && y > b && y < e, `${nombre}: mira hacia ${r.id}`); }
    // El camino cruza el muro por el hueco, con 25 cm a cada lado.
    const q = ruta([desde, ...d.por, d.en]); let antes = desde;
    for (let i = 1; i <= 200; i++) { const ya = q.en(i / 200); if ((antes[k] - p.fijo) * (ya[k] - p.fijo) <= 0) assert.ok(Math.abs(ya[1 - k] - p.centro[1 - k]) < (p.rect[3 - k] - p.rect[1 - k]) / 2 - 0.25, `${nombre}: pasa por el hueco`); antes = ya; }
    assert.ok(Math.hypot(antes[0] - d.en[0], antes[1] - d.en[1]) < 1e-6); cruces++;
  }
  assert.ok(cruces >= 60);
});

test('Desde el aire se baja a lo que se tocó: adentro si es el techo, y mirando el muro si es un muro', () => {
  const s = solidos(hoy), arriba = [30, 20], techo = bajada(hoy, s, arriba, [15, 4, 3.5]);
  assert.ok(bajoTecho(hoy, ...techo.en) && techo.giro === undefined);
  const muro = bajada(hoy, s, arriba, [16, 9, 0.5]);
  assert.ok(!bajoTecho(hoy, ...muro.en) && Math.hypot(muro.en[0] - 16, muro.en[1] - 9) > 1, JSON.stringify(muro));
  assert.ok(Math.cos(muro.giro - Math.atan2(9 - muro.en[1], 16 - muro.en[0])) > 0.99);
});

test('Al llegar no se queda de cara a un muro si hay un lado abierto', () => {
  const s = solidos(hoy), p = [18.2, 4.36];
  assert.ok(despejado(s, p, mirarAbierto(s, p, 0.3)) >= 2);
  assert.equal(mirarAbierto(s, p, Math.PI), Math.PI);
  assert.ok(!adentro(s, librar(s, [15, 0.02]), RADIO - 0.01));
  assert.equal(nivel(hoy, 15, 4), 0);
});

test('Dos dedos en el trackpad no se confunden con la rueda de un mouse', () => {
  assert.equal(esRueda({ deltaMode: 0, deltaX: 0, deltaY: 40, wheelDeltaY: -120 }), false); // trackpad: siempre −3 × delta
  assert.equal(esRueda({ deltaMode: 0, deltaX: 3, deltaY: 1, wheelDeltaY: -3 }), false);
  assert.equal(esRueda({ deltaMode: 0, deltaX: 0, deltaY: 4.000244, wheelDeltaY: -120 }), true);
  assert.equal(esRueda({ deltaMode: 1, deltaX: 0, deltaY: 3 }), true);
});
