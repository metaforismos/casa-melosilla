// Lo que se toca en el 3D tiene que estar en la lista de materiales, y la lista pública no puede llevar lo que es interno.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { loQueEs, loQueLleva, loSuyo, panosDe, AFUERA } from '../publico/materiales.js';
import { piezasAfuera, piezasPiso, techosCostado } from '../publico/geometria.js';
import { ultima } from '../herramientas/ficha.mjs';
import { paraLaCasa, presupuesto, cargarPrecios } from '../docs/materiales/armar.mjs';

// La última versión, con su lista.
const prueba = readdirSync(new URL('../publico/', import.meta.url)).map((f) => f.match(/^materiales-(v\d+p)\.json$/)?.[1]).filter(Boolean);
for (const [id, archivo] of [[ultima(), 'materiales.json'], ...prueba.map((v) => [v, `materiales-${v}.json`])]) {
const m = JSON.parse(readFileSync(new URL(`../modelo/${id}.json`, import.meta.url)));
const crudo = readFileSync(new URL(`../publico/${archivo}`, import.meta.url), 'utf8'), lista = JSON.parse(crudo), filas = lista.partidas.flatMap((p) => p.filas), claves = new Set(filas.map((f) => f.clave));
const esta = (q, de) => assert.ok(q && (q.nombre || claves.has(q) || lista.partidas.some((p) => p.nombre === q.partida)), `${de}: ${JSON.stringify(q)} no está en la lista`);

test(id + ': la lista está al día con el plano', () => {
  assert.equal(lista.version, m.id);
  assert.deepEqual(lista, JSON.parse(JSON.stringify(paraLaCasa(m))), 'correr node docs/materiales/armar.mjs');
});

test(id + ': la lista pública suma lo mismo que el presupuesto, solo en materiales', () => {
  const suma = filas.reduce((s, f) => s + (f.opciones.find((o) => o.id === f.clave) ?? f.opciones[0]).total, 0), presu = presupuesto(m, cargarPrecios()).flatMap((p) => p.renglones).filter((r) => !r.mo).reduce((s, r) => s + r.total, 0);
  assert.ok(Math.abs(suma - presu) < 5, `${suma} y ${presu}`);
  assert.equal(new Set(filas.map((f) => f.clave)).size, filas.length, 'una fila por material');
});

test(id + ': la lista pública no lleva mano de obra, notas internas ni precios de colaborador dichos como tales', () => {
  assert.doesNotMatch(crudo, /colaborador|intelligence\.|franklin|stock|"mo-|"nota"|carla/i);
  for (const f of filas) for (const o of f.opciones) if (o.url) assert.match(o.url, /^https:\/\//, f.clave);
});

test(id + ': cada ventana, puerta y clóset muestra lo suyo, y entre todos suman lo de la lista', () => {
  const suma = {}, sumar = (clave, s) => { assert.ok(s?.q > 0, clave); suma[clave] = (suma[clave] ?? 0) + s.q; }, fila = (c) => filas.find((f) => f.clave === c), vistos = new Set();
  for (const muro of m.muros) for (const vano of muro.vanos) {
    const de = { muro, vano }, h = muro.de[1] === muro.a[1], en = (l, z) => (h ? [l, muro.de[1], z] : [muro.de[0], l, z]);
    if (vano.tipo !== 'ventana') { const c = loQueEs(m, { mat: 'pared', p: en(vano.de, 1), de }); if (fila(c).q > 1) sumar(c, loSuyo(m, c, { p: en(vano.de, 1), de })); continue; }
    if (vano.hoja || vano.abre) { const c = loQueEs(m, { mat: 'vidrio', de, hoja: true }), s = loSuyo(m, c, { p: en(vano.de, 1), de }); sumar(c, s); vistos.add(s.q.toFixed(3)); }
    for (const [a, b, z0, z1] of panosDe(vano)) for (const mat of ['vidrio', 'rodon']) { const p = en((a + b) / 2, (z0 + z1) / 2), c = loQueEs(m, { mat, p, de }), s = loSuyo(m, c, { p, de }); sumar(c, s); if (mat === 'vidrio') vistos.add(s.q.toFixed(3)); }
  }
  for (const mueble of m.muebles.filter((q) => ['closet', 'despensa'].includes(q.tipo))) sumar('closet-medida', loSuyo(m, 'closet-medida', { de: { mueble } }));
  for (const [c, q] of Object.entries(suma)) assert.ok(Math.abs(q - fila(c).q) < 0.01, `${c}: ${q} y la lista dice ${fila(c).q}`);
  for (const c of ['ventana-proyectante', ...(m.pasto ? [] : ['ventana-abatible']), 'termopanel-m2', 'rodon-ventana', 'puerta-oculta', 'closet-medida']) assert.ok(suma[c], c);
  assert.ok(vistos.size > 8, 'las ventanas no valen todas lo mismo'); assert.equal(loSuyo(m, 'tabla-interior', { p: [1, 1, 1] }), null, 'una pared muestra el total'); assert.deepEqual(loSuyo(m, 'wc', { p: [1, 1, 1], de: { mueble: {} } }), {}, 'un WC, el precio de uno');
});

test(id + ': todo mueble, ventana, puerta y pieza de afuera lleva a un material de la lista', () => {
  const mats = ['madera', 'mueble', 'interiorMueble', 'loza', 'cromo', 'espejo', 'foco', 'cristal', 'pomo', 'piedra', 'oscuro', 'acero', 'tubo', 'pared', 'marco'];
  for (const q of m.muebles) for (const mat of mats) for (const alto of [0.5, 2]) esta(loQueEs(m, { mat, p: [(q.rect[0] + q.rect[2]) / 2, (q.rect[1] + q.rect[3]) / 2, alto], de: { mueble: q } }), `${q.tipo}, ${mat}`);
  for (const muro of m.muros) for (const vano of muro.vanos) for (const mat of ['vidrio', 'traslucido', 'rodon', 'hoja', 'pared', 'pomo', 'marco', 'cerco']) for (const hoja of [true, false]) esta(loQueEs(m, { mat, p: [0, 0, 1], de: { muro, vano }, hoja }), `${muro.id}, ${vano.tipo}, ${mat}`);
  for (const q of piezasAfuera(m)) { assert.ok(q.es && AFUERA[q.es], `una pieza de afuera sin nombre: ${JSON.stringify(q.r0)}`); esta(loQueEs(m, { mat: q.mat, de: { afuera: q.es } }), q.es); }
  for (const mat of ['bloque', 'oscuro', 'acero', 'ladrillo']) esta(loQueEs(m, { mat, de: { quincho: true } }), `quincho, ${mat}`);
  for (const mat of ['zinc', 'pared', 'ceramica', 'maderato', 'banoPiso', 'terraza', 'autos', 'acceso', 'losa', 'divisor', 'fibro']) esta(loQueEs(m, { mat, p: [1, 1, 1] }), mat);
  assert.ok(techosCostado(m).length); for (const mat of ['cubierta', 'zinc', 'blanco', 'opal', 'onda', 'marco', 'panel', 'foco']) esta(loQueEs(m, { mat, p: [1, 1, 2.5], techo: true }), `techo, ${mat}`);
  assert.equal(loQueEs(m, { mat: 'hoja-de-arbol', p: [40, 20, 3] }), undefined, 'un árbol no es de la lista');
});

test(id + ': el radier se muestra completo y cada muro, tabique y techo dice qué lleva por dentro', () => {
  const [f] = lista.partidas, tiene = (l) => { for (const c of l) assert.ok(claves.has(c), c); };
  assert.deepEqual(loQueEs(m, { mat: 'losa', p: [1, 2, -0.1] }), { partida: f.nombre }); assert.match(f.incluye, /mano de obra/);
  tiene(['relleno-estabilizado', 'emplantillado', ...(m.estructura ? ['malla-c188'] : ['hormigon-g20', 'malla-acma']), 'hormigon-g25', 'fierro-10', 'eps-radier', 'polietileno'].filter((c) => assert.ok(f.filas.some((x) => x.clave === c), `falta ${c}`) ?? true));
  for (const c of ['piso-maderato', 'porcelanato-bano', 'pavimento-terraza']) assert.equal(loQueLleva(m, c, { p: [1, 1, 0] }).partida, f.nombre, c);
  for (const w of m.muros) {
    const h = w.de[1] === w.a[1], de = h ? w.de[0] : w.de[1], a = h ? w.a[0] : w.a[1], k = w.esp / 2, v = [...w.vanos, { de: a, a }][0], l = de + Math.max(0.05, (v.de - de) / 2);
    for (const s of w.ext ? [{ N: 1, O: 1, S: -1, E: -1 }[w.ext]] : [1, -1]) { // por dentro
      const x = loQueLleva(m, 'tabla-interior', { p: h ? [l, w.de[1] + s * k, 1] : [w.de[0] + s * k, l, 1] }); assert.ok(x, w.id); tiene(x.claves);
      if (l > de + 0.3) assert.equal(x.claves.includes(m.estructura?.metalcon && !m.estructura.metalcon.sip ? 'c-90x085' : 'sip-114'), !!w.ext, `${w.id}: solo los muros de afuera llevan panel o perfil de 9 cm`);
    }
  }
  const techo = loQueLleva(m, 'pintura-cielo', { p: [5, 5, 2.5], techo: true }); tiene(techo.claves); assert.ok(techo.claves.includes(m.estructura ? 'lana-120' : 'sip-162-alt'));
  assert.equal(loQueLleva(m, 'zinc-negro', { p: [28, 3, 2.5], techo: true }), null, 'el techo de los autos es otra cosa');
});

if (m.pasto) test(id + ': lo nuevo de la V53 se puede tocar, y bajo el piso va el radier', () => {
  for (const es of new Set(piezasPiso(m).map((q) => q.es))) esta(loQueEs(m, { p: [1, 8, -0.5], de: { piso: es } }), es);
  for (const mat of ['vidrio', 'blanco', 'marco']) esta(loQueEs(m, { mat, p: [6.2, 3.8, 3.5], de: { lucarna: true } }), `lucarna, ${mat}`);
  for (const mat of ['vaso', 'agua', 'terraza']) esta(loQueEs(m, { mat, p: [14, 13, -1], de: { piscina: true } }), `piscina, ${mat}`);
  const de = { jardin: 'pasto-rollo' }; assert.equal(loQueEs(m, { p: [14, 16, -1], de }), 'pasto-rollo'); assert.equal(loQueEs(m, { p: [60, 40, -1], de }), undefined, 'el bosque no es de la lista');
  esta('planta-frente', 'plantas'); assert.equal(loQueEs(m, { p: [5, m.plantas.y, -1], de: { jardin: 'grava-frente' } }), 'planta-frente'); assert.equal(loQueEs(m, { p: [5, 9.3, -1], de: { jardin: 'grava-frente' } }), 'grava-frente');
  for (const y of [4.8, 7]) assert.equal(loQueLleva(m, 'piso-maderato', { p: [6, y, 0] }).partida, 'Fundación y radier'); assert.ok(!lista.partidas.some((p) => /aire|Baranda/.test(p.nombre)));
});
}
