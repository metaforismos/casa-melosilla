// La vista «Estructura» del 3D (Andrés, 27-dic: «ver solo la estructura con la misma lógica de tocar los materiales y ver el costo»): cada pieza con su lugar, su medida y su precio.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { acero, aceroAutos, altoTecho, altoTerreno, bajoViga, fondoCasa, largoCasa, tirantes } from '../publico/geometria.js';
import { gruposDe, piezasEstructura, suParte } from '../publico/estructura.js';
import { murosMetalcon, resisten } from '../publico/metalcon.js';
import { lista } from '../docs/materiales/cantidades.mjs';
import { ultima } from '../herramientas/ficha.mjs';

const leer = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url))), m = leer(`modelo/${ultima()}.json`), e = m.estructura, piezas = piezasEstructura(m), del = (g) => piezas.filter((p) => p.grupo === g);
const filas = leer('publico/materiales.json').partidas.flatMap((p) => p.filas), fila = (k) => filas.find((f) => f.clave === k), opcion = (k) => fila(k).opciones.find((o) => o.id === k) ?? fila(k).opciones[0], suma = (l) => { const s = {}; for (const p of l) for (const [k, q] of p.lleva) s[k] = (s[k] ?? 0) + q; return s; };

test('Están todas: zapatas, vigas de fundación, radier, pilares, vigas, cruces y el techo de afuera', () => {
  const autos = aceroAutos(m), Q = e.metalcon, muros = murosMetalcon(m);
  const n = Object.fromEntries(gruposDe(m).map((g) => [g.id, del(g.id).length]));
  assert.deepEqual(n, { zapata: e.zapatas.en.length, fundacion: e.cimiento.tramos.length + Q.cimiento.tramos.length, radier: 1, metalcon: muros.length, tablero: muros.filter((w) => w.caras).length + 1, ancla: 2 * muros.reduce((s, w) => s + resisten(m, w).length, 0), liviana: Q.dinteles.length + Q.vigas.reduce((s, v) => s + v.x.length, 0) + Q.bordes.length, fierro: e.pilares.length + acero(m).length, cruz: tirantes(m).length, afuera: 4 + e.vigasAutos.length + autos.vigas.length + autos.pilares.length + autos.apoyos.length });
  assert.equal(piezas.length, Object.values(n).reduce((a, b) => a + b)); for (const p of piezas) assert.ok(p.nombre && p.medida && p.lleva.length && (p.cajas || p.vigas || p.barras || p.placas || p.fuera), p.nombre);
  for (const v of ['v55', 'v56']) assert.deepEqual(piezasEstructura(leer(`modelo/${v}.json`)), [], `${v} no trae estructura`);
});

test('Lo que llevan las piezas suma lo mismo que la lista, y ningún material queda sin precio', () => {
  const lleva = suma(piezas), pide = {}; for (const p of lista(m).filter((q) => ['fundacion', 'acero', 'metalcon', 'techo-autos'].includes(q.id))) for (const r of p.renglones) pide[r.precio] = (pide[r.precio] ?? 0) + r.q;
  for (const [k, q] of Object.entries(lleva)) { assert.ok(fila(k), `${k} no está en la lista`); assert.ok(Math.abs(q - pide[k]) < 0.01, `${k}: ${q} y la lista dice ${pide[k]}`); }
  for (const p of lista(m).filter((q) => ['fundacion', 'acero', 'metalcon'].includes(q.id))) for (const r of p.renglones) if (!r.mo && r.precio !== 'pino-solera' && !/^mo-/.test(r.precio)) assert.ok(lleva[r.precio], `${r.precio} no lo lleva ninguna pieza`);
});

test('Cada pieza vale su parte: nunca la caja ni la barra entera, y juntas no pasan de lo que se compra', () => {
  const vale = (l) => l.reduce((s, p) => s + p.lleva.reduce((a, [k, q]) => a + suParte(fila(k), opcion(k), q), 0), 0);
  for (const [k, q] of Object.entries(suma(piezas))) assert.ok(suParte(fila(k), opcion(k), q) <= opcion(k).total + 1, k);
  assert.ok(suParte(fila('anclaje'), opcion('anclaje'), 4) < opcion('anclaje').un / 5, 'cuatro pernos no son cuatro cajas de 50');
  // Un mismo tubo va en la casa y en el techo de afuera: se compara todo junto, solo con lo que llevan las piezas. Lo que sobra son las puntas, las barras enteras y los pernos de los muros.
  const todo = vale(piezas), compra = Object.keys(suma(piezas)).reduce((s, k) => s + opcion(k).total, 0); assert.ok(todo < compra && todo > compra * 0.9, `${Math.round(todo)} y la compra ${Math.round(compra)}`);
  const [z1, z3] = ['Zapata Z1', 'Zapata Z3'].map((n) => vale([piezas.find((p) => p.nombre === n)])); assert.ok(z3 > z1 * 1.1, 'la más honda vale más');
});

test('Todo calza en alto: zapata, viga de fundación, radier, pilar y viga, sin huecos ni piezas encimadas', () => {
  const caja = (p) => p.cajas[0], [radier] = del('radier').map(caja), viga = caja(del('fundacion')[0]), junta = (a, b) => Math.abs(a - b) < 1e-6;
  assert.equal(radier.z1, 0); assert.ok(junta(viga.z1, radier.z0)); assert.ok(junta(viga.z0, viga.z1 - e.cimiento.alto));
  for (const z of del('zapata').map(caja)) { assert.ok(junta(z.z1, viga.z0)); assert.ok(z.z1 < altoTerreno(m, (z.r[1] + z.r[3]) / 2, (z.r[0] + z.r[2]) / 2) - m.alturas.losa, 'enterrada'); }
  piezas.filter((p) => /^Pilar/.test(p.nombre) && p.grupo === 'fierro').forEach((p, i) => { const [x, y] = e.pilares[i], c = caja(p), encima = acero(m).filter((v) => (v.id === 'techo') === !!e.pilares[i][3] && x > v.rect[0] - 0.01 && x < v.rect[2] + 0.01 && y > v.rect[1] - 0.01 && y < v.rect[3] + 0.01); assert.ok(junta(c.z0, radier.z0) && encima.some((v) => junta(c.z1, bajoViga(m, v, y))), `pilar en ${x}, ${y}`); assert.ok(c.z1 < altoTecho(m, y)); });
  for (const { barras } of del('cruz')) for (const b of barras) for (const [x, y, z] of b) assert.ok(x >= 0 && x <= largoCasa(m) && y >= 0 && y <= fondoCasa(m) && z >= 0 && z < altoTecho(m, y));
});
