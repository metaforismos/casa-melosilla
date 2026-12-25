// V44: gas, calefont, estufa a pellet y agua lluvia. Las distancias son del D.S. 66/2007 (tabla XIX y art. 82) y del manual de la Amesti Italy 6100.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { altoTecho, area, centroFuego, esAlta, lugarPellet, paneles, perfiles, piezasAfuera, proyectar, techosCostado, vidriosDe } from '../publico/geometria.js';
import { agua, planta } from '../publico/dibujo.js';
import { circuitos } from '../publico/electrico.js';
import { solidos } from '../publico/paseo.js';
import { ultima } from '../herramientas/ficha.mjs';

const leer = (v) => JSON.parse(readFileSync(new URL(`../modelo/${v}.json`, import.meta.url)));
const lejos = ([a, b, c, d], [e, f, g, h]) => Math.hypot(Math.max(e - c, a - g, 0), Math.max(f - d, b - h, 0));
const huecos = (m) => m.muros.filter((w) => w.ext).flatMap((w) => w.vanos.map((v) => { const h = w.de[1] === w.a[1], t = h ? w.de[1] : w.de[0], s = { N: -0.1, S: 0.1, E: 0.1, O: -0.1 }[w.ext]; return { ...v, lado: w.ext, rect: h ? [v.de, t + s, v.a, t + s] : [t + s, v.de, t + s, v.a] }; }));
const muebles = (m, t) => m.muebles.filter((q) => q.tipo === t);

