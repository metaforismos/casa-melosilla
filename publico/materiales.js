// Qué material es lo que se toca en el 3D. Las claves son las de `materiales.json`, que sale de docs/materiales (node docs/materiales/armar.mjs).
// Sin pantalla: lo usan el 3D y las pruebas.

import { altoVano, enPasto, fmt, tramo } from './geometria.js';

const SIN_PRECIO = { cama: 'Cama', velador: 'Velador', tv: 'TV', escritorio: 'Escritorio', silla: 'Silla', juguetero: 'Repisa de juguetes', alfombra: 'Alfombra', divan: 'Cama', piano: 'Piano', banqueta: 'Banqueta del piano', guitarra: 'Guitarra', estanteria: 'Estantería', torre: 'Lavadora y secadora', lavadora: 'Lavadora', lavavajillas: 'Lavavajillas', congelador: 'Congelador', refrigerador: 'Refrigerador', mesa: 'Mesa', auto: 'Auto', sofa: 'Sofá', repisa: 'Repisa' };
const dentro = ([a, b, c, d], [x, y], k = 0.02) => x > a - k && x < c + k && y > b - k && y < d + k;
const recinto = (m, p) => m.recintos.find((r) => r.rects.some((q) => dentro(q, p)));

function deMueble(m, q, mat, p) {
  const [a, b, c, d] = q.rect, largo = Math.max(c - a, d - b), cromo = mat === 'cromo', logia = recinto(m, [(a + c) / 2, (b + d) / 2])?.id === 'logia';
  switch (q.tipo) {
    case 'wc': return 'wc';
    case 'vanitorio': return mat === 'espejo' ? 'espejo' : mat === 'foco' ? 'luz-espejo-eglo' : cromo ? 'griferia-lavamanos' : largo > 1.35 ? 'vanitorio-doble' : largo > 1.15 ? 'vanitorio-suite' : 'vanitorio-120';
    case 'lavamanos': return mat === 'espejo' ? 'espejo' : cromo ? 'griferia-lavamanos' : 'lavamanos-muro';
    case 'tina': return cromo ? 'griferia-tina' : 'tina-180';
    case 'ducha': return mat === 'cristal' || (cromo && p[1] > d - 0.1) ? 'shower-door' : cromo ? 'griferia-ducha' : 'receptaculo';
    case 'despensa': return 'closet-medida';
    case 'closet': return mat === 'pomo' ? 'tirador-closet' : 'closet-medida';
    case 'isla': case 'aereo': case 'meson':
      if (logia) return q.tipo === 'aereo' ? 'mueble-logia' : 'cubierta-postformada';
      return mat === 'piedra' ? 'cubierta-cuarzo' : mat === 'oscuro' || mat === 'acero' ? 'horno' : 'muebles-cocina';
    case 'lavaplatos': return cromo ? 'griferia-cocina' : 'lavaplatos';
    case 'encimera': return p[2] > 1.4 ? 'campana-cocina' : 'encimera';
    case 'estufa': return mat === 'tubo' ? 'kit-muro-pellet' : 'estufa-pellet';
    case 'calefont': return p[2] > q.alto + 0.01 ? 'ducto-calefont' : 'calefont';
    case 'recibidor': case 'perchero': return 'recibidor';
    default: return { nombre: q.tipo === 'lavadora' && q.nombre === 'S' ? 'Secadora' : SIN_PRECIO[q.tipo] ?? 'Esto' };
  }
}
function deVano({ ext, id }, v, mat, hoja) {
  if (id === 't-closet-solar') return 'puerta-closet-solar';
  if (LIVIANOS.has(id)) return mat === 'marco' ? 'manilla' : 'puerta-bano-afuera';
  if (v.tipo === 'ventana') return hoja ? ((v.hoja ?? v).abre === 'abatible' ? 'ventana-abatible' : 'ventana-proyectante') : /vidrio|traslucido/.test(mat) ? 'termopanel-m2' : 'rodon-ventana'; // las que se abren llevan su propio marco
  if (v.oculta) return mat === 'pomo' ? 'pomo-haya' : 'puerta-oculta';
  if (ext) return v.negra ? 'puerta-logia-alt' : 'puerta-entrada';
  return v.tipo === 'corredera' ? 'puerta-corredera-alt' : mat === 'marco' ? 'manilla' : v.blanca ? 'puerta-interior' : 'puerta-enchapada';
}
export const AFUERA = { gabinete: 'gabinete-gas', caneria: 'cobre-gas', canaleta: 'canaleta', bajada: 'bajada-110', inversor: 'inversor-hibrido', bateria: 'bateria-5', caja: 'tablero-36', luz: 'luz-afuera-eglo', estufa: 'kit-muro-pellet', calefont: 'ducto-calefont', 'gabinete-calefont': 'gabinete-calefont' };
/** El baño exterior (V53), la bodega y el clóset solar (V56), por cara. */
const LIVIANOS = new Set(['t-bano-afuera', 't-bodega', 't-closet-solar']), ESTANQUE = { tanque: 'estanque-agua', radier: 'hormigon-g20', planza: 'planza-32' };
const BANO = { closet: 'fibrocemento-8', firme: 'hormigon-g20', saco: { nombre: 'Sacos de pellet de 15 kg' }, tarima: { nombre: 'Tarima' }, muro: 'fibrocemento-8', forro: 'fibrocemento-8', tapa: 'fibrocemento-8', madera: 'pino-muro-cara', celosia: 'celosia-aluminio', piso: 'pavimento-terraza' };
/** La piel con sus encuentros (V60): arranque, forros de vano, esquineros, cortagotera y la entrada. */
const PIEL = { siding: 'siding-pizarra', esquinero: 'hojalateria', corona: 'hojalateria', forro: 'hojalateria', 'forro-madera': 'pino-muro-cara', entrada: 'pino-muro-cara', banca: { nombre: 'Banca de la entrada' } };
const PISO = { cimiento: { partida: 'Fundación y radier' }, grada: 'hormigon-g20' };
const LUCARNA = { vidrio: 'vidrio-lucarna', blanco: 'base-lucarna', marco: 'forro-lucarna' }, PISCINA = { vaso: 'piscina-revestimiento', agua: { partida: 'Piscina' }, terraza: 'borde-piscina' };
const QUINCHO = { oscuro: 'parrilla', acero: 'parrilla' };
const SUELTO = { zinc: 'zinc-negro', pizarra: 'siding-pizarra', pared: 'tabla-interior', ceramica: 'ceramica-muro', maderato: 'piso-maderato', banoPiso: 'porcelanato-bano', terraza: 'pavimento-terraza', autos: 'gravilla', acceso: 'gravilla', losa: { partida: 'Fundación y radier' }, divisor: 'pino-muro-cara', canto: 'pino-muro-cara', fibro: 'fibrocemento-8', ranura: 'fibrocemento-8' };
const TECHO = { cubierta: 'zinc-negro', zinc: 'zinc-negro', blanco: 'pintura-cielo', vidrio: 'vidrio-techo', opal: 'policarbonato-onda', onda: 'zinc-terraza', marco: 'acero-tubular', panel: 'panel-solar' };

