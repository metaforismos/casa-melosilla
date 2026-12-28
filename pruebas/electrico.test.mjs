// Plano eléctrico contra las reglas de la SEC (pliegos RIC 03, 10 y 11) y contra la planta: nada en un vano, un clóset ni donde moja el agua.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { circuitos, demanda, focosDe, mandosDe, piezas } from '../publico/electrico.js';
import { electrico } from '../publico/dibujo.js';
import { ultima } from '../herramientas/ficha.mjs';
import { largoCasa, tabiqueBano, vigasDe } from '../publico/geometria.js';

const leer = (f) => JSON.parse(readFileSync(new URL(`../modelo/${f}.json`, import.meta.url)));
const hoy = leer(ultima()), versiones = [hoy];
const dentro = ([x, y], [a, b, c, d], g = 0.011) => x >= a - g && x <= c + g && y >= b - g && y <= d + g;
const recinto = (m, p) => m.recintos.filter((r) => r.rects.some((q) => dentro(p, q))).map((r) => r.id);
const lejosDe = ([x, y], [a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d));
/** Lo que va en un muro: enchufes, interruptores y luces de muro. */
const enMuro = (m) => [...m.electrico.interruptores, ...m.electrico.puntos, ...m.electrico.luces.filter((l) => l.espalda).flatMap((l) => l.focos.map((en) => ({ ...l, en })))].filter((p) => p.espalda && !p.mueble);

test('Todas las ventanas de abajo del frente, y la del comedor a la terraza, van en una sola línea, de 0,80 a 2,20 m (Andrés)', () => {
  const de = (id) => hoy.muros.find((w) => w.id === id).vanos.filter((v) => v.tipo === 'ventana' && v.ante < 1.9), bajas = [...de('frente'), de('autos').find((v) => /^Comedor/.test(v.recinto))];
  assert.deepEqual(bajas.map((v) => v.recinto), ['Dormitorio principal', 'Dormitorio Alicia', 'Dormitorio 3', 'Living', 'Comedor', 'Comedor, a la terraza']);
  for (const v of bajas) assert.deepEqual([v.ante, v.dintel], [0.8, 2.2], v.recinto);
});

