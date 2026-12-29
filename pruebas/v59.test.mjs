// V59 (Andrés, 28-dic: «Dibujala como la opción definitiva»): fierro en el living comedor y Metalcon en el resto, dentro de la misma casa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { altoCielo, altoTecho, altoVano, bajoViga, acero, tirantes, tramo } from '../publico/geometria.js';
import { corte, estructura, fachada, planta } from '../publico/dibujo.js';
import { gruposDe, piezasEstructura } from '../publico/estructura.js';
import { murosMetalcon, resisten } from '../publico/metalcon.js';
import { loQueLleva } from '../publico/materiales.js';
import { lista, medidas } from '../docs/materiales/cantidades.mjs';

const leer = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url)));
const m = leer('modelo/v59.json'), v58 = leer('modelo/v58.json'), e = m.estructura, Q = e.metalcon, P = e.perfiles, piezas = piezasEstructura(m), del = (g) => piezas.filter((p) => p.grupo === g), muros = murosMetalcon(m), junta = (a, b) => Math.abs(a - b) < 1e-6;
const topan = (p, q) => Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > 1e-6 && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > 1e-6, pilares = e.pilares.map(([x, y, k]) => [x - P[k].ancho / 2, y - P[k].alto / 2, x + P[k].ancho / 2, y + P[k].alto / 2]);
const bultos = (p) => [...(p.cajas ?? []), ...(p.vigas ?? []).map(({ r, baja, alto }) => ({ r, z0: altoTecho(m, r[3]) - baja - alto, z1: altoTecho(m, r[1]) - baja, baja, alto }))];

test('El diseño es la V58 entera: cambia la estructura y se dibuja el lavavajillas (Andrés, 29-dic)', () => {
  const sin = { ...m, muebles: m.muebles.filter((q) => q.tipo !== 'lavavajillas') }; assert.equal(m.muebles.length - sin.muebles.length, 1);
  const casa = ({ id, nombre, fecha, resumen, supuestos, estructura: s, estructuraMadera: q, arboles, claro: { borde, ...claro }, ...n }) => ({ ...n, claro }); /* los árboles y la orilla del claro cambiaron en el terreno el 28-dic, no en el diseño */ assert.deepEqual(casa(sin), casa(v58)); assert.ok(!m.estructuraMadera, 'ya se decidió: no va como una opción al lado de otras');
  for (const f of m.fachadas) assert.equal(fachada(sin, f).svg, fachada(v58, f).svg, f.id); for (const c of m.cortes) assert.ok(!/NaN|undefined/.test(corte(m, c).svg)); assert.equal(planta(sin).svg, planta(v58).svg);
  for (const k of ['fundacion', 'acero']) assert.ok(!/NaN|undefined/.test(estructura(m, k).svg)); assert.match(estructura(m, 'acero').svg, /Muros de Metalcon/); assert.match(estructura(m, 'fundacion').svg, /Cimiento de orilla/);
});

test('El fierro queda solo en el living comedor y la cocina, dentro de los muros y con su zapata', () => {
  const [xv, xc] = Q.vivo, W = m.muros.map((w) => ({ w, t: tramo(w) })); assert.equal(e.pilares.length, 14); assert.equal(e.zapatas.en.length, 13);
  for (const [x, y, k] of e.pilares) {
    assert.ok(x >= xv && (y >= 3.16 || x >= xc), `pilar en ${x}, ${y}`); const suyos = W.filter(({ t }) => (t.h ? junta(t.fijo, y) && x >= t.ini - 1e-6 && x <= t.fin + 1e-6 : junta(t.fijo, x) && y >= t.ini - 1e-6 && y <= t.fin + 1e-6)); assert.ok(suyos.length, `pilar suelto en ${x}, ${y}`);
    for (const { w, t } of suyos) for (const v of w.vanos) { const l = t.h ? x : y, q = (t.h ? P[k].ancho : P[k].alto) / 2; assert.ok(l + q <= v.de - 0.02 + 1e-9 || l - q >= v.a + 0.02 - 1e-9, `pilar en ${x}, ${y} dentro de un vano`); }
    assert.equal(e.zapatas.en.filter(([z, a, b]) => Math.abs(x - a) < e.zapatas.tipos[z][0] / 2 && Math.abs(y - b) < e.zapatas.tipos[z][1] / 2).length, 1, `zapata de ${x}, ${y}`);
  }
  for (const v of acero(m)) assert.ok(v.rect[0] >= xv - 0.11, `${v.id} sale del living`); assert.deepEqual([tirantes(m).filter((q) => !q.techo).length, tirantes(m).filter((q) => q.techo).length], [5, 8]);
});

