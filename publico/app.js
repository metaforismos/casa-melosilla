import { area, fmt, guias } from './geometria.js';
import { planta, terreno, fachada, corte, electrico, agua, guia } from './dibujo.js';
import { circuitos, demanda } from './electrico.js';

const $ = (id) => document.getElementById(id);
const crear = (tag, clase, texto) => { const e = document.createElement(tag); if (clase) e.className = clase; if (texto !== undefined) e.textContent = texto; return e; };
const pedir = async (ruta, datos) => {
  const r = await fetch(ruta, datos && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(datos) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error);
  return j;
};

const est = { m: null, capa: 'todo', circuito: null, piezas: [], vista: '3d', fachada: 'F1', corte: null, herramienta: null, medida: [], cursor: null, punto: null, activa: null, notas: [], sello: null };
const svg = $('lienzo'), mini = $('mini');
let caja = [0, 0, 10, 10], base = caja, escena = null, montando = null;

/* ---------- Lienzo: encuadre, acercar y mover ---------- */
function encuadrar(c) {
  caja = c;
  svg.setAttribute('viewBox', c.map((x) => x.toFixed(4)).join(' '));
  const r = svg.getBoundingClientRect();
  if (!r.width) return;
  const mPorPx = Math.max(c[2] / r.width, c[3] / r.height);
  // La letra se mantiene legible: cerca de 12 px en pantalla, con tope para que no tape el dibujo.
  svg.classList.toggle('cerca', mPorPx < 1 / 62); svg.classList.toggle('lejos', mPorPx > 1 / 22); // el número de circuito, solo cuando se alcanza a leer
  svg.style.setProperty('--letra', Math.min(0.46, Math.max(0.05, 12.5 * mPorPx)) + 'px');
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
$('ajustar').onclick = () => encuadrar(base);

const dedos = new Map();
let movio = 0, pellizco = 0;
svg.addEventListener('pointerdown', (e) => { if (e.target.closest('.pin')) return; svg.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 1) movio = 0; pellizco = 0; });
svg.addEventListener('pointermove', (e) => {
  if (est.herramienta === 'medir') { est.cursor = pegar(enDibujo(e)); if (!dedos.size) pintarEncima(); }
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
  if (movio < 5) return;
  svg.classList.add('arrastra');
  const k = 1 / svg.getScreenCTM().a;
  encuadrar([caja[0] - dx * k, caja[1] - dy * k, caja[2], caja[3]]);
});
const soltar = (e) => {
  const estaba = dedos.delete(e.pointerId);
  svg.classList.remove('arrastra');
  if (e.type === 'pointerup' && estaba && movio < 5 && !dedos.size) tocar(enDibujo(e));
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
    $('nueva').hidden = false;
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
  $('nueva').hidden = true;
  for (const b of ['medir', 'anotar']) $(b).setAttribute('aria-pressed', est.herramienta === b);
  svg.classList.toggle('apunta', !!est.herramienta);
  avisar({ medir: 'Toca el primer punto', anotar: 'Toca el lugar del dibujo que quieres comentar' }[est.herramienta]);
  pintarEncima();
}
function avisar(t) { $('aviso').hidden = !t; $('aviso').textContent = t || ''; }
$('medir').onclick = () => usar('medir');
$('anotar').onclick = () => usar('anotar');
$('nueva-no').onclick = () => usar(null);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && est.herramienta) usar(est.herramienta); });
$('nueva').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const n = await pedir('/api/notas', { version: est.m.id, vista: vistaActual(), x: est.punto[0], y: est.punto[1], texto: $('nueva-texto').value });
    $('nueva-texto').value = '';
    est.notas.push(n); est.activa = n.id;
    usar(null); pintarNotas(); mostrarActiva();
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
  g.innerHTML = s;
}
const abrirPin = (e) => {
  const p = e.target.closest?.('[data-nota]');
  if (!p || (e.type === 'keydown' && e.key !== 'Enter')) return;
  est.activa = Number(p.dataset.nota);
  pintarEncima(); pintarNotas();
  mostrarActiva();
};
const mostrarActiva = () => document.querySelector('.nota.activa')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
svg.addEventListener('click', abrirPin);
svg.addEventListener('keydown', abrirPin);

