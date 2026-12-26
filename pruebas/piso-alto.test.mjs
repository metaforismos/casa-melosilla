// Versiones de prueba con el piso en alto (`terreno.piso`, idea de Franklin): que la tierra, los pilotes, la baranda y los accesos calcen entre sí.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { cajas, guardapolvos, aLaObra, altoCieloRaso, altoTecho, altoTerreno, areaPasto, conHuecos, dentroDe, desnivel, enPasto, matasDe, piezasAfuera, piezasPiso, plantasDe, proyectar, techos, vigaApoyo } from '../publico/geometria.js';
import { corte, excavacion, fachada, planta } from '../publico/dibujo.js';
import { enElPiso, repartir } from '../publico/dia.js';
import { mover, nivel, solidos } from '../publico/paseo.js';
import { paradas } from '../publico/tresd.js';
import { ultima } from '../herramientas/ficha.mjs';

const leer = (v) => JSON.parse(readFileSync(new URL(`../modelo/${v}.json`, import.meta.url)));
const altas = readdirSync(new URL('../modelo/', import.meta.url)).filter((f) => /^v\d+p?\.json$/.test(f)).map((f) => leer(f.slice(0, -5))).filter((m) => m.terreno?.piso);

test('Una versión de prueba no reemplaza a la última: la página abre en la decidida y cada una tiene sus materiales', () => {
  assert.match(ultima(), /^v\d+$/); assert.equal(JSON.parse(readFileSync(new URL('../publico/materiales.json', import.meta.url))).version, ultima());
  for (const m of altas.filter((q) => q.id.endsWith('p'))) assert.equal(JSON.parse(readFileSync(new URL(`../publico/materiales-${m.id}.json`, import.meta.url))).version, m.id);
  assert.equal(piezasPiso(leer(ultima())).length, altas.some((m) => m.id === ultima()) ? piezasPiso(leer(ultima())).length : 0);
});

