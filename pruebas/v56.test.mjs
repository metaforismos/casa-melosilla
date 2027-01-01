// V56 (Franklin y Andrés, 27-dic): clóset para el inversor y las baterías, bodega detrás de los autos y estanque de agua en el cerro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { altoAutos, altoEstanque, altoTerreno, piezasBodega, piezasCloset, piezasLivianas, plataforma, puertasCloset, tabiqueBano } from '../publico/geometria.js';
import { agua, corte, fachada, planta, terreno } from '../publico/dibujo.js';
import { excavacion } from '../publico/dibujo.js';
import { plantar, ESPECIES } from '../publico/bosque.js';
import { mover, solidos } from '../publico/paseo.js';
import { paradas } from '../publico/tresd.js';
import { loQueEs } from '../publico/materiales.js';
import { paraLaCasa } from '../docs/materiales/armar.mjs';

const leer = (v) => JSON.parse(readFileSync(new URL(`../modelo/${v}.json`, import.meta.url)));
const m = leer('v56'), v55 = leer('v55'), auto = (n, k) => n.muebles.find((q) => q.nombre === k).rect, solar = m.electrico.equipos.find((q) => q.aparatos), C = m.closetSolar, B = m.bodega, E = m.estanque;
const lejos = ([a, b, c, d], [e, f, g, h]) => Math.hypot(Math.max(e - c, a - g, 0), Math.max(f - d, b - h, 0));
const PUERTA = 1.1, ABRE = (65 * Math.PI) / 180; // supuestos de la V55: largo de una puerta delantera y cuánto abre
const barre = ([a, b, c, d], lado) => { const bisagra = [lado < 0 ? a : c, b + (d - b) / 3], l = []; for (let g = 0; g <= ABRE + 1e-9; g += ABRE / 20) for (let r = 0; r <= PUERTA + 1e-9; r += PUERTA / 20) l.push([bisagra[0] + lado * r * Math.sin(g), bisagra[1] + r * Math.cos(g)]); return l; }, topa = (l, r) => l.some(([x, y]) => x > r[0] && x < r[2] && y > r[1] && y < r[3]);

test('Las cuatro puertas delanteras abren enteras con el clóset y la bodega puestos; con los autos donde estaban, no', () => {
  const chocan = (n) => [['Tiida', 'Outback'], ['Outback', 'Tiida']].flatMap(([k, otro]) => [-1, 1].filter((lado) => [m.banoAfuera.rect, m.divisor.rect, C.rect, B.rect, ...m.techoAutos.pilares, auto(n, otro)].some((r) => topa(barre(auto(n, k), lado), r))).map((lado) => `${k} ${lado}`));
  assert.deepEqual(chocan(m), []); assert.deepEqual(chocan(v55), ['Tiida -1'], 'por eso se corren 25 cm');
  assert.ok(Math.abs(auto(m, 'Outback')[0] - auto(m, 'Tiida')[2] - 1.2) < 1e-9 && auto(m, 'Tiida')[1] - B.rect[3] >= 0.2, 'entre los autos y hasta la bodega'); assert.ok(auto(m, 'Tiida')[0] - C.rect[2] >= 1.1, 'se pasa junto al clóset');
});

