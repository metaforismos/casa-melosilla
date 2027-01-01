// La lista de materiales tiene que salir del plano y tener un precio con fuente en cada renglón.
import test from 'node:test';
import assert from 'node:assert/strict';
import { faldonPiel, leerModelo, lista, medidas, panos } from '../docs/materiales/cantidades.mjs';
import { cargarPrecios, presupuesto } from '../docs/materiales/armar.mjs';
import { TABLA, tablas } from '../docs/materiales/tablas.mjs';

const HOY = leerModelo(), m = leerModelo('v56'), k = medidas(m), P = lista(m), r = (partida, precio) => P.find((p) => p.id === partida).renglones.find((x) => x.precio === precio);

test('Materiales: las cantidades cuadran con el plano', () => {
  const cerca = (a, b, t) => assert.ok(Math.abs(a - b) < 0.01, `${t}: ${a} ≠ ${b}`);
  cerca(r('sip', 'sip-114').q, k.muros, 'panel de muro'); cerca(r('piel', 'zinc-negro').q, k.techo, 'plancha');
  // Sin marco van solo los paños fijos; las que se abren se compran enteras, con su marco (Andrés, V48).
  cerca(r('ventanas', 'termopanel-m2').q, k.vidrio - k.abre, 'termopanel'); cerca(panos(k).fijos.reduce((s, p) => s + p.w * p.z, 0) + k.abre, k.vidrio, 'paños fijos más las hojas');
  cerca(r('ventanas', 'ventana-proyectante').q, k.abre, 'ventanas que se abren'); assert.ok(!r('ventanas', 'bastidor-proyectante'));
  assert.ok(panos(k).mayor.w * panos(k).mayor.z * 25 < 85, 'ningún paño pesa más de 85 kg');
  assert.equal(P.find((p) => p.id === 'ventanas').pedido.length, k.vent.length + 1, 'el pedido lleva todas las ventanas');
  cerca(r('pisos', m.interior?.piso === 'maderato' ? 'piso-maderato' : 'porcelanato-madera-alt').q + r('pisos', 'porcelanato-bano').q, k.util, 'piso');
  assert.equal((r('puertas', m.interior ? 'puerta-enchapada' : 'puerta-interior')?.q ?? 0) + (r('puertas', 'puerta-corredera-alt')?.q ?? 0) + (r('puertas', 'puerta-oculta')?.q ?? 0) + (r('puertas', 'puerta-interior')?.q ?? 0) + 2, k.puertas.length, 'puertas');
});

test('Materiales: siding en los muros y zinc solo en el techo', () => {
  const n = medidas(HOY), piel = presupuesto(HOY).find((p) => p.id === 'piel'), de = (id) => piel.renglones.find((x) => x.precio === id);
  assert.ok(Math.abs(de('siding-pizarra').q - n.muros - faldonPiel(HOY, n)) < 0.01 && Math.abs(de(HOY.estructura ? 'zinc-techo' : 'zinc-negro').q - n.techo) < 0.01); assert.equal(de('siding-pizarra').envases, 2, 'dos pallets'); assert.ok(de('siding-pizarra').elegido, 'lo eligió Andrés');
  assert.ok(2 * 70 > n.muros, 'también alcanzan con los 70 m² que dice Sodimac'); assert.ok(Math.abs(de('mo-siding').q + de('mo-zinc').q - n.muros - n.techo) < 0.01, 'la mano de obra cubre todo una vez');
});

test('Materiales: cada renglón tiene precio, tipo y fuente', () => {
  for (const x of cargarPrecios().values()) {
    assert.ok(Number.isInteger(x.precio) && x.precio > 0, `${x.id}: precio`); assert.ok(['pagina', 'buscador', 'estimado'].includes(x.tipo), `${x.id}: tipo`);
    if (x.tipo === 'estimado') assert.ok(x.nota, `${x.id}: un estimado explica de dónde sale`); else assert.match(x.url, /^https:\/\/[^/]+/, `${x.id}: link al producto`);
  }
  for (const v of [m, HOY]) for (const p of presupuesto(v)) for (const x of p.renglones) assert.ok(x.total > 0 && Number.isFinite(x.total), `${v.id}, ${p.nombre}: ${x.que}`);
});