for (const m of altas) {
  const p = m.pilotes, base = -m.alturas.losa, piezas = piezasPiso(m), de = (es) => piezas.filter((q) => q.es === es), terraza = m.exterior.find((e) => e.tipo === 'terraza').rect, rampa = m.exterior.find((e) => e.baja);

  test(`${m.id}: donde no hay pilotes el piso se apoya en el suelo, y ningún terreno queda más alto que el piso junto a la obra`, () => {
    assert.ok(altoTerreno(m, p.desde - 0.15) >= 0 && altoTerreno(m, p.desde + 0.3) < 0, 'la viga de fundación va donde el cerro toca el piso');
    for (let x = -6; x < 40; x += 0.7) for (let y = -10; y < 20; y += 0.7) { const queda = altoTerreno(m, y, x); if (aLaObra(m, x, y) <= 1) assert.ok(queda <= 1e-9, `${x}, ${y}`); assert.ok(queda >= -m.terreno.piso - 1e-9); }
    assert.ok(excavacion(m).volumen < excavacion({ ...m, terreno: { ...m.terreno, piso: 0 } }).volumen / 2, 'se saca menos de la mitad de tierra');
  });

  test(`${m.id}: cada pilote va del suelo a la viga, bajo la casa o la terraza, y lejos del tronco de los árboles que se quedan`, () => {
    const l = de('pilote'); assert.equal(l.length, p.x.length);
    for (const q of l) { const [a, b, c, d] = q.r0; assert.ok(a >= -0.1 && c <= terraza[2] && d < 9.1); assert.ok(Math.abs(q.z1 - (base - p.vigueta[1] - p.maestra[1])) < 1e-9 && q.z1 - q.z0 > 0.4); for (const t of m.arboles.filter((k) => k.destino === 'se queda')) assert.ok(Math.hypot((a + c) / 2 - t.en[0], (b + d) / 2 - t.en[1]) - t.tronco / 2 - p.dado / 2 >= 0.5, t.nombre); }
    // Medidas de Franklin (25-dic), con pilotes cada 2 m. La IPE 140 no aguanta más de 2,70 m: `docs/revision/calculos/pilotes/franklin.py`.
    assert.deepEqual([p.lado, p.maestra, p.vigueta, p.cada], [0.15, [0.073, 0.14], [0.05, 0.15], 1.5]); assert.ok(p.x.slice(1).every((x, i) => x - p.x[i] <= 2 + 1e-9) && p.largo[1] - p.x.at(-1) <= 0.45 && p.x[0] - p.largo[0] <= 0.45, 'pilotes muy separados para la viga maestra');
    const [mae] = de('maestra'), vig = de('vigueta'); assert.ok(vig.slice(1).every((q, i) => q.r0[0] - vig[i].r0[0] <= p.cada + 1e-9), 'viguetas cada 1,50 m o menos');
    for (const q of vig) assert.ok(Math.abs(q.z0 - mae.z1) < 1e-9 && q.r0[3] > mae.r0[3] && q.r0[1] <= p.desde + 0.151, 'cada vigueta descansa en la maestra y llega a la viga de fundación');
    const tapa = de('tapa'); assert.ok(tapa.length === 2 && tapa.every((q) => q.mat === 'fibro' && Math.abs(q.z1 - vig[0].z0) < 1e-9 && q.r0[0] <= 0 && q.r0[2] >= 18.1) && tapa[0].r0[3] <= mae.r0[1] && tapa[1].r0[1] >= mae.r0[3], 'el fibrocemento tapa el plumavit por debajo en toda la casa');
    // Simétricos respecto del centro del living comedor (Andrés: «simetría es importante»).
    const v = m.muros.filter((w) => w.ext === 'S').flatMap((w) => w.vanos).filter((k) => ['Living', 'Comedor'].includes(k.recinto)), centro = (Math.min(...v.map((k) => k.de)) + Math.max(...v.map((k) => k.a))) / 2;
    const s = p.x.filter((x) => x > 10.7 && x < 18.1); assert.ok(Math.abs((s[0] + s.at(-1)) / 2 - centro) < 0.05 && p.x.slice(0, -1).every((x, i, a) => !i || Math.abs(x - a[i - 1] - 2) < 1e-9));
  });

  test(`${m.id}: la baranda cierra todo borde a más de 1 m del suelo, mide 95 cm y no deja pasar 12,5 cm`, () => {
    const { alto, cada, tramos } = m.baranda, e = m.escalera.rect; assert.ok(alto >= 0.95 && cada <= 0.125);
    for (let x = terraza[0] + 0.1; x < terraza[2]; x += 0.05) assert.ok(tramos.some(([a, b, c, d]) => b === d && x >= a - 0.05 && x <= c + 0.05) || (x >= e[0] - 0.05 && x <= e[2] + 0.05), `frente abierto en ${x}, donde no hay gradas`);
    const [, , , fin] = tramos.find(([a, b, c, d]) => a === c); assert.ok(fin >= 9); // y el costado de la rampa
    const s = solidos(m); assert.ok(mover(s, [19, 8.5], 0, 3)[1] < 9.05, 'caminando no se cae por el frente');
  });

  test(`${m.id}: por la rampa se sube a los autos y de ahí se entra sin escalones; por las gradas se baja al claro`, () => {
    const [a, b, , d] = rampa.rect, pend = rampa.baja / (d - b); assert.ok(pend <= 0.15, `${(pend * 100).toFixed(0)} %`); assert.ok(Math.abs(nivel(m, a + 3, d - 0.01) - (altoTerreno(m, d + 1) + base)) < 0.05, 'termina a ras del suelo'); assert.ok(Math.abs(desnivel(rampa, b)) < 1e-9);
    const s = solidos(m), pasos = [[27, 13], [27, 5.7], [21, 5.3], [18.6, 3.8]]; let en = [27, 15], z = nivel(m, ...en);
    for (const q of pasos) { const n = 60, de2 = en; for (let i = 1; i <= n; i++) { en = mover(s, en, (q[0] - de2[0]) / n, (q[1] - de2[1]) / n); const k = nivel(m, ...en); assert.ok(Math.abs(k - z) < 0.14, `escalón de ${(k - z).toFixed(2)} m en ${en}`); z = k; } }
    assert.ok(Math.abs(z + 0.02) < 1e-9 && Math.hypot(en[0] - 18.6, en[1] - 3.8) < 0.4, `${en}`);
    const { rect: e, peldanos } = m.escalera, alza = (-0.02 - (altoTerreno(m, e[3]) + base)) / peldanos, pisada = (e[3] - e[1]) / (peldanos - 1); assert.ok(alza <= 0.18 && pisada >= 0.28 - 1e-9 && e[2] - e[0] >= 1.1 && 2 * alza + pisada >= 0.6 && 2 * alza + pisada <= 0.645, `alzada ${alza}, pisada ${pisada}`);
    const f = mover(s, [(e[0] + e[2]) / 2, 8.5], 0, 3.5); assert.ok(f[1] > 11.9 && Math.abs(nivel(m, ...f) - (base - m.terreno.piso)) < 0.02, 'se llega al claro');
    for (const t of m.arboles) assert.ok(Math.hypot(Math.max(e[0] - t.en[0], 0, t.en[0] - e[2]), Math.max(e[1] - t.en[1], 0, t.en[1] - e[3])) > 1, `${t.nombre} estorba la escalera`);
  });

  test(`${m.id}: las gradas llevan jardineras escalonadas al lado (Franklin), pegadas a la terraza y sin comerse la entrada de los autos`, () => {
    const e = m.escalera.rect, l = m.jardineras; assert.ok(l.length === 3 && l.every((q, i) => q.rect[0] === e[2] && q.rect[2] <= rampa.rect[0] && (!i || (q.rect[1] === l[i - 1].rect[3] && q.alto < l[i - 1].alto))) && l[0].rect[1] === e[1] && l.at(-1).rect[3] === e[3]);
    for (const q of l) { const g = nivel(m, e[0] + 0.5, (q.rect[1] + q.rect[3]) / 2); assert.ok(Math.abs(q.alto - g) < 0.25 && q.alto > base - m.terreno.piso, 'a la altura de los peldaños'); }
    assert.equal(matasDe(m).length, plantasDe(m).length + 6); for (const [u, v, z] of matasDe(m)) assert.ok(!enPasto(m, u, v) && (z === undefined || l.some((q) => u > q.rect[0] && u < q.rect[2] && v > q.rect[1] && v < q.rect[3])));
  });

  // Andrés, 26-dic: una rampa al pasto se sacó porque no dejaba espacio para girar ni para salir retrocediendo.
  test(`${m.id}: los dos autos entran de frente y salen retrocediendo, con 80 cm libres por lado y sin pisar el pasto`, () => {
    const obra = [terraza, m.escalera.rect, ...m.jardineras.map((q) => q.rect)], arboles = m.arboles.filter((a) => a.destino !== 'se saca' && a.n !== 7), [w0, , w1, pie] = rampa.rect, L = m.claro.borde; // el árbol 7 cae dentro de la terraza
    const alRect = ([a, b, c, d], [x, y]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d)), alTramo = ([x, y], [a, c], [d, e]) => { const u = d - a, v = e - c, t = Math.min(1, Math.max(0, ((x - a) * u + (y - c) * v) / (u * u + v * v))); return Math.hypot(x - a - t * u, y - c - t * v); };
    // Un Outback (4,87 × 1,88 m) por su eje trasero, con `t` hacia dónde mira: lo que le sobra, o -1 si una rueda pisa el pasto o se sale del claro. La trompa puede asomar 70 cm del borde de la rampa.
    const punto = (x, y, t, u, v) => [x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t)], sobra = (x, y, t) => {
      let min = 9; for (const u of [0, 2.75]) for (const v of [-0.8, 0.8]) if (enPasto(m, ...punto(x, y, t, u, v))) return -1;
      for (let u = -1.05; u <= 3.83; u += 0.488) for (const v of [-0.94, 0.94]) { const q = punto(x, y, t, u, v); if (!dentroDe(L, ...q) && !(q[0] >= w0 && q[0] <= w1 + 0.7 && q[1] <= pie + 0.1)) return -1; min = Math.min(min, ...obra.map((r) => alRect(r, q)), ...arboles.map((a) => Math.hypot(q[0] - a.en[0], q[1] - a.en[1]) - a.tronco / 2), ...(q[1] > pie + 0.2 ? L.map((p, i) => alTramo(q, p, L[(i + 1) % L.length])) : [])); }
      return min;
    };
    const R = 5, salida = -Math.PI - Math.atan2(1.8, 4.4); // radio al centro del eje trasero, unos 5,5 m por fuera
    for (const [X, giro] of m.muebles.filter((q) => q.tipo === 'auto').map((q, i) => [(q.rect[0] + q.rect[2]) / 2, [65, 50][i]])) {
      let min = 9, x, y, t; for (let i = 0; i <= 40; i++) { const g = (((giro * Math.PI) / 180) * i) / 40; [x, y, t] = [X + R - R * Math.cos(g), 13 + R * Math.sin(g), -Math.PI / 2 - g]; min = Math.min(min, sobra(x, y, t)); } // retrocede con la cola al oriente
      while (t > salida) { t -= 0.04; x += 0.2 * Math.cos(t); y += 0.2 * Math.sin(t); min = Math.min(min, sobra(x, y, t)); } // y sale de frente, doblando hacia la huella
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
    const alBorde = (q) => (enPasto(m, ...q) ? 0 : Math.min(...m.pasto.panos.flatMap((b) => b.map((k, i) => alTramo(q, k, b[(i + 1) % b.length]))))); assert.ok(Math.abs(areaPasto(m) - 229) < 3, `${areaPasto(m)} m²`);
    const quedan = m.arboles.filter((k) => k.destino === 'se queda'), alCamino = (q) => Math.min(...h.slice(1).map((k, i) => alTramo(q, h[i], k))), rampa = (x, y) => (x > 23.4 && y < 17) || [...m.jardineras, m.escalera].some(({ rect: [a, b, c, d] }) => x > a && x < c && y > b && y < d); let cabe = 0, hay = 0;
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
    const abren = m.muros.filter((w) => w.ext).flatMap((w) => w.vanos).filter((v) => v.tipo === 'ventana' && (v.hoja || v.abre)); assert.equal(abren.length, 13);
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

  test(`${m.id}: la piscina (Andrés) queda a ras del pasto, al centro del living, lejos de troncos y pilotes, y deja libres los autos`, () => {
    const [a, b, c, d] = m.piscina.rect, g = m.piscina.borde, lejos = ([x, y]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d)), [h] = m.claro.huellas;
    const v = m.muros.filter((w) => w.ext === 'S').flatMap((w) => w.vanos).filter((k) => ['Living', 'Comedor'].includes(k.recinto)), centro = (Math.min(...v.map((k) => k.de)) + Math.max(...v.map((k) => k.a))) / 2; assert.ok(Math.abs((a + c) / 2 - centro) < 0.05);
    for (const t of m.arboles.filter((k) => k.destino !== 'se saca')) assert.ok(lejos(t.en) - t.tronco / 2 >= (t.destino === 'se queda' ? 2.5 : 1.5), `${t.nombre} a ${lejos(t.en).toFixed(2)} m`);
    assert.ok(b - (m.pilotes.y + m.pilotes.dado / 2) >= m.piscina.hondo, 'la excavación no descalza los pilotes');
    for (const [x, y] of [[a - g, b - g], [c + g, b - g], [a - g, d + g], [c + g, d + g]]) assert.ok(enPasto(m, x, y), `pasto alrededor en ${x}, ${y}`);
    for (const [i, q] of h.slice(1).entries()) for (let t = 0; t <= 1; t += 0.02) assert.ok(lejos([h[i][0] + (q[0] - h[i][0]) * t, h[i][1] + (q[1] - h[i][1]) * t]) > m.claro.ancho / 2 + g);
    const p = proyectar(m, m.cortes.find((k) => k.eje === 'x' && k.pos > a && k.pos < c)).piezas.filter((k) => k.clase === 'agua'); assert.ok(p.length === 1 && Math.abs(Math.max(...p[0].pts.map((q) => q[1])) - (base - m.terreno.piso - m.piscina.agua)) < 0.02, 'a nivel del suelo de abajo, no del piso');
  });

  test(`${m.id}: los listones tapan los pilotes de punta a punta sin tocar el suelo, con malla contra brasas detrás y las plantas aparte`, () => {
    const l = de('celosia').filter((q) => q.r0[1] === p.celosia.y), k = p.celosia, frente = Math.max(...m.cuerpos.map((q) => q.rect[3]));
    assert.ok(l[0].r0[0] <= 0.01 && l.at(-1).r0[2] >= terraza[2] - 0.1 && l.slice(1).every((q, i) => q.r0[0] - l[i].r0[2] <= 0.05), 'sin hoyos por donde se vea o entre un niño');
    for (const q of de('celosia')) assert.ok(q.z0 - (altoTerreno(m, q.r0[1]) + base) >= 0.05 && q.z1 <= base && q.r0[3] <= frente, 'la madera no toca la tierra ni asoma de la casa');
    assert.ok(k.y > p.y + p.dado / 2 - 0.35 && de('malla').length === 2 && de('malla').every((q) => Math.abs(q.z0 - (altoTerreno(m, q.r0[3]) + base)) < 0.6));
    for (const [x, y] of plantasDe(m)) assert.ok(y - k.y >= 0.8 && x < m.escalera.rect[0] - 0.3 && x > m.grava[0] && y < m.grava[3] && !enPasto(m, x, y), `mata en ${x}`);
    assert.ok(m.plantas.alto <= m.terreno.piso, 'no tapan las ventanas');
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
    assert.ok(mando[0] - piano[2] > 0.2 && d - piano[3] <= 0.06 && piano[3] < m.pilotes.desde, 'contra el muro del pasillo, sobre el suelo'); assert.ok(banca[3] < piano[1] && banca[1] - uno('escritorio')[3] > 1.1, 'paso entre la banqueta y el escritorio');
  });

  test(`${m.id}: hay guardapolvo en todas las piezas menos los baños, sin cruzar puertas ni pasos, y sigue por las puertas escondidas`, () => {
    const l = guardapolvos(m), junto = (id) => l.filter(({ rect: [a, b, c, d] }) => m.recintos.find((r) => r.id === id).rects.some(([e, f, g, h]) => (a + c) / 2 > e && (a + c) / 2 < g && (b + d) / 2 > f && (b + d) / 2 < h));
    for (const r of m.recintos) assert.equal(junto(r.id).length > 0, !m.interior.lisos.includes(r.id), r.id);
    // El estudio a mano: su contorno menos la puerta, que ahí no va a ras.
    assert.ok(Math.abs(junto('estudio').reduce((s, q) => s + q.l, 0) - (2 * (3.26 + 3) - 0.9)) < 0.01); const ocultas = m.muros.flatMap((w) => w.vanos).filter((v) => v.oculta); assert.equal(new Set(l.filter((q) => q.puerta).map((q) => q.puerta)).size, ocultas.length);
    for (const w of m.muros) for (const v of w.vanos.filter((q) => q.tipo !== 'ventana')) { const f = w.de[0] === w.a[0] ? w.de[0] : w.de[1], enX = w.de[1] === w.a[1]; for (const q of l) if (!q.puerta) { const [p, s, n] = enX ? [q.rect[0], q.rect[2], (q.rect[1] + q.rect[3]) / 2] : [q.rect[1], q.rect[3], (q.rect[0] + q.rect[2]) / 2]; if (Math.abs(n - f) < w.esp / 2 + 0.03) assert.ok(s <= v.de + 0.001 || p >= v.a - 0.001, `${w.id}: cruza una puerta`); } }
    assert.equal(guardapolvos(leer('v52')).length, 0);
  });

  test(`${m.id}: la casa es la V52: cambian el terreno, los accesos, lo que la sostiene, las lucarnas del pasillo, la viga de fierro del living, la TV de las visitas, cómo se abren tres ventanas, la del frente de la suite y la alta del comedor, el estudio y los guardapolvos`, () => {
    const igual = (n) => { const x = structuredClone(n); for (const k of ['id', 'nombre', 'fecha', 'resumen', 'supuestos', 'miradas', 'terreno', 'pilotes', 'baranda', 'escalera', 'jardineras', 'franja', 'pasto', 'piscina', 'plantas', 'grava', 'lucarnas', 'arboles']) delete x[k]; for (const w of x.muros) if (['pasillo-cerro', 'pasillo-frente', 't-suite'].includes(w.id)) delete w.alto; x.cieloInclinado = x.cieloInclinado.filter((r) => r !== 'pasillo'); x.recintos.find((r) => r.id === 'pasillo').rotulo = 0; x.electrico.luces.find((l) => l.id === 'pasillo').focos = 0; for (const q of x.electrico.puntos) if (['humo', 'red'].includes(q.tipo) && q.en[1] === 3.82) q.en = q.alto = 0; x.cortes.find((k) => k.id === 'A').pos = 0; for (const q of x.cotas) if (q.eje === 'x' && q.en > 9) q.en = 0; delete x.claro.rotulos; delete x.vigas.apoyo; for (const v of x.muros.flatMap((w) => w.vanos)) { const h = v.hoja ?? v; if (v.tipo === 'ventana' && (h.abre === 'abatible' || !v.hoja)) { delete h.abre; delete h.bisagra; } if (v.recinto === 'Dormitorio principal' && v.de === 0.65) { delete v.hoja; delete v.hojas; } if (v.recinto === 'Comedor, vidrio alto del costado') delete v.hojas; } x.exterior = x.exterior.filter((e) => e.tipo !== 'acceso'); delete x.interior.guardapolvo; x.muebles = x.muebles.filter((q) => !(q.tipo === 'tv' && q.espalda === 'E') && !['divan', 'piano', 'banqueta', 'guitarra', 'estanteria'].includes(q.tipo)); for (const q of x.electrico.puntos) if (/estudio|guitarra/.test(q.para ?? '') || (q.en[1] === 0.1 && /(Sobre|Bajo) el escritorio$/.test(q.para ?? ''))) q.en = q.para = q.alto = 0; x.electrico.puntos = x.electrico.puntos.filter((q) => !(q.tipo === 'enchufe' && q.en[0] === 10.74)); return x; };
    // De los árboles cambia uno: el que quedaba frente a la piscina se saca (Andrés).
    const otros = (n) => n.arboles.filter((a) => a.n !== 1); assert.deepEqual(otros(m), otros(leer('v52'))); assert.equal(m.arboles.find((a) => a.n === 1).destino, 'se saca');
    assert.deepEqual(igual(m), igual(leer('v52'))); assert.deepEqual({ ...m.terreno, piso: undefined }, { ...leer('v52').terreno, piso: undefined });
  });
}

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
    assert.ok(piezasPiso(m).some((q) => q.es === 'cimiento' && v.y - v.poste / 2 > q.r0[1] && v.y + v.poste / 2 < q.r0[3]), 'los postes caen en la viga de fundación');
    for (const [, a, b] of m.vigas.tramos.filter(([x]) => x > v.x[0])) assert.ok(v.y - a <= 5.25 && b - v.y <= 5.25, 'ningún tramo pasa de 5,25 m');
  }
});