test('Clóset solar: encierra los equipos, no pasa de 2,20 m, se ventila y cada equipo queda detrás de su puerta', () => {
  const [w] = puertasCloset(m), [a, b, c, d] = C.rect; assert.ok(a === solar.rect[0] && b === m.banoAfuera.rect[3] && d === m.divisor.rect[3] && C.alto <= 2.2, 'RGR 06/2024');
  for (const q of solar.aparatos) { assert.ok(q.de >= b + 0.1 && q.a <= d - C.muro - 0.1 && c - C.muro - (a + q.fondo) >= 0.15 && q.z[1] <= C.dintel, `${q.tipo}: adentro y con aire`); assert.ok(q.a <= C.poste[0] || q.de >= C.poste[1], `${q.tipo}: el poste no lo tapa`); }
  for (const v of w.vanos) { assert.ok(c + (v.a - v.de) <= auto(m, 'Tiida')[0] - 0.45, 'abren con el auto adentro'); assert.ok(v.celosia[0][1] < 0.5 && v.celosia[1][0] > 1.6, 'entra aire por abajo y sale por arriba'); }
  // Lo que pide el manual del Growatt SPH 10000TL-HU: 30 cm a las baterías, 50 al otro lado, 30 arriba y abajo.
  const inv = solar.aparatos.find((q) => q.tipo === 'inversor'), bat = solar.aparatos.filter((q) => q.tipo === 'bateria'), caja = solar.aparatos.find((q) => q.tipo === 'caja');
  assert.ok(Math.abs(inv.a - inv.de - 0.44) < 1e-9 && Math.abs(inv.z[1] - inv.z[0] - 0.88) < 1e-9, 'su medida real'); assert.ok(inv.de - Math.max(...bat.map((q) => q.a)) >= 0.3 - 1e-9 && d - C.muro - inv.a >= 0.5 && C.alto - C.muro - inv.z[1] >= 0.3 && inv.z[0] - caja.z[1] >= 0.3 - 1e-9, 'aire alrededor');
  const tapado = w.vanos.reduce((s, v) => s + v.a - v.de, 0) + C.poste[1] - C.poste[0]; assert.ok(Math.abs(tapado - (d - C.muro - b)) < 1e-9, 'el frente cierra entero');
  assert.deepEqual(paradas(m).find((q) => q.id === 'inversor').abre, w.vanos.map((_, i) => `${w.id}:${i}`), 'la vista lo muestra abierto'); assert.ok(!piezasCloset(m, false).some((q) => q.es === 'hoja') && piezasCloset(m).filter((q) => q.es === 'hoja').length === 3);
  const s = solidos(m); assert.ok(s.some((r) => r === C.rect), 'no se camina a través');
});

test('Bodega: el pellet de un año, lejos de las baterías, y se llega caminando desde la terraza', () => {
  const [a, b, c, d] = B.rect, g = B.muro, S = B.sacos, bat = solar.aparatos.filter((q) => q.tipo === 'bateria').map((q) => [solar.rect[0], q.de, solar.rect[0] + q.fondo, q.a]);
  assert.ok(bat.every((r) => lejos(r, S.rect) >= 1.5 && lejos(r, B.rect) >= 0.6), 'la norma pide 60 cm'); assert.ok(S.rect[2] - S.rect[0] >= 2 * 0.52 - 1e-9 && S.rect[3] - S.rect[1] >= 2 * 0.38 - 1e-9 && S.capas * 4 === S.n && 0.1 + S.capas * 0.12 < 1.5, 'caben de a cuatro'); assert.ok(S.n >= 40);
  assert.ok(S.rect[0] >= a + g && S.rect[2] <= c - g && S.rect[1] >= b + g && S.rect[3] <= d - g && S.rect[0] - (a + g + B.puerta.a - B.puerta.de) >= 0.9, 'queda lugar para herramientas');
  assert.ok(Math.abs(a - m.banoAfuera.rect[2] + m.banoAfuera.muro) < 1e-9 && b === m.banoAfuera.rect[1] && B.alto + 0.2 < altoAutos(m.techoAutos, a, b) - m.techoAutos.perfil[1], 'sigue al baño y cabe bajo el techo');
  const [, w] = tabiqueBano(m), [v] = w.vanos; assert.ok(w.id === 't-bodega' && v.giro === 1 && v.a - v.de >= 0.7 && v.a <= m.banoAfuera.tabique - 0.1, 'abre hacia adentro, sin topar la del baño');
  const s = solidos(m), y = (v.de + v.a) / 2; let p = [m.divisor.rect[0] - 0.45, y]; const va = (x, z) => { for (let i = 0; i < 60; i++) p = mover(s, p, (x - p[0]) / 8, (z - p[1]) / 8); return Math.hypot(p[0] - x, p[1] - z) < 0.05; };
  assert.ok(va(a - 0.45, y) && va(a + 1, y), 'se entra'); assert.ok(!va(a + 1, d + 0.6), 'no se atraviesa el muro');
  assert.match(planta(m).svg, />Bodega</); assert.match(planta(m).svg, />Clóset solar</); assert.ok(piezasBodega(m).filter((q) => q.es === 'saco').length === 40);
});

