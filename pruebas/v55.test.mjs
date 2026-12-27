// V55 (Andrés, 27-dic): el quincho cede 1 m a los autos para que se abran las puertas de los dos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { altoAutos } from '../publico/geometria.js';
import { paraLaCasa } from '../docs/materiales/armar.mjs';

const leer = (v) => JSON.parse(readFileSync(new URL(`../modelo/${v}.json`, import.meta.url)));
const m = leer('v55'), v54 = leer('v54'), ancho = (n, tipo) => { const r = n.exterior.find((e) => e.tipo === tipo).rect; return r[2] - r[0]; }, auto = (n, k) => n.muebles.find((q) => q.nombre === k).rect;
const PUERTA = 1.1, ABRE = (65 * Math.PI) / 180; // largo de una puerta delantera y cuánto abre: supuestos, por medir

/** Puntos de la puerta delantera a medida que se abre; `lado` -1 es el del muro de madera. Los autos entran de frente al cerro. */
const barre = ([a, b, c, d], lado) => { const bisagra = [lado < 0 ? a : c, b + (d - b) / 3], l = []; for (let g = 0; g <= ABRE + 1e-9; g += ABRE / 20) for (let r = 0; r <= PUERTA + 1e-9; r += PUERTA / 20) l.push([bisagra[0] + lado * r * Math.sin(g), bisagra[1] + r * Math.cos(g)]); return l; };
const topes = (n, otro) => [n.banoAfuera.rect, n.divisor.rect, n.electrico.equipos.find((q) => q.tipo === 'solar').rect, ...n.techoAutos.pilares, otro], topa = (l, r) => l.some(([x, y]) => x > r[0] && x < r[2] && y > r[1] && y < r[3]);

test('Las cuatro puertas delanteras se abren enteras sin topar el otro auto, el baño, las baterías ni un pilar; en la V54 no', () => {
  const chocan = (n) => [['Tiida', 'Outback'], ['Outback', 'Tiida']].flatMap(([k, otro]) => [-1, 1].filter((lado) => topes(n, auto(n, otro)).some((r) => topa(barre(auto(n, k), lado), r))).map((lado) => `${k} ${lado}`));
  assert.deepEqual(chocan(m), []); assert.deepEqual(chocan(v54), ['Tiida 1', 'Outback -1'], 'el problema que vio Andrés');
  assert.ok(Math.abs(auto(m, 'Outback')[0] - auto(m, 'Tiida')[2] - 1.2) < 1e-9 && auto(m, 'Tiida')[0] - m.divisor.rect[2] >= 1.3, 'entre los autos y hasta el muro');
  assert.ok(m.supuestos.some((t) => t.startsWith('Autos: dos') && /1,20 m/.test(t) && /conviene medirlos/.test(t)));
});

test('El quincho queda en 5 m con la misma mesa para diez, y se pasa por todos lados', () => {
  assert.ok(ancho(m, 'autos') === 7 && ancho(v54, 'autos') === 6 && Math.abs(ancho(v54, 'terraza') - ancho(m, 'terraza') - 1) < 1e-9 && m.exterior.find((e) => e.tipo === 'autos').rect[2] === 30, 'el largo total no cambia');
  const de = (n) => n.muebles.filter((q) => q.fuera && q.rect[2] <= n.divisor.rect[0]), medidas = (n) => de(n).map((q) => [q.tipo, +(q.rect[2] - q.rect[0]).toFixed(3), q.rect[1], q.rect[3]]); assert.deepEqual(medidas(m), medidas(v54)); assert.equal(de(m).filter((q) => q.tipo === 'silla').length, 10);
  const mesa = de(m).find((q) => q.tipo === 'mesa').rect, q = m.quincho; assert.ok(mesa[0] - 18.1 >= 0.85 && m.divisor.rect[0] - mesa[2] >= 0.85, 'a los lados de la mesa'); assert.ok(m.divisor.rect[0] - q.rect[2] >= 0.89, 'el paso al baño no se achica'); assert.ok(Math.abs(q.fuego[1] - q.fuego[0] - 1.4) < 1e-9, 'el mismo fuego');
});

test('Sobre los autos el techo salva 7 m: vigas de 16 cm, con el mismo alto de techo, y la lista las cobra', () => {
  const T = m.techoAutos, V = v54.techoAutos, xs = [...new Set(T.pilares.map((p) => p[0]))].sort((a, b) => a - b); assert.ok(xs[1] - xs[0] === 7 && T.borde[1] === 0.16 && V.borde[1] === 0.14); for (const y of [0, 6]) assert.equal(altoAutos(T, 25, y), altoAutos(V, 25, y));
  assert.ok(m.supuestos.some((t) => t.startsWith('Techo del quincho') && /7 m/.test(t) && /calculista/.test(t))); assert.ok(JSON.stringify(paraLaCasa(m)).includes('7 filas'), 'menos policarbonato');
});

test('De la casa hacia adentro, es la V54', () => {
  const casa = (n) => { const e = n.electrico; return { muros: n.muros, recintos: n.recintos, muebles: n.muebles.filter((q) => q.rect[2] < 18), ventanas: n.vigas, techo: n.alturas, interior: n.interior, lucarnas: n.lucarnas, puntos: e.puntos.filter((q) => q.en[0] <= 18.1), luces: e.luces.filter((l) => !['terraza', 'quincho', 'autos'].includes(l.id) && !(l.focos ?? []).some((f) => f[0] > 18.1)), terreno: n.terreno, piscina: n.piscina, claro: n.claro, arboles: n.arboles }; };
  assert.deepEqual(casa(m), casa(v54));
});
