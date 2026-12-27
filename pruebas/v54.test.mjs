// V54 (Andrés, 27-dic): el baño de visitas se entra por el pasillo y el WC queda detrás de una segunda puerta; su lugar pasa a la logia.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { area, tramo } from '../publico/geometria.js';

const leer = (v) => JSON.parse(readFileSync(new URL(`../modelo/${v}.json`, import.meta.url)));
const m = leer('v54'), v53 = leer('v53'), rec = (n, id) => n.recintos.find((r) => r.id === id).rects, muro = (n, id) => n.muros.find((w) => w.id === id), vano = (id, r) => muro(m, id).vanos.find((v) => v.recinto === r);
const [L, W] = [rec(m, 'visitas')[0], rec(m, 'wc-visitas')[0]], dentro = ([a, b, c, d], tipo) => m.muebles.filter((q) => q.tipo === tipo && q.rect[0] >= a && q.rect[1] >= b && q.rect[2] <= c && q.rect[3] <= d).map((q) => q.rect);
const lejos = ([a, b, c, d], [x, y]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d)), topan = (p, q) => Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > 0.005 && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > 0.005;
const calle = vano('pasillo-cerro', 'Baño de visitas'), wc = vano('t-wc-visitas', 'WC de visitas'), ventana = vano('norte', 'WC de visitas');

/** Muros como rectángulos, con las puertas de `abiertas` como hueco y las demás cerradas. */
const tapan = (abiertas) => m.muros.filter((w) => !w.base).flatMap((w) => { const t = tramo(w), e = t.esp / 2, l = []; let p = t.ini; for (const v of w.vanos.filter((q) => abiertas.includes(q.recinto)).sort((a, b) => a.de - b.de)) { l.push([p, v.de]); p = v.a; } l.push([p, t.fin]); return l.map(([a, b]) => (t.h ? [a, t.fijo - e, b, t.fijo + e] : [t.fijo - e, a, t.fijo + e, b])); });
const cruza = (p, q, [a, b, c, d]) => { let t0 = 0, t1 = 1; for (const [o, e, l, h] of [[p[0], q[0] - p[0], a, c], [p[1], q[1] - p[1], b, d]]) { if (Math.abs(e) < 1e-9) { if (o < l || o > h) return false; } else { const u = [(l - o) / e, (h - o) / e].sort((x, y) => x - y); t0 = Math.max(t0, u[0]); t1 = Math.min(t1, u[1]); if (t0 > t1) return false; } } return true; };
const malla = (a, b, c, d, n) => Array.from({ length: (n + 1) ** 2 }, (_, i) => [a + ((c - a) * (i % (n + 1))) / n, b + ((d - b) * Math.floor(i / (n + 1))) / n]);

test('La persona sentada no se ve: ni desde el hall y el living con las dos puertas abiertas, ni de frente con la del WC cerrada', () => {
  const [q] = dentro(W, 'wc'), persona = malla(q[0], q[1] + 0.2, q[2], q[3] + 0.4, 8), ve = (ojos, abiertas) => { const s = tapan(abiertas); return ojos.filter((o) => persona.some((p) => !s.some((r) => cruza(o, p, r)))).length; };
  assert.equal(ve(malla(11, 3.4, 17.8, 8.8, 26), ['Baño de visitas', 'WC de visitas']), 0, 'hall y living'); assert.equal(ve(malla(4.3, 3.4, 10.7, 4.3, 30), ['Baño de visitas']), 0, 'pasillo');
  assert.ok(ve([[(calle.de + calle.a) / 2, 3.8]], ['Baño de visitas', 'WC de visitas']) === 1, 'la prueba sí ve por dos puertas abiertas');
});

test('Se entra por el pasillo, con una puerta escondida al lado del hall, y las dos hojas abren sin toparse ni topar nada', () => {
  assert.ok(calle.oculta && calle.cara === 1 && calle.giro === -1 && calle.a - calle.de >= 0.7 - 1e-9); const parte = rec(m, 'pasillo')[0][2]; assert.ok(parte - calle.a > 0.5 && parte - calle.a < 1, 'cerca de donde parte el pasillo');
  assert.ok(!wc.oculta && wc.blanca && wc.giro === 1 && wc.a - wc.de >= 0.65 - 1e-9 && wc.de >= W[0] + 0.1 && wc.a <= W[2] - 0.1, 'la del WC abre hacia el lavamanos: el WC queda libre');
  // Cada hoja barre desde su bisagra, a la derecha: ninguna alcanza el lavamanos, y juntas no se tocan.
  const [lava] = dentro(L, 'lavamanos'), b1 = [calle.a, L[3]], b2 = [wc.a, L[1]], r1 = calle.a - calle.de, r2 = wc.a - wc.de; assert.ok(calle.bisagra === 'a' && wc.bisagra === 'a');
  assert.ok(lejos(lava, b2) >= r2 + 0.05 && b1[1] - b2[1] >= r1 + r2 + 0.05); assert.ok(calle.a - 0.04 - lava[2] >= 0.5, 'se pasa con la puerta abierta'); assert.ok(lejos(lava, b1) >= 0.6, 'la hoja abierta no llega al lavamanos');
});