test('Materiales: radier en toda la casa y la terraza, y lo de afuera sale del plano', () => {
  const de = (partida, precio) => lista(HOY).find((p) => p.id === partida).renglones.find((x) => x.precio === precio)?.q, cerca = (a, b, t) => assert.ok(Math.abs(a - b) < 0.02, `${t}: ${a} ≠ ${b}`), n = medidas(HOY);
  cerca(de('fundacion', HOY.estructura ? 'malla-c188' : 'malla-acma'), n.planta, 'radier de la casa'); cerca(de('terraza', 'malla-acma'), n.ext.terraza, 'radier de la terraza'); assert.ok(!/pilote|colaborante|baranda/i.test(JSON.stringify(lista(HOY))), 'sin pilotes');
  cerca(de('fundacion', 'relleno-estabilizado'), 18.2 * 9.2 * 0.2 + 4.05, 'relleno');
  cerca(de('piscina', 'piscina-impermeabilizante'), 7 * 3 + 2 * (7 + 3) * 1.5, 'fondo y muros de la piscina'); cerca(de('lucarnas', 'vidrio-lucarna'), 2 * 0.7 * 1, 'vidrio de las lucarnas'); cerca(de('jardin', 'pasto-rollo'), 225.78, 'pasto'); cerca(de('terraza', 'grava-autos'), 7 * 6 - 1.2 * 6 - (HOY.bodega.rect[2] - HOY.franja.rect[2]) * (HOY.bodega.rect[3] - HOY.bodega.rect[1]), 'grava de los autos, sin la franja firme ni la bodega'); cerca(de('gradas', 'malla-acma'), 4.3 * 0.72, 'gradas');
  assert.equal(de('ventanas', 'ventana-abatible'), undefined, 'ninguna abre de lado (Andrés)'); cerca(de('ventanas', 'ventana-proyectante'), n.abre, 'las que se abren');
  assert.ok(!JSON.stringify(lista(HOY)).includes('salida de emergencia'), 'ninguna ventana es salida de emergencia (Andrés)');
});

test('Materiales: las tablas se cuentan pared por pared y sin los baños', () => {
  const t = tablas(m), de = (id) => t.lista.find((q) => q.id === id), m2 = TABLA.largo * TABLA.avance;
  for (const id of m.interior.lisos) assert.ok(!de(id), `${id} no lleva tabla`);
  // El estudio a mano: el contorno por el alto del cielo, menos la ventana y la puerta.
  assert.ok(Math.abs(de('estudio').m2 - (2 * (2.78 + 3) * 2.55 - 1.9 * 1.4 - 0.9 * 2.1)) < 0.1, `estudio: ${de('estudio').m2}`);
  // El living pierde más: el muro de la estufa, de 1,20 m, deja un retazo de 80 cm por tabla.
  for (const q of t.lista) assert.ok(q.tablas * m2 >= q.m2 && q.tablas * m2 <= q.m2 * 1.25, `${q.nombre}: ${q.tablas} tablas para ${q.m2.toFixed(1)} m²`);
  assert.equal(r('tablas', 'tabla-interior').q, t.tablas);
});

