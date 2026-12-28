// V55 (Andrés, 27-dic): el quincho cede 1 m a los autos para que se abran las puertas de los dos. La comparación con la V54 salió con ella (V59).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paraLaCasa } from '../docs/materiales/armar.mjs';

const leer = (v) => JSON.parse(readFileSync(new URL(`../modelo/${v}.json`, import.meta.url)));
const m = leer('v55'), ancho = (n, tipo) => { const r = n.exterior.find((e) => e.tipo === tipo).rect; return r[2] - r[0]; }, auto = (n, k) => n.muebles.find((q) => q.nombre === k).rect;
const PUERTA = 1.1, ABRE = (65 * Math.PI) / 180; // largo de una puerta delantera y cuánto abre: supuestos, por medir

/** Puntos de la puerta delantera a medida que se abre; `lado` -1 es el del muro de madera. Los autos entran de frente al cerro. */
const barre = ([a, b, c, d], lado) => { const bisagra = [lado < 0 ? a : c, b + (d - b) / 3], l = []; for (let g = 0; g <= ABRE + 1e-9; g += ABRE / 20) for (let r = 0; r <= PUERTA + 1e-9; r += PUERTA / 20) l.push([bisagra[0] + lado * r * Math.sin(g), bisagra[1] + r * Math.cos(g)]); return l; };
const topes = (n, otro) => [n.banoAfuera.rect, n.divisor.rect, n.electrico.equipos.find((q) => q.tipo === 'solar').rect, ...n.techoAutos.pilares, otro], topa = (l, r) => l.some(([x, y]) => x > r[0] && x < r[2] && y > r[1] && y < r[3]);

test('Las cuatro puertas delanteras se abren enteras sin topar el otro auto, el baño, las baterías ni un pilar', () => {
  const chocan = (n) => [['Tiida', 'Outback'], ['Outback', 'Tiida']].flatMap(([k, otro]) => [-1, 1].filter((lado) => topes(n, auto(n, otro)).some((r) => topa(barre(auto(n, k), lado), r))).map((lado) => `${k} ${lado}`));
  assert.deepEqual(chocan(m), []); // en la V54, con los autos en 6 m, topaban dos
  assert.ok(Math.abs(auto(m, 'Outback')[0] - auto(m, 'Tiida')[2] - 1.2) < 1e-9 && auto(m, 'Tiida')[0] - m.divisor.rect[2] >= 1.3, 'entre los autos y hasta el muro');
  assert.ok(m.supuestos.some((t) => t.startsWith('Autos: dos') && /1,20 m/.test(t) && /conviene medirlos/.test(t)));
});

test('El quincho queda en 5 m con la misma mesa para diez, y se pasa por todos lados', () => {
  assert.ok(ancho(m, 'autos') === 7 && m.exterior.find((e) => e.tipo === 'autos').rect[2] === 30, 'el largo total no cambia');
  const de = (n) => n.muebles.filter((q) => q.fuera && q.rect[2] <= n.divisor.rect[0]); assert.equal(de(m).filter((q) => q.tipo === 'silla').length, 10);
  const mesa = de(m).find((q) => q.tipo === 'mesa').rect, q = m.quincho; assert.ok(mesa[0] - 18.1 >= 0.85 && m.divisor.rect[0] - mesa[2] >= 0.85, 'a los lados de la mesa'); assert.ok(m.divisor.rect[0] - q.rect[2] >= 0.89, 'el paso al baño no se achica'); assert.ok(Math.abs(q.fuego[1] - q.fuego[0] - 1.4) < 1e-9, 'el mismo fuego');
});

test('Sobre los autos el techo salva 7 m: vigas de 16 cm, con el mismo alto de techo, y la lista las cobra', () => {
  const T = m.techoAutos, xs = [...new Set(T.pilares.map((p) => p[0]))].sort((a, b) => a - b); assert.ok(xs[1] - xs[0] === 7 && T.borde[1] === 0.16);
  assert.ok(m.supuestos.some((t) => t.startsWith('Techo del quincho') && /7 m/.test(t) && /calculista/.test(t))); assert.ok(JSON.stringify(paraLaCasa(m)).includes('7 filas'), 'menos policarbonato');
});
