// La lista de materiales tiene que salir del plano y tener un precio con fuente en cada renglón.
import test from 'node:test';
import assert from 'node:assert/strict';
import { leerModelo, lista, medidas } from '../docs/materiales/cantidades.mjs';
import { cargarPrecios, presupuesto } from '../docs/materiales/armar.mjs';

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