for (const n of [ultima()]) {
  const m = leer(n), g = m.gas.gabinete, H = huecos(m);

  test(`${n}: los dos balones van afuera y a 1 m de aberturas, fuego y enchufes`, () => {
    const [a, b, c, d] = g.rect; assert.ok(c - a >= 0.9 - 1e-9 && d - b >= 0.5 - 1e-9 && g.z[1] - g.z[0] >= 1.5 - 1e-9, 'medida mínima del gabinete');
    assert.ok(m.cuerpos.every((q) => lejos(g.rect, q.rect) >= 0.1) && lejos(g.rect, [0, 0, 19, 0]) < 0.2, 'afuera y contra el muro');
    for (const v of H) assert.ok(lejos(g.rect, v.rect) >= 1, `${v.recinto ?? v.tipo}: a ${lejos(g.rect, v.rect).toFixed(2)} m`);
    const q = m.quincho; assert.ok(lejos(g.rect, [q.fuego[0], q.rect[1], q.fuego[1], q.rect[3]]) >= 1, 'fuego');
    // Lo eléctrico de afuera. Lo de adentro queda al otro lado del muro: está declarado en los supuestos.
    for (const p of [...m.electrico.puntos.filter((x) => x.ip), ...m.electrico.luces.flatMap((l) => (l.focos ?? []).filter(([x, y]) => y < 0 || x > 19).map((en) => ({ en, para: l.nombre })))]) assert.ok(lejos(g.rect, [...p.en, ...p.en]) >= 1, `${p.para}`);
    for (const { bajadas } of m.lluvia.canaletas) for (const p of bajadas) assert.ok(lejos(g.rect, [...p, ...p]) >= 1, 'pie de una bajada');
    // El dren frente a los balones va cerrado: el gas no encuentra por dónde bajar.
    const [i, f] = m.lluvia.cerrado; assert.ok(i <= a - 1 && f >= c + 1, 'dren cerrado frente al gabinete');
    assert.ok(m.quincho.rect[0] - 19.1 >= 1.2, 'se llega con el balón');
  });

  test(`${n}: el calefont va afuera, en su gabinete, y bota lejos de lo que se abre (Andrés)`, () => {
    const q = m.gas.calefont, [a, b, c, d] = q.rect, { en: [x, y], alto: z } = q.ducto, L = m.lluvia, fuera = [Math.min(x, a), Math.min(y, b), c, d];
    assert.ok(!muebles(m, 'calefont').length && d <= -0.1 + 1e-9 && a >= 0 && c <= 19, 'por fuera, contra el muro del cerro'); assert.ok(c - a >= 0.45 - 1e-9 && d - b >= 0.285 - 1e-9 && q.z[1] - q.z[0] >= 0.81 - 1e-9, 'la medida del gabinete cotizado');
    assert.ok(z >= 2.2 && y < b, 'bota sobre las cabezas, hacia el cerro'); assert.ok(L.canaletas[0].z[0] - z >= 0.3, '30 cm bajo la canaleta');
    for (const w of m.muros.filter((k) => k.ext === 'N')) for (const v of w.vanos) {
      assert.ok(a >= v.a + 0.1 - 1e-9 || c <= v.de - 0.1, `tapa ${v.recinto ?? 'la puerta'}`);
      for (const h of v.tipo === 'puerta' ? [v] : v.hoja ? [v.hoja] : v.abre ? [v] : []) assert.ok(Math.hypot(Math.max(h.de - x, x - h.a, 0), Math.max(z - v.dintel, 0)) >= 0.4 && Math.max(h.de - c, a - h.a) >= 0.4, `${v.recinto ?? 'puerta'}: hoja a menos de 40 cm`);
    }
    for (const p of L.canaletas[0].bajadas) assert.ok(lejos(fuera, [...p, ...p]) - L.bajada / 2 >= 0.15, 'el calor lejos de la bajada, que es de plástico');
    assert.ok(lejos(fuera, g.rect) >= 1, 'la llama a 1 m o más de los balones');
    const largo = m.gas.caneria, fin = largo.at(-1); assert.deepEqual(largo[0].slice(0, 1), [g.rect[0]], 'la cañería parte del gabinete de los balones'); assert.ok(fin[0] > a && fin[0] < c && fin[1] > b && fin[1] < d && fin[2] === q.z[0], 'y entra por debajo al del calefont'); assert.ok(largo.every((k) => k[1] < -0.1), 'todo el gas por fuera');
    const k = circuitos(m).find((u) => u.nombre === 'Calefont'), [e] = k.puntos; assert.ok(k.respaldo && k.puntos.length === 1, 'hay agua caliente si se corta la luz'); assert.ok(e.ip >= 54 && e.en[0] > a && e.en[0] < c && e.alto > q.z[0] && e.alto < q.z[1], 'enchufe sellado, dentro del gabinete');
    assert.ok(solidos(m).some((r) => String(r) === String(q.rect)), 'en el 3D no se atraviesa');
  });

  test(`${n}: la estufa bota por el muro, y al frente asoma solo la salida`, () => {
    const [q] = muebles(m, 'estufa'), [x, y] = q.ducto.en, z = q.ducto.alto; assert.ok(q.ducto.muro && y + 0.04 < 8.9 && y - 0.04 > q.rect[3], 'el tubo sube por dentro, entre la estufa y el muro');
    assert.ok(8.9 - q.rect[3] >= 0.1 && 8.9 - y - 0.04 >= 0.1 - 1e-9, '10 cm a la pared'); assert.ok(z >= 2.2 && z - 0.2 >= 1.5, 'bota sobre las cabezas, con tramo vertical');
    const alFrente = piezasAfuera(m).filter((p) => p.r0[1] >= 9.05 && p.r0[0] < 19); assert.ok(alFrente.length >= 1);
    for (const p of alFrente) assert.ok(p.r0[3] - 9.1 <= 0.25 && p.z1 - p.z0 <= 0.12 && p.r0[2] - p.r0[0] <= 0.12, 'ningún tubo sube por la fachada (Andrés)');
    for (const v of H.filter((k) => k.lado === 'S')) { const h = v.hoja ?? (v.abre ? v : null), d = (k) => Math.hypot(Math.max(k.de - x, x - k.a, 0), Math.max((k.ante ?? v.ante) - z, z - (v.dintel ?? 0), 0)); assert.ok(d(v) >= 0.5, 'vidrio'); if (h) assert.ok(d(h) >= 1.2, `${v.recinto}: una hoja que se abre a ${d(h).toFixed(2)} m`); }
    assert.ok(!piezasAfuera(m).some((p) => p.z1 > altoTecho(m, p.r0[1]) + 0.05 && p.r0[2] < 19), 'nada sobre el techo');
  });

  if (muebles(m, 'bodega').length) test(`${n}: el pellet se guarda seco, cerca de la puerta y lejos del fuego`, () => {
    const [q] = muebles(m, 'bodega'), T = techosCostado(m)[0].rect, [a, b, c, d] = q.rect; assert.ok(a >= T[0] && b >= T[1] && c <= T[2] && d <= T[3], 'bajo techo');
    for (const v of H.filter((k) => k.lado === 'E')) assert.ok(d <= v.de - 0.1 || b >= v.a + 0.1, 'no tapa una ventana ni la puerta');
    assert.ok(lejos(q.rect, [m.quincho.fuego[0], m.quincho.rect[1], m.quincho.fuego[1], m.quincho.rect[3]]) >= 2 && lejos(q.rect, g.rect) >= 2, 'fuego y gas');
    for (const x of m.muebles.filter((k) => k.fuera && k !== q && k.tipo !== 'auto')) assert.ok(lejos(q.rect, x.rect) >= 0.9, `${x.tipo}: estorba el paso`);
    const saco = [0.38, 0.52, 0.12], capa = Math.floor((d - b - 0.04) / saco[0]) * Math.floor((c - a - 0.04) / saco[1]); assert.ok(capa * Math.floor((q.alto - 0.11) / saco[2]) >= 40, 'caben 40 sacos');
    assert.ok(solidos(m).some((r) => String(r) === String(q.rect)) && solidos(m).some((r) => String(r) === String(g.rect)), 'en el 3D no se atraviesan');
  });

  test(`${n}: todo el techo tiene canaleta, y las bajadas no tapan nada`, () => {
    const [casa, autos] = m.lluvia.canaletas, L = casa.rect[2] - casa.rect[0]; assert.ok(L >= 19.2 - 1e-9 && casa.z[1] <= altoTecho(m, -0.1) - 0.05 && casa.rect[3] <= -0.1 + 1e-9, 'todo el borde del cerro');
    const x = casa.bajadas.map((p) => p[0]), N = H.filter((v) => v.lado === 'N');
    for (const p of x) for (const v of N) assert.ok(p <= v.de - 0.1 || p >= v.a + 0.1, `bajada en ${p}: tapa ${v.recinto ?? 'la puerta'}`);
    // Lo que recibe cada bajada: hasta la mitad del camino a la siguiente.
    const corte = [casa.rect[0], ...x.slice(1).map((p, i) => (p + x[i]) / 2), casa.rect[2]]; corte.slice(1).forEach((c, i) => assert.ok((c - corte[i]) * 9.2 <= 75, `bajada ${i + 1}: ${((c - corte[i]) * 9.2).toFixed(0)} m²`));
    const T = techosCostado(m)[0].rect; assert.ok(autos.rect[0] >= T[2] - 0.01 && autos.rect[3] - autos.rect[1] >= T[3] - T[1] - 0.01, 'el techo de los autos también');
    // Los dos drenes llegan a un pozo, lejos de la casa y sin cruzar la huella de los autos.
    m.lluvia.dren.forEach((l, i) => assert.deepEqual(l.at(-1), m.lluvia.pozos[i])); for (const p of m.lluvia.pozos) assert.ok(m.cuerpos.every((q) => lejos(q.rect, [...p, ...p]) >= 2.4), 'pozo a más de 2,4 m de la casa');
    for (const l of m.lluvia.dren) for (const [a, b] of l) assert.ok(!m.claro.huellas.flat().some(([c, d]) => Math.hypot(a - c, b - d) < m.claro.ancho / 2 + 0.3), 'no corta la huella');
  });

  test(`${n}: quincho sin campana y con un ala igual a cada lado`, () => {
    const { rect: [a, , c], fuego: [e, f], campana, ducto } = m.quincho; assert.ok(!campana && !ducto); assert.ok(Math.abs(e - a - (c - f)) < 1e-9 && e - a >= 0.9, 'alas iguales'); assert.ok(m.divisor.rect[0] - c >= 0.6 && m.divisor.rect[0] - f >= 1.5, 'lejos del muro de madera');
  });

  test(`${n}: la vista «Agua y gas» sale entera`, () => {
    const v = agua(m); assert.ok(!/NaN|undefined/.test(v.svg)); for (const t of ['Calefont', 'Pellet', 'Gas: 2 balones', 'Pozo que infiltra']) assert.ok(v.svg.includes(t), t); assert.equal((v.svg.match(/class="bajada"/g) ?? []).length, 4); assert.ok(!/NaN|undefined/.test(planta(m).svg ?? planta(m)));
  });
}

