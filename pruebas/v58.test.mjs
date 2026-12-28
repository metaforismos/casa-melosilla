// V58 (Andrés, 28-dic: «si» a dibujar las cruces y el techo de los autos): lo que la revisión de la estructura encontró que faltaba para un sismo, dentro de la V57.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { aceroAutos, aceroOculto, altoAutos, altoPilar, altoTecho, bajoAutos, tirantes, tramo } from '../publico/geometria.js';
import { corte, estructura, fachada, planta } from '../publico/dibujo.js';
import { piezasEstructura } from '../publico/estructura.js';
import { esqueletoAutos, lista } from '../docs/materiales/cantidades.mjs';

const leer = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url)));
const m = leer('modelo/v58.json'), v57 = leer('modelo/v57.json'), e = m.estructura, P = e.perfiles, T = m.techoAutos, autos = aceroAutos(m);
const muros = m.muros.map((w) => ({ w, t: tramo(w) })), junta = (a, b) => Math.abs(a - b) < 1e-6, seTopan = (p, q) => Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > 1e-6 && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > 1e-6;

test('El diseño es la V57 entera: cambian solo la estructura y el fierro del techo de los autos', () => {
  const casa = ({ id, nombre, fecha, resumen, supuestos, estructura: s, estructuraMadera: q, techoAutos: t, ...n }) => n; assert.deepEqual(casa(m), casa(v57));
  const igual = ({ rect: [, ...r], perfil, borde, lineas, fuertes, acero, enLaCasa, bajoPlancha, pilares, apoyos, plancha: [, ...p], ...n }) => ({ ...n, r, p }); assert.deepEqual(igual(T), igual(v57.techoAutos), 'mismo alto, caída, paño abierto y paneles');
  const antes = v57.estructura; for (const k of ['pilares', 'cruces']) assert.deepEqual(e[k].slice(0, antes[k].length).map((q) => (k === 'pilares' ? q.slice(0, 3) : q.slice(0, 2))), antes[k], `${k}: los de la V57 siguen donde estaban`);
  assert.deepEqual(e.zapatas.en.slice(0, 27), antes.zapatas.en); for (const k of ['vigas', 'costaneras', 'cimiento']) assert.deepEqual(e[k], antes[k]);
  for (const f of m.fachadas) assert.ok(!/NaN|undefined/.test(fachada(m, f).svg)); for (const c of m.cortes) assert.ok(!/NaN|undefined/.test(corte(m, c).svg)); for (const k of ['fundacion', 'acero']) assert.ok(!/NaN|undefined/.test(estructura(m, k).svg)); assert.ok(!/NaN|undefined/.test(planta(m).svg));
});

test('Los 31 pilares caben dentro de un muro, ninguno cae en una puerta ni en una ventana, y cada uno tiene su zapata', () => {
  assert.equal(e.pilares.length, 31); assert.equal(e.zapatas.en.length, 30); const Z = e.zapatas.en.map(([k, x, y]) => { const [a, b] = e.zapatas.tipos[k]; return [x - a / 2, y - b / 2, x + a / 2, y + b / 2]; });
  for (const [x, y, k] of e.pilares) {
    const a = P[k].ancho / 2, b = P[k].alto / 2, suyos = muros.filter(({ t }) => (t.h ? junta(t.fijo, y) && x >= t.ini - 1e-6 && x <= t.fin + 1e-6 : junta(t.fijo, x) && y >= t.ini - 1e-6 && y <= t.fin + 1e-6)); assert.ok(suyos.some(({ t }) => t.esp / 2 - (t.h ? b : a) >= 0.02), `pilar en ${x}, ${y}: no cabe con su terminación`);
    for (const { w, t } of suyos) for (const v of w.vanos) { const l = t.h ? x : y, q = t.h ? a : b; assert.ok(l + q <= v.de - 0.02 + 1e-9 || l - q >= v.a + 0.02 - 1e-9, `pilar en ${x}, ${y} dentro de ${v.recinto ?? w.id}`); }
    assert.equal(Z.filter(([p, q, r, s]) => x - 0.05 > p && x + 0.05 < r && y > q && y < s).length, 1, `zapata de ${x}, ${y}`); assert.ok(e.cimiento.tramos.some(([p, q, r, s]) => x >= p && x <= r && y >= q && y <= s), `viga bajo ${x}, ${y}`);
  }
  for (const [i, p] of Z.entries()) for (const q of Z.slice(i + 1)) assert.ok(!seTopan(p, q), 'zapatas encimadas');
});

