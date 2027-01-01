// V60 (brief de Andrés, 31-dic: «refinamiento arquitectónico, compositivo y constructivo»): la fachada afinada dentro de la V59. Lo que se ve tiene que estar en el modelo, en los planos y en la lista.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { altoMuro, altoCielo, altoTerreno, arranquePiel, despiece, juntasPiel, piezasPiel, proyectar, tramo, vistaDe } from '../publico/geometria.js';
import { fachada } from '../publico/dibujo.js';
import { murosMetalcon, resisten } from '../publico/metalcon.js';
import { loQueEs } from '../publico/materiales.js';
import { faldonPiel, lista, medidas } from '../docs/materiales/cantidades.mjs';
import { paraLaCasa } from '../docs/materiales/armar.mjs';

const leer = (v) => JSON.parse(readFileSync(new URL(`../modelo/${v}.json`, import.meta.url)));
const m = leer('v60'), v59 = leer('v59'), v = vistaDe(m), ext = m.muros.filter((w) => w.ext), muro = (n, id) => n.muros.find((w) => w.id === id);
const enHilada = (z) => Math.abs((z - m.piel.desde) / v - Math.round((z - m.piel.desde) / v)) * v < 0.0015;

test('La planta, la estructura, el techo y las instalaciones son los de la V59', () => {
  for (const k of ['huella', 'cuerpos', 'recintos', 'muebles', 'alturas', 'techoAutos', 'lucarnas', 'estructura', 'electrico', 'gas', 'quincho', 'exterior', 'interior', 'cieloRaso', 'claro', 'arboles', 'pasto', 'estanque', 'closetSolar']) assert.deepEqual(m[k], v59[k], k);
  // De los muros cambia solo el alto de dos tabiques y el de los vidrios altos, que se achican.
  const sinAlto = (w) => ({ ...w, alto: undefined, vanos: w.vanos.map((o) => (o.ante > 2.5 ? { ...o, ante: 0, dintel: 0 } : o)) });
  assert.deepEqual(m.muros.map(sinAlto), v59.muros.map(sinAlto));
  for (const w of ext) w.vanos.forEach((o, i) => { const a = muro(v59, w.id).vanos[i]; assert.ok(o.de === a.de && o.a === a.a && (o.ante ?? 0) >= (a.ante ?? 0) && o.dintel <= a.dintel, `${o.recinto}: ningún vano crece`); });
  const firmes = (n) => murosMetalcon(n).map((q) => resisten(n, q)); assert.deepEqual(firmes(m), firmes(v59), 'los pedazos de muro que resisten el sismo son los mismos');
  assert.ok(m.supuestos.some((s) => /Vidrios altos del frente \(V60\)/.test(s) && /calculista/.test(s)));
});

test('Nueve hiladas de 0,80 a 2,20 m: antepechos y dinteles del frente caen en junta, también los vidrios altos', () => {
  assert.ok(Math.abs(v * 9 - 1.4) < 1e-9); assert.ok(0.19 - v >= 0.03, `traslapo de ${((0.19 - v) * 1000).toFixed(0)} mm`);
  for (const o of muro(m, 'frente').vanos) assert.ok(enHilada(o.ante) && enHilada(o.dintel), `${o.recinto}: ${o.ante}–${o.dintel}`);
  for (const w of ext) for (const o of w.vanos.filter((q) => !q.dintelA)) assert.ok(enHilada(o.dintel) || o.ante > 2.5, `${o.recinto}: dintel en junta`);
  const fuera = ext.flatMap((w) => w.vanos).filter((o) => !enHilada(o.ante ?? 0) && o.tipo === 'ventana').length; assert.ok(fuera > 0 && m.supuestos.some((s) => /no calzan con hilada/.test(s)), 'lo que no calza se dice');
  const z0 = arranquePiel(m); assert.ok(z0 < -0.1 && z0 > -m.alturas.losa, 'el arranque tapa el canto de la losa sin llegar a la tierra'); assert.ok(enHilada(z0));
  for (const o of muro(m, 'frente').vanos.filter((q) => q.ante > 2.5)) { assert.ok(o.ante - 2.2 >= 0.3, 'muro entre los dos vidrios'); assert.ok(altoMuro(m, muro(m, 'frente'), 9) - o.dintel >= 0.3, 'y sobre el de arriba'); }
});

