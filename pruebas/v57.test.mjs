// V57 (Andrés, 27-dic: «hay que tomar de franklin el tema estructural, pero el diseño se mantiene integramente el nuestro»): esqueleto de acero, zapatas y techo sin panel, dentro de la V56.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { acero, aceroOculto, altoTecho, bajoViga, fondoCasa, largoCasa, tramo } from '../publico/geometria.js';
import { corte, estructura, fachada, planta } from '../publico/dibujo.js';
import { esqueleto, lista } from '../docs/materiales/cantidades.mjs';

const leer = (v) => JSON.parse(readFileSync(new URL(`../modelo/${v}.json`, import.meta.url)));
const m = leer('v57'), v56 = leer('v56'), e = m.estructura, P = e.perfiles, vigas = acero(m);
const muros = m.muros.map((w) => ({ w, t: tramo(w) })), junta = (a, b) => Math.abs(a - b) < 1e-6;

test('El diseño es la V56 entera: cambia solo lo que va por dentro', () => {
  const casa = ({ id, nombre, fecha, resumen, supuestos, vigas: v, estructura: s, ...n }) => n;
  // Lo único distinto, aprobado por Andrés el 27-dic: aire de 12.000 BTU en el dormitorio principal, en el mismo lugar, y un panel eléctrico con su circuito en vez de aire en los otros dos («Paneles eléctricos»).
  const antes = structuredClone(v56), e = antes.electrico, aires = e.puntos.filter((p) => p.tipo === 'split'), panel = (para, x, espalda) => ({ tipo: 'panel', en: [x, 8.35], espalda, alto: 0.15, circuito: 20, para, w: 1000 });
  Object.assign(aires[0], { para: `${aires[0].para}, de 12.000 BTU`, btu: 12000, w: 1200 }); e.circuitos.find((c) => c.id === 18).nombre = 'Aire acondicionado del dormitorio principal'; e.circuitos.push({ id: 20, nombre: 'Paneles calefactores de Alicia y el dormitorio 3', amp: 16, cable: 2.5, dif: 8, fuerza: true });
  e.puntos[e.puntos.indexOf(aires[1])] = panel('Panel calefactor de Alicia, de 1.000 W', 7.94, 'E'); e.puntos[e.puntos.indexOf(aires[2])] = panel('Panel calefactor del dormitorio 3, de 1.000 W', 8.06, 'O');
  assert.deepEqual(casa(m), casa(antes)); assert.equal(m.vigas, undefined);
  assert.equal(planta(m).svg, planta(v56).svg, 'la planta, igual'); for (const f of m.fachadas) assert.equal(fachada(m, f).svg, fachada(v56, f).svg, `fachada ${f.id}`);
  for (const c of m.cortes) assert.ok(!/NaN|undefined/.test(corte(m, c).svg)); for (const k of ['fundacion', 'acero']) assert.ok(!/NaN|undefined/.test(estructura(m, k).svg));
});

test('Los 28 pilares caben dentro de un muro y ninguno cae en una puerta ni en una ventana', () => {
  assert.equal(e.pilares.length, 28);
  for (const [x, y, k] of e.pilares) {
    const a = P[k].ancho / 2, b = P[k].alto / 2, suyos = muros.filter(({ t }) => (t.h ? junta(t.fijo, y) && x >= t.ini - 1e-6 && x <= t.fin + 1e-6 : junta(t.fijo, x) && y >= t.ini - 1e-6 && y <= t.fin + 1e-6)); assert.ok(suyos.length, `pilar en ${x}, ${y} sin muro`);
    assert.ok(suyos.some(({ t }) => t.esp / 2 - (t.h ? b : a) >= 0.02), `pilar en ${x}, ${y}: no cabe con su terminación`);
    for (const { w, t } of suyos) for (const v of w.vanos) { const l = t.h ? x : y, k2 = t.h ? a : b; assert.ok(l + k2 <= v.de - 0.02 || l - k2 >= v.a + 0.02, `pilar en ${x}, ${y} dentro de ${v.recinto ?? w.id}`); }
  }
});

