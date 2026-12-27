// La Gantt de la obra: se arrastra, se guarda sola y la ven igual todos los que tengan el link. Las cuentas están en plan.js.
import { calcular, corta, cuando, fechaDe, semanas, siguen } from './plan.js';

const $ = (id) => document.getElementById(id);
const crear = (tag, clase, texto) => { const e = document.createElement(tag); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e; };
const boton = (texto, f, clase = '') => { const b = crear('button', clase, texto); b.type = 'button'; b.onclick = f; return b; };
const dias = (n) => `${n} ${n === 1 ? 'día' : 'días'}`;
async function pedir(datos, extra) {
  const r = await fetch('/api/gantt', datos && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(datos), ...extra }), j = await r.json();
  if (!r.ok) throw Object.assign(new Error(j.error), { estado: r.status });
  return j;
}

let plan, codigo, rev = 0, activa = null, hasta = 10, arrastre = null, arrastro = false;
const deshacer = [], copia = () => JSON.stringify({ inicio: plan.inicio, semana: plan.semana, tareas: plan.tareas }), tarea = (id) => plan.tareas.find((t) => t.id === id);

/* ---------- Guardar: de a uno, medio segundo después del último cambio ---------- */
let falta = false, enviando = false, reloj;
let pasajero = false; // un aviso que se va solo: guardar no lo tapa
const decir = (t, falla = false, dura) => { pasajero = !!dura; $('estado').textContent = t; $('estado').classList.toggle('falla', falla); if (dura) setTimeout(() => { if ($('estado').textContent === t) decir(''); }, dura); };
function cambio(antes) { deshacer.push(antes); if (deshacer.length > 60) deshacer.shift(); guardar(); pintar(); }
function guardar() { falta = true; decir('Guardando'); clearTimeout(reloj); reloj = setTimeout(enviar, 500); }
async function enviar(extra) {
  if (!falta || enviando) return;
  falta = false; enviando = true;
  try { rev = (await pedir({ rev, ...JSON.parse(copia()) }, extra)).rev; if (!falta && !pasajero) decir('Guardado'); }
  catch (e) {
    if (e.estado === 409) { falta = false; deshacer.length = 0; recibir(await pedir()); decir(e.message, true, 7000); }
    else { falta = true; decir(e.estado ? e.message : 'Sin conexión: se guarda cuando vuelva', true); }
  } finally { enviando = false; }
  if (falta) { clearTimeout(reloj); reloj = setTimeout(enviar, 4000); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(reloj); enviar({ keepalive: true }); } });
function recibir(p) { rev = p.rev; codigo ??= p.codigo; plan = { inicio: p.inicio, semana: p.semana, tareas: p.tareas }; if (!tarea(activa)) activa = null; pintar(); ficha(); }
async function latido() {
  if (document.hidden || falta || enviando || arrastre) return;
  const p = await pedir().catch(() => null); if (!p || falta || enviando || arrastre) return;
  if (p.codigo !== codigo) return location.reload();
  if (p.rev !== rev && !$('tarea').contains(document.activeElement)) { deshacer.length = 0; recibir(p); }
}

