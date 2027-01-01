// La estructura en madera es una opción para comparar en la vista «Estructura» (Andrés, 28-dic: «no reemplaces la versión, sino que sea una opción»): cabe en la misma casa y no toca la lista ni el total.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { altoCielo, altoTecho, altoVano } from '../publico/geometria.js';
import { GRUPOS_MADERA, llenos, murosMadera, piezasMadera } from '../publico/madera.js';
import { suParte } from '../publico/estructura.js';
import { estructura } from '../publico/dibujo.js';
import { lista } from '../docs/materiales/cantidades.mjs';
import { listaMadera } from '../docs/materiales/madera.mjs';
import { paraLaCasa } from '../docs/materiales/armar.mjs';

const leer = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url))), m = leer('modelo/v58.json'), q = m.estructuraMadera, piezas = piezasMadera(m), del = (g) => piezas.filter((p) => p.grupo === g), muros = murosMadera(m), mats = paraLaCasa(m); // la lista de la V58: la de la página es la de la última, que ya no trae la opción (V59)
const fila = (k) => mats.madera.filas.find((f) => f.clave === k), opcion = (k) => fila(k).opciones.find((o) => o.id === k) ?? fila(k).opciones[0], suma = (l) => { const s = {}; for (const [k, n] of l) s[k] = (s[k] ?? 0) + n; return s; };
const huellas = (p) => [...(p.cajas ?? []).map((c) => ({ ...c })), ...(p.vigas ?? []).map(({ r, baja, alto }) => ({ r, z0: altoTecho(m, r[3]) - baja - alto, z1: altoTecho(m, r[1]) - baja, viga: true }))];

test('Están todas las piezas y las versiones anteriores no traen la opción', () => {
  for (const g of GRUPOS_MADERA) assert.ok(del(g.id).length, g.nombre); assert.equal(piezas.length, GRUPOS_MADERA.reduce((s, g) => s + del(g.id).length, 0));
  for (const p of piezas) assert.ok(p.nombre && p.medida && p.lleva.length && (p.cajas || p.vigas || p.placas || p.barras || p.fuera), p.nombre);
  assert.equal(del('muro').length, muros.length); assert.equal(del('ancla').length, 2 * muros.reduce((s, w) => s + llenos(m, w).length, 0));
  for (const v of ['v59', 'v60', 'v61', 'v62']) assert.deepEqual(piezasMadera(leer(`modelo/${v}.json`)), [], v);
});

test('Ningún palo, anclaje ni dintel tapa una puerta o una ventana, y todos caben en el grueso de su muro', () => {
  muros.forEach((w, i) => {
    const suyas = [del('muro')[i], ...del('ancla')].flatMap((p) => huellas(p)).filter(({ r }) => (w.h ? r[1] >= w.fijo - w.d / 2 - 1e-6 && r[3] <= w.fijo + w.d / 2 + 1e-6 : r[0] >= w.fijo - w.d / 2 - 1e-6 && r[2] <= w.fijo + w.d / 2 + 1e-6)), eje = w.h ? 0 : 1;
    assert.ok(huellas(del('muro')[i]).every((c) => suyas.some((s) => s.r === c.r)), `${w.id}: sobresale del muro`);
    for (const { r, z0, z1, viga } of suyas) for (const v of w.w.vanos) {
      const a = Math.max(r[eje], v.de), b = Math.min(r[eje + 2], v.a); if (b - a < 1e-6) continue; const medio = (a + b) / 2, abajo = viga ? altoTecho(m, w.h ? w.fijo : medio) - altoTecho(m, r[3]) + z0 : z0;
      assert.ok(abajo >= Math.min(altoVano(v, a), altoVano(v, b)) - 0.002 || z1 <= (v.ante ?? 0) + 1e-6, `${w.id}: una pieza en ${medio.toFixed(2)}, de ${z0.toFixed(2)} a ${z1.toFixed(2)}, tapa el vano ${v.de}–${v.a}`);
    }
  });
});

