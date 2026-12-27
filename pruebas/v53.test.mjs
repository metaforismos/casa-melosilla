// Lo que trajo la V53 y sigue en las que vienen (`altas`): radier a piso, 40 cm sobre el pasto (`terreno.piso`). Que la tierra, el sobrecimiento, las gradas, los autos, la piscina y el pasto calcen entre sí.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { cajas, guardapolvos, aLaObra, altoAutos, altoCieloRaso, altoTecho, altoTerreno, area, areaPasto, conHuecos, costanerasDe, dentroDe, desnivel, enPasto, franjasDe, paneles, perfiles, piezasAfuera, piezasPiso, plantasDe, proyectar, tabiqueBano, techos, vidriosDe, vigaApoyo } from '../publico/geometria.js';
import { agua, corte, excavacion, fachada, planta } from '../publico/dibujo.js';
import { bajoElAlero, enElPiso, repartir } from '../publico/dia.js';
import { mover, nivel, solidos } from '../publico/paseo.js';
import { paradas } from '../publico/tresd.js';
import { ultima } from '../herramientas/ficha.mjs';
import { paraLaCasa } from '../docs/materiales/armar.mjs';
import { loQueEs, loQueLleva } from '../publico/materiales.js';

const leer = (v) => JSON.parse(readFileSync(new URL(`../modelo/${v}.json`, import.meta.url)));
const altas = readdirSync(new URL('../modelo/', import.meta.url)).filter((f) => /^v\d+p?\.json$/.test(f)).map((f) => leer(f.slice(0, -5))).filter((m) => m.terreno?.piso);

test('La página abre en la última versión, y la lista de materiales es la de ella', () => {
  assert.match(ultima(), /^v\d+$/); assert.ok(altas.some((m) => m.id === ultima())); assert.equal(JSON.parse(readFileSync(new URL('../publico/materiales.json', import.meta.url))).version, ultima());
});

