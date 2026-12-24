// El modelo tiene que dar las mismas medidas que declara la lámina V08.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { cajas, techosCostado, paneles, perfiles, partesQuincho, area, esAlta, altoTecho, altoCieloRaso, vigaOculta, altoAutos, altoPatio, altoTerreno, aLaObra, dentroDe, altoMuro, altoVano, tramo, proyectar, recintosDelCorte, techos, guias } from '../publico/geometria.js';
import { plantar, ESPECIES } from '../publico/bosque.js';
import { paradas } from '../publico/tresd.js';
import { sol, momento, claridad, haciaElSol, repartir } from '../publico/dia.js';
import { ceramicas, espaldaDe, lisos, luzDe } from '../publico/enseres.js';
import { terreno, excavacion, guia } from '../publico/dibujo.js';
import { ficha, ultima } from '../herramientas/ficha.mjs';

const leer = (f) => JSON.parse(readFileSync(new URL(`../modelo/${f}`, import.meta.url)));
const m = leer('v08.json');
const cerca = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.006, `${msg}: ${a} ≠ ${b}`);
const muro = (id) => tramo(m.muros.find((w) => w.id === id));
const rec = (id) => m.recintos.find((r) => r.id === id);

test('V08: superficie entre ejes 191,88 m² y suma de cuerpos', () => {
  let s = 0;
  m.huella.forEach(([x, y], i) => { const [p, q] = m.huella[(i + 1) % m.huella.length]; s += x * q - p * y; });
  cerca(Math.abs(s) / 2, 191.88, 'huella');
  cerca(area(m.cuerpos.map((c) => c.rect)), 191.88, 'cuerpos');
});

test('V08: galería de 14,00 × 1,20 y fondo útil de 3,88', () => {
  const norte = muro('norte'), gal = muro('galeria'), patio = muro('patio');
  cerca((gal.fijo - gal.esp / 2) - (norte.fijo + norte.esp / 2), 1.2, 'galería libre');
  cerca((patio.fijo - patio.esp / 2) - (gal.fijo + gal.esp / 2), 3.88, 'fondo útil');
  const [a, b, c, d] = rec('galeria').rects[0];
  cerca(c - a, 14, 'largo'); cerca(d - b, 1.2, 'ancho');
});

test('V08: alturas de techo +4,32 / +3,67 / +3,10 / +2,95', () => {
  cerca(altoTecho(m, 0), 4.32, 'bosque'); cerca(altoTecho(m, 5.4), 3.67, 'patio');
  cerca(altoTecho(m, 10.2), 3.1, 'living'); cerca(altoTecho(m, 11.4), 2.95, 'suite');
});

test('V08: patio de 14,00 m libres entre alas', () => {
  const s = muro('suite-patio'), l = muro('living-patio');
  cerca((l.fijo - l.esp / 2) - (s.fijo + s.esp / 2), 14, 'patio');
});

test('V09: solo cambian los techos; el de la casa baja hacia el bosque y el de los autos, hacia afuera', () => {
  const n = leer('v09.json');
  for (const k of ['huella', 'cuerpos', 'muros', 'recintos', 'muebles', 'cortes']) assert.deepEqual(n[k], m[k], k);
  cerca(altoTecho(n, 0), 2.95, 'bosque'); cerca(altoTecho(n, 5.4), 3.6, 'patio');
  cerca(altoTecho(n, 10.2), 4.17, 'living'); cerca(altoTecho(n, 11.4), 4.32, 'suite');
  const { techoAutos: t } = n, [a, , c] = t.rect;
  assert.ok(altoAutos(t, a) > altoAutos(t, c), 'baja hacia afuera');
  cerca(altoAutos(t, c) - t.espesor, 2.26, 'alto libre en el borde de afuera');
  assert.ok(altoAutos(t, a) < altoTecho(n, 0), 'pasa bajo el techo de la casa');
  for (const q of n.muebles.filter((x) => x.tipo === 'auto')) assert.ok(q.rect[0] > a && q.rect[2] < Math.min(...t.pilares.map((p) => p[0])), 'los pilares no tocan los autos');
});

test('V10: lo que respondió Andrés está en el modelo', () => {
  const n = leer('v10.json'), v9 = leer('v09.json');
  for (const k of ['huella', 'cuerpos', 'recintos', 'techoAutos', 'alturas']) assert.deepEqual(k === 'recintos' ? n[k].map((r) => [r.id, r.rects]) : n[k], k === 'recintos' ? v9[k].map((r) => [r.id, r.rects]) : v9[k], k);
  const vanos = n.muros.flatMap((w) => w.vanos.map((v) => ({ ...v, muro: w.id })));
  const altos = vanos.filter((v) => v.recinto === 'Living, vidrio alto');
  const m2 = altos.reduce((s, v) => s + (v.a - v.de) * ((altoVano(v, v.de) + altoVano(v, v.a)) / 2 - v.ante), 0);
  assert.equal(altos.length, 2); assert.ok(Math.abs(m2 - 8.2) < 0.1, `vidrio alto ${m2}`);
  assert.ok(altos.find((v) => v.muro === 'autos').de >= n.techoAutos.rect[3], 'el techo de los autos no tapa el vidrio alto');
  assert.deepEqual(vanos.filter((v) => v.recinto === 'Logia').map((v) => v.tipo).sort(), ['corredera', 'puerta', 'ventana']);
  assert.equal(vanos.find((v) => v.recinto === 'Baño suite' && v.muro === 't-bano-suite').tipo, 'puerta');
  for (const t of ['refrigerador', 'lavaplatos', 'encimera']) assert.ok(n.muebles.some((q) => q.tipo === t), t);
  // Paso en la logia: de la esquina del congelador a la de la despensa.
  const c = n.muebles.find((q) => q.tipo === 'congelador').rect, d = n.muebles.find((q) => q.tipo === 'despensa').rect;
  assert.ok(Math.hypot(c[0] - d[2], d[1] - c[3]) >= 0.85, 'paso en la logia');
});

test('V11: vigas a la vista, vidrio alto en el dormitorio y ventana triangular', () => {
  const n = leer('v11.json'), muro = (id) => n.muros.find((w) => w.id === id);
  const t = muro('autos').vanos.find((v) => v.ante > 2);
  assert.equal(t.dintel, t.ante, 'cierra en punta');
  assert.ok(Math.abs((t.dintelA - t.dintel) / (t.a - t.de) + n.alturas.pendiente) < 0.002, 'sigue la pendiente del techo');
  assert.ok(t.ante > n.techoAutos.alto, 'pasa sobre el techo de los autos');
  assert.ok(t.de >= n.recintos.find((r) => r.id === 'logia').rects[0][3], 'no llega a la logia');
  const d = muro('frente-suite').vanos.find((v) => v.ante > 2);
  assert.ok(Math.abs(d.dintel - d.ante - 1.28) < 0.01);
  const abiertos = n.recintos.filter((r) => n.cieloInclinado.includes(r.id));
  const enAbierto = (x, y) => abiertos.some((r) => r.rects.some(([a, b, c, e]) => x >= a && x <= c && y >= b - 0.001 && y <= e + 0.001));
  for (const [x, y0, y1] of n.vigas.tramos) for (let y = y0; y <= y1; y += 0.1) for (const l of [-0.06, 0.06]) assert.ok(enAbierto(x + l, y), `viga ${x} fuera del cielo abierto en y ${y}`);
  // Las vigas llegan a los palillos o a los bordes de los vidrios altos: ninguna queda frente a un paño.
  for (const w of ['frente-living', 'frente-suite']) {
    const v = muro(w).vanos.find((o) => o.ante > 2), fin = muro(w).de[1] - 0.1;
    for (const [x] of n.vigas.tramos.filter((g) => Math.abs(g[2] - fin) < 0.01 && g[0] > v.de - 0.5 && g[0] < v.a + 0.5)) {
      const k = ((x - v.de) / (v.a - v.de)) * v.hojas;
      assert.ok(Math.abs(k - Math.round(k)) < 0.02, `${w}: viga ${x} frente a un paño`);
    }
  }
  assert.ok(altoTecho(n, 0.1) - n.alturas.espesorTecho - n.vigas.alto > 2.4, 'paso libre bajo las vigas');
});

test('V12: el techo de vidrio cubre el patio y bota el agua hacia el frente', () => {
  const n = leer('v12.json'), v11 = leer('v11.json'), t = n.techoPatio, [a, b, c, d] = t.rect;
  for (const k of ['muros', 'muebles', 'recintos', 'cuerpos', 'vigas', 'techoAutos']) assert.deepEqual(n[k], v11[k], k);
  for (const e of n.exterior.filter((x) => x.tipo !== 'autos')) assert.ok(e.rect[0] >= a && e.rect[1] >= b && e.rect[2] <= c && e.rect[3] <= d, `${e.tipo} sin techo`);
  assert.ok(altoPatio(t, d) < altoPatio(t, b), 'baja hacia el frente');
  assert.ok(altoPatio(t, b) < altoTecho(n, 5.4) - n.alturas.espesorTecho, 'llega al muro, bajo el techo de la casa');
  const libre = altoPatio(t, d) - t.borde[1];
  assert.ok(libre > 2.5, `libre ${libre}`);
  const alPatio = n.muros.filter((w) => ['patio', 'suite-patio', 'living-patio'].includes(w.id)).flatMap((w) => w.vanos);
  for (const v of alPatio) assert.ok(v.dintel < libre, 'no tapa ventanas ni la puerta');
  const acceso = n.exterior.find((e) => e.tipo === 'acceso').rect;
  const fondo = n.muros.find((w) => w.id === 'patio').vanos;
  for (const p of t.pilares) {
    assert.ok(p[2] < acceso[0], 'pilar fuera del acceso');
    assert.ok(fondo.every((v) => p[2] < v.de || p[0] > v.a), `pilar ${p[0]} frente a una ventana`);
  }
});

test('V13: el vidrio del patio sigue el plano del techo de la casa', () => {
  const n = leer('v13.json'), v12 = leer('v12.json'), t = n.techoPatio, [a, b, c, d] = t.rect;
  for (const k of ['muros', 'muebles', 'recintos', 'cuerpos', 'vigas', 'techoAutos', 'alturas']) assert.deepEqual(n[k], v12[k], k);
  for (const y of [b, (b + d) / 2, d]) assert.ok(Math.abs(altoPatio(t, y) - altoTecho(n, y)) < 0.001, `plano en y ${y}`);
  // Calza sin huecos con los techos de la suite, la galería y el living.
  const r = Object.fromEntries(techos(n).map((x) => [x.id, x.rect]));
  assert.ok(Math.abs(r.central[3] - b) < 0.001 && Math.abs(r.suite[2] - a) < 0.001 && Math.abs(r.living[0] - c) < 0.001 && Math.abs(r.living[3] - d) < 0.001, JSON.stringify(r));
  const fondo = n.muros.find((w) => w.id === 'patio').vanos;
  for (const p of t.pilares) assert.ok(fondo.every((v) => p[2] < v.de || p[0] > v.a), `pilar ${p[0]} frente a una ventana`);
});

test('V14: la ventana alta del costado calza con la de abajo y los autos quedan bajo vidrio', () => {
  const n = leer('v14.json'), v13 = leer('v13.json'), costado = (m) => m.muros.find((w) => w.id === 'autos');
  for (const k of ['muebles', 'recintos', 'cuerpos', 'vigas', 'alturas', 'techoPatio']) assert.deepEqual(n[k], v13[k], k);
  assert.deepEqual(n.muros.filter((w) => w.id !== 'autos'), v13.muros.filter((w) => w.id !== 'autos'), 'los demás muros no cambian');
  assert.deepEqual(costado(n).vanos.slice(0, 3), costado(v13).vanos.slice(0, 3));
  const [, , abajo, alta] = costado(n).vanos;
  assert.deepEqual([alta.de, alta.a, alta.hojas], [abajo.de, abajo.a, abajo.hojas]);
  assert.ok(Math.abs((alta.dintelA - alta.dintel) / (alta.a - alta.de) + n.alturas.pendiente) < 0.001, 'sigue la pendiente del techo');
  assert.ok(alta.dintelA < altoTecho(n, alta.a) - n.alturas.espesorTecho && alta.dintel < altoTecho(n, alta.de) - n.alturas.espesorTecho);
  const t = n.techoAutos, u = v13.techoAutos;
  for (const k of ['rect', 'alto', 'pendiente', 'espesor']) assert.deepEqual(t[k], u[k], k);
  assert.ok(altoAutos(t, t.rect[2]) - t.borde[1] >= 2.25, 'alto libre en el borde');
  for (const p of t.pilares) assert.ok(n.muebles.filter((q) => q.tipo === 'auto').every((q) => q.rect[2] < p[0]), 'los pilares no tocan los autos');
});

test('desde la V15 ningún vidrio alto toca una viga', () => {
  const ids = readdirSync(new URL('../modelo/', import.meta.url)).filter((f) => /^v\d+\.json$/.test(f) && +f.slice(1, -5) >= 15);
  assert.ok(ids.length);
  for (const f of ids) {
    const n = leer(f), g = n.vigas, medio = g.ancho / 2;
    let revisadas = 0;
    for (const w of n.muros) for (const v of w.vanos.filter(esAlta)) for (const [x, y0, y1] of g.tramos) {
      const t = tramo(w), llega = t.h ? [y0, y1].filter((y) => Math.abs(y - t.fijo) <= t.esp && x + medio > v.de && x - medio < v.a) : Math.abs(x - t.fijo) <= t.esp / 2 + medio ? [y0, y1] : [];
      for (const y of llega) { revisadas++; const bajo = altoTecho(n, y) - n.alturas.espesorTecho - g.alto; assert.ok(bajo - Math.max(v.dintel, v.dintelA ?? 0) >= 0.1, `${f} ${v.recinto}: viga en x ${x} a ${(bajo - v.dintel).toFixed(2)} m del vidrio`); }
    }
    assert.ok(revisadas >= 9, `${f}: ${revisadas} encuentros revisados`);
  }
});

test('V15: solo cambia el alto de los dos vidrios altos del frente', () => {
  const n = leer('v15.json'), v14 = leer('v14.json');
  const sinAltos = (m) => m.muros.map((w) => ({ ...w, vanos: w.vanos.map((v) => (esAlta(v) && w.ext === 'S' ? { ...v, dintel: 0 } : v)) }));
  assert.deepEqual(sinAltos(n), sinAltos(v14));
  for (const k of ['muebles', 'recintos', 'cuerpos', 'vigas', 'alturas', 'techoPatio', 'techoAutos']) assert.deepEqual(n[k], v14[k], k);
});

