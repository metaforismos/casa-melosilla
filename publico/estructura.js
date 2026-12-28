// La estructura pieza por pieza (V57): qué forma tiene cada una en el 3D y qué materiales lleva. Sin pantalla: lo usan el 3D, la ficha y las pruebas.
// Las cantidades son las mismas de docs/materiales/cantidades.mjs: `pruebas/estructura3d.test.mjs` revisa que las piezas sumen lo de la lista.

import { acero, altoAutos, altoTecho, altoTerreno, area, bajoViga, fmt, fondoCasa, largoCasa, techosCostado } from './geometria.js';

/** Alto del radier: bajo él parten las vigas de fundación, y bajo ellas, las zapatas. */
const RADIER = 0.1;
const TUBO = { '200x100x4': 'tubo-200x100x4', '150x50x3': 'tubo-150x50x3', '100x100x4': 'tubo-100x100x4', '75x75x4': 'poste-viga', '150x100x5': 'tubo-150x100x5', '100x50x3': 'tubo-100x50x3', 'IPE 240': 'ipe-240' };
/** Los grupos, en el orden en que se construyen, con lo que hace cada uno y su color, el mismo de los planos «Fundaciones» y «Estructura». */
export const GRUPOS = [
  { id: 'zapata', color: '#7fb9c6', nombre: 'Zapatas', dice: 'Los pies de la casa: reciben los pilares y llevan el peso al suelo firme.' },
  { id: 'fundacion', color: '#a8a597', nombre: 'Vigas de fundación', dice: 'Amarran las zapatas entre sí y sostienen el borde del radier.' },
  { id: 'radier', color: '#cbc5b2', nombre: 'Radier', dice: 'El piso de hormigón, con su relleno y su aislación debajo.' },
  { id: 'pilar', color: '#153731', nombre: 'Pilares', dice: 'Van escondidos en los muros, de la fundación al techo.' },
  { id: 'principal', color: '#b3452c', nombre: 'Viga principal y viga maestra', dice: 'Sostienen el techo del living y la cocina sin pilares a la vista.' },
  { id: 'marco', color: '#177589', nombre: 'Marcos', dice: 'Vigas que van sobre los muros y reciben las vigas de techo.' },
  { id: 'techo', color: '#8c989b', nombre: 'Vigas de techo', dice: 'Corren a lo largo de la casa y sostienen la plancha.' },
  { id: 'cruz', color: '#c4761b', nombre: 'Cruces contra el sismo', dice: 'Evitan que la casa se ladee. Van dentro de muros sin ventanas.' },
  { id: 'afuera', color: '#6a4a7c', nombre: 'Techo de la terraza y los autos', dice: 'Pilares, vigas y zapatas propias, separados de la casa.' },
];

/** Lo que vale `q` de un material: su parte de lo que se compra. Nunca el precio de la caja o la barra entera: cuatro pernos no son cuatro cajas. */
export const suParte = (fila, opcion, q) => (opcion.total / fila.q) * q;

/** Kilos de acero del techo de la terraza y los autos: 17 por m², y `extra`, lo que suma que caiga hacia el cerro y suba a 3,60 m. */
export function aceroAfuera(T) {
  const kg = ([ancho, alto]) => (2 * (ancho + alto) * 1000 - 16) * 4 * 0.00785, [tl, tf] = [T.rect[2] - T.rect[0], T.rect[3] - T.rect[1]], m2 = area([T.rect]); // tubo con pared de 4 mm
  // Pilar tubular de 120 × 120 × 4 mm y dos vigas de todo el largo (120 × 160 desde la V55, que salva 7 m sobre los autos) en vez de tres de 6 m, comparado con el techo bajo de la V52 (pilares de 2,44 y 2,14 m).
  const extra = T.caida === 'y' ? T.pilares.reduce((s, [, , x, y]) => s + altoAutos(T, x, y) - T.espesor - (x < 27 ? 2.44 : 2.14), 0) * 14.6 + 2 * tl * kg(T.borde) - 3 * tf * kg([0.12, 0.14]) : 0;
  return { base: m2 * 17, extra, costaneras: m2 * 5 };
}