test('Sin gas, lluvia ni equipos no hay nada pegado por fuera', () => { const m = leer(ultima()); assert.ok(piezasAfuera(m).length > 10); assert.equal(piezasAfuera({ ...m, gas: undefined, lluvia: undefined, electrico: undefined, muebles: [] }).length, 0); assert.ok(esAlta({ ante: 2.6 })); });

test('El techo se abre sobre el fuego y solo ahí (V45, Andrés)', () => {
  const m = leer(ultima()), t = m.techoAutos, [a, b, c, d] = t.abierto, q = m.quincho, [x, y] = centroFuego(q), cerrado = structuredClone(m); delete cerrado.techoAutos.abierto;
  assert.ok(!t.placa && a <= q.fuego[0] - 0.4 && c >= q.fuego[1] + 0.4 && b <= q.rect[1] && d >= q.rect[3] + 0.3, 'cubre el fuego con holgura');
  assert.ok(x - a > c - x, 'se alarga hacia donde sube el techo'); assert.ok([b, d].every((k) => perfiles(t, 'x').some((p) => Math.abs(p - k) < 1e-9)), 'de viga a viga');
  // El vidrio que queda, el paño y el zinc suman el techo, y ningún vidrio va sobre el fuego.
  assert.ok(Math.abs(area(vidriosDe(t)) + area([t.abierto]) + (t.plancha ? area([t.plancha]) : 0) - area([t.rect])) < 1e-9); for (const [e, f, g, h] of vidriosDe(t)) assert.ok(!(x > e && x < g && y > f && y < h));
  for (const p of paneles(t)) assert.ok(lejos(p, t.abierto) >= 1, 'panel solar');
  const seco = (r, k, que) => assert.ok(lejos(r, t.abierto) >= k, `${que} se moja`); for (const z of m.muebles.filter((k) => k.fuera && ['mesa', 'silla'].includes(k.tipo))) seco(z.rect, 0.9, z.tipo); seco([19.1, 3.8, 20.3, 4.92], 2, 'la entrada');
  // El foco cuelga de la viga, no del aire.
  for (const f of m.electrico.luces.find((l) => l.id === 'quincho').focos) assert.ok(perfiles(t, 'x').some((p) => Math.abs(p - f[1]) < 0.01));
  // En los cortes que pasan por ahí, el vidrio se interrumpe; en los demás, no.
  const cortes = (n, eje, pos) => proyectar(n, { eje, pos, hacia: eje === 'y' ? -1 : 1 }).piezas.filter((k) => k.clase === 'vidrio-cortado').length; assert.equal(cortes(m, 'y', 0.6), cortes(cerrado, 'y', 0.6) + 1); assert.equal(cortes(m, 'y', 3), cortes(cerrado, 'y', 3));
});