test('V16: la TV queda centrada frente a la cama, con una ventana proyectante igual a cada lado', () => {
  const n = leer('v16.json'), v15 = leer('v15.json'), tv = n.muebles.find((q) => q.tipo === 'tv'), cama = n.muebles.find((q) => q.tipo === 'cama');
  assert.deepEqual(n.muros.filter((w) => w.id !== 'suite-patio'), v15.muros.filter((w) => w.id !== 'suite-patio'));
  assert.deepEqual(n.muebles.filter((q) => q.tipo !== 'tv'), v15.muebles.filter((q) => q.tipo !== 'tv'));
  const medio = (tv.rect[1] + tv.rect[3]) / 2, ancho = tv.rect[3] - tv.rect[1], alto = tv.z[1] - tv.z[0];
  cerca(medio, (cama.rect[1] + cama.rect[3]) / 2, 'centro de la TV y de la cama');
  assert.ok(Math.abs(Math.hypot(ancho, alto) / 0.0254 - 50) < 0.5, 'pulgadas');
  const [i, d] = n.muros.find((w) => w.id === 'suite-patio').vanos;
  for (const v of [i, d]) { cerca(v.a - v.de, 0.6, 'ancho'); assert.deepEqual([v.abre, v.ante, v.dintel], ['proyectante', 0.8, 2.2]); }
  cerca(tv.rect[1] - i.a, d.de - tv.rect[3], 'misma distancia a la TV');
  assert.ok(d.a < 11.3 && i.de > 6.96, 'dentro del dormitorio');
});

test('V17: TV de 75 pulgadas centrada frente a la cama y 2,50 m entre las ventanas', () => {
  const n = leer('v17.json'), v16 = leer('v16.json'), de = (m, t) => m.muebles.find((q) => q.tipo === t);
  assert.deepEqual(n.muros.filter((w) => w.id !== 'suite-patio'), v16.muros.filter((w) => w.id !== 'suite-patio'));
  assert.deepEqual(n.muebles.filter((q) => q !== de(n, 'tv') && q !== de(n, 'cama')), v16.muebles.filter((q) => q !== de(v16, 'tv') && q !== de(v16, 'cama')));
  const tv = de(n, 'tv'), cama = de(n, 'cama'), [i, d] = n.muros.find((w) => w.id === 'suite-patio').vanos, dorm = n.recintos.find((r) => r.id === 'dorm-1').rects[0];
  assert.ok(d.de - i.a >= 2.5 - 1e-9, `${d.de - i.a} m entre ventanas`);
  for (const v of [i, d]) { cerca(v.a - v.de, 0.6, 'ancho'); assert.deepEqual([v.abre, v.ante, v.dintel], ['proyectante', 0.8, 2.2]); }
  const medio = (tv.rect[1] + tv.rect[3]) / 2;
  assert.ok(Math.abs(Math.hypot(tv.rect[3] - tv.rect[1], tv.z[1] - tv.z[0]) / 0.0254 - 75) < 0.5, 'pulgadas');
  cerca(medio, (cama.rect[1] + cama.rect[3]) / 2, 'centro de la TV y de la cama');
  cerca(medio, (i.a + d.de) / 2, 'centro entre las ventanas'); cerca(medio, (dorm[1] + dorm[3]) / 2, 'centro del dormitorio');
  assert.ok(i.de - dorm[1] >= 0.3 && dorm[3] - d.a >= 0.3, 'las ventanas no quedan pegadas a las esquinas');
});

test('V18: la terraza sale del medio y el resto de la casa no cambia', () => {
  const n = leer('v18.json'), v17 = leer('v17.json'), de = (t) => n.exterior.filter((e) => e.tipo === t);
  for (const k of ['huella', 'cuerpos', 'recintos', 'vigas', 'alturas', 'techoAutos', 'cieloInclinado']) assert.deepEqual(n[k], v17[k], k);
  assert.deepEqual(n.muebles.filter((q) => !q.fuera), v17.muebles);
  const sinPuerta = (m) => m.muros.map((w) => (w.id === 'frente-living' ? { ...w, vanos: w.vanos.slice(1) } : w));
  assert.deepEqual(sinPuerta(n), sinPuerta(v17), 'de los muros solo cambia la ventana que pasa a puerta');
  const frente = n.muros.find((w) => w.id === 'frente-living').vanos, [puerta] = frente, alto = frente.find(esAlta), [ta, tb, tc, td] = de('terraza')[0].rect;
  assert.ok(puerta.abre === 'corredera' && !puerta.ante && puerta.de > ta && puerta.a < tc, 'la puerta parte del piso y sale a la terraza');
  // Techo de la terraza: bajo los vidrios altos, suelto de la casa y con paso libre.
  const t = n.techoTerraza, [a, b, , d] = t.rect;
  assert.ok(t.alto < alto.ante && b - 10.3 >= 0.75, 'no tapa ni toca los vidrios altos');
  assert.ok(altoPatio(t, d) - t.espesor >= 2.25 && altoPatio(t, d) < altoPatio(t, b), 'paso libre y agua hacia el frente');
  assert.ok(a >= puerta.a, 'los pilares no estorban la puerta');
  // Lo de afuera: dentro de la terraza, sin chocar entre sí ni con los pilares.
  const mesa = n.muebles.filter((q) => q.fuera && q.tipo !== 'parrilla').map((q) => q.rect), choca = (p, q) => Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > 0.005 && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > 0.005;
  assert.equal(mesa.length, 11, 'mesa y diez sillas');
  for (const q of mesa) assert.ok(q[0] >= ta && q[1] >= tb + 0.9 && q[2] <= tc && q[3] <= td, `${q} fuera de la terraza o sin paso por detrás`);
  const todo = [...mesa, ...t.pilares];
  todo.forEach((p, i) => todo.slice(i + 1).forEach((q) => assert.ok(!choca(p, q), `chocan ${p} y ${q}`)));
  // El vidrio cubre solo el paso, en el plano del techo de la casa.
  const v = n.techoPatio, [e, f, g, h] = v.rect;
  cerca((g - e) * (h - f), 9.6, 'm² de vidrio');
  for (const y of [f, h]) cerca(altoPatio(v, y), altoTecho(n, y), 'plano');
  const entrada = n.muros.find((w) => w.id === 'patio').vanos.find((q) => q.tipo === 'puerta');
  assert.ok(entrada.de > e && entrada.a < g, 'la puerta de entrada queda bajo techo');
});

test('V18: privacidad de las piezas y distancias por el fuego', () => {
  const n = leer('v18.json'), [pantalla] = n.pantallas, terraza = n.exterior.find((e) => e.tipo === 'terraza').rect, paso = n.techoPatio.rect;
  const piezas = n.muros.find((w) => w.id === 'patio').vanos.filter((v) => v.tipo === 'ventana' && !v.traslucido);
  assert.equal(piezas.length, 3);
  const enCasa = (x, y) => n.cuerpos.some(({ rect: [a, b, c, d] }) => x > a && x < c && y > b + 0.01 && y < d);
  // Parte de cada ventana que no se ve desde una zona, con los ojos a 1,65 m.
  const tapado = ([a, b, c, d], v) => {
    let t = 0, total = 0;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) for (let k = 0; k < 6; k++) for (let l = 0; l < 6; l++) {
      const x = a + ((c - a) * (i + 0.5)) / 8, y = b + ((d - b) * (j + 0.5)) / 8, X = v.de + ((v.a - v.de) * (k + 0.5)) / 6, Z = v.ante + ((v.dintel - v.ante) * (l + 0.5)) / 6;
      const px = (pantalla.rect[0] + pantalla.rect[2]) / 2, s = (x - px) / (x - X), y1 = y + (5.5 - y) * s, z1 = 1.65 + (Z - 1.65) * s;
      let ve = !(y1 >= pantalla.rect[1] && y1 <= pantalla.rect[3] && z1 <= pantalla.alto);
      for (let q = 0.02; ve && q < 1; q += 0.02) if (enCasa(x + (X - x) * q, y + (5.5 - y) * q)) ve = false;
      total++; if (!ve) t++;
    }
    return t / total;
  };
  const caminos = n.exterior.filter((e) => e.tipo === 'acceso').map((e) => e.rect);
  for (const v of piezas) {
    for (const [a, b, c, d] of [[16.5, pantalla.rect[3] - 2.2, caminos[0][2], caminos[0][3]], caminos[1]]) assert.ok(tapado([a, b, c, d], v) >= 0.75, `${v.recinto} desde el camino: ${tapado([a, b, c, d], v)}`);
    assert.ok(tapado(terraza, v) >= 0.9, `${v.recinto} desde la terraza: ${tapado(terraza, v)}`);
    assert.ok(tapado([paso[0] + 0.2, paso[1] + 0.1, paso[2], paso[3]], v) >= 0.85, `${v.recinto} desde la entrada: ${tapado([paso[0] + 0.2, paso[1] + 0.1, paso[2], paso[3]], v)}`);
  }
  // Distancia de un punto o de un rectángulo a cada ventana de la casa.
  const ventanas = n.muros.filter((w) => w.ext).flatMap((w) => w.vanos.filter((v) => v.tipo === 'ventana').map((v) => { const t = tramo(w); return t.h ? [v.de, t.fijo - 0.1, v.a, t.fijo + 0.1] : [t.fijo - 0.1, v.de, t.fijo + 0.1, v.a]; }));
  const lejos = (p, q) => Math.hypot(Math.max(0, q[0] - p[2], p[0] - q[2]), Math.max(0, q[1] - p[3], p[1] - q[3]));
  for (const { en: [x, y], radio } of n.arbustos) for (const v of ventanas) assert.ok(lejos([x, y, x, y], v) - radio >= 2, `arbusto en ${x} a ${(lejos([x, y, x, y], v) - radio).toFixed(2)} m de una ventana`);
  const parrilla = n.muebles.find((q) => q.tipo === 'parrilla').rect;
  assert.ok(Math.min(...ventanas.map((v) => lejos(parrilla, v))) >= 7.4, 'parrilla lejos de las ventanas');
  assert.ok(n.arbustos.every(({ en: [x, y], radio }) => lejos(parrilla, [x, y, x, y]) - radio >= 5), 'parrilla sin ramas a 5 m');
});

test('V19: patio abierto y terraza al costado, en el lugar de los autos', () => {
  const n = leer('v19.json'), v17 = leer('v17.json'), de = (t) => n.exterior.find((e) => e.tipo === t).rect;
  for (const k of ['huella', 'cuerpos', 'recintos', 'vigas', 'alturas', 'techoAutos', 'cieloInclinado']) assert.deepEqual(n[k], v17[k], k);
  assert.ok(!n.pantallas && !n.arbustos && !n.techoTerraza, 'nada cierra el patio');
  assert.deepEqual(n.muros.filter((w) => w.id !== 'autos'), v17.muros.filter((w) => w.id !== 'autos'), 'solo cambia el muro del costado');
  const costado = (m) => m.muros.find((w) => w.id === 'autos').vanos, [logia, comedor, living, alta] = costado(n), antes = costado(v17);
  assert.deepEqual([logia, alta], [antes[0], antes[3]]);
  for (const [v, w] of [[comedor, antes[1]], [living, antes[2]]]) assert.deepEqual([v.abre, v.ante, v.de, v.a, v.dintel], ['corredera', undefined, w.de, w.a, w.dintel], 'la ventana baja al piso');
  // La terraza cubre todas las salidas del costado y ocupa el lugar que tenían los autos.
  const terraza = de('terraza'), autos = de('autos'), viejo = v17.exterior.find((e) => e.tipo === 'autos').rect;
  assert.ok(terraza[0] <= viejo[0] && terraza[1] <= viejo[1] && terraza[2] >= viejo[2] && terraza[3] >= viejo[3]);
  for (const v of [logia, comedor, living]) assert.ok(v.de > terraza[1] && v.a < terraza[3], `${v.recinto} sale a la terraza`);
  // Desde la terraza no se ve ninguna ventana de las piezas: la tapa la propia casa.
  const piezas = n.muros.find((w) => w.id === 'patio').vanos.filter((v) => v.tipo === 'ventana');
  const enCasa = (x, y) => n.cuerpos.some(({ rect: [a, b, c, d] }) => x > a && x < c && y > b + 0.01 && y < d);
  for (const v of piezas) for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) for (const X of [v.de, (v.de + v.a) / 2, v.a]) {
    const x = terraza[0] + ((terraza[2] - terraza[0]) * (i + 0.5)) / 12, y = terraza[1] + ((terraza[3] - terraza[1]) * (j + 0.5)) / 12;
    let tapa = false;
    for (let s = 0.01; s < 1 && !tapa; s += 0.01) tapa = enCasa(x + (X - x) * s, y + (5.5 - y) * s);
    assert.ok(tapa, `${v.recinto} se ve desde la terraza en ${x}, ${y}`);
  }
  // Mesa y sillas bajo el vidrio, sin chocar entre sí ni con los pilares y con paso libre ante las puertas.
  const [a, b, c, d] = n.techoAutos.rect, mesa = n.muebles.filter((q) => q.fuera && q.tipo !== 'parrilla').map((q) => q.rect), todo = [...mesa, ...n.techoAutos.pilares];
  assert.equal(mesa.length, 11, 'mesa y diez sillas');
  for (const q of mesa) assert.ok(q[0] >= a + 1.2 && q[1] >= b && q[2] <= c && q[3] <= d, `${q} fuera del techo o sin paso`);
  todo.forEach((p, i) => todo.slice(i + 1).forEach((q) => assert.ok(!(Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > 0.005 && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > 0.005), `chocan ${p} y ${q}`)));
  // Los autos no quedan ni frente a la terraza ni a su costado.
  for (const q of n.muebles.filter((x) => x.tipo === 'auto').map((x) => x.rect)) assert.ok(q[0] > autos[0] && q[1] > autos[1] && q[2] < autos[2] && q[3] < autos[3], 'autos en su lugar');
  assert.ok(autos[0] >= terraza[2] + 1.5 && autos[1] >= terraza[3] + 1, 'vista libre desde la terraza');
  const parrilla = n.muebles.find((q) => q.tipo === 'parrilla').rect, lejos = (q) => Math.hypot(Math.max(0, q[0] - parrilla[2], parrilla[0] - q[2]), Math.max(0, q[1] - parrilla[3], parrilla[1] - q[3]));
  for (const w of n.muros.filter((x) => x.ext)) for (const v of w.vanos) { const t = tramo(w); assert.ok(lejos(t.h ? [v.de, t.fijo - 0.1, v.a, t.fijo + 0.1] : [t.fijo - 0.1, v.de, t.fijo + 0.1, v.a]) >= 7.4, `parrilla cerca de ${v.recinto}`); }
  assert.ok(lejos(autos) >= 5, 'parrilla lejos de los autos');
});

