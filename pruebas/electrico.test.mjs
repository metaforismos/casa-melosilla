// Plano eléctrico contra las reglas de la SEC (pliegos RIC 03, 10 y 11) y contra la planta: nada en un vano, un clóset ni donde moja el agua.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { circuitos, demanda, focosDe, mandosDe, piezas } from '../publico/electrico.js';
import { electrico } from '../publico/dibujo.js';
import { ultima } from '../herramientas/ficha.mjs';

const leer = (f) => JSON.parse(readFileSync(new URL(`../modelo/${f}.json`, import.meta.url)));
const v41 = leer('v41'), v42 = leer('v42'), nueva = leer(ultima()), versiones = [v42, ...(nueva.electrico && nueva.id !== 'v42' ? [nueva] : [])];
const dentro = ([x, y], [a, b, c, d], g = 0.011) => x >= a - g && x <= c + g && y >= b - g && y <= d + g;
const recinto = (m, p) => m.recintos.filter((r) => r.rects.some((q) => dentro(p, q))).map((r) => r.id);
const lejosDe = ([x, y], [a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d));
/** Lo que va en un muro: enchufes, interruptores y luces de muro. */
const enMuro = (m) => [...m.electrico.interruptores, ...m.electrico.puntos, ...m.electrico.luces.filter((l) => l.espalda).flatMap((l) => l.focos.map((en) => ({ ...l, en })))].filter((p) => p.espalda && !p.mueble);

test('V42: las tres ventanas del living y el comedor parten a la misma altura y terminan igual', () => {
  const de = (m, id) => m.muros.find((w) => w.id === id).vanos, bajas = [...de(v42, 'frente').filter((v) => ['Living', 'Comedor'].includes(v.recinto) && v.ante < 1.9), de(v42, 'autos').find((v) => v.recinto?.startsWith('Comedor') && v.ante < 1.9)];
  assert.equal(bajas.length, 3); for (const v of bajas) assert.deepEqual([v.ante, v.dintel], [0.8, 2.2], v.recinto);
  // Nada más cambia en la casa: ni muros, ni muebles, ni las otras ventanas.
  const sin = (m) => m.muros.map((w) => ({ ...w, vanos: w.vanos.map((v) => (w.id === 'frente' && ['Living', 'Comedor'].includes(v.recinto) ? { ...v, ante: v.ante < 1.9 ? 0 : v.ante } : v)) }));
  assert.deepEqual(sin(v42), sin(v41)); assert.deepEqual(v42.muebles, v41.muebles);
});

test('V43: todas las ventanas de abajo del frente van en una sola línea, de 0,80 a 2,20 m', () => {
  const v43 = leer('v43'), bajas = v43.muros.find((w) => w.id === 'frente').vanos.filter((v) => v.ante < 1.9);
  assert.deepEqual(bajas.map((v) => v.recinto), ['Dormitorio principal', 'Dormitorio Alicia', 'Dormitorio 3', 'Living', 'Comedor']);
  for (const v of bajas) assert.deepEqual([v.ante, v.dintel], [0.8, 2.2], v.recinto);
  // Lo único que cambia desde la V42 es esa ventana.
  const muros = v42.muros.map((w) => ({ ...w, vanos: w.vanos.map((v) => (w.id === 'frente' && v.recinto === 'Dormitorio principal' ? { ...v, ante: 0.8 } : v)) }));
  assert.deepEqual(v43.muros, muros); assert.deepEqual(v43.muebles, v42.muebles); assert.deepEqual(v43.electrico, v42.electrico);
});

