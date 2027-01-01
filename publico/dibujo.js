// Dibujo en SVG (unidades = metros). Cada función devuelve texto SVG a partir del modelo.
import { SIDING, vistaDe, piezasPiel, fmt, tramo, altoTecho, altoCieloRaso, vigaOculta, acero, aceroAutos, altoAutos, techosCostado, paneles, altoPatio, esAlta, proyectar, recintosDelCorte, altoTerreno, areaPasto, plantasDe, seQueda, techos, vidriosDe, franjasDe, lugarPellet, largoCasa, fondoCasa, trozosDivisor, tabiqueBano, puertasCloset, plataforma, altoEstanque, piezasBano } from './geometria.js';
import { cimientoCorrido, llenos, murosMadera, pedazos, piezasMadera, postesMadera } from './madera.js';
import { murosMetalcon, piezasMetalcon, resisten } from './metalcon.js';
import { focosDe, mandosDe, piezas, circuitos, NOMBRES } from './electrico.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const n = (x) => +x.toFixed(4);
/** Por dónde pasan los muros que cargan en la punta de la suite, para las cotas de los planos de estructura: desde la V63 van en otras líneas que los del pasillo. */
const deLaSuite = (m) => { const y = (id) => m.muros.find((w) => w.id === id)?.de[1], b = y('t-bano-suite'); return b < 3 ? { x: [], y: [b, y('t-paso-dorm')] } : { x: [1.8], y: [3.16, 4.48] }; };
const linea = (x0, y0, x1, y1, c = '') => `<line x1="${n(x0)}" y1="${n(y0)}" x2="${n(x1)}" y2="${n(y1)}"${c && ` class="${c}"`}/>`;
const rect = (x0, y0, x1, y1, c) => `<rect x="${n(Math.min(x0, x1))}" y="${n(Math.min(y0, y1))}" width="${n(Math.abs(x1 - x0))}" height="${n(Math.abs(y1 - y0))}" class="${c}"/>`;
const texto = (x, y, t, c = '', extra = '') => `<text x="${n(x)}" y="${n(y)}" class="${c}" ${extra}>${esc(t)}</text>`;
const signo = (z) => (Math.abs(z) < 0.005 ? '±0,00' : (z > 0 ? '+' : '−') + fmt(Math.abs(z)));

/** Cota: línea con topes y su medida, calculada siempre desde las coordenadas. */
function cota({ eje, en, puntos, clave, nota }) {
  const g = 0.13;
  let s = `<g class="cota${clave ? ' clave' : ''}">`;
  for (const p of puntos) s += eje === 'x' ? linea(p, en - g, p, en + g) : linea(en - g, p, en + g, p);
  for (let i = 1; i < puntos.length; i++) {
    const [a, b] = [puntos[i - 1], puntos[i]], med = (a + b) / 2, t = fmt(Math.abs(b - a)) + (nota ? ` ${nota}` : '');
    if (eje === 'x') s += linea(a, en, b, en) + texto(med, en, t, 't-m halo', 'dy="-.45em"');
    else s += linea(en, a, en, b) + texto(en, med, t, 't-m halo', `transform="rotate(-90 ${n(en)} ${n(med)})" dy="-.45em"`);
  }
  return s + '</g>';
}

function mueblePlanta(q) {
  const [a, b, c, d] = q.rect;
  if (q.tipo === 'calefont') return linea(a, b, a, d, 'proyeccion') + linea(a, d, c, d, 'proyeccion') + linea(a, b, c, b, 'proyeccion');
  if (q.tipo === 'aereo' && q.espalda === 'S') return linea(a, b, c, b, 'proyeccion');
  if (q.tipo === 'aereo') return linea(a, d, c, d, 'proyeccion') + linea(c, b, c, d, 'proyeccion'); // pasa por encima del corte
  const mat = { cama: 'textil', closet: 'madera', despensa: 'madera', meson: 'madera', isla: 'madera', escritorio: 'madera', mesa: 'madera', banca: 'madera', velador: 'madera', recibidor: 'madera', bodega: 'madera', juguetero: 'madera', perchero: 'madera', piano: 'madera', guitarra: 'madera', banqueta: 'tapiz', estanteria: 'madera', divan: 'textil', sofa: 'tapiz', tv: 'oscuro', estufa: 'oscuro', encimera: 'oscuro', parrilla: 'oscuro' }[q.tipo] || 'loza';
  let s = rect(a, b, c, d, `mueble mat-${mat}`);
  if (q.tipo === 'cama') {
    const lx = q.espalda === 'O' || q.espalda === 'E', alla = q.espalda === 'E', w = (lx ? d - b : c - a) / q.plazas;
    for (let i = 0; i < q.plazas; i++) {
      const u0 = i * w + 0.07, u1 = (i + 1) * w - 0.07;
      s += alla ? rect(c - 0.39, b + u0, c - 0.07, b + u1, 'mueble') : lx ? rect(a + 0.07, b + u0, a + 0.39, b + u1, 'mueble') : rect(a + u0, b + 0.07, a + u1, b + 0.39, 'mueble');
    }
    s += alla ? linea(c - 0.47, b, c - 0.47, d, 'mueble') : lx ? linea(a + 0.47, b, a + 0.47, d, 'mueble') : linea(a, b + 0.47, c, b + 0.47, 'mueble');
  }
  if (q.tipo === 'closet' && q.obra) { // un hueco entre muros: la barra en trazos y las puertas al frente
    const x = q.espalda === 'N' || q.espalda === 'S', f = { N: d, S: b, O: c, E: a }[q.espalda] + (q.espalda === 'N' || q.espalda === 'O' ? -0.03 : 0.03), k = q.espalda === 'N' || q.espalda === 'O' ? 0.3 : -0.3, eje = { N: b, S: d, O: a, E: c }[q.espalda] + k;
    s = rect(a, b, c, d, 'mueble mat-blanco') + (x ? linea(a + 0.05, eje, c - 0.05, eje, 'barra') + linea(a, f, c, f, 'mueble') : linea(eje, b + 0.05, eje, d - 0.05, 'barra') + linea(f, b, f, d, 'mueble'));
  }
  if (q.tipo === 'alfombra') s = rect(a, b, c, d, 'mueble alfombra');
  if (q.tipo === 'divan') s += { N: linea(a, b + 0.2, c, b + 0.2, 'mueble'), S: linea(a, d - 0.2, c, d - 0.2, 'mueble'), O: linea(a + 0.2, b, a + 0.2, d, 'mueble'), E: linea(c - 0.2, b, c - 0.2, d, 'mueble') }[q.espalda];
  if (q.tipo === 'sofa' && q.fuera) s += { N: linea(a, b + 0.2, c, b + 0.2, 'mueble'), S: linea(a, d - 0.2, c, d - 0.2, 'mueble'), O: linea(a + 0.2, b, a + 0.2, d, 'mueble'), E: linea(c - 0.2, b, c - 0.2, d, 'mueble') }[q.espalda]; // el respaldo dice hacia dónde mira (V61)
  if (q.tipo === 'piano') s += rect(...{ N: [a + 0.14, d - 0.22, c - 0.14, d - 0.05], S: [a + 0.14, b + 0.05, c - 0.14, b + 0.22], O: [c - 0.22, b + 0.14, c - 0.05, d - 0.14], E: [a + 0.05, b + 0.14, a + 0.22, d - 0.14] }[q.espalda], 'mueble mat-blanco'); // el teclado
  if (q.tipo === 'estufa' && q.ducto.muro) s += `<circle class="mueble mat-${q.ducto.color ?? 'oscuro'}" cx="${n(q.ducto.en[0])}" cy="${n(q.ducto.en[1])}" r=".05"/>`;
  else if (q.tipo === 'estufa') s += `<circle class="mueble" cx="${n(q.ducto.en[0])}" cy="${n(q.ducto.en[1])}" r=".06"/>`;
  if (q.tipo === 'lavamanos') s += `<circle class="mueble" cx="${n((a + c) / 2)}" cy="${n((b + d) / 2)}" r=".08"/>`;
  if (q.tipo === 'lavaplatos') s += `<circle class="mueble" cx="${n((a + c) / 2)}" cy="${n((b + d) / 2)}" r=".05"/>`;
  if (q.tipo === 'encimera') for (const x of [0.27, 0.73]) for (const y of [0.28, 0.72]) s += `<circle class="mueble" cx="${n(a + (c - a) * x)}" cy="${n(b + (d - b) * y)}" r=".09"/>`;
  if (q.tipo === 'tina') s += `<rect class="mueble" x="${n(a + 0.08)}" y="${n(b + 0.08)}" width="${n(c - a - 0.16)}" height="${n(d - b - 0.16)}" rx=".2"/>`;
  if (q.tipo === 'ducha' && q.puerta) s += linea(a, q.puerta === 'S' ? d : b, c, q.puerta === 'S' ? d : b, 'vidrio-p');
  if (q.tipo === 'wc') s += q.espalda === 'E' ? linea(c - 0.17, b, c - 0.17, d, 'mueble') : linea(a + 0.17, b, a + 0.17, d, 'mueble');
  if (q.nombre) {
    const [x, y] = q.rotulo || [(a + c) / 2, (b + d) / 2];
    s += texto(x, y, q.nombre, 't-m', 'dy=".35em"');
  }
  return s;
}

function vanoPlanta(w, v) {
  const t = tramo(w), m = t.esp / 2 + 0.005;
  // P pasa de (a lo largo, a través) a coordenadas del plano.
  const P = (l, a) => (t.h ? [l, t.fijo + a] : [t.fijo + a, l]);
  const L = (l0, a0, l1, a1, c) => linea(...P(l0, a0), ...P(l1, a1), c);
  // La ventana alta pasa por encima del corte de la planta: va en trazos, por fuera del muro.
  if (esAlta(v)) return L(v.de, t.esp / 2 + 0.16, v.a, t.esp / 2 + 0.16, 'proyeccion');
  let s = rect(...P(v.de, -m), ...P(v.a, m), 'vano');
  // Proyectante: cuelga del borde de arriba y se abre hacia afuera; en planta se ve cuánto sale.
  // Con `hoja`, solo ese pedazo se abre y el resto es vidrio fijo.
  // Abatible: gira de lado, como una puerta, hacia afuera.
  const sale = v.hoja ?? (v.abre === 'proyectante' || v.abre === 'abatible' ? v : null);
  if (sale?.abre === 'abatible') {
    const f = w.ext === 'E' || w.ext === 'S' ? 1 : -1, a0 = (f * t.esp) / 2, largo = sale.a - sale.de, bis = sale[sale.bisagra], punta = P(bis, a0 + f * largo), fin = P(sale.bisagra === 'a' ? sale.de : sale.a, a0), q = P(bis, a0);
    const cruz = (fin[0] - q[0]) * (punta[1] - q[1]) - (fin[1] - q[1]) * (punta[0] - q[0]);
    s += L(bis, a0, bis, a0 + f * largo, 'hoja') + `<path class="giro" d="M${n(fin[0])} ${n(fin[1])}A${n(largo)} ${n(largo)} 0 0 ${cruz > 0 ? 1 : 0} ${n(punta[0])} ${n(punta[1])}"/>`;
  } else if (sale) { const f = w.ext === 'E' || w.ext === 'S' ? 1 : -1, a0 = (f * t.esp) / 2, a1 = a0 + f * 0.28; s += L(sale.de, a0, sale.de, a1, 'giro') + L(sale.de, a1, sale.a, a1, 'giro') + L(sale.a, a1, sale.a, a0, 'giro'); }
  // Corredera de vidrio: dos hojas en rieles paralelos.
  if (v.abre === 'corredera') { const c = (v.de + v.a) / 2; return s + L(v.de, -0.04, c + 0.05, -0.04, 'vidrio-p') + L(c - 0.05, 0.04, v.a, 0.04, 'vidrio-p') + L(v.de, t.esp / 2, v.a, t.esp / 2, 'giro'); }
  if (v.tipo === 'ventana') return s + L(v.de, 0, v.a, 0, 'vidrio-p') + L(v.de, -t.esp / 2, v.a, -t.esp / 2, 'jamba') + L(v.de, t.esp / 2, v.a, t.esp / 2, 'jamba');
  if (v.tipo === 'puerta') {
    const largo = v.a - v.de, bis = v[v.bisagra], otro = v.bisagra === 'a' ? v.de : v.a, a0 = v.oculta ? v.cara * (t.esp / 2 - 0.04) : 0; // la escondida cuelga a ras de su cara
    const punta = P(bis, a0 + v.giro * largo), fin = P(otro, a0);
    const cruz = (fin[0] - P(bis, a0)[0]) * (punta[1] - P(bis, a0)[1]) - (fin[1] - P(bis, a0)[1]) * (punta[0] - P(bis, a0)[0]);
    return s + L(bis, a0, bis, a0 + v.giro * largo, 'hoja') + `<path class="giro" d="M${n(fin[0])} ${n(fin[1])}A${n(largo)} ${n(largo)} 0 0 ${cruz > 0 ? 1 : 0} ${n(punta[0])} ${n(punta[1])}"/>`;
  }
  if (v.tipo === 'corredera') return s + L(v.guarda[0], v.cara * (t.esp / 2 + 0.03), v.guarda[1], v.cara * (t.esp / 2 + 0.03), 'hoja');
  return s;
}