test('V20: los autos van al costado de la terraza y se entra a la casa bajo techo', () => {
  const n = leer('v20.json'), v19 = leer('v19.json'), de = (m, x) => m.exterior.find((e) => e.tipo === x).rect;
  for (const k of ['huella', 'cuerpos', 'recintos', 'muros', 'vigas', 'alturas', 'techoAutos', 'techoPatio', 'cieloInclinado']) assert.deepEqual(n[k], v19[k], k);
  assert.ok(!n.pantallas && !n.arbustos, 'nada cierra el patio');
  const terraza = de(n, 'terraza'), autos = de(n, 'autos'), t = n.techoAutos, u = n.techoCochera;
  assert.deepEqual(terraza, de(v19, 'terraza'));
  assert.deepEqual([autos[0], autos[1]], [terraza[2], terraza[1]], 'autos pegados a la terraza');
  assert.deepEqual(u.rect, autos, 'autos bajo techo');
  // Los dos techos se juntan a la misma altura, en el punto más bajo, y queda alto libre para pasar.
  const H = (q, x) => q.alto - q.pendiente * (x - q.rect[0]);
  assert.ok(u.rect[0] === t.rect[2] && Math.abs(H(t, t.rect[2]) - H(u, u.rect[0])) < 0.005, 'los techos calzan');
  assert.ok(H(u, u.rect[2]) > H(u, u.rect[0]) && H(u, u.rect[0]) - u.borde[1] >= 2.2, 'alto libre');
  for (const q of n.muebles.filter((x) => x.tipo === 'auto').map((x) => x.rect)) assert.ok(q[0] >= autos[0] + 1 && q[1] > autos[1] && q[2] < autos[2] && q[3] < autos[3], 'auto en su lugar, con espacio para abrir la puerta');
  // Paso techado y despejado, de 1,50 m o más, desde los autos hasta la puerta de la logia.
  const puerta = n.muros.find((w) => w.id === 'autos').vanos.find((v) => v.tipo === 'puerta'), medio = (puerta.de + puerta.a) / 2, paso = [terraza[0], medio - 0.75, autos[0] + 1, medio + 0.75];
  assert.ok(paso[1] >= t.rect[1] && paso[3] <= t.rect[3] && paso[2] <= u.rect[2], 'paso bajo techo');
  const fuera = n.muebles.filter((q) => q.fuera && q.tipo !== 'parrilla').map((q) => q.rect), cosas = [...fuera, ...t.pilares, ...u.pilares], choca = (p, q) => Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > 0.005 && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > 0.005;
  for (const q of cosas) assert.ok(!choca(q, paso), `${q} estorba el paso`);
  cosas.forEach((p, i) => cosas.slice(i + 1).forEach((q) => assert.ok(!choca(p, q), `chocan ${p} y ${q}`)));
  assert.equal(fuera.length, 11, 'mesa y diez sillas');
  for (const q of fuera) assert.ok(q[0] >= t.rect[0] + 1.2 && q[1] >= t.rect[1] && q[2] <= t.rect[2] && q[3] <= t.rect[3], `${q} fuera del techo o tapa la corredera`);
  // La entrada de autos llega hasta ellos y se junta con el camino a la puerta principal.
  const [camino, entrada] = n.exterior.filter((e) => e.tipo === 'acceso').slice(1).map((e) => e.rect);
  assert.deepEqual([entrada[0], entrada[1], entrada[2]], [autos[0], autos[3], autos[2]]);
  assert.equal(camino[2], entrada[0]);
  const p = n.muebles.find((q) => q.tipo === 'parrilla').rect, lejos = (q) => Math.hypot(Math.max(0, q[0] - p[2], p[0] - q[2]), Math.max(0, q[1] - p[3], p[1] - q[3]));
  assert.ok(lejos(autos) >= 5 && lejos(entrada) >= 5, 'parrilla lejos de los autos');
});

test('V21: igual a la V20, sin la parrilla', () => {
  const n = leer('v21.json'), v20 = leer('v20.json');
  for (const k of Object.keys(v20).filter((x) => !['id', 'nombre', 'fecha', 'resumen', 'fuente', 'muebles', 'supuestos'].includes(x))) assert.deepEqual(n[k], v20[k], k);
  assert.deepEqual(n.muebles, v20.muebles.filter((q) => q.tipo !== 'parrilla'));
});

test('V22: un solo techo cae desde la casa hasta el final de los autos', () => {
  const n = leer('v22.json'), t = n.techoAutos, de = (tipo) => n.exterior.find((e) => e.tipo === tipo).rect;
  assert.equal(techosCostado(n).length, 1);
  assert.ok(t.pendiente > 0, 'baja al alejarse de la casa');
  assert.equal(t.rect[0], de('terraza')[0]); assert.equal(t.rect[2], de('autos')[2]);
  // Se pasa de pie hasta el final, también bajo la viga del borde y la del medio.
  assert.ok(altoAutos(t, t.rect[2]) - t.borde[1] >= 2.1);
  for (const x of t.apoyos) assert.ok(altoAutos(t, x) - t.perfil[1] - t.borde[1] >= 2.2);
  // Nace bajo el borde del techo de la casa.
  assert.ok(altoAutos(t, t.rect[0]) <= altoTecho(n, 0));
});

test('V22: los paneles solares van sobre los autos y caben en el techo', () => {
  const n = leer('v22.json'), t = n.techoAutos, ps = paneles(t), autos = n.exterior.find((e) => e.tipo === 'autos').rect;
  assert.equal(ps.length, 15);
  for (const [a, b, c, d] of ps) assert.ok(a >= autos[0] && b >= t.rect[1] && c <= t.rect[2] && d <= t.rect[3]);
  ps.forEach((p, i) => ps.slice(i + 1).forEach((q) => assert.ok(p[2] <= q[0] || q[2] <= p[0] || p[3] <= q[1] || q[3] <= p[1])));
});

test('V22: el quincho va al fondo de la terraza, bota el humo sobre la casa y no tapa el paso', () => {
  const n = leer('v22.json'), q = n.quincho, [a, b, c, d] = q.rect, [e, f, g, h] = n.exterior.find((x) => x.tipo === 'terraza').rect;
  assert.ok(a >= e && b >= f && c <= g && d <= h);
  // El ducto pasa en 60 cm el punto más alto de la casa.
  const alto = Math.max(...n.cuerpos.map((k) => altoTecho(n, k.rect[3])));
  assert.ok(q.ducto.alto - alto >= 0.6 - 1e-9);
  // La campana cabe bajo el techo y el ducto pasa entre dos perfiles, por el paño de plancha.
  const t = n.techoAutos, [x, y] = q.ducto.en, k = q.ducto.lado / 2;
  assert.ok(q.campana.a < altoAutos(t, x) - t.perfil[1]);
  for (const p of perfiles(t, 'x')) assert.ok(Math.abs(p - y) > k + t.perfil[0] / 2);
  assert.ok(x - k >= t.placa[0] && y - k >= t.placa[1] && x + k <= t.placa[2] && y + k <= t.placa[3]);
  // Paso de los autos a la logia: 2 m o más entre el quincho y la mesa, y nada frente a la puerta.
  const fuera = n.muebles.filter((z) => z.fuera), puerta = n.muros.find((w) => w.id === 'autos').vanos.find((v) => v.tipo === 'puerta');
  assert.ok(Math.min(...fuera.map((z) => z.rect[1])) - d >= 2);
  assert.ok(d < puerta.de);
  assert.ok(n.exterior.find((z) => z.tipo === 'autos').rect[0] - q.fuego[1] >= 1.5, 'fuego lejos de los autos');
  assert.ok(t.paneles.desde[0] - (x + k) >= 2, 'ducto lejos de los paneles');
  const suma = partesQuincho(q); assert.ok(suma.every((z) => z.z1 > z.z0));
});

test('V23: la piscina es rectangular y no toca la entrada de los autos', () => {
  const n = leer('v23.json'), v22 = leer('v22.json'), { rect: [a, b, c, d], borde: g } = n.piscina, de = (f) => n.exterior.find(f).rect;
  assert.ok(c - a > d - b);
  // Los autos entran de frente por una franja de 6 m que sigue libre hasta pasar la piscina.
  const entrada = de((e) => e.nombre === 'Entrada de autos');
  assert.ok(entrada[2] - entrada[0] >= 6 && entrada[3] > d + g && entrada[0] - (c + g) >= 2);
  // Nada de lo que ya estaba queda debajo de la piscina, y el camino a la puerta sigue libre.
  for (const { rect: [e, f, h, i] } of [...n.exterior, ...n.muebles, n.quincho]) assert.ok(e >= c + g || h <= a - g || f >= d + g || i <= b - g);
  assert.ok(b - de((e) => e.tipo === 'terraza')[3] >= 5);
  for (const k of ['muros', 'cuerpos', 'muebles', 'techoAutos', 'quincho', 'fachadas']) assert.deepEqual(n[k], v22[k], k);
});

test('V23: el corte por el living muestra la piscina y los otros no', () => {
  const n = leer('v23.json'), agua = (x) => proyectar(n, x).piezas.filter((p) => p.clase === 'agua');
  for (const x of n.cortes) assert.equal(agua(x).length, x.id === 'C' ? 1 : 0, x.id);
  const zs = agua(n.cortes.find((x) => x.id === 'C'))[0].pts.map((p) => p[1]);
  assert.ok(Math.abs(Math.max(...zs) - Math.min(...zs) - 1.4) < 1e-9);
});

test('V24: se entra por el muro de la terraza, derecho desde los autos y bajo techo', () => {
  const n = leer('v24.json'), v23 = leer('v23.json'), vanos = (m, id) => m.muros.find((w) => w.id === id).vanos, de = (f) => n.exterior.find(f).rect;
  const abajo = vanos(n, 'autos').filter((v) => !v.ante), [logia, entrada, comedor, living] = abajo, antes = vanos(v23, 'autos');
  assert.deepEqual(abajo.map((v) => v.recinto.split(',')[0]), ['Logia', 'Entrada', 'Comedor', 'Living']);
  assert.equal(entrada.tipo, 'puerta');
  assert.ok(entrada.a - entrada.de >= 1.1, 'puerta ancha');
  assert.deepEqual([logia.de, logia.a, living.de, living.a], [antes[0].de, antes[0].a, antes[2].de, antes[2].a], 'la logia y el living no se mueven');
  abajo.slice(1).forEach((v, i) => assert.ok(v.de - abajo[i].a >= 0.3, `muro entre ${abajo[i].recinto} y ${v.recinto}`));
  // Paso recto de 1,50 m, bajo techo y despejado, desde los autos hasta la casa, que llega a la puerta.
  const t = n.techoAutos, fuera = n.muebles.filter((q) => q.fuera).map((q) => q.rect), choca = (p, q) => Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > 0.005 && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > 0.005;
  const y0 = Math.max(...fuera.map((q) => q[3])), paso = [t.rect[0], y0, de((e) => e.tipo === 'autos')[0], y0 + 1.5];
  assert.ok(paso[3] <= t.pilares[1][1], 'el paso cabe entre la mesa y los pilares');
  assert.ok(Math.min(paso[3], entrada.a) - Math.max(paso[1], entrada.de) >= 0.5, 'el paso da a la puerta');
  for (const q of [...fuera, ...t.pilares, n.quincho.rect]) assert.ok(!choca(q, paso) && !choca(q, [t.rect[0], entrada.de, t.rect[0] + 1.9, entrada.a]), `${q} estorba la entrada`);
  assert.ok(Math.min(...fuera.map((q) => q[1])) - n.quincho.rect[3] >= 1.5, 'espacio para asar');
  // Adentro: la hoja abre sin topar y quedan 90 cm o más de paso hasta la cocina y la galería, sin pasar entre las sillas.
  const adentro = n.muebles.filter((q) => !q.fuera && !q.sobre && q.tipo !== 'auto').map((q) => q.rect), ancho = entrada.a - entrada.de;
  for (const q of adentro) assert.ok(!choca(q, [24.9 - ancho, entrada.de, 24.9, entrada.a]), `la puerta topa con ${q}`);
  const libre = (x, y) => Math.min(...[...adentro, [21.94, 0.1, 24.9, 3.66]].map((q) => Math.hypot(Math.max(0, q[0] - x, x - q[2]), Math.max(0, q[1] - y, y - q[3]))));
  for (const [x, y] of [[23.7, 4.75], [22.3, 4.6], [21.9, 4.15], [21.2, 3.9], [19.5, 3.85], [17.5, 3.6], [17.5, 1.5]]) assert.ok(libre(x, y) >= 0.45, `paso angosto en ${x}, ${y}: ${libre(x, y)}`);
});

test('V24: el patio interior queda sin paso de visitas, con salida desde la casa', () => {
  const n = leer('v24.json'), v23 = leer('v23.json'), patio = (m) => m.muros.find((w) => w.id === 'patio').vanos, salida = patio(n).find((v) => v.tipo === 'puerta'), vieja = patio(v23).find((v) => v.tipo === 'puerta');
  assert.ok(!n.techoPatio && !n.pantallas, 'nada cubre ni cierra el patio');
  assert.ok(salida.vidriada && salida.de === vieja.de && salida.a === vieja.a, 'puerta de vidrio donde estaba la entrada');
  for (const { nombre, rect: [a, , c] } of n.exterior.filter((e) => e.tipo === 'acceso')) assert.ok(a >= 31 || (nombre === 'Al patio' && c <= 18.3), `${nombre} no pasa frente a las piezas`);
  for (const k of ['huella', 'cuerpos', 'recintos', 'vigas', 'alturas', 'techoAutos', 'quincho', 'piscina', 'fachadas']) assert.deepEqual(n[k], v23[k], k);
  assert.deepEqual(n.muros.filter((w) => !['autos', 'patio'].includes(w.id)), v23.muros.filter((w) => !['autos', 'patio'].includes(w.id)));
});

test('V25: un muro de madera separa la terraza de los autos y deja el paso a la puerta', () => {
  const n = leer('v25.json'), v24 = leer('v24.json'), [a, b, c, d] = n.divisor.rect, t = n.techoAutos, de = (tipo) => n.exterior.find((e) => e.tipo === tipo).rect;
  assert.ok(c <= de('autos')[0] && c > de('autos')[0] - 0.15, 'va en el límite con los autos');
  assert.ok(b >= t.pilares[0][3] && t.pilares[1][1] - d >= 1.5, 'quedan 1,50 m libres hasta el pilar');
  const entrada = n.muros.find((w) => w.id === 'autos').vanos.find((v) => v.recinto === 'Entrada');
  assert.ok(entrada.a - Math.max(d, entrada.de) >= 0.5, 'el paso da a la puerta');
  assert.ok(n.divisor.base > 0 && n.divisor.alto <= altoAutos(t, t.apoyos[0]) - t.perfil[1] - t.borde[1], 'no toca el suelo ni pasa de la viga');
  assert.ok(n.divisor.alto >= 1.8, 'tapa los autos desde la mesa');
  assert.ok(a - n.quincho.fuego[1] >= 1.5, 'madera lejos del fuego');
  for (const q of n.muebles) assert.ok(q.tipo === 'auto' ? q.rect[0] - c >= 1 : !q.fuera || a - q.rect[2] >= 0.8, `${q.tipo} pegado al muro`);
  for (const k of ['huella', 'cuerpos', 'recintos', 'vigas', 'alturas', 'techoAutos', 'quincho', 'piscina', 'muebles', 'fachadas', 'cortes', 'cieloInclinado']) assert.deepEqual(n[k], v24[k], k);
});