test('Las uniones del siding caen sobre un listón, trabadas, lejos de los vanos, y ninguna tabla pasa de 3,66 m', () => {
  for (const w of ext) {
    const t = tramo(w), j = juntasPiel(m, w), d = despiece(m, w); assert.ok(j.length > 20, w.id);
    for (const [l, z0, z1] of j) {
      assert.ok(Math.abs(((l - t.ini) / 0.4) - Math.round((l - t.ini) / 0.4)) < 1e-6, `${w.id}: unión en ${l.toFixed(2)} fuera de listón`); assert.ok(z1 - z0 <= v + 1e-9);
      for (const o of w.vanos.filter((q) => q.tipo !== 'paso' && (z0 + z1) / 2 > (q.ante ?? 0) && (z0 + z1) / 2 < q.dintel)) assert.ok(l <= o.de - m.piel.libre + 1e-9 || l >= o.a + m.piel.libre - 1e-9, `${w.id}: unión a menos de ${m.piel.libre} m de ${o.recinto}`);
      assert.ok(!j.some(([l2, z2]) => Math.abs(l2 - l) < 1e-6 && Math.abs(z2 - z1) < 1e-6), `${w.id}: dos uniones seguidas en ${l.toFixed(2)}`);
    }
    for (const [a, b] of d.piezas) assert.ok(b - a <= 3.66 + 1e-9, `${w.id}: tabla de ${(b - a).toFixed(2)} m`);
  }
});

test('La lista cobra el siding dibujado: el área del despiece es la de los muros más el faldón, y alcanzan dos pallets', () => {
  const k = medidas(m), cortes = ext.map((w) => despiece(m, w)), area = cortes.reduce((s, d) => s + d.metros, 0) * v, tablas = cortes.reduce((s, d) => s + d.tablas, 0);
  assert.ok(Math.abs(area - k.muros - faldonPiel(m, k)) / area < 0.03, `${area.toFixed(1)} m² dibujados contra ${(k.muros + faldonPiel(m, k)).toFixed(1)} en la lista`);
  assert.ok(tablas * 1.1 <= 300, `${tablas} tablas más 10 % caben en dos pallets de 150`);
  const piel = lista(m).find((p) => p.id === 'piel').renglones.find((r) => r.precio === 'siding-pizarra'); assert.ok(piel.para.includes(`${tablas} tablas`));
  assert.ok(lista(m).flatMap((p) => p.renglones).some((r) => r.precio === 'pino-muro-cara' && /junto a la puerta/.test(r.que)), 'el paño de la entrada está en la lista');
});

test('Cada ventana de afuera lleva forro del vidrio al plomo del muro, y nada asoma', () => {
  const P = piezasPiel(m), forros = P.filter((p) => p.es === 'forro'), ventanas = ext.flatMap((w) => w.vanos.filter((o) => o.tipo === 'ventana').map((o) => ({ w, o })));
  assert.equal(forros.length, ventanas.reduce((s, { o }) => s + (o.dintelA ? 3 : 4), 0));
  for (const p of P.filter((q) => q.es !== 'banca' && q.es !== 'entrada')) { const [a, b, c, d] = p.r0; assert.ok(a >= -0.1 - 0.03 && b >= -0.1 - 0.03 && c <= 18.1 + 0.03 && d <= 9.1 + 0.03, `${p.es} asoma del muro`); }
  assert.equal(m.forro.sale ?? 0, 0, 'sin marcos salientes'); assert.equal(P.filter((p) => p.es === 'esquinero').length, 8, 'dos alas por esquina'); assert.equal(P.filter((p) => p.es === 'corona').length, 2);
  for (const p of P) { const r = loQueEs(m, { mat: p.mat, de: { piel: p.es } }); assert.ok(r, `${p.es} sin material`); }
  const claves = new Set(paraLaCasa(m).partidas.flatMap((p) => p.filas).map((f) => f.clave)); for (const es of ['siding', 'forro', 'esquinero', 'corona', 'entrada']) assert.ok(claves.has(loQueEs(m, { de: { piel: es } })), es);
});

test('Nada vive solo en el 3D: forros, uniones, esquineros y entrada salen también en fachadas y cortes', () => {
  const f = fachada(m, m.fachadas[0]).svg; assert.match(f, /class="junta-piel"/); assert.match(f, /y="-0\.8"/);
  assert.ok((f.match(/class="junta-piel"/g) ?? []).length === juntasPiel(m, muro(m, 'frente')).length);
  const { piezas } = proyectar(m, m.fachadas[0]); assert.ok(piezas.filter((p) => p.mat === 'marco' && p.tipo === 'afuera').length >= 8 * 4, 'forros del frente');
  const costado = proyectar(m, m.fachadas.find((q) => q.id === 'F4')).piezas; assert.ok(costado.some((p) => p.mat === 'divisor' && p.tipo === 'afuera'), 'el paño de madera se ve desde los autos');
  assert.doesNotMatch(fachada(v59, v59.fachadas[0]).svg, /junta-piel/);
});