/** Muros que toca el corte de la planta: los que parten del piso. */
const alPiso = (m) => m.muros.filter((w) => !w.base);
const murosPlanta = (m) => alPiso(m).map((w) => { const t = tramo(w); return t.h ? rect(t.ini, t.fijo - t.esp / 2, t.fin, t.fijo + t.esp / 2, 'poche') : rect(t.fijo - t.esp / 2, t.ini, t.fijo + t.esp / 2, t.fin, 'poche'); }).join('');

const delBano = (m, q) => !!m.banoAfuera && !!q.fuera && ['wc', 'lavamanos'].includes(q.tipo);
/** Los sacos de pellet de la bodega, vistos desde arriba: cuatro por capa. */
const sacosPlanta = ([a, b, c, d]) => rect(a, b, c, d, 'mueble mat-textil') + linea((a + c) / 2, b, (a + c) / 2, d, 'mueble') + linea(a, (b + d) / 2, c, (b + d) / 2, 'mueble');
/** El estanque del cerro, sobre su radier y con el corte que lo deja plano. */
const estanquePlanta = (m) => { const { en: [x, y], radio, radier: [l] } = m.estanque; return rect(...plataforma(m), 'excava') + rect(x - l / 2, y - l / 2, x + l / 2, y + l / 2, 'mueble mat-bloque') + `<circle class="tanque" cx="${n(x)}" cy="${n(y)}" r="${n(radio)}"/>`; };
const trazo = (p, c) => `<polyline class="${c}" points="${p.map((q) => `${n(q[0])},${n(q[1])}`).join(' ')}"/>`;
/** El baño exterior en planta: sus muros, la celosía en trazos, el tabique con su puerta y lo que queda del muro de madera sobre la entrada. */
const banoPlanta = (m) => {
  const q = m.banoAfuera; if (!q) return '';
  const { rect: [a, b, c, d], muro: g, celosia: { de, a: hasta } } = q, [w, wb] = tabiqueBano(m), y = w.de[1], o = m.bodega, cs = m.closetSolar;
  const bodega = o ? rect(c, b + o.muro, o.rect[2] - o.muro, o.rect[3] - o.muro, 'piso') + [[c, b, o.rect[2], b + o.muro], [c, o.rect[3] - o.muro, o.rect[2], o.rect[3]], [o.rect[2] - o.muro, b, o.rect[2], o.rect[3]]].map((r) => rect(...r, 'poche')).join('') + linea(o.celosia.de, o.rect[3] + 0.06, o.celosia.a, o.rect[3] + 0.06, 'proyeccion') + sacosPlanta(o.sacos.rect) : '';
  const closet = cs ? rect(...cs.rect.slice(0, 2), cs.rect[2] - cs.muro, cs.rect[3] - cs.muro, 'piso') + rect(cs.rect[0], cs.rect[3] - cs.muro, cs.rect[2], cs.rect[3], 'poche') + puertasCloset(m).flatMap((p) => p.vanos.map((v) => vanoPlanta(p, v))).join('') : '';
  return rect(a, b, c - g, d - g, 'piso humedo') + [[a, b, c, b + g], [a, d - g, c, d], [c - g, b, c, d], [a, y - g / 2, c - g, y + g / 2]].map((r) => rect(...r, 'poche')).join('') + linea(c + 0.06, de, c + 0.06, hasta, 'proyeccion') + m.muebles.filter((x) => delBano(m, x)).map(mueblePlanta).join('') + bodega + vanoPlanta(w, w.vanos[0]) + (wb ? vanoPlanta(wb, wb.vanos[0]) : '') + closet;
};
/** El muro de madera en planta: con entrada al baño, ese tramo va en trazos, porque la madera sigue por arriba. */
const divisorPlanta = (m) => { if (!m.divisor) return ''; const [t, sobre] = trozosDivisor(m.divisor); return rect(...t.rect, 'divisor-planta') + (sobre ? rect(...sobre.rect, 'proyeccion') : '') + entradaPlanta(m); };
/** El paño de madera y la banca de la entrada (V60), en planta. */
const entradaPlanta = (m) => piezasPiel(m).filter((p) => p.es === 'entrada' || (p.es === 'banca' && p.mat === 'canto')).map((p) => rect(...p.r0, p.es === 'entrada' ? 'divisor-planta' : 'mueble mat-canto')).join('');

const pisos = (m) => {
  const huella = `<polygon class="piso" points="${m.huella.map((p) => p.join()).join(' ')}"/>`;
  return huella + m.recintos.filter((r) => r.piso).flatMap((r) => r.rects.map((q) => rect(...q, `piso ${r.piso}`))).join('');
};

/** Qué queda más afuera al lado derecho: los autos, salvo que ahí esté solo la terraza (V19). */
const ladoDerecho = (m) => { const t = alCostado(m); return t && !m.exterior.some((e) => e.tipo === 'autos' && e.rect[0] >= t.rect[2] && e.rect[1] < t.rect[3]) ? 'Terraza' : 'Autos'; };
const alCostado = (m) => m.exterior.find((e) => e.tipo === 'terraza' && e.rect[0] >= largoCasa(m));

function quinchoPlanta({ rect: [a, b, c, d], fuego: [e, f], muro: g, campana, ducto, nombre, rotulo }) {
  const [x, y] = ducto?.en ?? [], k = ducto?.lado / 2;
  return rect(a, b, c, d, 'mueble mat-bloque') + rect(e + g, b + g, f - g, d - 0.04, 'mueble mat-oscuro') + [[e, b, f, b + g], [e, b, e + g, d], [f - g, b, f, d]].map((r) => rect(...r, 'poche')).join('')
    + (campana ? rect(e, b, f, campana.hasta, 'proyeccion') + rect(x - k, y - k, x + k, y + k, 'mueble') : '') + texto(...rotulo, nombre, 't-m t-suave t-fuerte halo-no', 'dy=".35em"');
}

/** Gabinete del gas con sus dos balones. */
const gasPlanta = (m) => { const [a, b, c, d] = m.gas.gabinete.rect, y = (b + d) / 2; return rect(a, b, c, d, 'mueble mat-bloque') + [a + (c - a) * 0.27, a + (c - a) * 0.73].map((x) => `<circle class="balon" cx="${n(x)}" cy="${n(y)}" r=".19"/>`).join('') + (m.gas.calefont ? rect(...m.gas.calefont.rect, 'mueble mat-bloque') : ''); };

/** Rectángulo de la piscina con su borde. */
const conBorde = ({ rect: [a, b, c, d], borde: g }) => [a - g, b - g, c + g, d + g];
const piscinaPlanta = (q) => rect(...conBorde(q), 'ext-acceso') + rect(...q.rect, 'agua');

/* ---------- El terreno ---------- */
const camino = (m) => m.claro.huellas.map((l, i) => `<polyline class="huella-autos" style="stroke-width:${i ? n(m.claro.ancho * 0.5) : m.claro.ancho}" points="${l.map((p) => p.join()).join(' ')}"/>`).join('');
const arbolPlanta = (a) => { const { en: [x, y], copa, tronco } = a; if (a.cortado) { const g = 0.45; return linea(x - g, y - g, x + g, y + g, 'tocon') + linea(x - g, y + g, x + g, y - g, 'tocon'); } const k = seQueda(a) ? '' : ' choca'; return `<circle class="copa${k}" cx="${n(x)}" cy="${n(y)}" r="${n(copa / 2)}"/><circle class="tronco${k}" cx="${n(x)}" cy="${n(y)}" r="${n(tronco / 2)}"/>`; };
/** Qué pasa con un árbol. `cortado` es el día en que se cortó: en el mapa queda una cruz en el lugar del tocón. */
const quePasa = (a) => (a.cortado ? `cortado el ${a.cortado}` : a.destino ?? 'se queda');
/** El nombre de un árbol en el mapa: con su número y, debajo, qué pasa con él si no se queda. */
const rotuloArbol = (a) => texto(...a.rotulo, a.n ? `${a.n} · ${a.nombre}` : a.nombre, `t-m ${a.cortado ? 't-suave' : seQueda(a) ? 't-fuerte' : 't-marca'} halo`, 'dy=".6em"')
  .replace('</text>', (a.destino ?? 'se queda') === 'se queda' ? '</text>' : `<tspan x="${n(a.rotulo[0])}" dy="1.15em">${esc(quePasa(a))}</tspan></text>`);
/** La lista de árboles del terreno, desde `(x, y)` hacia abajo: especie si se sabe, alto, qué pasa con cada uno y cuánto puede errar su lugar. */
function listaArboles(m, x, y) {
  const fila = (t, c) => `<tspan x="${n(x)}" dy="1.5em"${c ? ` class="${c}"` : ''}>${esc(t)}</tspan>`;
  const filas = m.arboles.map((a) => fila(`${a.n} · ${a.nombre}: ${[a.especie, `${Math.round(a.alto)} m de alto`, quePasa(a) + (a.nota ? ` (${a.nota})` : ''), `±${String(a.margen).replace('.', ',')} m`].filter(Boolean).join(', ')}`, a.cortado ? 't-suave' : a.destino === 'se queda' ? '' : 't-marca'));
  return `<text x="${n(x)}" y="${n(y)}" class="lista-arboles">${fila('Árboles, ubicados con las fotos del lugar', 't-fuerte')}${filas.join('')}${fila('La especie se confirma en terreno, con la hoja y la corteza', 't-suave')}</text>`;
}
/** El pasto del frente, con sus metros cuadrados. */
const elPasto = (m, nombre = true) => (m.pasto ? m.pasto.panos.map((b) => `<polygon class="pasto" points="${b.map((p) => p.join()).join(' ')}"/>`).join('') + (nombre ? texto(...m.pasto.rotulo, `Pasto, ${Math.round(areaPasto(m) / 10) * 10} m²`, 't-m t-suave t-fuerte halo-no') : '') : '');
/** Las gradas al pasto y la franja firme de los autos. */
const alPasto = (m) => (m.escalera ? rect(...m.escalera.rect, 'mueble mat-patio') + Array.from({ length: m.escalera.peldanos - 2 }, (_, i) => { const [a, b, c, d] = m.escalera.rect, y = b + ((i + 1) * (d - b)) / (m.escalera.peldanos - 1); return linea(a, y, c, y, 'mueble'); }).join('') : '') + (m.franja ? rect(...m.franja.rect, 'mueble mat-patio') : '');
const elClaro = (m) => `<polygon class="claro" points="${m.claro.borde.map((p) => p.join()).join(' ')}"/>`;

/** Cuánto se excava para la casa: tramos `[x0, x1, y]` de una grilla de `paso` metros, los metros cúbicos y lo más hondo. */
export function excavacion(m, paso = 0.25) {
  const tramos = []; let suma = 0, hondo = 0;
  for (let y = -9; y < Math.max(7, m.terreno?.inicio ?? 0); y += paso) for (let x = -7, desde = null; x < 48; x += paso) {
    const h = altoTerreno(m, y + paso / 2) - altoTerreno(m, y + paso / 2, x + paso / 2), corta = h > 0.05;
    if (corta) { suma += h * paso * paso; hondo = Math.max(hondo, h); desde ??= x; }
    if (!corta && desde !== null) { tramos.push([desde, x, y]); desde = null; }
  }
  return { tramos, volumen: suma, hondo };
}

/** Medida anotada en el terreno: la línea entre los dos puntos y los metros que dijo Andrés. */
function medidaTerreno({ de: [a, b], a: [c, d], son }) {
  const l = Math.hypot(c - a, d - b), u = (c - a) / l, v = (d - b) / l, g = 0.28;
  let giro = (Math.atan2(v, u) * 180) / Math.PI;
  if (giro > 90 || giro <= -90) giro += 180;
  const [x, y] = [(a + c) / 2, (b + d) / 2];
  return linea(a, b, c, d) + linea(a - v * g, b + u * g, a + v * g, b - u * g) + linea(c - v * g, d + u * g, c + v * g, d - u * g) + texto(x, y, `${son} m`, 't-m halo', `transform="rotate(${n(giro)} ${n(x)} ${n(y)})" dy="-.4em"`);
}