test('V25: una sola ventana fija a la terraza y ninguna puerta al patio', () => {
  const n = leer('v25.json'), v24 = leer('v24.json'), autos = n.muros.find((w) => w.id === 'autos').vanos, [ventana, ...otras] = autos.filter((v) => v.tipo === 'ventana' && !esAlta(v)), alta = autos.find(esAlta);
  assert.equal(otras.length, 0);
  assert.ok(ventana.hojas === 1 && !ventana.abre && ventana.ante >= 0.6, 'fija, de una hoja y no a piso');
  assert.deepEqual([alta.de, alta.a], [ventana.de, ventana.a], 'el vidrio alto tiene el ancho de la de abajo');
  assert.deepEqual(n.muros.filter((w) => w.ext).flatMap((w) => w.vanos).filter((v) => v.tipo === 'puerta').map((v) => v.recinto), ['Logia', 'Entrada']);
  assert.ok(!n.exterior.some((e) => e.tipo === 'acceso' && e.rect[0] < 31), 'sin piso de acceso en el patio');
  assert.deepEqual(n.muros.filter((w) => !['autos', 'patio'].includes(w.id)), v24.muros.filter((w) => !['autos', 'patio'].includes(w.id)));
});

test('V25: el cielo raso tapa las vigas, no toca los vidrios altos y lleva los focos entre ellas', () => {
  const n = leer('v25.json'), comun = n.recintos.find((r) => r.id === 'comun').rects, { alto, ancho, tramos } = n.vigas;
  assert.ok(n.cieloRaso.bajo > alto, 'las vigas caben sobre el cielo');
  assert.equal(tramos.filter((v) => !vigaOculta(n, v)).length, 4, 'solo se ven las del dormitorio');
  assert.ok(altoCieloRaso(n, 0.1) >= 2.4, 'alto en la cocina');
  for (const id of ['autos', 'frente-living']) {
    const w = n.muros.find((q) => q.id === id), t = tramo(w), v = w.vanos.find(esAlta);
    for (const l of [v.de, v.a]) assert.ok(altoCieloRaso(n, t.h ? t.fijo - t.esp / 2 : l) - altoVano(v, l) >= 0.1, `${id}: el vidrio alto topa el cielo`);
  }
  // Un corte solo muestra los focos del cielo que cruza: los del hall quedan detrás del muro del patio.
  const f = proyectar(n, n.cortes.find((c) => c.id === 'F'));
  for (const p of f.piezas.filter((q) => q.clase === 'foco')) assert.ok(f.cielos.some((c) => c.raso && p.pts.every(([u]) => u > c.p && u < c.q)), 'foco fuera del living en el corte F');
  const dentro = (x, y) => comun.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d);
  for (const [x, y] of n.cieloRaso.focos) {
    for (const [i, j] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) assert.ok(dentro(x + i, y + j), `foco ${x}, ${y} pegado a un muro`);
    for (const [g, y0, y1] of tramos) assert.ok(y < y0 || y > y1 || Math.abs(x - g) >= ancho / 2 + 0.07, `foco ${x}, ${y} bajo una viga`);
  }
});

test('el terreno es plano bajo la casa y sube 24 m en 100 m hacia el bosque', () => {
  for (const y of [-1.6, 0, 11.4, 30]) assert.equal(altoTerreno(m, y), 0);
  cerca(altoTerreno(m, -110) - altoTerreno(m, -10), 24, 'subida');
  for (let y = -1.6; y > -20; y -= 0.1) assert.ok(altoTerreno(m, y - 0.1) > altoTerreno(m, y), `sube en ${y}`);
});

for (const f of readdirSync(new URL('../modelo/', import.meta.url)).filter((x) => x.endsWith('.json'))) {
  const n = leer(f);
  test(`${f}: el techo queda sobre el cielo en toda la casa`, () => {
    for (const { rect: [, b, , d] } of n.cuerpos) for (const y of [b, d]) assert.ok(altoTecho(n, y) - n.alturas.espesorTecho > n.alturas.cielo, `y = ${y}`);
  });
  test(`${f}: vanos dentro de su muro, sin traslapes y bajo el techo`, () => {
    for (const w of n.muros) {
      const t = tramo(w);
      const vs = [...w.vanos].sort((p, q) => p.de - q.de);
      vs.forEach((v, i) => {
        assert.ok(v.de >= t.ini && v.a <= t.fin && v.a > v.de, `${w.id} vano ${v.de}–${v.a}`);
        assert.ok((v.ante ?? 0) < altoVano(v, v.a), `${w.id} vano sin alto`);
        for (const l of [v.de, v.a]) assert.ok((v.ante ?? 0) <= altoVano(v, l) && altoVano(v, l) <= altoMuro(n, w, t.h ? t.fijo : l) - 0.1, `${w.id} alto`);
        // Dos vanos pueden compartir el largo si uno queda sobre el otro, con al menos 30 cm para la viga.
        for (const o of vs.slice(0, i)) assert.ok(v.de >= o.a || (v.ante ?? 0) >= Math.max(o.dintel, o.dintelA ?? 0) + 0.3 || (o.ante ?? 0) >= Math.max(v.dintel, v.dintelA ?? 0) + 0.3, `${w.id} traslape`);
      });
    }
  });
  test(`${f}: muebles dentro de un recinto y sin chocar entre sí`, () => {
    const dentro = (q) => n.recintos.some((r) => {
      // Un mueble puede cruzar dos rectángulos del mismo recinto: se comprueba su área cubierta.
      const [a, b, c, d] = q.rect;
      const cub = r.rects.reduce((s, [e, g, h, i]) => s + Math.max(0, Math.min(c, h) - Math.max(a, e)) * Math.max(0, Math.min(d, i) - Math.max(b, g)), 0);
      return cub >= (c - a) * (d - b) * 0.97;
    });
    for (const q of n.muebles.filter((x) => x.sobre && !['aereo', 'calefont'].includes(x.tipo))) assert.ok(n.muebles.some((x) => x.tipo === 'meson' && x.rect[0] <= q.rect[0] && x.rect[1] <= q.rect[1] && x.rect[2] >= q.rect[2] && x.rect[3] >= q.rect[3]), `${q.tipo} fuera del mesón`);
    const casa = n.muebles.filter((q) => q.tipo !== 'auto' && !q.sobre && !q.fuera);
    for (const q of casa) assert.ok(dentro(q), `${q.tipo} ${q.rect} fuera de recinto`);
    for (let i = 0; i < casa.length; i++) for (let j = i + 1; j < casa.length; j++) {
      const [a, b, c, d] = casa[i].rect, [e, g, h, k] = casa[j].rect;
      assert.ok(!(Math.min(c, h) - Math.max(a, e) > 0.005 && Math.min(d, k) - Math.max(b, g) > 0.005), `chocan ${casa[i].tipo} y ${casa[j].tipo}`);
    }
  });
  test(`${f}: todas las fachadas y cortes se proyectan`, () => {
    for (const v of [...n.cortes, ...n.fachadas]) {
      const { piezas } = proyectar(n, v);
      assert.ok(piezas.length > 5, v.id);
      for (const p of piezas) for (const [u, z] of p.pts ?? p.linea) assert.ok(Number.isFinite(u) && Number.isFinite(z), `${v.id} ${p.clase}`);
    }
    for (const c of n.cortes) assert.ok(recintosDelCorte(n, c).length, `corte ${c.id} sin recintos`);
    assert.equal(techos(n).length, n.cuerpos.length);
  });
}

test('F1 muestra siete ventanas y la puerta; F2, siete ventanas', () => {
  const cuenta = (id) => {
    const v = m.fachadas.find((f) => f.id === id);
    return proyectar(m, v).piezas.filter((p) => p.clase === 'fachada').flatMap((p) => p.vanos);
  };
  assert.equal(cuenta('F1').filter((v) => v.tipo === 'ventana').length, 7);
  assert.equal(cuenta('F1').filter((v) => v.tipo === 'puerta').length, 1);
  assert.equal(cuenta('F2').length, 7);
});

test('la huincha se pega a las caras: el patio mide 14,00 m libres', () => {
  const pegar = (v, l) => l.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
  cerca(pegar(18.24, guias(m, [18.24, 7]).xs) - pegar(4.33, guias(m, [4.33, 7]).xs), 14, 'patio');
});

/* ---------- V26: el terreno medido ---------- */
const v26 = leer('v26.json'), lejosDe = ([a, b, c, d], [x, y]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d));
const alTramo = ([x, y], [a, b], [c, d]) => { const u = c - a, v = d - b, t = Math.min(1, Math.max(0, ((x - a) * u + (y - b) * v) / (u * u + v * v))); return Math.hypot(x - a - t * u, y - b - t * v); };
const porHuella = (p) => Math.min(...v26.claro.huellas[0].slice(1).map((q, i) => alTramo(p, v26.claro.huellas[0][i], q)));

test('V26: la casa es la de la V25; cambian el lugar y la piscina, que sale hasta validar el terreno', () => {
  const v25 = leer('v25.json');
  for (const k of ['huella', 'cuerpos', 'muros', 'recintos', 'vigas', 'alturas', 'techoAutos', 'quincho', 'divisor', 'cieloRaso', 'muebles', 'fachadas', 'cotas']) assert.deepEqual(v26[k], v25[k], k);
  assert.equal(v26.piscina, undefined);
  assert.ok(!/piscina/i.test(JSON.stringify([v26.miradas, v26.cortes, v26.supuestos])), 'nadie nombra una piscina que no está');
});

test('V26: cada distancia dibujada es la que anotó Andrés, con hasta 1 m de diferencia', () => {
  for (const { de, a, son } of v26.claro.medidas) {
    const plano = Math.hypot(a[0] - de[0], a[1] - de[1]), sube = altoTerreno(v26, a[1]) - altoTerreno(v26, de[1]);
    assert.ok(Math.abs(Math.hypot(plano, sube) - son) < 1.05, `${son} m: el dibujo mide ${plano.toFixed(2)}`);
  }
});

test('V26: los autos entran por la huella hasta su techo sin topar con árboles, casa ni terraza', () => {
  const { huellas: [h], ancho, borde } = v26.claro, acceso = v26.exterior.find((e) => e.tipo === 'acceso').rect, obra = [...v26.cuerpos, ...v26.exterior.filter((e) => e.tipo === 'terraza')];
  for (const a of v26.arboles.filter((q) => !q.choca)) assert.ok(porHuella(a.en) > ancho / 2 + a.tronco / 2, a.nombre);
  for (let i = 1; i < h.length; i++) for (let t = 0; t <= 1; t += 0.1) {
    const p = [0, 1].map((k) => h[i - 1][k] + (h[i][k] - h[i - 1][k]) * t);
    assert.ok(obra.every((o) => lejosDe(o.rect, p) > ancho / 2), `la huella roza la obra en ${p}`);
    assert.ok(dentroDe(borde, ...p) || p[1] > 26.5, `la huella se sale del claro en ${p}`);
  }
  assert.ok(h.some((q, i) => i && alTramo([(acceso[0] + acceso[2]) / 2, acceso[3]], h[i - 1], q) < ancho / 2), 'la huella llega a la entrada de los autos');
});

test('V26: los árboles que se quedan están fuera de los muros y los que chocan están marcados', () => {
  for (const a of v26.arboles) {
    const d = Math.min(...[...v26.cuerpos, ...v26.exterior.filter((e) => e.tipo !== 'jardin')].map((o) => lejosDe(o.rect, a.en)));
    if (a.choca) assert.ok(d < a.copa / 2, a.nombre); else assert.ok(d > 2, `${a.nombre} a ${d.toFixed(2)} m`);
  }
});

test('V26: el terreno queda plano a 1 m de lo construido y nunca más alto que el cerro de hoy', () => {
  for (let x = -12; x < 50; x += 0.7) for (let y = -14; y < 20; y += 0.7) {
    const hoy = altoTerreno(v26, y), queda = altoTerreno(v26, y, x);
    assert.ok(queda <= hoy + 1e-9 && queda >= 0);
    if (aLaObra(v26, x, y) <= 1) assert.equal(queda, 0, `${x}, ${y}`);
  }
  const { hondo, volumen } = excavacion(v26);
  assert.ok(hondo > 1 && hondo < 2 && volumen > 100 && volumen < 300, `${hondo} m, ${volumen} m³`);
});

test('V26: el bosque respeta el claro, la huella, la obra y el fuego', () => {
  const plantas = plantar(v26, paradas(v26).filter((q) => q.ancho)), obra = [...v26.cuerpos, ...v26.exterior].map((o) => o.rect);
  assert.ok(plantas.length > 600, String(plantas.length));
  for (const p of plantas) {
    const copa = ESPECIES[p.tipo].copa * p.e;
    assert.ok(!dentroDe(v26.claro.borde, ...p.en), `árbol dentro del claro en ${p.en}`);
    assert.ok(Math.min(...obra.map((r) => lejosDe(r, p.en))) >= copa / 2 + 1 - 1e-9);
    assert.ok(porHuella(p.en) > v26.claro.ancho / 2);
    assert.ok(Math.hypot(p.en[0] - v26.quincho.ducto.en[0], p.en[1] - v26.quincho.ducto.en[1]) >= 5 + copa / 2 - 1e-9);
  }
});

test('El terreno se dibuja solo en las versiones que lo tienen medido', () => {
  const t = terreno(v26);
  for (const { nombre } of v26.arboles) assert.ok(t.svg.includes(nombre), nombre);
  for (const { son } of v26.claro.medidas) assert.ok(t.svg.includes(`${son} m`));
  assert.ok(!/NaN|undefined/.test(t.svg));
  assert.ok(!guia(leer('v25.json'), null, 'paseo').svg.includes('claro') && guia(v26, null, 'paseo').svg.includes('claro'));
});

/* ---------- V27: un rectángulo con pasillo ---------- */
const v27 = leer('v27.json'), pieza = (id) => v27.recintos.find((r) => r.id === id).rects[0];