for (const m of altas) {
  const base = -m.alturas.losa, piezas = piezasPiso(m), de = (es) => piezas.filter((q) => q.es === es), terraza = m.exterior.find((e) => e.tipo === 'terraza').rect, rampa = m.exterior.find((e) => e.baja);

  test(`${m.id}: radier a piso (Carla), 40 cm sobre el pasto (Andrés), sin pilotes; el sobrecimiento cierra ese alto por todos lados`, () => {
    assert.ok(Math.abs(m.terreno.piso + m.alturas.losa - 0.4) < 1e-9 && Math.abs(altoTerreno(m, 12, 5) + m.terreno.piso) < 1e-9); for (const k of ['pilotes', 'baranda', 'jardineras']) assert.equal(m[k], undefined, k); assert.ok(!/pilote/i.test(planta(m).svg + JSON.stringify(m.miradas)));
    for (let x = -6; x < 40; x += 0.7) for (let y = -10; y < 20; y += 0.7) { const queda = altoTerreno(m, y, x); if (aLaObra(m, x, y) <= 1) assert.ok(queda <= 1e-9, `${x}, ${y}`); assert.ok(queda >= -m.terreno.piso - 1e-9); }
    const l = de('cimiento'), tapa = (x, y) => l.some(({ r0: [a, b, c, d], z0, z1 }) => x >= a - 1e-9 && x <= c + 1e-9 && y >= b - 1e-9 && y <= d + 1e-9 && z1 === base && z0 < base - m.terreno.piso - 0.15);
    for (let x = 0; x <= 18; x += 0.25) assert.ok(tapa(x, 9.05), `frente de la casa abierto en ${x}`); for (let y = 0; y <= 9; y += 0.25) assert.ok(tapa(-0.05, y) && tapa(18.05, y), `costado abierto en ${y}`); for (let x = 18.1; x <= terraza[2]; x += 0.25) assert.ok(tapa(x, 9.05), `terraza abierta en ${x}`);
    for (const q of l) assert.ok(q.r0[0] >= -0.1 && q.r0[3] <= 9.1, 'no asoma del muro');
    const v = excavacion(m).volumen; assert.ok(m.supuestos.some((t) => t.startsWith('Radier a piso') && t.includes(`${Math.round(v / 10) * 10} m³`)), `${v}`); assert.ok(v < excavacion({ ...m, terreno: { ...m.terreno, piso: 0 } }).volumen);
  });

  test(`${m.id}: por la entrada se sube a los autos, casi plano, y de ahí se entra sin escalones; por las gradas se baja al pasto`, () => {
    const [a, b, , d] = rampa.rect, pend = rampa.baja / (d - b); assert.ok(pend <= 0.055, `${(pend * 100).toFixed(0)} %`); assert.ok(Math.abs(nivel(m, a + 3, d - 0.01) - (altoTerreno(m, d + 1) + base)) < 0.05, 'termina a ras del suelo'); assert.ok(Math.abs(desnivel(rampa, b)) < 1e-9);
    const s = solidos(m), pasos = [[27, 13], [27, 5.7], [21, 5.3], [18.6, 3.8]]; let en = [27, 15], z = nivel(m, ...en);
    for (const q of pasos) { const n = 60, de2 = en; for (let i = 1; i <= n; i++) { en = mover(s, en, (q[0] - de2[0]) / n, (q[1] - de2[1]) / n); const k = nivel(m, ...en); assert.ok(Math.abs(k - z) < 0.14, `escalón de ${(k - z).toFixed(2)} m en ${en}`); z = k; } }
    assert.ok(Math.abs(z + 0.02) < 1e-9 && Math.hypot(en[0] - 18.6, en[1] - 3.8) < 0.4, `${en}`);
    const { rect: e, peldanos } = m.escalera, alza = (-0.02 - (altoTerreno(m, e[3]) + base)) / peldanos, pisada = (e[3] - e[1]) / (peldanos - 1); assert.ok(alza <= 0.18 && pisada >= 0.28 - 1e-9 && e[0] === terraza[0] && Math.abs(terraza[2] - e[2] - 0.6) < 1e-9 && e[1] === terraza[3] && 2 * alza + pisada >= 0.6 && 2 * alza + pisada <= 0.645, `alzada ${alza}, pisada ${pisada}`);
    assert.equal(de('grada').length, peldanos - 1); const f = mover(s, [22.5, 8.5], 0, 3.5); assert.ok(f[1] > 11.9 && Math.abs(nivel(m, ...f) - (base - m.terreno.piso)) < 0.02, 'se llega al claro');
    for (const t of m.arboles) assert.ok(Math.hypot(Math.max(e[0] - t.en[0], 0, t.en[0] - e[2]), Math.max(e[1] - t.en[1], 0, t.en[1] - e[3])) > 0.8, `${t.nombre} estorba las gradas`);
  });

  // Andrés, 26-dic: una rampa al pasto se sacó porque no dejaba espacio para girar ni para salir retrocediendo.
  test(`${m.id}: los dos autos entran de frente y salen retrocediendo, con 80 cm libres por lado y sin pisar el pasto`, () => {
    const obra = [terraza, m.escalera.rect], arboles = m.arboles.filter((a) => a.destino !== 'se saca' && a.n !== 7), [w0, , w1, pie] = rampa.rect, L = m.claro.borde; // el árbol 7 cae dentro de la terraza
    const alRect = ([a, b, c, d], [x, y]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d)), alTramo = ([x, y], [a, c], [d, e]) => { const u = d - a, v = e - c, t = Math.min(1, Math.max(0, ((x - a) * u + (y - c) * v) / (u * u + v * v))); return Math.hypot(x - a - t * u, y - c - t * v); };
    // Un Outback (4,87 × 1,88 m) por su eje trasero, con `t` hacia dónde mira: lo que le sobra, o -1 si una rueda pisa el pasto o se sale del claro. La trompa puede asomar 70 cm del borde de la rampa.
    const punto = (x, y, t, u, v) => [x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t)], sobra = (x, y, t) => {
      let min = 9; for (const u of [0, 2.75]) for (const v of [-0.8, 0.8]) if (enPasto(m, ...punto(x, y, t, u, v))) return -1;
      for (let u = -1.05; u <= 3.83; u += 0.488) for (const v of [-0.94, 0.94]) { const q = punto(x, y, t, u, v); if (!dentroDe(L, ...q) && !(q[0] >= w0 && q[0] <= w1 + 0.7 && q[1] <= pie + 0.1)) return -1; min = Math.min(min, ...obra.map((r) => alRect(r, q)), ...arboles.map((a) => Math.hypot(q[0] - a.en[0], q[1] - a.en[1]) - a.tronco / 2), ...(q[1] > pie + 0.2 ? L.map((p, i) => alTramo(q, p, L[(i + 1) % L.length])) : [])); }
      return min;
    };
    const R = 5, salida = -Math.PI - Math.atan2(1.8, 4.4); // radio al centro del eje trasero, unos 5,5 m por fuera
    for (const [X, giros] of m.muebles.filter((q) => q.tipo === 'auto').map((q) => [(q.rect[0] + q.rect[2]) / 2, [50, 55, 60, 65, 70]])) { const salidas = giros.map((giro) => {
      let min = 9, x, y, t; for (let i = 0; i <= 40; i++) { const g = (((giro * Math.PI) / 180) * i) / 40; [x, y, t] = [X + R - R * Math.cos(g), 13 + R * Math.sin(g), -Math.PI / 2 - g]; min = Math.min(min, sobra(x, y, t)); } // retrocede con la cola al oriente
      while (t > salida) { t -= 0.04; x += 0.2 * Math.cos(t); y += 0.2 * Math.sin(t); min = Math.min(min, sobra(x, y, t)); } // y sale de frente, doblando hacia la huella
      return min; }), min = Math.max(...salidas); // con el giro que más le acomoda
      assert.ok(min > 0.8, `el auto en ${X.toFixed(1)} sale con ${min.toFixed(2)} m`);
    }
    const [p1, p2] = m.claro.huellas[0].slice(4, 6), ini = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]), cx = (w0 + w1) / 2 - R, px = cx - R * Math.sin(ini), cy = p1[1] + ((px - p1[0]) * (p2[1] - p1[1])) / (p2[0] - p1[0]) - R * Math.cos(ini);
    let entra = 9; for (let i = 0; i <= 60; i++) { const t = ini - ((Math.PI / 2 + ini) * i) / 60; entra = Math.min(entra, sobra(cx - R * Math.sin(t), cy + R * Math.cos(t), t)); } assert.ok(entra > 0.8 && cy > pie, `entra con ${entra.toFixed(2)} m y llega derecho al pie de la rampa`);
  });

  test(`${m.id}: de los autos a la terraza hay una franja firme para la silla de ruedas, por el paso que deja libre el muro`, () => {
    const [a, b, c, d] = m.franja.rect, autos = m.exterior.find((e) => e.tipo === 'autos').rect; assert.ok(a === terraza[2] && b >= autos[1] && d <= autos[3] && c - a >= 1.2 - 1e-9 && d - m.divisor.rect[3] >= 1.5);
    assert.ok(m.muebles.filter((q) => q.tipo === 'auto').every((q) => q.rect[0] >= c), 'ningún auto la pisa');
  });

  test(`${m.id}: a pie se mira desde la altura de una persona, y ninguna vista sale rota`, () => {
    for (const q of paradas(m).filter((k) => k.de[2] < 3)) { const ojos = q.de[2] - nivel(m, q.de[0], q.de[1]); assert.ok(ojos > 1.35 && ojos < 1.9, `${q.id}: ojos a ${ojos.toFixed(2)} m`); }
    for (const d of [planta(m), ...m.fachadas.map((f) => fachada(m, f)), ...m.cortes.map((c) => corte(m, c))]) assert.ok(!/NaN|undefined|Infinity/.test(d.svg));
    assert.ok(piezasAfuera(m).length > 10);
  });

  test(`${m.id}: el pasto ocupa todo el claro disponible (Andrés) y deja libres los autos y los troncos que se quedan`, () => {
    const [h] = m.claro.huellas, alTramo = ([x, y], [a, c], [d, e]) => { const u = d - a, v = e - c, t = Math.min(1, Math.max(0, ((x - a) * u + (y - c) * v) / (u * u + v * v))); return Math.hypot(x - a - t * u, y - c - t * v); };
    const alBorde = (q) => (enPasto(m, ...q) ? 0 : Math.min(...m.pasto.panos.flatMap((b) => b.map((k, i) => alTramo(q, k, b[(i + 1) % b.length]))))); assert.ok(Math.abs(areaPasto(m) - 229) < 4, `${areaPasto(m)} m²`);
    const quedan = m.arboles.filter((k) => k.destino === 'se queda'), alCamino = (q) => Math.min(...h.slice(1).map((k, i) => alTramo(q, h[i], k))), rampa = (x, y) => (x > m.escalera.rect[2] && y < 17) || [m.escalera, { rect: m.grava }].some(({ rect: [a, b, c, d] }) => x > a && x < c && y > b && y < d); let cabe = 0, hay = 0;
    for (let y = 10.3; y < 32; y += 0.1) for (let x = -4; x < 36; x += 0.1) if (dentroDe(m.claro.borde, x, y) && !rampa(x, y) && alCamino([x, y]) > m.claro.ancho / 2 + 0.05 && quedan.every((a) => Math.hypot(x - a.en[0], y - a.en[1]) > 1.5)) { cabe++; if (enPasto(m, x, y)) hay++; }
    assert.ok(hay > 0.95 * cabe, `cubre ${((100 * hay) / cabe).toFixed(0)} % de lo disponible`);
    for (let y = 0; y < 34; y += 0.1) for (let x = -4; x < 36; x += 0.1) if (enPasto(m, x, y)) {
      assert.ok(dentroDe(m.claro.borde, x, y) || y < 12.5, `fuera del claro en ${x}, ${y}`);
      assert.ok(![...m.cuerpos, ...m.exterior].some(({ rect: [a, c, d, e] }) => x > a && x < d && y > c && y < e), `sobre la obra en ${x}, ${y}`);
      assert.ok(alCamino([x, y]) >= m.claro.ancho / 2, `sobre la bajada de los autos en ${x}, ${y}`);
      assert.ok(!rampa(x, y), 'libre delante de la rampa');
    }
    for (const a of quedan) assert.ok(alBorde(a.en) >= 1.5, `${a.nombre}: pasto a ${alBorde(a.en).toFixed(2)} m`);
    assert.ok(planta(m).svg.includes('Pasto, 230 m²'));
  });

  test(`${m.id}: todas las ventanas que se abren son proyectantes (Andrés), y cada dormitorio tiene la suya`, () => {
    const abren = m.muros.filter((w) => w.ext).flatMap((w) => w.vanos).filter((v) => v.tipo === 'ventana' && (v.hoja || v.abre)); assert.equal(abren.length, m.id === 'v53' ? 13 : 14);
    for (const v of abren) assert.ok(((v.hoja ?? v).abre ?? 'proyectante') === 'proyectante' && !(v.hoja ?? v).bisagra, v.recinto);
    for (const r of ['Dormitorio principal', 'Dormitorio Alicia', 'Dormitorio 3']) assert.ok(abren.some((v) => v.recinto === r), r);
    // La del frente de la suite es igual a la de Alicia (Andrés): paño fijo y una hoja al mismo lado.
    const [s, a] = ['Dormitorio principal', 'Dormitorio Alicia'].map((r) => m.muros.find((w) => w.ext === 'S').vanos.find((v) => v.recinto === r)), forma = (v) => [v.a - v.de, v.hoja.de - v.de, v.a - v.hoja.a, v.ante, v.dintel, v.hojas].map((k) => +k.toFixed(3)); assert.deepEqual(forma(s), forma(a));
    const alta = m.muros.flatMap((w) => w.vanos).find((v) => v.recinto === 'Comedor, vidrio alto del costado'); assert.ok(alta.hojas === 1 && !alta.hoja && !alta.abre, 'la alta del comedor va en una sola hoja fija (Andrés)');
  });

  test(`${m.id}: dos lucarnas fijas dan luz al pasillo (Andrés), simétricas, con base contra el agua y sin nada que se les cruce`, () => {
    const [e, f, g, h] = m.recintos.find((r) => r.id === 'pasillo').rects[0], muro = (id) => m.muros.find((w) => w.id === id), [u, v] = m.lucarnas.map((q) => q.rect);
    assert.equal(m.lucarnas.length, 2); assert.ok(Math.abs(u[0] - e - (g - v[2])) < 1e-9 && v[0] - u[2] > 1, 'a la misma distancia de cada extremo (Andrés: «simetría es importante»)');
    for (const { rect: [a, b, c, d], brocal } of m.lucarnas) {
    assert.ok(Math.abs(c - a - 0.6) < 1e-9 && Math.abs(d - b - 0.9) < 1e-9 && Math.abs((b + d) / 2 - (f + h) / 2) < 1e-9 && a > e + 0.3 && c < g - 0.3, 'centrada en el ancho'); assert.ok(brocal >= 0.15);
    const lejos = ([x, y]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d));
    for (const l of [...m.electrico.luces.flatMap((q) => q.focos ?? []), ...m.electrico.puntos.filter((q) => ['humo', 'red'].includes(q.tipo)).map((q) => q.en)]) assert.ok(lejos(l) >= 0.3, `${l} bajo la lucarna`);
    for (const [x, y0, y1] of m.vigas.tramos) assert.ok(x < a - 0.1 || x > c + 0.1 || y1 < b || y0 > d, 'ninguna viga la cruza');
    for (const id of ['pasillo-cerro', 'pasillo-frente', 't-suite', 'sobre-pasillo']) assert.equal(muro(id).alto, 'techo', `${id} cierra hasta el techo`);
    for (const l of [0, 3, 9]) assert.equal(altoTecho(m, l), altoTecho(leer('v52'), l), 'el techo es el de siempre');
    // El hueco va de lado a lado del techo, y se ve en el corte que lo cruza.
    const area = (l) => l.reduce((s, [p, q, r, t]) => s + (r - p) * (t - q), 0), [{ rect: techo }] = techos(m), sin = conHuecos(m, techo); assert.ok(Math.abs(area([techo]) - area(sin) - 1.08) < 1e-9);
    const cruzan = m.cortes.filter((k) => (k.eje === 'x' ? k.pos > a && k.pos < c : k.pos > b && k.pos < d)); assert.ok(cruzan.some((k) => k.eje === 'y') && m.cortes.some((k) => k.eje === 'x' && k.pos > u[0] && k.pos < u[2])); for (const k of cruzan) assert.ok(proyectar(m, k).piezas.some((p) => p.clase === 'vidrio-cortado' && Math.min(...p.linea.map((q) => q[1])) > altoTecho(m, b) + brocal - 0.02), k.id);
    }
    for (const t of ['>Dos lucarnas<', '>0,60 × 0,90<']) assert.ok(planta(m).svg.includes(t));
  });

  test(`${m.id}: con las lucarnas el pasillo tiene varias veces la luz de la V52, y esa luz no sale de la nada`, () => {
    const nublado = (n) => repartir({ m: n, dir: [0, 0, -1], solLux: 0, cieloLux: 10000, rayos: 0.5 }), medio = (r) => { const l = []; for (let x = 4.6; x < 10.6; x += 0.4) l.push(enElPiso(r, x, 3.82).cielo); return l; };
    const con = medio(nublado(m)), sin = medio(nublado(leer('v52'))), prom = (l) => l.reduce((s, v) => s + v, 0) / l.length; assert.ok(prom(con.slice(0, 9)) > 4 * prom(sin.slice(0, 9)), `${prom(con.slice(0, 9)).toFixed(0)} contra ${prom(sin.slice(0, 9)).toFixed(0)}`); assert.ok(Math.min(...con) > 4 * Math.min(...sin), 'el punto más oscuro');
    // Lo que cae en el piso no puede ser más que lo que cruzan los dos vidrios: 0,54 m² cada uno, con todo el cielo encima.
    assert.ok(prom(con) * 1.2 * 6.64 < 10000 * 1.08 * 0.49 * 1.05 + prom(sin) * 1.2 * 6.64);
  });

  test(`${m.id}: la piscina (Andrés) queda a ras del pasto, al centro del living, lejos de troncos y de la casa, y deja libres los autos`, () => {
    const [a, b, c, d] = m.piscina.rect, g = m.piscina.borde, lejos = ([x, y]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d)), [h] = m.claro.huellas;
    const v = m.muros.filter((w) => w.ext === 'S').flatMap((w) => w.vanos).filter((k) => ['Living', 'Comedor'].includes(k.recinto)), centro = (Math.min(...v.map((k) => k.de)) + Math.max(...v.map((k) => k.a))) / 2; assert.ok(Math.abs((a + c) / 2 - centro) < 0.05);
    for (const t of m.arboles.filter((k) => k.destino !== 'se saca')) assert.ok(lejos(t.en) - t.tronco / 2 >= (t.destino === 'se queda' ? 2.5 : 1.5), `${t.nombre} a ${lejos(t.en).toFixed(2)} m`);
    assert.ok(b - Math.max(...m.cuerpos.map((q) => q.rect[3])) >= m.piscina.hondo + 0.5, 'la excavación no descalza el cimiento');
    for (const [x, y] of [[a - g, b - g], [c + g, b - g], [a - g, d + g], [c + g, d + g]]) assert.ok(enPasto(m, x, y), `pasto alrededor en ${x}, ${y}`);
    for (const [i, q] of h.slice(1).entries()) for (let t = 0; t <= 1; t += 0.02) assert.ok(lejos([h[i][0] + (q[0] - h[i][0]) * t, h[i][1] + (q[1] - h[i][1]) * t]) > m.claro.ancho / 2 + g);
    const p = proyectar(m, m.cortes.find((k) => k.eje === 'x' && k.pos > a && k.pos < c)).piezas.filter((k) => k.clase === 'agua'); assert.ok(p.length === 1 && Math.abs(Math.max(...p[0].pts.map((q) => q[1])) - (base - m.terreno.piso - m.piscina.agua)) < 0.02, 'a nivel del suelo de abajo, no del piso');
  });

  test(`${m.id}: frente a la casa va grava con una fila de plantas, bajo las ventanas y sin estorbar las gradas`, () => {
    const [a, b, c, d] = m.grava; assert.ok(b >= 9.1 && d - b >= 1 && c <= m.escalera.rect[0]);
    for (const [x, y] of plantasDe(m)) assert.ok(x > a && x + 0.3 < c && y > b && y < d && y - 9.1 >= 0.7 && !enPasto(m, x, y), `mata en ${x}`);
    assert.ok(base - m.terreno.piso + m.plantas.alto < Math.min(...m.muros.filter((w) => w.ext === 'S').flatMap((w) => w.vanos).map((v) => v.ante)) - 0.5, 'no tapan las ventanas');
  });

  test(`${m.id}: en el estudio va un piano de muro y una guitarra en vez del sofá cama (Andrés), sin topar la puerta ni tapar el interruptor`, () => {
    const [a, b, c, d] = m.recintos.find((r) => r.id === 'estudio').rects[0], l = m.muebles.filter(({ rect: r }) => r[0] >= a && r[1] >= b && r[2] <= c && r[3] <= d), uno = (t) => l.find((q) => q.tipo === t).rect, topan = (p, q) => p[0] < q[2] && p[2] > q[0] && p[1] < q[3] && p[3] > q[1];
    assert.deepEqual(l.map((q) => q.tipo).sort(), ['banqueta', 'escritorio', 'estanteria', 'estanteria', 'guitarra', 'piano', 'silla']); l.forEach((q, i) => l.slice(i + 1).forEach((r) => assert.ok(q.sobre || r.sobre || !topan(q.rect, r.rect), `${q.tipo} y ${r.tipo}`)));
    const p = m.muros.find((w) => w.id === 'pasillo-cerro').vanos.find((v) => v.recinto === 'Estudio'), mando = m.electrico.interruptores.find((i) => i.manda.includes('estudio')).en, piano = uno('piano'), banca = uno('banqueta');
    for (const q of l) assert.ok(!topan(q.rect, [p.de, d - (p.a - p.de), p.a, d]), `${q.tipo} topa con la puerta`);
    // Una estantería a cada lado de la ventana (Andrés): sin taparla, apoyada en el escritorio y bajo el cielo. Los enchufes van debajo, y ninguna cajonera los tapa.
    const v = m.muros.find((w) => w.id === 'norte').vanos.find((q) => q.recinto === 'Estudio'), [i, j] = l.filter((q) => q.tipo === 'estanteria'), enchufes = m.electrico.puntos.filter((q) => q.tipo === 'enchufe' && q.en[1] === b && q.en[0] > a && q.en[0] < c), mesa = l.find((q) => q.tipo === 'escritorio');
    assert.ok(i.rect[0] === a && v.de - i.rect[2] >= 0.03 && j.rect[0] - v.a >= 0.03 && j.rect[2] === c); for (const q of [i, j]) assert.ok(q.base === cajas(mesa)[0].z1 && Math.abs(q.rect[3] - q.rect[1] - 0.25) < 1e-9 && q.rect[3] < mesa.rect[3] - 0.3 && q.alto < m.alturas.cielo && q.rect[1] === b);
    assert.equal(enchufes.length, 3); for (const q of enchufes) assert.ok(q.alto < 0.6 && !mesa.cajoneras.some(([u, w]) => q.en[0] > u - 0.05 && q.en[0] < w + 0.05), q.para);
    assert.ok(mando[0] - piano[2] > 0.2 && d - piano[3] <= 0.06 , 'contra el muro del pasillo'); assert.ok(banca[3] < piano[1] && banca[1] - uno('escritorio')[3] > 1.1, 'paso entre la banqueta y el escritorio');
  });

  test(`${m.id}: hay guardapolvo en todas las piezas menos los baños, sin cruzar puertas ni pasos, y sigue por las puertas escondidas`, () => {
    const l = guardapolvos(m), junto = (id) => l.filter(({ rect: [a, b, c, d] }) => m.recintos.find((r) => r.id === id).rects.some(([e, f, g, h]) => (a + c) / 2 > e && (a + c) / 2 < g && (b + d) / 2 > f && (b + d) / 2 < h));
    for (const r of m.recintos) assert.equal(junto(r.id).length > 0, !m.interior.lisos.includes(r.id), r.id);
    // El estudio a mano: su contorno menos la puerta, que ahí no va a ras.
    assert.ok(Math.abs(junto('estudio').reduce((s, q) => s + q.l, 0) - (2 * (2.78 + 3) - 0.9)) < 0.01); const ocultas = m.muros.flatMap((w) => w.vanos).filter((v) => v.oculta); assert.equal(new Set(l.filter((q) => q.puerta).map((q) => q.puerta)).size, ocultas.length);
    for (const w of m.muros) for (const v of w.vanos.filter((q) => q.tipo !== 'ventana')) { const f = w.de[0] === w.a[0] ? w.de[0] : w.de[1], enX = w.de[1] === w.a[1]; for (const q of l) if (!q.puerta) { const [p, s, n] = enX ? [q.rect[0], q.rect[2], (q.rect[1] + q.rect[3]) / 2] : [q.rect[1], q.rect[3], (q.rect[0] + q.rect[2]) / 2]; if (Math.abs(n - f) < w.esp / 2 + 0.03) assert.ok(s <= v.de + 0.001 || p >= v.a - 0.001, `${w.id}: cruza una puerta`); } }
    assert.equal(guardapolvos(leer('v52')).length, 0);
  });

  if (m.id === 'v53') test(`${m.id}: la casa es la V52: cambian la altura del piso, los accesos, las lucarnas del pasillo, la viga de fierro del living, la TV de las visitas, cómo se abren tres ventanas, la del frente de la suite y la alta del comedor, el estudio, los guardapolvos, el revestimiento de los muros, los botaguas, el techo del quincho y los autos con sus luces, el baño exterior con lo que corre a su lado, el baño de la suite con el vestidor, el muro entre el estudio y la logia, y los anchos redondeados a 10 cm`, () => {
    const igual = (n) => { const x = sinMuroLogia(sinSuite(structuredClone(n))); for (const k of ['id', 'nombre', 'fecha', 'resumen', 'supuestos', 'miradas', 'terreno', 'escalera', 'franja', 'pasto', 'piscina', 'plantas', 'grava', 'lucarnas', 'arboles', 'revestimiento', 'techoAutos', 'banoAfuera', 'botaguas']) delete x[k]; delete x.divisor.paso; delete x.divisor.rotulo; for (const k of ['rect', 'fuego', 'rotulo']) delete x.quincho[k]; x.muebles = x.muebles.filter((q) => q.tipo !== 'auto' && !(q.fuera && ['wc', 'lavamanos'].includes(q.tipo))); x.electrico.equipos = x.electrico.equipos.filter((q) => !['solar', 'ducto'].includes(q.tipo)); for (const q of x.electrico.puntos) if (q.mueble === 'quincho' || q.en[0] === x.divisor.rect[2]) q.en = 0; x.electrico.luces = x.electrico.luces.filter((l) => l.id !== 'bano-afuera'); for (const w of x.muros) if (['pasillo-cerro', 'pasillo-frente', 't-suite'].includes(w.id)) delete w.alto; x.cieloInclinado = x.cieloInclinado.filter((r) => r !== 'pasillo'); x.recintos.find((r) => r.id === 'pasillo').rotulo = 0; x.electrico.luces.find((l) => l.id === 'pasillo').focos = 0; for (const q of x.electrico.puntos) if (['humo', 'red'].includes(q.tipo) && q.en[1] === 3.82) q.en = q.alto = 0; x.cortes.find((k) => k.id === 'A').pos = 0; for (const q of x.cotas) if (q.eje === 'x' && q.en > 9) q.en = 0; delete x.claro.rotulos; delete x.vigas.apoyo; delete x.lluvia.canaletas; for (const l of x.electrico.luces) if (['terraza', 'quincho', 'autos'].includes(l.id)) delete l.focos; for (const v of x.muros.flatMap((w) => w.vanos)) { const h = v.hoja ?? v; if (v.tipo === 'ventana' && (h.abre === 'abatible' || !v.hoja)) { delete h.abre; delete h.bisagra; } if (v.recinto === 'Dormitorio principal' && v.de < 0.7) { delete v.hoja; delete v.hojas; } if (v.recinto === 'Comedor, vidrio alto del costado') delete v.hojas; } x.exterior = x.exterior.filter((e) => e.tipo !== 'acceso'); delete x.interior.guardapolvo; x.muebles = x.muebles.filter((q) => !(q.tipo === 'tv' && q.espalda === 'E') && !['divan', 'piano', 'banqueta', 'guitarra', 'estanteria'].includes(q.tipo)); for (const q of x.electrico.puntos) if (/estudio|guitarra/.test(q.para ?? '') || (q.en[1] === 0.1 && /(Sobre|Bajo) el escritorio$/.test(q.para ?? ''))) q.en = q.para = q.alto = 0; x.electrico.puntos = x.electrico.puntos.filter((q) => !(q.tipo === 'enchufe' && q.en[0] === 10.74)); return x; };
    // De los árboles cambia uno: el que quedaba frente a la piscina se saca (Andrés).
    const otros = (n) => n.arboles.filter((a) => a.n !== 1); assert.deepEqual(otros(m), otros(leer('v52'))); assert.equal(m.arboles.find((a) => a.n === 1).destino, 'se saca');
    parecidos(igual(m), igual(leer('v52'))); assert.deepEqual({ ...m.terreno, piso: undefined }, { ...leer('v52').terreno, piso: undefined });
  });
}