test('El WC tiene lugar a los lados y al frente, y su propia ventana al cerro, que se abre entera', () => {
  const [q] = dentro(W, 'wc'), eje = (q[0] + q[2]) / 2; assert.ok(eje - W[0] >= 0.4 && W[2] - eje >= 0.4 && W[3] - q[3] >= 0.6); assert.equal(m.muebles.find((x) => x.rect === q).espalda, 'N');
  assert.ok(ventana.abre === 'proyectante' && !ventana.hoja && ventana.de >= W[0] + 0.1 && ventana.a <= W[2] - 0.1 && ventana.ante >= 1.2 && Math.abs((ventana.de + ventana.a) / 2 - eje) < 0.01, 'al centro, sobre el estanque'); assert.ok((ventana.a - ventana.de) * (ventana.dintel - ventana.ante) >= 0.5);
  const e = m.electrico, en = (r, [x, y]) => x > r[0] && x < r[2] && y > r[1] && y < r[3]; for (const r of [L, W]) assert.ok(e.luces.find((l) => l.id === 'visitas').focos.some((f) => en(r, f)), 'una luz en cada parte'); assert.ok(e.puntos.some((p) => p.tipo === 'extractor' && en(W, p.en)));
});

test('La logia es un rectángulo, un poco más grande que antes de recibir los 50 cm, y nada topa con sus dos puertas', () => {
  const [G, ...mas] = rec(m, 'logia'), cocina = vano('t-logia-cocina', 'Logia'), cerro = muro(m, 'norte').vanos.find((v) => v.recinto === 'Logia' && v.tipo === 'puerta'), vent = muro(m, 'norte').vanos.find((v) => v.recinto === 'Logia' && v.tipo === 'ventana');
  assert.equal(mas.length, 0); assert.ok(area([G]) > area(rec(leer('v52'), 'logia')) && Math.abs(G[3] - G[1] - 3) < 1e-9); const suyos = m.muebles.filter((q) => q.rect[0] >= G[0] && q.rect[2] <= G[2] && q.rect[3] <= G[3]);
  assert.deepEqual(suyos.map((q) => q.tipo).sort(), ['aereo', 'congelador', 'despensa', 'lavadora', 'lavadora', 'meson']);
  for (const q of suyos) for (const hoja of [[G[2] - (cocina.a - cocina.de), cocina.de, G[2], cocina.a], [cerro.de, G[1], cerro.a, G[1] + cerro.a - cerro.de]]) assert.ok(!topan(q.rect, hoja), `${q.tipo} topa con una puerta`);
  // La puerta de la cocina, abierta, queda delante del mueble alto (Andrés) y no de las máquinas.
  const hoja = G[2] - (cocina.a - cocina.de), [l1, l2] = suyos.filter((q) => q.tipo === 'lavadora').map((q) => q.rect), alto = suyos.find((q) => q.tipo === 'despensa').rect; assert.ok(cocina.bisagra === 'a' && l1[2] <= hoja + 0.05 && l2[2] <= hoja + 0.05 && alto[0] >= hoja); assert.ok(l1[1] - suyos.find((q) => q.tipo === 'meson').rect[3] >= 1.5, 'paso');
  assert.ok(vent.de - cerro.a >= 0.15 && G[2] - vent.a >= 0.1, 'muro a los dos lados de la ventana');
});

test('El tablero queda donde parte el pasillo, lejos de las puertas y del agua', () => {
  const t = m.electrico.equipos.find((q) => q.tipo === 'tablero').rect; assert.ok(t[0] - calle.a >= 0.2 && Math.abs((t[0] + t[2]) / 2 - rec(m, 'pasillo')[0][2]) < 0.5); assert.ok(m.electrico.interruptores.filter((i) => Math.abs(i.en[1] - t[3]) < 0.01).every((i) => i.en[0] < t[0] - 0.1 || i.en[0] > t[2] + 0.1));
});

test('Lo demás es la V53', () => {
  const ahi = ([x, y]) => x > 9.1 && x < 12.7 && y < 3.3, igual = (n) => { const x = structuredClone(n), e = x.electrico; for (const k of ['id', 'nombre', 'fecha', 'resumen', 'supuestos', 'miradas']) delete x[k];
    x.muros = x.muros.filter((w) => !/visitas|^t-logia-hall$/.test(w.id)); for (const w of x.muros) w.vanos = w.vanos.filter((v) => !/visitas/.test(v.recinto) && !(w.id === 'norte' && v.recinto === 'Logia')); x.recintos = x.recintos.filter((r) => !/visitas|logia/.test(r.id)); x.muebles = x.muebles.filter((q) => !ahi(q.rect) || q.rect[2] > 12.7);
    x.rotulos = x.rotulos.filter((r) => r.texto !== 'Visitas'); x.cotas = x.cotas.filter((c) => c.en !== -0.75); x.interior.lisos = x.interior.lisos.filter((r) => !/visitas/.test(r)); x.lluvia.canaletas[0].bajadas[1] = 0; for (const k of ['puntos', 'interruptores']) e[k] = e[k].filter((q) => !ahi(q.en)); e.luces = e.luces.filter((l) => !['visitas', 'logia', 'cerro'].includes(l.id)); e.equipos = e.equipos.filter((q) => q.tipo !== 'tablero'); return x; };
  assert.deepEqual(igual(m), igual(v53));
});