test('Ninguna viga se ve, cada una se apoya en algo y ningún tramo pasa los de la propuesta', () => {
  for (const v of vigas) assert.ok(aceroOculto(m, v), `${v.id} a la vista en ${v.rect}`); assert.ok(!aceroOculto(m, { ...vigas.find((v) => v.id === 'principal'), baja: 0.4 }), 'la prueba sabe ver una viga que asoma');
  const pilar = (x, y) => e.pilares.some((p) => junta(p[0], x) && junta(p[1], y)), centro = (v) => (v.eje === 'x' ? (v.rect[1] + v.rect[3]) / 2 : (v.rect[0] + v.rect[2]) / 2), [pr] = vigas.filter((v) => v.id === 'principal'), [ma] = vigas.filter((v) => v.id === 'maestra'), [di] = vigas.filter((v) => v.id === 'dintel');
  // Dónde se apoya cada viga: en sus pilares y, la principal, también en la maestra y en el dintel. Las de techo, en todo lo que cruzan.
  const apoyos = (v) => { const c = centro(v), [i, f] = v.eje === 'x' ? [v.rect[0], v.rect[2]] : [v.rect[1], v.rect[3]], l = e.pilares.filter((p) => junta(p[v.eje === 'x' ? 1 : 0], c)).map((p) => p[v.eje === 'x' ? 0 : 1]);
    if (v.id === 'principal') { assert.ok(c > ma.rect[0] && c < ma.rect[2] && c > di.rect[0] && c < di.rect[2]); l.push(centro(ma), centro(di)); }
    if (v.id === 'techo') l.push(...vigas.filter((q) => q.eje === 'y' && q.id !== 'amarre' && q.rect[1] - 0.11 <= c && q.rect[3] + 0.11 >= c).map(centro)); return [...new Set(l.filter((q) => q >= i - 0.01 && q <= f + 0.01).map((q) => +q.toFixed(3)))].sort((a, b) => a - b); };
  for (const v of vigas) {
    const a = apoyos(v), [i, f] = v.eje === 'x' ? [v.rect[0], v.rect[2]] : [v.rect[1], v.rect[3]], vuelo = v.id === 'techo' ? 0.11 : 0.01; assert.ok(a.length >= 2 && a[0] - i <= vuelo && f - a.at(-1) <= vuelo, `${v.id} en ${centro(v)}: se apoya en ${a}`);
    const luz = Math.max(...a.slice(1).map((q, n) => q - a[n])); assert.ok(luz <= (v.id === 'principal' ? 5.84 : v.id === 'maestra' ? 5.3 : v.id === 'techo' ? 4.16 : 4.6) + 1e-6, `${v.id} en ${centro(v)}: ${luz.toFixed(2)} m`);
  }
  assert.ok(pilar(ma.rect[0], centro(ma)) && pilar(ma.rect[2], centro(ma))); for (let i = 1; i < e.costaneras.y.length; i++) assert.ok(e.costaneras.y[i] - e.costaneras.y[i - 1] <= 1.33);
  for (const y of [0, 3.16, fondoCasa(m)]) assert.ok(bajoViga(m, pr, y) > 2.3, 'pasa sobre las cabezas'); assert.ok(bajoViga(m, di, 0) >= 2.2 + 0.1, 'el dintel libra la ventana de la cocina');
});