test('Estanque: en el cerro, plano y sin relleno, lejos del corte y de los dormitorios, con altura para dar presión', () => {
  const [x, y] = E.en, P = plataforma(m), z = altoEstanque(m), corteHasta = Math.min(...excavacion(m).tramos.map((t) => t[2]));
  assert.ok(Math.PI * E.radio ** 2 * E.alto * 1000 >= E.litros, 'le caben'); assert.ok(z >= 9 && z <= 10.5, `${z.toFixed(2)} m sobre el piso`); assert.ok(m.supuestos.some((t) => t.startsWith('Estanque de agua') && t.includes(`${z.toFixed(1).replace('.', ',')} m más alta`) && /no está medida/.test(t)));
  assert.ok(corteHasta - P[3] >= 10, 'lejos del borde del corte'); assert.ok(P[0] > m.divisor.rect[2] && P[2] < 30, 'detrás de los autos, no de los dormitorios'); assert.ok(E.radier[0] / 2 - E.radio >= 0.2);
  for (const [u, v] of [[P[0] + 0.1, P[1] + 0.1], [x, y], [P[2] - 0.1, P[3] - 0.1]]) { assert.ok(Math.abs(altoTerreno(m, v, u) - altoTerreno(m, P[3])) < 1e-9, 'parejo'); assert.ok(altoTerreno(m, v, u) <= altoTerreno(m, v) + 1e-9, 'todo sobre suelo firme'); }
  assert.equal(altoTerreno(m, y, P[2] + 1), altoTerreno(v55, y, P[2] + 1), 'el resto del cerro no cambia');
  const plantas = plantar(m, paradas(m).filter((q) => q.ancho)), antes = plantar(v55, paradas(v55).filter((q) => q.ancho)); assert.ok(plantas.every((a) => Math.hypot(a.en[0] - x, a.en[1] - y) > (ESPECIES[a.tipo].copa * a.e) / 2 + E.radio)); assert.ok(antes.length - plantas.length > 0 && antes.length - plantas.length < 60, `${antes.length - plantas.length} plantas menos`);
  const largo = (l) => l.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - l[i][0], q[1] - l[i][1]), 0); assert.ok(largo(E.planza) < 60 && E.planza.at(-1)[1] > -0.3 && E.rebalse.at(-1).join() === m.lluvia.pozos[1].join(), 'la planza llega a la casa y el rebalse, al pozo');
  assert.match(terreno(m).svg, />Estanque, 5\.400 litros</); assert.match(agua(m).svg, /Planza de 32 mm, del estanque a la casa/); for (const f of m.fachadas) assert.ok(!/NaN|undefined/.test(fachada(m, f).svg)); for (const c of m.cortes) assert.ok(!/NaN|undefined/.test(corte(m, c).svg));
});

test('La lista trae lo nuevo, y todo lo que se toca en el 3D lleva a algo de ella', () => {
  const lista = paraLaCasa(m), txt = JSON.stringify(lista), claves = new Set(lista.partidas.flatMap((p) => p.filas).map((f) => f.clave)); for (const k of ['planza-32', 'valvula-flotador', 'puerta-closet-solar', 'estanque-agua']) assert.ok(claves.has(k), k);
  assert.match(txt, /Inversor híbrido de 10 kW/); assert.match(txt, /Monofásico/);
  for (const q of piezasLivianas(m, false)) { const r = loQueEs(m, { mat: q.mat, de: { bano: q.es } }); assert.ok(r && (r.nombre || claves.has(r)), q.es); }
  for (const es of ['tanque', 'radier', 'planza']) assert.ok(claves.has(loQueEs(m, { mat: 'tanque', de: { estanque: es } })), es);
  for (const muro of [...tabiqueBano(m), ...puertasCloset(m)]) for (const vano of muro.vanos) for (const mat of ['fibro', 'hoja', 'marco']) assert.ok(claves.has(loQueEs(m, { mat, de: { muro, vano } })), muro.id);
});

test('Lo demás es la V55, salvo el inversor (Growatt de 10 kW, 27-dic) y la caja que va debajo', () => {
  const casa = (n) => ({ muros: n.muros, recintos: n.recintos, muebles: n.muebles.filter((q) => q.tipo !== 'auto'), vigas: n.vigas, alturas: n.alturas, interior: n.interior, techo: n.techoAutos, divisor: n.divisor, bano: n.banoAfuera, quincho: n.quincho, exterior: n.exterior, terreno: n.terreno, piscina: n.piscina, claro: n.claro, arboles: n.arboles, gas: n.gas, lluvia: n.lluvia, baterias: n.electrico.equipos.find((q) => q.aparatos).aparatos.filter((q) => q.tipo === 'bateria') });
  assert.deepEqual(casa(m), casa(v55));
});