test('Ningún pie, dintel, anclaje ni placa tapa una puerta o una ventana, y nada se encima con el fierro', () => {
  for (const w of muros) {
    const suyas = piezas.filter((p) => p.muro === w.id && p.grupo !== 'tablero').flatMap(bultos), i = w.h ? 0 : 1, j = 1 - i; assert.ok(suyas.length > 5, w.id);
    for (const { r, z0, z1, baja, alto } of suyas) {
      assert.ok(r[j] >= w.fijo - w.d / 2 - 0.006 && r[j + 2] <= w.fijo + w.d / 2 + 0.006, `${w.id}: sobresale del muro`); assert.ok(!pilares.some((p) => topan(p, r) && baja === undefined), `${w.id}: dentro de un pilar`);
      for (const v of w.w.vanos) { const a = Math.max(r[i], v.de), b = Math.min(r[i + 2], v.a); if (b - a < 1e-6) continue; const abajo = (u) => (baja === undefined ? z0 : altoTecho(m, w.h ? w.fijo : u) - baja - alto); assert.ok([a, b].every((u) => abajo(u) >= altoVano(v, u) - 0.002) || z1 <= (v.ante ?? 0) + 1e-6, `${w.id}: tapa el vano ${v.de}–${v.a} a ${z0.toFixed(2)}`); }
    }
    // Bajo cada viga de fierro, los pies terminan antes de tocarla.
    for (const f of acero(m).filter((v) => v.id !== 'techo')) for (const { r, z1, baja } of suyas) if (baja === undefined && topan(r, f.rect)) assert.ok(z1 <= Math.max(bajoViga(m, f, r[1]), bajoViga(m, f, r[3])) + 0.001, `${w.id}: un pie entra en la viga ${f.id}`);
  }
});

test('Ninguna viga se ve, y las lucarnas quedan entre dos sin cortar ninguna', () => {
  const vigas = del('liviana'); for (const p of vigas) for (const { r, baja, alto } of p.vigas) for (let i = 0; i <= 20; i++) {
    const x = r[0] + ((r[2] - r[0]) * i) / 20, y = r[1] + ((r[3] - r[1]) * ((i * 7) % 21)) / 20, cielos = m.recintos.filter((s) => s.rects.some(([a, b, c, d]) => x > a && x < c && y > b && y < d)).map((s) => altoCielo(m, s, y)); if (cielos.length) assert.ok(altoTecho(m, y) - baja - alto >= Math.max(...cielos) - 1e-6, `${p.nombre} en ${x.toFixed(2)}, ${y.toFixed(2)}`);
  }
  for (const { rect } of m.lucarnas) for (const p of [...vigas, del('tablero').at(-1)]) for (const { r } of p.vigas) assert.ok(!topan(r, rect), `${p.nombre} sobre la lucarna`);
  // Cada viga descansa en un muro o en un dintel en sus dos puntas.
  const apoyos = [...muros.filter((w) => w.h).map((w) => [w.ini - 0.06, w.fin + 0.06, w.fijo]), ...Q.dinteles.map(([[a, b], [x]]) => [a, x, b])]; for (const v of Q.vigas) for (const x of v.x) for (const y of v.y) assert.ok(apoyos.some(([a, b, f]) => x >= a && x <= b && Math.abs(y - f) <= 0.1), `${v.nombre} en ${x}: sin apoyo en ${y}`);
});

test('Cada pedazo de muro que resiste el sismo va anclado en sus dos puntas, y bajo cada muro que carga hay cimiento', () => {
  assert.equal(del('ancla').length, 2 * muros.reduce((s, w) => s + resisten(m, w).length, 0)); for (const w of muros) for (const [a, b] of resisten(m, w)) { assert.ok(b - a >= 0.6 - 1e-9 && w.caras, w.id); assert.ok(!w.w.vanos.some((v) => v.de < b - 1e-6 && v.a > a + 1e-6), `${w.id}: un vano al medio`); }
  const bases = [...Q.cimiento.tramos, ...e.cimiento.tramos]; for (const w of muros.filter((q) => q.w.ext || Q.vigas.some((v) => q.h && v.y.some((y) => Math.abs(y - q.fijo) < 0.1)))) for (const u of [w.ini + 0.1, (w.ini + w.fin) / 2, w.fin - 0.1]) { const [x, y] = w.h ? [u, w.fijo] : [w.fijo, u]; assert.ok(bases.some(([a, b, c, d]) => x >= a - 0.1 && x <= c + 0.1 && y >= b - 0.1 && y <= d + 0.1), `${w.id} sin cimiento en ${x.toFixed(2)}, ${y.toFixed(2)}`); }
});