/* ---------- Vistas ---------- */
function boton(texto, activo, f, clase = '') { const b = crear('button', clase, texto); b.type = 'button'; b.setAttribute('aria-pressed', activo); b.onclick = f; return b; }
function opciones() {
  const o = $('opciones'), m = est.m;
  if (est.vista === 'fachada') o.replaceChildren(...m.fachadas.map((f) => boton(f.nombre, f.id === est.fachada, () => { est.fachada = f.id; dibujar(true); })));
  else if (est.vista === 'corte') {
    const c = est.corte;
    const igual = (p) => p.eje === c.eje && p.hacia === c.hacia && Math.abs(p.pos - c.pos) < 0.005;
    const giro = boton('Mirar al otro lado', false, () => { est.corte = { ...c, hacia: -c.hacia }; dibujar(); }, 'accion'); giro.removeAttribute('aria-pressed');
    o.replaceChildren(...m.cortes.map((p) => boton(`${p.id}. ${p.nombre}`, igual(p), () => { est.corte = { ...p }; dibujar(true); })), giro);
  } else if (est.vista === '3d' && escena) {
    o.replaceChildren(...escena.miradas.map((c) => boton(c.nombre, c.id === escena.mirada, () => { pararEn(c.id); })), boton('Sin techo', !escena.techo, () => { escena.ponerTecho(!escena.techo); opciones(); }, 'accion'));
    if (m.interior) { const par = crear('span', 'accion'); o.lastChild.className = ''; par.append(boton('Luz del día', luz.puesta, () => ponerLuz(!luz.puesta)), o.lastChild); o.append(par); }
    $('luz').hidden = !m.interior || !luz.puesta;
    recorrido();
  } else if (est.vista === 'electrico') o.replaceChildren(...[['todo', 'Todo'], ['enchufes', 'Enchufes'], ['luces', 'Luces e interruptores'], ['respaldo', 'Si se corta la luz'], ['red', 'Internet y equipos']].map(([id, t]) => boton(t, !est.circuito && est.capa === id, () => { est.capa = id; est.circuito = null; decirPunto(); dibujar(); })));
  else o.replaceChildren();
  // En el teléfono el menú es una fila que se desliza: la opción elegida queda al medio.
  const b = o.querySelector('[aria-pressed=true]'); if (b) o.scrollLeft += b.getBoundingClientRect().left + b.offsetWidth / 2 - o.getBoundingClientRect().left - o.clientWidth / 2;
}
/* Recorrido: una frase por parada y un botón que dice cuál viene. */
function recorrido() {
  const l = escena.miradas, i = l.findIndex((c) => c.id === escena.mirada), sig = l[i + 1];
  $('recorrido').querySelector('p').textContent = l[i].texto;
  $('antes').style.visibility = i ? '' : 'hidden';
  $('antes').onclick = () => pararEn(l[i - 1].id);
  $('despues').textContent = sig ? `Siguiente: ${sig.nombre}` : 'Empezar de nuevo';
  $('despues').onclick = () => pararEn((sig ?? l[0]).id);
}
function pararEn(id) { escena.ir(id); $('centrar').hidden = true; opciones(); }
/* Luz del día: el sol de esa hora y esa época, o el de ahora, y cuánta luz llega con las puertas abiertas o cerradas. */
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
  $('luz-puertas').replaceChildren(crear('span', '', 'Puertas'), ...[['Cerradas', false], ['Abiertas', true]].map(([n, v]) => boton(n, v === luz.abiertas, () => { luz.abiertas = v; alumbrar(); })));
  escena?.luzDelDia(luz.puesta ? { fecha, abiertas: luz.abiertas } : null);
}
/* Mover el reloj saca de «Ahora» y pasa a la época en que estamos. */
$('luz-reloj').oninput = (e) => { luz.hora = +e.target.value; if (!luz.epoca) { const m = new Date().getMonth() + 1; luz.epoca = m > 11 || m < 3 ? 1 : m < 6 ? 2 : m < 9 ? 3 : 4; } alumbrar(); };
$('luz').onsubmit = (e) => e.preventDefault();
$('luz-no').onclick = () => ponerLuz(false);
/** Una frase con dónde está el sol y cuánta luz llega al lugar donde uno está. */
function decirLuz() {
  const q = luz.puesta && escena?.luzAqui; if (!q) return;
  const [x, y] = q.dir, grados = Math.round((q.alto * 180) / Math.PI), lado = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'el lado de la terraza' : 'el lado de la suite') : y > 0 ? 'el frente' : 'el cerro';
  const cielo = q.noche ? `Es de noche: ${q.afuera ? 'están prendidas las luces de la casa' : 'está prendida la luz de esta pieza'}.` : grados < 1 ? 'El sol está en el horizonte.' : q.asoma < 0.5 ? 'El sol ya está detrás del cerro.' : grados > 68 ? 'El sol está casi encima.' : `El sol está a ${grados}° y viene por ${lado}.`;
  const n = q.lux ?? 0, lux = (v) => (v < 10 ? Math.max(1, Math.round(v)) : v < 100 ? Math.round(v / 5) * 5 : v < 1000 ? Math.round(v / 50) * 50 : Math.round(v / 500) * 500).toLocaleString('es-CL');
  const aqui = q.noche || q.lux === undefined ? '' : ` Aquí hay unos ${lux(n)} lux: ${n < 20 ? 'hay que prender la luz' : n < 100 ? 'alcanza para caminar, no para leer' : n < 300 ? 'alcanza para estar' : 'alcanza para leer y cocinar'}.${q.sol > 400 ? ' Le da el sol.' : ''}${q.rincon < n / 4 ? ` En lo más oscuro, ${lux(q.rincon)}.` : ''}`;
  const texto = cielo + aqui; if ($('luz-dice').textContent !== texto) $('luz-dice').textContent = texto;
}
/* Plano chico sobre el 3D: muestra dónde estás y hacia dónde miras, y lleva al lugar donde se hace clic. */
function mapa() {
  const g = guia(est.m, null, 'paseo'), [x, y, w, h] = g.caja;
  $('mapa').setAttribute('viewBox', g.caja.join(' ')); $('mapa').style.aspectRatio = `${w} / ${h}`;
  $('mapa').innerHTML = g.svg + '<g id="aqui"><path class="mira" d="M0 0 4.6-3.2A5.6 5.6 0 0 1 4.6 3.2z"/><circle r=".62"/></g>';
  ubicar.caja = [x + 0.8, y + 0.8, x + w - 0.8, y + h - 0.8];
}
function ubicar({ x, y, giro }) {
  decirLuz();
  const [a, b, c, d] = ubicar.caja ?? [];
  $('aqui')?.setAttribute('transform', `translate(${Math.min(c, Math.max(a, x))} ${Math.min(d, Math.max(b, y))}) rotate(${(giro * 180) / Math.PI})`);
}
$('mapa').addEventListener('click', (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($('mapa').getScreenCTM().inverse()); escena.irA([p.x, p.y], { deUna: true }); });
/* Botones de flecha: se mantienen apretados para seguir; un toque corto o Enter da un paso. */
for (const b of document.querySelectorAll('[data-tecla]')) {
  let desde = 0;
  const t = b.dataset.tecla, soltar = () => { if (desde) setTimeout(() => escena.soltar(t), Math.max(0, 260 - (Date.now() - desde))); desde = 0; };
  b.onpointerdown = (e) => { if (e.button) return; b.setPointerCapture(e.pointerId); desde = Date.now(); escena.apretar(t); };
  b.onpointerup = b.onpointercancel = soltar;
  b.onclick = (e) => { if (!e.detail) { desde = Date.now(); escena.apretar(t); soltar(); } };
}
$('centrar').onclick = () => pararEn(escena.mirada);
const tactil = matchMedia('(pointer: coarse)').matches;
$('gesto').textContent = tactil ? 'Arrastra con un dedo para mirar alrededor. Toca un lugar para caminar hasta ahí.' : 'Desliza dos dedos para mirar alrededor. Haz clic en un lugar para caminar hasta ahí, o usa las flechas.';
$('como').onclick = () => { $('gesto').hidden = !$('gesto').hidden; };
const seMovio = (camino) => { if (camino || tactil) $('gesto').hidden = true; $('centrar').textContent = `Volver a ${escena.miradas.find((c) => c.id === escena.mirada).nombre}`; $('centrar').hidden = false; };
async function dibujar(ajustar) {
  const m = est.m;
  $('vistas').querySelector('[data-vista=terreno]').hidden = !m.claro;
  if (est.vista === 'terreno' && !m.claro) est.vista = 'planta'; // las versiones anteriores no tienen el lugar medido
  $('vistas').querySelector('[data-vista=electrico]').hidden = !m.electrico;
  if (est.vista === 'electrico' && !m.electrico) est.vista = 'planta';
  $('vistas').querySelector('[data-vista=agua]').hidden = !m.lluvia;
  if (est.vista === 'agua' && !m.lluvia) est.vista = 'planta';
  $('circuitos').hidden = est.vista !== 'electrico'; if (est.vista !== 'electrico') decirPunto(); else pintarCircuitos();
  const es3d = est.vista === '3d';
  for (const b of $('vistas').children) b.dataset.vista === est.vista ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  const nav = $('vistas'), aqui = nav.querySelector('[aria-current]'); if (aqui && nav.scrollWidth > nav.clientWidth) nav.scrollLeft += aqui.getBoundingClientRect().left + aqui.offsetWidth / 2 - nav.getBoundingClientRect().left - nav.clientWidth / 2; // en el teléfono se desliza
  svg.toggleAttribute('hidden', es3d); $('tresd').hidden = !es3d; $('barra').hidden = es3d; $('recorrido').hidden = !es3d || !escena;
  $('guia').hidden = !['fachada', 'corte'].includes(est.vista);
  if (es3d) {
    if (est.herramienta) usar(est.herramienta);
    if (!escena) {
      avisar('Armando el 3D');
      try { escena = await (montando ??= import('./tresd.js').then(({ montar }) => montar($('tresd'), { alCaminar: () => seMovio(true), alMirar: () => seMovio(false), alPintar: ubicar, alLuz: decirLuz }))); } catch (e) { console.error(e); montando = null; if (est.vista !== '3d') return; est.vista = 'planta'; await dibujar(true); return avisar('Este navegador no pudo abrir el 3D. Esta es la planta'); }
      avisar(null);
      if (est.vista !== '3d') return;
      $('recorrido').hidden = false;
    }
    if (escena.modelo !== m) { mapa(); escena.cargar(m); }
    escena.medir(); opciones();
    return;
  }
  const f = m.fachadas.find((x) => x.id === est.fachada);
  const d = est.vista === 'planta' ? planta(m) : est.vista === 'terreno' ? terreno(m) : est.vista === 'electrico' ? electrico(m, est) : est.vista === 'agua' ? agua(m) : est.vista === 'fachada' ? fachada(m, f) : corte(m, est.corte);
  svg.innerHTML = d.svg + '<g id="encima"></g>'; est.piezas = d.piezas ?? [];
  svg.setAttribute('aria-label', est.vista === 'planta' ? 'Planta' : est.vista === 'terreno' ? 'Terreno' : est.vista === 'electrico' ? 'Plano eléctrico' : est.vista === 'agua' ? 'Agua y gas' : est.vista === 'fachada' ? `Fachada: ${f.nombre}` : 'Corte');
  const cambia = base.some((x, i) => x !== d.caja[i]);
  base = d.caja;
  encuadrar(ajustar || cambia ? base : caja);
  if (!$('guia').hidden) {
    const g = guia(m, est.vista === 'corte' ? est.corte : f, est.vista);
    mini.setAttribute('viewBox', g.caja.join(' ')); mini.innerHTML = g.svg;
    mini.classList.toggle('arrastrable', est.vista === 'corte');
  }
  opciones();
}
for (const b of $('vistas').children) b.onclick = () => { if (est.vista !== b.dataset.vista) ir({ tipo: b.dataset.vista }); };
function ir(v) {
  if (est.herramienta) usar(est.herramienta);
  est.vista = v.tipo;
  if (v.tipo === 'fachada' && v.id) est.fachada = v.id;
  if (v.tipo === 'corte' && v.eje) est.corte = { eje: v.eje, pos: v.pos, hacia: v.hacia };
  location.replace('#' + v.tipo);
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
  est.m = await pedir('/api/modelo/' + id);
  est.corte ??= { ...est.m.cortes[0] };
  pintarFicha();
}
async function listar(elegida) {
  const ids = await pedir('/api/versiones'), sel = $('version');
  sel.replaceChildren(...ids.reverse().map((id) => { const o = crear('option', '', id.toUpperCase()); o.value = id; return o; }));
  sel.value = ids.includes(elegida) ? elegida : ids[0];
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
      if (![...document.querySelectorAll('textarea')].some((t) => t.value.trim())) return location.reload();
      s.codigo = a.codigo;
    }
    if (s.modelo !== a.modelo || s.versiones !== a.versiones) {
      // Si apareció una versión nueva, se muestra esa; si no, se recarga la que estás viendo.
      await cargarVersion(await listar(s.versiones > a.versiones ? null : est.m.id));
      dibujar();
    }
    // Mientras escribes una respuesta no se redibuja la lista: se actualiza en el latido siguiente.
    if (s.notas !== a.notas && document.activeElement?.closest?.('.nota form') && document.activeElement.value) est.sello = { ...s, notas: a.notas };
    else if (s.notas !== a.notas) { est.notas = await pedir('/api/notas'); pintarNotas(); pintarEncima(); }
  } catch { /* servidor apagado: se reintenta en el próximo latido */ }
}
await cargarVersion(await listar());
est.notas = await pedir('/api/notas');
const inicial = location.hash.slice(1);
if (['planta', 'terreno', 'electrico', 'agua', 'fachada', 'corte'].includes(inicial)) est.vista = inicial;
await dibujar(true);
pintarNotas();
await latido();
setInterval(() => { if (!document.hidden) latido(); }, 3000);