const enLaCasa = (m, p) => p && p[0] < m.huella[1][0] + 0.2 && p[1] < m.huella[2][1] + 0.2;
/**
 * La clave del material tocado, `{ partida }` si es un conjunto (el radier no es solo su hormigón), `{ nombre }` si no está en la lista, o nada si no es de la casa.
 * `mat` es el nombre del material en el 3D, `p` el punto [x, y, z], `de` de qué pieza del modelo salió y `hoja`, si es la parte que se abre.
 */
export function loQueEs(m, { mat = '', p, de = {}, techo = false, hoja = false }) {
  if (de.mueble) return deMueble(m, de.mueble, mat, p);
  if (de.vano) return deVano(de.muro, de.vano, mat, hoja);
  if (de.afuera) return AFUERA[de.afuera];
  if (de.piel) return PIEL[de.piel];
  if (de.bano) return BANO[de.bano];
  if (de.estanque) return ESTANQUE[de.estanque];
  if (de.botaguas) return 'botaguas';
  if (de.fierro) return de.fierro;
  if (de.quincho) return QUINCHO[mat] ?? 'bloque-hormigon';
  if (de.piso) return PISO[de.piso];
  if (de.franja) return 'hormigon-g20';
  if (de.guardapolvo) return 'guardapolvo-blanco';
  if (mat === 'autos' && m.franja) return 'grava-autos';
  if (de.lucarna) return LUCARNA[mat];
  if (de.piscina) return PISCINA[mat];
  if (de.jardin === 'pasto-rollo') return enPasto(m, p[0], p[1]) ? de.jardin : undefined;
  if (de.jardin) return m.plantas && Math.abs(p[1] - m.plantas.y) < 0.2 ? 'planta-frente' : de.jardin; // las matas no se tocan: se toca la grava de su fila
  if (techo && m.estructura && /^(cubierta|zinc)$/.test(mat) && enLaCasa(m, p)) return 'zinc-techo'; // V57: sobre la casa, plancha más gruesa que la de los autos
  if (techo) return mat === 'foco' || mat === 'loza' ? (m.interior?.lisos?.includes(recinto(m, p)?.id) ? 'foco-sellado-eglo' : 'foco-eglo') : TECHO[mat];
  return SUELTO[mat];
}