/** El lugar visto desde arriba: claro, cerro, árboles, huella de autos y medidas, con la casa puesta encima. */
export function terreno(m) {
  const [cx, cy] = [0, 1].map((k) => Math.min(...m.claro.borde.map((p) => p[k]))), sube = m.estanque ? Math.max(0, cy - 5.6 - (m.estanque.en[1] - 3.4)) : 0, caja = [n(cx - 10.4), n(cy - 5.6 - sube), 52, n(39 + sube)], [x0, y0, w, h] = caja, y1 = cy - 5.6, { inicio } = m.terreno, { tramos } = excavacion(m);
  const curvas = (m.estanque ? [1, 2, 3, 4, 6, 8, 10] : [1, 2, 3, 4]).map((z) => { let y = inicio; while (altoTerreno(m, y) < z) y -= 0.01; return linea(x0, y, x0 + w, y, 'curva') + texto(x0 + w - 0.4, y, `+${z} m`, 't-f t-suave halo-no', 'dy="-.35em"'); }).join('');
  const zona = (e) => rect(...e.rect, 'obra');
  return {
    caja,
    svg: rect(x0 - 40, y0 - 40, x0 + w + 40, y0 + h + 40, 'bosque') + elClaro(m) + tramos.map(([a, b, y]) => rect(a, y, b, y + 0.25, 'excava')).join('') + curvas + camino(m) + elPasto(m) + (m.piscina ? piscinaPlanta(m.piscina) + texto((m.piscina.rect[0] + m.piscina.rect[2]) / 2, (m.piscina.rect[1] + m.piscina.rect[3]) / 2, m.piscina.nombre, 't-m', 'dy=".35em"') : '')
      + m.exterior.filter((e) => ['terraza', 'autos'].includes(e.tipo) || e.baja).map(zona).join('') + alPasto(m) + `<polygon class="obra casa" points="${m.huella.map((p) => p.join()).join(' ')}"/>`
      + m.arboles.map(arbolPlanta).join('') + `<g class="medida-terreno">${m.claro.medidas.map(medidaTerreno).join('')}</g>`
      + (m.estanque ? trazo(m.estanque.rebalse, 'agua-tubo') + trazo(m.estanque.planza, 'planza') + estanquePlanta(m) + [[`${m.estanque.nombre}, ${m.estanque.litros.toLocaleString('es-CL')} litros`, 't-m t-fuerte'], [`${altoEstanque(m).toFixed(1).replace('.', ',')} m sobre la casa`, 't-m t-suave halo-no'], ['lugar por definir', 't-m t-suave halo-no']].map(([t, c], i) => texto(m.estanque.en[0] - 2, m.estanque.en[1] - 0.9 + i * 1.15, t, c.replace('t-m ', ''), 'text-anchor="end"')).join('') + texto(23.2, -5.5, 'Planza del estanque', 't-m n-planza halo', 'text-anchor="end"') + texto(33.4, -5.5, 'Rebalse', 't-m n-agua halo', 'text-anchor="start"') : '')
      + texto(largoCasa(m) / 2, y1 + 2.3, 'El cerro sube hacia acá, cerca de ' + porciento(m.terreno.pendiente) + (m.terreno.estimado ? ` (estimado sin topografía: entre ${porciento(m.terreno.estimado.de)} y ${porciento(m.terreno.estimado.a)})` : ''), 't-m t-suave halo-no')
      + (m.claro.rotulos ?? [['Casa', 21.7, 8.6], ['Terraza', 28.05, 9.6], ['Autos', 34, 5.4]]).map(([t, x, y]) => texto(x, y, t, 't-m t-fuerte')).join('')
      + texto(m.estanque ? largoCasa(m) / 2 : largoCasa(m) + 6, m.estanque ? -3.35 : -1.6, 'Lo sombreado se excava para la casa', 't-m t-marca')
      + m.claro.puntos.map((p) => texto(...p.en, p.texto, 't-m t-suave halo-no')).join('')
      + m.arboles.map(rotuloArbol).join('') + (m.arboles.some((a) => a.n) ? listaArboles(m, x0 + 34.3, y1 + 30) : ''),
  };
}

const porciento = (p) => `${Math.round(Math.abs(p) * 100)} %`;

export function planta(m) {
  const tp = m.techoPatio, tt = m.techoTerraza, alBosque = m.alturas.pendiente < 0, baja = `, el techo baja hacia acá ${porciento(m.alturas.pendiente)}`;
  const exterior = m.exterior.map((e) => rect(...e.rect, `ext-${e.tipo}`)).join('');
  const rotulos = [
    ...m.exterior.filter((e) => e.rotulo).map((e) => texto(...e.rotulo, e.nombre, 't-m t-suave t-fuerte halo-no')),
    ...m.recintos.filter((r) => r.rotulo).map((r) => texto(...r.rotulo, r.nombre + (r.nota ? `, ${r.nota}` : ''), 't-m t-fuerte', 'dy=".35em"')),
    ...(m.piscina ? [texto((m.piscina.rect[0] + m.piscina.rect[2]) / 2, (m.piscina.rect[1] + m.piscina.rect[3]) / 2, `${m.piscina.nombre}, ${fmt(m.piscina.rect[2] - m.piscina.rect[0])} × ${fmt(m.piscina.rect[3] - m.piscina.rect[1])}`, 't-m t-fuerte', 'dy=".35em"')] : []),
    ...(m.lucarnas ?? []).filter((q) => q.rotulo).flatMap((q) => [q.nombre, `${fmt(q.rect[2] - q.rect[0])} × ${fmt(q.rect[3] - q.rect[1])}`].map((t, i) => texto(q.rotulo[0], q.rotulo[1] + 0.42 * i, t, 't-m t-suave halo-no', 'dy=".35em"'))),
    ...m.rotulos.map((r) => texto(...r.en, r.texto, 't-m t-fuerte', 'dy=".35em"')),
    texto(largoCasa(m) / 2, -3.3, 'Ladera y bosque' + (alBosque ? baja : ''), 't-m t-suave'), texto(m.huella.length > 4 ? largoCasa(m) / 2 : 6, Math.max(fondoCasa(m) + (m.huella.length > 4 ? 0.95 : 2), ...m.exterior.filter((e) => e.tipo === 'jardin').map((e) => e.rect[3] + 1.5)), 'Frente y explanada' + (alBosque ? '' : baja), 't-m t-suave'),
    ...techosCostado(m).map((t) => texto(...(Array.isArray(t.rotulo) ? t.rotulo : [t.rotulo ?? (t.rect[0] + t.rect[2]) / 2, 7.15]), t.caida === 'y' ? `baja ${porciento(t.pendiente)} hacia el cerro` : `${t.pendiente > 0 ? 'baja' : 'sube'} ${porciento(t.pendiente)} a la derecha`, 't-m t-suave')),
    ...m.exterior.filter((e) => tp && e.tipo === 'patio').map((e) => texto(e.rotulo[0], e.rotulo[1] + 0.65, tp.pendiente > 0 ? `baja ${porciento(tp.pendiente)} hacia el frente` : 'sigue la pendiente del techo', 't-m t-suave')),
  ];
  // Lo que está por encima del corte de la planta va en línea de trazos.
  const autos = [...techosCostado(m), tp, tt].filter(Boolean).map((t) => rect(...t.rect, 'proyeccion') + t.pilares.map((p) => rect(...p, 'poche')).join('') + paneles(t).map((p) => rect(...p, 'panel-planta')).join('') + (t.abierto ? rect(...t.abierto, 'proyeccion') + texto((t.abierto[0] + t.abierto[2]) / 2, t.abierto[1] - 0.2, 'Techo abierto', 't-m t-suave halo') : '') + (t.plancha ? texto((t.plancha[0] + t.plancha[2]) / 2, t.plancha[1] - 0.2, 'Techo de zinc', 't-m t-suave halo') : '')).join('') + (m.quincho ? quinchoPlanta(m.quincho) : '') + (m.gas ? gasPlanta(m) + texto(m.gas.gabinete.rect[2] + 0.12, (m.gas.gabinete.rect[1] + m.gas.gabinete.rect[3]) / 2, 'Gas, 2 × 45 kg', 't-suave halo', 'dy=".35em"') + (m.gas.calefont ? texto(m.gas.calefont.rect[2] + 0.12, (m.gas.calefont.rect[1] + m.gas.calefont.rect[3]) / 2, 'Calefont', 't-suave halo', 'dy=".35em"') : '') : '');
  const vigas = (m.vigas?.tramos ?? []).filter((v) => !vigaOculta(m, v)).map(([x, y0, y1]) => linea(x, y0, x, y1, 'viga-planta')).join('');
  const focos = (m.cieloRaso?.focos ?? []).map(([x, y]) => `<circle class="foco-planta" cx="${n(x)}" cy="${n(y)}" r=".07"/>`).join('');
  const sol = m.electrico?.equipos.find((q) => q.aparatos), vertical = (x, y, t) => texto(x, y, t, 't-m t-suave t-fuerte halo-no', `dy=".35em" transform="rotate(-90 ${n(x)} ${n(y)})"`);
  const solar = sol ? sol.aparatos.filter((q) => q.tipo !== 'caja').map((q) => rect(sol.rect[0], q.de, sol.rect[0] + q.fondo, q.a, 'mueble mat-loza')).join('') + vertical(...(m.closetSolar?.rotulo ?? sol.rotulo), m.closetSolar?.nombre ?? sol.nombre) : '';
  const divisor = m.divisor ? divisorPlanta(m) + (m.divisor.fibro ? rect(m.divisor.rect[2] - 0.03, trozosDivisor(m.divisor)[0].rect[1], m.divisor.rect[2], m.divisor.rect[3], 'mueble mat-bloque') : '') + texto(...m.divisor.rotulo, m.divisor.nombre, 't-m t-suave t-fuerte halo-no', `dy=".35em" transform="rotate(-90 ${n(m.divisor.rotulo[0])} ${n(m.divisor.rotulo[1])})"`) : '';
  const [er, ex] = [m.escalera?.rect, m.exterior.find((e) => e.baja)], enAlto = (er ? texto((er[0] + er[2]) / 2, er[3] + 0.4, `Gradas, baja ${fmt(m.terreno.piso + m.alturas.losa - 0.02)} m`, 't-m t-suave halo') : '') // piso en alto: gradas y entrada en rampa
    + (ex ? texto(ex.rotulo[0], ex.rotulo[1] + 0.65, `baja ${fmt(ex.baja)} m, ${porciento(ex.baja / (ex.rect[3] - ex.rect[1]))}`, 't-m t-suave') : '');
  const jardin = (m.grava ? rect(...m.grava, 'grava') : '') + alPasto(m) + (m.franja ? texto(...m.franja.rotulo, m.franja.nombre, 't-m t-suave halo-no', `dy=".35em" transform="rotate(-90 ${m.franja.rotulo})"`) : '') + (m.plantas ? plantasDe(m).map(([x, y]) => `<circle class="mata" cx="${n(x)}" cy="${n(y)}" r=".26"/>`).join('') : '') + (m.arbustos ?? []).map(({ en: [x, y], radio }) => `<circle class="mata" cx="${n(x)}" cy="${n(y)}" r="${n(radio)}"/>`).join('') + (m.pantallas ?? []).map((q) => rect(...q.rect, 'pantalla-planta')).join('');
  // La hoja crece hacia el frente si hay algo dibujado más allá.
  const afuera = [...m.exterior, ...m.muebles, ...(m.piscina ? [{ rect: conBorde(m.piscina) }] : [])], abajo = Math.max(12.8, ...afuera.map((q) => q.rect[3] + 0.7)), derecha = Math.max(32.5, ...afuera.map((q) => q.rect[2] + 0.7), ...m.cotas.filter((q) => q.eje === 'y').map((q) => q.en + 0.65));
  return {
    caja: [-2.7, -3.9, n(derecha + 2.7), n(abajo + 3.9)],
    svg: (m.claro ? camino(m) : '') + elPasto(m) + exterior + (m.piscina ? piscinaPlanta(m.piscina) : '') + (m.arboles ?? []).filter(seQueda).map((a) => arbolPlanta(a) + texto(...a.rotulo, a.nombre, 't-m t-suave halo', 'dy=".6em"')).join('') + jardin + pisos(m) + vigas + m.muebles.filter((q) => !delBano(m, q)).map(mueblePlanta).join('') + focos + lucarnas(m) + autos + banoPlanta(m) + (m.banoAfuera ? texto(...m.banoAfuera.rotulo, 'Baño', 't-m t-fuerte', 'dy=".35em"') : '') + (m.bodega ? texto(...m.bodega.rotulo, m.bodega.nombre, 't-m t-fuerte', 'dy=".35em"') : '') + divisor + enAlto + solar + murosPlanta(m) + alPiso(m).flatMap((w) => w.vanos.map((v) => vanoPlanta(w, v))).join('') + m.cotas.map(cota).join('') + rotulos.join(''),
  };
}