test('El techo del quincho y los autos es uno, a la misma altura: sigue la línea del de la casa, llega a 3,60 m al frente y bota el agua atrás, lejos del inversor y del fuego (27-dic)', async () => {
  const { luzDeAfuera } = await import('../docs/revision/calculos/luz/focos.mjs');
  for (const m of altas.filter((q) => q.techoAutos.caida === 'y')) {
    const T = m.techoAutos, [a, b, c, d] = T.rect, H = (y) => altoAutos(T, a, y), autos = m.exterior.find((e) => e.tipo === 'autos').rect, [e, f, g, h] = T.abierto, [f0, f1] = m.quincho.fuego;
    assert.ok(!m.techoCochera && a <= 18.1 && c >= autos[2] && d >= autos[3], 'un solo techo, del muro de la casa al final de los autos');
    assert.ok(Math.abs(H(d) - 3.6) < 0.005 && T.pendiente === m.alturas.pendiente, '3,60 m al frente y la caída de la casa');
    for (const y of [b, 3, d]) assert.ok(altoTecho(m, y) - H(y) > 0.03 && altoTecho(m, y) - H(y) < m.alturas.espesorTecho, 'el techo de la casa tapa la unión');
    for (const y of T.apoyos) assert.ok(H(y) - T.perfil[1] - T.borde[1] >= 2.4, 'se pasa por debajo');
    // El paño abierto va de viga a viga, sobre el fuego y sin mojar la mesa.
    const vigas = perfiles(T, 'y'); for (const x of [e, g]) assert.ok(vigas.some((v) => Math.abs(v - x) < 1e-3), 'de viga a viga'); assert.ok(vigas.some((v) => Math.abs(v - T.plancha[0]) < 1e-3), 'la unión del zinc, sobre una viga');
    assert.ok(e <= f0 - 0.5 && g >= f1 + 0.5 && h >= m.quincho.rect[3] + 0.3 && m.muebles.filter((q) => q.fuera && q.rect[0] < m.divisor.rect[0]).every((q) => q.rect[1] >= h + 1));
    assert.ok(Math.abs(area(vidriosDe(T)) + area(franjasDe(T)) + area([T.plancha]) + area([T.abierto]) - area([T.rect])) < 1e-9); const k = costanerasDe(T); assert.ok(k.every((y, i) => !i || y - k[i - 1] <= 0.65 + 1e-9) && k[0] === h && Math.abs(k.at(-1) - d) < 1e-9);
    // Agua: una canaleta en el borde bajo y otra que la ataja antes del fuego; nada pasa sobre los equipos.
    const [casa, atras, fuego] = m.lluvia.canaletas, topa = (r, q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1];
    assert.ok(atras.rect[0] === casa.rect[2] && atras.rect[1] === casa.rect[1] && atras.rect[2] >= c && atras.rect[3] === b && H(b) > atras.z[1] && H(b) - atras.z[1] < 0.06 && atras.bajadas.length === 2, 'sigue la de la casa');
    assert.ok(fuego.rect[3] === h && fuego.rect[0] - e < 0.05 && g - fuego.rect[2] < 0.05 && H(h) > fuego.z[1] && H(h) - fuego.z[1] < 0.06, 'a todo el ancho del paño abierto'); assert.ok(fuego.rect[1] - m.quincho.rect[3] >= 0.15 && fuego.z[0] >= 2.2, 'delante de la parrilla y sobre las cabezas');
    const fin = fuego.tubo.at(-1); assert.ok(fin[0] < atras.rect[2] && fin[1] > atras.rect[1] && fin[1] < atras.rect[3] && fin[2] <= atras.z[1] && fin[2] < fuego.z[0], 'el tubo baja a la canaleta de atrás');
    const solar = m.electrico.equipos.find((q) => q.tipo === 'solar').rect, zona = [solar[0] - 0.3, solar[1] - 0.6, solar[2] + 0.3, solar[3] + 0.6];
    for (const q of piezasAfuera(m).filter((p) => ['canaleta', 'bajada'].includes(p.es))) assert.ok(!topa(q.r0, zona), 'agua sobre el inversor');
    // Sombra, luces, paneles y dibujos.
    assert.equal(bajoElAlero(m, 27, 3, 0, 0, 0, 1), 0); assert.equal(bajoElAlero(m, 21, 3.3, 0.8, 0, 0, 1), 0.5); assert.equal(bajoElAlero(m, 21, 0.6, 1, 0, 0, 1), 1); assert.equal(bajoElAlero(m, 18.7, 0.6, 1, 0, 0, 1), 0);
    for (const p of paneles(T)) assert.ok(p[0] >= T.plancha[0] && p[2] <= c && p[1] >= b && p[3] <= d);
    const { franja, lux, z } = luzDeAfuera(m), D = m.divisor.rect[2], bien = (ids, r, min, pareja) => { const q = franja(ids, r); assert.ok(q.minima >= min && q.parejo >= pareja, JSON.stringify(q)); };
    bien(['terraza'], [18.3, 1.2, D - 0.19, 5.9], 30, 0.45); { const r = m.muebles.find((q) => q.tipo === 'mesa' && q.fuera).rect; assert.ok(lux(['terraza'], (r[0] + r[2]) / 2, 3.35, 0.75) >= 75, 'la mesa'); } const [t, o] = m.muebles.filter((q) => q.tipo === 'auto').map((q) => q.rect), S = m.banoAfuera.rect; const cs = m.closetSolar?.rect[2], bo = m.bodega?.rect[2]; for (const r of [[cs ? cs + 0.03 : D + 0.11, S[3] + 0.07, t[0] - 0.1, t[3] - 0.24], [S[2] + 0.02, t[1], t[0], S[3]], ...(bo ? [] : [[S[2] + 0.05, 0.12, 29.9, t[1] - 0.06]]), [t[2] + 0.02, t[1], o[0] - 0.01, t[3]], [o[2] + 0.01, t[1], 29.95, t[3]], [D + 0.21, t[3], 29.9, 5.95]]) bien(['autos'], r, 23, 0.5); if (bo) bien(['autos'], [bo + 0.05, 0.12, 29.9, o[1] - 0.06], 12, 0.3); /* V56: detrás del Outback, el rincón junto a la bodega; no es paso */ bien(['terraza', 'quincho'], [m.quincho.rect[2] + 0.05, 0.12, m.divisor.rect[0] - 0.04, 1.2], 30, 0.5);
    for (const [x, y] of m.electrico.luces.filter((l) => ['terraza', 'quincho', 'autos'].includes(l.id)).flatMap((l) => l.focos)) { assert.ok(vigas.some((v) => Math.abs(v - x) <= 0.11), 'cuelga de una viga'); assert.ok((y > h || x > g + 1) && z(x, y) >= 2.5 && (x < solar[0] || x - (solar[0] + 0.17) >= 0.6)); }
    assert.match(fachada(m, m.fachadas[0]).svg, /3,60/); assert.match(planta(m).svg, /baja 12 % hacia el cerro/); assert.match(agua(m).svg, /Cae 12 % hacia el cerro/);
  }
  assert.ok(altas.some((q) => q.techoAutos.caida === 'y'));
});