test('La entrada: paño de madera entre la puerta y la ventana, con una banca que no estorba', () => {
  const E = m.entrada, w = muro(m, E.muro), puerta = w.vanos.find((o) => o.tipo === 'puerta'), ventana = w.vanos.find((o) => o.recinto === 'Comedor, a la terraza'), [a, b, alto] = E.pano, [p, q, fondo, z] = E.banca;
  assert.equal(a, puerta.a); assert.equal(b, ventana.de); assert.equal(alto, puerta.dintel);
  assert.ok(p - puerta.a >= 0.1 - 1e-9 && q <= b, 'la banca queda fuera del barrido de la puerta'); assert.ok(z < ventana.ante && fondo <= 0.45);
  const mesa = m.muebles.find((x) => x.tipo === 'mesa' && x.fuera); assert.ok(mesa.rect[0] - (18.1 + E.grueso + fondo) >= 0.45, 'se pasa entre la banca y la mesa');
});

test('Bajo el techo de afuera todo termina a 2,20 m, la línea de los dinteles', () => {
  for (const k of ['divisor', 'banoAfuera', 'bodega', 'closetSolar']) assert.equal(m[k].alto, 2.2, k);
  assert.ok(m.divisor.paso.dintel < 2.2 && m.banoAfuera.puerta.dintel < 2.2 && m.banoAfuera.celosia.z[1] < 2.2);
  assert.ok(Math.abs(muro(m, 'recibidor').alto / m.interior.tabla - Math.round(muro(m, 'recibidor').alto / m.interior.tabla)) < 1e-9, 'el muro del recibidor termina en una junta de tabla');
  assert.ok(altoMuro(m, muro(m, 't-d2-d3'), 6) > altoCielo(m, 'dorm-2', [6, 6]) - 0.01, 'el muro entre los dos dormitorios sube sobre el cielo');
});

test('La piscina sigue de 7 × 3 m, centrada en el living comedor y a más de 4,5 m del muro', () => {
  const [a, b, c, d] = m.piscina.rect, comun = m.recintos.find((r) => r.id === 'comun').rects.at(-1);
  assert.ok(Math.abs(c - a - 7) < 1e-9 && Math.abs(d - b - 3) < 1e-9); assert.ok(Math.abs((a + c) / 2 - (comun[0] + comun[2]) / 2) < 0.03); assert.ok(b - 9.1 >= 4.5);
  assert.ok(m.supuestos.some((s) => /^Piscina \(V60\)/.test(s) && /bomba y filtro/.test(s)));
});

test('El agua del cerro se ataja sobre la cresta del corte y el pozo queda lejos de la casa y del árbol gris', () => {
  const [, p, q] = m.lluvia.corona; assert.ok(p[1] === q[1] && Math.abs(altoTerreno(m, p[1]) - altoTerreno(m, p[1], 9)) < 0.05, 'donde el cerro ya no está cortado');
  const [x, y] = m.lluvia.pozos[0], gris = m.arboles.find((t) => t.nombre === 'Árbol gris');
  assert.ok(Math.hypot(Math.max(0 - x, x - 18, 0), y - 9.1) >= 5); assert.ok(Math.hypot(x - gris.en[0], y - gris.en[1]) >= gris.copa / 2 + 1); assert.deepEqual(m.lluvia.dren[0].at(-1), [x, y]);
});

test('Lo que no está medido ni validado se dice', () => {
  assert.ok(m.terreno.estimado.de < m.terreno.pendiente && m.terreno.estimado.a > m.terreno.pendiente);
  for (const r of [/sin topografía/, /no están validados por ningún profesional/, /ficha de Volcan/, /hojalatero/]) assert.ok(m.supuestos.some((s) => r.test(s)), String(r));
});

test('La estructura se volvió a comprobar con los vanos y los pesos de la V60, y nada se da por firmado', () => {
  const t = readFileSync(new URL('../docs/revision/calculos/estructura/verifica60.txt', import.meta.url), 'utf8'); assert.match(t, /TODO CUMPLE\s*$/); assert.doesNotMatch(t, /NO CUMPLE/);
  const x = JSON.parse(readFileSync(new URL('../docs/revision/calculos/estructura/expediente-v60.json', import.meta.url))); assert.deepEqual(x.pilares.map((p) => [p.x, p.y]), m.estructura.pilares.map(([a, b]) => [a, b]));
  assert.deepEqual(x.muros.find((w) => w.id === 'frente').vanos.map((o) => [o.z0, o.z1]), muro(m, 'frente').vanos.map((o) => [o.ante, o.dintel]), 'el expediente trae los vanos de hoy');
  assert.ok(m.supuestos.some((s) => /^Estructura de acero y Metalcon/.test(s) && /sin firma|calculista/.test(s)));
});