/* ---------- Plano eléctrico (V42) ---------- */
/** Hacia adentro de la pieza desde el muro donde va. */
const NORMAL = { N: [0, 1], S: [0, -1], O: [1, 0], E: [-1, 0] };
const CAPAS = { todo: null, enchufes: ['enchufe', 'fija', 'split', 'panel', 'tablero'], luces: ['foco', 'aplique', 'barra', 'extractor', 'interruptor', 'sensor'], respaldo: null, red: ['red', 'humo', 'tablero', 'solar', 'ducto'] };
/** Símbolo de una pieza, apoyado en su muro. `corre` lo separa del muro cuando otro ya ocupa ese lugar. */
function simbolo({ clase, en: [x, y], espalda, rect: r, piso }, corre = 0) {
  const [u, v] = NORMAL[espalda] ?? [0, 0], P = (l, a) => [x + u * (a + corre) - v * l, y + v * (a + corre) + u * l], circ = (cx, cy, k, c = '') => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${k}"${c && ` class="${c}"`}/>`;
  const pol = (...p) => `<polygon points="${p.map(([l, a]) => P(l, a).map(n).join()).join(' ')}"/>`, cruz = (k) => linea(x - k, y - k, x + k, y + k) + linea(x - k, y + k, x + k, y - k);
  if (r) return rect(...r, 'cuerpo');
  if (clase === 'enchufe' && !piso) { const [a, b] = [P(-0.12, 0), P(0.12, 0)]; return `<path d="M${a.map(n).join(' ')}A.12 .12 0 0 1 ${b.map(n).join(' ')}Z"/>`; }
  if (clase === 'enchufe') return rect(x - 0.12, y - 0.12, x + 0.12, y + 0.12, 'hueco') + circ(x, y, 0.07);
  if (clase === 'fija') return pol([-0.11, 0], [0.11, 0], [0.11, 0.2], [-0.11, 0.2]);
  if (clase === 'interruptor') { const [a, b, c] = [P(0, 0.07), P(0.16, 0.25), P(0.24, 0.17)]; return linea(...a, ...b) + linea(...b, ...c) + circ(...a, 0.065); }
  if (clase === 'foco') return circ(x, y, 0.11) + cruz(0.078);
  if (clase === 'aplique') { const [cx, cy] = P(0, 0.11); return circ(cx, cy, 0.11) + linea(...P(-0.11, 0.11), ...P(0.11, 0.11)) + linea(...P(0, 0), ...P(0, 0.22)); }
  if (clase === 'barra') return espalda ? pol([-0.4, 0], [0.4, 0], [0.4, 0.08], [-0.4, 0.08]) : rect(x - 0.6, y - 0.04, x + 0.6, y + 0.04, '');
  if (clase === 'extractor') return rect(x - 0.14, y - 0.14, x + 0.14, y + 0.14, 'hueco') + cruz(0.14);
  if (clase === 'split') return pol([-0.4, 0], [0.4, 0], [0.4, 0.17], [-0.4, 0.17]) + linea(...P(-0.32, 0.11), ...P(0.32, 0.11));
  if (clase === 'panel') return pol([-0.3, 0], [0.3, 0], [0.3, 0.12], [-0.3, 0.12]) + [-0.15, 0, 0.15].map((l) => linea(...P(l, 0), ...P(l, 0.12))).join('');
  if (clase === 'sensor') return `<polygon points="${n(x)},${n(y - 0.17)} ${n(x + 0.17)},${n(y)} ${n(x)},${n(y + 0.17)} ${n(x - 0.17)},${n(y)}"/>` + circ(x, y, 0.045);
  if (clase === 'humo') return circ(x, y, 0.13, 'hueco') + circ(x, y, 0.045);
  return espalda ? pol([-0.12, 0], [0.12, 0], [0, 0.2]) : `<polygon points="${n(x)},${n(y - 0.13)} ${n(x + 0.13)},${n(y + 0.1)} ${n(x - 0.13)},${n(y + 0.1)}"/>`;
}
/** Cuánto se separa cada pieza de su muro para no taparse con la de al lado: velador, luz de lectura e interruptor van casi en el mismo punto, a distinta altura. */
function separar(l) {
  const ancho = (q) => (['split', 'barra', 'panel'].includes(q.clase) ? 0.42 : 0.13), hondo = (q) => (q.clase === 'interruptor' ? 0.3 : q.clase === 'split' ? 0.2 : q.clase === 'barra' ? 0.1 : 0.25), puestas = [], corre = new Map();
  for (const q of l.filter((x) => x.espalda && !x.rect).sort((a, b) => ancho(b) - ancho(a) || (a.clase === 'interruptor') - (b.clase === 'interruptor'))) {
    const enX = q.espalda === 'N' || q.espalda === 'S', [eje, lado] = enX ? [q.en[0], q.en[1]] : [q.en[1], q.en[0]]; let k = 0;
    for (const p of puestas.filter((x) => x.espalda === q.espalda && Math.abs(x.lado - lado) < 0.05 && Math.abs(x.eje - eje) < x.ancho + ancho(q)).sort((a, b) => a.k - b.k)) if (p.k < k + hondo(q) && k < p.k + p.hondo) k = p.k + p.hondo;
    puestas.push({ espalda: q.espalda, eje, lado, ancho: ancho(q), hondo: hondo(q), k }); corre.set(q, k);
  }
  return corre;
}
/** Del interruptor a la primera luz de su grupo, y de esa a las demás, siempre a la más cercana. */
function trazoLuz(m, l) {
  const lejos = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), arco = ([a, b], [c, d]) => { const k = 0.14; return `M${n(a)} ${n(b)}Q${n((a + c) / 2 + (d - b) * k)} ${n((b + d) / 2 - (c - a) * k)} ${n(c)} ${n(d)}`; };
  const focos = focosDe(m, l), cerca = (p, q) => q.reduce((a, b) => (lejos(b, p) < lejos(a, p) ? b : a));
  let d = [...mandosDe(m, l).map((i) => i.en), ...(Array.isArray(l.sensor) ? [l.sensor] : [])].map((i) => arco(i, cerca(i, focos))).join(''); const resto = focos.slice(1), puestos = focos.slice(0, 1);
  while (resto.length) { const q = resto.reduce((a, b) => (lejos(b, cerca(b, puestos)) < lejos(a, cerca(a, puestos)) ? b : a)); d += arco(cerca(q, puestos), q); puestos.push(q); resto.splice(resto.indexOf(q), 1); }
  return `<path class="trazo-luz" d="${d}"/>`;
}
/** Planta con los puntos eléctricos encima. `capa` elige qué se ve y `circuito` destaca uno. */
export function electrico(m, { capa = 'todo', circuito = null } = {}) {
  const todas = piezas(m), ve = CAPAS[capa], respaldo = new Set(m.electrico.circuitos.filter((c) => c.respaldo).map((c) => c.id));
  const vivo = (q) => (circuito ? q.circuitos.includes(circuito) : capa !== 'respaldo' || q.circuitos.some((c) => respaldo.has(c)));
  const ver = todas.filter((q) => (circuito ? vivo(q) || q.clase === 'tablero' : !ve || ve.includes(q.clase))), corre = separar(ver), grupos = new Set();
  const numero = (q) => { if (!q.circuitos.length || q.clase === 'interruptor' || grupos.has(q.grupo)) return ''; if (q.grupo) grupos.add(q.grupo); /* una vez por grupo de luces */ const [u, v] = NORMAL[q.espalda] ?? [1, 0], k = (corre.get(q) ?? 0) + 0.31; return `<text class="n-circ" x="${n(q.en[0] + u * k)}" y="${n(q.en[1] + v * k)}" dy=".35em">${q.circuitos[0]}</text>`; };
  const pieza = (q) => `<g class="pe pe-${q.clase}${vivo(q) || ['tablero', 'solar'].includes(q.clase) ? '' : ' apagada'}"><title>${esc(q.dice)}</title>${simbolo(q, corre.get(q) ?? 0)}${numero(q)}</g>`;
  const trazos = capa === 'luces' || circuito ? m.electrico.luces.filter((l) => !l.propio && (circuito ? l.circuito === circuito : true)).map((l) => trazoLuz(m, l)).join('') : '';
  const clases = Object.keys(NOMBRES).filter((c) => !['solar', 'ducto'].includes(c) && ver.some((q) => q.clase === c && (vivo(q) || c === 'tablero')));
  // El nombre de la pieza se corre a donde no lo tape ningún símbolo.
  const libre = ([x, y], t, rects) => { const w = t.length * 0.092 + 0.05, tapa = ([u, v]) => ver.filter((q) => Math.abs(q.en[0] - u) < w && Math.abs(q.en[1] - v) < 0.32).length; const caben = [[0, 0], [0, 0.45], [0, -0.45], [0, 0.8], [0, -0.8], [-0.4, 0.45], [-0.4, -0.45], [1.25, 0], [-1.25, 0]].map(([u, v]) => [x + u, y + v]).filter(([u, v], i) => !i || rects.some(([a, b, e, f]) => u - w > a && u + w < e && v > b + 0.14 && v < f - 0.14)); return caben.reduce((a, b) => (tapa(b) < tapa(a) ? b : a)); };
  const nombres = m.recintos.filter((r) => r.rotulo).map((r) => texto(...libre(r.rotulo, r.nombre, r.rects), r.nombre, 't-m t-suave halo', 'dy=".35em"')).join('') + m.electrico.equipos.filter((q) => q.nombre && ver.some((p) => p.rect === q.rect)).map((q) => (q.tipo === 'tablero' ? texto((q.rect[0] + q.rect[2]) / 2, q.rect[3] + 0.42, q.nombre, 't-m t-marca halo') : texto(q.rect[2] + 0.15, (q.rect[1] + q.rect[3]) / 2, q.nombre, 't-marca halo', 'dy=".35em"'))).join('');
  const leyenda = clases.map((c, i) => { const [x, y] = [0.2 + (i % 5) * 6.4, 10.2 + Math.floor(i / 5) * 0.8]; return `<g class="pe pe-${c}">${c === 'tablero' ? rect(x - 0.2, y - 0.06, x + 0.2, y + 0.06, 'cuerpo') : simbolo({ clase: c, en: ['foco', 'extractor', 'humo', 'sensor'].includes(c) ? [x, y] : [x, y - 0.1], espalda: ['foco', 'extractor', 'humo', 'sensor'].includes(c) ? undefined : 'N' })}</g>` + texto(x + 0.55, y, NOMBRES[c], '', 'dy=".35em"'); }).join('');
  const techado = techadoTenue(m);
  return {
    caja: [-0.9, -0.9, 33.4, 13.2],
    svg: `${fondoTenue(m, techado)}${nombres}${trazos}${ver.map(pieza).join('')}${leyenda}`,
    leyenda, piezas: ver, circuitos: circuitos(m),
  };
}
/** La planta en gris, para poner encima un plano de instalaciones. */
const techadoTenue = (m) => techosCostado(m).map((t) => t.pilares.map((p) => rect(...p, 'poche')).join('')).join('') + (m.quincho ? rect(...m.quincho.rect, 'mueble mat-bloque') : '') + divisorPlanta(m) + banoPlanta(m);
/** Lucarnas: van en el techo, así que en la planta se ven en trazos. */
const lucarnas = (m) => (m.lucarnas ?? []).map((q) => rect(...q.rect, 'proyeccion')).join('');
const fondoTenue = (m, techado) => `<g class="tenue">${m.exterior.filter((q) => ['terraza', 'autos'].includes(q.tipo)).map((q) => rect(...q.rect, 'mueble')).join('')}${pisos(m)}${m.muebles.filter((q) => !['auto', 'alfombra'].includes(q.tipo)).map((q) => mueblePlanta({ ...q, nombre: undefined })).join('')}${techado}${lucarnas(m)}${murosPlanta(m)}${alPiso(m).flatMap((w) => w.vanos.map((v) => vanoPlanta(w, v))).join('')}</g>`;