test('V27: la casa es un rectángulo más corto, sin galería ni patio interior', () => {
  assert.equal(v27.cuerpos.length, 1);
  assert.deepEqual(v27.huella, [[0, 0], [19, 0], [19, 9], [0, 9]]);
  assert.ok(v27.exterior.every((e) => !['jardin', 'patio'].includes(e.tipo)));
  assert.ok(!v27.recintos.some((r) => /galer/i.test(r.nombre)) && !paradas(v27).some((p) => p.id === 'patio'));
  assert.ok(!/galería|patio/i.test(JSON.stringify([v27.miradas.filter((q) => !q.quita), v27.cortes, v27.fachadas, v27.muros])));
});

test('V27: pasillo de 1,20 m corrido hacia el cerro y habitaciones más profundas que lo del otro lado', () => {
  const [, b, , d] = pieza('pasillo'), cerro = ['logia', 'estudio', 'bano-2'].map(pieza), camas = ['dorm-1', 'dorm-2', 'dorm-3'].map(pieza);
  cerca(d - b, 1.2, 'ancho del pasillo');
  assert.ok((b + d) / 2 < 4.5 - 0.5, 'queda más cerca del cerro que del frente');
  for (const r of cerro) { cerca(r[3] - r[1], 3, 'fondo hacia el cerro'); assert.ok(r[3] < b); }
  for (const r of camas) { assert.ok(r[3] - r[1] >= 4.3 && r[1] > d); assert.ok(cerro.every((q) => area([r]) > area([q]) * 1.35), 'habitación más grande'); }
  // Desde la cocina hacia la suite: logia, estudio y baño.
  const cocina = v27.muebles.find((q) => q.tipo === 'refrigerador').rect[0];
  assert.ok(cocina > cerro[0][2] && cerro[0][0] > cerro[1][2] && cerro[1][0] > cerro[2][2]);
  for (const q of v27.muebles.filter((x) => !x.fuera)) assert.ok(!(q.rect[1] < d && q.rect[3] > b && q.rect[0] < 10.8 && q.rect[2] > 4.2), `${q.tipo} en el pasillo`);
});

test('V27: se mantiene lo ya decidido', () => {
  const autos = v27.muros.find((w) => w.id === 'autos').vanos, [ventana, ...otras] = autos.filter((v) => v.tipo === 'ventana' && !esAlta(v)), alta = autos.find(esAlta), entrada = autos.find((v) => v.tipo === 'puerta');
  assert.ok(!otras.length && ventana.hojas === 1 && !ventana.abre && alta.de === ventana.de && alta.a === ventana.a, 'una ventana fija a la terraza y el vidrio alto de su ancho');
  const [p, q] = v27.muros.find((w) => w.id === 'costado').vanos.filter((v) => v.abre === 'proyectante'), tv = v27.muebles.find((x) => x.tipo === 'tv').rect, cama = v27.muebles.find((x) => x.tipo === 'cama').rect;
  cerca(q.de - p.a, 2.5, 'entre ventanas'); cerca((tv[1] + tv[3]) / 2, (p.de + q.a) / 2, 'TV al medio'); cerca((tv[1] + tv[3]) / 2, (cama[1] + cama[3]) / 2, 'TV frente a la cama');
  assert.equal(v27.muebles.filter((x) => x.tipo === 'tina').length, 1);
  assert.ok(v27.muebles.some((x) => x.tipo === 'ducha' && x.puerta), 'el otro baño, con puerta de vidrio');
  const logia = v27.muros.find((w) => w.id === 'norte').vanos.filter((v) => v.recinto === 'Logia').map((v) => v.tipo);
  assert.deepEqual(logia.sort(), ['puerta', 'ventana']);
  // Paso recto y techado desde los autos hasta la puerta, y vidrios altos que no tocan el cielo.
  const t = v27.techoAutos, y0 = Math.max(...v27.muebles.filter((x) => x.fuera).map((x) => x.rect[3]), v27.divisor.rect[3]);
  assert.ok(t.pilares[1][1] - y0 >= 1.5 && entrada.a - y0 >= 0.5);
  const alto = v27.muros.find((w) => w.id === 'frente').vanos.filter(esAlta).at(-1);
  assert.ok(altoCieloRaso(v27, 8.9) - alto.dintel >= 0.1 && altoCieloRaso(v27, alta.de) - alta.dintel >= 0.1);
  assert.equal(v27.cieloRaso.focos.length, 24);
  for (const [x, y] of v27.cieloRaso.focos) for (const [g, a, b] of v27.vigas.tramos) assert.ok(y < a || y > b || Math.abs(x - g) >= 0.13, `foco ${x}, ${y} bajo una viga`);
  const techo = Math.max(...v27.cuerpos.map((c) => altoTecho(v27, c.rect[3]))); assert.ok(v27.quincho.ducto.alto >= techo + 0.6 - 1e-9, 'el humo sale sobre la casa');
});

test('V27: el terreno es el mismo, corrido con el árbol, y se excava menos de la mitad', () => {
  const corrido = (p, q) => { cerca(q[0] - p[0], -6, 'x'); cerca(q[1] - p[1], -1.2, 'y'); };
  v26.claro.borde.forEach((p, i) => corrido(p, v27.claro.borde[i])); v26.arboles.forEach((a, i) => corrido(a.en, v27.arboles[i].en));
  cerca(v27.arboles[0].en[1] - 9, 2.8, 'del living al árbol'); assert.ok(v27.arboles[0].en[0] > 10.8 && v27.arboles[0].en[0] < 19, 'frente al living y comedor');
  assert.ok(excavacion(v27).volumen < excavacion(v26).volumen / 2);
  const { huellas: [h], ancho } = v27.claro, obra = [...v27.cuerpos, ...v27.exterior.filter((e) => e.tipo === 'terraza')];
  for (let i = 1; i < h.length; i++) for (let t = 0; t <= 1; t += 0.1) { const p = [0, 1].map((k) => h[i - 1][k] + (h[i][k] - h[i - 1][k]) * t); assert.ok(obra.every((o) => lejosDe(o.rect, p) > ancho / 2), `la huella roza la obra en ${p}`); }
});

test('Desde la V28 ninguna viga queda a la vista y el dormitorio principal lleva cielo liso con focos', () => {
  for (const f of readdirSync(new URL('../modelo/', import.meta.url)).filter((x) => /^v\d+\.json$/.test(x) && +x.slice(1, -5) >= 28)) {
    const n = leer(f), d1 = n.recintos.find((r) => r.id === 'dorm-1').rects;
    assert.ok(n.vigas.tramos.length && n.vigas.tramos.every((v) => vigaOculta(n, v)), `${f}: viga a la vista`);
    assert.ok(n.cieloRaso.bajo > n.vigas.alto && n.cieloInclinado.includes('dorm-1'), `${f}: el cielo tapa las vigas y sigue la pendiente`);
    for (const w of n.muros.filter((q) => q.ext)) for (const v of w.vanos.filter(esAlta)) { const t = tramo(w); for (const l of [v.de, v.a]) assert.ok(altoCieloRaso(n, t.h ? t.fijo - t.esp / 2 : l) - altoVano(v, l) >= 0.1, `${f}: ${v.recinto} topa el cielo`); }
    const suyos = n.cieloRaso.focos.filter(([x, y]) => d1.some(([a, b, c, d]) => x > a && x < c && y > b && y < d)), cama = n.muebles.find((q) => q.tipo === 'cama' && d1.some(([a, b, c, d]) => q.rect[0] >= a && q.rect[2] <= c && q.rect[1] >= b && q.rect[3] <= d)).rect;
    assert.ok(suyos.length >= (n.electrico?.foco ? 2 : 4), `${f}: focos del dormitorio principal`); // desde la V47 son más potentes
    for (const [x, y] of suyos) {
      assert.ok(d1.some(([a, b, c, d]) => x - a >= 0.3 && c - x >= 0.3 && y - b >= 0.3 && d - y >= 0.3), `foco ${x}, ${y} pegado a un muro`);
      assert.ok(!(x > cama[0] && x < cama[2] && y > cama[1] && y < cama[3]), `foco ${x}, ${y} sobre la cama`);
      for (const [g, y0, y1] of n.vigas.tramos) assert.ok(y < y0 || y > y1 || Math.abs(x - g) >= n.vigas.ancho / 2 + 0.07, `foco ${x}, ${y} bajo una viga`);
    }
  }
});

test('V28: fuera del cielo del dormitorio, la casa es la V27', () => {
  const n = leer('v28.json');
  const sinRotulo = (m) => m.recintos.map((r) => ({ ...r, rotulo: null }));
  for (const k of Object.keys(v27).filter((x) => !['id', 'nombre', 'fecha', 'resumen', 'fuente', 'supuestos', 'cieloRaso', 'recintos'].includes(x))) assert.deepEqual(n[k], v27[k], k);
  assert.deepEqual(sinRotulo(n), sinRotulo(v27));
  // El corte de la cocina no muestra los focos del dormitorio, que están detrás de un muro; el de la suite, sí.
  const focos = (m, id) => proyectar(m, m.cortes.find((c) => c.id === id)).piezas.filter((q) => q.clase === 'foco').length;
  assert.equal(focos(n, 'C'), focos(v27, 'C')); assert.ok(focos(v27, 'B') === 0 && focos(n, 'B') > 0);
});

test('V29: casi todo el vidrio es fijo y se abre lo justo para que el aire cruce', () => {
  const n = leer('v29.json'), v28 = leer('v28.json'), vs = n.muros.filter((w) => w.ext).flatMap((w) => w.vanos.filter((v) => v.tipo === 'ventana').map((v) => ({ ...v, muro: w.id })));
  const m2 = (v) => (v.a - v.de) * ((v.dintel + (v.dintelA ?? v.dintel)) / 2 - v.ante), abren = vs.filter((v) => v.hoja || v.abre), hoja = (v) => (v.hoja ? { ...v, ...v.hoja } : v);
  assert.ok(abren.every((v) => !v.abre || v.abre === 'proyectante'), 'ninguna corredera');
  assert.equal(abren.length, 11); assert.ok(abren.reduce((s, v) => s + m2(hoja(v)), 0) < 0.25 * vs.reduce((s, v) => s + m2(v), 0), 'menos de un cuarto del vidrio se abre');
  for (const v of abren.filter((x) => x.hoja)) assert.ok(v.hoja.de >= v.de && v.hoja.a <= v.a && v.hoja.ante >= v.ante && v.hoja.ante < v.dintel && v.hoja.ante >= 0.8, `${v.recinto}: hoja dentro de su ventana y a 80 cm o más del piso`);
  assert.ok(vs.filter(esAlta).every((v) => !v.hoja && !v.abre), 'los vidrios altos van fijos');
  // Cada pieza se ventila, y el aire cruza: hay hojas en el muro del cerro y en el del frente.
  for (const r of ['Baño suite', 'Baño 2', 'Estudio', 'Logia', 'Cocina', 'Comedor', 'Living', 'Dormitorio principal', 'Dormitorio 2', 'Dormitorio 3']) assert.ok(abren.some((v) => v.recinto === r), `${r} sin ventana que se abra`);
  assert.deepEqual(['norte', 'frente', 'costado'].map((id) => abren.filter((v) => v.muro === id).length), [5, 4, 2]);
  const terraza = vs.filter((v) => v.muro === 'autos'); assert.ok(terraza.every((v) => !v.hoja && !v.abre), 'la de la terraza sigue fija');
  // Las ventanas no cambian de lugar ni de tamaño, y el resto de la casa es la V28.
  const caja = (m) => m.muros.map((w) => ({ ...w, vanos: w.vanos.map(({ tipo, de, a, ante, dintel, dintelA, recinto }) => ({ tipo, de, a, ante, dintel, dintelA, recinto })) }));
  assert.deepEqual(caja(n), caja(v28));
  for (const k of ['huella', 'cuerpos', 'recintos', 'muebles', 'vigas', 'alturas', 'cieloRaso', 'techoAutos', 'quincho', 'claro', 'arboles', 'cortes', 'fachadas']) assert.deepEqual(n[k], v28[k], k);
});

test('V30: cada dormitorio tiene una hoja que se abre de lado y deja salir', () => {
  const n = leer('v30.json'), v29 = leer('v29.json'), vs = n.muros.filter((w) => w.ext).flatMap((w) => w.vanos.filter((v) => v.tipo === 'ventana').map((v) => ({ ...v, w })));
  const salidas = vs.filter((v) => (v.hoja ?? v).abre === 'abatible');
  assert.deepEqual(salidas.map((v) => v.recinto).sort(), ['Dormitorio 2', 'Dormitorio 3', 'Dormitorio principal'], 'una por dormitorio');
  assert.equal(vs.filter((v) => v.hoja || v.abre).length, 11, 'se abren las mismas once');
  for (const v of salidas) {
    const h = { dintel: v.dintel, ...v, ...v.hoja }, t = tramo(v.w), ancho = h.a - h.de - 0.17, alto = h.dintel - h.ante - 0.12;
    // Descontado el marco (6 cm por lado) y la hoja abierta (5 cm): el mínimo de la IRC R310.
    assert.ok(ancho >= 0.508 && alto >= 0.61 && ancho * alto >= 0.53 && h.ante <= 1.118, `${v.recinto}: paso de ${ancho.toFixed(2)} × ${alto.toFixed(2)} m`);
    assert.ok(['de', 'a'].includes(h.bisagra) && h.de >= v.de && h.a <= v.a, 'la hoja cabe en su ventana');
    // Adentro, 60 cm libres frente a la hoja; afuera nada la topa.
    const dentro = t.h ? [h.de, t.fijo - 0.7, h.a, t.fijo] : [t.fijo, h.de, t.fijo + 0.7, h.a];
    for (const q of [...n.muebles, ...n.exterior]) assert.ok(q.rect[0] >= dentro[2] || q.rect[2] <= dentro[0] || q.rect[1] >= dentro[3] || q.rect[3] <= dentro[1], `${v.recinto}: ${q.nombre ?? q.tipo} tapa la salida`);
  }
  const centro = vs.find((v) => v.recinto === 'Living' && v.de === 13.8); assert.ok(centro.hojas === 1 && !centro.hoja && !centro.abre, 'la central del living es un solo paño fijo');
  const [p, q] = n.muros.find((w) => w.id === 'costado').vanos.filter((v) => v.abre), tv = n.muebles.find((x) => x.tipo === 'tv').rect;
  cerca(q.de - p.a, 2.5, 'entre las ventanas de la TV'); cerca(p.a - p.de, q.a - q.de, 'iguales'); cerca((tv[1] + tv[3]) / 2, (p.de + q.a) / 2, 'TV al medio');
  for (const k of ['huella', 'cuerpos', 'recintos', 'muebles', 'vigas', 'alturas', 'cieloRaso', 'techoAutos', 'quincho', 'claro', 'arboles', 'cortes', 'fachadas', 'exterior']) assert.deepEqual(n[k], v29[k], k);
  for (const id of ['norte', 'autos']) assert.deepEqual(n.muros.find((w) => w.id === id), v29.muros.find((w) => w.id === id), id);
});