for (const m of versiones) {
  const e = m.electrico, c = circuitos(m), n = m.nombre;
  test(`${n}: cada punto va en un muro, fuera de puertas, ventanas y clósets`, () => {
    for (const p of enMuro(m)) {
      const enX = p.espalda === 'N' || p.espalda === 'S', [l, t] = enX ? p.en : [p.en[1], p.en[0]], que = p.para ?? p.donde ?? p.nombre;
      const { rect: B, muro: g } = m.banoAfuera, muros = [...m.muros, ...tabiqueBano(m), ...[[B, g], ...(m.bodega ? [[m.bodega.rect, m.bodega.muro], [m.closetSolar.rect, m.closetSolar.muro]] : [])].map(([r, k]) => ({ de: [r[0], r[3] - k / 2], a: [r[2], r[3] - k / 2], esp: k, vanos: [] }))].filter((w) => (w.de[1] === w.a[1]) === enX && Math.abs(Math.abs(t - (enX ? w.de[1] : w.de[0])) - w.esp / 2) < 0.011 && l >= Math.min(...(enX ? [w.de[0], w.a[0]] : [w.de[1], w.a[1]])) - 0.1 && l <= Math.max(...(enX ? [w.de[0], w.a[0]] : [w.de[1], w.a[1]])) + 0.1);
      assert.ok(muros.length, `${que}: sin muro`);
      for (const w of muros) for (const v of w.vanos) assert.ok(l < v.de - 0.05 || l > v.a + 0.05 || p.alto <= (v.ante ?? 0) - 0.04 || p.alto >= Math.max(v.dintel, v.dintelA ?? 0) + 0.04, `${que}: en un vano`);
      for (const q of m.muebles.filter((x) => x.tipo === 'closet')) assert.ok(!dentro(p.en, q.rect, -0.02), `${que}: dentro de un clóset`);
    }
    for (const p of piezas(m).filter((q) => q.clase === 'foco' && !q.dice.match(/Quincho|Autos|Garage|Terraza/))) assert.ok(recinto(m, p.en).length, `${p.dice}: fuera de la casa`);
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

test('Paneles calefactores: circuito propio, uno por pieza y con el lugar despejado (V57, Andrés: «Los aires son muy invasivos»)', () => {
  const e = hoy.electrico, l = e.puntos.filter((p) => p.tipo === 'panel'), c = circuitos(hoy).find((q) => q.id === l[0].circuito);
  assert.deepEqual(l.map((p) => recinto(hoy, p.en)), [['dorm-2'], ['dorm-3']]); assert.equal(c.puntos.length, 2, 'solo los paneles'); assert.ok(!c.respaldo);
  // Mide 60 × 38 × 9 cm: 30 cm libres a cada lado, medio metro al frente y ninguna puerta ni ventana en su muro. La alfombra no estorba.
  for (const p of l) { const s = p.espalda === 'E' ? -1 : 1, x = [p.en[0], p.en[0] + s * 0.59].sort((a, b) => a - b), zona = [x[0], p.en[1] - 0.6, x[1], p.en[1] + 0.54]; for (const q of hoy.muebles.filter((k) => k.tipo !== 'alfombra' && !k.fuera)) assert.ok(q.rect[2] <= zona[0] + 1e-6 || q.rect[0] >= zona[2] - 1e-6 || q.rect[3] <= zona[1] + 1e-6 || q.rect[1] >= zona[3] - 1e-6, `${p.para}: lo topa ${q.nombre ?? q.tipo}`); assert.ok(p.en[1] + 0.3 <= 8.9 - 0.2, 'no topa el muro del frente'); }
});

test('Pocos focos, y con luz suficiente en cada pieza (V47)', async () => {
  const { luzDePiezas } = await import('../docs/revision/calculos/luz/focos.mjs'), { plafones } = await import('../publico/enseres.js'), m = leer(ultima()), e = m.electrico, cielo = (n) => n.electrico.luces.filter((l) => !l.tipo && l.circuito !== 19).flatMap((l) => focosDe(n, l));
  assert.ok(cielo(m).length <= 27, 'Andrés: «demasiados focos»'); /* 26 hasta la V53; el WC de visitas quedó en pieza aparte */ for (const p of luzDePiezas(m)) assert.ok(p.media >= 80, `${p.id}: ${p.media.toFixed(0)} lux`);
  // El foco entra entre las vigas, no topa un muro y cabe en el espacio del cielo.
  for (const [x, y] of m.cieloRaso.focos) for (const { id, rect: [a, b, c, d] } of vigasDe(m)) if (id !== 'techo') assert.ok(Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d)) >= e.foco.d / 2 + 0.1, `foco ${x}, ${y}`); // las de techo del acero quedan sobre la lana
  for (const f of cielo(m)) { const [a, b, c, d] = m.recintos.flatMap((r) => r.rects).find(([a, b, c, d]) => f[0] > a && f[0] < c && f[1] > b && f[1] < d); assert.ok(Math.min(f[0] - a, c - f[0], f[1] - b, d - f[1]) >= 0.3, `foco ${f} pegado a un muro`); }
  for (const q of m.muebles.filter((k) => k.tipo === 'closet')) for (const f of cielo(m)) assert.ok(!dentro(f, q.rect, -0.02), `foco ${f} dentro de un clóset`);
  // El 3D muestra los mismos focos que el plano eléctrico, y en los baños van sellados.
  assert.equal(plafones(m).length + m.cieloRaso.focos.length, cielo(m).length); for (const l of e.luces.filter((q) => /^(bano|visitas)/.test(q.id))) assert.ok(l.ip >= 44, l.nombre);
});

test('Afuera la luz baja pareja desde el cielo, y en el garage la prende un sensor (V47)', async () => {
  const { luzDeAfuera } = await import('../docs/revision/calculos/luz/focos.mjs'), { piezasAfuera } = await import('../publico/geometria.js'), m = leer(ultima()), e = m.electrico, D = m.divisor.rect[2], { z } = luzDeAfuera(m), l = (id) => e.luces.find((q) => q.id === id);
  // Cuánta luz cae en la terraza y entre los autos: en v53.test, con el baño exterior y el techo a 3,60 m.
  const todas = ['terraza', 'quincho', 'autos'].flatMap((id) => l(id).focos), solar = e.equipos.find((q) => q.tipo === 'solar'), [f0, f1] = m.quincho.fuego;
  for (const [x, y] of todas) { assert.ok(z(x, y) >= 2.05, `a ${z(x, y).toFixed(2)} m del piso`); assert.ok(x < f0 - 0.75 || x > f1 + 0.75 || y > 1.6, 'lejos del fuego'); assert.ok(x < solar.rect[0] || x - (solar.rect[0] + 0.17) >= 0.6, 'a 60 cm del inversor y las baterías'); }
  assert.ok(['terraza', 'quincho', 'autos', 'cerro'].every((id) => l(id).ip >= 54)); assert.ok(Array.isArray(l('autos').sensor) && !e.interruptores.some((i) => i.manda.includes('autos'))); assert.equal(piezasAfuera(m).filter((q) => q.mat === 'loza' && ['z', 'y'].includes(q.tubo)).length, e.luces.filter((q) => q.circuito === 19).reduce((s, q) => s + q.focos.length, 0), 'en el 3D, los mismos focos del plano');
  assert.equal(piezas(m).filter((q) => q.clase === 'sensor').length, m.bodega ? 3 : 2, 'garage, baño exterior y bodega');
});

test('Zinc sobre los autos, bajo todos los paneles (V47), y policarbonato acanalado solo sobre la terraza (V52)', async () => {
  const { area, costanerasDe, franjasDe, paneles, proyectar, vidriosDe } = await import('../publico/geometria.js'), { bajoElAlero } = await import('../publico/dia.js'), m = leer(ultima()), { plancha: p, ...t } = m.techoAutos;
  assert.ok(Math.abs(p[0] - (m.divisor.rect[0] + m.divisor.rect[2]) / 2) <= 0.12, 'el policarbonato termina en el muro'); for (const q of paneles(m.techoAutos)) assert.ok(q[0] >= p[0] && q[2] <= p[2]);
  assert.equal(t.lamina, 'policarbonato'); assert.ok(Math.abs(area(vidriosDe(m.techoAutos)) + area(franjasDe(m.techoAutos)) + area([p]) + area([t.abierto]) - area([t.rect])) < 1e-9); for (const q of m.muebles.filter((k) => k.fuera && ['mesa', 'silla'].includes(k.tipo))) assert.ok(q.rect[2] <= p[0], 'la mesa sigue con luz');
  assert.equal(bajoElAlero(m, p[0] + 0.26, 5.9, 0, 0, 0, 1), 0); assert.equal(bajoElAlero(m, p[0] - 2.44, 3.3, 0.8, 0, 0, 1), 0.5, 'el opal deja pasar la mitad');
  // A los lados del fuego, zinc: ahí no pasa luz. Y las costaneras, cada 65 cm como máximo, que es lo que pide el fabricante.
  for (const [a, b, c, d] of franjasDe(m.techoAutos)) assert.equal(bajoElAlero(m, (a + c) / 2, (b + d) / 2, 1, 0, 0, 1), 0); const k = costanerasDe(m.techoAutos); assert.ok(k.slice(1).every((x, i) => x - k[i] <= 0.65 + 1e-9) && Math.abs(k.at(-1) - t.rect[3]) < 1e-9);
  for (const c of m.cortes) { const d = proyectar(m, c); assert.ok(!/NaN|undefined/.test(JSON.stringify(d)), c.id); }
});