/* ---------- Agua y gas (V44) ---------- */
/** Por dónde corre el agua lluvia y por dónde el gas. */
export function agua(m) {
  const { canaletas, bajada, dren, cerrado, corona, pozos } = m.lluvia, { gabinete: { rect: g }, libre, caneria } = m.gas, [tr] = techos(m), T = m.techoAutos, atras = T.caida === 'y', cf = m.gas.calefont ?? m.muebles.find((q) => q.tipo === 'calefont'), es = m.muebles.find((q) => q.tipo === 'estufa' && q.ducto.muro), pe = lugarPellet(m);
  const bajan = (p) => { const i = p.findIndex((q) => q[1] > -4.6), [a, b] = [p[i - 1], p[i]]; return [[a[0] + ((b[0] - a[0]) * (-4.6 - a[1])) / (b[1] - a[1]), -4.6], ...p.slice(i)]; }; // del estanque solo se ve lo que ya llegó a la hoja
  const flecha = ([a, b], [c, d], cl, k = 0.2) => { const l = Math.hypot(c - a, d - b), u = (c - a) / l, v = (d - b) / l; return linea(a, b, c - u * k, d - v * k, cl) + `<polygon class="${cl} punta" points="${[[c, d], [c - u * k * 1.7 - v * k * 0.75, d - v * k * 1.7 + u * k * 0.75], [c - u * k * 1.7 + v * k * 0.75, d - v * k * 1.7 - u * k * 0.75]].map((q) => q.map(n).join()).join(' ')}"/>`; };
  /** Punta de flecha al medio de cada tramo largo: hacia dónde corre. */
  const corre = (p, cl) => p.slice(1).map((q, i) => { const a = p[i], l = Math.hypot(q[0] - a[0], q[1] - a[1]); if (l < 1.5) return ''; const f = (t) => [a[0] + (q[0] - a[0]) * t, a[1] + (q[1] - a[1]) * t]; return Array.from({ length: Math.max(1, Math.round(l / 6)) }, (_, j) => { const t = (j + 0.6) / Math.max(1, Math.round(l / 6)); return flecha(f(t - 0.3 / l), f(t), cl, 0.17); }).join(''); }).join('');
  const caida = Array.from({ length: 5 }, (_, i) => { const x = tr.rect[0] + ((tr.rect[2] - tr.rect[0]) * (i + 0.5)) / 5; return flecha([x, 7.1], [x, 4.9], 'cae'); }).join('') + (atras ? [18.7, 23.45, 25.3, 28.7].map((x) => flecha([x, 5.2], [x, 3], 'cae')) : [1.5, 4.5].map((y) => flecha([T.rect[0] + 7.2, y], [T.rect[0] + 9.6, y], 'cae'))).join('');
  const techo = rect(...tr.rect, 'cae-techo') + [...vidriosDe(T), ...franjasDe(T), ...(T.plancha ? [T.plancha] : [])].map((p) => rect(...p, 'cae-techo')).join('') + (T.abierto ? rect(...T.abierto, 'proyeccion') + texto((T.abierto[0] + T.abierto[2]) / 2, 1.55, 'Abierto sobre el fuego', 't-m halo n-agua') : ''), pie = ([x, y]) => (y < 1 ? [[x, y], [x, dren[0][0][1]]] : [[x, y], [dren[1].at(-2)[0], y]]);
  const nota = (x, y, t, c = 'n-agua', extra) => texto(x, y, t, `${extra === undefined ? 't-m ' : ''}halo ${c}`, extra), [a, b, c, d] = g;
  const filas = [['agua-canal', 'Canaleta'], ['agua-tubo', 'Agua del techo, por un tubo cerrado'], ['agua-dren', 'Dren de grava: junta el agua que se filtra del cerro'], ['agua-corona', 'Zanja sobre el talud: desvía el agua que baja del cerro'], ['gas-linea', 'Cañería de gas, por fuera'], ...(m.estanque ? [['planza', 'Planza de 32 mm, del estanque a la casa']] : [])];
  const leyenda = filas.map(([k, t], i) => { const x = 3.4 + (i % 2) * 15.5, y = 12.6 + Math.floor(i / 2) * 0.85; return linea(x, y, x + 1.1, y, k) + texto(x + 1.4, y, t, '', 'dy=".35em"'); }).join('');
  return {
    caja: [-5.2, -4.7, 40.4, 20],
    svg: fondoTenue(m, techadoTenue(m)) + techo + caida
      + trazo(corona, 'agua-corona') + corre([corona[2], corona[3]], 'agua-corona') + corre([corona[1], corona[0]], 'agua-corona') + dren.map((p) => trazo(p, 'agua-dren')).join('') + linea(cerrado[0], dren[0][0][1], cerrado[1], dren[0][0][1], 'agua-tapado') + dren.map((p) => trazo(p, 'agua-tubo') + corre(p, 'agua-tubo')).join('')
      + canaletas.map(({ rect: r, bajadas, tubo }) => rect(...r, 'agua-canal') + (tubo ? trazo(tubo, 'agua-tubo') : '') + bajadas.map((p) => trazo(pie(p), 'agua-tubo') + `<circle class="bajada" cx="${n(p[0])}" cy="${n(p[1])}" r="${n(bajada * 1.5)}"/>`).join('')).join('')
      + (m.estanque ? trazo(bajan(m.estanque.rebalse), 'agua-tubo') + corre(bajan(m.estanque.rebalse), 'agua-tubo') + trazo(bajan(m.estanque.planza), 'planza') + corre(bajan(m.estanque.planza), 'planza') : '')
      + pozos.map(([x, y]) => `<circle class="pozo" cx="${n(x)}" cy="${n(y)}" r=".6"/>`).join('')
      + `<rect class="libre" x="${n(a - libre)}" y="${n(b - libre)}" width="${n(c - a + 2 * libre)}" height="${n(d - b + 2 * libre)}" rx="${libre}"/>` + gasPlanta(m) + trazo(caneria, 'gas-linea') + rect(...cf.rect, 'gas-equipo') + linea(cf.ducto.en[0], (cf.rect[1] + cf.rect[3]) / 2, ...cf.ducto.en, 'gas-humo') + linea(es.ducto.en[0], es.rect[1], es.ducto.en[0], fondoCasa(m) + 0.45, 'gas-humo') + rect(...es.rect, 'gas-equipo') + rect(...pe, 'gas-equipo')
      + nota(tr.rect[2] / 2, 7.65, `El techo cae ${porciento(m.alturas.pendiente)} hacia el cerro`) + nota(T.rect[0] + (atras ? 8.9 : 8.4), atras ? 5.6 : 3.1, `Cae ${porciento(T.pendiente)} hacia ${atras ? 'el cerro' : 'afuera'}`)
      + (m.estanque ? nota(23.35, -3.95, `Del estanque, ${Math.round(-m.estanque.en[1])} m más atrás en el cerro`, 'n-agua', 'text-anchor="end"') + nota(33.45, -2.2, 'Rebalse', 'n-agua', 'text-anchor="start"') : '')
      + nota(6.3, -0.42, 'Tres bajadas') + nota(pozos[0][0] + 0.8, pozos[0][1], 'Pozo que infiltra', 'n-agua', 'dy=".35em"') + nota(pozos[1][0], pozos[1][1] + 1.05, 'Pozo que infiltra')
      + nota((a + c) / 2, b - libre - 0.2, `Gas: 2 balones de 45 kg, con ${libre} m libre`, 'n-gas') + nota(cf.rect[0] - 0.75, m.gas.calefont ? -0.42 : 1.12, 'Calefont', 'n-gas') + nota(es.ducto.en[0], fondoCasa(m) + 1.05, 'La estufa bota por el muro', 'n-gas') + (m.muebles.some((q) => q.tipo === 'bodega') ? nota(pe[2] + 0.12, (pe[1] + pe[3]) / 2, 'Pellet', 'n-gas', 'dy=".35em"') : nota((pe[0] + pe[2]) / 2, (pe[1] + pe[3]) / 2, 'Pellet', 'n-gas', 'text-anchor="middle" dy=".35em"'))
      + leyenda,
    leyenda,
  };
}