test('V31: paredes de tabla de 5 pulgadas, una parada dentro de cada espacio y nada del plano cambia', () => {
  const n = leer('v31.json'), v30 = leer('v30.json');
  cerca(n.interior.tabla, 5 * 0.0254, 'la tabla mide 5 pulgadas');
  // Cada recinto tiene una parada a pie en su interior: los baños no pueden volver a quedar fuera.
  const pie = paradas(n).filter((p) => p.de[2] < 3), en = (r, [x, y]) => r.rects.some(([a, b, c, d]) => x > a && x < c && y > b && y < d);
  for (const r of n.recintos.filter((q) => !['vestidor', 'paso-suite', 'pasillo'].includes(q.id))) assert.ok(pie.some((p) => en(r, p.de)), `${r.nombre} no tiene parada`);
  // Estos dos se miran desde su entrada: el vestidor desde el paso de la suite, el pasillo desde el living.
  assert.ok(['vestidor', 'galeria'].every((id) => pie.some((p) => p.id === id)));
  assert.deepEqual(paradas(n).map((p) => p.id), ['llegada', 'autos', 'living', 'cocina', 'logia', 'galeria', 'estudio', 'bano-2', 'dorm', 'dorm-3', 'suite', 'vestidor', 'bano-suite', 'terraza', 'claro', 'costado', 'aire'], 'en el orden en que se recorre');
  for (const k of ['huella', 'cuerpos', 'muros', 'recintos', 'muebles', 'vigas', 'alturas', 'cieloRaso', 'techoAutos', 'quincho', 'claro', 'arboles', 'cortes', 'fachadas', 'exterior']) assert.deepEqual(n[k], v30[k], k);
});

test('V31: la cerámica cubre donde salta el agua, sin tapar ventanas, y los muebles dan la espalda a su muro', () => {
  const n = leer('v31.json'), c = ceramicas(n), area = (l) => l.reduce((s, q) => s + Math.max(q.x1 - q.x0, q.y1 - q.y0) * (q.z1 - q.z0), 0);
  for (const q of c) for (const v of n.muros.find((w) => w.id === 'norte').vanos.filter((o) => o.tipo === 'ventana')) assert.ok(q.y0 > 0.12 || q.x1 <= v.de + 1e-6 || q.x0 >= v.a - 1e-6 || q.z1 <= v.ante + 1e-6 || q.z0 >= v.dintel - 1e-6, `tapa la ventana de ${v.recinto}`);
  const ducha = c.filter((q) => q.x0 > 4 && q.x1 < 6.4); cerca(Math.max(...ducha.map((q) => q.z1)), 2.1, 'hasta 2,10 m'); assert.ok(area(ducha) > 6.5 && area(ducha) < 8.2, `${area(ducha)} m² en la ducha`);
  const lado = (t) => n.muebles.filter((q) => q.tipo === t).map((q) => espaldaDe(q, n)).join('');
  assert.deepEqual([lado('lavadora'), lado('congelador'), lado('vanitorio'), lado('tina'), lado('ducha'), lado('meson')], ['SS', 'S', 'OO', 'N', 'N', 'NN']);
  assert.deepEqual(luzDe(n, 1, 2).slice(0, 2).map((v) => +v.toFixed(2)), [1.23, 1.6], 'la luz va al centro del baño'); assert.equal(luzDe(n, 15, 6), null, 'el living recibe luz de día');
});

/* ---------- V32: dormitorio de Alicia, estudio, cocina en L, recibidor y baños ---------- */
const v32 = leer('v32.json'), en32 = (id) => v32.recintos.find((r) => r.id === id).rects[0], vano32 = (id, recinto) => v32.muros.find((w) => w.id === id).vanos.find((v) => v.recinto === recinto);
const suyos = (id) => { const [a, b, c, d] = en32(id); return v32.muebles.filter(({ rect: [e, f, g, h] }) => e >= a && f >= b && g <= c && h <= d); }, uno = (l, tipo) => l.find((q) => q.tipo === tipo).rect;
const seTopan = (p, q) => Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > 0.005 && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > 0.005;

test('V32: en el dormitorio de Alicia la cama no queda frente a la puerta ni bajo la ventana', () => {
  const l = suyos('dorm-2'), cama = l.find((q) => q.tipo === 'cama'), [a, b, c, d] = cama.rect, pieza = en32('dorm-2'), puerta = vano32('pasillo-frente', 'Dormitorio Alicia'), ventana = vano32('frente', 'Dormitorio Alicia'), mesa = uno(l, 'escritorio');
  cerca(c - a, 2, 'largo de la cama'); cerca(d - b, 1.05, 'ancho de la cama'); assert.ok(cama.espalda === 'E' && pieza[2] - c < 0.1, 'el respaldo, contra el muro que da hacia el living');
  // De la puerta a la ventana, en línea recta, solo cruza el escritorio, que deja 40 cm o más, y se camina por 1,10 m.
  assert.ok(a >= puerta.a, 'la cama queda fuera de la línea de la puerta'); assert.ok(a - pieza[0] >= 1.1 && a - mesa[2] >= 0.5, 'paso a los pies de la cama');
  assert.ok(ventana.a > puerta.de && ventana.de < puerta.a, 'al abrir se ve la ventana'); assert.ok(pieza[3] - d >= 1.5, 'la cama no va bajo la ventana'); assert.ok(b - uno(l, 'closet')[3] >= 0.95, 'espacio para abrir el clóset');
  const hoja = [puerta.de, 4.54, puerta.a, 4.54 + puerta.a - puerta.de], salida = [ventana.hoja.de, 8.2, ventana.hoja.a, 8.9];
  for (const q of l) assert.ok(!seTopan(q.rect, hoja) && !seTopan(q.rect, salida), `${q.tipo} topa con la puerta o tapa la salida`);
});

test('V32: el estudio aprovecha las esquinas y la cama tiene el respaldo hacia el pasillo', () => {
  const l = suyos('estudio'), [a, b, c, d] = en32('estudio'), mesa = uno(l, 'escritorio'), cama = l.find((q) => q.tipo === 'divan'), puerta = vano32('pasillo-cerro', 'Estudio');
  assert.ok(c - a - (mesa[2] - mesa[0]) < 0.1, 'escritorio de muro a muro'); assert.ok(cama.espalda === 'S' && d - cama.rect[3] < 0.1 && cama.rect[2] - cama.rect[0] >= 1.95);
  assert.ok(cama.rect[1] - mesa[3] >= 1.3, 'espacio entre la cama y el escritorio');
  const ancho = puerta.a - puerta.de; for (const q of l) assert.ok(!seTopan(q.rect, [puerta.de, d - ancho, puerta.a, d]), `${q.tipo} topa con la puerta`);
  const closets = (m, id) => m.muebles.filter((q) => q.tipo === 'closet' && q.rect[0] >= a && q.rect[2] <= c && q.rect[3] <= d).reduce((s, q) => s + Math.max(q.rect[2] - q.rect[0], q.rect[3] - q.rect[1]), 0);
  assert.ok(closets(v32) > closets(leer('v31.json')), 'guarda más que antes');
});

test('V32: cocina en L con ventana al quincho y recibidor abierto en la entrada', () => {
  const [, ala] = v32.muebles.filter((q) => q.tipo === 'meson' && q.rect[0] > 12.8), v = vano32('autos', 'Cocina, al quincho'), entrada = vano32('autos', 'Entrada');
  assert.ok(!v32.muebles.some((q) => q.tipo === 'despensa' || q.nombre === 'Abrigos'));
  assert.ok(v.de >= ala.rect[1] && v.a <= ala.rect[3] && v.ante >= 1 && !v.abre && !v.hoja, 'fija y sobre el mesón'); assert.ok(v32.quincho.fuego[0] - 19.1 >= 2.5, 'lejos del fuego');
  // Andrés: ventanas menos altas, para dejar muro de trabajo sobre el mesón.
  for (const w of [v, vano32('norte', 'Cocina')]) { cerca(w.ante - 0.9, 0.5, 'muro sobre el mesón'); cerca(w.ante, 0.9 + v32.interior.salpicadero, 'la cerámica termina donde parte la ventana'); assert.ok(!w.hoja || w.hoja.ante === w.ante); }
  assert.ok(ala.rect[0] - v32.muebles.find((q) => q.tipo === 'isla').rect[2] >= 1.2, 'paso entre la isla y el ala');
  // Desde la puerta se alcanzan los percheros, y se pasa a la cocina y al pasillo sin topar.
  const adentro = v32.muebles.filter((q) => !q.fuera && !q.sobre && q.tipo !== 'auto').map((q) => q.rect), ancho = entrada.a - entrada.de, muro = [17.3, 2.96, 19, 3.08];
  for (const q of adentro) assert.ok(!seTopan(q, [18.9 - ancho, entrada.de, 18.9, entrada.a]), `la puerta topa con ${q}`);
  const libre = (x, y) => Math.min(...[...adentro, muro].map((q) => Math.hypot(Math.max(0, q[0] - x, x - q[2]), Math.max(0, q[1] - y, y - q[3]))));
  for (const [x, y] of [[18, 4.3], [16.8, 4], [16.8, 3], [17.25, 2], [14.5, 4], [11.5, 3.9]]) assert.ok(libre(x, y) >= 0.45, `paso angosto en ${x}, ${y}: ${libre(x, y).toFixed(2)}`);
  assert.equal(entrada.bisagra, 'a', 'la hoja gira hacia el living y no tapa los percheros');
  // La cerámica rodea la ventana nueva y llega a la esquina.
  const c = ceramicas(v32).filter((q) => q.x0 > 12 && q.z0 >= 0.9); assert.ok(c.some((q) => q.y1 < 0.2 && q.x1 > 18.88) && c.some((q) => q.x1 > 18.88 && q.y0 < 0.11));
  for (const q of c.filter((x) => x.x0 > 18.8)) assert.ok(q.y1 <= v.de + 1e-6 || q.y0 >= v.a - 1e-6 || q.z1 <= v.ante + 1e-6, 'tapa la ventana al quincho');
});

test('V32: tina de 1,80 m, ventana sobre el espejo y más luz en los dos baños', () => {
  const tina = v32.muebles.find((q) => q.tipo === 'tina').rect, espejo = v32.muebles.find((q) => q.tipo === 'vanitorio' && q.espejo), v = vano32('costado', 'Baño suite, sobre el espejo');
  cerca(tina[2] - tina[0], 1.8, 'largo de la tina'); assert.ok(v.de >= espejo.rect[1] - 0.01 && v.a <= espejo.rect[3] + 0.01 && v.ante - espejo.espejo[1] >= 0.1 && espejo.espejo[1] >= 1.75, 'la ventana va sobre el espejo sin tocarlo');
  const dos = suyos('bano-2'); assert.ok(dos.some((q) => q.tipo === 'ducha' && q.puerta) && !dos.some((q) => q.tipo === 'tina'), 'baño 2 con shower door y sin tina');
  const s = sol(momento(2027, 6, 21, 13)), c = claridad(s.alto), luz = (m, id) => { const r = repartir({ m, dir: haciaElSol(s), solLux: c.sol, cieloLux: c.cielo, rayos: 0.25 }); return r.media[r.cajas.findIndex((q) => q.id === id)]; }, v31 = leer('v31.json');
  for (const [id, veces] of [['bano-suite', 1.6], ['bano-2', 2]]) assert.ok(luz(v32, id) > veces * luz(v31, id), `${id}: ${luz(v31, id).toFixed(0)} → ${luz(v32, id).toFixed(0)} lux`);
});

test('V32: lo que Andrés no pidió cambiar sigue igual', () => {
  const v31 = leer('v31.json'), logia = (m) => m.muebles.filter(({ rect: [a, b, c, d] }) => a >= 9.8 && c <= 12.7 && d <= 3.1);
  for (const k of ['huella', 'cuerpos', 'vigas', 'alturas', 'cieloRaso', 'cieloInclinado', 'techoAutos', 'quincho', 'divisor', 'claro', 'arboles', 'fachadas', 'exterior']) assert.deepEqual(v32[k], v31[k], k);
  assert.deepEqual(v32.recintos.map((r) => r.rects), v31.recintos.map((r) => r.rects)); assert.deepEqual(logia(v32), logia(v31), 'la logia');
  const vidrio = (m) => m.muros.filter((w) => w.id === 'norte').flatMap((w) => w.vanos).filter((v) => v.recinto !== 'Baño 2' && v.recinto !== 'Cocina'); assert.deepEqual(vidrio(v32), vidrio(v31));
  assert.ok(!v32.muros.filter((w) => w.ext === 'S').flatMap((w) => w.vanos).some((v) => esAlta(v) && /Alicia|3/.test(v.recinto)), 'las ventanas altas de las piezas no están decididas');
});

