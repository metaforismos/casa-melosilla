// El modelo tiene que dar las mismas medidas que declara la lámina V08.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { area, altoTecho, altoAutos, altoTerreno, tramo, proyectar, recintosDelCorte, techos, guias } from '../publico/geometria.js';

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
        assert.ok((v.ante ?? 0) < v.dintel && v.dintel <= n.alturas.cielo, `${w.id} alto`);
        if (i) assert.ok(v.de >= vs[i - 1].a, `${w.id} traslape`);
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
    const casa = n.muebles.filter((q) => q.tipo !== 'auto');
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