test('V46: el pellet va en la logia, bajo el mesón, y la logia no cambia', () => {
  const v45 = leer('v45'), m = leer('v46'), r = lugarPellet(m), [a, b, c, d] = r, meson = m.muebles.find((q) => q.pellet), [cf] = muebles(m, 'calefont');
  assert.ok(!muebles(m, 'bodega').length, 'nada en la terraza (Andrés)'); assert.ok(m.recintos.find((k) => k.id === 'logia').rects.some(([e, f, g, h]) => a >= e && b >= f && c <= g && d <= h), 'en la logia');
  assert.ok(cf.rect[0] - c >= 0.15, 'lejos del calefont'); assert.ok(a >= meson.rect[0] && c <= meson.rect[2]);
  // Sacos de 15 kg: 38 × 52 × 12 cm, a 10 cm del piso y bajo la cubierta del mesón.
  const columnas = Math.floor((c - a - 0.04) / 0.38), capas = Math.floor((0.86 - 0.1) / 0.12); assert.ok(d - b - 0.04 >= 0.52 && columnas * capas >= meson.pellet.sacos, `caben ${columnas * capas}`);
  for (const k of ['recintos', 'gas', 'lluvia', 'quincho', 'techoAutos', 'vigas', 'cieloRaso']) assert.deepEqual(m[k], v45[k], k);
  const logia = (n) => n.muebles.filter((q) => q.rect[0] >= 9.8 && q.rect[2] <= 12.7 && q.rect[3] <= 3.1).map((q) => [q.tipo, q.rect]); assert.deepEqual(logia(m), logia(v45), 'mismo orden');
});