for (const m of versiones) {
  const e = m.electrico, c = circuitos(m), n = m.nombre;
  test(`${n}: cada punto va en un muro, fuera de puertas, ventanas y clósets`, () => {
    for (const p of enMuro(m)) {
      const enX = p.espalda === 'N' || p.espalda === 'S', [l, t] = enX ? p.en : [p.en[1], p.en[0]], que = p.para ?? p.donde ?? p.nombre;
      const muros = m.muros.filter((w) => (w.de[1] === w.a[1]) === enX && Math.abs(Math.abs(t - (enX ? w.de[1] : w.de[0])) - w.esp / 2) < 0.011 && l >= Math.min(...(enX ? [w.de[0], w.a[0]] : [w.de[1], w.a[1]])) - 0.1 && l <= Math.max(...(enX ? [w.de[0], w.a[0]] : [w.de[1], w.a[1]])) + 0.1);
      assert.ok(muros.length, `${que}: sin muro`);
      for (const w of muros) for (const v of w.vanos) assert.ok(l < v.de - 0.05 || l > v.a + 0.05 || p.alto <= (v.ante ?? 0) - 0.04 || p.alto >= Math.max(v.dintel, v.dintelA ?? 0) + 0.04, `${que}: en un vano`);
      for (const q of m.muebles.filter((x) => x.tipo === 'closet')) assert.ok(!dentro(p.en, q.rect, -0.02), `${que}: dentro de un clóset`);
    }
    for (const p of piezas(m).filter((q) => q.clase === 'foco' && !q.dice.match(/Quincho|Autos/))) assert.ok(recinto(m, p.en).length, `${p.dice}: fuera de la casa`);
  });

  test(`${n}: los mínimos de luces y enchufes de cada pieza`, () => {
    const enchufes = (id) => e.puntos.filter((p) => p.tipo === 'enchufe' && !p.ip && recinto(m, p.en).includes(id)), rec = (id) => m.recintos.find((r) => r.id === id).rects;
    for (const id of ['dorm-1', 'dorm-2', 'dorm-3', 'estudio']) { const [a, b, x, y] = rec(id)[0]; assert.ok(enchufes(id).length >= Math.ceil((2 * (x - a + y - b)) / 8), `${id}: 1 enchufe por cada 8 m de muro`); }
    const comun = enchufes('comun'), cocina = comun.filter((p) => p.en[1] < 3); assert.ok(comun.length - cocina.length >= Math.ceil((2 * (8.04 + 5.68)) / 8), 'living y comedor'); assert.ok(cocina.filter((p) => p.w >= 1000).length >= 3, 'cocina'); assert.ok(enchufes('logia').length >= 1, 'logia');
    // Más de 10 m²: dos luces que se prenden por separado.
    for (const r of m.recintos) { const m2 = r.rects.reduce((s, [a, b, x, y]) => s + (x - a) * (y - b), 0), grupos = e.luces.filter((l) => !l.propio && l.tipo !== 'barra' && focosDe(m, l).some((f) => recinto(m, f).includes(r.id))); assert.ok(grupos.length >= (m2 > 10 ? 2 : 1), `${r.nombre}: ${grupos.length} luces`); }
    for (const l of e.luces) { assert.ok(focosDe(m, l).length, `${l.nombre}: sin focos`); assert.ok(l.propio || l.sensor || mandosDe(m, l).length, `${l.nombre}: sin interruptor`); }
    for (const i of e.interruptores) for (const g of i.manda) assert.ok(e.luces.some((l) => l.id === g), `${i.donde}: prende algo que no existe (${g})`);
    // Todos los focos del cielo raso quedan en un grupo, y en uno solo.
    const usados = e.luces.filter((l) => l.zona).flatMap((l) => focosDe(m, l)); assert.equal(usados.length, m.cieloRaso.focos.length); assert.equal(new Set(usados.map(String)).size, usados.length);
    for (const i of e.interruptores) assert.ok(i.alto >= 0.8 && i.alto <= 1.4, `${i.donde}: a ${i.alto} m`);
  });

  test(`${n}: en los baños nada queda donde moja el agua`, () => {
    const agua = m.muebles.filter((q) => ['tina', 'ducha'].includes(q.tipo)), lavamanos = m.muebles.filter((q) => ['vanitorio', 'lavamanos'].includes(q.tipo));
    for (const p of [...e.interruptores, ...e.puntos.filter((q) => ['enchufe', 'fija'].includes(q.tipo))]) {
      const donde = recinto(m, p.en), que = p.para ?? p.donde;
      for (const q of agua) if (recinto(m, [(q.rect[0] + q.rect[2]) / 2, (q.rect[1] + q.rect[3]) / 2]).some((r) => donde.includes(r))) assert.ok(lejosDe(p.en, q.rect) >= 0.6, `${que}: a ${lejosDe(p.en, q.rect).toFixed(2)} m del agua`);
      // El lavamanos: 30 cm a cada lado, salvo que quede 30 cm más arriba (borde a 0,85 m).
      for (const q of lavamanos) assert.ok(lejosDe(p.en, q.rect) >= 0.3 || p.alto >= 1.15 || !recinto(m, [(q.rect[0] + q.rect[2]) / 2, (q.rect[1] + q.rect[3]) / 2]).some((r) => donde.includes(r)), `${que}: pegado al lavamanos`);
    }
    for (const l of e.luces) for (const f of focosDe(m, l)) if (agua.some((q) => lejosDe(f, q.rect) < 0.6 && recinto(m, f).some((r) => r.startsWith('bano')))) assert.ok(l.ip >= 44, `${l.nombre}: tiene que ir sellada`);
    assert.equal(e.puntos.filter((p) => ['enchufe', 'fija'].includes(p.tipo) && recinto(m, p.en).includes('visitas')).length, 0);
    for (const p of [...e.puntos, ...e.luces].filter((q) => q.circuito === 19)) assert.ok(p.ip >= 44, `${p.para ?? p.nombre}: afuera y sin protección`);
  });

  test(`${n}: circuitos, diferenciales y tablero`, () => {
    for (const q of c) { assert.ok(q.w > 0 && q.uso <= 0.9, `${q.nombre}: ${Math.round(q.uso * 100)} %`); assert.ok(q.cable >= { 10: 1.5, 16: 2.5, 20: 4, 40: 10 }[q.amp], `${q.nombre}: cable`); }
    for (const p of [...e.puntos, ...e.luces]) if (p.circuito) assert.ok(c.some((q) => q.id === p.circuito), `circuito ${p.circuito}`);
    const dif = Object.values(Object.groupBy(c, (q) => q.dif)); for (const g of dif) { assert.ok(g.length <= 3, 'hasta tres circuitos por diferencial'); assert.ok(g.reduce((s, q) => s + q.w, 0) / e.tension <= 40, `diferencial ${g[0].dif}`); assert.equal(new Set(g.map((q) => !!q.respaldo)).size, 1, 'el respaldo no comparte diferencial'); }
    for (const tipo of ['Encimera', 'Horno']) assert.equal(c.find((q) => q.nombre === tipo).puntos.length, 1, `${tipo}: circuito propio`);
    // La norma no deja poner el tablero en baños, dormitorios, logia ni clósets.
    const t = e.equipos.find((q) => q.tipo === 'tablero').rect; assert.deepEqual(recinto(m, [(t[0] + t[2]) / 2, t[3]]), ['pasillo']);
    for (const w of m.muros.filter((x) => x.de[1] === x.a[1] && Math.abs(x.de[1] - 3.16) < 0.01)) for (const v of w.vanos) assert.ok(v.a <= t[0] - 0.1 || v.de >= t[2] + 0.1, 'el tablero topa una puerta');
  });

  test(`${n}: con la luz cortada sigue lo importante y el inversor alcanza`, () => {
    const con = c.filter((q) => q.respaldo), nombres = con.flatMap((q) => [q.nombre, ...q.puntos.map((p) => p.para)]).join(' ');
    for (const x of ['Refrigerador', 'Congelador', 'Estufa a pellet', 'internet', 'Bomba de agua', 'Luces de living', 'Luces de dormitorios']) assert.ok(nombres.includes(x), x);
    const d = demanda(m); assert.ok(d.respaldo < 6 * 0.6, `respaldo ${d.respaldo} kW contra un inversor de 6`); assert.ok(d.pedida < d.instalada && d.pedida > d.respaldo);
    // Inversor y baterías: afuera, bajo techo, a 2 m del fuego y sin tapar el paso de los autos a la casa.
    const s = e.equipos.find((q) => q.tipo === 'solar').rect, tt = m.techoAutos.rect; assert.ok(s[0] >= tt[0] && s[1] >= tt[1] && s[2] <= tt[2] && s[3] <= tt[3], 'bajo techo'); assert.ok(s[0] - m.quincho.fuego[1] >= 1.5 && s[0] >= m.divisor.rect[2] - 1e-9, 'del otro lado del muro de madera');
    for (const a of m.muebles.filter((q) => q.tipo === 'auto')) assert.ok(a.rect[0] - s[2] >= 0.9, 'se pasa entre el auto y el inversor');
  });

  test(`${n}: el dibujo muestra todos los puntos y cada capa, lo suyo`, () => {
    const todo = electrico(m), cuenta = (d, clase) => (d.svg.split('<g class="tenue">')[1].match(new RegExp(`class="pe pe-${clase}(?: apagada)?"><title>`, 'g')) ?? []).length;
    assert.equal(todo.piezas.length, piezas(m).length); assert.equal(cuenta(todo, 'enchufe'), e.puntos.filter((p) => p.tipo === 'enchufe').length); assert.ok(!/NaN|undefined/.test(todo.svg));
    assert.equal(cuenta(electrico(m, { capa: 'enchufes' }), 'foco'), 0); assert.equal(cuenta(electrico(m, { capa: 'luces' }), 'enchufe'), 0); assert.equal(electrico(m, { circuito: 14 }).piezas.filter((q) => q.circuitos.includes(14)).length, 1);
    for (const capa of ['enchufes', 'luces', 'respaldo', 'red']) assert.ok(!/NaN|undefined/.test(electrico(m, { capa }).svg), capa);
  });
}