/** Iguales, salvo que lo que se mide a lo largo de la casa puede correrse hasta 8 cm: es lo que mueve redondear los anchos. */
function parecidos(a, b, ruta = '') {
  if (typeof a === 'number' && typeof b === 'number') { const largo = /(rects?(\.\d+)?\.[02]|(en|focos\.\d+|rotulo|de|a)\.0|puntos\.\d+|zona\.[02]|pellet\.(de|a)|vanos\.\d+(\.hoja)?\.(de|a))$/.test(ruta); return assert.ok(Math.abs(a - b) <= (largo ? 0.0801 : 1e-9), `${ruta}: ${a} y era ${b}`); }
  if (typeof a !== 'object' || !a || !b) return assert.deepEqual(a, b, ruta); assert.deepEqual(Object.keys(a), Object.keys(b), ruta); for (const k of Object.keys(a)) parecidos(a[k], b[k], `${ruta}.${k}`);
}

test('Los anchos van redondeados a 10 cm (Andrés, 27-dic) y suman los 18 m; las cotas salen de los muros y nada importante se achica', () => {
  const v52 = leer('v52'), ancho = (m, id) => { const [a, , c] = m.recintos.find((r) => r.id === id).rects[0]; return c - a; };
  for (const m of altas) {
    for (const [en, dentro] of [[-0.75, (w) => w.de[1] === 0], [10.75, (w) => w.a[1] === 9]]) {
      const p = m.cotas.find((q) => q.eje === 'x' && q.en === en).puntos, ejes = m.muros.filter((w) => w.de[0] === w.a[0] && dentro(w)).map((w) => w.de[0]).sort((a, b) => a - b); assert.deepEqual(p, ejes, 'cada cota, en un muro'); assert.ok(p[0] === 0 && p.at(-1) === 18);
      for (const x of p) assert.ok(Math.abs(x * 10 - Math.round(x * 10)) < 1e-9, `${x} no es redondo`);
    }
    // Ceden el dormitorio principal y los baños; no el de Alicia, el de visitas, la logia ni el espacio común. Los fondos ya eran redondos por dentro.
    for (const id of ['dorm-2', 'dorm-3', 'comun', 'vestidor', ...(m.id === 'v53' ? ['logia', 'visitas'] : [])]) assert.ok(ancho(m, id) >= ancho(v52, id) - 1e-9, id);
    for (const [id, y] of [['bano-2', 3], ['pasillo', 1.2], ['dorm-2', 4.36]]) { const [, b, , d] = m.recintos.find((r) => r.id === id).rects[0]; assert.ok(Math.abs(d - b - y) < 1e-9, id); }
  }
});

