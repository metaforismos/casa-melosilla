// La luz del día: dónde está el sol, por dónde entra y cuánto cambia al abrir las puertas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ultima } from '../herramientas/ficha.mjs';
import { sol, momento, enChile, haciaElSol, claridad, sobreElCerro, piezas, repartir, enElPiso, adelante } from '../publico/dia.js';

const m = JSON.parse(readFileSync(new URL(`../modelo/${ultima()}.json`, import.meta.url))), G = Math.PI / 180;
const cerca = (a, b, tol, que) => assert.ok(Math.abs(a - b) <= tol, `${que}: ${a.toFixed(2)}, se esperaba ${b} ± ${tol}`);
const puertas = m.muros.filter((w) => !w.ext).flatMap((w) => w.vanos.map((_, i) => `${w.id}:${i}`));
const luz = (mes, h, abiertas = [], mas = {}) => { const s = sol(momento(2027, mes, 21, h)), c = claridad(s.alto), dir = haciaElSol(s); return repartir({ m, abiertas, dir, solLux: c.sol * sobreElCerro(m, dir), cieloLux: c.cielo, rayos: 0.25, ...mas }); };

test('las horas son las de Chile, con su horario de verano', () => {
  assert.equal(momento(2027, 1, 15, 12).toISOString(), '2027-01-15T15:00:00.000Z');
  assert.equal(momento(2027, 7, 15, 12).toISOString(), '2027-07-15T16:00:00.000Z');
  assert.deepEqual(enChile(momento(2027, 7, 15, 9.5)), { a: 2027, m: 7, d: 15, h: 9.5 });
});

test('el sol llega a mediodía al alto que le toca en Casablanca', () => {
  const alto = (mes) => Math.max(...Array.from({ length: 121 }, (_, i) => sol(momento(2027, mes, 21, 12 + i / 60)).alto)) / G;
  cerca(alto(12), 90 - 33.3 + 23.44, 0.1, 'verano'); cerca(alto(6), 90 - 33.3 - 23.44, 0.1, 'invierno'); cerca(alto(3), 90 - 33.3, 0.6, 'otoño');
});

test('en la mañana el sol viene del frente y en la tarde lo tapa el cerro', () => {
  assert.ok(haciaElSol(sol(momento(2027, 3, 21, 10)))[1] > 0.5);
  assert.equal(sobreElCerro(m, haciaElSol(sol(momento(2027, 3, 21, 10)))), 1);
  const tarde = sol(momento(2027, 3, 21, 18.75)); assert.ok(tarde.alto > 0); assert.equal(sobreElCerro(m, haciaElSol(tarde)), 0);
});

test('cada pieza tiene por dónde recibir luz', () => {
  const { P, fuera } = piezas(m, () => true); assert.equal(P.length <= 16, true);
  const vistas = new Set(fuera.map((w) => w.pieza)), cola = [...vistas]; for (const p of cola) for (const v of P[p].vanos.flat()) if (v.va >= 0 && !vistas.has(v.va)) { vistas.add(v.va); cola.push(v.va); }
  assert.deepEqual(P.filter((_, i) => !vistas.has(i)).map((p) => p.id), []);
});

test('abrir las puertas aclara el fondo del pasillo, y de día siempre hay luz junto a las ventanas', () => {
  // Sin las lucarnas del techo (V53), que son las que alumbran hoy el pasillo.
  const x = 5, y = 3.82, solo = { m: { ...m, lucarnas: undefined } }, a = luz(12, 12, [], solo), b = luz(12, 12, puertas, solo), fondo = (r) => (enElPiso(r, x, y).cielo + enElPiso(r, x + 0.8, y).cielo) / 2;
  assert.ok(fondo(b) > 2 * fondo(a), `cerradas ${fondo(a).toFixed(0)}, abiertas ${fondo(b).toFixed(0)}`);
  assert.ok(enElPiso(a, 15, 7.5).cielo > 5 * fondo(a)); assert.ok(a.luz.every(Number.isFinite));
});

test('nunca entra más luz de la que hay afuera, y de noche solo alumbra la lámpara', () => {
  const r = luz(3, 10); assert.ok(Math.max(...r.media) < r.suelo / 5);
  const oscura = luz(6, 22), con = luz(6, 22, [], { lamparas: [[5.8, 6.7, 2.49, 1300]], verLampara: true });
  assert.ok(enElPiso(oscura, 5.8, 6.7).cielo < 1); cerca(enElPiso(con, 5.8, 6.7).cielo, 1300 / Math.PI / 2.49 ** 2, 40, 'bajo la lámpara');
  assert.ok(enElPiso(con, 9, 6.7).cielo < 1, 'con la puerta cerrada no pasa a la pieza de al lado');
});

test('lo que uno tiene delante no atraviesa puertas cerradas', () => {
  const casa = piezas(m), [x] = adelante(casa, 11.5, 3.82, Math.PI); cerca(x, 10, 0.01, 'desde el living se pasa al pasillo');
  const [, y] = adelante(casa, 5.8, 5, -Math.PI / 2); assert.ok(y > 4.5, 'desde el dormitorio de Alicia no se pasa al pasillo');
});

test('la luz no se crea ni se pierde: lo que da una lámpara es lo que absorben las superficies y sale por la ventana', () => {
  const r = repartir({ m, dir: [0, 0.5, 0.866], solLux: 0, cieloLux: 0, lamparas: [[5.27, 1.6, 2.49, 1300]], verLampara: true }), p = r.cajas.findIndex((q) => q.id === 'bano-2'), { rect: [a, b, c, d], c0 } = r.cajas[p];
  const devuelve = [[0.78, 0.77, 0.74], [0.3, 0.27, 0.23], [0.82, 0.81, 0.79]], peso = [0.3, 0.59, 0.11], { vanos } = piezas(m).P[p]; let suma = 0;
  for (let f = 0; f < 6; f++) for (let j = 0; j < 12; j++) for (let i = 0; i < 16; i++) {
    const largo = f < 2 ? d - b : c - a, s0 = (f < 2 ? b : a) + (i / 16) * largo, z0 = (j / 12) * 3.7, z1 = Math.min(c0, z0 + 3.7 / 12); if (f < 4 && z1 <= z0) continue;
    const area = f < 4 ? (largo / 16) * (z1 - z0) : ((c - a) * (d - b)) / 192, vidrio = f < 4 ? vanos[f].reduce((s, q) => s + Math.max(0, Math.min(s0 + largo / 16, q.a) - Math.max(s0, q.de)) * Math.max(0, Math.min(z1, q.z1) - Math.max(z0, q.z0)), 0) : 0;
    for (let k = 0; k < 3; k++) suma += peso[k] * r.luz[4 * (((p * 6 + f) * 12 + j) * 16 + i) + k] * ((area - vidrio) * (1 - devuelve[f < 4 ? 0 : f - 3][k]) + vidrio);
  }
  cerca(suma, 1300, 40, 'lúmenes');
});