test('Once cruces en muro ciego, de pilar a pilar, y ocho sobre el cielo que no tocan las lucarnas', () => {
  const t = tirantes(m); assert.deepEqual([t.filter((q) => !q.techo).length, t.filter((q) => q.techo).length], [11, 8]); assert.deepEqual(e.cruces.map((q) => q[2] ?? 16), [16, 16, 16, 16, 16, 19, 19, 25, 25, 19, 25]);
  for (const [[a, b], [c, d]] of e.cruces) { for (const q of [[a, b], [c, d]]) assert.ok(e.pilares.some((p) => junta(p[0], q[0]) && junta(p[1], q[1])), `${q}`);
    const enX = b === d, [i, f] = enX ? [a, c] : [b, d], suyo = muros.find(({ t: w }) => w.h === enX && junta(w.fijo, enX ? b : a) && w.ini <= i + 0.1 && w.fin >= f - 0.1); assert.ok(suyo, `cruz sin muro en ${a}, ${b}`); for (const v of suyo.w.vanos) assert.ok(v.a <= i + 0.01 || v.de >= f - 0.01, `cruz sobre ${v.recinto}`); }
  // Las del techo van de marco a marco, justo bajo las vigas de techo: dentro del espesor que ya está escondido.
  const enMarco = (x, y) => e.vigas.some(({ de, a }) => (junta(de[0], a[0]) ? junta(x, de[0]) && y >= de[1] - 1e-6 && y <= a[1] + 1e-6 : junta(y, de[1]) && x >= de[0] - 1e-6 && x <= a[0] + 1e-6));
  for (const [a, b, c, d] of e.crucesTecho) { for (const [x, y] of [[a, b], [c, b], [a, d], [c, d]]) assert.ok(enMarco(x, y) && e.costaneras.y.includes(y), `punta en ${x}, ${y}`); for (const q of m.lucarnas) assert.ok(!seTopan([a, b, c, d], q.rect), 'sobre una lucarna'); }
  for (const { barras } of t.filter((q) => q.techo)) for (const b of barras) for (const [, y, z] of b) { const baja = altoTecho(m, y) - z; assert.ok(baja > e.plancha + P[e.costaneras.perfil].alto && baja < 0.24, `${baja}`); }
  for (const [a, b, c, d] of e.crucesTecho) assert.ok(aceroOculto(m, { id: 'cruz', rect: [a, b, c, d], baja: 0.2, alto: 0.02 }), `se ve la del paño ${a}, ${b}`);
  for (const q of e.pilares.filter((p) => p[3])) assert.ok(altoPilar(m, q) - altoPilar(m, q.slice(0, 3)) > 0.19, 'el que recibe una cruz llega hasta la viga de techo');
});