/**
 * Lo que va detrás de lo que se tocó, de afuera hacia adentro: quien construye vio el precio del hormigón y creyó que era el radier completo, y no pudo ver de qué son los muros (24-dic).
 * `{ titulo, claves }`, o `{ titulo, partida }` si es un conjunto con su total.
 */
export function loQueLleva(m, clave, { p, de = {}, techo = false }) {
  if (/^(piso-|porcelanato-|pavimento-)/.test(clave)) return { titulo: 'Debajo va', partida: 'Fundación y radier' };
  if (m.botaguas && (de.botaguas || (de.vano?.tipo === 'ventana' && /^(termopanel|ventana-|rodon)/.test(clave)))) return { titulo: 'Alrededor lleva, contra el agua y el aire', claves: ['cinta-vanos', 'espuma-ventana', 'botaguas', 'sello-ventana'].filter((c) => c !== clave) };
  if (de.bano || de.estanque || LIVIANOS.has(de.muro?.id)) return null;
  if (de.afuera === 'gabinete-calefont') return { titulo: 'Adentro va', claves: ['calefont'] };
  if (!p || de.mueble || de.vano || de.afuera || de.quincho || de.lucarna || !/^(zinc-negro|zinc-techo|siding-pizarra|tabla-interior|ceramica-muro|pintura-cielo)$/.test(clave)) return null;
  const w = m.muros.filter((q) => { const t = tramo(q), [l, f] = t.h ? p : [p[1], p[0]]; return Math.abs(f - t.fijo) < q.esp / 2 + 0.06 && l > t.ini - q.esp && l < t.fin + q.esp; }).sort((a, b) => !!b.ext - !!a.ext)[0];
  const Q = m.estructura?.metalcon; // V59: fuera del living, muros y techo de Metalcon
  if (techo) return enLaCasa(m, p) ? { titulo: 'El techo lleva, de afuera hacia adentro', claves: m.estructura ? ['zinc-techo', 'membrana', ...(Q && p[0] < Q.vivo[p[1] < 3.16 ? 1 : 0] ? ['osb-11', 'c-150x085'] : ['tubo-150x50x3']), 'lana-120', 'polietileno', 'metalcon-cielo', 'yeso-rf15', 'pintura-cielo'] : ['zinc-negro', 'pino-2x2', 'membrana', 'sip-162-alt', 'viga-laminada-m3', 'metalcon-cielo', 'yeso-rf15', 'pintura-cielo'] } : null;
  if (!w) return null;
  const cara = clave === 'ceramica-muro' ? clave : 'tabla-interior';
  if (w.ext) return { titulo: 'Este muro lleva, de afuera hacia adentro', claves: [SUELTO[m.revestimiento === 'pizarra' && clave !== 'zinc-negro' ? 'pizarra' : 'zinc'], 'pino-2x2', ...(w.ext === 'S' && !Q ? [] : ['lana-rigida-50']), 'membrana', ...(Q && !Q.sip ? ['osb-11', 'c-90x085', 'lana-100'] : ['sip-114']), 'yeso-rf15', cara] };
  if (Q?.muros[w.id]) return { titulo: 'Este muro carga el techo. Lleva', claves: [cara, cara === 'ceramica-muro' ? 'yeso-rh' : 'yeso-rf15', ...(Q.sip ? ['sip-92'] : [...(Q.sinPlaca.includes(w.id) ? [] : ['osb-11']), 'c-60x085', 'lana-50'])] };
  return { titulo: 'Este tabique lleva', claves: [cara, cara === 'ceramica-muro' ? 'yeso-rh' : 'yeso-st10', 'pino-2x3', 'lana-50'] };
}