/** Lo que cambió de lugar en la suite: baño, vestidor y el muro que comparten los dos baños. */
function sinSuite(x) {
  const ahi = ([a, b]) => a < 4.3 && b < 3.3; x.muros = x.muros.filter((w) => !['t-bano-suite', 't-bano-vestidor', 't-suite', 't-banos', 'closet-vestidor'].includes(w.id)); for (const w of x.muros) w.vanos = w.vanos.filter((v) => !['Baño suite', 'Vestidor'].includes(v.recinto));
  x.recintos = x.recintos.filter((r) => !['bano-suite', 'vestidor'].includes(r.id)); x.recintos.find((r) => r.id === 'bano-2').rects[0][0] = 0; x.muebles = x.muebles.filter((q) => !(q.rect[2] < 4.1 && q.rect[3] < 3.2)); x.cotas.find((q) => q.eje === 'x' && q.en === -0.75).puntos[1] = 0;
  const e = x.electrico; for (const k of ['puntos', 'interruptores']) e[k] = e[k].filter((q) => !ahi(q.en)); e.luces = e.luces.filter((l) => !l.focos?.every?.(ahi)); return x;
}

/** Lo que se corre con el muro entre el estudio y la logia. */
function sinMuroLogia(x) {
  for (const p of x.muros.find((w) => w.id === 't-estudio-logia').vanos) assert.fail(p.recinto); x.muros = x.muros.filter((w) => w.id !== 't-estudio-logia'); for (const w of x.muros) w.vanos = w.vanos.filter((v) => v.recinto !== 'Estudio');
  x.recintos = x.recintos.filter((r) => r.id !== 'estudio'); const l = x.recintos.find((r) => r.id === 'logia'); delete l.rotulo; for (const r of l.rects) r[0] = 0; x.muebles = x.muebles.filter((q) => !(q.rect[0] > 6.3 && q.rect[2] < 9.8 && q.rect[3] < 3.11) && q.tipo !== 'despensa'); x.cotas.find((q) => q.eje === 'x' && q.en === -0.75).puntos[4] = 0;
  const e = x.electrico; for (const i of e.interruptores) if (i.manda.includes('estudio')) i.en = i.espalda = 0; for (const k of e.luces) if (['estudio', 'logia'].includes(k.id)) k.focos = 0; return x;
}