test('Materiales: cada alternativa reemplaza a un precio en uso y se mide igual', () => {
  const precios = cargarPrecios(), todos = [m, HOY].flatMap((v) => presupuesto(v)).flatMap((p) => p.renglones), clase = (u) => ({ 'm lineal': 'm', kg: 'kg' })[u] ?? u;
  for (const x of precios.values()) for (const id of x.opcion_de ?? []) {
    const base = precios.get(id), r = todos.find((y) => y.clave === id); if (base && !r) continue; // lo que la última versión dejó de usar
    assert.ok(base && r?.opciones, `${x.id} es opción de ${id}, que no está en la lista`);
    assert.ok(clase(x.unidad) === clase(base.unidad) || (clase(base.unidad) === 'un' && x.unidad === 'un'), `${x.id} se mide en ${x.unidad} y ${id} en ${base.unidad}`);
    const o = r.opciones.find((y) => y.id === x.id); assert.ok(o.total > 0 && o.corto, x.id); assert.ok(o.envases * (x.rinde || 1) >= o.neta - 1e-6, `${x.id}: alcanza`);
  }
  // Lo de partida es una de las opciones y cuesta lo mismo que en el total.
  for (const r of todos.filter((y) => y.opciones)) assert.equal(r.opciones.find((o) => o.id === r.clave).total, r.total, r.clave);
  assert.ok(todos.find((r) => r.clave === 'piso-maderato').elegido, 'el piso ya lo eligió Andrés');
  const pega = todos.find((r) => r.clave === 'adhesivo' && r.sinPegar); assert.ok(pega.sinPegar.total < pega.total, 'un piso flotante ahorra adhesivo');
});

test('Materiales: por el lado que se ve, la tabla sigue sobre las puertas escondidas; por el otro son un vano', () => {
  const de = (n, id) => tablas(n).lista.find((q) => q.id === id).m2, sin = structuredClone(m); for (const v of sin.muros.flatMap((w) => w.vanos)) if (v.recinto === 'Logia' && v.oculta) { delete v.oculta; delete v.cara; }
  assert.ok(Math.abs(de(m, 'comun') - de(sin, 'comun') - 1.04 * 2.16) < 0.15, `por la cocina la pared se cuenta entera: ${de(m, 'comun') - de(sin, 'comun')}`);
  assert.ok(de(m, 'logia') <= de(sin, 'logia') + 0.01, 'por dentro de la logia sigue siendo un vano');
});

test('Materiales: los baños van enteros con cerámica y el living se calienta con la estufa', () => {
  const de = (id) => lista(m).flatMap((p) => p.renglones).find((x) => x.precio === id), vano = (re) => m.muros.flatMap((w) => w.vanos).filter((v) => re.test(v.recinto)).reduce((s, v) => s + (v.a - v.de) * (v.dintel - (v.ante ?? 0)), 0);
  // A mano: el contorno de cada baño por el alto del cielo, menos sus puertas y ventanas.
  const bano = 2 * (2.165 + 3) * 2.55 - vano(/^Baño suite/), bano2 = 2 * (2.065 + 3) * 2.55 - vano(/^Baño 2/), visitas = 2 * (0.98 + 1.48 + 0.98 + 1.4) * 2.55 - vano(/^(Baño|WC) de visitas/) - 0.65 * 2.16; // el lavamanos y el WC (V54): la puerta entre los dos quita por ambos lados
  assert.ok(Math.abs(tablas(m).liso - (bano + bano2 + visitas)) < 0.4, `baños: ${tablas(m).liso} contra ${bano + bano2 + visitas}`);
  assert.ok(de('ceramica-muro').q > tablas(m).liso); assert.ok(de('estufa-pellet') && !de('split-18')); assert.equal(de('split-9').q, 3);
  const hoy = (id) => lista(HOY).flatMap((p) => p.renglones).find((x) => x.precio === id)?.q; assert.deepEqual([hoy('split-12'), hoy('split-9'), hoy('inst-split'), hoy('panel-calefactor')], [1, undefined, 1, 2], 'aire de 12.000 BTU solo en el dormitorio principal y panel eléctrico en los otros dos (Andrés, 27-dic)');
  assert.equal(de('tirador-closet').q, 6 + 5 + 3 + 2, 'un tirador por puerta de clóset, y dos en el mueble alto de la logia');
});
