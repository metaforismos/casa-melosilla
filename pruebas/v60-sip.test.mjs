// Los muros de panel SIP de la V60 (Franklin, 1-ene-2027: «el metalcon es solo para el techo y los muros interiores son de panel sip»; Andrés: «Dibuja la V60»). El living sigue en fierro y el techo en Metalcon. Si se mueve un muro que carga o una ventana, mandan estas y `verifica59.py v60`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gruposDe, piezasEstructura } from '../publico/estructura.js';
import { murosMetalcon, resisten } from '../publico/metalcon.js';
import { estructura } from '../publico/dibujo.js';
import { lista } from '../docs/materiales/cantidades.mjs';
import { paraLaCasa } from '../docs/materiales/armar.mjs';

const leer = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url))), m = leer('modelo/v60.json'), v59 = leer('modelo/v59.json'), Q = m.estructura.metalcon, S = Q.sip;
const piezas = piezasEstructura(m), del = (g) => piezas.filter((p) => p.grupo === g), muros = murosMetalcon(m), partida = lista(m).find((p) => p.id === 'metalcon'), r = (c) => partida.renglones.find((x) => x.precio === c);

test('Los muros de afuera y los diez de adentro que cargan son de panel; no queda ningún pie de Metalcon en un muro', () => {
  assert.deepEqual([S.afuera, S.adentro], [0.114, 0.092]); assert.equal(del('sip').length, 14); assert.equal(del('metalcon').length, 0);
  for (const w of muros) assert.equal(w.d, w.ext ? 0.114 : 0.092, w.id); assert.deepEqual(Object.keys(Q.muros), Object.keys(v59.estructura.metalcon.muros), 'los mismos diez muros');
  for (const p of piezas) for (const [c] of p.lleva) assert.ok(!/^c-(60|90)x/.test(c), `${p.nombre} lleva ${c}`);
  for (const p of del('sip')) { const [{ pts, huecos, a0, a1 }] = p.placas, w = muros.find((q) => q.id === p.muro); assert.ok(Math.abs(a1 - a0 - w.d) < 1e-9); assert.equal(huecos.length, w.w.vanos.length, `${p.nombre}: un hueco por vano`); assert.ok(pts.every(([, z]) => z < 4.05)); }
  assert.ok(gruposDe(m).some((g) => g.id === 'sip') && !gruposDe(m).some((g) => g.id === 'metalcon')); assert.ok(gruposDe(v59).some((g) => g.id === 'metalcon'), 'la V59 sigue en Metalcon');
});

test('El Metalcon queda en el techo y los dinteles, y el living sigue en fierro', () => {
  const liviana = del('liviana'), dinteles = liviana.filter((p) => /^Dintel/.test(p.nombre)); assert.equal(liviana.filter((p) => /^Viga/.test(p.nombre)).length, Q.vigas.reduce((s, v) => s + v.x.length, 0));
  const conVano = muros.filter((w) => w.w.vanos.some((v) => v.tipo !== 'paso' || true) && w.w.vanos.length); assert.ok(dinteles.length >= 8 && dinteles.length <= conVano.length + Q.dinteles.length);
  assert.equal(del('tablero').length, 1, 'solo el tablero del techo'); assert.deepEqual(del('fierro').length, piezasEstructura(v59).filter((p) => p.grupo === 'fierro').length); assert.deepEqual(m.estructura.pilares, v59.estructura.pilares);
});

test('La lista cobra los paneles dibujados, con su madera, y ya no cobra pies ni placa de muro', () => {
  const area = (c) => del('sip').reduce((s, p) => s + p.lleva.reduce((a, [k, q]) => a + (k === c ? q : 0), 0), 0);
  assert.ok(Math.abs(r('sip-114').q - area('sip-114')) < 0.01 && Math.abs(r('sip-92').q - area('sip-92')) < 0.01); assert.ok(r('sip-114').q > 120 && r('sip-114').q < 160 && r('sip-92').q > 90 && r('sip-92').q < 130);
  for (const c of ['c-90x085', 'c-60x085']) assert.ok(!r(c), c); for (const c of ['c-150x085', 'c-150x100', 'osb-11', 'ancla-muro', 'pino-solera', 'pino-2x3', 'clavo', 'espuma-pu']) assert.ok(r(c)?.q > 0, c);
  assert.ok(partida.renglones.some((x) => x.precio === 'mo-sip') && !partida.renglones.some((x) => x.precio === 'mo-metalcon')); assert.match(partida.pie, /ensayo/);
  const filas = paraLaCasa(m).partidas.flatMap((p) => p.filas), p92 = filas.find((f) => f.clave === 'sip-92'); assert.ok(p92 && p92.opciones[0].total > 0, 'el panel de 92 mm tiene precio');
  const tab = lista(m).find((p) => p.id === 'tabiques').renglones; assert.ok(tab.some((x) => x.precio === 'pino-tabique') && !tab.some((x) => x.precio === 'pino-2x3'), 'el pino de los tabiques no se mezcla con el de los paneles');
});

test('El sismo se volvió a comprobar con panel, y se dice que es un supuesto sin ensayo ni firma', () => {
  const t = leer('modelo/v60.json') && readFileSync(new URL('../docs/revision/calculos/estructura/verifica60.txt', import.meta.url), 'utf8'); assert.match(t, /RESTO, con panel SIP/); assert.match(t, /TODO CUMPLE\s*$/); assert.doesNotMatch(t, /NO CUMPLE/); assert.doesNotMatch(t, /clavo cada (100|75) mm/, 'todo clavado cada 15 cm, como dice el modelo');
  assert.deepEqual(Q.tornillo, {}); assert.equal(del('ancla').length, 2 * muros.reduce((s, w) => s + resisten(m, w).length, 0));
  const s = m.supuestos.find((x) => x.startsWith('Muros de panel SIP')); assert.ok(s && /supuesto propio/.test(s) && /ensayo/.test(s) && /calculista/.test(s)); assert.ok(m.supuestos.some((x) => /poliestireno y no lana/.test(x) && /ruido/.test(x)));
});

test('En «Estructura» la leyenda habla de panel SIP, y en la V59 sigue diciendo Metalcon', () => {
  assert.match(estructura(m, 'acero').svg, /Muros de panel SIP: \d+ m/); assert.match(estructura(v59, 'acero').svg, /Muros de Metalcon: \d+ m/); assert.ok(!/NaN|undefined/.test(estructura(m, 'acero').svg));
});