test('La logia recibe 50 cm del estudio (Andrés, 27-dic): cabe un mueble alto para el aseo junto a la lavadora y las puertas se abren sin topar (V53)', () => {
  const v52 = leer('v52'), rec = (m, id) => m.recintos.find((r) => r.id === id).rects;
  for (const m of [leer('v53')]) {
    const L = rec(m, 'logia'), E = rec(m, 'estudio')[0], w = m.muros.find((q) => q.id === 't-estudio-logia'), d = (a, b) => Math.abs(a - b) < 1e-9;
    assert.ok(d(w.de[0], leer('v52').muros.find((q) => q.id === 't-estudio-logia').de[0] - 0.56) && d(L[0][0], w.de[0] + 0.06) && d(L[1][0], L[0][0]) && d(E[2], w.de[0] - 0.06)); assert.ok(Math.abs(L[0][2] - rec(v52, 'logia')[0][2]) < 0.021, 'por el lado de la cocina casi no cambia'); assert.ok(area(L) - area(rec(v52, 'logia')) > 1.4);
    const aseo = m.muebles.find((q) => q.tipo === 'despensa').rect, lava = m.muebles.filter((q) => q.tipo === 'lavadora').map((q) => q.rect); assert.ok(aseo[0] >= L[1][0] && aseo[2] <= lava[0][0] && aseo[3] <= L[1][3] && aseo[2] - aseo[0] >= 0.45, 'al lado de la lavadora');
    const cerro = m.muros.find((q) => q.id === 'norte').vanos.find((q) => q.recinto === 'Logia' && q.tipo === 'puerta'); assert.ok(aseo[1] - (0.1 + cerro.a - cerro.de) > 0.9, 'la puerta al cerro abre con paso');
    const p = m.muros.find((q) => q.id === 'pasillo-cerro').vanos.find((q) => q.recinto === 'Estudio'), i = m.electrico.interruptores.find((q) => q.manda.includes('estudio')).en, pomo = p.bisagra === 'de' ? p.a : p.de; assert.ok(E[2] - p.a >= 0.08 && Math.hypot(i[0] - pomo, i[1] - E[3]) < 0.35, 'el interruptor, junto al pomo');
  }
});