/* ---------- Dibujo ---------- */
function pintar() {
  const { total } = calcular(plan); hasta = Math.ceil((total + 2) / plan.semana) * plan.semana;
  const sem = semanas(plan, hasta), n = Math.ceil(total / plan.semana);
  $('dura').textContent = `${n} ${n === 1 ? 'semana' : 'semanas'}${plan.inicio ? `, hasta el ${corta(fechaDe(plan, total - 1))} ${fechaDe(plan, total - 1).slice(0, 4)}` : ''}`;
  $('inicio').value = plan.inicio ?? ''; $('semana').value = plan.semana; $('deshacer').disabled = !deshacer.length;
  $('tareas').replaceChildren(...plan.tareas.map((t) => {
    const li = crear('li', 'renglon'), b = boton('', () => elegir(t.id)), pista = crear('div', 'pista'), barra = crear('div', 'barra'); li.dataset.id = t.id; li.classList.toggle('activa', t.id === activa);
    b.append(crear('span', '', t.nombre), crear('small')); barra.append(crear('span', 'borde'));
    pista.append(...sem.map((s) => { const r = crear('span', 'raya'); r.style.left = `${(100 * s.dia) / hasta}%`; return r; }), crear('span', 'demora'), barra); pista.onpointerdown = (e) => tomar(e, t); pista.onclick = () => { if (!arrastro) elegir(t.id); }; // con «click» y no al soltar: si no, el mismo toque cae en la hoja que se abre y saca el teclado
    li.append(b, pista); return li;
  }));
  // Las semanas que quepan: si van muy juntas, una de cada dos, tres…
  const escala = $('escala').lastElementChild, ancho = escala.clientWidth, cada = Math.ceil((plan.inicio ? 50 : 26) / ((ancho * plan.semana) / hasta));
  $('escala').firstElementChild.textContent = plan.inicio ? 'Semana del' : 'Semana'; const corre = sem[1] && sem[1].dia < plan.semana ? 1 : 0; // la primera semana puede venir a medias
  escala.replaceChildren(...sem.filter((_, i) => (i - corre) % cada === 0 && i >= corre).map((s) => { const i = crear('i', '', s.nombre); i.style.left = `${(100 * s.dia) / hasta}%`; return i; }));
  for (const i of [...escala.children]) if (i.offsetLeft + i.offsetWidth > ancho) i.remove(); // la última fecha no se corta en el borde
  colocar();
}
/** Pone cada barra en su lugar. Al arrastrar, solo esto cambia: la escala queda quieta. */
function colocar() {
  const { de } = calcular(plan), pc = (d) => `${(100 * d) / hasta}%`;
  for (const li of $('tareas').children) {
    const t = tarea(+li.dataset.id), x = de.get(t.id), barra = li.querySelector('.barra'), demora = li.querySelector('.demora');
    barra.style.left = pc(x.parte); barra.style.width = pc(t.dias); demora.style.left = pc(x.desde); demora.style.width = pc(t.tras.length ? t.espera : 0); demora.hidden = !t.tras.length || !t.espera;
    li.querySelector('small').textContent = `${dias(t.dias)}, ${cuando(plan, x)}`;
  }
}

/* ---------- Arrastrar: toda la franja mueve la barra; el borde derecho la alarga ---------- */
function tomar(e, t) {
  if (e.button || arrastre) return;
  const pista = e.currentTarget, x0 = e.clientX, antes = copia(), largo = !!e.target.closest('.borde'), { dias: d0, espera: e0 } = t, porDia = pista.clientWidth / hasta; let movio = false, tope = false;
  arrastre = t.id; arrastro = false; pista.setPointerCapture(e.pointerId);
  const mover = (v) => {
    if (!movio && Math.abs(v.clientX - x0) < 5) return;
    movio = arrastro = true; document.body.classList.add('moviendo'); const n = Math.round((v.clientX - x0) / porDia);
    if (largo) t.dias = Math.min(400, Math.max(1, d0 + n)); else { t.espera = Math.min(400, Math.max(0, e0 + n)); tope = e0 + n < 0 && t.tras.length > 0; }
    if (tope) decir(`Va después de «${tarea(ultima(t)).nombre}»`, true); else decir(''); colocar();
  };
  const soltar = (v) => {
    arrastre = null; document.body.classList.remove('moviendo'); for (const [k, f] of [['pointermove', mover], ['pointerup', soltar], ['pointercancel', soltar]]) pista.removeEventListener(k, f);
    if (v.type === 'pointercancel') { t.dias = d0; t.espera = e0; return colocar(); }
    if (!movio) return;
    if (copia() !== antes) { cambio(antes); if (activa) ficha(); }
    if (tope) decir(`Va después de «${tarea(ultima(t)).nombre}». Para adelantarla, toca la tarea y cámbialo en «Después de»`, true, 7000);
  };
  pista.addEventListener('pointermove', mover); pista.addEventListener('pointerup', soltar); pista.addEventListener('pointercancel', soltar);
}
/** De las que van antes, la que termina última: es la que manda. */
const ultima = (t) => { const { de } = calcular(plan); return [...t.tras].sort((a, b) => de.get(b).fin - de.get(a).fin)[0]; };