/* ---------- Estructura (V57) ---------- */
/** Lo que no se ve de la casa, sobre la planta en gris y sin muebles: las fundaciones (`fundacion`) o el esqueleto (`acero`): de fierro o, desde la V59, de fierro en el living y Metalcon en el resto. */
export function estructura(m, capa, material = 'acero') {
  const e = m.estructura, P = e.perfiles, T = m.techoAutos, c = e.cimiento, cm = (v) => Math.round(v * 100), lado = (l) => l.map(cm).join(' × '), F = fondoCasa(m);
  const fondo = `<g class="tenue">${m.exterior.filter((q) => ['terraza', 'autos'].includes(q.tipo)).map((q) => rect(...q.rect, 'mueble')).join('')}${pisos(m)}${murosPlanta(m)}${alPiso(m).flatMap((w) => w.vanos.map((v) => vanoPlanta(w, v))).join('')}</g>`;
  const nombres = m.recintos.filter((r) => r.rotulo).map((r) => texto(...r.rotulo, r.nombre, 't-m t-suave halo', 'dy=".35em"')).join('');
  const pilares = e.pilares.map(([x, y, k]) => rect(x - P[k].ancho / 2, y - P[k].alto / 2, x + P[k].ancho / 2, y + P[k].alto / 2, 'acero-pilar')).join('');
  const ejes = (y) => [...new Set(e.pilares.filter((p) => p[1] === y).map((p) => p[0]))].sort((a, b) => a - b), Q = e.metalcon, ejesDe = (y, l) => (Q ? [...new Set([...l, ...ejes(y)])].sort((a, b) => a - b) : ejes(y)), cotas = cota({ eje: 'x', en: -1.15, puntos: ejesDe(0, [0, ...deLaSuite(m).x, 4.1, 10.8]) }) + cota({ eje: 'x', en: F + 1.15, puntos: ejesDe(F, [0, 4.1, 8]) }) + cota({ eje: 'y', en: -1.25, puntos: [0, ...deLaSuite(m).y, F] });
  const fila = (i, dibujo, t) => { const x = 0.2 + (i % 3) * 10.5, y = F + 2.45 + Math.floor(i / 3) * 0.8; return dibujo(x, y) + texto(x + 1.35, y, t, '', 'dy=".35em"'); }, caja = [-2.4, -2.1, 34.4, F + (Q ? 8.4 : 7.4)];
  const aviso = (l, y = 2.3, x = (largoCasa(m) + T.pilares.at(-1)[2]) / 2) => l.map((t, i) => texto(x, y + i * 0.62, t, `t-m ${i ? '' : 't-fuerte'}`, 'dy=".35em"')).join(''); // en el hueco de los autos: abajo lo taparían los botones
  const autosEnPlanta = () => { const a = aceroAutos(m), k = { orilla: 'acero-principal', fuerte: 'acero-marco', entre: 'acero-techo' }; return a.vigas.filter((v) => v.id !== 'costanera').map((v) => rect(...v.rect, k[v.id])).join('') + a.pilares.map((p) => rect(...p.rect, 'acero-pilar')).join(''); };
  if (material === 'madera') return deMadera(m, capa, { fondo, nombres, fila, caja, aviso, autosEnPlanta, F });
  if (capa === 'fundacion') {
    const { tipos, en } = e.zapatas, zapata = ([a, b], x, y, k) => rect(x - a / 2, y - b / 2, x + a / 2, y + b / 2, `zapata zapata-${k.toLowerCase()}`), nota = (a, x, y, k) => texto(x + a / 2 + 0.07, y - 0.2, k, 'n-zapata halo');
    const tramos = [...c.tramos, ...(e.vigasAutos ?? [])], largo = tramos.reduce((s, [x0, y0, x1, y1]) => s + Math.hypot(x1 - x0, y1 - y0), 0), techo = T.pilares.map(([a, b, x, y]) => [(a + x) / 2, (b + y) / 2]), todas = [...en.map(([k, x, y]) => [k, x, y, tipos[k]]), ...techo.map(([x, y]) => ['Z5', x, y, e.techoAutos])];
    const fajas = Q ? cimientoCorrido(m, Q.cimiento) : [], corridos = fajas.flatMap(([, , { cajas }]) => cajas.map(({ r }, i) => rect(...r, i ? 'cimiento-muro' : 'cimiento-planta'))).join('');
    const filas = [...Object.entries({ ...tipos, Z5: e.techoAutos }).map(([k, [a, b, h]]) => [(x, y) => rect(x, y - 0.22, x + 1, y + 0.22, `zapata zapata-${k.toLowerCase()}`), `${k}: ${todas.filter((q) => q[0] === k).length} de ${lado([a, b])} cm y ${fmt(h)} m de alto`]), [(x, y) => rect(x, y - c.ancho / 2, x + 1, y + c.ancho / 2, 'cimiento-planta'), `Viga de fundación de ${lado([c.ancho, c.alto])} cm: ${Math.round(largo)} m`],
      ...(Q ? [['Cimiento de orilla', [Q.cimiento.ancho, Q.cimiento.alto], Q.cimiento.sobre[0]], ['Cimiento de adentro', Q.cimiento.adentro, 0]].map(([n, l, s]) => [(x, y) => rect(x, y - l[0] / 2, x + 1, y + l[0] / 2, 'cimiento-planta') + (s ? rect(x, y - s / 2, x + 1, y + s / 2, 'cimiento-muro') : ''), `${n} de ${lado(l)} cm: ${Math.round(Q.cimiento.tramos.filter((_, i) => fajas[i][0] === n).reduce((t, [a, b, x, y]) => t + Math.hypot(x - a, y - b), 0))} m`]) : [])];
    return { caja, svg: fondo + corridos + tramos.map(([x0, y0, x1, y1]) => { const k = c.ancho / 2; return rect(x0 - (y0 === y1 ? 0 : k), y0 - (y0 === y1 ? k : 0), x1 + (y0 === y1 ? 0 : k), y1 + (y0 === y1 ? k : 0), 'cimiento-planta'); }).join('') + todas.map(([k, x, y, t]) => zapata(t, x, y, k)).join('') + pilares + T.pilares.map((p) => rect(...p, 'acero-pilar')).join('') + todas.map(([k, x, y, t]) => nota(t[0], x, y, k)).join('') + cotas + filas.map(([dib, t], i) => fila(i, dib, t)).join('') + aviso(['Falta el estudio de suelo', ...(Q ? ['Los cimientos corridos sirven si', 'el suelo firme está cerca. Si está', 'hondo, vuelven las zapatas.'] : ['Todas llegan a suelo firme, no a tierra vegetal.', 'La hondura final sale de ahí.'])], 2.3, e.vigasAutos ? (T.pilares[0][0] + T.pilares.at(-1)[2]) / 2 : undefined) };
  }
  const vigas = acero(m), son = (id) => vigas.filter((v) => v.id === id), metros = (id) => Math.round(son(id).reduce((s, v) => s + v.largo, 0)), pinta = (id, k) => son(id).map((v) => rect(...v.rect, k)).join(''), cuantos = (k) => e.pilares.filter((p) => p[2] === k).length, perfil = (k) => k.replaceAll('x', ' × ');
  const cruz = ([[a, b], [x, y]]) => { const d = 0.16; return linea(a, b, x, y, 'acero-cruz') + Array.from({ length: 3 }, (_, i) => { const [u, v] = [a + ((x - a) * (i + 1)) / 4, b + ((y - b) * (i + 1)) / 4]; return linea(u - d, v - d, u + d, v + d, 'acero-cruz') + linea(u - d, v + d, u + d, v - d, 'acero-cruz'); }).join(''); };
  const [pr] = son('principal'), [ma] = son('maestra'), tubo = (k) => (x, y) => rect(x, y - 0.1, x + 1, y + 0.1, k);
  // Lo que trajo la V58: las cruces del techo, de esquina a esquina de su paño, con el diámetro de las del muro, y el fierro del techo de afuera.
  const arriba = e.crucesTecho ?? [], cruzTecho = ([a, b, x, y]) => linea(a, b, x, y, 'acero-cruz-techo') + linea(a, y, x, b, 'acero-cruz-techo'), autos = aceroAutos(m), afuera = autosEnPlanta();
  const mide = arriba.length ? e.cruces.map(([[a, b], [x, y], mm = 16]) => (b === y ? texto((a + x) / 2 + 0.05, b - 0.27, `Ø${mm}`, 'n-zapata halo', 'text-anchor="middle"') : texto(a + (a ? 0.24 : -0.24), (b + y) / 2 + 0.42, `Ø${mm}`, 'n-zapata halo', a ? '' : 'text-anchor="end"'))).join('') : '';
  const filasAutos = autos.vigas.length ? [[(x, y) => cruzTecho([x + 0.1, y - 0.22, x + 0.9, y + 0.22]), `Cruces de fierro de ${arriba[0][4] ?? 16} mm sobre el cielo: ${arriba.length} paños`], [(x, y) => rect(x + 0.35, y - 0.17, x + 0.69, y + 0.17, 'acero-pilar'), `${autos.pilares.length} pilares de ${perfil(T.acero.pilar)} mm, en el techo de afuera`], [tubo('acero-principal'), `Orillas del techo de afuera, ${T.acero.borde}`]] : [];
  // V59: lo que es de Metalcon va debajo del fierro: sus vigas, los muros que cargan con su placa por la cara en que va, y los anclajes.
  const liviano = Q ? piezasMetalcon(m) : [], suyas = (g) => liviano.filter((p) => p.grupo === g), muros = Q ? murosMetalcon(m) : [], banda = (w, [a, b], g0, g1, k) => (w.h ? rect(a, w.fijo + g0, b, w.fijo + g1, k) : rect(w.fijo + g0, a, w.fijo + g1, b, k)), vigasMc = suyas('liviana').filter((p) => /^Viga/.test(p.nombre));
  const metalcon = vigasMc.map(({ vigas: [{ r }] }) => rect(...r, 'metalcon-viga')).join('') + muros.map((w) => pedazos(w).map((t) => banda(w, t, -w.d / 2, w.d / 2, 'metalcon-muro')).join('') + resisten(m, w).map((t) => banda(w, t, w.lado > 0 ? w.d / 2 : -w.d / 2 - 0.05, w.lado > 0 ? w.d / 2 + 0.05 : -w.d / 2, 'madera-placa')).join('')).join('') + suyas('ancla').map(({ cajas: [{ r }] }) => { const [x, y] = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; return rect(x - 0.07, y - 0.07, x + 0.07, y + 0.07, 'madera-ancla'); }).join('');
  const filasMc = Q ? [[(x, y) => rect(x, y - 0.07, x + 1, y + 0.07, 'metalcon-muro'), `Muros de ${Q.sip ? 'panel SIP' : 'Metalcon'}: ${Math.round(muros.reduce((s, w) => s + w.fin - w.ini, 0))} m`], [(x, y) => rect(x, y - 0.07, x + 1, y + 0.03, 'metalcon-muro') + rect(x, y + 0.03, x + 1, y + 0.09, 'madera-placa'), Q.sip ? 'Pedazos que resisten el sismo' : 'Con placa OSB, resisten el sismo'], [(x, y) => rect(x + 0.43, y - 0.07, x + 0.57, y + 0.07, 'madera-ancla'), `${suyas('ancla').length} anclajes al cimiento`], [(x, y) => rect(x, y - 0.02, x + 1, y + 0.02, 'metalcon-viga'), `${vigasMc.length} vigas de ${Q.sip ? 'techo de ' : ''}Metalcon de 15 cm`]] : [];
  const corto = (t) => t.replace(/, en .*$/, '').replace(' dentro del muro, contra el sismo', ' en los muros').replace(/ de fierro de .* mm sobre/, ' de fierro sobre'); // con lo de Metalcon son doce y en una pantalla mediana se pisaban
  const filas = [...filasMc, ...Object.keys(P).filter(cuantos).map((k) => [(x, y) => rect(x + 0.4, y - 0.12, x + 0.64, y + 0.12, 'acero-pilar'), `${cuantos(k)} pilares de ${perfil(k)} mm, ${{ '100x100x4': 'en los muros de afuera', '75x75x4': 'en los tabiques', '150x100x5': 'en el frente' }[k]}`]),
    [tubo('acero-principal'), `Viga principal y viga maestra, IPE 240: ${metros('principal') + metros('maestra')} m`], [tubo('acero-marco'), `Marcos de ${perfil(son('marco')[0].perfil)} mm: ${metros('marco') + metros('dintel')} m`], [(x, y) => linea(x, y, x + 1, y, 'acero-techo'), `Vigas de techo de ${perfil(e.costaneras.perfil)} mm: ${metros('techo')} m`], [(x, y) => cruz([[x, y], [x + 1, y]]), `Cruces de fierro dentro del muro, contra el sismo: ${e.cruces.length} paños`], ...filasAutos];
  return { caja, svg: fondo + metalcon + pinta('techo', 'acero-techo') + pinta('marco', 'acero-marco') + pinta('amarre', 'acero-marco') + pinta('dintel', 'acero-marco') + pinta('principal', 'acero-principal') + pinta('maestra', 'acero-principal') + arriba.map(cruzTecho).join('') + afuera + e.cruces.map(cruz).join('') + pilares + nombres + mide + texto(pr.rect[2] + 0.12, 5.15, 'Viga principal', 'n-acero halo') + texto((pr.rect[2] + ma.rect[2]) / 2, ma.rect[1] - 0.14, 'Viga maestra', 'n-acero t-m halo') + cotas + filas.map(([dib, t], i) => fila(i, dib, Q ? corto(t) : t)).join('') + (arriba.length ? aviso(['Falta la firma de un calculista', ...(Q ? ['Es una revisión propia. Faltan las uniones.', Q.sip ? 'Los muros de panel que cargan no se pueden mover después.' : 'Los muros de Metalcon no se pueden mover después.'] : ['Las cruces y el techo de afuera son de una revisión propia.', 'Faltan las uniones y el refuerzo junto a las ventanas.'])], 7) : aviso(['Falta el calculista', 'Sismo, uniones y cómo se refuerza el frente:', 'ahí no cabe ninguna cruz entre ventanas.'])) };
}

/** La misma lámina con la estructura en madera (V58), para compararla. El techo de los autos, su fundación y los nombres son los de la de acero. */
function deMadera(m, capa, { fondo, nombres, fila, caja, aviso, autosEnPlanta, F }) {
  const q = m.estructuraMadera, l = piezasMadera(m), muros = murosMadera(m), postes = postesMadera(m), T = m.techoAutos, e = m.estructura, c = q.cimiento, cm = (v) => Math.round(v * 100), L = largoCasa(m), del = (g) => l.filter((p) => p.grupo === g), mide = (g, s = () => true) => Math.round(del(g).filter(s).reduce((t, p) => t + p.lleva[0][1], 0));
  const cotas = cota({ eje: 'x', en: -1.15, puntos: [0, ...deLaSuite(m).x, 4.1, 10.8, 12.7, L] }) + cota({ eje: 'x', en: F + 1.15, puntos: [0, 4.1, 10.8, L] }) + cota({ eje: 'y', en: -1.25, puntos: [0, ...deLaSuite(m).y, F] }), enPlanta = (p, k) => [...(p.cajas ?? []), ...(p.vigas ?? [])].map(({ r }) => rect(...r, k)).join(''), poste = postes.map(([x, y, s]) => rect(x - s / 2, y - s / 2, x + s / 2, y + s / 2, 'acero-pilar')).join('');
  const lamina = (dibujo, filas, texto) => ({ caja, svg: fondo + dibujo + cotas + filas.map(([dib, t], i) => fila(i, dib, t)).join('') + aviso(texto, 7) });
  if (capa === 'fundacion') {
    const largo = (s) => Math.round(c.tramos.filter(s).reduce((t, [a, b, x, y]) => t + Math.hypot(x - a, y - b), 0)), orilla = ([a, b, x, y]) => (a === x && [0, L].includes(a)) || (b === y && [0, F].includes(b)), techo = T.pilares.map(([a, b, x, y]) => [(a + x) / 2, (b + y) / 2]), [z, , hz] = e.techoAutos;
    return lamina(del('cimiento').map((p) => (p.nombre === 'Base de un poste' ? enPlanta(p, 'zapata') : p.cajas.map(({ r }, i) => rect(...r, i ? 'cimiento-muro' : 'cimiento-planta')).join(''))).join('') + (e.vigasAutos ?? []).map(([a, b, x, y]) => { const k = e.cimiento.ancho / 2; return rect(a - (b === y ? 0 : k), b - (b === y ? k : 0), x + (b === y ? 0 : k), y + (b === y ? k : 0), 'cimiento-planta'); }).join('') + techo.map(([x, y]) => rect(x - z / 2, y - z / 2, x + z / 2, y + z / 2, 'zapata zapata-z5')).join('') + poste + T.pilares.map((p) => rect(...p, 'acero-pilar')).join('') + nombres, [
      [(x, y) => rect(x, y - 0.2, x + 1, y + 0.2, 'cimiento-planta') + rect(x, y - 0.075, x + 1, y + 0.075, 'cimiento-muro'), `Cimiento de orilla de ${cm(c.ancho)} × ${cm(c.alto)} cm: ${largo(orilla)} m`], [(x, y) => rect(x, y - 0.15, x + 1, y + 0.15, 'cimiento-planta'), `Cimiento de adentro de ${cm(c.adentro[0])} × ${cm(c.adentro[1])} cm: ${largo((t) => !orilla(t))} m`], [(x, y) => rect(x + 0.25, y - 0.22, x + 0.75, y + 0.22, 'zapata'), `${postes.length} bases de poste de ${cm(c.poste[0])} × ${cm(c.poste[0])} cm`], [(x, y) => rect(x, y - 0.22, x + 1, y + 0.22, 'zapata zapata-z5'), `Techo de afuera: ${techo.length} zapatas de ${cm(z)} × ${cm(z)} cm y ${fmt(hz)} m de alto`],
    ], ['Opción en madera, sin zapatas en la casa', 'Sirve si el suelo firme está cerca. Falta el estudio de suelo:', 'si está hondo, vuelven las zapatas.']);
  }
  const banda = (w, [a, b], g0, g1, k) => (w.h ? rect(a, w.fijo + g0, b, w.fijo + g1, k) : rect(w.fijo + g0, a, w.fijo + g1, b, k)), viga = { 'Viga de los dormitorios': 'madera-viga', 'Viga del lado del cerro': 'madera-viga' }, son = (n) => del('viga').filter((p) => p.nombre === n), anclas = del('ancla');
  const muro = muros.map((w) => pedazos(w).map((t) => banda(w, t, -w.d / 2, w.d / 2, 'madera-muro')).join('') + Array.from({ length: w.caras }, (_, i) => (i ? -w.lado : w.lado)).map((s) => llenos(m, w).map((t) => banda(w, t, s * (w.d / 2 + (s > 0 ? 0 : 0.05)), s * (w.d / 2 + (s > 0 ? 0.05 : 0)), 'madera-placa')).join('')).join('')).join('');
  return lamina(del('viga').map((p) => enPlanta(p, viga[p.nombre] ?? 'madera-laminada')).join('') + muro + anclas.map(({ cajas: [{ r }] }) => { const x = (r[0] + r[2]) / 2, y = (r[1] + r[3]) / 2; return rect(x - 0.07, y - 0.07, x + 0.07, y + 0.07, 'madera-ancla'); }).join('') + rect(q.fierro.x[0], q.fierro.y - q.fierro.ala / 2, q.fierro.x[1], q.fierro.y + q.fierro.ala / 2, 'acero-principal') + autosEnPlanta() + poste + nombres + texto((q.fierro.x[0] + q.fierro.x[1]) / 2, q.fierro.y - 0.2, 'Viga de fierro', 'n-acero t-m halo'), [
    [(x, y) => rect(x, y - 0.07, x + 1, y + 0.07, 'madera-muro'), `Muros que cargan: ${Math.round(muros.reduce((s, w) => s + w.fin - w.ini, 0))} m`], [(x, y) => rect(x, y - 0.07, x + 1, y + 0.03, 'madera-muro') + rect(x, y + 0.03, x + 1, y + 0.09, 'madera-placa'), `Placa OSB contra el sismo, doble en el frente: ${mide('placa')} m²`], [(x, y) => rect(x + 0.43, y - 0.07, x + 0.57, y + 0.07, 'madera-ancla'), `${anclas.length} anclajes al cimiento, ${anclas.filter((p) => p.nombre !== 'Anclaje').length} más firmes en el frente`],
    [(x, y) => rect(x, y - 0.06, x + 1, y + 0.06, 'madera-laminada'), `Vigas de pino laminado de 9 × 23 cm, living y suite`], [(x, y) => rect(x, y - 0.04, x + 1, y + 0.04, 'madera-viga'), `${son('Viga de los dormitorios').length} vigas de 2 × 8" y ${son('Viga del lado del cerro').length} de 2 × 6"`], [(x, y) => rect(x, y - 0.1, x + 1, y + 0.1, 'acero-principal'), `Fierro: la viga del living y el techo de afuera`],
  ], ['Opción en madera, para comparar', 'Es una prueba propia, no un cálculo firmado.', 'Los muros de color no se pueden mover después.']);
}

