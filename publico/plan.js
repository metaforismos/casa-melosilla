// Las cuentas de la Gantt, sin pantalla: las usan la página (gantt.js), el servidor (para revisar lo que le llega) y las pruebas.
// El tiempo va en días de trabajo desde el primero (0). Una tarea parte cuando terminan las de `tras`, más `espera` días (p. ej. la fragua del hormigón).

const DIA = 86400e3, aFecha = (t) => Date.parse(t + 'T00:00:00Z'), aTexto = (ms) => new Date(ms).toISOString().slice(0, 10);
const entero = (v, min, max) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min; };
/** Todas las que dependen de `id`, directa o indirectamente: ninguna puede ir antes de ella. */
export function siguen(tareas, id, ya = new Set()) { for (const t of tareas) if (t.tras.includes(id) && !ya.has(t.id)) { ya.add(t.id); siguen(tareas, t.id, ya); } return ya; }

/** Deja el plan en una forma válida, o dice qué le falta. */
export function limpiar(p) {
  const no = (texto) => { throw Object.assign(new Error(texto), { estado: 400 }); };
  if (!Array.isArray(p?.tareas) || !p.tareas.length) no('La Gantt necesita al menos una tarea');
  if (p.tareas.length > 80) no('Son demasiadas tareas: 80 como máximo');
  const tareas = p.tareas.map((t) => ({ id: entero(t?.id, 1, 1e6), nombre: String(t?.nombre ?? '').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Tarea', dias: entero(t?.dias, 1, 400), tras: Array.isArray(t?.tras) ? [...new Set(t.tras.map(Number))] : [], espera: entero(t?.espera, 0, 400) })), ids = new Set(tareas.map((t) => t.id));
  if (ids.size !== tareas.length) no('Hay dos tareas con el mismo número');
  for (const t of tareas) t.tras = t.tras.filter((i) => ids.has(i));
  if (tareas.some((t) => siguen(tareas, t.id).has(t.id))) no('Una tarea no puede ir después de sí misma');
  const inicio = /^20\d\d-\d\d-\d\d$/.test(p.inicio) && aFecha(p.inicio) && aTexto(aFecha(p.inicio)) === p.inicio ? p.inicio : null;
  return { inicio, semana: Number(p.semana) === 6 ? 6 : 5, tareas };
}

/** Cuándo parte y termina cada tarea, y desde cuándo podría partir (`desde`). `fin` es el primer día libre. */
export function calcular({ tareas }) {
  const de = new Map(tareas.map((t) => [t.id, t])), r = new Map();
  const ver = (t) => { if (!r.has(t.id)) { const desde = Math.max(0, ...t.tras.map((i) => ver(de.get(i)).fin)), parte = desde + t.espera; r.set(t.id, { desde, parte, fin: parte + t.dias }); } return r.get(t.id); };
  tareas.forEach(ver); return { de: r, total: Math.max(...[...r.values()].map((x) => x.fin)) };
}

const trabaja = (ms, semana) => { const d = new Date(ms).getUTCDay(); return d !== 0 && (d !== 6 || semana === 6); };
/** La fecha (AAAA-MM-DD) de un día de trabajo; sin fecha de inicio no hay. No descuenta feriados. */
export function fechaDe({ inicio, semana }, dia) {
  if (!inicio) return null;
  let ms = aFecha(inicio); while (!trabaja(ms, semana)) ms += DIA;
  for (let n = 0; n < dia;) { ms += DIA; if (trabaja(ms, semana)) n++; }
  return aTexto(ms);
}
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const corta = (f) => `${+f.slice(8)} ${MES[+f.slice(5, 7) - 1]}`;
/** Dónde parte cada semana de la hoja: los lunes si hay fecha, o cada 5 o 6 días si no. */
export function semanas(p, hasta) {
  const l = []; let dia = 0;
  if (p.inicio) { const d = new Date(aFecha(fechaDe(p, 0))).getUTCDay(); dia = d === 1 ? 0 : p.semana + 1 - d; if (dia) l.push({ dia: 0, nombre: corta(fechaDe(p, 0)) }); }
  for (let n = 1; dia < hasta; dia += p.semana, n++) l.push({ dia, nombre: p.inicio ? corta(fechaDe(p, dia)) : String(n) });
  return l;
}
/** «semana 3 a 5» o «8 mar a 19 mar». */
export function cuando(p, { parte, fin }) {
  if (p.inicio) { const [a, b] = [corta(fechaDe(p, parte)), corta(fechaDe(p, fin - 1))]; return a === b ? a : `${a} a ${b}`; }
  const [a, b] = [parte, fin - 1].map((d) => Math.floor(d / p.semana) + 1); return a === b ? `semana ${a}` : `semanas ${a} a ${b}`;
}
