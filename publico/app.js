import { gruposDe as gruposDeEstructura, suParte } from './estructura.js';
import { GRUPOS_MADERA } from './madera.js';
import { area, fmt, guias } from './geometria.js';
import { planta, estructura, terreno, fachada, corte, electrico, agua, guia } from './dibujo.js';
import { circuitos, demanda } from './electrico.js';

const $ = (id) => document.getElementById(id);
const crear = (tag, clase, texto) => { const e = document.createElement(tag); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e; };
const pedir = async (ruta, datos) => {
  const r = await fetch(ruta, datos && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(datos) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error);
  return j;
};

const est = { m: null, plano: 'casa', armazon: 'acero', capa: 'todo', circuito: null, piezas: [], vista: '3d', panel: false, prestado: false, fachada: 'F1', corte: null, herramienta: null, medida: [], elegidos: {}, cursor: null, punto: null, activa: null, notas: [], sello: null };
const svg = $('lienzo'), mini = $('mini');
/* Teléfono, parado o acostado: el dibujo ocupa toda la pantalla y lo demás se abre en hojas. */
const chico = matchMedia('(max-width: 900px), (max-height: 500px) and (pointer: coarse)');
let caja = [0, 0, 10, 10], cerca = null, girado = false, base = caja, escena = null, montando = null;

/* ---------- Lienzo: encuadre, acercar y mover ---------- */
function encuadrar(c) {
  caja = c;
  svg.setAttribute('viewBox', c.map((x) => x.toFixed(4)).join(' '));
  const r = svg.getBoundingClientRect();
  if (!r.width) return;
  const mPorPx = Math.max(c[2] / r.width, c[3] / r.height);
  // La letra se mantiene legible: cerca de 12 px en pantalla, con tope para que no tape el dibujo.
  svg.classList.toggle('cerca', mPorPx < 1 / 62); svg.classList.toggle('lejos', mPorPx > 1 / 22); svg.classList.toggle('media', mPorPx < 1 / 48); // el número de circuito, solo cuando se alcanza a leer
  svg.style.setProperty('--letra', Math.min(est.vista !== 'terreno' ? 0.46 : chico.matches ? 1 : 0.72, Math.max(0.05, 12.5 * mPorPx)) + 'px');
  pintarEncima();
}
const enDibujo = (e, s = svg) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(s.getScreenCTM().inverse()); return [p.x, p.y]; };
function acercar(f, [x, y] = [caja[0] + caja[2] / 2, caja[1] + caja[3] / 2]) {
  const w = Math.min(base[2] * 1.6, Math.max(1.5, caja[2] * f)), k = w / caja[2];
  encuadrar([x - (x - caja[0]) * k, y - (y - caja[1]) * k, w, caja[3] * k]);
}
svg.addEventListener('wheel', (e) => { e.preventDefault(); acercar(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.006), enDibujo(e)); }, { passive: false });
$('mas').onclick = () => acercar(0.7);
$('menos').onclick = () => acercar(1 / 0.7);
$('ajustar').onclick = () => { if (!cerca || !entera()) encuadrar(base); else if (cerca.every((x, i) => Math.abs(x - base[i]) < 0.01)) acercar(0.5); else encuadrar(cerca); decirAjustar(); };
const entera = () => caja.every((x, i) => Math.abs(x - base[i]) < 0.01), decirAjustar = () => { $('ajustar').textContent = cerca && entera() ? 'Acercar' : 'Ver todo'; };
/** Un punto de la pantalla en metros de la casa, aunque el plano esté girado. */
const enPlano = (e) => enDibujo(e, svg.querySelector('#plano') ?? svg);

const dedos = new Map();
let movio = 0, pellizco = 0, ultimoToque = 0;
const temblor = (e) => (e.pointerType === 'touch' ? 12 : 5); // un dedo nunca queda del todo quieto
svg.addEventListener('pointerdown', (e) => { if (e.target.closest('.pin')) return; svg.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 1) movio = 0; pellizco = 0; });
svg.addEventListener('pointermove', (e) => {
  if (est.herramienta === 'medir') { est.cursor = pegar(enPlano(e)); if (!dedos.size) pintarEncima(); }
  const antes = dedos.get(e.pointerId);
  if (!antes) return;
  dedos.set(e.pointerId, [e.clientX, e.clientY]);
  if (dedos.size === 2) {
    const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (pellizco) acercar(pellizco / d, enDibujo({ clientX: (p[0] + q[0]) / 2, clientY: (p[1] + q[1]) / 2 }));
    pellizco = d; movio = 99;
    return;
  }
  const dx = e.clientX - antes[0], dy = e.clientY - antes[1];
  movio += Math.abs(dx) + Math.abs(dy);
  if (movio < temblor(e)) return;
  svg.classList.add('arrastra');
  const k = 1 / svg.getScreenCTM().a;
  encuadrar([caja[0] - dx * k, caja[1] - dy * k, caja[2], caja[3]]);
});
const soltar = (e) => {
  const estaba = dedos.delete(e.pointerId);
  svg.classList.remove('arrastra');
  if (e.type !== 'pointerup' || !estaba || movio >= temblor(e) || dedos.size) return;
  // Dos toques seguidos acercan a ese punto; otros dos vuelven.
  if (e.pointerType === 'touch' && !est.herramienta && e.timeStamp - ultimoToque < 320) { ultimoToque = 0; const ini = cerca ?? base; if (caja[2] < ini[2] * 0.75) encuadrar(ini); else acercar(0.45, enDibujo(e)); return decirAjustar(); }
  ultimoToque = e.timeStamp; tocar(enPlano(e));
};
svg.addEventListener('pointerup', soltar);
svg.addEventListener('pointercancel', soltar);
new ResizeObserver(() => encuadrar(caja)).observe(svg);

/* ---------- Medir y anotar ---------- */
function pegar([x, y]) {
  let q = [x, y];
  if (['planta', 'electrico', 'agua'].includes(est.vista)) {
    const g = guias(est.m, q), tope = Math.min(0.3, 9 / svg.getScreenCTM().a);
    const cerca = (v, l) => { const c = l.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a), Infinity); return Math.abs(c - v) < tope ? c : v; };
    q = [cerca(x, g.xs), cerca(y, g.ys)];
  }
  if (est.medida.length === 1) {
    // Casi recto = recto.
    const [a, b] = est.medida[0], dx = Math.abs(q[0] - a), dy = Math.abs(q[1] - b);
    if (dy < dx * 0.08) q[1] = b; else if (dx < dy * 0.08) q[0] = a;
  }
  return q;
}
function tocar(p) {
  if (est.herramienta === 'medir') {
    if (est.medida.length === 2) est.medida = [];
    est.medida = [...est.medida, pegar(p)];
    avisar(est.medida.length === 1 ? 'Toca el segundo punto' : null);
  } else if (est.herramienta === 'anotar') {
    est.punto = p;
    $('nueva').hidden = false; if (chico.matches) abrirHoja('nota'); else if (!est.panel) { panel(true); est.prestado = true; }
    avisar(null);
    $('nueva-texto').focus();
  } else { est.activa = null; decirPunto(p); }
  pintarEncima(); pintarNotas();
}
/* Tocar un punto eléctrico dice qué es, a qué alto va y de qué circuito sale. */
function decirPunto(p) {
  const lejos = ({ en, rect: r }) => (r ? Math.hypot(Math.max(r[0] - p[0], 0, p[0] - r[2]), Math.max(r[1] - p[1], 0, p[1] - r[3])) : Math.hypot(en[0] - p[0], en[1] - p[1])), q = p && est.vista === 'electrico' && [...est.piezas].sort((a, b) => lejos(a) - lejos(b))[0];
  const cerca = q && lejos(q) < Math.max(0.35, 16 / svg.getScreenCTM().a);
  $('punto').hidden = !cerca; if (cerca) $('punto').textContent = q.dice;
}
function usar(h) {
  est.herramienta = est.herramienta === h ? null : h;
  est.medida = []; est.cursor = null; est.punto = null;
  $('nueva').hidden = true; if (hoja() === 'nota') cerrarHoja(); if (est.prestado) panel(false);
  for (const b of ['medir', 'anotar']) $(b).setAttribute('aria-pressed', est.herramienta === b);
  svg.classList.toggle('apunta', !!est.herramienta);
  avisar({ medir: 'Toca el primer punto', anotar: 'Toca el lugar del dibujo que quieres comentar' }[est.herramienta]);
  pintarEncima();
}
function avisar(t) { $('aviso').hidden = !t; $('aviso').textContent = t || ''; }
$('medir').onclick = () => usar('medir');
$('anotar').onclick = () => usar('anotar');
$('nueva-no').onclick = () => usar(null);
document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (hoja() === 'opciones') { cerrarHoja(); $('lugar').focus(); } else if (est.herramienta) usar(est.herramienta); else quitarFicha(); });
$('nueva').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const n = await pedir('/api/notas', { version: est.m.id, vista: vistaActual(), x: est.punto[0], y: est.punto[1], texto: $('nueva-texto').value });
    $('nueva-texto').value = '';
    est.notas.push(n); est.activa = n.id; est.prestado = false;
    usar(null); pintarNotas(); if (chico.matches) avisar('Nota guardada'); else mostrarActiva();
  } catch (err) { avisar(err.message); }
});