/* ---------- V33: el dormitorio de Alicia crece y el 3 se achica ---------- */
test('V33: Alicia gana lugar para jugar y el dormitorio 3 sigue funcionando', () => {
  const v33 = leer('v33.json'), pieza = (m, id) => m.recintos.find((r) => r.id === id).rects[0], area = ([a, b, c, d]) => (c - a) * (d - b), en = (id) => { const [a, b, c, d] = pieza(v33, id); return v33.muebles.filter(({ rect: [e, f, g, h] }) => e >= a && f >= b && g <= c && h <= d); };
  const vano = (id, recinto) => v33.muros.find((w) => w.id === id).vanos.find((v) => v.recinto === recinto), A = pieza(v33, 'dorm-2'), T = pieza(v33, 'dorm-3'), suyos = en('dorm-2'), otros = en('dorm-3'), de = (l, tipo) => l.find((q) => q.tipo === tipo).rect;
  assert.ok(area(A) > 1.15 * area(pieza(v32, 'dorm-2')) && area(A) > area(T) + 4); cerca(area(A) + area(T), area(pieza(v32, 'dorm-2')) + area(pieza(v32, 'dorm-3')), 'solo se corre el muro entre los dos');
  // Alicia: cama con respaldo al living, fuera de la línea de la puerta, y piso libre para jugar frente a la ventana.
  const cama = de(suyos, 'cama'), puerta = vano('pasillo-frente', 'Dormitorio Alicia'), ventana = vano('frente', 'Dormitorio Alicia'), juegos = de(suyos, 'alfombra'), repisa = de(suyos, 'juguetero');
  cerca(cama[2] - cama[0], 2, 'largo de la cama'); cerca(cama[3] - cama[1], 1.05, 'ancho de la cama'); assert.ok(A[2] - cama[2] < 0.1 && cama[0] >= puerta.a + 0.6, 'la cama queda fuera de la línea de la puerta');
  assert.ok(cama[0] - repisa[2] >= 1.2, 'paso entre la repisa y la cama'); assert.ok(area(juegos) > 2 && juegos[3] <= A[3]); cerca(cajas(suyos.find((q) => q.tipo === 'juguetero'))[0].z1, 0.75, 'repisa a la altura de Alicia');
  // Dormitorio 3: cama de dos plazas con 60 cm a los pies.
  const doble = de(otros, 'cama'); assert.ok(T[2] - doble[2] >= 0.595 && doble[1] - de(otros, 'closet')[3] >= 0.85 && T[3] - doble[3] >= 1.2);
  // En los dos: la puerta abre sin topar, la salida queda despejada y la ventana cabe entre los muros.
  for (const [l, r, nombre] of [[suyos, A, 'Dormitorio Alicia'], [otros, T, 'Dormitorio 3']]) {
    const p = vano('pasillo-frente', nombre), v = vano('frente', nombre); assert.ok(v.de - r[0] >= 0.35 && r[2] - v.a >= 0.35, `ventana de ${nombre}`); assert.ok(v.hoja.a - v.hoja.de >= 0.69);
    for (const q of l.filter((x) => x.tipo !== 'alfombra')) assert.ok(!seTopan(q.rect, [p.de, r[1], p.a, r[1] + p.a - p.de]) && !seTopan(q.rect, [v.hoja.de, 8.1, v.hoja.a, 8.9]), `${nombre}: ${q.tipo}`);
  }
  for (const k of ['huella', 'cuerpos', 'vigas', 'alturas', 'techoAutos', 'quincho', 'interior', 'exterior']) assert.deepEqual(v33[k], v32[k], k);
  const fuera = (m) => m.muebles.filter(({ rect: [a, b, c, d] }) => !(a >= 4.2 && c <= 10.8 && b >= 4.5 && d <= 9)); assert.deepEqual(fuera(v33), fuera(v32), 'el resto de la casa queda igual');
});

/* ---------- V34: clósets en obra ---------- */
test('V34: los clósets son parte de los muros, de piso a cielo, y guardan más que antes', () => {
  const v33 = leer('v33.json'), v34 = leer('v34.json'), closets = (m) => m.muebles.filter((q) => q.tipo === 'closet'), muros = v34.muros.map((w) => { const t = tramo(w), e = t.esp / 2; return t.h ? [t.ini - e, t.fijo - e, t.fin + e, t.fijo + e] : [t.fijo - e, t.ini - e, t.fijo + e, t.fin + e]; });
  assert.equal(closets(v34).length, 4);
  for (const q of closets(v34)) {
    const [a, b, c, d] = q.rect, [caja] = cajas(q), x = q.espalda === 'N'; assert.ok(q.obra); cerca(caja.z1, v34.alturas.cielo, 'llega al cielo');
    // Por atrás y por los dos costados toca un muro: no queda ningún lado a la vista.
    const toca = ([e, f, g, h]) => muros.some(([i, j, k, l]) => i <= e + 0.011 && k >= g - 0.011 && j <= f + 0.011 && l >= h - 0.011);
    const lados = x ? [[a, b, c, b], [a, b, a, d], [c, b, c, d]] : [[a, b, a, d], [a, b, c, b], [a, d, c, d]]; lados.forEach((l, i) => assert.ok(toca(l), `clóset ${q.rect}: lado ${i} a la vista`));
  }
  const volumen = (m) => closets(m).reduce((s, q) => { const l = [q.rect[2] - q.rect[0], q.rect[3] - q.rect[1]]; return s + Math.max(...l) * cajas(q)[0].z1; }, 0); assert.ok(volumen(v34) > 1.08 * volumen(v33), `${volumen(v33).toFixed(1)} → ${volumen(v34).toFixed(1)}`);
  // Los muros nuevos no tapan marcos de puertas ni muebles.
  const nuevos = v34.muros.filter((w) => /^closet-/.test(w.id)); assert.equal(nuevos.length, 5);
  for (const v of v34.muros.find((w) => w.id === 'pasillo-frente').vanos) for (const w of nuevos.filter((n) => n.de[1] === 4.48)) assert.ok(w.de[0] - w.esp / 2 >= v.a + 0.07 || w.de[0] + w.esp / 2 <= v.de - 0.07, `${w.id} topa con el marco de ${v.recinto}`);
  for (const w of nuevos) { const r = muros[v34.muros.indexOf(w)]; for (const q of v34.muebles) assert.ok(!(Math.min(q.rect[2], r[2]) - Math.max(q.rect[0], r[0]) > 0.041 && Math.min(q.rect[3], r[3]) - Math.max(q.rect[1], r[1]) > 0.005), `${w.id} choca con ${q.tipo}`); }
  const otros = (m) => m.muebles.filter((q) => q.tipo !== 'closet'); assert.deepEqual(otros(v34), otros(v33), 'lo demás no se mueve');
});

test('V35: el estudio queda sin clóset y con el piso libre; lo demás es la V34', () => {
  const v34 = leer('v34.json'), v35 = leer('v35.json'), [a, b, c, d] = v35.recintos.find((r) => r.id === 'estudio').rects[0], en = ({ rect: [e, f, g, h] }) => e >= a - 0.01 && f >= b && g <= c && h <= d;
  assert.deepEqual(v35.muebles.filter(en).map((q) => q.tipo).sort(), ['divan', 'escritorio', 'silla']); assert.ok(!v35.muros.some((w) => /^closet-estudio/.test(w.id)));
  const mesa = v35.muebles.find((q) => en(q) && q.tipo === 'escritorio').rect, cama = v35.muebles.find((q) => q.tipo === 'divan').rect; assert.ok(cama[1] - mesa[3] >= 1.3, 'piso libre de lado a lado');
  assert.deepEqual(v35.muebles, v34.muebles.filter((q) => !(q.tipo === 'closet' && en(q)))); assert.deepEqual(v35.muros, v34.muros.filter((w) => !/^closet-estudio/.test(w.id)));
});

test('V36: cama de 200 × 200 con un velador de 50 × 40 a cada lado, y se pasa bien alrededor', () => {
  const v35 = leer('v35.json'), v36 = leer('v36.json'), [a, b, c, d] = v36.recintos.find((r) => r.id === 'dorm-1').rects[0], en = ({ rect: [e, f, g, h] }) => e >= a - 0.01 && f >= b && g <= c + 0.01 && h <= d;
  const suyos = v36.muebles.filter(en), cama = suyos.find((q) => q.tipo === 'cama').rect, tv = suyos.find((q) => q.tipo === 'tv').rect, [v1, v2] = suyos.filter((q) => q.tipo === 'velador').map((q) => q.rect);
  cerca(cama[2] - cama[0] - 0.05, 2, 'largo del colchón, sin el respaldo'); cerca(cama[3] - cama[1], 2, 'ancho del colchón');
  for (const v of [v1, v2]) { cerca(v[3] - v[1], 0.5, 'ancho del velador'); cerca(v[2] - v[0], 0.4, 'fondo del velador'); cerca(v[2], c, 'contra el muro'); }
  cerca((cama[1] + cama[3]) / 2, (tv[1] + tv[3]) / 2, 'frente a la TV'); assert.ok(v1[3] <= cama[1] && v2[1] >= cama[3], 'uno a cada lado');
  assert.ok(cama[1] - b >= 1.1 && d - cama[3] >= 1.1, 'paso a los lados'); assert.ok(v1[1] - b >= 0.6 && d - v2[3] >= 0.6, 'entre velador y muro'); assert.ok(cama[0] - tv[2] >= 1.8, 'a los pies');
  assert.deepEqual(v36.muros, v35.muros); assert.deepEqual(v36.muebles.filter((q) => !en(q)), v35.muebles.filter((q) => !en(q)), 'lo demás no se mueve');
});

test('V37: en el baño 2 el WC y el lavamanos van en la misma pared y el otro lado queda libre', () => {
  const v36 = leer('v36.json'), v37 = leer('v37.json'), [a, b, c, d] = v37.recintos.find((r) => r.id === 'bano-2').rects[0], en = ({ rect: [e, f, g, h] }) => e >= a && f >= b && g <= c && h <= d;
  const suyos = v37.muebles.filter(en), de = (t) => suyos.find((q) => q.tipo === t), wc = de('wc').rect, lava = de('vanitorio').rect, ducha = de('ducha').rect, eje = (wc[1] + wc[3]) / 2;
  assert.deepEqual([de('wc').espalda, de('vanitorio').espalda], ['O', 'O']); assert.ok(wc[0] - a <= 0.05 && lava[0] - a <= 0.05 && ducha[0] - a <= 0.05, 'los tres contra el mismo muro');
  assert.ok(eje - ducha[3] >= 0.4 - 1e-9 && lava[1] - eje >= 0.4, 'espacio a los lados del WC'); cerca(lava[3] - lava[1], 1.08, 'el mueble no se achica'); assert.ok(c - Math.max(wc[2], lava[2]) >= 1.4, 'paso libre');
  // La corredera abierta queda por dentro, contra el muro del pasillo: no topa con el mueble, y el vano da al lado libre.
  const w = v37.muros.find((x) => x.id === 'pasillo-cerro'), puerta = w.vanos.find((v) => v.recinto === 'Baño 2'); assert.ok(w.de[1] - w.esp / 2 - 0.05 - lava[3] >= 0.05, 'la hoja corre libre'); assert.ok(puerta.de >= Math.max(wc[2], lava[2]) + 0.3, 'se entra derecho');
  assert.deepEqual(v37.muros, v36.muros); assert.deepEqual(v37.muebles.filter((q) => !en(q)), v36.muebles.filter((q) => !en(q)), 'lo demás no se mueve');
});

test('V38: baño de visitas con la puerta al hall, y la logia conserva sus dos puertas, el mesón y los equipos', () => {
  const v37 = leer('v37.json'), v38 = leer('v38.json'), rec = (m, id) => m.recintos.find((r) => r.id === id), m2 = (r) => r.rects.reduce((s, [a, b, c, d]) => s + (c - a) * (d - b), 0), muro = (id) => v38.muros.find((w) => w.id === id);
  const [a, b, c, d] = rec(v38, 'visitas').rects[0], de = (t) => v38.muebles.find((q) => q.tipo === t && q.rect[0] >= a && q.rect[1] >= b && q.rect[2] <= c && q.rect[3] <= d), wc = de('wc').rect, lava = de('lavamanos').rect, eje = (wc[1] + wc[3]) / 2;
  assert.ok(eje - b >= 0.4 && d - eje >= 0.4 && wc[0] - lava[2] >= 0.55 - 1e-9, 'espacio para usar los dos');
  // La puerta va en el muro del hall y antes del pasillo: nadie entra a la zona privada para usarlo. Da al espacio entre los dos artefactos.
  const w = muro('t-logia-hall'), p = w.vanos.find((v) => v.recinto === 'Baño de visitas'); assert.ok(p.de >= rec(v38, 'pasillo').rects[0][2] + 0.4, 'fuera del pasillo'); assert.ok(p.a - p.de >= 0.7 - 1e-9 && p.a <= wc[0], 'se entra derecho');
  assert.ok(p.cara === 1 && p.guarda[1] <= w.a[0], 'la hoja corre por el hall y cabe en el muro');
  assert.ok(m2(rec(v37, 'logia')) - m2(rec(v38, 'logia')) < 1.75, 'le quita lo mínimo a la logia');
  const enLogia = (m, t) => m.muebles.find((q) => q.tipo === t && rec(m, 'logia').rects.some(([e, f, g, h]) => q.rect[0] >= e && q.rect[1] >= f && q.rect[2] <= g && q.rect[3] <= h)); assert.ok(enLogia(v38, 'torre') && enLogia(v38, 'congelador'));
  assert.deepEqual(enLogia(v38, 'meson'), enLogia(v37, 'meson')); assert.ok(muro('t-visitas-logia').de[1] - 0.06 - enLogia(v38, 'meson').rect[3] >= 1.3, 'paso de la cocina al cerro');
  const coc = muro('t-logia-cocina').vanos[0], refri = v38.muebles.find((q) => q.tipo === 'refrigerador').rect; assert.ok(coc.cara === 1 && coc.guarda[0] >= refri[3] + 0.3, 'la hoja de la cocina no topa con el refrigerador'); cerca(coc.a - coc.de, 1.04, 'la puerta no se achica');
  const quedan = (m) => m.muebles.filter((q) => !['lavadora', 'torre', 'congelador', 'lavamanos'].includes(q.tipo) && q !== de('wc')); assert.deepEqual(quedan(v38), quedan(v37), 'lo demás no se mueve'); assert.deepEqual(v38.muros.filter((x) => x.ext), v37.muros.filter((x) => x.ext), 'ninguna fachada cambia');
});

test('V39: los tres baños van con pared lisa, sin tabla, y la planta no cambia', () => {
  const v38 = leer('v38.json'), v39 = leer('v39.json'), banos = v39.recintos.filter((r) => /^Baño/.test(r.nombre)); assert.deepEqual(banos.map((r) => r.id).sort(), [...v39.interior.lisos].sort(), 'todos los baños');
  const l = lisos(v39); assert.equal(lisos(v38).length, 0);
  // Cada baño queda forrado por sus cuatro lados, de piso a cielo, y ningún paño tapa una ventana o una puerta.
  for (const r of banos) { const [e, f, g, h] = r.rects[0], suyos = l.filter((q) => q.x0 >= e - 1e-6 && q.y0 >= f - 1e-6 && q.x1 <= g + 1e-6 && q.y1 <= h + 1e-6); for (const [x, y] of [[e, null], [g, null], [null, f], [null, h]]) assert.ok(suyos.some((q) => (x === null || q.x0 === x || q.x1 === x) && (y === null || q.y0 === y || q.y1 === y) && q.z1 === 2.55), r.nombre); }
  for (const w of v39.muros) for (const v of w.vanos) for (const q of l) { const enX = w.de[1] === w.a[1], [u0, u1, n] = enX ? [q.x0, q.x1, (q.y0 + q.y1) / 2] : [q.y0, q.y1, (q.x0 + q.x1) / 2]; if (Math.abs(Math.abs(n - (enX ? w.de[1] : w.de[0])) - w.esp / 2) > 0.02 || (enX ? q.y1 - q.y0 : q.x1 - q.x0) > 0.01) continue; assert.ok(!(Math.min(u1, v.a) - Math.max(u0, v.de) > 0.01 && Math.min(q.z1, v.dintel) - Math.max(q.z0, v.ante ?? 0) > 0.01), `${w.id} tapado`); }
  cerca(v39.interior.tabla, 0.108, 'la tabla deja 108 mm a la vista'); for (const k of ['muros', 'recintos', 'muebles']) assert.deepEqual(v39[k], v38[k], k);
});