test('Las cruces van en muro ciego, de pilar a pilar; en el frente no cabe ninguna y el modelo lo dice', () => {
  for (const [[a, b], [c, d]] of e.cruces) { for (const q of [[a, b], [c, d]]) assert.ok(e.pilares.some((p) => junta(p[0], q[0]) && junta(p[1], q[1])), `${q}`);
    const enX = b === d, [i, f] = enX ? [a, c] : [b, d], suyo = muros.find(({ t }) => t.h === enX && junta(t.fijo, enX ? b : a) && t.ini <= i + 0.1 && t.fin >= f - 0.1); assert.ok(suyo, `cruz sin muro en ${a}, ${b}`); for (const v of suyo.w.vanos) assert.ok(v.a <= i + 0.01 || v.de >= f - 0.01, `cruz sobre ${v.recinto}`); }
  const frente = m.muros.find((w) => w.id === 'frente').vanos.filter((v) => (v.ante ?? 0) < 1.9).sort((a, b) => a.de - b.de), ciego = Math.max(...frente.map((v, i) => (frente[i + 1]?.de ?? largoCasa(m)) - v.a)); assert.ok(ciego < 1.4); assert.ok(m.supuestos.some((t) => /^Cruces de fierro/.test(t) && t.includes(`${ciego.toFixed(2).replace('.', ',')} m`)), ciego.toFixed(2));
});

test('Cada pilar tiene su zapata, sobre una viga de fundación, y ninguna choca con otra', () => {
  const Z = e.zapatas.en.map(([k, x, y]) => { const [a, b] = e.zapatas.tipos[k]; return [x - a / 2, y - b / 2, x + a / 2, y + b / 2]; }); assert.equal(Z.length, 27);
  for (const [x, y] of e.pilares) { assert.equal(Z.filter(([a, b, c, d]) => x - 0.05 > a && x + 0.05 < c && y > b && y < d).length, 1, `pilar ${x}, ${y}`); assert.ok(e.cimiento.tramos.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d), `viga bajo ${x}, ${y}`); }
  for (const [i, p] of Z.entries()) for (const q of Z.slice(i + 1)) assert.ok(p[2] <= q[0] || q[2] <= p[0] || p[3] <= q[1] || q[3] <= p[1], 'zapatas encimadas');
  for (const { t } of muros.filter(({ w }) => w.ext)) assert.ok(e.cimiento.tramos.some(([a, b, c, d]) => (t.h ? b === d && junta(b, t.fijo) && a <= t.ini + 0.1 && c >= t.fin - 0.1 : a === c && junta(a, t.fijo) && b <= t.ini + 0.1 && d >= t.fin - 0.1)), 'todo muro de afuera lleva viga');
});

test('La lista cobra una sola estructura: acero y zapatas entran, vigas de madera, panel del techo y cimiento corrido salen', () => {
  const de = (n) => new Map(lista(n).flatMap((p) => p.renglones.map((r) => [`${p.id}/${r.precio}`, r.q]))), hoy = de(m), antes = de(v56), E = esqueleto(m);
  for (const k of ['madera/viga-laminada-m3', 'sip/sip-162-alt', 'fundacion/hormigon-g20', 'piel/zinc-negro']) assert.ok(antes.has(k) && !hoy.has(k), k); assert.ok(junta(hoy.get('sip/sip-114'), antes.get('sip/sip-114')), 'los muros siguen con el panel de 114');
  assert.ok(E.kg > 3500 && E.kg < 5000 && junta(hoy.get('acero/mo-acero'), E.kg), `${E.kg}`); assert.ok(junta(hoy.get('acero/tubo-150x50x3'), e.costaneras.y.length * (largoCasa(m) + 0.2)));
  // El peso de cada tubo, a mano: perímetro por espesor por 7.850 kg/m³.
  for (const [k, q] of Object.entries(P)) if (!k.startsWith('IPE')) { const g = +k.split('x')[2] / 1000; assert.ok(Math.abs(q.kg - 2 * (q.ancho + q.alto - 2 * g) * g * 7850) < 0.02, k); }
  assert.ok(m.supuestos.some((t) => /^Estructura de acero/.test(t) && /calculista/.test(t)) && m.supuestos.some((t) => /^Fundaciones/.test(t) && /estudio de suelo/.test(t)), 'nada se da por calculado');
});