const poli = (pts, c, extra = '') => `<polygon class="${c}" points="${pts.map(([u, z]) => `${n(u)},${n(-z)}`).join(' ')}" ${extra}/>`;

function vanoFrente(v, afuera) {
  const us = v.pts.map((p) => p[0]), u0 = Math.min(...us), u1 = Math.max(...us), z0 = v.pts[0][1], z1 = v.pts[2][1];
  const R = (c) => rect(u0, -z0, u1, -z1, c);
  if (v.tipo === 'ventana' && v.dintelA) {
    const [p, q] = [v.pts[3], v.pts[2]].sort((x, y) => x[0] - y[0]);
    let s = poli(v.pts, 'vidrio');
    for (let i = 1; i < (v.hojas || 1); i++) { const f = i / v.hojas, u = u0 + (u1 - u0) * f; s += linea(u, -z0, u, -(p[1] + (q[1] - p[1]) * f), 'palillo'); }
    return s;
  }
  if (v.tipo === 'ventana') {
    let s = R(`vidrio${v.traslucido ? ' traslucido' : ''}`);
    if (v.abre === 'proyectante') s += linea(u0, -z0, (u0 + u1) / 2, -z1, 'giro') + linea((u0 + u1) / 2, -z1, u1, -z0, 'giro');
    const U = (l) => v.pts[0][0] + ((l - v.de) / (v.a - v.de)) * (v.pts[1][0] - v.pts[0][0]);
    // La punta del trazo señala la bisagra: arriba en la proyectante, a un lado en la abatible.
    const deLado = (h) => { const p = U(h[h.bisagra]), q = U(h.bisagra === 'a' ? h.de : h.a), z = (h.ante + z1) / 2; return linea(q, -h.ante, p, -z, 'giro') + linea(p, -z, q, -z1, 'giro'); };
    if (v.abre === 'abatible') s += deLado(v);
    if (v.hoja) {
      const [a, b, c] = [U(v.hoja.de), U(v.hoja.a), v.hoja.ante];
      s += v.hoja.abre === 'abatible' ? deLado(v.hoja) : linea(a, -c, (a + b) / 2, -z1, 'giro') + linea((a + b) / 2, -z1, b, -c, 'giro');
      for (const l of [v.hoja.de, v.hoja.a]) if (l > v.de + 0.01 && l < v.a - 0.01) s += linea(U(l), -z0, U(l), -z1, 'palillo');
      if (c > z0 + 0.01) s += linea(a, -c, b, -c, 'palillo');
    }
    for (let i = 1; i < (v.hojas || 1); i++) { const u = u0 + ((u1 - u0) * i) / v.hojas; s += linea(u, -z0, u, -z1, 'palillo'); }
    if (v.abre === 'corredera') { const u = (u0 + u1) / 2 + 0.1; s += linea(u, -0.92, u, -1.18, 'manilla'); }
    return s;
  }
  if (v.tipo === 'puerta') {
    // La manilla va del lado contrario a la bisagra, también al mirar el muro por detrás.
    const espejo = v.pts[0][0] > v.pts[1][0], bisIzq = (v.bisagra === 'de') !== espejo, u = bisIzq ? u1 - 0.1 : u0 + 0.1;
    if (v.oculta) return R('oculta') + `<circle class="pomo" cx="${n(u)}" cy="-1.03" r=".03"/>`;
    return R(v.vidriada ? 'vidrio' : v.negra ? 'puerta negra' : 'puerta') + linea(u, -0.95, u, -1.12, 'manilla');
  }
  if (v.tipo === 'corredera') return R('corredera');
  return '';
}

function piezaSvg(p, minimo) {
  if (p.linea) return linea(p.linea[0][0], -p.linea[0][1], p.linea[1][0], -p.linea[1][1], p.clase);
  if (!p.vanos) return poli(p.pts, p.clase + (p.mat ? ` mat-${p.mat}` : ''));
  const atras = p.clase === 'fachada' && p.hondo - minimo > 2 ? ' atras' : '';
  const pasos = p.vanos.filter((v) => v.tipo === 'paso' || p.clase === 'cortado');
  if (!pasos.length) return poli(p.pts, p.clase + atras) + p.vanos.map((v) => vanoFrente(v)).join('');
  const d = [p.pts, ...pasos.map((v) => v.pts)].map((q) => 'M' + q.map(([u, z]) => `${n(u)} ${n(-z)}`).join('L') + 'Z').join('');
  return `<path class="${p.clase}${atras}" fill-rule="evenodd" d="${d}"/>` + p.vanos.filter((v) => !pasos.includes(v)).map((v) => vanoFrente(v)).join('');
}

/** Revestimiento de los muros: tablas de madera, zinc negro o siding pizarra (tabla horizontal), según el modelo. */
const PIELES = { madera: ['var(--tabla)', '#bfa57e', 'var(--tabla-atras)', '#a9926d'], zinc: ['#3a4245', '#5b6569', '#4a5356', '#6b767a'], pizarra: ['#4b4d53', '#2b2c30', '#5a5c62', '#3c3d42'] };
const defs = (m) => { const [a, ja, b, jb] = PIELES[m.revestimiento] ?? PIELES.madera, [an, al, raya] = m.revestimiento === 'pizarra' ? [1, vistaDe(m), 'M0 0H1'] : [0.18, 1, 'M0 0V1'], sube = m.piel ? ` y="${n(-m.piel.desde)}"` : '', patron = (id, color, junta) => `<pattern id="${id}" width="${an}" height="${al}"${sube} patternUnits="userSpaceOnUse"><rect width="${an}" height="${al}" fill="${color}"/><path d="${raya}" stroke="${junta}" stroke-width=".9"/></pattern>`; return `<defs>
${patron('tablas', a, ja)}
${patron('tablas-atras', b, jb)}
${m.divisor?.oscuro ? '<style>.fibro, .mat-fibro { fill: #4b4d53; }</style>' : ''}<pattern id="emballetado" width=".4" height="1" patternUnits="userSpaceOnUse"><rect width=".4" height="1" fill="var(--cubierta)"/><path d="M0 0V1" stroke="#3b4a47" stroke-width="1"/></pattern>${m.pantallas ? '\n<pattern id="tablillas" width=".16" height="1" patternUnits="userSpaceOnUse"><rect width=".16" height="1" fill="#5b6a66"/><path d="M0 0V1" stroke="#26332f" stroke-width="1.6"/></pattern>' : ''}${m.divisor ? '\n<pattern id="tablas-divisor" width=".14" height="1" patternUnits="userSpaceOnUse"><rect width=".14" height="1" fill="#bb8d60"/><path d="M0 0V1" stroke="#80592f" stroke-width="1"/></pattern>' : ''}</defs>`; };

const nivel = (u, z, lado) => `<g class="nivel">${linea(u, -z, u + lado * 0.45, -z)}${texto(u + lado * 0.55, -z, signo(z), lado < 0 ? 't-f' : '', `dy="${z > 0 ? '.35em' : z ? '.95em' : '-.05em'}"`)}</g>`;
/** Marcas de nivel sin encimarse, en orden de importancia: la que queda a menos de 28 cm de otra ya puesta se omite. */
const niveles = (u, zs, lado) => zs.reduce((l, z) => (l.some((q) => Math.abs(q - z) < 0.28) ? l : [...l, z]), []).map((z) => nivel(u, z, lado)).join('');

/** Con el piso en alto (`terreno.piso`) el suelo no es una línea pareja: `atras` es el cerro que se ve bajo la casa y `delante`, el perfil de la tierra por donde pasa la vista. */
function sueloEnAlto(m, { eje, pos, hacia }, U, [p, q], esCorte) {
  const { losa } = m.alturas, bajo = losa + m.terreno.piso, fin = Math.max(...m.exterior.map((e) => e.rect[2])), linea2 = (l) => `<polyline class="suelo" points="${l.map(([u, z]) => `${n(u)},${n(-z)}`).join(' ')}"/>`;
  const alto = eje === 'x' ? (u) => altoTerreno(m, U(1) * u, esCorte ? pos : hacia > 0 ? -0.3 : fin + 0.3) : (u) => altoTerreno(m, esCorte || hacia < 0 ? pos : -1, U(1) * u);
  const relleno = (x, y) => esCorte && [...m.cuerpos, ...m.exterior.filter((e) => e.tipo === 'terraza')].some(({ rect: [a, b, c, d] }) => x > a - 0.05 && x < c + 0.05 && y > b - 0.05 && y < d + 0.05); // adentro del sobrecimiento va relleno hasta la losa
  const l = []; for (let u = p; u <= q + 1e-9; u += 0.1) l.push([u, (relleno(...(eje === 'x' ? [pos, U(1) * u] : [U(1) * u, pos])) ? Math.max(0, alto(u)) : alto(u)) - losa]);
  return { atras: eje === 'y' && hacia < 0 && alto(p) < -0.05 ? rect(p, losa, q, bajo, 'cerro') : '', delante: poli([...l, [q, -bajo - 0.35], [p, -bajo - 0.35]], 'cerro') + linea2(l) };
}