test('El techo de los autos va separado 4 cm de la casa, apoyado en dos de sus pilares, y sus zapatas unidas', () => {
  const muro = 18.1, [a, b, c, d] = T.rect; assert.ok(junta(a - muro, 0.04)); assert.ok(autos.vigas.every((v) => v.rect[0] >= a - 1e-6 && v.rect[2] <= c + 1e-6 && v.rect[1] >= b - 1e-6 && v.rect[3] <= d + 1e-6), 'ningún fierro sale de la cubierta');
  assert.equal(autos.apoyos.length, 2); for (const { en, rect: r } of autos.apoyos) { assert.ok(e.pilares.some((p) => junta(p[0], en[0]) && junta(p[1], en[1])), `${en}: no hay pilar`); assert.ok(r[0] < muro && r[2] > a, 'cruza la separación'); assert.ok(autos.vigas.some((v) => v.id === 'orilla' && v.rect[1] <= r[1] + 1e-6 && v.rect[3] >= r[3] - 1e-6), 'bajo una viga de orilla'); }
  // Cada pilar al centro de su zapata; las vigas de fundación llegan justo a los bordes, sin contarse dos veces.
  const [za, zb] = e.techoAutos, Z = T.pilares.map(([x0, y0, x1, y1]) => [(x0 + x1) / 2, (y0 + y1) / 2]); assert.equal(e.vigasAutos.length, 4);
  for (const [x0, y0, x1, y1] of e.vigasAutos) for (const [x, y] of [[x0, y0], [x1, y1]]) assert.ok(Z.some(([u, v]) => (y0 === y1 ? junta(v, y) && junta(Math.abs(u - x), za / 2) : junta(u, x) && junta(Math.abs(v - y), zb / 2))), `la viga termina en ${x}, ${y}`);
  const casa = e.zapatas.en.map(([k, x, y]) => { const [w, h] = e.zapatas.tipos[k]; return [x - w / 2, y - h / 2, x + w / 2, y + h / 2]; }); for (const [x, y] of Z) for (const q of casa) assert.ok(!seTopan([x - za / 2, y - zb / 2, x + za / 2, y + zb / 2], q));
});

test('Debajo del techo se pasa y caben los autos: nada baja más que antes de lo que dice el plano', () => {
  const abajo = (id, i) => { const v = autos.vigas.filter((q) => q.id === id)[i]; return Math.min(altoAutos(T, 0, v.rect[1]), altoAutos(T, 0, v.rect[3])) - v.baja - v.alto; }, dice = m.supuestos.find((t) => /^Techo del quincho/.test(t)); const [frente, atras] = [abajo('orilla', 0), abajo('orilla', 1)];
  assert.ok(atras > 2.5 && frente > 3.3); for (const h of [atras, frente]) assert.ok(dice.includes(`${h.toFixed(2).replace('.', ',')} m`), `${h}`);
  const luces = m.electrico.luces.filter((l) => ['terraza', 'quincho', 'autos'].includes(l.id)).flatMap((l) => l.focos), baja = Math.min(...luces.map(([x, y]) => bajoAutos(T, x, y))); assert.ok(m.supuestos.some((t) => t.includes('La más baja queda a 2,77 m del piso'))); assert.ok(baja > 2.76 && baja < 2.87, `${baja}`);
  // Los pilares más gruesos no quitan lugar a los autos ni topan con el muro de madera, el baño, la bodega ni las bajadas de agua.
  const cosas = [...m.muebles.filter((q) => q.tipo === 'auto').map((q) => q.rect), m.bodega.rect, m.closetSolar.rect]; for (const p of T.pilares) for (const q of cosas) assert.ok(!seTopan(p, q), `pilar en ${p} sobre ${q}`);
  // El de atrás va en la punta del muro de madera: entra en el espesor del muro del baño, sin asomar adentro, y deja libre la puerta del muro.
  const B = m.banoAfuera, k = B.muro, adentro = [B.rect[0] + k, B.rect[1] + k, B.rect[2] - k, B.rect[3] - k], w0 = m.divisor.rect, paso = m.divisor.paso; for (const p of T.pilares) { assert.ok(!seTopan(p, adentro), 'asoma en el baño'); assert.ok(!seTopan(p, [w0[0], paso.de, w0[2], paso.a]), 'tapa la puerta del muro de madera'); }
  for (const w of m.lluvia.canaletas) for (const p of T.pilares) assert.ok(!seTopan(w.rect, p), 'canaleta');
});