test('La lista cobra lo dibujado: Metalcon en vez de paneles, y los tabiques que cargan una sola vez', () => {
  const L = lista(m), filas = L.flatMap((p) => p.renglones), q = (k) => filas.filter((r) => r.precio === k).reduce((s, r) => s + r.q, 0), k = medidas(m); assert.ok(!L.some((p) => p.id === 'sip')); for (const c of ['sip-114', 'espuma-pu', 'mo-sip']) assert.ok(!q(c), c);
  for (const c of ['c-90x085', 'u-92x085', 'c-60x085', 'u-62x085', 'c-150x085', 'c-150x100', 'u-153x085', 'osb-11', 'ancla-muro', 'mo-metalcon']) assert.ok(q(c) > 0, c);
  for (const r of L.find((p) => p.id === 'metalcon').renglones.filter((x) => x.corta)) assert.ok(junta(r.q, r.piezas.reduce((a, b) => a + b, 0)), `${r.precio}: los cortes suman otra cosa`);
  assert.ok(junta(q('mo-metalcon') + q('mo-tabique'), k.muros + k.tabiques), 'cada muro se arma una vez'); assert.ok(junta(q('yeso-st10') + q('yeso-rh') + q('yeso-rf15'), k.muros + 2 * k.tabiques + k.inclinado + k.plano), 'todas las caras llevan yeso');
  const lleva = (p, techo) => loQueLleva(m, techo ? 'pintura-cielo' : 'tabla-interior', { p, techo }).claves; assert.ok(lleva([5, 5, 2.5], true).includes('c-150x085') && lleva([14, 5, 3], true).includes('tubo-150x50x3')); assert.ok(lleva([6, 4.5, 1]).includes('c-60x085')); for (const g of gruposDe(m)) assert.ok(del(g.id).length, g.nombre);
});

test('Lo comprobado en el cálculo es lo dibujado, y nada se da por firmado', () => {
  const x = leer('docs/revision/calculos/estructura/expediente-v59.json'); assert.deepEqual([x.pilares.length, x.fundacion.zapatas.length, new Set(x.barras.filter((b) => b.tipo === 'cruz').map((b) => b.pieza)).size], [14, 13, 5]); assert.deepEqual(x.pilares.map((p) => [p.x, p.y]), e.pilares.map(([a, b]) => [a, b]));
  const t = readFileSync(new URL('../docs/revision/calculos/estructura/verifica59.txt', import.meta.url), 'utf8'); assert.match(t, /TODO CUMPLE\s*$/); assert.doesNotMatch(t, /NO CUMPLE/);
  const dice = (r) => m.supuestos.find((s) => r.test(s)); for (const r of [/^Estructura de acero y Metalcon/, /^Cruces de fierro/, /^Muros de Metalcon/, /^La norma sísmica/]) assert.match(dice(r), /sin firma|calculista/); assert.match(dice(/^Fundaciones/), /estudio de suelo, que todavía no existe/); assert.ok(dice(/^Muros de Metalcon/).includes(`${del('ancla').length} anclajes`) && dice(/^Muros de Metalcon/).includes(`${Q.vigas.reduce((s, v) => s + v.x.length, 0)} vigas`));
  assert.match(estructura(m, 'acero').svg, /Falta la firma de un calculista/);
});

test('Todo el código de la página se puede leer: un nombre repetido en app.js la deja en blanco y las demás pruebas no lo ven', () => {
  const dir = new URL('../publico/', import.meta.url); for (const f of readdirSync(dir).filter((x) => x.endsWith('.js'))) execFileSync(process.execPath, ['--check', '--input-type=module', '-'], { input: readFileSync(new URL(f, dir)), stdio: ['pipe', 'pipe', 'pipe'] });
});