/* ---------- Capa de encima: medida y pines ---------- */
const vistaActual = () => est.vista === 'fachada' ? { tipo: 'fachada', id: est.fachada } : est.vista === 'corte' ? { tipo: 'corte', eje: est.corte.eje, pos: est.corte.pos, hacia: est.corte.hacia } : { tipo: est.vista };
const mismaVista = (a, b) => a.tipo === b.tipo && a.id === b.id && a.eje === b.eje && a.hacia === b.hacia && (a.pos === undefined || Math.abs(a.pos - b.pos) < 0.02);
function pintarEncima() {
  let g = svg.querySelector('#encima');
  if (!g || !est.m) return;
  const px = 1 / (svg.getScreenCTM()?.a || 30), r = Math.min(11, Math.max(8, 0.5 / px)) * px, v = vistaActual();
  let s = '';
  const pts = est.medida.length === 1 && est.cursor ? [...est.medida, est.cursor] : est.medida;
  if (est.herramienta === 'medir' && !est.medida.length && est.cursor) s += `<g class="medida"><circle cx="${est.cursor[0]}" cy="${est.cursor[1]}" r="${3.5 * px}"/></g>`;
  if (pts.length === 2) {
    const [[a, b], [c, d]] = pts;
    s += `<g class="medida"><line x1="${a}" y1="${b}" x2="${c}" y2="${d}"/>${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${3.5 * px}"/>`).join('')}<text class="halo" x="${(a + c) / 2 + 8 * px}" y="${(b + d) / 2 - 8 * px}" style="font-size:${15 * px}px">${fmt(Math.hypot(c - a, d - b))} m</text></g>`;
  }
  for (const n of est.notas.filter((n) => n.estado === 'abierta' && mismaVista(n.vista, v))) {
    s += `<g class="pin${n.id === est.activa ? ' activa' : ''}" data-nota="${n.id}" role="button" tabindex="0" aria-label="Nota ${n.id}"><circle cx="${n.x}" cy="${n.y}" r="${r}"/><text x="${n.x}" y="${n.y}" style="font-size:${r * 1.1}px">${n.id}</text></g>`;
  }
  if (est.punto) s += `<g class="pin nuevo"><circle cx="${est.punto[0]}" cy="${est.punto[1]}" r="${r}"/></g>`;
  g.innerHTML = s; if (girado) enderezar(g);
}
const abrirPin = (e) => {
  const p = e.target.closest?.('[data-nota]');
  if (!p || (e.type === 'keydown' && e.key !== 'Enter')) return;
  est.activa = Number(p.dataset.nota);
  pintarEncima(); pintarNotas(); if (chico.matches) abrirHoja('mas'); else panel(true);
  mostrarActiva();
};
const mostrarActiva = () => document.querySelector('.nota.activa')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
svg.addEventListener('click', abrirPin);
svg.addEventListener('keydown', abrirPin);

/* ---------- Vistas ---------- */
function boton(texto, activo, f, clase = '') { const b = crear('button', clase, texto); b.type = 'button'; b.setAttribute('aria-pressed', activo); b.onclick = f; return b; }
function opciones() {
  const o = $('opciones'), m = est.m;
  if (est.vista === 'fachada') o.replaceChildren(...m.fachadas.map((f) => boton(f.nombre, f.id === est.fachada, () => { cerrarHoja(); est.fachada = f.id; dibujar(true); })));
  else if (est.vista === 'corte') {
    const c = est.corte;
    const igual = (p) => p.eje === c.eje && p.hacia === c.hacia && Math.abs(p.pos - c.pos) < 0.005;
    const giro = boton('Mirar al otro lado', false, () => { cerrarHoja(); est.corte = { ...c, hacia: -c.hacia }; dibujar(); }, 'accion'); giro.removeAttribute('aria-pressed');
    o.replaceChildren(...m.cortes.map((p) => boton(`${p.id}. ${p.nombre}`, igual(p), () => { cerrarHoja(); est.corte = { ...p }; dibujar(true); })), giro);
  } else if (est.vista === '3d' && escena) {
    const parada = (c) => boton(c.nombre, c.id === escena.mirada, () => { cerrarHoja(); pararEn(c.id); }), util = [boton('Sin techo', !escena.techo, () => { escena.ponerTecho(!escena.techo); opciones(); })];
    if (m.interior) util.unshift(boton(chico.matches ? 'Luz' : 'Luz del día', luz.puesta, () => ponerLuz(!luz.puesta)));
    if (hayMateriales()) util.unshift(boton(chico.matches ? 'Materiales' : 'Tocar materiales', escena.tocando, () => tocarMateriales(!escena.tocando)));
    util.push(boton(NOMBRE_MODO[escena.modo], escena.modo !== 'todo', () => { escena.ponerModo(MODOS[(MODOS.indexOf(escena.modo) + 1) % MODOS.length]); opciones(); })); // V60: con todo → solo la casa → maqueta blanca
    if (m.estructura && hayMateriales()) util.push(boton('Estructura', escena.estructura, () => verEstructura(!escena.estructura)));
    if (escena.estructura) util.splice(0, util.length - 1, ...armazones()); // ahí no hay techo que sacar ni luz que cambiar, y tocar ya muestra el costo
    const adentro = ({ de: [x, y, z] }) => z < 3 && m.cuerpos.some(({ rect: [a, b, c, d] }) => x > a && x < c && y > b && y < d), l = escena.miradas;
    o.replaceChildren(crear('h2', '', 'Adentro'), ...l.filter((c) => !c.critica && adentro(c)).map(parada), crear('h2', '', 'Afuera'), ...l.filter((c) => !c.critica && !adentro(c)).map(parada), crear('h2', '', 'Para comparar versiones'), ...l.filter((c) => c.critica).map(parada)); $('utiles').replaceChildren(...util);
    $('luz').hidden = !m.interior || !luz.puesta; $('mapa').toggleAttribute('hidden', escena.estructura); ayuda();
    recorrido();
  } else if (est.vista === 'electrico') {
    o.replaceChildren(...CAPAS.map(([id, t]) => boton(t, !est.circuito && est.capa === id, () => { cerrarHoja(); est.capa = id; est.circuito = null; decirPunto(); dibujar(); })));
    if (chico.matches) o.append(crear('h2', '', 'Circuitos'), ...circuitos(m).map((c) => boton(`${c.id}. ${c.nombre}`, est.circuito === c.id, () => { cerrarHoja(); est.circuito = c.id; decirPunto(); dibujar(); }, 'ancha')));
  }
  else if (est.vista === 'planta' && m.estructura) o.replaceChildren(...PLANOS.map((p) => boton(p.nombre, est.plano === p.id, () => { cerrarHoja(); est.plano = p.id; dibujar(true); })));
  else o.replaceChildren();
  if (est.vista === 'planta') $('utiles').replaceChildren(...(est.plano === 'casa' ? [] : armazones()));
  $('utiles').hidden = est.vista !== '3d' && !(est.vista === 'planta' && $('utiles').firstChild);
  if (chico.matches) selector();
}
/* V58: la misma estructura en madera, para compararla con la de acero, que es la que se construye (Andrés, 28-dic). Lo elegido vale para el 3D y los planos. */
const armazones = () => (est.m.estructuraMadera ? [['acero', 'Acero'], ['madera', 'Madera']].map(([id, t]) => boton(t, est.armazon === id, () => cambiarArmazon(id))) : []);
function cambiarArmazon(id) {
  if (est.armazon === id) return; est.armazon = id;
  if (est.vista === 'planta') return dibujar();
  escena.verEstructura(true, id); opciones(); if (abierta) verPiezas({ grupo: null }); // la ficha de una pieza que ya no está pasa al total
}
/* V57: en «Planta», lo que no se ve de la casa: sus fundaciones y su esqueleto. */
const PLANOS = [{ id: 'casa', nombre: 'Casa' }, { id: 'fundacion', nombre: 'Fundaciones' }, { id: 'acero', nombre: 'Estructura' }];
const CAPAS = [['todo', 'Todo'], ['enchufes', 'Enchufes'], ['luces', 'Luces e interruptores'], ['respaldo', 'Si se corta la luz'], ['red', 'Internet y equipos']];
/* En el teléfono una sola barra dice qué se ve: «‹ Comedor ›». El nombre abre la lista y las flechas pasan al vecino. */
function selector() {
  if (est.vista === '3d' && escena?.estructura) { $('recorrido').hidden = false; $('lugar').textContent = est.armazon === 'madera' ? 'Estructura en madera' : 'Estructura'; $('antes').hidden = $('despues').hidden = true; return; }
  const m = est.m, c = est.corte, l = { '3d': escena && tramo(), fachada: m.fachadas, corte: m.cortes, planta: m.estructura && PLANOS }[est.vista], i = l?.findIndex((x) => (est.vista === '3d' ? x.id === escena.mirada : est.vista === 'planta' ? x.id === est.plano : est.vista === 'fachada' ? x.id === est.fachada : x.eje === c.eje && x.hacia === c.hacia && Math.abs(x.pos - c.pos) < 0.005));
  const va = (x) => { if (est.vista === '3d') pararEn(x.id); else { if (est.vista === 'fachada') est.fachada = x.id; else if (est.vista === 'planta') est.plano = x.id; else est.corte = { ...x }; dibujar(true); } };
  $('recorrido').hidden = !l && est.vista !== 'electrico';
  $('lugar').textContent = est.vista === 'electrico' ? (est.circuito ? `Circuito ${est.circuito}` : CAPAS.find(([id]) => id === est.capa)[1]) : l?.[i]?.nombre ?? 'Otro corte';
  for (const [id, k, t, dice] of [['antes', -1, '‹', 'Anterior'], ['despues', 1, '›', 'Siguiente']]) { const b = $(id); b.hidden = !l; b.style.visibility = ''; b.textContent = t; b.setAttribute('aria-label', dice); if (l) b.onclick = () => va(l[(Math.max(0, i) + k + l.length) % l.length]); }
}
$('lugar').onclick = () => (est.vista === '3d' && escena?.estructura ? verPiezas({ grupo: null }) : hoja() === 'opciones' ? cerrarHoja() : abrirHoja('opciones'));
/* Hojas del teléfono: suben desde abajo y se cierran tocando afuera o con «atrás». En el computador solo la lista de lugares usa esto: se abre sobre la barra. */
const hoja = () => document.body.dataset.hoja;
function abrirHoja(h) { if (!hoja() && chico.matches) history.pushState({ hoja: 1 }, ''); document.body.dataset.hoja = h; $('velo').hidden = h === 'ficha'; $('lugar').setAttribute('aria-expanded', h === 'opciones'); const b = h === 'opciones' && $('opciones').querySelector('[aria-pressed=true]'); if (b) { b.scrollIntoView({ block: 'nearest' }); if (!chico.matches) b.focus(); } }
function quitarHoja() { const h = hoja(); delete document.body.dataset.hoja; $('velo').hidden = true; $('lugar').setAttribute('aria-expanded', false); return h; }
function cerrarHoja() { if (quitarHoja() && chico.matches) history.back(); }
/* En el computador, notas, superficies y supuestos esperan cerrados tras un botón. En «Eléctrico» quedan a la vista solo los circuitos, que son para ir tocándolos.
   `prestado`: el panel se abrió solo para escribir una nota y se cierra al cancelarla. */
function panel(si = est.panel) {
  if (si !== est.panel) est.prestado = false;
  est.panel = si;
  document.body.dataset.panel = chico.matches ? '' : si ? 'todo' : est.vista === 'electrico' ? 'circuitos' : '';
  if (!chico.matches) $('mas-vistas').setAttribute('aria-expanded', si); else $('mas-vistas').removeAttribute('aria-expanded');
}
svg.addEventListener('touchend', (e) => { if (est.herramienta) e.preventDefault(); }, { passive: false }); // si no, el mismo toque cierra la hoja recién abierta
$('velo').onclick = () => { if (hoja() === 'nota') usar(null); else cerrarHoja(); };
$('mas-vistas').onclick = () => (!chico.matches ? panel(!est.panel) : hoja() === 'mas' ? cerrarHoja() : abrirHoja('mas'));
for (const b of document.querySelectorAll('[data-ir]')) b.onclick = () => ir({ tipo: b.dataset.ir });
addEventListener('popstate', () => {
  const v = location.hash.slice(1) || '3d'; if (quitarHoja() === 'nota') usar(null); quitarFicha();
  if (v !== est.vista && VISTAS.includes(v)) { if (est.herramienta) usar(null); est.vista = v; dibujar(true); }
});
/** Las paradas del recorrido, o las vistas para comparar si se está en una de ellas: «Siguiente» no pasa de un grupo al otro. */
const tramo = () => { const l = escena.miradas, en = !!l.find((c) => c.id === escena.mirada)?.critica; return l.filter((c) => !!c.critica === en); };
/* Recorrido en el computador: dónde estás (abre la lista de lugares), una frase y «Siguiente». */
function recorrido() {
  if (chico.matches) return; // ahí manda `selector`
  for (const id of ['antes', 'despues']) { $(id).hidden = false; $(id).removeAttribute('aria-label'); } $('antes').textContent = 'Anterior';
  if (escena.estructura) {
    $('lugar').textContent = est.armazon === 'madera' ? 'Estructura en madera' : 'Estructura'; $('recorrido').querySelector('p').textContent = `${est.armazon === 'madera' ? 'Una opción para comparar: el plan sigue siendo acero.' : 'Lo que sostiene la casa, sin sus revestimientos.'} En materiales suma ${pesos(valer(escena.piezas))}. Toca una pieza para ver su costo.`;
    $('antes').style.visibility = 'hidden'; $('despues').textContent = 'Volver a la casa'; $('despues').title = ''; $('despues').onclick = () => verEstructura(false); return;
  }
  const l = tramo(), i = l.findIndex((c) => c.id === escena.mirada), sig = l[i + 1];
  $('lugar').textContent = l[i].nombre; $('recorrido').querySelector('p').textContent = l[i].texto;
  $('antes').style.visibility = i ? '' : 'hidden';
  $('antes').onclick = () => pararEn(l[i - 1].id);
  $('despues').textContent = sig ? 'Siguiente' : 'Empezar de nuevo'; $('despues').title = sig?.nombre ?? '';
  $('despues').onclick = () => pararEn((sig ?? l[0]).id);
}
function pararEn(id) { est.anduvo = false; quitarFicha(); if (chico.matches) $('gesto').hidden = true; escena.ir(id); $('centrar').hidden = true; opciones(); }
/* Luz del día: el sol de esa hora y esa época, o el de ahora, y cuánta luz llega con las puertas abiertas o cerradas. */
const MODOS = ['todo', 'casa', 'maqueta'], NOMBRE_MODO = { todo: 'Con todo', casa: 'Solo la casa', maqueta: 'Maqueta' }; // V60: qué se ve en el 3D; el orden es el de `MODOS` en tresd.js
const MOMENTOS = [['Mañana', 9], ['Mediodía', 13], ['Atardecer', 19], ['Noche', 22]], epocaDeHoy = () => { const m = new Date().getMonth() + 1; return m > 11 || m < 3 ? 1 : m < 6 ? 2 : m < 9 ? 3 : 4; }; // V60: los cuatro momentos para comparar
const EPOCAS = [['Ahora'], ['Verano', 12, 21], ['Otoño', 3, 21], ['Invierno', 6, 21], ['Primavera', 9, 21]], luz = { puesta: false, epoca: 0, hora: 10, abiertas: false };
let reloj = 0;
function ponerLuz(si) {
  luz.puesta = si; clearInterval(reloj); if (si) reloj = setInterval(() => { if (!luz.epoca && est.vista === '3d') alumbrar(); }, 60000);
  alumbrar(); opciones();
}
async function alumbrar() {
  const { enChile, momento } = await import('./dia.js'), ya = new Date(), hoy = enChile(ya), [nombre, mes, dia] = EPOCAS[luz.epoca];
  if (!luz.epoca) luz.hora = hoy.h;
  const fecha = mes ? momento(hoy.a, mes, dia, luz.hora) : ya, h = Math.floor(luz.hora), min = Math.floor((luz.hora - h) * 60 + 0.01), cual = mes ? `${dia} de ${['marzo', 'junio', 'septiembre', 'diciembre'][mes / 3 - 1]}` : 'ahora';
  $('luz-hora').textContent = `${h}:${String(min).padStart(2, '0')}, ${cual}`; $('luz-reloj').value = luz.hora;
  $('luz-epoca').replaceChildren(...EPOCAS.map(([n], i) => boton(n, i === luz.epoca, () => { luz.epoca = i; alumbrar(); })));
  $('luz-momento').replaceChildren(...MOMENTOS.map(([n, h]) => boton(n, !!luz.epoca && luz.hora === h, () => { luz.hora = h; if (!luz.epoca) luz.epoca = epocaDeHoy(); alumbrar(); })));
  $('luz-puertas').replaceChildren(crear('span', '', 'Puertas'), ...[['Cerradas', false], ['Abiertas', true]].map(([n, v]) => boton(n, v === luz.abiertas, () => { luz.abiertas = v; alumbrar(); })));
  escena?.luzDelDia(luz.puesta ? { fecha, abiertas: luz.abiertas } : null);
}
/* Mover el reloj saca de «Ahora» y pasa a la época en que estamos. */
$('luz-reloj').oninput = (e) => { luz.hora = +e.target.value; if (!luz.epoca) luz.epoca = epocaDeHoy(); alumbrar(); };
$('luz').onsubmit = (e) => e.preventDefault();
$('luz-no').onclick = () => ponerLuz(false);
/** Una frase con dónde está el sol y cuánta luz llega al lugar donde uno está. */
function decirLuz() {
  const q = luz.puesta && escena?.luzAqui; if (!q) return;
  const [x, y] = q.dir, grados = Math.round((q.alto * 180) / Math.PI), lado = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'el lado de la terraza' : 'el lado de la suite') : y > 0 ? 'el frente' : 'el cerro';
  const cielo = q.noche ? `Es de noche: ${q.afuera ? 'están prendidas las luces de la casa' : 'está prendida la luz de esta pieza'}.` : grados < 1 ? 'El sol está en el horizonte.' : q.asoma < 0.5 ? 'El sol ya está detrás del cerro.' : grados > 68 ? 'El sol está casi encima.' : `El sol está a ${grados}° y viene por ${lado}.`;
  const n = q.lux ?? 0, lux = (v) => (v < 10 ? Math.max(1, Math.round(v)) : v < 100 ? Math.round(v / 5) * 5 : v < 1000 ? Math.round(v / 50) * 50 : Math.round(v / 500) * 500).toLocaleString('es-CL');
  const aqui = q.noche || q.lux === undefined ? '' : ` Aquí hay unos ${lux(n)} lux: ${n < 20 ? 'hay que prender la luz' : n < 100 ? 'alcanza para caminar, no para leer' : n < 300 ? 'alcanza para estar' : 'alcanza para leer y cocinar'}.${q.sol > 400 ? ' Le da el sol.' : ''}${q.rincon < n / 4 ? ` En lo más oscuro, ${lux(q.rincon)}.` : ''}`;
  const corto = q.noche ? 'Es de noche' : q.lux === undefined ? cielo : `${lux(n)} lux: ${n < 20 ? 'hay que prender la luz' : n < 100 ? 'alcanza para caminar' : n < 300 ? 'alcanza para estar' : 'alcanza para leer y cocinar'}`;
  const texto = chico.matches ? corto : cielo + aqui; if ($('luz-dice').textContent !== texto) $('luz-dice').textContent = texto;
}
/* Plano chico sobre el 3D: muestra dónde estás y hacia dónde miras, y lleva al lugar donde se hace clic. */
function mapa() {
  const g = guia(est.m, null, 'paseo'), [x, y, w, h] = g.caja;
  $('mapa').setAttribute('viewBox', g.caja.join(' ')); $('mapa').style.aspectRatio = `${w} / ${h}`;
  $('mapa').innerHTML = g.svg + '<g id="aqui"><path class="mira" d="M0 0 4.6-3.2A5.6 5.6 0 0 1 4.6 3.2z"/><circle r=".62"/></g>';
  ubicar.caja = [x + 0.8, y + 0.8, x + w - 0.8, y + h - 0.8];
}
function ubicar({ x, y, giro, aire }) {
  decirLuz();
  // Al caminar, la barra dice en qué pieza vas.
  if (est.anduvo && !aire && est.vista === '3d') {
    const en = ([a, b, c, d]) => x > a && x < c && y > b && y < d, r = est.m.recintos.find((q) => q.rects.some(en)), t = r ? (r.id === 'comun' ? 'Living y cocina' : r.nombre) : est.m.exterior.find((q) => q.nombre && en(q.rect))?.nombre.split(' y ')[0] ?? 'Afuera';
    if ($('lugar').textContent !== t) $('lugar').textContent = t;
  }
  const [a, b, c, d] = ubicar.caja ?? [];
  $('aqui')?.setAttribute('transform', `translate(${Math.min(c, Math.max(a, x))} ${Math.min(d, Math.max(b, y))}) rotate(${(giro * 180) / Math.PI})`);
}
$('mapa').addEventListener('click', (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($('mapa').getScreenCTM().inverse()); escena.irA([p.x, p.y], { deUna: true }); });
$('centrar').onclick = () => pararEn(escena.mirada);
const tactil = matchMedia('(pointer: coarse)').matches;
const ayuda = () => { $('gesto').textContent = escena?.estructura ? 'Gira con dos dedos y sepáralos para acercarte. Haz clic en una pieza para ver su costo.' : tactil ? 'Arrastra para mirar. Toca el piso para caminar.' : 'Mira alrededor con dos dedos. Haz clic donde quieras ir, o usa las flechas del teclado.'; };
ayuda();
/* En el computador la ayuda sale sola hasta que alguien camina por primera vez; después, con «?». */
const YA = 'sabe-moverse', yaSabe = () => { try { return !!localStorage.getItem(YA); } catch { return false; } };
$('gesto').hidden = !tactil && yaSabe();
$('como').onclick = () => { $('gesto').hidden = !$('gesto').hidden; };
const seMovio = (camino) => {
  if (camino) { est.anduvo = true; quitarFicha(); try { localStorage.setItem(YA, 1); } catch { /* sin guardar, la ayuda vuelve a salir */ } $('centrar').textContent = `Volver a ${escena.miradas.find((c) => c.id === escena.mirada).nombre}`; $('centrar').hidden = false; }
  if (camino || tactil) $('gesto').hidden = true;
};
async function dibujar(ajustar) {
  const m = est.m;
  $('vistas').querySelector('[data-vista=terreno]').hidden = !m.claro;
  if (est.vista === 'terreno' && !m.claro) est.vista = 'planta'; // las versiones anteriores no tienen el lugar medido
  $('vistas').querySelector('[data-vista=electrico]').hidden = !m.electrico;
  if (est.vista === 'electrico' && !m.electrico) est.vista = 'planta';
  $('vistas').querySelector('[data-vista=agua]').hidden = !m.lluvia;
  if (est.vista === 'agua' && !m.lluvia) est.vista = 'planta';
  $('vistas').querySelector('[data-vista=materiales]').hidden = $('otras').querySelector('[data-ir=materiales]').hidden = !hayMateriales();
  $('otras').querySelector('[data-ir=terreno]').hidden = !m.claro;
  if (est.vista === 'materiales' && !hayMateriales()) est.vista = '3d';
  $('circuitos').hidden = est.vista !== 'electrico'; if (est.vista !== 'electrico') decirPunto(); else pintarCircuitos();
  const es3d = est.vista === '3d', esLista = est.vista === 'materiales';
  panel(est.panel);
  $('mas-vistas').toggleAttribute('aria-current', chico.matches && ['fachada', 'corte', 'terreno', 'materiales'].includes(est.vista)); $('mesa').dataset.vista = est.vista; $('lista').hidden = !esLista; if (!es3d) quitarFicha();
  for (const b of $('vistas').querySelectorAll('[data-vista]')) b.dataset.vista === est.vista ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  const nav = $('vistas'), aqui = nav.querySelector('[aria-current]'); if (aqui && nav.scrollWidth > nav.clientWidth) nav.scrollLeft += aqui.getBoundingClientRect().left + aqui.offsetWidth / 2 - nav.getBoundingClientRect().left - nav.clientWidth / 2; // en el teléfono se desliza
  svg.toggleAttribute('hidden', es3d || esLista); $('tresd').hidden = !es3d; $('barra').hidden = es3d || esLista; $('recorrido').hidden = !es3d || !escena;
  $('guia').hidden = !['fachada', 'corte'].includes(est.vista);
  if (es3d) {
    if (est.herramienta) usar(est.herramienta);
    if (!escena) {
      avisar('Armando el 3D');
      try { escena = await (montando ??= import('./tresd.js').then(({ montar }) => montar($('tresd'), { alCaminar: () => seMovio(true), alMirar: () => seMovio(false), alPintar: ubicar, alLuz: decirLuz, alTocar: seToco }))); } catch (e) { console.error(e); montando = null; if (est.vista !== '3d') return; est.vista = 'planta'; await dibujar(true); return avisar('Este navegador no pudo abrir el 3D. Esta es la planta'); }
      avisar(null);
      if (est.vista !== '3d') return;
      $('recorrido').hidden = false; if (chico.matches) setTimeout(() => { $('gesto').hidden = true; }, 6000);
    }
    if (escena.modelo !== m) { mapa(); escena.cargar(m); }
    escena.medir(); opciones();
    return;
  }
  if (esLista) { opciones(); return pintarLista(); }
  const f = m.fachadas.find((x) => x.id === est.fachada);
  if (!m.estructura) est.plano = 'casa'; if (!m.estructuraMadera) est.armazon = 'acero';
  const d = est.vista === 'planta' ? (est.plano === 'casa' ? planta(m) : estructura(m, est.plano, est.armazon)) : est.vista === 'terreno' ? terreno(m) : est.vista === 'electrico' ? electrico(m, est) : est.vista === 'agua' ? agua(m) : est.vista === 'fachada' ? fachada(m, f) : corte(m, est.corte);
  // Con el teléfono parado, el largo de la casa va a lo alto de la pantalla y los nombres siguen derechos.
  const parado = chico.matches && innerHeight > innerWidth, giraba = girado; girado = parado && ['planta', 'electrico', 'agua'].includes(est.vista);
  svg.innerHTML = `<g id="plano"${girado ? ' transform="rotate(90)"' : ''}>${chico.matches && d.leyenda ? d.svg.replace(d.leyenda, '') : d.svg}<g id="encima"></g></g>`; est.piezas = d.piezas ?? [];
  svg.setAttribute('aria-label', est.vista === 'planta' ? `${{ casa: 'Planta', fundacion: 'Fundaciones', acero: 'Estructura' }[est.plano]}${est.plano === 'casa' ? '' : ` de la casa en ${est.armazon}`}` : est.vista === 'terreno' ? 'Terreno' : est.vista === 'electrico' ? 'Plano eléctrico' : est.vista === 'agua' ? 'Agua y gas' : est.vista === 'fachada' ? `Fachada: ${f.nombre}` : 'Corte');
  const gira = ([x, y, w, h]) => (girado ? [-(y + h), x, h, w] : [x, y, w, h]), nueva = gira(chico.matches && d.leyenda ? [d.caja[0], d.caja[1], d.caja[2], est.vista === 'agua' ? 16.6 : 11.4] : d.caja), cambia = giraba !== girado || base.some((x, i) => x !== nueva[i]);
  base = nueva; cerca = chico.matches ? gira(deCerca(m, d.caja)) : null;
  encuadrar(ajustar || cambia ? cerca ?? base : caja); decirAjustar(); if (girado) acomodarNombres(m);
  if (!$('guia').hidden) {
    const g = guia(m, est.vista === 'corte' ? est.corte : f, est.vista);
    mini.setAttribute('viewBox', g.caja.join(' ')); mini.innerHTML = g.svg;
    mini.classList.toggle('arrastrable', est.vista === 'corte');
  }
  opciones();
}
/** Lo primero que se ve en el teléfono: la casa, sin el sitio alrededor. */
function deCerca(m, [x, y, w, h]) {
  const largo = Math.max(...m.cuerpos.map((c) => c.rect[2])), fondo = Math.max(...m.cuerpos.map((c) => c.rect[3]));
  if (est.vista === 'agua') return [-1.6, -4.4, largo + 3.4, fondo + 5.4];
  if (est.vista === 'terreno') { const ys = m.claro.borde.map((p) => p[1]), y0 = Math.min(Math.min(...ys) - 1.4, m.estanque ? m.estanque.en[1] - 2.4 : -6.5); return [-4, y0, 41, Math.max(...ys) + 1.2 - y0]; } // del corte del cerro (o del estanque, V56) a la entrada: desde la V50 el claro queda más al frente
  const botones = est.vista === 'planta' && est.plano !== 'casa' && m.estructuraMadera ? 2.4 : 0; // «Acero» y «Madera» van sobre la esquina
  if (['planta', 'electrico'].includes(est.vista)) return [-0.7 - botones, -1, largo + 1.2 + botones, fondo + 1.8];
  return [x, y, w, h];
}
/** Los nombres de un plano, en grupos: los de varias líneas van juntos. */
function gruposDe(g) {
  const l = [...g.querySelectorAll('text')].filter((t) => !t.getAttribute('transform') && !t.closest('.cota') && !t.closest('.pe') && (g.id === 'encima' || !t.closest('#encima'))), n = (t, k) => +t.getAttribute(k), r = [];
  for (let i = 0; i < l.length;) { let j = i + 1; while (j < l.length && l[j].parentNode === l[i].parentNode && l[j].getAttribute('x') === l[i].getAttribute('x') && Math.abs(n(l[j], 'y') - n(l[j - 1], 'y')) < 0.9) j++; r.push(l.slice(i, j)); i = j; }
  return r;
}
const derecho = (grupo, x, y) => { const m = (+grupo[0].getAttribute('y') + +grupo.at(-1).getAttribute('y')) / 2; for (const t of grupo) { const d = +t.getAttribute('y') - m; t.setAttribute('x', x); t.setAttribute('y', y + d); t.setAttribute('transform', `rotate(-90 ${x} ${y})`); } };
/** Endereza los números de las notas y las medidas en un plano girado. */
function enderezar(g) { for (const q of gruposDe(g)) derecho(q, +q[0].getAttribute('x'), (+q[0].getAttribute('y') + +q.at(-1).getAttribute('y')) / 2); }
/** Con el plano girado, cada nombre queda derecho, dentro de su pieza y sin pisar a otro. Los de afuera de la casa siguen a lo largo del muro. */
function acomodarNombres(m) {
  const largo = Math.max(...m.cuerpos.map((c) => c.rect[2])), fondo = Math.max(...m.cuerpos.map((c) => c.rect[3])), alto = parseFloat(svg.style.getPropertyValue('--letra')), puestos = [];
  const l = gruposDe(svg.querySelector('#plano')).map((q) => ({ q, x: +q[0].getAttribute('x'), y: (+q[0].getAttribute('y') + +q.at(-1).getAttribute('y')) / 2, w: Math.max(...q.map((t) => t.getComputedTextLength())), h: alto * 1.15 * q.length, fuerte: est.vista !== 'planta' || q[0].classList.contains('t-fuerte') })).filter((t) => t.x > 0 && t.x < largo && t.y > 0 && t.y < fondo);
  for (const t of l.sort((a, b) => b.fuerte - a.fuerte)) {
    if (!t.fuerte) t.q[0].parentNode && t.q.forEach((e) => e.classList.add('menor'));
    const lado = t.q[0].classList.contains('t-m') ? 0 : -t.w / 2, caja = m.recintos.flatMap((r) => r.rects).find(([a, b, c, d]) => t.x > a && t.x < c && t.y > b && t.y < d) ?? [0, 0, largo, fondo], [, b, , d] = est.vista === 'agua' ? [0, 0, largo, fondo] : caja;
    const medio = Math.min(Math.max(t.y + lado, b + t.w / 2 + 0.12), Math.max(d - t.w / 2 - 0.12, (b + d) / 2)), cy = d - b < t.w + 0.24 ? (b + d) / 2 : medio, topa = (x) => puestos.some((p) => Math.abs(p.x - x) < (p.h + t.h) / 2 && Math.abs(p.y - cy) < (p.w + t.w) / 2 + 0.05);
    const x = [0, 1, -1, 2, -2, 3].map((k) => t.x + k * alto * 1.15).find((v) => !topa(v)) ?? t.x;
    if (t.fuerte) puestos.push({ x, y: cy, w: t.w, h: t.h });
    derecho(t.q, x, cy - lado);
  }
}
for (const b of $('vistas').querySelectorAll('[data-vista]')) b.onclick = () => { if (est.vista !== b.dataset.vista) ir({ tipo: b.dataset.vista }); };
const VISTAS = ['3d', 'planta', 'terreno', 'electrico', 'agua', 'fachada', 'corte', 'materiales'];
function ir(v) {
  if (est.herramienta) usar(est.herramienta);
  const antes = est.vista; est.vista = v.tipo; if (antes === '3d' && v.tipo !== '3d') avisar(null); // lo que se avisa en el 3D no vale en un plano
  if (v.tipo === 'fachada' && v.id) est.fachada = v.id;
  if (v.tipo === 'corte' && v.eje) est.corte = { eje: v.eje, pos: v.pos, hacia: v.hacia };
  const habia = quitarHoja();
  // En el teléfono, «atrás» vuelve del plano al 3D y no saca de la página.
  if (chico.matches) history[habia || antes !== '3d' ? 'replaceState' : 'pushState'](null, '', '#' + v.tipo); else location.replace('#' + v.tipo);
  dibujar(true);
}

/* El corte se arrastra sobre la planta guía. */
let llevando = false;
const llevar = (e) => {
  const [x, y] = enDibujo(e, mini), c = est.corte, tope = c.eje === 'x' ? 24.8 : 11.2;
  est.corte = { eje: c.eje, hacia: c.hacia, pos: Math.round(Math.min(tope, Math.max(0.2, c.eje === 'x' ? x : y)) * 20) / 20 };
  dibujar();
};
mini.addEventListener('pointerdown', (e) => { if (est.vista !== 'corte') return; llevando = true; mini.setPointerCapture(e.pointerId); llevar(e); });
mini.addEventListener('pointermove', (e) => { if (llevando) llevar(e); });
for (const t of ['pointerup', 'pointercancel']) mini.addEventListener(t, () => { llevando = false; });

/* ---------- Materiales ----------
   La lista sale de docs/materiales y lo elegido se guarda en el servidor: lo que se marca tocando el 3D aparece en la lista, y al revés. */
let mats = null, fichas = new Map(), deMadera = new Map(), abierta = null, prueba = null;
const hayMateriales = () => !!mats && est.m?.id === mats.version;
// La última usa `materiales.json`; una `vNNp`, si la hubiera, lleva la suya aparte.
async function leerMateriales() {
  const id = est.m.id; if (mats?.version === id) return;
  try { mats = await pedir(/p$/.test(id) ? `/materiales-${id}.json` : '/materiales.json'); fichas = new Map(mats.partidas.flatMap((p) => p.filas).map((f) => [f.clave, f])); deMadera = new Map((mats.madera?.filas ?? []).map((f) => [f.clave, f])); est.elegidos = await pedir('/api/elecciones'); } catch { mats = null; /* sin lista, el 3D funciona igual */ }
}
async function leerElegidos() { est.elegidos = await pedir('/api/elecciones'); repintarMateriales(); }
const pesos = (v) => `$${Math.round(v).toLocaleString('es-CL')}`, UNIDAD = { m2: 'm²', m3: 'm³', un: 'unidad', gl: 'global', kg: 'kilo', m: 'm', 'm lineal': 'm' }, cifra = (v) => v.toLocaleString('es-CL', { maximumFractionDigits: v < 10 ? 1 : 0 }), cifra2 = (v) => v.toLocaleString('es-CL', { maximumFractionDigits: 2 });
/** Lo que vale hoy un material: lo elegido o, si nadie ha elegido, la propuesta. */
function hoyVa(f) { const e = est.elegidos[f.clave], o = e?.elegido && f.opciones.find((x) => x.id === e.opcion); return { o: o || f.opciones.find((x) => x.id === f.clave) || f.opciones[0], elegido: !!o || (!e && !!f.elegido) }; }
const cuanto = (f, o) => (o.unidad === 'gl' ? '' : o.entero && o.formato && o.unidad !== 'un' ? `${cifra(f.q)} ${UNIDAD[o.unidad] ?? o.unidad}: se compran ${cifra(Math.ceil(o.cuantos))} a ${pesos(o.un)} (${o.formato.replace(/m2\b/g, 'm²')})` : o.unidad === 'un' ? (o.cuantos > 1 ? `${cifra(Math.ceil(o.cuantos))} a ${pesos(o.un)} cada uno` : '') : `${cifra(o.cuantos)} ${UNIDAD[o.unidad] ?? o.unidad} a ${pesos(o.un)}`);
function tocarMateriales(si) { escena.tocarMateriales(si); quitarFicha(); $('gesto').hidden = true; avisar(si ? 'Toca el piso, una ventana o un muro' : null); opciones(); }
function seToco(q, suyo, lleva) {
  avisar(null);
  if (!q) return quitarFicha();
  if (q.pieza) return verPiezas(q);
  if (typeof q === 'string' && fichas.has(q)) return verFicha(q, null, suyo, lleva);
  if (q.partida) return verPartida(q.partida);
  verFicha(null, q.nombre ?? 'Esto');
}
/** `suyo` es lo propio de la pieza tocada (`loSuyo`); desde la lista no viene y la ficha muestra el total de la casa. */
function verFicha(clave, nombre, suyo, lleva) { mostrarFicha({ clave, nombre, suyo, lleva }); }
const verPartida = (partida) => mostrarFicha({ partida });
function mostrarFicha(que) { abierta = que; prueba = null; $('ficha').hidden = false; $('ficha').scrollTop = 0; if (chico.matches) abrirHoja('ficha'); pintarFichaMaterial(); }
/* ---------- La estructura sola (V57) ----------
   Se toca una pieza y se ve cuánto cuesta ella; de ahí se pasa a su grupo y de su grupo al total. `que` es `{ pieza }` o `{ grupo }`, y `grupo: null` es toda la estructura. */
function verEstructura(si) {
  if (si && luz.puesta) ponerLuz(false);
  est.anduvo = false; quitarFicha(); $('gesto').hidden = $('centrar').hidden = true; escena.verEstructura(si, est.armazon); opciones(); avisar(null);
  if (si) { if (chico.matches) avisar('Toca una pieza para ver su costo'); else verPiezas({ grupo: null }); }
}
const enMadera = () => est.armazon === 'madera' && est.vista === '3d' && !!escena?.estructura, filaDe = (clave, madera = enMadera()) => (madera ? deMadera : fichas).get(clave); // en madera, cada material con la cantidad de esa opción
const parte = (clave, q, madera) => { const f = filaDe(clave, madera); return suParte(f, hoyVa(f).o, q); }, valer = (l, madera) => l.reduce((s, p) => s + p.lleva.reduce((a, [k, q]) => a + parte(k, q, madera), 0), 0);
function verPiezas(que) { mostrarFicha({ hueso: que }); escena.marcarPiezas(que.pieza ? [que.pieza] : que.grupo ? escena.piezas.filter((p) => p.grupo === que.grupo) : []); }
/** Lo que cuesta la estructura con lo que cambia junto con ella, en acero y en madera. Solo así se comparan: con acero los muros llevan panel, y con madera, el techo. */
const comparar = () => Object.fromEntries(Object.entries(mats.madera.cierra).map(([k, l]) => [k, l.reduce((s, [c, q]) => s + parte(c, q, k === 'madera'), valer(escena.piezasDe(k), k === 'madera'))]));
function pintarHueso({ pieza, grupo }) {
  const madera = enMadera(), GRUPOS = madera ? GRUPOS_MADERA : gruposDeEstructura(est.m), l = escena.piezas, g = GRUPOS.find((x) => x.id === (pieza?.grupo ?? grupo)), del = (id) => l.filter((p) => p.grupo === id), arriba = (t, v, que) => renglones('Es parte de', [[t, v, () => verPiezas(que)]]);
  if (!g) {
    const r = renglones('Lleva', GRUPOS.map((x) => [x.nombre, valer(del(x.id)), () => verPiezas({ grupo: x.id })]));
    r.querySelectorAll('button > span').forEach((s, i) => { const c = crear('i', 'color'); c.style.background = GRUPOS[i].color; s.prepend(c); s.className = 'con-color'; });
    if (!mats.madera) return [crear('h2', '', 'Toda la estructura'), crear('p', 'precio', pesos(valer(l))), crear('p', 'cuanto', 'Solo materiales: falta la mano de obra. Las medidas las confirma el calculista.'), r];
    const v = comparar(), c = renglones('Acero o madera', [['acero', 'Con acero'], ['madera', 'Con madera']].map(([id, t]) => [t, v[id], () => cambiarArmazon(id)])); c.querySelectorAll('button')[madera ? 1 : 0].setAttribute('aria-current', 'true');
    c.append(crear('p', 'cuanto', 'Suma los paneles, la aislación y la plancha que cambian con la estructura. Falta la mano de obra: ahí está la mayor diferencia.'));
    return [crear('h2', '', madera ? 'Toda la estructura, en madera' : 'Toda la estructura'), crear('p', 'precio', pesos(valer(l))), crear('p', 'cuanto', madera ? 'Es una opción para comparar, sin cálculo firmado. Solo materiales.' : 'Solo materiales: falta la mano de obra. Las medidas las confirma el calculista.'), c, r];
  }
  const lleva = new Map(); for (const p of pieza ? [pieza] : del(g.id)) for (const [k, q] of p.lleva) lleva.set(k, (lleva.get(k) ?? 0) + q);
  const trae = renglones('Lleva', [...lleva].map(([k, q]) => { const { o } = hoyVa(filaDe(k)), u = o.unidad === 'un' ? (/galón/.test(o.formato) ? 'galones' : 'unidades') : { kg: 'kilos' }[o.unidad] ?? UNIDAD[o.unidad] ?? o.unidad; return [`${filaDe(k).que}, ${(q < 100 ? cifra2 : cifra)(q)} ${u}`, parte(k, q), () => verFicha(k)]; })), n = del(g.id).length;
  if (pieza) return [crear('h2', '', pieza.nombre), crear('p', 'producto', pieza.medida), crear('p', 'precio', pesos(valer([pieza]))), crear('p', 'cuanto', g.dice), trae, ...(g.id === 'placa' || g.id === 'tablero' ? l.filter((p) => ['muro', 'metalcon'].includes(p.grupo) && p.muro === pieza.muro).map((p) => renglones(g.id === 'placa' ? 'Va clavada a' : 'Va atornillada a', [[p.nombre, valer([p]), () => verPiezas({ pieza: p })]])) : []), ...(n > 1 ? [arriba(g.id === 'afuera' ? g.nombre : `${g.nombre}: ${n}`, valer(del(g.id)), { grupo: g.id })] : [arriba('Toda la estructura', valer(l), { grupo: null })])];
  return [crear('h2', '', g.nombre), crear('p', 'precio', pesos(valer(del(g.id)))), crear('p', 'cuanto', `${n > 1 && g.id !== 'afuera' ? `Son ${n}. ` : ''}${g.dice}`), trae, arriba('Toda la estructura', valer(l), { grupo: null })];
}
function quitarFicha() { if (!abierta) return; abierta = null; $('ficha').hidden = true; escena?.desmarcar(); if (hoja() === 'ficha') cerrarHoja(); }
function pintarFichaMaterial() {
  const c = $('ficha'), no = crear('button', 'cerrar', '×'); no.type = 'button'; no.setAttribute('aria-label', 'Cerrar'); no.onclick = quitarFicha;
  if (abierta.hueso) return c.replaceChildren(no, ...pintarHueso(abierta.hueso));
  if (abierta.partida) { // un conjunto: su total y cada cosa que lleva
    const p = mats.partidas.find((x) => x.nombre === abierta.partida);
    return c.replaceChildren(no, crear('h2', '', p.nombre), crear('p', 'precio', pesos(sumar(p.filas))), crear('p', 'cuanto', p.incluye), renglones('Lleva', p.filas.map((f) => [f.que, hoyVa(f).o.total, () => verFicha(f.clave)])));
  }
  if (!abierta.clave) return c.replaceChildren(no, crear('h2', '', abierta.nombre), crear('p', '', 'No está en la lista de materiales.'));
  const f = filaDe(abierta.clave), { o: hoy, elegido } = hoyVa(f), o = f.opciones.find((x) => x.id === prueba) ?? hoy, es = elegido && o === hoy;
  const donde = crear('p', 'tienda'); if (o.url) { const a = crear('a', '', `Ver en ${o.tienda || 'la tienda'}`); a.href = o.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; donde.append(a); } else donde.append(o.tienda || 'Sin proveedor todavía');
  if (o.estimado) donde.append(crear('small', '', 'Precio estimado, sin cotizar'));
  // Lo que se cuenta por pieza muestra el precio de esa pieza, y el total de la casa aparte (Andrés: «todas las ventanas que toco me da el mismo precio»).
  const s = abierta.suyo, q = s?.q ?? (s && o.unidad === 'un' && f.q > 1 ? 1 : null), vale = (x) => (q ? (x.unidad === 'un' ? x.un : x.total / f.q) * q : x.total), n = s?.n ?? (o.unidad === 'un' ? Math.round(f.q) : 0), sol = s?.frente && fichas.get('recargo-control-solar');
  const partes = [no, crear('h2', '', (q && s.nombre) || f.que), crear('p', 'producto', q && s.medida ? `${s.medida}. ${o.nombre}` : o.nombre), crear('p', 'precio', pesos(vale(o))), crear('p', 'cuanto', !q ? cuanto(f, o) : o.unidad === 'un' ? '' : o.entero ? `${cifra(q)} ${UNIDAD[o.unidad] ?? o.unidad}, con sus recortes` : `${cifra2(q)} ${UNIDAD[o.unidad] ?? o.unidad} a ${pesos(o.un)}`), donde];
  if (sol) partes.splice(5, 0, crear('p', 'cuanto', `Da al frente: con control solar, ${pesos((hoyVa(sol).o.total / sol.q) * s.frente)} más`));
  if (q) partes.push(crear('p', 'casa', `${n > 1 ? `En la casa van ${n} y suman` : 'En toda la casa suma'} ${pesos(o.total)}.${f.opciones.length > 1 ? ' Lo que elijas vale para toda la casa.' : ''}`));
  if (enMadera()) { partes.push(renglones('Es parte de', [['Toda la estructura, en madera', valer(escena.piezas), () => verPiezas({ grupo: null })]])); return c.replaceChildren(...partes); } // no es de la lista de la casa: aquí no se elige
  const todo = mats.partidas.find((x) => x.incluye && x.filas.includes(f)), de = todo ? { titulo: 'Es parte de', partida: todo.nombre } : abierta.lleva;
  if (de) partes.push(renglones(de.titulo, de.partida ? [[de.partida, sumar(mats.partidas.find((x) => x.nombre === de.partida).filas), () => verPartida(de.partida)]] : de.claves.map((x) => [fichas.get(x).que, null, () => verFicha(x)])));
  if (f.opciones.length > 1) {
    const g = crear('fieldset'); g.append(crear('legend', '', 'Alternativas'));
    for (const x of f.opciones) { const l = crear('label'), r = crear('input'); r.type = 'radio'; r.name = 'alternativa'; r.checked = x === o; r.onchange = () => { prueba = x.id; pintarFichaMaterial(); $('ficha').querySelector('input:checked').focus({ preventScroll: true }); }; const t = crear('span', '', x.nombre); t.append(crear('small', '', x.tienda)); l.append(r, t, crear('b', '', pesos(vale(x)))); g.append(l); }
    partes.push(g);
  }
  const b = crear('button', es ? 'quitar' : 'principal', es ? 'Quitar la marca' : 'Marcar como elegido'); b.type = 'button';
  b.onclick = async () => { b.disabled = true; try { est.elegidos = await pedir('/api/elecciones', { clave: f.clave, opcion: es ? null : o.id }); prueba = null; repintarMateriales(); } catch (e) { b.disabled = false; avisar(e.message); } };
  const pie = crear('div', 'pie'); if (es) pie.append(crear('strong', '', '✓ Elegido')); pie.append(b); partes.push(pie);
  c.replaceChildren(...partes);
}
const sumar = (l) => l.reduce((s, f) => s + hoyVa(f).o.total, 0);
/** Una lista corta de materiales; tocar uno abre su ficha. Las capas de un muro van sin precio: el de la lista es el de toda la casa. */
function renglones(titulo, l) {
  const g = crear('div', 'lleva'); g.append(crear('h3', '', titulo));
  for (const [nombre, valor, ir] of l) { const b = crear('button'); b.type = 'button'; b.append(crear('span', '', nombre)); if (valor) b.append(crear('b', '', pesos(valor))); b.onclick = ir; g.append(b); }
  return g;
}
function pintarLista() {
  const todas = [...fichas.values()], n = todas.filter((f) => hoyVa(f).elegido).length, ya = new Set([...$('lista').querySelectorAll('details[open]')].map((d) => d.dataset.partida));
  const cab = crear('p', 'total'); cab.append(crear('strong', '', pesos(sumar(todas))), ` en materiales, sin mano de obra. ${n} ${n === 1 ? 'elegido' : 'elegidos'} de ${todas.length}.`);
  $('lista').replaceChildren(cab, ...mats.partidas.map((p) => {
    const d = crear('details'), s = crear('summary'); d.dataset.partida = p.nombre; d.open = ya.has(p.nombre); s.append(crear('span', '', p.nombre), crear('b', '', pesos(sumar(p.filas)))); d.append(s);
    for (const f of p.filas) { const { o, elegido } = hoyVa(f), b = crear('button'), t = crear('span', '', f.que); b.type = 'button'; t.append(crear('small', '', `${elegido ? '✓ ' : ''}${o.nombre}`)); b.append(t, crear('b', '', pesos(o.total))); b.onclick = () => verFicha(f.clave); d.append(b); }
    return d;
  }));
}
function repintarMateriales() { if (est.vista === 'materiales') pintarLista(); if (abierta) pintarFichaMaterial(); }

/* ---------- Panel ---------- */
function donde(n) {
  const v = n.vista;
  if (v.tipo === 'planta') return 'Planta';
  if (v.tipo === 'terreno') return 'Terreno';
  if (v.tipo === 'electrico') return 'Plano eléctrico';
  if (v.tipo === 'agua') return 'Agua y gas';
  if (v.tipo === 'fachada') return 'Fachada, ' + (est.m.fachadas.find((f) => f.id === v.id)?.nombre.toLowerCase() ?? v.id);
  return v.eje === 'x' ? `Corte a ${fmt(v.pos)} m de la suite` : `Corte a ${fmt(v.pos)} m del bosque`;
}
function tarjeta(n) {
  const li = crear('li', `nota${n.id === est.activa ? ' activa' : ''}${n.estado === 'resuelta' ? ' resuelta' : ''}`);
  const c = crear('div', 'cuerpo'), [primero, ...resto] = n.mensajes;
  const ver = crear('button', 'ver', primero.texto); ver.type = 'button';
  ver.onclick = () => { est.activa = n.id; if (!mismaVista(n.vista, vistaActual())) ir(n.vista); pintarEncima(); pintarNotas(); };
  c.append(ver, crear('div', 'donde', `${donde(n)}, ${primero.de}`));
  for (const r of resto) { const p = crear('p', 'resp'); p.append(crear('b', '', r.de + ': '), r.texto); c.append(p); }
  if (n.id === est.activa) {
    const f = crear('form'), t = crear('textarea'), fila = crear('div', 'fila'), ok = crear('button', 'principal', 'Responder'), fin = crear('button', '', n.estado === 'abierta' ? 'Dar por resuelta' : 'Volver a abrir');
    t.rows = 2; t.placeholder = 'Tu respuesta'; t.setAttribute('aria-label', `Respuesta a la nota ${n.id}`); fin.type = 'button';
    const enviar = async (datos) => { try { Object.assign(n, await pedir(`/api/notas/${n.id}`, datos)); if (n.estado === 'resuelta') est.activa = null; pintarNotas(); pintarEncima(); } catch (e) { avisar(e.message); } };
    f.onsubmit = (e) => { e.preventDefault(); if (t.value.trim()) enviar({ texto: t.value }); };
    fin.onclick = () => enviar({ estado: n.estado === 'abierta' ? 'resuelta' : 'abierta', ...(t.value.trim() && { texto: t.value }) });
    fila.append(ok, fin); f.append(t, fila); c.append(f);
  }
  li.append(crear('span', 'num', n.id), c);
  return li;
}
function pintarNotas() {
  const ab = est.notas.filter((n) => n.estado === 'abierta'), re = est.notas.filter((n) => n.estado === 'resuelta');
  $('cuenta').textContent = ab.length ? `${ab.length} abiertas` : 'ninguna abierta';
  $('abiertas').textContent = ab.length; $('abiertas').hidden = !ab.length;
  $('notas').replaceChildren(...ab.map(tarjeta));
  $('resueltas').hidden = !re.length;
  $('resueltas').querySelector('summary').textContent = `Resueltas (${re.length})`;
  $('resueltas').querySelector('ol').replaceChildren(...re.map(tarjeta));
}
/* Los circuitos del tablero: tocar uno muestra solo lo suyo. */
function pintarCircuitos() {
  const d = demanda(est.m), kw = (x) => `${x.toLocaleString('es-CL', { maximumFractionDigits: x < 10 ? 1 : 0 })} kW`;
  $('circuitos').querySelector('p').textContent = `Toca uno para ver solo sus puntos. Toda la casa pide cerca de ${kw(d.pedida)}; lo que va con batería, ${kw(d.respaldo)}.`;
  $('circuitos').querySelector('ol').replaceChildren(...circuitos(est.m).map((c) => { const li = crear('li'), b = boton('', est.circuito === c.id, () => { est.circuito = est.circuito === c.id ? null : c.id; decirPunto(); dibujar(); }); b.append(crear('b', '', c.id), crear('span', '', c.nombre), crear('small', '', `${c.amp} A${c.respaldo ? ', con batería' : ''}`)); li.append(b); return li; }));
}
function pintarFicha() {
  const m = est.m, t = $('superficies').querySelector('table'), m2 = (x) => `${fmt(x)} m²`;
  const fila = (a, b, c) => { const tr = crear('tr', c); tr.append(crear('td', '', a), crear('td', '', b)); return tr; };
  t.replaceChildren(...m.recintos.map((r) => fila(r.nombre, m2(area(r.rects)))), fila('Útil', m2(m.recintos.reduce((s, r) => s + area(r.rects), 0)), 'total'), fila('Construida, entre ejes', m2(area(m.cuerpos.map((c) => c.rect))), 'total'), ...m.exterior.filter((e) => e.tipo === 'terraza').map((e) => fila(e.nombre, m2(area([e.rect])))));
  $('supuestos').querySelector('ul').replaceChildren(...m.supuestos.map((s) => crear('li', '', s)));
}

/* ---------- Carga y refresco ---------- */
async function cargarVersion(id) {
  const c = est.corte, antes = c && est.m?.cortes.find((q) => q.eje === c.eje && q.hacia === c.hacia && Math.abs(q.pos - c.pos) < 0.005);
  est.m = await pedir('/api/modelo/' + id);
  if (!c || antes) est.corte = { ...(est.m.cortes.find((q) => q.id === antes?.id) ?? est.m.cortes[0]) }; // el mismo corte puede pasar por otro lado en otra versión
  await leerMateriales(); if (!hayMateriales()) quitarFicha(); else if (abierta) pintarFichaMaterial();
  pintarFicha();
}
async function listar(elegida) {
  const ids = await pedir('/api/versiones'), sel = $('version');
  sel.replaceChildren(...ids.reverse().map((id) => { const o = crear('option', '', id.toUpperCase().replace(/^(V\d+)P$/, '$1 · prueba')); o.value = id; return o; }));
  sel.value = ids.includes(elegida) ? elegida : ids[0]; // la más nueva (Andrés, 25-dic)
  return sel.value;
}
$('version').onchange = async (e) => { e.target.blur(); est.circuito = null; await cargarVersion(e.target.value); dibujar(); }; // sin foco, las flechas vuelven a mover el 3D
async function latido() {
  try {
    const s = await pedir('/api/sello'), a = est.sello;
    est.sello = s;
    if (!a) return;
    // Cambió el código de la página: se recarga, salvo que estés escribiendo.
    if (s.codigo !== a.codigo) {
      if (![...document.querySelectorAll('textarea')].some((t) => t.value.trim())) { sessionStorage.setItem('sigue', JSON.stringify({ vista: est.vista, parada: escena?.mirada })); return location.reload(); } // vuelve a donde estabas
      s.codigo = a.codigo;
    }
    if (s.modelo !== a.modelo || s.versiones !== a.versiones) {
      // Si apareció una versión nueva, se muestra esa; si no, se recarga la que estás viendo.
      await cargarVersion(await listar(s.versiones > a.versiones ? null : est.m.id));
      dibujar();
    }
    if (s.elegidos !== a.elegidos) await leerElegidos();
    // Mientras escribes una respuesta no se redibuja la lista: se actualiza en el latido siguiente.
    if (s.notas !== a.notas && document.activeElement?.closest?.('.nota form') && document.activeElement.value) est.sello = { ...s, notas: a.notas };
    else if (s.notas !== a.notas) { est.notas = await pedir('/api/notas'); pintarNotas(); pintarEncima(); }
  } catch { /* servidor apagado: se reintenta en el próximo latido */ }
}
await cargarVersion(await listar(new URLSearchParams(location.search).get('version')));
est.notas = await pedir('/api/notas');
const sigue = JSON.parse(sessionStorage.getItem('sigue') ?? 'null'), inicial = location.hash.slice(1); sessionStorage.removeItem('sigue');
if (VISTAS.includes(inicial)) est.vista = inicial;
const acomodar = () => { (chico.matches ? $('otras') : document.querySelector('header')).insertBefore(document.querySelector('.version'), chico.matches ? null : $('vistas')); };
acomodar(); chico.addEventListener('change', () => { quitarHoja(); acomodar(); dibujar(true); });
matchMedia('(orientation: portrait)').addEventListener('change', () => { if (chico.matches && est.vista !== '3d') dibujar(true); });
await dibujar(true);
if (sigue?.parada && escena?.miradas.some((c) => c.id === sigue.parada)) pararEn(sigue.parada);
pintarNotas();
await latido();
setInterval(() => { if (!document.hidden) latido(); }, 3000);
