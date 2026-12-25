// Versiones de prueba con el piso en alto (`terreno.piso`, idea de Franklin): que la tierra, los pilotes, la baranda y los accesos calcen entre sí.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { aLaObra, altoTerreno, areaDe, dentroDe, desnivel, piezasAfuera, piezasPiso } from '../publico/geometria.js';
import { corte, excavacion, fachada, planta } from '../publico/dibujo.js';
import { mover, nivel, solidos } from '../publico/paseo.js';
import { paradas } from '../publico/tresd.js';
import { ultima } from '../herramientas/ficha.mjs';

const leer = (v) => JSON.parse(readFileSync(new URL(`../modelo/${v}.json`, import.meta.url)));
const altas = readdirSync(new URL('../modelo/', import.meta.url)).filter((f) => /^v\d+p?\.json$/.test(f)).map((f) => leer(f.slice(0, -5))).filter((m) => m.terreno?.piso);

test('Una versión de prueba no reemplaza a la última: la página abre en la decidida y los materiales son de esa', () => {
  assert.match(ultima(), /^v\d+$/); assert.equal(JSON.parse(readFileSync(new URL('../publico/materiales.json', import.meta.url))).version, ultima());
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
    for (const q of l) { const [a, b, c, d] = q.r0; assert.ok(a >= -0.1 && c <= terraza[2] && d < 9.1); assert.ok(Math.abs(q.z1 - (base - p.viga[1])) < 1e-9 && q.z1 - q.z0 > 0.4); for (const t of m.arboles.filter((k) => k.destino === 'se queda')) assert.ok(Math.hypot((a + c) / 2 - t.en[0], (b + d) / 2 - t.en[1]) - t.tronco / 2 - p.dado / 2 >= 0.5, t.nombre); }
    const v0 = p.vigas; assert.ok(p.x.every((x) => v0.includes(x)) && v0.slice(1).every((x, i) => x - v0[i] <= 2.5), 'la losa colaborante pide un apoyo cada 2,50 m o menos');
    // Simétricos respecto del centro del living comedor (Andrés: «simetría es importante»).
    const v = m.muros.filter((w) => w.ext === 'S').flatMap((w) => w.vanos).filter((k) => ['Living', 'Comedor'].includes(k.recinto)), centro = (Math.min(...v.map((k) => k.de)) + Math.max(...v.map((k) => k.a))) / 2;
    const s = p.x.filter((x) => x > 10.7 && x < 18.1); assert.ok(Math.abs((s[0] + s.at(-1)) / 2 - centro) < 0.05 && p.x.slice(1, 6).every((x, i, a) => !i || Math.abs(x - a[i - 1] - 3.6) < 1e-9));
  });

  test(`${m.id}: la baranda cierra todo borde a más de 1 m del suelo, mide 95 cm y no deja pasar 12,5 cm`, () => {
    const { alto, cada, tramos } = m.baranda, e = m.escalera.rect; assert.ok(alto >= 0.95 && cada <= 0.125);
    for (let x = terraza[0] + 0.1; x < terraza[2]; x += 0.05) assert.ok(tramos.some(([a, b, c, d]) => b === d && x >= a - 0.05 && x <= c + 0.05) || (x >= e[0] - 0.05 && x <= e[2] + 0.05), `frente abierto en ${x}`);
    const [, , , fin] = tramos.find(([a, b, c, d]) => a === c); assert.ok(fin >= 9); // y el costado de la rampa
    const s = solidos(m); assert.ok(mover(s, [19, 8.5], 0, 3)[1] < 9.05, 'caminando no se cae por el frente');
  });

  test(`${m.id}: por la rampa se sube a los autos y de ahí se entra sin escalones; por la escalera se baja al claro`, () => {
    const [a, b, , d] = rampa.rect, pend = rampa.baja / (d - b); assert.ok(pend <= 0.15, `${(pend * 100).toFixed(0)} %`); assert.ok(Math.abs(nivel(m, a + 3, d - 0.01) - (altoTerreno(m, d + 1) + base)) < 0.05, 'termina a ras del suelo'); assert.ok(Math.abs(desnivel(rampa, b)) < 1e-9);
    const s = solidos(m), pasos = [[27, 13], [27, 5.7], [21, 5.3], [18.6, 3.8]]; let en = [27, 15], z = nivel(m, ...en);
    for (const q of pasos) { const n = 60, de2 = en; for (let i = 1; i <= n; i++) { en = mover(s, en, (q[0] - de2[0]) / n, (q[1] - de2[1]) / n); const k = nivel(m, ...en); assert.ok(Math.abs(k - z) < 0.14, `escalón de ${(k - z).toFixed(2)} m en ${en}`); z = k; } }
    assert.ok(Math.abs(z + 0.02) < 1e-9 && Math.hypot(en[0] - 18.6, en[1] - 3.8) < 0.4, `${en}`);
    const { rect: e, peldanos } = m.escalera, alza = (-0.02 - (altoTerreno(m, e[3]) + base)) / peldanos, pisada = (e[3] - e[1]) / (peldanos - 1); assert.ok(alza <= 0.18 && pisada >= 0.28 - 1e-9 && e[2] - e[0] >= 1.1);
    const f = mover(s, [(e[0] + e[2]) / 2, 8.5], 0, 3.5); assert.ok(f[1] > 11.9 && Math.abs(nivel(m, ...f) - (base - m.terreno.piso)) < 0.02, 'se llega al claro');
    for (const t of m.arboles) assert.ok(Math.hypot(Math.max(e[0] - t.en[0], 0, t.en[0] - e[2]), Math.max(e[1] - t.en[1], 0, t.en[1] - e[3])) > 1, `${t.nombre} estorba la escalera`);
  });

  test(`${m.id}: a pie se mira desde la altura de una persona, y ninguna vista sale rota`, () => {
    for (const q of paradas(m).filter((k) => k.de[2] < 3)) { const ojos = q.de[2] - nivel(m, q.de[0], q.de[1]); assert.ok(ojos > 1.35 && ojos < 1.9, `${q.id}: ojos a ${ojos.toFixed(2)} m`); }
    for (const d of [planta(m), ...m.fachadas.map((f) => fachada(m, f)), ...m.cortes.map((c) => corte(m, c))]) assert.ok(!/NaN|undefined|Infinity/.test(d.svg));
    assert.ok(piezasAfuera(m).length > 10);
  });

  test(`${m.id}: el pasto llega de la casa al sendero y deja libres los autos, el paso al bosque y los troncos`, () => {
    const b = m.pasto.borde, [h] = m.claro.huellas, alTramo = ([x, y], [a, c], [d, e]) => { const u = d - a, v = e - c, t = Math.min(1, Math.max(0, ((x - a) * u + (y - c) * v) / (u * u + v * v))); return Math.hypot(x - a - t * u, y - c - t * v); };
    const alBorde = (q) => (dentroDe(b, ...q) ? 0 : Math.min(...b.map((k, i) => alTramo(q, k, b[(i + 1) % b.length])))); assert.ok(Math.abs(areaDe(b) - 150) < 5);
    for (let y = 0; y < 20; y += 0.1) for (let x = -4; x < 32; x += 0.1) if (dentroDe(b, x, y)) {
      assert.ok(![...m.cuerpos, ...m.exterior].some(({ rect: [a, c, d, e] }) => x > a && x < d && y > c && y < e), `sobre la obra en ${x}, ${y}`);
      assert.ok(h.slice(1).every((q, i) => alTramo([x, y], h[i], q) >= m.claro.ancho / 2), `sobre la bajada de los autos en ${x}, ${y}`);
      assert.ok(!(x > 23.9 && x < 30.1), 'libre delante de la rampa');
    }
    for (const a of m.arboles.filter((k) => k.destino === 'se queda')) assert.ok(alBorde(a.en) >= 1.5, `${a.nombre}: pasto a ${alBorde(a.en).toFixed(2)} m`);
    assert.ok(planta(m).svg.includes('Pasto, 150 m²'));
  });

  test(`${m.id}: todas las ventanas que se abren son proyectantes (Andrés), y cada dormitorio tiene la suya`, () => {
    const abren = m.muros.filter((w) => w.ext).flatMap((w) => w.vanos).filter((v) => v.tipo === 'ventana' && (v.hoja || v.abre)); assert.equal(abren.length, 12);
    for (const v of abren) assert.ok(((v.hoja ?? v).abre ?? 'proyectante') === 'proyectante' && !(v.hoja ?? v).bisagra, v.recinto);
    for (const r of ['Dormitorio principal', 'Dormitorio Alicia', 'Dormitorio 3']) assert.ok(abren.some((v) => v.recinto === r), r);
  });

  test(`${m.id}: la casa es la V52: cambian el terreno, los accesos, lo que la sostiene y cómo se abren tres ventanas`, () => {
    const igual = (n) => { const x = structuredClone(n); for (const k of ['id', 'nombre', 'fecha', 'resumen', 'supuestos', 'miradas', 'terreno', 'pilotes', 'baranda', 'escalera', 'pasto']) delete x[k]; delete x.claro.rotulos; for (const v of x.muros.flatMap((w) => w.vanos)) { const h = v.hoja ?? v; if (v.tipo === 'ventana' && (h.abre === 'abatible' || !v.hoja)) { delete h.abre; delete h.bisagra; } } x.exterior = x.exterior.filter((e) => e.tipo !== 'acceso'); return x; };
    assert.deepEqual(igual(m), igual(leer('v52'))); assert.deepEqual({ ...m.terreno, piso: undefined }, { ...leer('v52').terreno, piso: undefined });
  });
}