test('V46: inversor y baterías en el muro de los autos, sobre fibrocemento (RGR 06/2024)', () => {
  const m = leer('v46'), D = m.divisor, s = m.electrico.equipos.find((q) => q.aparatos), de = (t) => s.aparatos.filter((q) => q.tipo === t), [inv] = de('inversor'), bat = de('bateria'), T = m.techoAutos.rect;
  assert.ok(D.fibro >= 0.008 && s.rect[0] === D.rect[2], 'colgados de la cara de los autos'); assert.equal(bat.length, 2);
  // Medidas de los equipos cotizados: GoodWe GW6000-ES-20 G2 y Pylontech Fidus.
  assert.ok(inv.a - inv.de >= 0.505 && inv.z[1] - inv.z[0] >= 0.434 && inv.fondo >= 0.154); for (const q of bat) assert.ok(q.a - q.de >= 0.36 - 1e-9 && q.z[1] - q.z[0] >= 0.63 - 1e-9 && q.fondo >= 0.165);
  assert.ok(inv.z[0] >= 0.6 && inv.z[1] <= 2 && bat.every((q) => q.z[1] <= 2.2), 'alturas'); for (const q of s.aparatos) assert.ok(q.de >= D.rect[1] + 0.6 && q.a <= D.rect[3] - 0.6, 'dentro del muro y a 60 cm del paso');
  for (const q of s.aparatos.filter((k) => k !== inv)) assert.ok(Math.max(q.de - inv.a, inv.de - q.a, inv.z[0] - q.z[1], q.z[0] - inv.z[1]) >= 0.15 - 1e-9, `${q.tipo}: 15 cm al inversor`);
  assert.ok(bat.every((q) => q.a <= inv.de || q.de >= inv.a), 'el inversor no va sobre una batería'); assert.ok(s.rect[0] >= T[0] && s.rect[1] >= T[1] && s.rect[3] <= T[3], 'bajo techo');
  const fondo = s.rect[0] + Math.max(...s.aparatos.map((q) => q.fondo)); for (const a of muebles(m, 'auto')) assert.ok(a.rect[0] - fondo >= 0.9, 'paso junto al auto');
  for (const p of m.electrico.puntos.filter((q) => Math.abs(q.en[0] - s.rect[0]) < 0.05)) assert.ok(s.aparatos.every((q) => p.en[1] <= q.de - 0.6 || p.en[1] >= q.a + 0.6), `${p.para}: a menos de 60 cm`);
  const fuera = piezasAfuera(m).length - piezasAfuera(leer('v45')).length; assert.ok(fuera >= 6, 'se ven en fachadas y 3D');
  const cara = (h) => proyectar(m, { eje: 'x', pos: h < 0 ? 40 : 24, hacia: h }).piezas.filter((k) => ['fibro', 'divisor'].includes(k.clase)).map((k) => k.clase); assert.deepEqual([cara(-1), cara(1)], [['fibro'], ['divisor']], 'fibrocemento hacia los autos, madera hacia la terraza');
});

test('V46: vidrio alto del dormitorio en un paño y tubo de la estufa plateado', () => {
  const v45 = leer('v45'), m = leer('v46'), alto = (n) => n.muros.flatMap((w) => w.vanos).find((v) => v.recinto === 'Dormitorio principal, vidrio alto'); assert.deepEqual(alto(m), { ...alto(v45), hojas: 1 });
  const sin = (n) => n.muros.map((w) => ({ ...w, vanos: w.vanos.filter((v) => v.recinto !== 'Dormitorio principal, vidrio alto') })); assert.deepEqual(sin(m), sin(v45), 'nada más cambia en los muros');
  const [q] = muebles(m, 'estufa'), [p] = muebles(v45, 'estufa'); assert.deepEqual({ ...q, ducto: { ...q.ducto, color: undefined } }, { ...p, ducto: { ...p.ducto, color: undefined } }); assert.equal(q.ducto.color, 'acero');
});

test('V46: cama de plaza y media en el dormitorio 3, sin tapar la puerta ni la hoja de salida', () => {
  const v45 = leer('v45'), m = leer('v46'), [a, b, c, d] = m.recintos.find((r) => r.id === 'dorm-3').rects[0], q = muebles(m, 'cama').find((k) => k.rect[0] >= a && k.rect[2] <= c), [e, f, g, h] = q.rect;
  assert.ok(Math.abs(h - f - 1.05) < 1e-9 && Math.abs(g - e - 2) < 1e-9 && q.plazas === 1, '105 × 200'); assert.ok(c - g >= 0.6 - 1e-9 && d - h >= 1.6 && f - 5.2 >= 0.9, 'pasos');
  const otros = (n) => n.muebles.filter((k) => !['bodega', 'estufa', 'meson'].includes(k.tipo) && !(k.tipo === 'cama' && k.rect[0] === 8.14)); assert.deepEqual(otros(m), otros(v45), 'los demás muebles no se mueven');
});