export function fachada(m, f) {
  const { piezas, U, limites } = proyectar(m, f);
  const minimo = Math.min(...piezas.filter((p) => p.clase === 'fachada').map((p) => p.hondo));
  const us = f.cotas.map(U).sort((a, b) => a - b), a = us[0], b = us[us.length - 1];
  const [r0, r1] = limites || [a - 0.6, b + 0.6];
  const ta = techosCostado(m).at(-1), frente = m.cuerpos.map((c) => altoTecho(m, c.rect[3])), bosque = altoTecho(m, 0);
  // Desde cada lado se marcan los bordes que se ven: el de más atrás solo asoma si el techo sube hacia allá.
  const zs = f.eje === 'x' ? null : f.hacia < 0 ? [0, 2.2, ...frente, ...(bosque > Math.max(...frente) ? [bosque] : [])] : [0, 2.2, bosque, ...(Math.max(...frente) > bosque ? [Math.max(...frente)] : [])];
  if (zs && f.hacia < 0 && m.terreno?.piso) zs.push(-m.alturas.losa - m.terreno.piso); // el suelo del frente, con el piso en alto
  // De costado, el alto se lee en el borde de la casa aunque las cotas sigan hasta la terraza.
  const orilla = Math.max(...m.cuerpos.map((c) => c.rect[3])), alto = (u) => { const y = U(1) * u; return altoTecho(m, y > orilla ? Math.max(...f.cotas.filter((q) => q <= orilla)) : y); };
  const suelo = -m.alturas.losa;
  const autosDer = f.hacia < 0, bajo = ta && [0, ...(ta.caida === 'y' && f.hacia > 0 ? [altoAutos(ta, 0, ta.rect[1])] : []), altoAutos(ta, ta.rect[2], ta.rect[3])];
  const marcas = zs ? (ta ? (autosDer ? niveles(a - 0.25, zs, -1) + niveles(b + 0.25, bajo, 1) : niveles(a - 0.25, bajo, -1) + niveles(b + 0.25, zs, 1)) : niveles(b + 0.25, zs, 1)) : niveles(a - 0.25, [0, alto(a)], -1) + niveles(b + 0.25, [0, alto(b)], 1);
  const id = `rec-${f.id}`, lado = ladoDerecho(m), alza = m.terreno?.piso ?? 0, tierra = alza ? sueloEnAlto(m, f, U, [a - 1.6, b + 1.6]) : null;
  const extremos = f.eje === 'x' ? (f.hacia > 0 ? ['Bosque', 'Frente'] : ['Frente', 'Bosque']) : f.hacia < 0 ? ['Suite', lado] : [lado, 'Suite'];
  return {
    caja: [a - (ta ? 2.7 : 2), -5.1, b - a + (ta ? 5.4 : 4), 7.4 + alza],
    svg: `${defs(m)}${tierra?.atras ?? ''}<clipPath id="${id}"><rect x="${n(r0 - 0.001)}" y="-9" width="${n(r1 - r0 + 0.002)}" height="12"/></clipPath><g clip-path="url(#${id})">${piezas.map((p) => piezaSvg(p, minimo)).join('')}</g>` +
      (tierra?.delante ?? linea(a - 1.6, -suelo, b + 1.6, -suelo, 'suelo')) + marcas + cota({ eje: 'x', en: 1.25 + alza, puntos: us }) + texto(a, 1.95 + alza, extremos[0], 't-suave') + texto(b, 1.95 + alza, extremos[1], 't-f t-suave'),
  };
}

export function corte(m, c) {
  const vista = proyectar(m, c);
  const { piezas, dentro, U, cielos: techosInt } = vista;
  const minimo = 0, alza = m.terreno?.piso ?? 0;
  const ta = techosCostado(m).at(-1), conAutos = c.eje === 'y' && ta && (c.hacia > 0 ? c.pos < ta.rect[3] : c.pos > ta.rect[1]);
  const pi = c.eje === 'x' && m.piscina && c.pos > m.piscina.rect[0] && c.pos < m.piscina.rect[2] && m.piscina; // el corte sigue hasta la piscina si la cruza
  const lo = c.eje === 'x' ? [0, Math.max(fondoCasa(m), m.techoTerraza?.rect[3] ?? 0, pi ? conBorde(pi)[3] : 0)] : [0, conAutos ? ta.rect[2] : largoCasa(m)];
  const us = lo.map(U).sort((p, q) => p - q), a = us[0], b = us[1];
  const { cielo, espesorTecho } = m.alturas;
  const planos = techosInt.filter((t) => !t.inclinado);
  const altoRaso = (u) => altoCieloRaso(m, c.eje === 'x' ? U(1) * u : c.pos);
  const cielos = planos.map(({ p, q }) => linea(p, -cielo, q, -cielo, 'cielo')).join('') + techosInt.filter((t) => t.raso).map(({ p, q }) => linea(p, -altoRaso(p), q, -altoRaso(q), 'cielo')).join('');
  const recs = recintosDelCorte(m, c);
  const nombres = recs.map((r) => {
    const [p, q] = [U(r.ini), U(r.fin)].sort((x, y) => x - y);
    const corto = r.id === 'comun' && c.eje === 'x' ? r.nombre.replace('Hall, c', 'C') : r.nombre;
    // Texto en dos alturas cuando el recinto es angosto, para que no se encimen.
    const partes = q - p < 2.6 ? corto.split(/ (?!\d|de |la )/) : [corto];
    return cota({ eje: 'x', en: 0.85 + alza, puntos: [p, q] }) + partes.map((t, i) => texto((p + q) / 2, 1.35 + alza, t, 't-m', `dy="${(i * 1.15).toFixed(2)}em"`)).join('');
  }).join('');
  const etq = planos.map(({ p, q }) => {
    const med = (p + q) / 2, sobre = altoTecho(m, c.eje === 'x' ? U(1) * med : c.pos) - espesorTecho, z = (cielo + sobre) / 2;
    return q - p > 3.1 && sobre - cielo > 0.35 ? texto(med, -z, 'Entretecho', 't-m t-suave', 'dy=".35em"') : '';
  }).join('');
  const borde = (u) => (c.eje === 'x' ? altoTecho(m, U(1) * u) : altoTecho(m, c.pos));
  const [p0, p1] = dentro.length ? [dentro[0][0], dentro[dentro.length - 1][1]] : [a, b];
  // El alto se lee en el eje del muro, como en las láminas; las marcas van afuera de todo lo dibujado.
  const eje = m.muros.find((w) => w.ext).esp / 2, todo = piezas.filter((p) => !p.fuera).flatMap((p) => p.pts || p.linea).map((p) => p[0]);
  const tp = c.eje === 'x' && m.techoPatio && c.pos > m.techoPatio.rect[0] && c.pos < m.techoPatio.rect[2] && m.techoPatio;
  const alturas = (u, der) => (tp && der === c.hacia > 0 ? [0, altoPatio(tp, tp.rect[3]), borde(u)] : conAutos && der === c.hacia < 0 ? [0, altoAutos(ta, ta.rect[2], Math.min(Math.max(c.pos, ta.rect[1]), ta.rect[3]))] : techosInt.some((t) => t.inclinado && !t.raso && Math.abs((der ? t.q : t.p) - u) < 0.15) ? [0, borde(u)] : techosInt.some((t) => t.raso && Math.abs((der ? t.q : t.p) - u) < 0.15) ? [0, altoRaso(u), borde(u)] : [0, cielo, borde(u)]);
  const marcas = dentro.length ? niveles(Math.min(p0, ...todo) - 0.25, alturas(p0 + eje, false), -1) + niveles(Math.max(p1, ...todo) + 0.25, alturas(p1 - eje, true), 1) : '';
  const suelo = m.alturas.losa, lado = ladoDerecho(m);
  const alberca = pi ? (() => {
    const [p, q] = [U(pi.rect[1]), U(pi.rect[3])].sort((x, y) => x - y), z = suelo + alza + pi.agua;
    return texto((p + q) / 2, z + 0.7, pi.nombre, 't-m', 'dy=".35em"') + cota({ eje: 'x', en: suelo + alza + pi.hondo + 0.65, puntos: [p, q] }) + cota({ eje: 'y', en: U(1) > 0 ? q + 0.75 : p - 0.45, puntos: [z, suelo + alza + pi.hondo] });
  })() : '';
  const ex = c.eje === 'x' ? (c.hacia > 0 ? ['Bosque', 'Frente'] : ['Frente', 'Bosque']) : c.hacia < 0 ? ['Suite', lado] : [lado, 'Suite'];
  // El cerro detrás: cómo es hoy, en trazos, y cómo queda después de excavar.
  const atras = m.claro && c.eje === 'x' ? 5.2 : 0, izq = atras && U(1) > 0 ? atras : 0;
  const cerro = !atras ? '' : (() => {
    const perfil = (corta, y0, y1) => { const l = []; for (let y = y0; y <= y1 + 1e-9; y += 0.2) l.push([U(y), altoTerreno(m, y, corta ? c.pos : undefined) - suelo]); return l; };
    const queda = perfil(true, -7, 0), hoy = perfil(false, -7, m.terreno.inicio), linea2 = (l, k) => `<polyline class="${k}" points="${l.map(([u, z]) => `${n(u)},${n(-z)}`).join(' ')}"/>`;
    return poli([...queda, [U(0), -suelo - (alza ? alza + 0.35 : 0.5)], [U(-7), -suelo - (alza ? alza + 0.35 : 0.5)]], 'cerro') + linea2(hoy, 'cerro-hoy') + texto(U(-4.1), suelo + 0.95 + alza, 'Cerro', 't-m t-suave') + texto(U(-4.1), suelo + 1.5 + alza, 'en trazos, como es hoy', 't-m t-suave') + (m.terreno.estimado ? [m.terreno.estimado.de, m.terreno.estimado.a].map((p) => { const otro = { ...m, terreno: { ...m.terreno, pendiente: p } }, l = []; for (let y = -7; y <= -0.6 + 1e-9; y += 0.2) l.push([U(y), altoTerreno(otro, y) - suelo]); return linea2(l, 'cerro-margen'); }).join('') + texto(U(-4.1), suelo + 2.05 + alza, `estimado: ${porciento(m.terreno.pendiente)}, entre ${porciento(m.terreno.estimado.de)} y ${porciento(m.terreno.estimado.a)}; sin topografía`, 't-m t-suave') : '');
  })();
  const tierra = alza ? sueloEnAlto(m, c, U, [atras && U(1) > 0 ? -0.02 : a - 1.8, atras && U(1) < 0 ? 0.02 : b + 1.8], true) : null;
  return {
    caja: [a - 2.2 - izq, -5.1, b - a + 4.4 + atras, 7.9 + alza],
    svg: defs(m) + (tierra ? tierra.atras + tierra.delante : '') + cerro + piezas.filter((p) => !['cortado', 'techo-cortado', 'vidrio-cortado', 'hoja-cortada'].includes(p.clase)).map((p) => piezaSvg(p, minimo)).join('') + cielos + etq +
      piezas.filter((p) => ['cortado', 'techo-cortado', 'vidrio-cortado', 'hoja-cortada'].includes(p.clase)).map((p) => piezaSvg(p, minimo)).join('') +
      (tierra ? '' : linea(a - 1.8, suelo, b + 1.8, suelo, 'suelo')) + marcas + nombres + alberca + texto(a - 1.8, -4.65, ex[0], 't-suave') + texto(b + 1.8, -4.65, ex[1], 't-f t-suave'),
  };
}

/** Planta guía: dónde pasa el corte, o desde qué lado se mira la fachada. */
export function guia(m, v, tipo) {
  const fin = m.piscina ? m.piscina.rect[3] + 1.5 : m.techoTerraza ? 14 : 13, der = alCostado(m) ? techosCostado(m).at(-1).rect[2] + 1.4 : 26.6, caja = [-3, -3, der + 4.4, fin + 4.4];
  let s = m.exterior.filter((e) => e.tipo !== 'autos').map((e) => rect(...e.rect, `ext-${e.tipo}`)).join('') + (m.piscina ? piscinaPlanta(m.piscina) : '') + pisos(m) + murosPlanta(m) + alPiso(m).flatMap((w) => w.vanos.filter((q) => !esAlta(q)).map((q) => { const t = tramo(w), h = t.esp / 2 + 0.01; return t.h ? rect(q.de, t.fijo - h, q.a, t.fijo + h, 'vano') : rect(t.fijo - h, q.de, t.fijo + h, q.a, 'vano'); })).join('');
  if (tipo === 'paseo' && m.claro) return { caja: [n(Math.min(...m.claro.borde.map((p) => p[0])) - 6.4), n(Math.min(...m.claro.borde.map((p) => p[1])) - 1.1), 46, 33], svg: rect(-60, -60, 100, 100, 'bosque') + elClaro(m) + camino(m) + elPasto(m, false) + s + m.arboles.filter((a) => !a.choca).map(arbolPlanta).join('') };
  if (tipo === 'paseo') return { caja: [-1.5, -1.5, der + 2.1, fin + 2.5], svg: s };
  const flecha = (x, y) => { const [dx, dy] = v.eje === 'x' ? [v.hacia, 0] : [0, v.hacia]; return `<polygon class="corte-flecha" points="${n(x + dx * 0.95)},${n(y + dy * 0.95)} ${n(x + dy * 0.5)},${n(y + dx * 0.5)} ${n(x - dy * 0.5)},${n(y - dx * 0.5)}"/>`; };
  if (tipo === 'corte') {
    const [p, q] = v.eje === 'x' ? [[v.pos, -1.6], [v.pos, fin]] : [[-1.6, v.pos], [der, v.pos]];
    s += linea(...p, ...q, 'corte-linea') + flecha(...p) + flecha(...q) + linea(...p, ...q, 'toma');
  } else {
    const [r0, r1] = v.recorte || (v.eje === 'x' ? [0, fondoCasa(m)] : [0, largoCasa(m)]);
    const x = v.eje === 'x' ? Math.max(-1.8, Math.min(der + 0.2, v.pos)) : 0, y = v.eje === 'y' ? Math.max(-1.8, Math.min(fin, v.pos)) : 0;
    s += v.eje === 'x' ? linea(x, r0, x, r1, 'corte-linea') + flecha(x, (r0 + r1) / 2) : linea(r0, y, r1, y, 'corte-linea') + flecha((r0 + r1) / 2, y);
  }
  return { caja, svg: s };
}