test('La lista cobra el fierro del techo de los autos pieza por pieza, y no dos veces', () => {
  const p = lista(m).find((q) => q.id === 'techo-autos').renglones, q = (k) => p.filter((r) => r.precio === k).reduce((s, r) => s + r.q, 0), A = esqueletoAutos(m); assert.ok(!q('acero-tubular') && !q('costanera'), 'sin los kilos por m² de antes');
  assert.ok(junta(q('ipe-200'), 2 * (T.rect[2] - T.rect[0])) && junta(q('mo-acero'), A.kg) && junta(q('mo-viga-fundacion'), 22.13) && A.kg > 1800 && A.kg < 2100, `${A.kg}`);
  // Las costaneras no dejan a la plancha ni al policarbonato pasar de la distancia que permiten.
  const y = (x) => [...new Set(autos.vigas.filter((v) => v.id === 'costanera' && v.rect[0] <= x && v.rect[2] >= x).map((v) => (v.rect[1] + v.rect[3]) / 2)), T.rect[3] - 0.05].sort((a, b) => a - b), paso = (l) => Math.max(...l.slice(1).map((v, i) => v - l[i])); assert.ok(paso(y(26)) <= 1.25 && paso(y(20)) <= 0.66, `${paso(y(26))} y ${paso(y(20))}`);
  for (const [k, w] of Object.entries(P)) if (!k.startsWith('IPE')) { const g = +k.split('x')[2] / 1000; assert.ok(Math.abs(w.kg - 2 * (w.ancho + w.alto - 2 * g) * g * 7850) < 0.02, k); }
});

test('Lo comprobado en el cálculo es lo dibujado, y nada se da por firmado', () => {
  const x = leer('docs/revision/calculos/estructura/expediente-v58.json'), cruz = (t) => new Set(x.barras.filter((b) => b.tipo === t).map((b) => b.pieza)).size; assert.deepEqual([cruz('cruz'), cruz('cruz techo'), x.pilares.length, x.fundacion.zapatas.length], [11, 8, 31, 30]);
  assert.deepEqual(x.techoAutos.pilares.map((p) => [p.x, p.y]), T.pilares.map(([a, b, c, d]) => [+((a + c) / 2).toFixed(3), +((b + d) / 2).toFixed(3)])); assert.equal(x.techoAutos.vigas.length, autos.vigas.length); assert.match(readFileSync(new URL('../docs/revision/calculos/estructura/verifica58.txt', import.meta.url), 'utf8'), /TODO CUMPLE\s*$/);
  for (const r of [/^Techo del quincho/, /^Estructura de acero/, /^Cruces de fierro/]) assert.match(m.supuestos.find((t) => r.test(t)), /sin firma|calculista/); assert.match(estructura(m, 'acero').svg, /Falta la firma de un calculista/); assert.ok(piezasEstructura(m).every((p) => p.lleva.length));
});

test('Las barras se cuentan cortando las piezas: un pilar de más de 3 m gasta una barra de 6 entera', async () => {
  const { barras, piezasAutos, piezasCasa } = await import('../docs/materiales/cortes.mjs');
  assert.deepEqual([barras([3.04, 3.04], 6), barras([2.66, 2.66, 2.66], 6), barras([18.2], 6), barras([6.04], 6), barras([9, 9], 6), barras([3.74, 3.74, 3.74], 12)], [2, 2, 4, 1, 3, 1]);
  for (const l of [piezasCasa(m), piezasAutos(m)]) for (const [k, p] of Object.entries(l)) for (const largo of [6, 12]) assert.ok(barras(p, largo) * largo >= p.reduce((a, b) => a + b, 0) - 0.05 * p.length, `${k}: alcanza con barras de ${largo}`);
  assert.equal(barras(piezasCasa(m)['75x75x4'], 6), 11);
  assert.match(execFileSync(process.execPath, ['docs/materiales/cortes.mjs', 'v58'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }), /75x75x4 .* 11 barras de 6 m/, 'la lista de corte se imprime');
});