/* ---------- Una tarea ---------- */
function elegir(id) { activa = activa === id ? null : id; for (const li of $('tareas').children) li.classList.toggle('activa', +li.dataset.id === activa); ficha(); if (activa) $('tareas').querySelector('.activa').scrollIntoView({ block: 'nearest' }); }
function paso(texto, valor, min, poner) {
  const d = crear('div', 'paso'), i = crear('input'), va = (n) => { n = Math.min(400, Math.max(min, Math.round(n) || min)); i.value = n; if (n !== poner()) { const antes = copia(); poner(n); cambio(antes); } };
  i.inputMode = 'numeric'; i.value = valor; i.setAttribute('aria-label', texto); i.onchange = () => va(+i.value); i.onfocus = () => i.select();
  const menos = boton('−', () => va(poner() - 1)), mas = boton('+', () => va(poner() + 1)); menos.setAttribute('aria-label', `${texto}: un día menos`); mas.setAttribute('aria-label', `${texto}: un día más`);
  d.append(crear('span', '', texto), menos, i, mas); return d;
}
function ficha() {
  const f = $('tarea'), t = tarea(activa), abierto = f.querySelector('details')?.open && +f.dataset.id === activa; f.hidden = !t; if (!t) return f.replaceChildren();
  f.dataset.id = t.id;
  const nombre = crear('label', '', 'Tarea'), i = crear('input'); i.value = t.nombre; i.maxLength = 80; i.autocomplete = 'off'; nombre.append(i);
  i.oninput = () => { $('tareas').querySelector('.activa span').textContent = i.value; };
  i.onchange = () => { const antes = copia(), n = i.value.trim(); if (!n || n === t.nombre) { i.value = t.nombre; return pintar(); } t.nombre = n; cambio(antes); };
  const d = crear('details'), s = crear('summary', '', 'Después de: '), no = siguen(plan.tareas, t.id), dice = () => { s.replaceChildren('Después de: ', crear('b', '', t.tras.map((k) => tarea(k).nombre).join(', ') || 'nada')); }; dice(); d.open = !!abierto; d.append(s);
  for (const o of plan.tareas.filter((q) => q.id !== t.id && !no.has(q.id))) { const l = crear('label'), c = crear('input'); c.type = 'checkbox'; c.checked = t.tras.includes(o.id); c.onchange = () => { const antes = copia(); t.tras = c.checked ? [...t.tras, o.id] : t.tras.filter((k) => k !== o.id); dice(); cambio(antes); }; l.append(c, o.nombre); d.append(l); }
  const k = plan.tareas.indexOf(t), subir = (n) => { const antes = copia(); plan.tareas.splice(k, 1); plan.tareas.splice(k + n, 0, t); cambio(antes); ficha(); $('tareas').querySelector('.activa').scrollIntoView({ block: 'nearest' }); };
  const orden = crear('div', 'fila'), a = boton('Subir', () => subir(-1)), b = boton('Bajar', () => subir(1)); a.disabled = k === 0; b.disabled = k === plan.tareas.length - 1;
  const borrar = boton('Borrar', () => { const antes = copia(); for (const q of plan.tareas) if (q.tras.includes(t.id)) q.tras = [...new Set([...q.tras.filter((n) => n !== t.id), ...t.tras])]; plan.tareas.splice(k, 1); activa = null; cambio(antes); ficha(); decir(`Borraste «${t.nombre}»`); }, 'borrar'); borrar.disabled = plan.tareas.length === 1;
  orden.append(a, b, borrar, boton('Listo', () => elegir(t.id), 'principal'));
  f.replaceChildren(nombre, paso('Días que dura', t.dias, 1, (n) => (n === undefined ? t.dias : (t.dias = n))), paso(t.tras.length ? 'Días de espera antes' : 'Días desde el inicio', t.espera, 0, (n) => (n === undefined ? t.espera : (t.espera = n))), d, orden);
}
$('tarea').onsubmit = (e) => { e.preventDefault(); document.activeElement.blur(); };

/* ---------- Arriba ---------- */
$('inicio').onchange = (e) => { const antes = copia(); plan.inicio = e.target.value || null; cambio(antes); };
$('semana').onchange = (e) => { const antes = copia(); plan.semana = +e.target.value; cambio(antes); };
$('agregar').onclick = () => {
  const antes = copia(), { de } = calcular(plan), tras = tarea(activa) ?? [...plan.tareas].sort((a, b) => de.get(b.id).fin - de.get(a.id).fin)[0], id = Math.max(...plan.tareas.map((t) => t.id)) + 1;
  plan.tareas.splice(activa ? plan.tareas.indexOf(tras) + 1 : plan.tareas.length, 0, { id, nombre: 'Tarea nueva', dias: 5, tras: [tras.id], espera: 0 }); activa = id; cambio(antes); ficha();
  $('tareas').querySelector('.activa').scrollIntoView({ block: 'nearest' }); const i = $('tarea').querySelector('input'); i.focus(); i.select();
};
$('deshacer').onclick = () => { const p = deshacer.pop(); if (!p) return; plan = JSON.parse(p); if (!tarea(activa)) activa = null; guardar(); pintar(); ficha(); };
addEventListener('keydown', (e) => { if (e.key === 'Escape' && activa) elegir(activa); });
new ResizeObserver(() => { if (!arrastre && plan) pintar(); }).observe($('tabla'));

try { recibir(await pedir()); } catch { decir('No se pudo abrir la Gantt. Recarga la página', true); }
setInterval(latido, 5000);