/**
 * Cada pieza: `grupo`, `nombre`, `medida`, `lleva` (`[clave de la lista, cantidad]`) y su forma: `cajas` `{ r, z0, z1 }`, `vigas` `{ r, baja, alto }`, que siguen la pendiente
 * del techo, o `barras` de un punto a otro. La del techo de afuera va sin forma: el 3D ya lo dibuja.
 */
export function piezasEstructura(m) {
  const e = m.estructura; if (!e) return [];
  const P = e.perfiles, c = e.cimiento, L = largoCasa(m), F = fondoCasa(m), k = m.muros.find((w) => w.ext).esp, planta = (L + k) * (F + k), l = [], cm = (v) => Math.round(v * 100), mm = (p) => (p.startsWith('IPE') ? `Viga ${p}` : `Tubo de ${p.replaceAll('x', ' × ')} mm`);
  const hondo = -RADIER - c.alto, pon = (grupo, nombre, medida, forma, lleva) => l.push({ grupo, nombre, medida, ...forma, lleva });
  // Alambre y pintura se compran para todo: a cada pieza le toca según su fierro o su superficie.
  const fierro = (q) => q * (4 * 0.888 + (1.2 * 0.395) / 0.15), largos = c.tramos.map(([a, b, x, y]) => Math.hypot(x - a, y - b)), alambre = 15 / (largos.reduce((s, q) => s + fierro(q), 0) + e.zapatas.en.length * 24);
  for (const [tipo, x, y] of e.zapatas.en) { const [a, b, h] = e.zapatas.tipos[tipo]; pon('zapata', `Zapata ${tipo}`, `${cm(a)} × ${cm(b)} cm y ${fmt(h)} m de alto`, { cajas: [{ r: [x - a / 2, y - b / 2, x + a / 2, y + b / 2], z0: hondo - h, z1: hondo }] }, [['hormigon-g25', a * b * h], ['fierro-10', 24], ['emplantillado', a * b * 0.05], ['alambre', 24 * alambre]]); }
  c.tramos.forEach(([a, b, x, y], i) => {
    const q = largos[i], g = c.ancho / 2, r = b === y ? [a, b - g, x, y + g] : [a - g, b, x + g, y];
    pon('fundacion', 'Viga de fundación', `${cm(c.ancho)} × ${cm(c.alto)} cm y ${fmt(q)} m de largo`, { cajas: [{ r, z0: hondo, z1: -RADIER }] }, [['hormigon-g25', q * c.ancho * c.alto], ['fierro-10', fierro(q)], ['moldaje', (q * c.alto * 2) / 3], ['emplantillado', q * c.ancho * 0.05], ['alambre', fierro(q) * alambre]]);
  });
  let falta = 0; for (let y = 0.05; y < F + 0.1; y += 0.1) falta += (m.terreno?.piso ? Math.max(0, -altoTerreno(m, y)) : 0) * 0.1; // lo que hay que rellenar hacia el frente, donde el suelo queda más bajo
  pon('radier', 'Radier', `${Math.round(planta)} m² y ${cm(RADIER)} cm de alto`, { cajas: [{ r: [-k / 2, -k / 2, L + k / 2, F + k / 2], z0: -RADIER, z1: 0 }] }, [['hormigon-g25', planta * RADIER], ['relleno-estabilizado', planta * 0.2 + (L + k) * falta], ['ripio-10', planta], ['eps-radier', planta + 2 * (L + F) * 0.3], ['malla-c188', planta], ['polietileno', planta]]);

  const fierros = acero(m), sobre = P[e.costaneras.perfil].alto + e.plancha + P['200x100x4'].alto, tubos = [], tubo = (grupo, nombre, medida, forma, perfil, largo, mas = []) => tubos.push({ grupo, nombre, medida, forma, clave: TUBO[perfil], largo, kg: largo * P[perfil].kg, pinta: largo * (perfil.startsWith('IPE') ? 0.92 : 2 * (P[perfil].ancho + P[perfil].alto)), mas });
  for (const [x, y, p] of e.pilares) {
    const z1 = Math.min(...fierros.filter(({ id, rect: [a, b, c, d] }) => id !== 'techo' && x > a - 0.01 && x < c + 0.01 && y > b - 0.01 && y < d + 0.01).map((v) => bajoViga(m, v, y))), [a, b] = [P[p].ancho / 2, P[p].alto / 2];
    tubo('pilar', y === F ? 'Pilar del frente' : p === '75x75x4' ? 'Pilar de tabique' : 'Pilar', `${mm(p)}, ${fmt(altoTecho(m, y) - sobre + RADIER)} m`, { cajas: [{ r: [x - a, y - b, x + a, y + b], z0: -RADIER, z1 }] }, p, altoTecho(m, y) - sobre + RADIER, [['anclaje', 4]]);
  }
  const NOMBRE = { marco: 'Marco', principal: 'Viga principal', maestra: 'Viga maestra', dintel: 'Dintel de la cocina', amarre: 'Amarre del pasillo', techo: 'Viga de techo' }, GRUPO = { maestra: 'principal', dintel: 'marco', amarre: 'marco' };
  for (const v of fierros) {
    const [a, b, c, d] = v.rect, ala = 0.01, x = (a + c) / 2, y = (b + d) / 2, alma = v.eje === 'x' ? [a, y - 0.004, c, y + 0.004] : [x - 0.004, b, x + 0.004, d];
    const vigas = v.perfil.startsWith('IPE') ? [{ r: v.rect, baja: v.baja, alto: ala }, { r: alma, baja: v.baja + ala, alto: v.alto - 2 * ala }, { r: v.rect, baja: v.baja + v.alto - ala, alto: ala }] : [{ r: v.rect, baja: v.baja, alto: v.alto }];
    tubo(GRUPO[v.id] ?? v.id, NOMBRE[v.id], `${mm(v.perfil)}, ${fmt(v.largo)} m de largo`, { vigas }, v.perfil, v.largo);
  }
  for (const [[a, b], [c, d]] of e.cruces) { const largo = Math.hypot(c - a, d - b, altoTecho(m, (b + d) / 2) - sobre), z = (y) => altoTecho(m, y) - sobre; tubos.push({ grupo: 'cruz', nombre: 'Cruz de fierro', medida: `Dos barras de 16 mm, de ${fmt(largo)} m cada una`, forma: { barras: [[[a, b, 0], [c, d, z(d)]], [[a, b, z(b)], [c, d, 0]]] }, clave: 'cruz-16', largo: 2 * largo, kg: 2 * largo * 1.58, pinta: 0, mas: [] }); }
  const pinta = tubos.reduce((s, t) => s + t.pinta, 0), galones = Math.ceil((pinta * 2) / 30) / pinta;
  for (const t of tubos) pon(t.grupo, t.nombre, t.medida, t.forma, [[t.clave, t.largo], ['placas-acero', t.kg * 0.08], ...(t.pinta ? [['anticorrosivo-acero', t.pinta * galones]] : []), ...t.mas]);

  const [T] = techosCostado(m), [a, b, h] = e.techoAutos, afuera = aceroAfuera(T), suelo = -m.alturas.losa;
  for (const [x0, y0, x1, y1] of T.pilares) { const x = (x0 + x1) / 2, y = (y0 + y1) / 2; pon('afuera', 'Zapata Z5', `${cm(a)} × ${cm(b)} cm y ${fmt(h)} m de alto`, { cajas: [{ r: [x - a / 2, y - b / 2, x + a / 2, y + b / 2], z0: suelo - h, z1: suelo }] }, [['hormigon-g25', a * b * h], ['fierro-10', a * b * h * 60]]); }
  pon('afuera', 'Esqueleto del techo de afuera', `${T.pilares.length} pilares y sus vigas. Kilos estimados por m² de techo`, { fuera: true }, [['acero-tubular', afuera.base + afuera.extra], ['costanera', afuera.costaneras], ['anticorrosivo', 6], ['anticorrosivo-alt', 3]]);
  return l;
}
