// La Gantt de la inversión inicial: cuentas (plan.js) y el plan con que parte.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcular, cuando, fechaDe, limpiar, semanas, siguen } from '../publico/plan.js';

const base = JSON.parse(readFileSync(new URL('../datos/gantt.json', import.meta.url), 'utf8')), copia = () => structuredClone(base);
const t = (id, dias, tras = [], espera = 0) => ({ id, nombre: `T${id}`, dias, tras, espera });

test('una tarea parte cuando terminan todas las de antes, más su espera, y arrastra a las que siguen', () => {
  const p = limpiar({ semana: 5, tareas: [t(1, 2), t(2, 5, [1]), t(3, 1, [1, 2], 3), t(4, 4, [3])] });
  let { de, total } = calcular(p);
  assert.deepEqual([2, 3, 4].map((i) => de.get(i).parte), [2, 10, 11]); assert.equal(de.get(3).desde, 7); assert.equal(total, 15);
  p.tareas[0].dias = 7; ({ de, total } = calcular(p)); assert.deepEqual([2, 3, 4].map((i) => de.get(i).parte), [7, 15, 16]); assert.equal(total, 20);
  assert.deepEqual([...siguen(p.tareas, 2)].sort(), [3, 4]);
});

test('las fechas caen en días de trabajo, con 5 o con 6 días por semana', () => {
  const p = { inicio: '2027-03-03', semana: 5 }; // miércoles
  assert.deepEqual([0, 2, 3, 7, 8].map((d) => fechaDe(p, d)), ['2027-03-03', '2027-03-05', '2027-03-08', '2027-03-12', '2027-03-15']);
  assert.deepEqual([2, 3, 4].map((d) => fechaDe({ ...p, semana: 6 }, d)), ['2027-03-05', '2027-03-06', '2027-03-08']);
  assert.equal(fechaDe({ inicio: '2027-03-06', semana: 5 }, 0), '2027-03-08', 'si la fecha cae sábado, parte el lunes');
  assert.equal(fechaDe({ inicio: null, semana: 5 }, 3), null);
  assert.equal(cuando(p, { parte: 0, fin: 3 }), '3 mar a 5 mar'); assert.equal(cuando({ inicio: null, semana: 5 }, { parte: 4, fin: 6 }), 'semanas 1 a 2');
  for (const inicio of ['2027-03-03', '2027-03-06', '2027-03-07', '2027-03-08']) for (const semana of [5, 6]) for (const s of semanas({ inicio, semana }, 40)) if (s.dia) assert.equal(new Date(fechaDe({ inicio, semana }, s.dia) + 'T00:00:00Z').getUTCDay(), 1, `${inicio}, ${semana}: la raya va en lunes`);
});

test('el servidor rechaza lo que rompería la Gantt y ordena el resto', () => {
  for (const malo of [null, {}, { tareas: [] }, { tareas: [t(1, 1), t(1, 1)] }, { tareas: [t(1, 1, [2]), t(2, 1, [1])] }, { tareas: [t(1, 1, [1])] }, { tareas: Array.from({ length: 81 }, (_, i) => t(i + 1, 1)) }]) assert.throws(() => limpiar(malo), { estado: 400 });
  const p = limpiar({ inicio: '2027-02-31', semana: 9, rev: 4, sobra: 1, tareas: [{ id: '1', nombre: `  uno   ${'x'.repeat(200)}`, dias: -4, tras: [77], espera: 'a', precio: 5 }] });
  assert.equal(p.inicio, null); assert.equal(p.semana, 5); assert.deepEqual(Object.keys(p), ['inicio', 'semana', 'tareas']); assert.deepEqual({ ...p.tareas[0], nombre: p.tareas[0].nombre.length }, { id: 1, nombre: 80, dias: 1, tras: [], espera: 0 });
});

test('el plan inicial trae los siete puntos de la lista, en un orden que se puede construir', () => {
  const p = limpiar(copia()), { de } = calcular(p), de1 = (r) => { const x = p.tareas.find((q) => r.test(q.nombre)); assert.ok(x, String(r)); return { ...x, ...de.get(x.id) }; };
  const { rev, ...plan } = base; assert.equal(rev, 1); assert.deepEqual(p, plan, 'ya viene en su forma');
  const [estanque, planza, llenado, solar, limpieza, bodega, bano, trazado] = [/^Estanque/, /^Planza/, /llenado/, /fotovoltaico/, /^Limpieza/, /^Clóset solar y bodega/, /^Baño/, /^Trazado/].map(de1);
  const antes = (a, b) => assert.ok(a.fin <= b.parte, `${a.nombre} va antes de ${b.nombre}`);
  antes(limpieza, trazado); antes(trazado, de1(/^Poyos/)); antes(de1(/^Radier del estanque/), estanque); antes(estanque, llenado); antes(planza, llenado); antes(bodega, solar); antes(de1(/^Fosa/), de1(/^Pisos/)); antes(de1(/^Techo de los autos/), bodega); antes(de1(/^Empalme/), solar); assert.ok(bano.parte > trazado.parte);
  assert.ok(estanque.espera >= 5 && de1(/^Techo de los autos/).espera >= 5, 'el hormigón fragua antes de cargarlo');
  assert.doesNotMatch(JSON.stringify(base) + readFileSync(new URL('../publico/gantt.html', import.meta.url), 'utf8'), /\$|franklin|gonzalo|carla|andr[eé]s|costo|precio/i, 'la página es abierta: sin plata ni nombres');
});