test('V40: las puertas de la logia y del baño de visitas se esconden en la pared y abren hacia adentro', () => {
  const v39 = leer('v39.json'), v40 = leer('v40.json'), muro = (m, id) => m.muros.find((w) => w.id === id), rec = (m, id) => m.recintos.find((r) => r.id === id).rects, bano = muro(v40, 't-logia-hall').vanos[0], logia = muro(v40, 't-logia-cocina').vanos[0];
  for (const p of [bano, logia]) {
    assert.ok(p.tipo === 'puerta' && p.oculta && p.cara === 1 && p.giro === -p.cara, 'a ras del lado que se ve y abre hacia el otro: ni bisagras ni canto a la vista');
    const filas = p.dintel / v40.interior.tabla; cerca(filas, Math.round(filas), 'la junta de arriba cae entre dos tablas');
  }
  // Baño: la hoja cuelga 8 cm adentro del muro y al girar no toca el lavamanos ni el WC; el hall queda libre.
  const [a, b, c, d] = rec(v40, 'visitas')[0], eje = [bano.a, d + 0.08], radio = bano.a - bano.de, dentro = v40.muebles.filter((q) => ['wc', 'lavamanos'].includes(q.tipo) && q.rect[0] >= a && q.rect[1] >= b && q.rect[2] <= c && q.rect[3] <= d);
  assert.equal(dentro.length, 2); assert.equal(bano.bisagra, 'a', 'se apoya en el muro de la cocina');
  for (const q of dentro) { const [e, f, g, h] = q.rect, lejos = Math.hypot(Math.max(e - eje[0], 0, eje[0] - g), Math.max(f - eje[1], 0, eje[1] - h)); assert.ok(lejos >= radio + 0.08, `${q.tipo} queda a ${lejos.toFixed(2)} m de la bisagra`); }
  const wc = dentro.find((q) => q.tipo === 'wc').rect, lava = dentro.find((q) => q.tipo === 'lavamanos').rect, centro = (wc[1] + wc[3]) / 2; assert.ok(centro - b >= 0.4 && d - centro >= 0.4, 'espacio a los lados del WC'); assert.ok(d - lava[3] >= 0.6, 'espacio para usar el lavamanos'); assert.ok(wc[0] - a < 0.05 && c - wc[2] >= 0.6, 'el WC va contra la logia, con lugar al frente');
  // Logia: la hoja abierta queda junto al muro del baño, sin topar el mesón, y la puerta no se achica.
  const suelo = rec(v40, 'logia')[0], meson = v40.muebles.find((q) => q.tipo === 'meson' && q.rect[2] <= suelo[2]).rect; cerca(logia.a - logia.de, 1.04, 'ancho'); assert.ok(logia.bisagra === 'a' && logia.a <= suelo[3] && logia.de >= meson[3] + 0.1, 'gira libre'); assert.ok(suelo[3] - meson[3] >= 1.2, 'paso de la cocina al cerro');
  const m2 = (m) => rec(m, 'logia').reduce((s, [e, f, g, h]) => s + (g - e) * (h - f), 0); assert.ok(m2(v39) - m2(v40) < 0.2, 'le quita lo mínimo a la logia');
  const quedan = (m) => m.muebles.filter((q) => !(q.rect[0] >= 11.2 && q.rect[2] <= 12.66 && q.rect[1] > 2)); assert.deepEqual(quedan(v40), quedan(v39), 'lo demás no se mueve'); assert.deepEqual(v40.muros.filter((w) => w.ext), v39.muros.filter((w) => w.ext));
});

test('La ficha de la casa está al día con la última versión y cuadra', () => {
  const n = leer(`${ultima()}.json`), texto = readFileSync(new URL('../docs/ficha.md', import.meta.url), 'utf8');
  assert.equal(texto, ficha(n), 'correr: node herramientas/ficha.mjs');
  // El vidrio repartido por recinto suma lo mismo que la lista de ventanas.
  const num = (s) => Number(s.replace(',', '.')) || 0, filas = (titulo) => texto.split(`## ${titulo}`)[1].split('\n## ')[0].split('\n').filter((l) => /^\| /.test(l)).slice(1).map((l) => l.split('|').map((c) => c.trim()));
  const porRecinto = filas('Recintos').reduce((s, f) => s + num(f[4]), 0), lista = filas('Ventanas').reduce((s, f) => s + num(f[7]), 0);
  assert.ok(Math.abs(porRecinto - lista) < 0.06, `${porRecinto} contra ${lista}`);
});

/* ---------- V41: estufa a pellet entre dos ventanas, comedor y living cambiados, vidrio sin marco y baños enteros con cerámica ---------- */
test('V41: dos ventanas y dos vidrios altos del mismo ancho, con la estufa en el muro del medio', () => {
  const v41 = leer('v41.json'), v40 = leer('v40.json'), f = v41.muros.find((w) => w.id === 'frente').vanos.filter((v) => v.de > 11), bajas = f.filter((v) => !esAlta(v)), altas = f.filter(esAlta);
  assert.deepEqual(bajas.map((v) => [v.de, v.a]), altas.map((v) => [v.de, v.a])); assert.equal(bajas.length, 2); assert.ok(Math.abs(bajas[0].a - bajas[0].de - (bajas[1].a - bajas[1].de)) < 1e-9);
  const e = v41.muebles.find((q) => q.tipo === 'estufa'), medio = (bajas[0].a + bajas[1].de) / 2; assert.ok(Math.abs((e.rect[0] + e.rect[2]) / 2 - medio) < 0.01 && Math.abs(e.ducto.en[0] - medio) < 0.01, 'centrada');
  assert.ok(e.rect[0] - bajas[0].a >= 0.3 && bajas[1].de - e.rect[2] >= 0.3, 'lejos de la madera de las ventanas'); assert.ok(8.9 - e.rect[3] >= 0.3 && 8.9 - e.ducto.en[1] - 0.04 >= 0.2 - 1e-9, 'lejos de la tabla del muro');
  // Las hojas que ventilan son las mismas de la V40.
  const abre = (m) => m.muros.flatMap((w) => w.vanos).filter((v) => v.hoja).reduce((s, v) => s + (v.hoja.a - v.hoja.de) * (v.dintel - v.hoja.ante), 0); assert.ok(Math.abs(abre(v41) - abre(v40)) < 1e-6);
  // El ducto pasa entre dos vigas y termina 60 cm sobre lo más alto del techo.
  assert.ok(v41.vigas.tramos.every(([x]) => Math.abs(x - e.ducto.en[0]) - v41.vigas.ancho / 2 > 0.4)); assert.ok(e.ducto.alto - Math.max(altoTecho(v41, 0), altoTecho(v41, 9)) >= 0.595);
});

test('V41: nada estorba frente a la estufa y se pasa entre los muebles', () => {
  const v41 = leer('v41.json'), e = v41.muebles.find((q) => q.tipo === 'estufa').rect, comun = v41.recintos.find((r) => r.id === 'comun').rects[1], otros = v41.muebles.filter((q) => !q.fuera && !['estufa', 'tv'].includes(q.tipo) && q.rect[0] > comun[0] && q.rect[1] > 4.5);
  const separa = ([a, b, c, d], [f, g, h, i]) => Math.hypot(Math.max(f - c, 0, a - h), Math.max(g - d, 0, b - i)), frente = [e[0], e[1] - 1.5, e[2], e[1]];
  assert.ok(otros.length > 8); for (const q of otros) { assert.ok(separa(frente, q.rect) > 0.03, `${q.tipo} frente a la estufa`); assert.ok(separa(e, q.rect) >= 0.8, `${q.tipo} a ${separa(e, q.rect).toFixed(2)} m de la estufa`); }
  const sofa = v41.muebles.filter((q) => q.tipo === 'sofa'), silla = Math.min(...v41.muebles.filter((q) => q.tipo === 'silla' && !q.fuera && q.rect[0] > 14).map((q) => q.rect[0]));
  assert.ok(Math.min(...sofa.map((q) => q.rect[0])) - comun[0] >= 0.9, 'entre la TV y el sofá'); assert.ok(silla - Math.max(...sofa.map((q) => q.rect[2])) >= 1.2, 'entre el sofá y el comedor');
});

test('V41: el comedor queda lejos del baño de visitas, la TV frente al sofá y el árbol en la ventana', () => {
  const v41 = leer('v41.json'), p = v41.muros.find((w) => w.id === 't-logia-hall').vanos[0], puerta = [(p.de + p.a) / 2, 3.16], medio = (q) => [(q.rect[0] + q.rect[2]) / 2, (q.rect[1] + q.rect[3]) / 2], lejos = (q) => Math.hypot(medio(q)[0] - puerta[0], medio(q)[1] - puerta[1]);
  const mesa = v41.muebles.find((q) => q.tipo === 'mesa' && !q.fuera), [sofa] = v41.muebles.filter((q) => q.tipo === 'sofa'), tv = v41.muebles.find((q) => q.tipo === 'tv' && q.rect[0] > 10); assert.ok(lejos(mesa) > lejos(sofa) + 1.5);
  assert.equal(sofa.espalda, 'E'); assert.ok(tv.rect[2] < sofa.rect[0] && Math.abs(medio(tv)[1] - medio(sofa)[1]) < 0.35, 'al frente'); const ojos = sofa.rect[0] + 0.45 - tv.rect[2]; assert.ok(ojos > 2.4 && ojos < 3.2, `a ${ojos.toFixed(2)} m`);
  assert.equal(v41.muros.find((w) => w.id === 't-d3-living').vanos.length, 0, 'muro entero');
  const [ax, ay] = v41.arboles.find((a) => !a.choca).en, vidrios = v41.muros.find((w) => w.id === 'frente').vanos;
  for (const [que, x, y] of [['cabecera de la mesa', 16.7, 5.2], ['isla', 15.2, 3.1], ['entrada', 17.9, 4.3], ['hall', 14, 4]]) { const l = x + ((ax - x) * (9 - y)) / (ay - y); assert.ok(vidrios.some((v) => l > v.de && l < v.a), `desde ${que} el árbol queda tras el muro (${l.toFixed(2)})`); }
});

test('V41: los tres baños van con cerámica de piso a cielo por las cuatro paredes', () => {
  const v41 = leer('v41.json'), c = ceramicas(v41); assert.equal(lisos(v41).length, 0); assert.equal(v41.interior.lisos.length, 3);
  for (const r of v41.recintos.filter((q) => v41.interior.lisos.includes(q.id))) {
    const [[a, b, d, e]] = r.rects, suya = c.filter((q) => q.x0 >= a - 0.001 && q.x1 <= d + 0.001 && q.y0 >= b - 0.001 && q.y1 <= e + 0.001);
    for (const [lado, l] of [['N', suya.filter((q) => q.y0 < b + 0.001 && q.x1 - q.x0 > 0.02)], ['S', suya.filter((q) => q.y1 > e - 0.001 && q.x1 - q.x0 > 0.02)], ['O', suya.filter((q) => q.x0 < a + 0.001 && q.y1 - q.y0 > 0.02)], ['E', suya.filter((q) => q.x1 > d - 0.001 && q.y1 - q.y0 > 0.02)]]) {
      assert.ok(l.length && Math.max(...l.map((q) => q.z1)) === v41.alturas.cielo && Math.min(...l.map((q) => q.z0)) === 0, `${r.nombre}, lado ${lado}`);
    }
  }
});

test('V41: el refrigerador va en la esquina de la terraza, lejos de la puerta de la logia y sin tapar la ventana', () => {
  const v41 = leer('v41.json'), v40 = leer('v40.json'), q = v41.muebles.find((x) => x.tipo === 'refrigerador').rect, v = v41.muros.find((w) => w.id === 'autos').vanos.find((x) => x.recinto === 'Cocina, al quincho');
  const [, cerro, ala] = v41.muebles.filter((x) => x.tipo === 'meson').map((x) => x.rect), largo = (m) => m.muebles.filter((x) => x.tipo === 'meson' && x.rect[0] > 12.8).reduce((s, { rect: [a, b, c, d] }) => s + Math.max(c - a, d - b), 0);
  assert.ok(18.9 - q[2] < 0.06 && 2.96 - q[3] >= 0.099 && 2.96 - q[3] < 0.15, 'en la esquina, con lugar para abrir'); assert.ok(q[0] - 12.78 > 5, 'lejos de la puerta de la logia');
  assert.ok(v.a <= q[1] - 0.05 && v.de >= ala[1] && v.a <= ala[3], 'la ventana sobre el mesón y no tras el refrigerador'); assert.ok(v.a < 2.8 && v.a - v.de >= 1.7 - 1e-9, 'corrida hacia el cerro');
  assert.ok(q[1] - ala[3] < 0.06 && ala[1] === cerro[1], 'mesón corrido hasta el refrigerador'); assert.ok(largo(v41) > largo(v40) - 0.1, 'no se pierde mesón');
  const isla = v41.muebles.find((x) => x.tipo === 'isla').rect; assert.ok(q[0] - isla[2] >= 1.2, 'paso frente al refrigerador');
});

test('V41: mueble aéreo a la izquierda de la ventana de la ladera, alineado con ella y sin tapar nada', () => {
  const v41 = leer('v41.json'), q = v41.muebles.find((x) => x.tipo === 'aereo'), v = v41.muros.find((w) => w.id === 'norte').vanos.find((x) => x.recinto === 'Cocina'), p = v41.muros.find((w) => w.id === 't-logia-cocina').vanos[0], meson = v41.muebles.find((x) => x.tipo === 'meson' && x.rect[0] === 12.82).rect;
  assert.ok(q.rect[2] < v.de && v.de - q.rect[2] >= 0.08, 'a la izquierda, sin tocar el vidrio'); assert.deepEqual([q.base, q.alto], [v.ante, v.dintel]); assert.ok(Math.abs(q.base - 0.9 - v41.interior.salpicadero) < 1e-9, 'parte donde termina la cerámica');
  assert.ok(q.rect[3] < p.de - 0.3, 'lejos de la puerta de la logia'); assert.ok(meson[3] - q.rect[3] >= 0.35, 'más corto que el mesón, para no topar con la cabeza');
  const fuego = v41.muebles.find((x) => x.tipo === 'encimera').rect; assert.ok(fuego[0] - q.rect[2] > 1.5, 'lejos del fuego'); assert.ok(altoTecho(v41, 0.1) - v41.cieloRaso.bajo - q.alto > 0.15, 'cabe bajo el cielo');
});