test('Baños contiguos (Andrés, 27-dic, plano 2): WC y lavamanos espalda con espalda en un muro de 15 cm, y el vestidor en la esquina del cerro con el mismo clóset', () => {
  const v52 = leer('v52'), rec = (m, id) => m.recintos.find((r) => r.id === id).rects[0], en = (m, id, tipo) => { const [a, b, c, d] = rec(m, id), q = m.muebles.filter((x) => x.tipo === tipo && x.rect[0] >= a && x.rect[2] <= c && x.rect[1] >= b && x.rect[3] <= d); assert.equal(q.length, 1, `${tipo} en ${id}`); return q[0]; }, ancho = (r) => r[2] - r[0];
  for (const m of altas) {
    const s = rec(m, 'bano-suite'), b = rec(m, 'bano-2'), v = rec(m, 'vestidor'), w = m.muros.find((q) => q.id === 't-banos'), X = w.de[0];
    assert.equal(w.esp, 0.15); assert.ok(Math.abs(X - w.esp / 2 - s[2]) < 1e-9 && Math.abs(X + w.esp / 2 - b[0]) < 1e-9 && !w.vanos.length, 'un solo muro entre los dos baños');
    for (const t of ['wc', 'vanitorio']) { const p = en(m, 'bano-suite', t), q = en(m, 'bano-2', t); assert.ok(p.espalda === 'E' && q.espalda === 'O' && s[2] - p.rect[2] < 0.05 && q.rect[0] - b[0] < 0.05 && Math.min(p.rect[3], q.rect[3]) - Math.max(p.rect[1], q.rect[1]) > 0.3, `${t} espalda con espalda`); }
    const tina = en(m, 'bano-suite', 'tina').rect, wc = en(m, 'bano-suite', 'wc').rect, van = en(m, 'bano-suite', 'vanitorio').rect, eje = (wc[1] + wc[3]) / 2, luz = m.electrico.luces.find((l) => l.id === 'espejo-suite');
    assert.ok(s[2] - tina[2] < 0.05 && Math.abs(ancho(tina) - 1.8) < 1e-9 && eje - tina[3] >= 0.399 && van[1] - eje >= 0.459 && wc[0] - s[0] >= 1.5, 'las distancias de antes'); assert.ok(luz.focos[0][0] === s[2] && Math.abs(luz.focos[0][1] - (van[1] + van[3]) / 2) < 1e-9, 'la luz del espejo lo sigue');
    // Los baños ceden al muro más ancho y al redondeo: 9,5 cm el de la suite, 3,5 el otro.
    assert.ok(ancho(s) > ancho(rec(v52, 'bano-suite')) - 0.1 && ancho(b) > ancho(rec(v52, 'bano-2')) - 0.04 && ancho(v) >= ancho(rec(v52, 'vestidor')) - 1e-9);
    const c = en(m, 'vestidor', 'closet'), v0 = v52.muebles.find((q) => q.adentro); assert.deepEqual(c.adentro, v0.adentro); assert.deepEqual(c.rect.map((q, i) => (i % 2 ? q : q - v[0]).toFixed(3)), v0.rect.map((q, i) => (i % 2 ? q : q - rec(v52, 'vestidor')[0]).toFixed(3)));
    // Ventanas y bajadas del muro del cerro.
    const N = m.muros.find((q) => q.id === 'norte').vanos, vt = N.find((q) => q.recinto === 'Baño suite'), vv = N.find((q) => q.recinto === 'Vestidor'); assert.ok(vt.de > tina[0] && vt.a < tina[2] && vt.abre === 'proyectante', 'sobre la tina'); assert.ok(vv.de - c.rect[2] >= 0.1 && v[2] - vv.a >= 0.1, 'deja muro a los dos lados');
    for (const [x] of m.lluvia.canaletas[0].bajadas) for (const q of N) assert.ok(x < q.de - 0.2 || x > q.a + 0.2, `bajada en ${x} frente a ${q.recinto}`);
    // La puerta abierta no topa con nada y el interruptor queda junto al pomo.
    const p = m.muros.find((q) => q.id === 't-bano-suite').vanos[0], i = m.electrico.interruptores.find((q) => q.donde === 'Baño suite').en, t = m.electrico.puntos.find((q) => /^Toallero/.test(q.para) && q.en[0] === s[0]).en;
    assert.ok(p.oculta && p.bisagra === 'de' && p.de - s[0] < 0.15 && p.a < van[0] - 0.4 && i[0] - p.a > 0 && i[0] - p.a < 0.25); assert.ok(t[1] < 3.18 - (p.a - p.de) - 0.25 && t[1] - tina[3] >= 0.6, 'toallero fuera de la puerta y lejos del agua');
    const j = m.electrico.interruptores.find((q) => q.donde === 'Al entrar a la suite').en, e = m.muros.find((q) => q.id === 't-suite').vanos[0]; assert.ok(j[0] > p.a && Math.hypot(j[0] - 4.1, j[1] - e.de) < 0.3, 'al lado del pomo de la suite');
  }
});