/** Los paños fijos de una ventana sin marco: `[de, a, abajo, arriba en de, arriba en a]`. La hoja que se abre va aparte. */
export function panosDe(v) {
  const h = v.hoja, n = v.hojas || 1, paso = (v.a - v.de) / n, pano = (de, a, z0, z1) => [de, a, z0, z1 ?? altoVano(v, de), z1 ?? altoVano(v, a)];
  if (v.abre) return [];
  const l = h ? [pano(v.de, h.de, v.ante), pano(h.a, v.a, v.ante), pano(h.de, h.a, v.ante, h.ante)] : Array.from({ length: n }, (_, i) => pano(v.de + i * paso, v.de + (i + 1) * paso, v.ante));
  return l.filter(([de, a, z0, z1, z2]) => a - de > 0.01 && Math.max(z1, z2) - z0 > 0.01);
}
/** Se compran por unidad, pero una sola no dice nada: la ficha muestra el total. */
const A_GRANEL = new Set(['tabla-interior', 'bloque-hormigon', 'ladrillo-refractario', 'planta-frente']);
const ventanas = (m) => m.muros.flatMap((w) => w.vanos).filter((v) => v.tipo === 'ventana'), hojaDe = (v) => v.hoja ?? (v.abre ? v : null);
/**
 * Lo propio de lo que se tocó, para no mostrar el total de la casa como si fuera de esa pieza: su nombre, su medida, cuánto lleva del material (`q`, en la unidad
 * de la lista) y cuántas iguales hay (`n`). Nada si el material no se cuenta por pieza (piso, tablas, zinc).
 */
export function loSuyo(m, clave, { p = [], de = {} }) {
  const v = de.vano, nombre = v?.recinto;
  if (clave === 'closet-medida') { const [a, b, c, d] = de.mueble.rect, q = de.mueble.tipo === 'despensa' ? c - a : Math.max(c - a, d - b); return { medida: `${fmt(q)} m`, q }; }
  if (!v) return A_GRANEL.has(clave) ? null : {}; // `{}`: la pieza vale lo que una unidad de la lista (un WC, un foco)
  if (v.tipo !== 'ventana') return /^puerta-/.test(clave) ? { nombre: `Puerta, ${nombre}`, medida: `${fmt(v.a - v.de)} × ${fmt(v.dintel)} m`, q: 1 } : null;
  if (/^ventana-/.test(clave)) {
    const h = hojaDe(v), w = h.a - h.de, z = v.dintel - (h.ante ?? v.ante), lado = h.abre === 'abatible';
    return { nombre: `Ventana, ${nombre}`, medida: `${lado ? 'Abre de lado' : 'Abre hacia arriba'}, ${fmt(w)} × ${fmt(z)} m`, q: w * z, n: ventanas(m).map(hojaDe).filter((x) => x && (x.abre === 'abatible') === lado).length, frente: de.muro.ext === 'S' ? w * z : 0 };
  }
  const l = tramo(de.muro).h ? p[0] : p[1], suyos = panosDe(v), toca = (q) => Math.max(q[0] - l, l - q[1], 0) + Math.max(q[2] - p[2], p[2] - Math.max(q[3], q[4]), 0), [a, b, z0, z1, z2] = suyos.reduce((x, y) => (toca(y) < toca(x) ? y : x)), w = b - a, z = (z1 + z2) / 2 - z0;
  const medida = `Paño fijo, ${fmt(w)} × ${z1 === z2 ? fmt(z) : `${fmt(Math.min(z1, z2) - z0)} a ${fmt(Math.max(z1, z2) - z0)}`} m`;
  return clave === 'termopanel-m2' ? { nombre: `Ventana, ${nombre}`, medida, q: w * z, n: ventanas(m).flatMap(panosDe).length, frente: de.muro.ext === 'S' ? w * z : 0 } : { medida, q: 4 * (w + z) };
}
