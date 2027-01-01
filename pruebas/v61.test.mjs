// V61 (Andrés, 1-ene-2027: «unos sofás y sillones de terraza en la parte frontal del espacio del quincho, para que los adultos puedan ver cómodamente a los niños en la piscina… piensa en los espacios de tránsito»): el estar de la terraza. Si se mueve un mueble de afuera, la piscina o las gradas, mandan estas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cajas } from '../publico/geometria.js';
import { planta } from '../publico/dibujo.js';
import { paradas } from '../publico/tresd.js';
import { ultima } from '../herramientas/ficha.mjs';

const leer = (v) => JSON.parse(readFileSync(new URL(`../modelo/${v}.json`, import.meta.url)));
const m = leer(ultima()), v61 = leer('v61'), v60 = leer('v60');
const T = m.exterior.find((e) => e.tipo === 'terraza').rect, techo = m.techoAutos, P = m.piscina.rect, centro = [(P[0] + P[2]) / 2, (P[1] + P[3]) / 2];
// El estar: los muebles de afuera que van pasado el techo. Los asientos son los `sofa`; cada cuerpo del sofá largo es un puesto.
const estar = m.muebles.filter((q) => q.fuera && q.rect[1] >= techo.rect[3]), asientos = estar.filter((q) => q.tipo === 'sofa'), mesa = estar.find((q) => q.tipo === 'mesa');
const mira = { N: [0, 1], S: [0, -1], O: [1, 0], E: [-1, 0] }; // hacia dónde mira quien se sienta, según dónde queda el respaldo
const puestos = asientos.flatMap((q) => { const [a, b, c, d] = q.rect, largo = Math.max(c - a, d - b), n = Math.max(1, Math.round(largo / 0.85)), x = c - a > d - b; return Array.from({ length: n }, (_, i) => ({ q, en: x ? [a + ((i + 0.5) * (c - a)) / n, (b + d) / 2] : [(a + c) / 2, b + ((i + 0.5) * (d - b)) / n] })); });
// La casa tapa: desde la terraza, un punto del pasto se ve si la línea pasa por delante de la esquina del frente.
const esquina = [T[0], T[3]], seVe = ([x, y], [u, v]) => u >= esquina[0] || y + ((v - y) * (x - esquina[0])) / (x - u) >= esquina[1];
const cuantoVe = (ojo) => { let n = 0, si = 0; for (let u = P[0] + 0.05; u < P[2]; u += 0.1) for (let v = P[1] + 0.05; v < P[3]; v += 0.1) { n++; if (seVe(ojo, [u, v])) si++; } return si / n; };
const seTopan = (p, q) => Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > 0.005 && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > 0.005;

test('La V61 es la V60 más el estar: la casa, el techo, la piscina y las instalaciones no cambian', () => {
  const igual = ({ id, nombre, fecha, resumen, fuente, supuestos, muebles, rotulos, exterior, techoAutos, miradas, ...n }) => n; assert.deepEqual(igual(v61), igual(v60));
  assert.deepEqual(v61.muebles.slice(0, v60.muebles.length), v60.muebles, 'los muebles de antes, en su lugar y en el mismo orden'); assert.equal(v61.muebles.length, v60.muebles.length + 4);
  assert.deepEqual(v61.exterior.map(({ rotulo, ...e }) => e), v60.exterior.map(({ rotulo, ...e }) => e)); assert.deepEqual({ ...v61.techoAutos, rotulo: 0 }, { ...v60.techoAutos, rotulo: 0 }); assert.deepEqual(v61.supuestos.slice(0, v60.supuestos.length), v60.supuestos);
  assert.deepEqual(v61.miradas.filter((q) => !['terraza', 'estar'].includes(q.id)), v60.miradas.filter((q) => q.id !== 'terraza'));
});

test('El estar va en el frente de la terraza, pasado el techo: un sofá, dos sillones y una mesa baja', () => {
  assert.equal(asientos.length, 3); assert.ok(mesa && cajas(mesa).every((c) => c.z1 <= 0.45), 'mesa de centro, baja'); assert.equal(puestos.length, 5, 'cinco puestos');
  for (const q of estar) { const [a, b, c, d] = q.rect; assert.ok(b >= techo.rect[3] + 0.2 && d <= T[3] - 0.2 && c <= T[2] - 0.3, `${q.nombre ?? q.tipo}: dentro de la terraza, lejos del borde de los autos`); assert.equal(q.piso, -0.02); }
  for (const q of estar) for (const o of estar) if (q !== o) assert.ok(!seTopan(q.rect, o.rect), 'no se pisan');
  assert.equal(m.muebles.find((q) => q.tipo === 'mesa' && q.fuera).nombre, 'Mesa', 'la primera mesa de afuera sigue siendo la del quincho');
});