test('Baño exterior (Andrés, 27-dic): se entra por el muro de madera a un recodo, la puerta queda adentro y no se ve desde la mesa', () => {
  for (const m of altas.filter((q) => q.banoAfuera)) {
    const q = m.banoAfuera, [a, b, c, d] = q.rect, { paso } = m.divisor, mesa = m.muebles.filter((x) => x.fuera && x.rect[2] <= m.divisor.rect[0]), [auto] = m.muebles.filter((x) => x.tipo === 'auto').map((x) => x.rect).sort((x, y) => x[0] - y[0]);
    assert.ok(a === m.divisor.rect[2] && paso.a - paso.de >= 0.8 && paso.dintel >= 2.1 && paso.a <= q.tabique, 'del muro hacia los autos, y el paso da al recodo');
    assert.ok(mesa.length && mesa.every((x) => x.rect[1] > q.tabique + 0.2), 'desde la mesa, el muro tapa la puerta'); assert.ok(paso.a - m.quincho.rect[2] < 0 && m.divisor.rect[0] - m.quincho.rect[2] >= 0.85, 'se pasa junto a la parrilla');
    // Tamaños: el recodo deja abrir la puerta y el baño deja usar el WC.
    const ancho = c - q.muro - a, [w] = m.muebles.filter((x) => x.tipo === 'wc' && x.fuera).map((x) => x.rect), [l] = m.muebles.filter((x) => x.tipo === 'lavamanos' && x.fuera).map((x) => x.rect), adentro = q.tabique + q.muro;
    assert.ok(ancho >= 0.95 && q.tabique - b - q.muro >= q.puerta.a - q.puerta.de + 0.1 && d - q.muro - adentro >= 1.25); assert.ok(w[1] - adentro >= 0.6 && (w[0] + w[2]) / 2 - a >= 0.4 && c - q.muro - (w[0] + w[2]) / 2 >= 0.4, 'aire frente al WC y a sus lados'); assert.ok(l[1] >= adentro && l[3] <= w[1] - 0.2 && l[2] <= c - q.muro && l[0] > q.puerta.a);
    assert.ok(q.alto <= m.divisor.alto && q.alto + 0.2 < altoAutos(m.techoAutos, a, b) - m.techoAutos.perfil[1], 'cabe bajo el techo');
    const [v] = tabiqueBano(m)[0].vanos; assert.ok(v.tipo === 'puerta' && v.giro === -1 && v.a - v.de === q.puerta.a - q.puerta.de);
    // Los equipos y los autos.
    const solar = m.electrico.equipos.find((x) => x.tipo === 'solar'); assert.ok(solar.rect[1] >= d + 0.1 && solar.rect[1] - paso.a >= 0.6, 'a 60 cm del paso'); assert.ok(auto[0] - c >= 0.2 && d <= auto[1] + 1.6 && auto[0] - a >= 1.2, 'el conductor abre su puerta más allá del baño');
    for (const x of m.muebles.filter((y) => y.tipo === 'auto')) assert.ok(x.rect[3] <= 6);
    // Se llega caminando desde la terraza.
    const s = solidos(m); let p = [m.divisor.rect[0] - 0.45, (paso.de + paso.a) / 2]; const va = (x, y) => { for (let i = 0; i < 40; i++) p = mover(s, p, (x - p[0]) / 8, (y - p[1]) / 8); return Math.hypot(p[0] - x, p[1] - y) < 0.05; };
    assert.ok(va((q.puerta.de + q.puerta.a) / 2, (paso.de + paso.a) / 2) && va((q.puerta.de + q.puerta.a) / 2, adentro + 0.4), 'se entra'); assert.ok(!va(c + 0.5, adentro + 0.4), 'no se atraviesa el muro');
    assert.match(planta(m).svg, /Baño/); const txt = JSON.stringify(paraLaCasa(m)); for (const k of ['Baño exterior', 'celosia-aluminio', 'puerta-bano-afuera']) assert.ok(txt.includes(k), k);
    assert.ok(m.supuestos.some((x) => /^Baño exterior/.test(x) && /antes de hormigonar/.test(x)), 'el desagüe va antes que el hormigón');
  }
  assert.ok(altas.some((q) => q.banoAfuera));
});

test('Ventanas contra el agua (Andrés, 27-dic): cinta en el vano, botaguas inclinado hacia afuera, cortagotera y espuma de baja expansión', () => {
  const lista = (m) => JSON.stringify(paraLaCasa(m)), antes = lista(leer('v52'));
  for (const m of altas) {
    assert.ok(m.botaguas.sale >= 0.025 && m.botaguas.sale <= 0.05 && m.botaguas.doblez > 0.01);
    const suya = lista(m); for (const k of ['cinta-vanos', 'botaguas', 'espuma-ventana']) { assert.ok(suya.includes(`"clave":"${k}"`), k); assert.ok(!antes.includes(`"clave":"${k}"`), `${k} en la V52`); }
    assert.equal(loQueEs(m, { mat: 'marco', p: [5, 9, 1], de: { botaguas: true } }), 'botaguas');
    assert.deepEqual(loQueLleva(m, 'botaguas', { p: [5, 9, 1], de: { botaguas: true } }).claves, ['cinta-vanos', 'espuma-ventana', 'sello-ventana']);
  }
});

test('Muros en siding pizarra (Andrés, 27-dic): tabla horizontal en las fachadas, techo en zinc', () => {
  for (const m of altas) {
    assert.equal(m.revestimiento, 'pizarra'); const f = fachada(m, m.fachadas[0]).svg, antes = fachada(leer('v52'), leer('v52').fachadas[0]).svg;
    assert.match(f, /<pattern id="tablas" width="1" height="0\.158"/); assert.match(f, /<path d="M0 0H1"/); assert.match(antes, /<pattern id="tablas" width="0\.18" height="1"/);
    assert.equal(loQueEs(m, { mat: 'pizarra', p: [5, 9, 1] }), 'siding-pizarra'); assert.equal(loQueEs(m, { mat: 'cubierta', p: [5, 5, 3], techo: true }), 'zinc-negro');
    assert.equal(loQueLleva(m, 'siding-pizarra', { p: [5, 9, 1] }).claves[0], 'siding-pizarra'); assert.equal(loQueLleva(leer('v52'), 'zinc-negro', { p: [5, 9, 1] }).claves[0], 'zinc-negro');
  }
});

test('Dormitorio de visitas: TV centrada frente a la cama, con su enchufe detrás, sin topar la puerta ni a quien pasa por los pies', () => {
  for (const m of altas) {
    const [a, b, c, d] = m.recintos.find((r) => r.id === 'dorm-3').rects[0], suyos = m.muebles.filter((q) => q.rect[0] >= a && q.rect[2] <= c && q.rect[1] >= b && q.rect[3] <= d), tv = suyos.find((q) => q.tipo === 'tv'), cama = suyos.find((q) => q.tipo === 'cama').rect, [x0, y0, x1, y1] = tv.rect;
    assert.ok(Math.abs((y0 + y1) / 2 - (cama[1] + cama[3]) / 2) < 1e-9, 'al centro de la cama'); assert.ok(c - x1 < 0.05 && tv.z[0] >= 1 && x0 - cama[2] >= 0.45, 'colgada, y se pasa por los pies');
    assert.ok(Math.abs(Math.hypot(y1 - y0, tv.z[1] - tv.z[0]) / 0.0254 - 43) < 1, 'pulgadas');
    assert.ok(m.electrico.puntos.some((q) => q.tipo === 'enchufe' && q.en[0] === c && q.en[1] > y0 && q.en[1] < y1 && q.alto > tv.z[0] && q.alto < tv.z[1]), 'enchufe detrás');
    const p = m.muros.find((w) => w.id === 'pasillo-frente').vanos.find((v) => v.recinto === 'Dormitorio 3'); assert.ok(y0 >= b + p.a - p.de + 0.3, 'la puerta abre sin toparla');
  }
});

test('La viga de fierro del living queda oculta, no topa un foco y sus postes caben en los muros, lejos de puertas y ventanas', () => {
  for (const m of altas.filter((q) => q.vigas.apoyo)) {
    const v = vigaApoyo(m), medio = v.ala / 2;
    for (const y of [v.y - medio, v.y + medio]) { assert.ok(v.z0 - altoCieloRaso(m, y) >= 0.0125, `asoma bajo el cielo: ${(v.z0 - altoCieloRaso(m, y)).toFixed(4)}`); assert.ok(v.z1 <= altoTecho(m, y) - m.alturas.espesorTecho + 1e-9, 'topa el techo'); }
    for (const [x, y] of m.cieloRaso.focos) assert.ok(x < v.x[0] || Math.abs(y - v.y) >= medio + m.electrico.foco.d / 2 + 0.1, `foco ${x}, ${y}`);
    for (const x of v.x) {
      const w = m.muros.find((q) => q.de[0] === x && q.a[0] === x && Math.min(q.de[1], q.a[1]) < v.y - 0.1 && Math.max(q.de[1], q.a[1]) > v.y + 0.1);
      assert.ok(w && w.esp >= v.poste + 0.04, `el poste no cabe en el muro de x ${x}`); for (const h of w.vanos ?? []) assert.ok(v.y < h.de - 0.2 || v.y > h.a + 0.2, `poste en un vano de ${w.id}`);
    }
    for (const [, a, b] of m.vigas.tramos.filter(([x]) => x > v.x[0])) assert.ok(v.y - a <= 5.25 && b - v.y <= 5.25, 'ningún tramo pasa de 5,25 m');
  }
});
