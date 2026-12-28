// Los materiales de la estructura en madera (`estructuraMadera` en el modelo), para compararla con la de acero. No entra en la lista de la casa ni en su total.
import { lista, medidas } from './cantidades.mjs';
import { altoMuro } from '../../publico/geometria.js';
import { murosMadera, piezasMadera } from '../../publico/madera.js';
import { piezasAutos } from './cortes.mjs';

/** Qué es cada material que solo lleva la madera, para qué, y cuánto se pierde al cortar (%). Los demás toman su nombre de la lista de la casa. */
const DE_MADERA = {
  'pino-2x6': ['Pino de 2 × 6"', 'Pies derechos de los muros de afuera, vigas del lado del cerro y uniones de los paneles del techo', 0], 'pino-2x6-4m': ['Pino de 2 × 6", palos de 4 m', 'Pies de más de 3,20 m y soleras', 0], 'pino-2x6-imp': ['Pino impregnado de 2 × 6"', 'Solera que apoya en el radier, afuera', 0],
  'pino-2x4': ['Pino de 2 × 4"', 'Pies derechos de los muros de adentro que cargan', 0], 'pino-2x4-4m': ['Pino de 2 × 4", palos de 4 m', 'Pies de más de 3,20 m y soleras', 0], 'pino-solera': ['Pino impregnado de 2 × 4"', 'Solera que apoya en el radier, adentro', 0],
  'pino-2x8': ['Pino graduado de 2 × 8"', 'Vigas de los dormitorios y dinteles de puertas y ventanas', 0], 'osb-11': ['Placa OSB de 11,1 mm', 'Clavada a los muros que cargan. En el frente, por las dos caras', 12], clavo: ['Clavos', 'Entramado y placa', 10],
  'ancla-muro': ['Anclaje de punta de muro', 'Dos por cada pedazo lleno de muro', 0], 'ancla-firme': ['Anclaje firme', 'En los dos pedazos de muro del frente', 0], conector: ['Asiento de viga', 'Dos por viga de pino', 0], 'conector-grande': ['Asiento de viga laminada', 'Dos por viga o dintel', 0],
  'viga-laminada-m3': ['Vigas laminadas de 9 × 23 cm', 'Living, dormitorio principal y dinteles de los pasos', 5], 'viga-apoyo': ['Viga de fierro de 26 cm de alto', 'Cruza el living. Se vende en barra de 12 m', 0], 'poste-viga': ['Postes de fierro de 7,5 × 7,5 cm', 'Reciben la viga del living', 0], 'tubo-100x100x4': ['Postes de fierro de 10 × 10 cm', 'Reciben el techo de afuera', 0], 'anticorrosivo-viga': ['Anticorrosivo', 'Viga y postes', 0],
  'sip-162-alt': ['Panel SIP de 160 mm', 'Techo, sobre las vigas', 8], 'tornillo-sip': ['Tornillos largos para panel', 'Del techo a las vigas', 5], 'zinc-negro': ['Plancha negra de 0,4 mm', 'Techo: va sobre el panel y puede ser más delgada', 40], 'pino-2x2': ['Listón de 2 × 2"', 'Cámara de aire bajo la plancha del techo', 8], 'espuma-pu': ['Espuma de poliuretano', 'Sello entre paneles', 0], 'lana-120': ['Lana de vidrio de 12 cm', 'Dentro de los muros de afuera', 8],
};

/** `renglones` de toda la opción y `cierra`: lo que cambia junto con la estructura (paneles, aislación, plancha), `[clave, cantidad]` en cada una. */
export function listaMadera(m) {
  if (!m.estructuraMadera) return null;
  const piezas = piezasMadera(m), k = medidas(m), P = lista(m), renglones = (id) => P.find((p) => p.id === id).renglones, casa = P.flatMap((p) => p.renglones), de = (id, clave) => { const r = renglones(id).find((x) => x.precio === clave); return [clave, r.q]; };
  // Los tabiques que pasan a cargar ya van con pie de 2 × 4": con acero, ese mismo tabique lleva pie de 2 × 3".
  const adentro = murosMadera(m).filter((w) => !w.ext).reduce((s, w) => s + (w.fin - w.ini) * altoMuro(m, w.w, w.h ? w.fijo : (w.ini + w.fin) / 2) - w.w.vanos.reduce((a, v) => a + (v.a - v.de) * v.dintel, 0), 0);
  const cierra = {
    acero: [...renglones('sip').filter((r) => !r.mo).map((r) => [r.precio, r.q]), de('piel', 'zinc-techo'), de('piel', 'lana-120'), ['polietileno', k.techo], de('piel', 'lana-rigida-50'), ['pino-2x3', adentro * 3.5]],
    // El techo va como en la V56: panel sobre las vigas, listón y plancha. La lana de los muros va entre los pies derechos.
    madera: [['sip-162-alt', k.techo], ['tornillo-sip', k.techo * 3.5], ['espuma-pu', k.techo / 10], ['pino-2x6', (Math.ceil(k.largoFuera / 1.22) - 1) * (k.techo / k.largoFuera) + 2 * (k.largoFuera + k.techo / k.largoFuera)], ['zinc-negro', k.techo], ['pino-2x2', k.techo * 1.9], ['lana-120', k.muros]],
  };
  const q = {}; for (const [c, n] of [...piezas.flatMap((p) => p.lleva), ...cierra.madera]) q[c] = (q[c] ?? 0) + n;
  // Las barras y los palos se cortan de verdad, como en la lista de la casa: lo que sobra de un palo se paga.
  const palos = {}; for (const [c, l] of piezas.flatMap((p) => p.palos ?? [])) (palos[c] ??= []).push(l);
  const panel = Math.round(cierra.madera.find(([c]) => c === 'pino-2x6')[1] / 3.2); palos['pino-2x6'].push(...Array(panel).fill(3.1));
  const autos = piezasAutos(m), CLAVE = { 'ipe-200': 'IPE 200', 'tubo-150x50x3': '150x50x3', 'tubo-200x100x4': '200x100x4', 'tubo-150x150x4': '150x150x4', 'tubo-40x40x2': '40x40x2' };
  return { cierra, adentro, renglones: Object.entries(q).map(([precio, n]) => { const r = casa.find((x) => x.precio === precio), [que, para, sobra] = DE_MADERA[precio] ?? [r.que, r.para, r.sobra]; return { precio, que, para, q: n, sobra, ...(palos[precio] ? { piezas: palos[precio], corta: true } : autos[CLAVE[precio]] ? { piezas: autos[CLAVE[precio]] } : {}) }; }) };
}