test('Ninguna viga queda a la vista: todas van sobre el cielo y bajo el panel del techo', () => {
  for (const p of [...del('viga'), ...del('fierro').filter((x) => x.vigas)]) for (const { r, baja, alto } of p.vigas) for (let i = 0; i <= 10; i++) {
    const x = r[0] + ((r[2] - r[0]) * i) / 10, y = r[1] + ((r[3] - r[1]) * ((i * 3) % 11)) / 10, z = altoTecho(m, y) - baja - alto, cielos = m.recintos.filter((s) => s.rects.some(([a, b, c, d]) => x > a && x < c && y > b && y < d)).map((s) => altoCielo(m, s, y));
    if (cielos.length) assert.ok(z >= Math.max(...cielos) - 1e-6, `${p.nombre} en ${x.toFixed(2)}, ${y.toFixed(2)}: baja a ${z.toFixed(2)} y el cielo está a ${Math.max(...cielos).toFixed(2)}`);
    assert.ok(baja >= m.alturas.espesorTecho - 1e-6);
  }
});

test('Las piezas y lo que cambia con ellas suman lo de su lista, cada una vale su parte y todo tiene precio', () => {
  const L = listaMadera(m), lleva = suma([...piezas.flatMap((p) => p.lleva), ...L.cierra.madera]);
  assert.deepEqual(Object.keys(lleva).sort(), mats.madera.filas.map((f) => f.clave).sort());
  for (const [k, n] of Object.entries(lleva)) { assert.ok(Math.abs(n - fila(k).q) < 0.01, `${k}: ${n} y la lista dice ${fila(k).q}`); assert.ok(opcion(k).total > 0 && suParte(fila(k), opcion(k), n) <= opcion(k).total + 1, k); }
  for (const [k] of L.cierra.acero) assert.ok(mats.partidas.some((p) => p.filas.some((f) => f.clave === k)), `${k} no está en la lista de la casa`);
});

test('Es solo una opción: la lista de la casa sigue en acero y los planos lo dicen', () => {
  const casa = new Set(lista(m).flatMap((p) => p.renglones.map((r) => r.precio))); for (const k of ['osb-11', 'ancla-muro', 'viga-laminada-m3', 'sip-162-alt']) assert.ok(!casa.has(k), k); assert.ok(casa.has('ipe-240'));
  for (const capa of ['fundacion', 'acero']) { const l = estructura(m, capa, 'madera').svg; assert.ok(!/NaN|undefined/.test(l)); assert.match(l, /Opción en madera/); assert.doesNotMatch(estructura(m, capa).svg, /Opción en madera/); }
  assert.doesNotMatch(JSON.stringify(mats.madera), /"mo-|"nota"|colaborador|franklin/i);
});

test('La cuenta de muros y vigas da con lo que está dibujado (docs/revision/calculos/materialidad/madera.txt)', () => {
  const t = readFileSync(new URL('../docs/revision/calculos/materialidad/madera.txt', import.meta.url), 'utf8'), [, peso, entero] = t.split(/\nmadera/), dibujo = t.split('\nVigas (')[1].split('\n').filter((l) => /^  /.test(l) && !/V56/.test(l));
  assert.doesNotMatch(peso, /NO alcanza/); assert.doesNotMatch(entero.split('\npanel SIP')[0], /NO alcanza/); for (const l of dibujo) assert.doesNotMatch(l, / NO$/, l);
  for (const v of q.vigas) { const largo = Math.max(...v.tramos.map((k) => k[2] - k[1])).toFixed(2); assert.ok(dibujo.some((l) => l.includes(v.nombre) && l.includes(`${largo} m`)), `${v.nombre}: correr madera.py`); }
  const frente = t.split('\n').filter((l) => l.includes('lo dibujado')); assert.equal(frente.length, 2); for (const l of frente) { const [, d, tope] = l.match(/se mueve +([\d.]+) mm; límites ([\d.]+)/); assert.ok(+d <= +tope, l); }
});