test('No estorba el acceso: 1,50 m libres junto a la casa, el paso techado intacto y las gradas a mano', () => {
  for (const q of estar) assert.ok(q.rect[0] - T[0] >= 1.5, `${q.nombre ?? q.tipo}: deja ${(q.rect[0] - T[0]).toFixed(2)} m junto a la casa`);
  // De la puerta a las gradas, por ese paso, no hay nada más: ni la banca ni la mesa del quincho se meten. Desde la V62 no hay banca (Andrés la sacó con el paño de madera).
  const puerta = m.muros.find((w) => w.id === 'autos').vanos.find((v) => v.tipo === 'puerta'), E = m.entrada, paso = [T[0] + (E ? E.grueso + E.banca[3] : 0), puerta.a, T[0] + 1.5, T[3]];
  for (const q of m.muebles.filter((x) => x.fuera)) assert.ok(!seTopan(q.rect, paso), `${q.nombre ?? q.tipo} en el paso a las gradas`); assert.ok(paso[2] - paso[0] >= 0.9, 'junto a la banca se pasa igual');
  // El paso techado de los autos a la puerta queda detrás de los respaldos.
  assert.ok(Math.min(...estar.map((q) => q.rect[1])) - techo.pilares[1][3] >= 0.2);
  // Gradas: al menos 3 m de su largo con 75 cm libres delante.
  const G = m.escalera.rect, tapado = estar.filter((q) => q.rect[3] > G[1] - 0.75).reduce((s, q) => s + Math.max(0, Math.min(q.rect[2], G[2]) - Math.max(q.rect[0], G[0])), 0); assert.ok(G[2] - G[0] - tapado >= 3, `quedan ${(G[2] - G[0] - tapado).toFixed(2)} m de gradas`);
  // Entre los asientos y la mesa de centro, y delante de cada puesto, se puede pasar y estirar las piernas.
  for (const q of asientos) { const [a, b, c, d] = q.rect, [u, v] = mira[q.espalda], frente = u ? (u > 0 ? [c, b, c + 0.55, d] : [a - 0.55, b, a, d]) : (v > 0 ? [a, d, c, d + 0.55] : [a, b - 0.55, c, b]); for (const o of estar) if (o !== q) assert.ok(!seTopan(o.rect, frente), `${q.nombre ?? 'sillón'}: sin lugar para las piernas`); }
});

test('Todos miran hacia la piscina y nadie tapa a otro', () => {
  for (const { q, en } of puestos) {
    const [u, v] = mira[q.espalda], d = [centro[0] - en[0], centro[1] - en[1]], giro = (Math.acos((u * d[0] + v * d[1]) / Math.hypot(...d)) * 180) / Math.PI; assert.ok(giro <= 50, `${q.nombre ?? 'sillón'}: la piscina queda a ${giro.toFixed(0)}° de donde mira`);
    // La línea del ojo a cada esquina y al centro de la piscina pasa a más de 35 cm de la cabeza de quien se siente en otro mueble (en el mismo sofá se mira por delante del vecino).
    for (const [x, y] of [centro, [P[0], P[1]], [P[2], P[1]], [P[0], P[3]], [P[2], P[3]]]) for (const o of puestos.filter((k) => k.q !== q)) { const l = Math.hypot(x - en[0], y - en[1]), t = Math.max(0, Math.min(1, ((o.en[0] - en[0]) * (x - en[0]) + (o.en[1] - en[1]) * (y - en[1])) / l ** 2)), lejos = Math.hypot(en[0] + (x - en[0]) * t - o.en[0], en[1] + (y - en[1]) * t - o.en[1]); assert.ok(lejos >= 0.35, `un sentado tapa a otro: ${lejos.toFixed(2)} m`); }
  }
});

test('Desde el sofá se ve la piscina entera; desde los sillones la esquina de la casa tapa una parte, y se dice', () => {
  const sofa = asientos.find((q) => q.nombre === 'Sofá'), ve = puestos.map((p) => ({ ...p, ve: cuantoVe(p.en) }));
  for (const p of ve.filter((k) => k.q === sofa)) assert.equal(p.ve, 1, 'desde el sofá, toda'); const otros = ve.filter((k) => k.q !== sofa).map((k) => k.ve).sort(); assert.ok(otros[0] >= 0.6 && otros[1] >= 0.85, `sillones: ${otros.map((x) => Math.round(x * 100)).join(' y ')} %`);
  const lejos = Math.hypot((sofa.rect[0] + sofa.rect[2]) / 2 - centro[0], (sofa.rect[1] + sofa.rect[3]) / 2 - centro[1]); assert.ok(lejos > 10.5 && lejos < 11.5, `${lejos.toFixed(1)} m al centro`);
  assert.ok(m.supuestos.some((s) => /^Vista a la piscina desde el estar/.test(s) && /unos 11 m/.test(s) && /no para alcanzar/.test(s))); assert.ok(m.supuestos.some((s) => /^El estar queda a cielo abierto/.test(s) && /quitasol, no está dibujada/.test(s)));
});

test('Se ve en la planta y en el recorrido, sin rótulos encima de los muebles', () => {
  const svg = planta(m).svg; assert.match(svg, />Estar</); assert.match(svg, />Sofá</); assert.ok(!/NaN|undefined/.test(svg));
  const puntos = [...m.rotulos.map((r) => r.en), ...m.exterior.filter((e) => e.rotulo).map((e) => e.rotulo), techo.rotulo, m.rotulos.find((r) => r.texto === 'Techo de policarbonato').en];
  for (const [x, y] of puntos) for (const q of m.muebles.filter((k) => k.fuera)) assert.ok(!(x > q.rect[0] - 0.05 && x < q.rect[2] + 0.05 && y > q.rect[1] - 0.12 && y < q.rect[3] + 0.12), `un rótulo en ${x}, ${y} cae sobre ${q.nombre ?? q.tipo}`);
  const l = paradas(m), i = l.findIndex((q) => q.id === 'estar'), p = l[i], sofa = asientos.find((q) => q.nombre === 'Sofá').rect; assert.ok(i > 0 && l[i - 1].id === 'terraza', 'después de la terraza');
  assert.ok(p.de[0] > sofa[0] && p.de[0] < sofa[2] && p.de[1] > sofa[1] && p.de[1] < sofa[3] && p.de[2] > 1 && p.de[2] < 1.25, 'sentado en el sofá'); assert.ok(p.a[0] > P[0] && p.a[0] < P[2] && p.a[1] > P[1] && p.a[1] < P[3], 'mirando la piscina');
});
