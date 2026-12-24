// La lista de materiales tiene que salir del plano y tener un precio con fuente en cada renglón.
import test from 'node:test';
import assert from 'node:assert/strict';
import { leerModelo, lista, medidas } from '../docs/materiales/cantidades.mjs';
import { cargarPrecios, presupuesto } from '../docs/materiales/armar.mjs';
import { TABLA, tablas } from '../docs/materiales/tablas.mjs';

const m = leerModelo(), k = medidas(m), P = lista(m), r = (partida, precio) => P.find((p) => p.id === partida).renglones.find((x) => x.precio === precio);

test('Materiales: las cantidades cuadran con el plano', () => {
  const cerca = (a, b, t) => assert.ok(Math.abs(a - b) < 0.01, `${t}: ${a} ≠ ${b}`);
  cerca(r('sip', 'sip-114').q, k.muros, 'panel de muro'); cerca(r('piel', 'zinc-negro').q, k.muros + k.techo, 'plancha');
  cerca(r('ventanas', 'vent-fija-m2').q + r('ventanas', 'vent-fija-chica').q + k.abre, k.vidrio, 'vidrio fijo más el que se abre');
  assert.equal(r('ventanas', 'vent-proyectante').q + r('ventanas', 'vent-abatible').q + r('ventanas', 'vent-bano').q, k.hojas.length, 'una hoja por renglón');
  assert.equal(P.find((p) => p.id === 'ventanas').pedido.length, k.vent.length + 1, 'el pedido lleva todas las ventanas');
  cerca(r('pisos', m.interior?.piso === 'maderato' ? 'piso-maderato' : 'porcelanato-madera-alt').q + r('pisos', 'porcelanato-bano').q, k.util, 'piso');
  assert.equal(r('puertas', m.interior ? 'puerta-enchapada' : 'puerta-interior').q + r('puertas', 'puerta-corredera-alt').q + 2, k.puertas.length, 'puertas');
});

test('Materiales: cada renglón tiene precio, tipo y fuente', () => {
  for (const x of cargarPrecios().values()) {
    assert.ok(Number.isInteger(x.precio) && x.precio > 0, `${x.id}: precio`); assert.ok(['pagina', 'buscador', 'estimado'].includes(x.tipo), `${x.id}: tipo`);
    if (x.tipo === 'estimado') assert.ok(x.nota, `${x.id}: un estimado explica de dónde sale`); else assert.match(x.url, /^https:\/\/[^/]+/, `${x.id}: link al producto`);
  }
  for (const p of presupuesto(m)) for (const x of p.renglones) assert.ok(x.total > 0 && Number.isFinite(x.total), `${p.nombre}: ${x.que}`);
});

test('Materiales: las tablas se cuentan pared por pared y sin los baños', () => {
  const t = tablas(m), de = (id) => t.lista.find((q) => q.id === id), m2 = TABLA.largo * TABLA.avance;
  for (const id of m.interior.lisos) assert.ok(!de(id), `${id} no lleva tabla`);
  // El estudio a mano: el contorno por el alto del cielo, menos la ventana y la puerta.
  assert.ok(Math.abs(de('estudio').m2 - (2 * (3.26 + 3) * 2.55 - 2.4 * 1.4 - 0.9 * 2.1)) < 0.1, `estudio: ${de('estudio').m2}`);
  for (const q of t.lista) assert.ok(q.tablas * m2 >= q.m2 && q.tablas * m2 <= q.m2 * 1.2, `${q.nombre}: ${q.tablas} tablas para ${q.m2.toFixed(1)} m²`);
  assert.equal(r('tablas', 'tabla-interior').q, t.tablas);
});
