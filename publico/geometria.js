// Geometría de la casa: del modelo (JSON, en metros) salen la planta, las fachadas, los cortes y el 3D.
// Sin DOM: lo usan el navegador y las pruebas.

export const fmt = (n) => n.toFixed(2).replace('.', ',');
export const area = (rects) => rects.reduce((s, [a, b, c, d]) => s + (c - a) * (d - b), 0);

/** Alto del borde superior del techo sobre el piso terminado. `techoAlto` se mide en el bosque (y = 0); con pendiente positiva baja hacia el frente y con negativa, hacia el bosque. */
export const altoTecho = (m, y) => m.alturas.techoAlto - m.alturas.pendiente * y;

/** Techo de los autos: plano aparte, que baja al alejarse de la casa. Con `modulos` es de vidrio (V14). Con `caida: 'y'` cae hacia el cerro, como el de la casa, y `alto` es el de ese borde (V53). */
export const altoAutos = ({ rect, alto, pendiente, caida }, x, y) => alto - pendiente * (caida === 'y' ? y - rect[1] : x - rect[0]);
/** Paneles solares sobre un techo del costado: `filas` en su caída y `columnas` a lo ancho. */
export const paneles = ({ paneles: p }) => (!p ? [] : Array.from({ length: p.filas * p.columnas }, (_, i) => {
  const [l, w] = p.medida, x = p.desde[0] + Math.floor(i / p.columnas) * (l + p.junta), y = p.desde[1] + (i % p.columnas) * (w + p.junta);
  return [x, y, x + l, y + w];
}));
/** Quincho por partes: cada una va del rectángulo `r0` en `z0` al `r1` en `z1` (la campana se angosta hacia el ducto). */
export function partesQuincho({ rect: [a, b, c, d], alto, fuego: [e, f], muro: g, campana, ducto, muros = campana?.de }) {
  const pieza = (r, z0, z1, mat = 'bloque') => ({ r0: r, r1: r, z0, z1, mat }), obra = [
    pieza([a, b, c, d], -0.02, alto), pieza([e, b, f, b + g], alto, muros), pieza([e, b, e + g, d], alto, muros), pieza([f - g, b, f, d], alto, muros),
    pieza([e + g, b + g, f - g, d - 0.04], alto, alto + 0.05, 'oscuro'),
  ];
  if (!campana) return obra; // V44: sin campana ni ducto, con los tres muros hasta `muros`
  const [x, y] = ducto.en, cuadro = (k) => [x - k, y - k, x + k, y + k], tubo = cuadro(ducto.lado / 2);
  return [
    ...obra,
    { r0: [e, b, f, campana.hasta], r1: tubo, z0: campana.de, z1: campana.a, mat: 'oscuro' },
    pieza(tubo, campana.a, ducto.alto - 0.25, 'oscuro'), pieza(cuadro(0.09), ducto.alto - 0.25, ducto.alto - 0.12, 'oscuro'), pieza(cuadro(ducto.lado / 2 + 0.08), ducto.alto - 0.12, ducto.alto, 'oscuro'),
  ];
}
/** Centro del fuego del quincho: el ducto, o el medio entre sus muros si no lleva. */
export const centroFuego = (q) => q.ducto?.en ?? [(q.fuego[0] + q.fuego[1]) / 2, (q.rect[1] + q.rect[3]) / 2];

/** Todo lo que va pegado por fuera (V44): el gabinete del gas y su cañería, las canaletas con sus bajadas y las salidas por el muro. `tubo` marca los redondos. */
export function piezasAfuera(m) {
  let es; // qué es la pieza, para la ficha del material
  const l = [], pieza = (r, z0, z1, mat = 'oscuro') => l.push({ r0: r, r1: r, z0, z1, mat, tipo: 'afuera', es });
  const tubo = ([a, b, e], [c, d, f], k, mat = 'oscuro') => { const x = a === c ? k : 0, y = b === d ? k : 0, z = e === f ? k : 0, r = [Math.min(a, c) - x, Math.min(b, d) - y, Math.max(a, c) + x, Math.max(b, d) + y]; l.push({ r0: r, r1: r, z0: Math.min(e, f) - z, z1: Math.max(e, f) + z, mat, tipo: 'afuera', tubo: true, es }); };
  if (m.gas) {
    const { gabinete: { rect: [a, b, c, d], z: [z0, z1], radier }, caneria } = m.gas, medio = (a + c) / 2; es = 'gabinete';
    pieza(radier, -m.alturas.losa, z0, 'bloque'); pieza([a, b, c, d], z0, z1 - 0.03); pieza([a - 0.03, b - 0.03, c + 0.03, d], z1 - 0.03, z1);
    for (const [u, v] of [[a + 0.03, medio - 0.01], [medio + 0.01, c - 0.03]]) for (const [z, y] of [[z0 + 0.12, 0.12], [z1 - 0.3, 0.12], [z0 + 0.32, 0.72]]) pieza([u, b - 0.012, v, b], z, z + y, 'marco'); // dos puertas, cada una con ventilación abajo y arriba
    es = 'caneria'; caneria.slice(1).forEach((p, i) => tubo(caneria[i], p, 0.011));
    if (m.gas.calefont) { // afuera (V49): gabinete con toldo, puerta con ventilación abajo y arriba, y el ducto que sube y bota hacia el cerro
      const { rect: [e, f, g, h], z: [q0, q1], ducto: { en: [x, y], alto } } = m.gas.calefont, y0 = (f + h) / 2; es = 'gabinete-calefont';
      pieza([e, f, g, h], q0, q1 - 0.03, 'acero'); pieza([e - 0.03, f - 0.06, g + 0.03, h], q1 - 0.03, q1, 'acero');
      for (const [z, k] of [[q0 + 0.06, 0.08], [q0 + 0.2, 0.38], [q1 - 0.17, 0.08]]) pieza([e + 0.04, f - 0.012, g - 0.04, f], z, z + k, k < 0.1 ? 'marco' : 'acero');
      es = 'calefont'; tubo([x, y0, q1], [x, y0, alto], 0.04, 'acero'); tubo([x, y0, alto], [x, y, alto], 0.04, 'acero');
    }
  }
  for (const { rect: [a, b, c, d], z: [z0, z1], bajadas, tubo: hasta = [] } of m.lluvia?.canaletas ?? []) { es = 'canaleta'; pieza([a, b, c, d], z0, z1); hasta.slice(1).forEach((p, i) => tubo(hasta[i], p, 0.025)); es = 'bajada'; for (const [x, y] of bajadas) tubo([x, y, -m.alturas.losa], [x, y, z0], m.lluvia.bajada / 2); }
  for (const { rect: [a], aparatos } of (m.electrico?.equipos ?? []).filter((q) => q.aparatos)) { // inversor y baterías, colgados del muro de los autos (V46)
    for (const { tipo, de, a: hasta, z: [z0, z1], fondo } of aparatos) {
      const c = a + fondo; es = tipo; pieza([a + 0.02, de, c, hasta], z0, z1, tipo === 'caja' ? 'bloque' : 'loza');
      if (tipo === 'inversor') pieza([c, de + 0.17, c + 0.004, hasta - 0.17], z1 - 0.16, z1 - 0.09, 'oscuro');
      if (tipo === 'bateria') pieza([c, de + 0.05, c + 0.004, de + 0.08], z0 + 0.12, z1 - 0.12, 'oscuro');
    }
    const y0 = Math.min(...aparatos.map((q) => q.de)), y1 = Math.max(...aparatos.map((q) => (q.tipo === 'caja' ? q.a : 0))); // la canaleta que junta los cables
    const caja = aparatos.find((q) => q.tipo === 'caja'); es = 'caja'; if (caja) { pieza([a, y0 + 0.15, a + 0.04, y1 - 0.1], caja.z[0] + 0.1, caja.z[0] + 0.14, 'bloque'); for (const q of aparatos) if (q !== caja) pieza([a, (q.de + q.a) / 2 - 0.02, a + 0.04, (q.de + q.a) / 2 + 0.02], caja.z[0] + 0.14, q.z[0], 'bloque'); }
  }
  if (m.electrico?.afuera) { // luces de afuera (V47): bajo las vigas del techo o en el muro
    const { d, fondo } = m.electrico.afuera, t = m.techoAutos, disco = (x, y, z) => { const k = d / 2; l.push({ r0: [x - k, y - k, x + k, y + k], r1: [x - k, y - k, x + k, y + k], z0: z - fondo, z1: z, mat: 'loza', tipo: 'afuera', tubo: 'z', es: 'luz' }); };
    for (const q of m.electrico.luces.filter((x) => x.circuito === 19)) for (const [x, y] of q.focos) { if (!q.tipo) disco(x, y, bajoAutos(t, x, y)); else { const k = d / 2; l.push({ r0: [x - k, y - fondo, x + k, y], r1: [x - k, y - fondo, x + k, y], z0: q.alto - k, z1: q.alto + k, mat: 'loza', tipo: 'afuera', tubo: 'y', es: 'luz' }); } }
  }
  for (const q of m.muebles) {
    if (q.tipo === 'estufa' && q.ducto.muro) { // sube por dentro: afuera asoma solo la salida, corta
      const { en: [x], alto } = q.ducto, y = fondoCasa(m) + (m.muros.find((w) => w.ext)?.esp ?? 0) / 2, k = 0.04; es = 'estufa';
      tubo([x, y, alto], [x, y + 0.16, alto], k); tubo([x, y + 0.16, alto], [x, y + 0.22, alto], k + 0.012);
    }
    if (q.tipo === 'calefont') { const { en: [x, y], alto } = q.ducto; es = 'calefont'; tubo([x, y, alto], [x, y + 0.22, alto], 0.05, 'loza'); }
  }
  return l;
}
/** El muro de madera por partes: entero o, con `paso` (V53), lo que sigue después de la entrada al baño y lo que queda sobre ella. */
export const trozosDivisor = ({ rect: [a, b, c, d], base, alto, paso: q }) => (q ? [{ rect: [a, q.a, c, d], z0: base, z1: alto }, { rect: [a, q.de, c, q.a], z0: q.dintel, z1: alto }] : [{ rect: [a, b, c, d], z0: base, z1: alto }]);
/** Baño exterior (`banoAfuera`, V53): se entra por el `paso` del muro de madera a un recodo y la puerta queda adentro, en el tabique, para que no se vea desde la mesa. Este es ese tabique, con la forma de un muro de la casa. */
export const tabiqueBano = ({ banoAfuera: q, bodega }) => (q ? [{ id: 't-bano-afuera', de: [q.rect[0], q.tabique + q.muro / 2], a: [q.rect[2] - q.muro, q.tabique + q.muro / 2], esp: q.muro, alto: q.alto, vanos: [{ tipo: 'puerta', de: q.puerta.de, a: q.puerta.a, dintel: q.puerta.dintel, bisagra: 'a', giro: -1, recinto: q.nombre }] }, ...puertaBodega({ bodega, banoAfuera: q })] : []);
/** Los muros de ese baño: tres de afuera, con la celosía hacia los autos, el tabique y la tapa. `es` dice qué cara es: fibrocemento por fuera, blanco en el baño y la misma madera del muro en el recodo. */
export function piezasBano(m) {
  const q = m.banoAfuera; if (!q) return [];
  const { rect: [a, b, c, d], muro: g, alto, tabique: t, puerta: p, celosia: { de, a: hasta, z: [z0, z1] } } = q, l = [], pieza = (r, bajo, sobre, mat = 'fibro', es = 'muro') => l.push({ r0: r, r1: r, z0: bajo, z1: sobre, mat, tipo: 'bano', es }), S = -m.alturas.losa, k = 0.012, e = c - g;
  pieza([a, b, c, b + g], S, alto); pieza([a, d - g, c, d], S, alto);
  const P = m.bodega?.puerta, corta = (r, u, v, ...o) => { if (!P) return pieza(r, u, v, ...o); const [x0, y0, x1, y1] = r; pieza([x0, y0, x1, P.de], u, v, ...o); pieza([x0, P.a, x1, y1], u, v, ...o); pieza([x0, P.de, x1, P.a], P.dintel, v, ...o); }; // con bodega, la puerta de ella va en este muro
  corta([e, b + g, c, de], S, alto);
  for (const [r, u, v] of [[[e, hasta, c, d - g], S, alto], [[e, de, c, hasta], S, z0], [[e, de, c, hasta], z1, alto]]) pieza(r, u, v);
  for (let i = 0, n = 5; i < n; i++) { const z = z0 + ((i + 0.3) * (z1 - z0)) / n; pieza([e + 0.01, de, c - 0.005, hasta], z, z + 0.014, 'marco', 'celosia'); }
  for (const [r, u, v] of [[[a, t, p.de, t + g], S, alto], [[p.a, t, e, t + g], S, alto], [[p.de, t, p.a, t + g], p.dintel, alto]]) pieza(r, u, v);
  pieza([a, t, e, d - g], alto - 0.06, alto - 0.005, 'blanco', 'tapa');
  pieza([a, b + g, e, d - g], -0.02, -0.008, 'terraza', 'piso');
  pieza([a, b + g, e, b + g + k], 0, alto, 'divisor', 'madera'); corta([e - k, b + g + k, e, t], 0, alto, 'divisor', 'madera'); pieza([p.a, t - k, e - k, t], 0, alto, 'divisor', 'madera'); pieza([a, t - k, p.de, t], 0, alto, 'divisor', 'madera'); pieza([p.de, t - k, p.a, t], p.dintel, alto, 'divisor', 'madera');
  const cielo = alto - 0.06; pieza([a, d - g - k, e, d - g], 0, cielo, 'blanco', 'forro'); pieza([a, t + g, a + k, d - g - k], 0, cielo, 'blanco', 'forro');
  for (const [u, v, x, y] of [[t + g, de, 0, cielo], [hasta, d - g - k, 0, cielo], [de, hasta, 0, z0], [de, hasta, z1, cielo]]) pieza([e - k, u, e, v], x, y, 'blanco', 'forro');
  return l;
}
/** Bodega (`bodega`, V56): sigue al baño exterior por detrás de los autos y comparte su muro; ahí va la puerta, que se abre desde el recodo. */
const puertaBodega = ({ bodega: q, banoAfuera: o }) => (q ? [{ id: 't-bodega', de: [q.rect[0] + q.muro / 2, o.rect[1] + o.muro], a: [q.rect[0] + q.muro / 2, o.tabique], esp: q.muro, alto: q.alto, vanos: [{ tipo: 'puerta', ...q.puerta, bisagra: 'de', giro: 1, recinto: q.nombre }] }] : []);
/** Sus tres muros propios, la tapa, el piso y los sacos de pellet sobre una tarima. */
export function piezasBodega(m) {
  const q = m.bodega; if (!q) return [];
  const { rect: [a0, b, c, d], muro: g, alto, celosia: { de, a: hasta, z: [z0, z1] }, sacos: { rect: [u0, v0, u1, v1], capas } } = q, a = a0 + g, l = [], pieza = (r, bajo, sobre, mat = 'fibro', es = 'muro') => l.push({ r0: r, r1: r, z0: bajo, z1: sobre, mat, tipo: 'bano', es }), S = -m.alturas.losa, y = d - g;
  pieza([a, b, c, b + g], S, alto); pieza([c - g, b + g, c, y], S, alto);
  for (const [x0, x1, u, v] of [[a, de, S, alto], [hasta, c, S, alto], [de, hasta, S, z0], [de, hasta, z1, alto]]) pieza([x0, y, x1, d], u, v);
  for (let i = 0, n = 5; i < n; i++) { const z = z0 + ((i + 0.3) * (z1 - z0)) / n; pieza([de, y + 0.01, hasta, d - 0.005], z, z + 0.014, 'marco', 'celosia'); }
  pieza([a, b + g, c - g, y], alto - 0.06, alto - 0.005, 'fibro', 'tapa'); pieza([a, b + g, c - g, y], S, -0.008, 'bloque', 'firme');
  pieza([u0, v0, u1, v1], 0, 0.1, 'madera', 'tarima');
  const x = (u1 - u0) / 2, w = (v1 - v0) / 2, h = 0.12; for (let k = 0; k < capas; k++) for (const i of [0, 1]) for (const j of [0, 1]) pieza([u0 + i * x + 0.008, v0 + j * w + 0.008, u0 + (i + 1) * x - 0.008, v0 + (j + 1) * w - 0.008], 0.1 + k * h, 0.1 + (k + 1) * h - 0.008, 'textil', 'saco');
  return l;
}
/** Clóset solar (`closetSolar`, V56): encierra el inversor y las baterías entre el muro del baño exterior y el final del muro de madera. `hojas` son sus puertas (`[de, a, bisagra]`), con la forma de un muro de la casa, y `poste` va entre las baterías y el inversor para no tapar ninguno. */
export const puertasCloset = ({ closetSolar: q }) => {
  if (!q) return [];
  const { rect: [, b, c, d], muro: g, dintel, celosia } = q;
  return [{ id: 't-closet-solar', de: [c - g / 2, b], a: [c - g / 2, d - g], esp: g, alto: q.alto, vanos: q.hojas.map(([de, a, bisagra]) => ({ tipo: 'puerta', de, a, dintel, bisagra, giro: 1, celosia, recinto: q.nombre })) }];
};
/** El costado, la tapa y el dintel; con `hojas`, también las puertas cerradas, que en el 3D se dibujan aparte porque se abren. */
export function piezasCloset(m, hojas = true) {
  const q = m.closetSolar; if (!q) return [];
  const { rect: [a, b, c, d], muro: g, alto, dintel, celosia, poste: [p0, p1] } = q, l = [], pieza = (r, z0, z1, mat = 'fibro', es = 'closet') => l.push({ r0: r, r1: r, z0, z1, mat, tipo: 'bano', es });
  pieza([a, d - g, c, d], 0, alto); pieza([a, b, c, d - g], alto - g, alto); pieza([c - g, b, c, d - g], dintel, alto - g); pieza([c - g, p0, c, p1], 0, dintel);
  if (hojas) for (const { de, a: hasta } of puertasCloset(m)[0].vanos) { pieza([c - g, de + 0.005, c, hasta - 0.005], 0.01, dintel, 'fibro', 'hoja'); for (const [z0, z1] of celosia) pieza([c - g, de + 0.09, c + 0.004, hasta - 0.09], z0, z1, 'marco', 'celosia'); }
  return l;
}
/** Todo lo liviano que va bajo el techo de los autos. */
export const piezasLivianas = (m, hojas) => [...piezasBano(m), ...piezasBodega(m), ...piezasCloset(m, hojas)];

/** Dónde se apoya el estanque del cerro (`estanque`, V56): el lugar se corta plano al nivel de su borde de abajo, sin relleno. */
export const plataforma = ({ estanque: { en: [x, y], radier: [lado] } }) => { const k = lado / 2 + 0.25; return [x - k, y - k, x + k, y + k]; };
/** Alto de la base del estanque sobre el piso de la casa. */
export const altoEstanque = (m) => altoTerreno(m, plataforma(m)[3]) - m.alturas.losa + m.estanque.radier[1];

/** Techos del costado, desde la casa hacia afuera: el que se apoya en el muro y, desde la V20, el de los autos que sigue. */
export const techosCostado = (m) => [m.techoAutos, m.techoCochera].filter(Boolean);

/** Lo que tapa por lado el marco y la hoja de una ventana de PVC que se abre (V48). Medida de referencia. */
export const MARCO = 0.105;

/** Dónde se guarda el pellet: mueble propio (V44) o un pedazo de un mesón, `pellet: { de, a, sacos }` (V46). */
export function lugarPellet(m) {
  const b = m.muebles.find((q) => q.tipo === 'bodega'), q = m.muebles.find((x) => x.pellet);
  return b ? b.rect : q && [q.pellet.de, q.rect[1], q.pellet.a, q.rect[3]];
}

/** Lo que queda de un tramo [p, q] al sacarle el hueco [e, f]. */
export const sinHueco = (p, q, e, f) => [[p, Math.min(q, e)], [Math.max(p, f), q]].filter(([x, y]) => y - x > 0.001);
/** Un rectángulo sin el hueco que lleva adentro: hasta cuatro pedazos. */
export const alrededor = ([a, b, c, d], [e, f, g, h]) => [...sinHueco(a, c, e, g).map(([x, y]) => [x, b, y, d]), ...sinHueco(b, d, f, h).map(([x, y]) => [e, x, g, y])];
/** Lucarnas (`lucarnas`, V53): vidrio fijo en el techo. `rect` es el hueco libre y `brocal`, cuánto sube su base sobre la plancha, con la misma caída. `conHuecos` le saca a un rectángulo los que caen adentro y `porFuera` da el contorno del brocal. */
export const conHuecos = (m, r) => (m.lucarnas ?? []).filter(({ rect: q }) => q[0] > r[0] && q[1] > r[1] && q[2] < r[2] && q[3] < r[3]).reduce((l, { rect: q }) => l.flatMap((p) => (q[0] >= p[0] && q[1] >= p[1] && q[2] <= p[2] && q[3] <= p[3] ? alrededor(p, q) : [p])), [r]);
export const porFuera = ({ rect: [a, b, c, d] }, k = 0.05) => [a - k, b - k, c + k, d + k];
/** Paños de vidrio de un techo: todo, o lo que rodea al paño `abierto` sobre el fuego (V45) y llega hasta la `plancha` de los autos (V47). */
export function vidriosDe({ rect: [a, b, borde, d], abierto, plancha, lamina }) {
  const c = plancha ? plancha[0] : borde;
  if (!abierto) return [[a, b, c, d]];
  if (lamina) return [[a, abierto[3], c, d]];
  return alrededor([a, b, c, d], abierto);
}

/** Alto a la vista de cada tabla de siding, en metros: la de 19 cm menos lo que tapa la de arriba (0,58 m² útiles en 3,66 m, ficha de Volcan). */
export const SIDING = 0.158;
/** Con techo de policarbonato (`lamina`, V52), lo que queda a los dos lados del fuego va de zinc acanalado: el policarbonato se ablanda con el calor. */
export const franjasDe = ({ rect: [a, b], abierto, plancha, lamina }) => (lamina && abierto ? [[a, b, abierto[0], abierto[3]], [abierto[2], b, plancha[0], abierto[3]]] : []);
/** Costaneras bajo el policarbonato: a lo ancho y cada 65 cm como máximo, que es lo que pide el fabricante para 0,5 mm. */
export const costanerasDe = ({ rect: [a, , , d], plancha, lamina, caida, abierto }) => { if (!lamina) return []; if (caida === 'y') { const p = abierto[3], n = Math.ceil((d - p) / 0.65); return Array.from({ length: n + 1 }, (_, i) => p + ((d - p) * i) / n); } const n = Math.ceil((plancha[0] - a) / 0.65); return Array.from({ length: n + 1 }, (_, i) => a + ((plancha[0] - a) * i) / n); };

/** Techo de vidrio del patio, desde el borde de la casa: con pendiente positiva baja hacia el frente (V12); con negativa sube, como el techo (V13). */
export const altoPatio = ({ rect, alto, pendiente }, y) => alto - pendiente * (y - rect[1]);
/** Líneas de apoyo de un techo de vidrio: corren según su caída y se reparten parejas en el otro sentido. */
export const perfiles = ({ rect: [a, b, c, d], modulos, lineas }, caida = 'y') => { if (lineas) return lineas; const [p, q] = caida === 'y' ? [a, c] : [b, d]; return Array.from({ length: modulos + 1 }, (_, i) => p + ((q - p) * i) / modulos); };

/**
 * Alto del terreno respecto del suelo de la casa. Plano hacia el frente; detrás sube como cerro.
 * Mientras la casa no tenga lugar en una parcela, la pendiente es la de la 32 en el plano de venta (24 m en 100 m).
 */
export function altoTerreno(m, y, x) {
  const { pendiente = 0.24, inicio = -1.6, curva = 3, corte, piso = 0 } = m.terreno ?? {}; // `piso`: cuánto sube la casa sobre el plano del frente
  const d = Math.max(0, inicio - y), h = pendiente * (d < curva ? (d * d) / (2 * curva) : d - curva / 2) - piso;
  // Donde la casa entra en el cerro, el terreno se corta: plano hasta 1 m de lo construido y después un talud. Sin `x` se pide el terreno natural.
  let queda = h && corte && x !== undefined ? Math.min(h, Math.max(0, aLaObra(m, x, y) - 1) * corte) : h;
  if (m.estanque && x !== undefined) { const [a, b, c, e] = plataforma(m); if (x > a && x < c && y > b && y < e) queda = Math.min(queda, altoTerreno(m, e)); }
  return piso && x !== undefined ? Math.max(queda, ...m.exterior.filter((e) => ['autos', 'acceso'].includes(e.tipo)).map((e) => relleno(e, x, y))) : queda;
}
/** Cuánto baja una zona de afuera en rampa (`baja`, en metros, de atrás hacia el frente) hasta la línea `y`. */
export const desnivel = ({ rect: [, b, , d], baja = 0 }, y) => (baja ? -baja * Math.min(1, Math.max(0, (y - b) / (d - b))) : 0);
/** Tierra que se pone bajo los autos y su rampa cuando la casa va en alto: 30 cm parejos alrededor y después un talud de 45°. */
const relleno = (e, x, y) => { const [a, b, c, d] = e.rect; return desnivel(e, y) - Math.max(0, Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d)) - 0.3); };

/** Con el piso más alto que el claro (`terreno.piso`): el sobrecimiento que cierra ese alto, metido 2 cm para que el agua del muro gotee afuera, y las gradas de la terraza al pasto. */
export function piezasPiso(m) {
  const l = [], base = -m.alturas.losa, pieza = (es, r, z0, z1, mat) => l.push({ r0: r, r1: r, z0, z1, mat, tipo: 'piso', es });
  if (!m.terreno?.piso) return l;
  const G = 0.15, hondo = base - m.terreno.piso - 0.2;
  for (const { rect: [a, b, c, d] } of m.cuerpos) { const [x0, y0, x1, y1] = [a - 0.08, b - 0.08, c + 0.08, d + 0.08]; for (const r of [[x0, y1 - G, x1, y1], [x0, y0, x1, y0 + G], [x0, y0 + G, x0 + G, y1 - G], [x1 - G, y0 + G, x1, y1 - G]]) pieza('cimiento', r, hondo, base, 'bloque'); }
  for (const { rect: [a, , c, d] } of m.exterior.filter((e) => e.tipo === 'terraza')) pieza('cimiento', [a, d - G, c, d], hondo, base, 'bloque');
  if (m.escalera) {
    const { rect: [a, b, c, d], peldanos: n } = m.escalera, suelo = altoTerreno(m, d) + base, alto = (-0.02 - suelo) / n, paso = (d - b) / (n - 1);
    for (let i = 0; i < n - 1; i++) pieza('grada', [a, b + i * paso, c, b + (i + 1) * paso], suelo - 0.2, -0.02 - alto * (i + 1), 'patio');
  }
  return l;
}
/** ¿El árbol sigue en pie con la casa hecha? Desde que llevan `destino` (V50) manda eso; antes, los que topaban con la obra (`choca`) no iban. */
export const seQueda = (a) => (a.destino ? a.destino === 'se queda' : !a.choca);
/** Metros desde un punto hasta lo construido más cercano: la casa, la terraza o los autos. */
export const aLaObra = (m, x, y) => Math.min(...[...m.cuerpos, ...m.exterior, ...(m.gas ? [m.gas.gabinete] : [])].map(({ rect: [a, b, c, d] }) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d))));

/** Dónde va cada mata de la fila frente a la casa (`plantas`). */
export const plantasDe = ({ plantas: { x: [a, b], y, cada } }) => { const n = Math.round((b - a) / cada); return Array.from({ length: n + 1 }, (_, i) => [a + ((b - a) * i) / n, y]); };
/** ¿Hay pasto en ese punto? Va en uno o más paños, porque la huella de los autos lo parte. */
export const enPasto = (m, x, y) => !!m.pasto?.panos.some((b) => dentroDe(b, x, y));
/** Metros cuadrados de pasto, sin la piscina ni su borde. */
export const areaPasto = (m) => m.pasto.panos.reduce((s, b) => s + areaDe(b), 0) - (m.piscina ? (m.piscina.rect[2] - m.piscina.rect[0] + 2 * m.piscina.borde) * (m.piscina.rect[3] - m.piscina.rect[1] + 2 * m.piscina.borde) : 0);
/** Metros cuadrados de un polígono. */
export const areaDe = (pol) => Math.abs(pol.reduce((s, [a, b], i) => { const [c, d] = pol[(i + 1) % pol.length]; return s + a * d - b * c; }, 0)) / 2;
/** ¿El punto está dentro del polígono? */
export const dentroDe = (pol, x, y) => pol.reduce((s, [a, b], i) => { const [c, d] = pol[(i + 1) % pol.length]; return (b > y) !== (d > y) && x < ((c - a) * (y - b)) / (d - b) + a ? !s : s; }, false);

/** Largo (hacia los autos) y fondo (hacia el frente) de la casa, entre ejes. */
export const largoCasa = (m) => Math.max(...m.huella.map((p) => p[0]));
export const fondoCasa = (m) => Math.max(...m.huella.map((p) => p[1]));

export const horizontal = (w) => w.de[1] === w.a[1];

/** Muro con sus medidas a lo largo: `fijo` es la coordenada del eje y [ini, fin] su extensión. */
export function tramo(w) {
  const h = horizontal(w);
  const fijo = h ? w.de[1] : w.de[0];
  const [p, q] = h ? [w.de[0], w.a[0]] : [w.de[1], w.a[1]];
  // Los muros exteriores se alargan medio espesor para cerrar las esquinas.
  const x = w.ext ? w.esp / 2 : 0;
  return { h, fijo, ini: Math.min(p, q) - x, fin: Math.max(p, q) + x, esp: w.esp };
}

/** Alto del muro en un punto del plano. Los exteriores llegan al techo; los tabiques, al cielo, salvo los que dan a un recinto con cielo inclinado. Con un número en `alto`, llega hasta ahí. */
export const altoMuro = (m, w, y) => (typeof w.alto === 'number' ? w.alto : w.ext || w.alto === 'techo' ? altoTecho(m, y) - m.alturas.espesorTecho : m.alturas.cielo);

/** Cielo raso inclinado (V25): sigue la pendiente del techo por debajo de las vigas, que quedan ocultas. `bajo` es lo que baja desde la cara de abajo del techo. */
export const altoCieloRaso = (m, y) => altoTecho(m, y) - m.alturas.espesorTecho - m.cieloRaso.bajo;
/** ¿La pieza lleva luces de techo sueltas? Sí con cielo plano, y también si sigue el techo sin cielo raso (el pasillo con lucarna). */
export const conPlafon = (m, r) => !m.cieloInclinado?.includes(r.id) || !!(m.cieloRaso && !m.cieloRaso.recintos.includes(r.id));
/** Alto del cielo de una pieza en `y`. */
export const altoCielo = (m, r, y) => (!m.cieloInclinado?.includes(r?.id) ? m.alturas.cielo : m.cieloRaso?.recintos.includes(r.id) ? altoCieloRaso(m, y) : altoTecho(m, y) - m.alturas.espesorTecho);
const rectsRaso = (m) => m.recintos.filter((r) => m.cieloRaso?.recintos.includes(r.id)).flatMap((r) => r.rects);
/** Una viga queda oculta si parte dentro de un recinto con cielo raso. */
export const vigaOculta = (m, [x, y0]) => rectsRaso(m).some(([a, b, c, d]) => x > a && x < c && y0 + 0.05 > b && y0 + 0.05 < d);

/** Viga de fierro que sostiene a medio camino las vigas largas (`vigas.apoyo`): va a ras de ellas, bajo el techo, y se apoya en dos postes dentro de los muros. */
export function vigaApoyo(m) {
  const q = m.vigas?.apoyo; if (!q) return null;
  const z1 = Math.min(altoTecho(m, q.y - q.ala / 2), altoTecho(m, q.y + q.ala / 2)) - m.alturas.espesorTecho;
  return { ...q, z0: z1 - q.alto, z1, largo: q.x[1] - q.x[0] };
}

/**
 * Estructura de acero (V57): marcos, viga principal, maestra, dintel, amarres y vigas de techo (`costaneras`). De cada una, su `rect` en planta, hacia dónde corre (`eje`),
 * su `alto` y lo que `baja` su cara de arriba desde la cubierta. Los pilares van en `estructura.pilares` como `[x, y, perfil]`.
 */
export function acero(m) {
  const e = m.estructura; if (!e) return [];
  const P = e.perfiles, sobre = P[e.costaneras.perfil].alto + e.plancha, orilla = m.muros.find((w) => w.ext).esp / 2;
  const pieza = (id, perfil, [a, b], [c, d], baja) => { const k = P[perfil].ancho / 2, x = Math.abs(d - b) < 1e-9; return { id, perfil, eje: x ? 'x' : 'y', rect: x ? [a, b - k, c, b + k] : [a - k, b, a + k, d], alto: P[perfil].alto, ancho: 2 * k, largo: Math.hypot(c - a, d - b), baja }; };
  return [...e.vigas.map((v) => pieza(v.id, v.perfil, v.de, v.a, sobre + (v.id === 'dintel' ? P['IPE 240'].alto : 0))), ...e.costaneras.y.map((y, i) => pieza('techo', e.costaneras.perfil, [e.costaneras.desde?.[i] ?? -orilla, y], [largoCasa(m) + orilla, y], e.plancha))]; // `desde` (V59): solo sobre el living
}
/** Las vigas de cualquier versión, de madera (hasta la V56) o de acero, con la misma forma. */
export const vigasDe = (m) => (m.vigas ? m.vigas.tramos.map(([x, y0, y1]) => ({ id: 'madera', eje: 'y', rect: [x - m.vigas.ancho / 2, y0, x + m.vigas.ancho / 2, y1], alto: m.vigas.alto, ancho: m.vigas.ancho, largo: y1 - y0, baja: m.alturas.espesorTecho })) : acero(m));
/** Cara de abajo de una viga en `y`. */
export const bajoViga = (m, v, y) => altoTecho(m, y) - v.baja - v.alto;
/** ¿No se ve desde ninguna pieza? Va dentro de un muro o sobre el cielo, en todo su largo. */
export function aceroOculto(m, v) {
  const [a, b, c, d] = v.rect, muros = m.muros.map((w) => { const t = tramo(w), k = t.esp / 2 + 1e-6; return { alto: w.alto, r: t.h ? [t.ini - k, t.fijo - k, t.fin + k, t.fijo + k] : [t.fijo - k, t.ini - k, t.fijo + k, t.fin + k] }; }), en = ([e, f, g, h], x, y) => x > e && x < g && y > f && y < h;
  for (let i = 0; i <= 200; i++) for (const lado of [0, 1]) {
    const f = i / 200, [x, y] = v.eje === 'x' ? [a + (c - a) * f, lado ? d : b] : [lado ? c : a, b + (d - b) * f];
    if (muros.some((w) => typeof w.alto !== 'number' && en(w.r, x, y))) continue;
    const r = m.recintos.find((q) => q.rects.some((k) => en(k, x, y))); if (r && bajoViga(m, v, y) < altoCielo(m, r, y) - 1e-6) return false;
  }
  return true;
}

/** Hasta dónde sube un pilar `[x, y, perfil, 'techo'?]`: al marco o, con `'techo'` (V58), a la viga de techo misma. */
export const altoPilar = (m, [, y, , hasta]) => { const { perfiles: P, costaneras: k, plancha } = m.estructura; return altoTecho(m, y) - (P[k.perfil].alto + plancha + (hasta ? 0 : P['200x100x4'].alto)); };
/** Kilos por metro de la barra lisa de las cruces. La de 25 es la de una pulgada. */
export const BARRA = { 16: 1.58, 19: 2.23, 22: 2.98, 25: 3.98 };
/** Las cruces de fierro: de cada una su diámetro `d`, si va en el `techo` (V58) y sus dos barras de punta a punta. El último dato de cada una es el diámetro: sin él, 16 mm. */
export function tirantes(m) {
  const e = m.estructura, z = (y) => altoPilar(m, [0, y]), bajoCubierta = (y) => altoPilar(m, [0, y, '', 'techo']) - 0.01;
  return [...e.cruces.map(([[a, b], [c, d], mm = 16]) => ({ d: mm, techo: false, largo: Math.hypot(c - a, d - b, z((b + d) / 2)), barras: [[[a, b, 0], [c, d, z(d)]], [[a, b, z(b)], [c, d, 0]]] })),
    ...(e.crucesTecho ?? []).map(([a, b, c, d, mm = 16]) => ({ d: mm, techo: true, largo: Math.hypot(c - a, d - b, bajoCubierta(d) - bajoCubierta(b)), barras: [[[a, b, bajoCubierta(b)], [c, d, bajoCubierta(d)]], [[a, d, bajoCubierta(d)], [c, b, bajoCubierta(b)]]] }))];
}
/** Los rectángulos que forman una viga: uno si es tubo; si es doble T, sus dos alas y el alma. */
export function cuerpoViga({ rect: r, eje, perfil, baja, alto }) {
  if (!perfil.startsWith('IPE')) return [{ r, baja, alto }];
  const [a, b, c, d] = r, ala = 0.01, x = (a + c) / 2, y = (b + d) / 2, alma = eje === 'x' ? [a, y - 0.004, c, y + 0.004] : [x - 0.004, b, x + 0.004, d];
  return [{ r, baja, alto: ala }, { r: alma, baja: baja + ala, alto: alto - 2 * ala }, { r, baja: baja + alto - ala, alto: ala }];
}
/**
 * El fierro del techo de los autos, pieza por pieza (`techoAutos.acero`, V58), con la misma forma que `acero(m)`: `baja` se mide desde la cubierta de ese techo.
 * Los pilares van aparte, con `z0` y `z1`, y los dos apoyos en la casa (`enLaCasa`) son una placa que sale del pilar de ella y pasa la separación.
 */
export function aceroAutos(m) {
  const T = m.techoAutos, k = T?.acero; if (!k) return { vigas: [], pilares: [], apoyos: [] };
  const P = m.estructura.perfiles, [a, b, c, d] = T.rect, v = 0.02, cae = Math.hypot(1, T.pendiente), [e, , f, h] = T.abierto, [ba] = T.borde, [y0] = T.apoyos;
  const viga = (id, perfil, [x, y, x1, y1], baja) => { const eje = x1 - x > y1 - y ? 'x' : 'y'; return { id, perfil, eje, rect: [x, y, x1, y1], alto: P[perfil].alto, baja, largo: eje === 'x' ? x1 - x : (y1 - y) * cae }; };
  const vigas = [viga('orilla', k.borde, [a, d - ba, c, d], v), viga('orilla', k.borde, [a, y0 - ba / 2, c, y0 + ba / 2], T.perfil[1]), viga('entre', k.transversal, [e, h, f, h + T.perfil[0]], v)];
  for (const x of T.lineas) { const fuerte = T.fuertes.en.includes(x), q = (fuerte ? T.fuertes : T).perfil[0] / 2; vigas.push(viga(fuerte ? 'fuerte' : 'entre', fuerte ? k.fuerte : k.transversal, [x - q, x > e + 0.1 && x < f - 0.1 ? h : b, x + q, d - ba], v)); }
  // Costaneras: bajo el policarbonato, donde lo pide su fabricante; bajo la plancha, `bajoPlancha`. En el frente las dos se apoyan en la viga de orilla.
  const [p] = T.plancha, [primera] = T.bajoPlancha, q = P[k.costanera].ancho / 2;
  for (const [x, y, x1] of [...costanerasDe(T).slice(0, -1).map((y) => [a, y, p]), [a, primera, e], [f, primera, p], ...T.bajoPlancha.map((y) => [p, y, c])]) vigas.push(viga('costanera', k.costanera, [x, y - q, x1, y + q], v));
  return { vigas, pilares: T.pilares.map((r) => ({ perfil: k.pilar, rect: r, z0: -m.alturas.losa, z1: altoAutos(T, r[0], r[1]) - v })),
    apoyos: T.enLaCasa.map(([x, y], i) => { const w = vigas[i ? 0 : 1], [, q, , s] = w.rect, z = altoAutos(T, a, q) - w.baja - w.alto; return { rect: [x + 0.05, q, a + 0.12, s], z0: z - 0.015, z1: z, en: [x, y] }; }) };
}
/** Alto de la cara de abajo de las vigas del techo de los autos en un punto: de ahí cuelgan las luces. */
export const bajoAutos = (t, x, y) => altoAutos(t, x, y) - (t.fuertes?.en.some((q) => Math.abs(q - x) < 0.1) ? t.fuertes : t).perfil[1];

/**
 * Guardapolvos (V53): `[{ rect, l, puerta? }]`, donde el piso de una pieza topa con un muro. Los baños no llevan: su cerámica baja hasta el piso.
 * Tampoco detrás de los clósets ni de los muebles de cocina. En una puerta escondida sigue por la cara a ras del muro, pegado a la hoja (`puerta`, el vano).
 */
export function guardapolvos(m) {
  if (!m.interior?.guardapolvo) return [];
  const [g] = m.interior.guardapolvo, en = ([a, b, c, d], x, y) => x > a && x < c && y > b && y < d, PILASTRA = 0.07, l = [];
  const piezas = m.recintos.filter((r) => !m.interior.lisos.includes(r.id)).flatMap((r) => r.rects), fijos = m.muebles.filter((q) => q.obra || q.tipo === 'meson').map((q) => q.rect);
  const muros = m.muros.filter((w) => !w.base).map((w) => { const t = tramo(w), k = t.esp / 2; return { t, rect: t.h ? [t.ini, t.fijo - k, t.fin, t.fijo + k] : [t.fijo - k, t.ini, t.fijo + k, t.fin], vanos: w.vanos.filter((v) => v.tipo !== 'ventana').map((v) => ({ v, de: v.de - (v.oculta ? 0 : PILASTRA), a: v.a + (v.oculta ? 0 : PILASTRA) })) }; });
  const libre = (x, y) => piezas.some((r) => en(r, x, y)) && !muros.some((w) => en(w.rect, x, y)), marcas = (i) => [...new Set([...piezas, ...fijos, ...muros.map((w) => w.rect)].flatMap((r) => [r[i], r[i + 2]]).concat(muros.filter((w) => w.t.h === !i).flatMap((w) => w.vanos.flatMap((q) => [q.de, q.a]))).map((x) => +x.toFixed(4)))].sort((p, q) => p - q);
  for (const enX of [true, false]) { // los bordes que corren a lo largo de x y los que corren a lo largo de y
    const largo = marcas(enX ? 0 : 1), P = (u, f) => (enX ? [u, f] : [f, u]);
    for (const f of marcas(enX ? 1 : 0)) for (const s of [1, -1]) { // `s`: hacia dónde queda la pieza
      let antes = null;
      for (let i = 1; i < largo.length; i++) {
        const [p, q] = [largo[i - 1], largo[i]], u = (p + q) / 2, borde = libre(...P(u, f + s * 0.002)) && !libre(...P(u, f - s * 0.002)) && !fijos.some((r) => en(r, ...P(u, f + s * 0.1)));
        const vano = borde && muros.filter((w) => w.t.h === enX && Math.abs(f - w.t.fijo - (s * w.t.esp) / 2) < 0.001).flatMap((w) => w.vanos).find((x) => u > x.de && u < x.a)?.v, puerta = vano?.oculta && vano.cara === s ? vano : undefined;
        if (!borde || (vano && !puerta)) { antes = null; continue; }
        if (antes && antes.puerta === puerta) antes.a = q; else l.push(antes = { enX, f, s, de: p, a: q, puerta });
      }
    }
  }
  return l.map(({ enX, f, s, de, a, puerta }) => {
    const P = (u, k) => (enX ? [u, f + s * k] : [f + s * k, u]), sale = (u) => (!puerta && libre(...P(u, 0.002)) && libre(...P(u, -0.002)) ? g : 0), u0 = de + (puerta ? 0.004 : -sale(de - 0.002)), u1 = a + (puerta ? -0.004 : sale(a + 0.002)), [k0, k1] = [Math.min(f, f + s * g), Math.max(f, f + s * g)]; // en una esquina que sobresale, los dos tramos se cruzan
    return { rect: enX ? [u0, k0, u1, k1] : [k0, u0, k1, u1], l: a - de, ...(puerta ? { puerta } : {}) };
  });
}
/** Borde de arriba de un vano: recto, o inclinado si trae `dintelA` (el alto en su extremo `a`). */
export const altoVano = (v, l) => v.dintel + ((v.dintelA ?? v.dintel) - v.dintel) * ((l - v.de) / (v.a - v.de));
/** Ventana alta: queda sobre las otras y no se ve en el corte de la planta. */
export const esAlta = (v) => (v.ante ?? 0) >= 1.9;

/** Techo en tres cuerpos que comparten el mismo plano inclinado. */
export function techos(m) {
  const mitad = 0.1 + m.alturas.alero;
  return m.cuerpos.map(({ id, rect: [a, b, c, d], bordes }) => ({
    id,
    rect: [
      a - (bordes.includes('O') ? mitad : 0), b - (bordes.includes('N') ? mitad : 0),
      c + (bordes.includes('E') ? mitad : 0), d + (bordes.includes('S') ? mitad : 0),
    ],
  }));
}

/** Cada mueble como cajas simples [x0,y0,z0,x1,y1,z1] con su material. */
export function cajas(q) {
  const [a, b, c, d] = q.rect;
  const piso = q.piso ?? 0; // lo de afuera se apoya más abajo que el piso de la casa
  const caja = (x0, y0, z0, x1, y1, z1, mat) => ({ x0, y0, z0: z0 + piso, x1, y1, z1: z1 + piso, mat });
  const borde = (lado, g, z0, z1, mat) => ({
    N: caja(a, b, z0, c, b + g, z1, mat), S: caja(a, d - g, z0, c, d, z1, mat),
    O: caja(a, b, z0, a + g, d, z1, mat), E: caja(c - g, b, z0, c, d, z1, mat),
  })[lado];
  switch (q.tipo) {
    case 'cama': {
      const largoX = q.espalda === 'O' || q.espalda === 'E';
      const ancho = largoX ? d - b : c - a;
      const n = q.plazas === 2 ? 2 : 1;
      const almohadas = Array.from({ length: n }, (_, i) => {
        const w = ancho / n, u0 = i * w + 0.07, u1 = (i + 1) * w - 0.07;
        return largoX
          ? q.espalda === 'E' ? caja(c - 0.40, b + u0, 0.53, c - 0.08, b + u1, 0.63, 'textil') : caja(a + 0.08, b + u0, 0.53, a + 0.40, b + u1, 0.63, 'textil')
          : caja(a + u0, b + 0.08, 0.53, a + u1, b + 0.40, 0.63, 'textil');
      });
      return [caja(a, b, 0, c, d, 0.36, 'madera'), caja(a, b, 0.36, c, d, 0.53, 'textil'), borde(q.espalda, 0.05, 0, 1, 'madera'), ...almohadas];
    }
    case 'divan': { // cama de una plaza con el respaldo a lo largo: de día es sofá
      const x = q.espalda === 'N' || q.espalda === 'S', n = 3, w = (x ? c - a : d - b) / n;
      return [caja(a, b, 0, c, d, 0.3, 'madera'), caja(a, b, 0.3, c, d, 0.48, 'textil'), borde(q.espalda, 0.05, 0, 0.85, 'madera'), ...Array.from({ length: n }, (_, i) => {
        const [u, v] = [i * w + 0.03, (i + 1) * w - 0.03], [p, s] = { N: [b + 0.05, b + 0.2], S: [d - 0.2, d - 0.05], O: [a + 0.05, a + 0.2], E: [c - 0.2, c - 0.05] }[q.espalda];
        return x ? caja(a + u, p, 0.48, a + v, s, 0.84, 'textil') : caja(p, b + u, 0.48, s, b + v, 0.84, 'textil');
      })];
    }
    case 'piano': return [borde(q.espalda, 0.38, 0, 1.22, 'madera'), caja(a, b, 0.56, c, d, 0.76, 'madera')]; // de muro: la caja atrás y el teclado hacia uno
    case 'banqueta': return [caja(a, b, 0.42, c, d, 0.5, 'tapiz'), ...[[a, b], [c - 0.04, b], [a, d - 0.04], [c - 0.04, d - 0.04]].map(([x, y]) => caja(x, y, 0, x + 0.04, y + 0.04, 0.42, 'madera'))];
    case 'estanteria': return [caja(a, b, q.base, c, d, q.alto, 'madera')]; // con libros, sobre el escritorio
    case 'guitarra': return [caja(a, b, 0.12, c, d, 0.62, 'madera'), caja((a + c) / 2 - 0.03, (b + d) / 2 - 0.03, 0.62, (a + c) / 2 + 0.03, (b + d) / 2 + 0.03, 1.12, 'madera')]; // en su atril
    case 'closet': return [q.obra ? caja(a, b, 0, c, d, q.alto, 'blanco') : caja(a, b, 0, c, d, 2.3, 'madera')]; // `obra`: entre muros y hasta el cielo
    case 'velador': return [caja(a, b, 0, c, d, 0.5, 'madera')];
    case 'repisa': return [caja(a, b, 0, c, d, 0.56, 'loza')]; // a la altura del borde de la tina
    case 'juguetero': return [caja(a, b, 0, c, d, 0.75, 'madera')]; // repisa baja, al alcance de Alicia
    case 'alfombra': return [caja(a, b, 0, c, d, 0.012, 'tapiz')];
    case 'recibidor': return [caja(a, b, 0, c, d, 0.85, 'madera')];
    case 'perchero': return [1.62, 1.06].map((z) => borde(q.espalda, 0.025, z, z + 0.12, 'madera')); // el de abajo, a la altura de Alicia
    case 'despensa': return [caja(a, b, 0, c, d, 2.1, 'madera')];
    case 'meson': case 'isla': return [caja(a, b, 0, c, d, 0.86, 'madera'), caja(a, b, 0.86, c, d, 0.9, 'piedra')];
    case 'vanitorio': return [caja(a, b, 0, c, d, 0.8, 'madera'), caja(a, b, 0.8, c, d, 0.85, 'loza')];
    case 'ducha': return [caja(a, b, 0, c, d, 0.03, 'loza'), ...(q.puerta ? [borde(q.puerta, 0.02, 0.03, 2, 'vidrio')] : [])]; // `puerta`: el lado que cierra con vidrio
    case 'tina': return [caja(a, b, 0, c, d, 0.14, 'loza'), ...['N', 'S', 'O', 'E'].map((l) => borde(l, 0.08, 0.14, 0.56, 'loza'))];
    case 'wc': return [caja(a, b, 0, c, d, 0.42, 'loza'), borde(q.espalda, 0.17, 0.42, 0.8, 'loza')];
    case 'aereo': return [caja(a, b, q.base, c, d, q.alto, 'madera')]; // mueble de cocina colgado del muro
    case 'refrigerador': return [caja(a, b, 0.03, c, d, 1.8, 'loza')];
    case 'lavaplatos': return [caja(a, b, 0.9, c, d, 0.91, 'loza')];
    case 'encimera': return [caja(a, b, 0.9, c, d, 0.915, 'oscuro')];
    case 'calefont': { const { en: [x], alto } = q.ducto, y = (b + d) / 2, k = 0.05; return [caja(a, b, q.base, c, d, q.alto, 'loza'), caja(x - k, y - k, q.alto, x + k, y + k, alto + k, 'loza'), caja(x - k, b - 0.15, alto - k, x + k, y - k, alto + k, 'loza')]; } // colgado; bota por el muro
    case 'bodega': return [caja(a, b, 0.08, c, d, q.alto - 0.03, 'madera'), caja(a, b - 0.02, q.alto - 0.03, c + 0.03, d + 0.02, q.alto, 'oscuro')]; // para el pellet, separada del piso
    case 'lavadora': return [caja(a, b, 0, c, d, 0.85, 'loza')];
    case 'torre': return [caja(a, b, 0, c, d, 0.85, 'loza'), caja(a, b, 0.87, c, d, 1.72, 'loza')]; // secadora sobre lavadora
    case 'lavamanos': return [caja(a, b, 0.7, c, d, 0.85, 'loza')]; // chico, colgado del muro
    case 'congelador': return [caja(a, b, 0, c, d, q.bajo ? 0.85 : 1.75, 'loza')]; // `bajo`: cabe bajo un mesón
    case 'lavavajillas': return [caja(a, b, 0, c, d, 0.85, 'loza')]; // bajo el mesón
    case 'tv': { const [z0, z1] = q.z ?? [0.95, 1.65]; return [caja(a, b, z0, c, d, z1, 'oscuro')]; }
    case 'estufa': { // a pellet: el ducto sube por detrás, delgado por dentro y con camisa sobre el techo; con `muro` (V44) sube por dentro hasta `alto` y ahí cruza el muro (`piezasAfuera` pone lo que asoma)
      if (q.ducto.muro) { const { en: [x, y], alto } = q.ducto, k = 0.04, tubo = q.ducto.color ?? 'oscuro'; return [caja(a, b, 0.02, c, d, q.alto, 'oscuro'), caja(x - k, d, 0.16, x + k, y - k, 0.24, tubo), caja(x - k, y - k, 0.12, x + k, y + k, alto + k, tubo), caja(x - k, y + k, alto - k, x + k, y + 0.14, alto + k, tubo)]; }
      const { en: [x, y], alto } = q.ducto, tubo = (r, z0, z1) => caja(x - r, y - r, z0, x + r, y + r, z1, 'oscuro');
      return [caja(a, b, 0.02, c, d, q.alto, 'oscuro'), tubo(0.04, 0.16, alto - 0.5), tubo(0.065, alto - 0.5, alto - 0.12), tubo(0.11, alto - 0.08, alto)];
    }
    case 'escritorio': return [caja(a, b, 0.71, c, d, 0.75, 'madera'), caja(a, b, 0, a + 0.04, d, 0.71, 'madera'), caja(c - 0.04, b, 0, c, d, 0.71, 'madera'), ...(q.cajoneras ?? []).map(([u, v]) => (c - a > d - b ? caja(u, b, 0, v, d - 0.03, 0.71, 'madera') : caja(a, u, 0, c - 0.03, v, 0.71, 'madera')))]; // `cajoneras`: de dónde a dónde, a lo largo
    case 'banca': return [caja(a, b, 0, c, d, 0.45, 'madera'), borde(q.espalda, 0.03, 1.6, 1.75, 'madera')]; // con percheros arriba
    case 'mesa': {
      const p = 0.07, g = 0.08, h = (q.alto ?? 0.75) - 0.04; // `alto`: la mesa de centro de la terraza (V61)
      const patas = [[a + g, b + g], [c - g - p, b + g], [a + g, d - g - p], [c - g - p, d - g - p]];
      return [caja(a, b, h, c, d, h + 0.04, 'madera'), ...patas.map(([x, y]) => caja(x, y, 0, x + p, y + p, h, 'madera'))];
    }
    case 'silla': {
      const p = 0.035;
      const patas = [[a, b], [c - p, b], [a, d - p], [c - p, d - p]];
      return [caja(a, b, 0.42, c, d, 0.46, 'madera'), borde(q.espalda, 0.035, 0.46, 0.84, 'madera'), ...patas.map(([x, y]) => caja(x, y, 0, x + p, y + p, 0.42, 'madera'))];
    }
    case 'sofa': return [caja(a, b, 0, c, d, 0.42, 'tapiz'), borde(q.espalda, 0.2, 0.42, 0.8, 'tapiz')];
    case 'parrilla': {
      const p = 0.05, m = (b + d) / 2;
      const patas = [[a + 0.12, b + 0.06], [a + 0.12, d - 0.06 - p], [c - 0.12 - p, b + 0.06], [c - 0.12 - p, d - 0.06 - p]];
      return [caja(a + 0.08, b, 0.66, c - 0.08, d, 0.9, 'oscuro'), caja(a + 0.12, b + 0.04, 0.9, c - 0.12, d - 0.04, 1.14, 'oscuro'), caja(a, m - 0.15, 0.84, a + 0.08, m + 0.15, 0.88, 'madera'),
        ...patas.map(([x, y]) => caja(x, y, 0.08, x + p, y + p, 0.66, 'oscuro')), ...[b, d - 0.05].map((y) => caja(c - 0.24, y, 0, c - 0.06, y + 0.05, 0.18, 'piedra'))];
    }
    case 'auto': return [caja(a, b, 0.2, c, d, 0.85, 'auto'), caja(a + 0.12, b + 1, 0.85, c - 0.12, d - 0.7, 1.45, 'autoVidrio')];
    default: return [caja(a, b, 0, c, d, 0.5, 'madera')];
  }
}

/** Intervalos de un corte que caen dentro de la casa (entre caras exteriores), con el muro cortado en cada borde. */
function interiores(m, eje, pos) {
  const out = [];
  for (const { rect: [a, b, c, d], bordes } of m.cuerpos) {
    const e = 0.1;
    const r = [a - (bordes.includes('O') ? e : 0), b - (bordes.includes('N') ? e : 0), c + (bordes.includes('E') ? e : 0), d + (bordes.includes('S') ? e : 0)];
    const [p0, p1, l0, l1] = eje === 'x' ? [r[0], r[2], r[1], r[3]] : [r[1], r[3], r[0], r[2]];
    if (pos > p0 && pos < p1) out.push([l0, l1]);
  }
  out.sort((p, q) => p[0] - q[0]);
  return out.reduce((s, [l0, l1]) => {
    const u = s[s.length - 1];
    if (u && l0 <= u[1] + 1e-6) u[1] = Math.max(u[1], l1); else s.push([l0, l1]);
    return s;
  }, []);
}

/** Tramos de cielo que cruza un corte: plano, o inclinado en los recintos de `cieloInclinado`. */
function tramosCielo(m, { eje, pos }, dentro) {
  const inc = m.recintos.filter((r) => m.cieloInclinado?.includes(r.id)).flatMap((r) => r.rects.map((q) => [...q, !!m.cieloRaso?.recintos.includes(r.id)]))
    .map(([a, b, c, d, raso]) => (eje === 'x' ? [a, c, b, d, raso] : [b, d, a, c, raso])).filter(([p0, p1]) => pos >= p0 && pos <= p1)
    .map(([, , l0, l1, raso]) => [l0, l1, raso]).sort((p, q) => p[0] - q[0])
    .reduce((s, [l0, l1, raso]) => { const u = s[s.length - 1]; if (u && l0 <= u[1] + 0.01) u[1] = Math.max(u[1], l1); else s.push([l0, l1, raso]); return s; }, []);
  const out = [], tabique = 0.12;
  for (const [ini, fin] of dentro) {
    let l = ini + 0.2;
    for (const [l0, l1, raso] of inc.filter(([p, q]) => q > ini && p < fin)) {
      if (l0 - tabique > l + 0.05) out.push({ l0: l, l1: l0 - tabique, inclinado: false });
      out.push({ l0, l1, inclinado: true, raso });
      l = l1 + tabique;
    }
    if (fin - 0.2 > l + 0.05) out.push({ l0: l, l1: fin - 0.2, inclinado: false });
  }
  return out;
}

/**
 * Proyecta la casa desde un plano vertical. Con el plano fuera de la casa es una fachada; dentro, un corte.
 * vista = { eje: 'x'|'y', pos, hacia: 1|-1, recorte?: [ini, fin] }
 * Devuelve piezas en orden de pintado (lejos → cerca), en coordenadas (u, z): u crece a la derecha de quien mira.
 */
export function proyectar(m, vista) {
  const { eje, pos, hacia, recorte } = vista;
  const su = eje === 'y' ? -hacia : hacia;
  const { cielo, espesorTecho: et, losa } = m.alturas;
  const U = (l) => su * l;
  const lejos = [];
  const cortado = [];
  const P = (pts) => pts.map(([l, z]) => [U(l), z]);
  const rectP = (l0, l1, z0, z1) => P([[l0, z0], [l1, z0], [l1, z1], [l0, z1]]);
  const hondo = (c) => hacia * (c - pos);
  const dentro = interiores(m, eje, pos);

  for (const w of m.muros) {
    const t = tramo(w), base = w.base ?? 0;
    const alto = (l) => altoMuro(m, w, t.h ? t.fijo : l);
    // ¿El muro corre de lado a lado de la vista (se ve de frente) o hacia el fondo (se ve de canto)?
    const deFrente = eje === 'y' ? t.h : !t.h;
    if (deFrente) {
      const f = hondo(t.fijo);
      const enPlano = Math.abs(t.fijo - pos) < t.esp / 2;
      if (f <= 0 && !enPlano) continue;
      const afuera = w.ext && ((w.ext === 'N' || w.ext === 'O') ? hacia > 0 : hacia < 0);
      const pieza = {
        clase: enPlano ? 'cortado' : afuera ? 'fachada' : w.ext ? 'muro-int' : 'tabique',
        // Cuenta la cara que se ve: así tapa la punta de los muros que llegan hasta él.
        hondo: f - t.esp / 2 - 0.01, muro: w.id,
        pts: P([[t.ini, base], [t.fin, base], [t.fin, alto(t.fin)], [t.ini, alto(t.ini)]]),
        vanos: w.vanos.map((v) => ({ ...v, pts: P([[v.de, v.ante ?? 0], [v.a, v.ante ?? 0], [v.a, altoVano(v, v.a)], [v.de, v.dintel]]) })),
      };
      (enPlano ? cortado : lejos).push(pieza);
      if (afuera && !enPlano) for (const [l, z0, z1] of juntasPiel(m, w)) lejos.push({ clase: 'junta-piel', hondo: pieza.hondo - 0.001, linea: P([[l, z0], [l, z1]]) }); // uniones del siding (V60)
    } else {
      const cruza = pos > t.ini && pos < t.fin;
      if (cruza) {
        const l0 = t.fijo - t.esp / 2, l1 = t.fijo + t.esp / 2;
        const top = (l) => altoMuro(m, w, eje === 'y' ? pos : l);
        const vs = w.vanos.filter((o) => pos > o.de && pos < o.a).sort((p, q) => (p.ante ?? 0) - (q.ante ?? 0));
        const trozo = (z0, cumbre) => cortado.push({ clase: 'cortado', muro: w.id, pts: P([[l0, z0], [l1, z0], [l1, cumbre(l1)], [l0, cumbre(l0)]]) });
        let z = base;
        for (const v of vs) {
          const z1 = altoVano(v, pos);
          if ((v.ante ?? 0) > z) trozo(z, () => v.ante);
          if (v.tipo !== 'paso') cortado.push({ clase: v.tipo === 'ventana' ? 'vidrio-cortado' : 'hoja-cortada', linea: P([[t.fijo, v.ante ?? 0], [t.fijo, z1]]) });
          z = z1;
        }
        trozo(z, top);
      } else {
        const cerca = Math.min(hondo(t.ini), hondo(t.fin));
        if (cerca <= 0) continue;
        const punta = hondo(t.ini) < hondo(t.fin) ? t.ini : t.fin;
        const top = (l) => altoMuro(m, w, eje === 'y' ? punta : l);
        const l0 = t.fijo - t.esp / 2, l1 = t.fijo + t.esp / 2;
        lejos.push({ clase: w.ext ? 'canto-ext' : 'canto', hondo: cerca, muro: w.id, pts: P([[l0, base], [l1, base], [l1, top(l1)], [l0, top(l0)]]) });
      }
    }
  }

  for (const q of m.muebles) {
    if (q.tipo === 'auto' || q.tipo === 'parrilla') continue; // se mueven: solo van en la planta y el 3D
    for (const c of cajas(q)) {
      const [p0, p1, l0, l1] = eje === 'x' ? [c.x0, c.x1, c.y0, c.y1] : [c.y0, c.y1, c.x0, c.x1];
      const cerca = Math.min(hondo(p0), hondo(p1)), fondo = Math.max(hondo(p0), hondo(p1));
      if (fondo <= 0) continue;
      const pieza = { clase: 'mueble', mat: c.mat, tipo: q.tipo, hondo: Math.max(cerca, 0), pts: rectP(l0, l1, c.z0, c.z1) };
      if (cerca < 0) cortado.push({ ...pieza, clase: 'mueble cortado-mueble' }); else lejos.push(pieza);
    }
  }

  // Con el piso en alto se ven el canto de la terraza y lo que la sostiene; mirando desde el cerro, el suelo lo tapa.
  const enAlto = m.terreno?.piso && !(eje === 'y' && hacia > 0 && altoTerreno(m, pos) > -0.05);
  if (m.terreno?.piso) for (const e of m.exterior) {
    const { rect: [a, b, c, d] } = e, [q0, q1, l0, l1] = eje === 'x' ? [a, c, b, d] : [b, d, a, c], cerca = Math.min(hondo(q0), hondo(q1)), z = (l) => desnivel(e, eje === 'x' ? l : pos) - 0.02;
    if (Math.max(hondo(q0), hondo(q1)) <= 0) continue;
    if (cerca < 0) cortado.push({ clase: 'losa-cortada', pts: P([[l0, z(l0) - losa + 0.02], [l1, z(l1) - losa + 0.02], [l1, z(l1)], [l0, z(l0)]]) });
    else if (e.tipo === 'terraza' && enAlto) lejos.push({ clase: 'zocalo', hondo: cerca, pts: rectP(l0, l1, -losa, -0.02) });
  }
  for (const { r0, r1, z0, z1, mat, tipo = 'quincho' } of [...(m.quincho ? partesQuincho(m.quincho) : []), ...piezasAfuera(m), ...piezasPiel(m), ...piezasLivianas(m), ...piezasPiso(m).filter((q) => enAlto || q.z0 > -0.03)]) {
    const [i, j, k, l] = eje === 'x' ? [0, 2, 1, 3] : [1, 3, 0, 2], cerca = Math.min(hondo(r0[i]), hondo(r0[j])), fondo = Math.max(hondo(r0[i]), hondo(r0[j]));
    if (fondo <= 0) continue;
    const pieza = { clase: 'mueble', mat, tipo, hondo: Math.max(cerca, 0), pts: P([[r0[k], z0], [r0[l], z0], [r1[l], z1], [r1[k], z1]]) };
    if (cerca < 0) cortado.push({ ...pieza, clase: 'mueble cortado-mueble' }); else lejos.push(pieza);
  }

  // Vigas a la vista: corren de y0 a y1 pegadas bajo el techo.
  if (m.vigas) for (const [x, y0, y1] of m.vigas.tramos) {
    const bajo = (y) => altoTecho(m, y) - et, x0 = x - m.vigas.ancho / 2, x1 = x + m.vigas.ancho / 2, g = m.vigas.alto;
    const [p0, p1] = eje === 'x' ? [x0, x1] : [y0, y1];
    const cerca = Math.min(hondo(p0), hondo(p1)), fondo = Math.max(hondo(p0), hondo(p1));
    if (fondo <= 0 || (cerca >= 0 && vigaOculta(m, [x, y0]))) continue;
    const y = cerca < 0 ? pos : hacia > 0 ? y0 : y1;
    const pts = eje === 'x' ? P([[y0, bajo(y0) - g], [y1, bajo(y1) - g], [y1, bajo(y1)], [y0, bajo(y0)]]) : rectP(x0, x1, bajo(y) - g, bajo(y));
    if (cerca < 0) cortado.push({ clase: 'viga-cortada', pts }); else lejos.push({ clase: 'viga', hondo: cerca, pts });
  }

  const dobleT = (y, a, z0, z1, e, n) => P([[y - a, z0], [y + a, z0], [y + a, z0 + e], [y + n, z0 + e], [y + n, z1 - e], [y + a, z1 - e], [y + a, z1], [y - a, z1], [y - a, z1 - e], [y - n, z1 - e], [y - n, z0 + e], [y - a, z0 + e]]);
  const fe = vigaApoyo(m);
  if (fe && eje === 'x' && pos > fe.x[0] && pos < fe.x[1]) { // el perfil doble T, cortado
    cortado.push({ clase: 'fierro-cortado', pts: dobleT(fe.y, fe.ala / 2, fe.z0, fe.z1, 0.011, 0.005) });
  }
  for (const v of acero(m).filter((q) => q.id !== 'techo')) { // V57: ocultas, así que solo salen donde el corte las cruza. Las vigas de techo caben en su grosor
    const [a, b, c, d] = v.rect, [p0, p1, l0, l1] = eje === 'x' ? [a, c, b, d] : [b, d, a, c]; if (pos <= p0 || pos >= p1) continue;
    const z = (l) => bajoViga(m, v, eje === 'x' ? l : pos);
    if (v.eje === eje && v.perfil.startsWith('IPE')) { const k = (l0 + l1) / 2; cortado.push({ clase: 'fierro-cortado', pts: dobleT(k, v.ancho / 2, z(k), z(k) + v.alto, 0.0098, 0.0031) }); }
    else cortado.push({ clase: 'fierro-cortado', pts: P([[l0, z(l0)], [l1, z(l1)], [l1, z(l1) + v.alto], [l0, z(l0) + v.alto]]) });
  }

  const H = (y) => altoTecho(m, y);
  const huecos = (m.lucarnas ?? []).filter(({ rect: [a, b, c, d] }) => (eje === 'x' ? pos > a && pos < c : pos > b && pos < d)); // lucarnas que cruza el corte
  const partido = (l0, l1) => huecos.reduce((l, { rect: [a, b, c, d] }) => l.flatMap(([p, q]) => (eje === 'x' ? sinHueco(p, q, b, d) : sinHueco(p, q, a, c))), [[l0, l1]]);
  for (const { rect: [a, b, c, d] } of techos(m)) {
    if (eje === 'x') {
      const cerca = Math.min(hondo(a), hondo(c)), fondo = Math.max(hondo(a), hondo(c));
      const banda = (p, q) => P([[p, H(p) - et], [q, H(q) - et], [q, H(q)], [p, H(p)]]);
      if (cerca < 0 && fondo > 0) for (const [p, q] of partido(b, d)) cortado.push({ clase: 'techo-cortado', pts: banda(p, q) });
      else if (cerca >= 0) lejos.push({ clase: 'techo-borde', hondo: cerca, pts: banda(b, d) });
    } else {
      const corta = pos > b && pos < d;
      if (Math.max(hondo(b), hondo(d)) <= 0) continue;
      const yCerca = corta ? pos : hacia > 0 ? b : d;
      const yLejos = hacia > 0 ? d : b;
      const z = H(yCerca);
      // Si el techo sube hacia el fondo se ve su cubierta; si baja, solo el borde.
      if (H(yLejos) > z) lejos.push({ clase: 'cubierta', hondo: Math.max(hondo(yCerca), 0), pts: rectP(a, c, z, H(yLejos)) });
      for (const [p, q] of corta ? partido(a, c) : [[a, c]]) (corta ? cortado : lejos).push({ clase: corta ? 'techo-cortado' : 'techo-borde', hondo: hondo(yCerca), pts: rectP(p, q, z - et, z) });
    }
  }
  // Lucarnas: cortadas se ve el pozo hasta el vidrio; enteras, su base sobre el techo. Desde el lado alto las tapa el propio techo.
  const pozos = [];
  for (const q of m.lucarnas ?? []) {
    const [a, b, c, d] = q.rect, [A, B, C, D] = porFuera(q), s = q.brocal, [p0, p1] = eje === 'x' ? [A, C] : [B, D], cerca = Math.min(hondo(p0), hondo(p1));
    const banda = (p, r, z0, z1) => (eje === 'x' ? P([[p, H(p) + z0], [r, H(r) + z0], [r, H(r) + z1], [p, H(p) + z1]]) : rectP(p, r, H(pos) + z0, H(pos) + z1));
    if (huecos.includes(q)) {
      const [l0, l1, L0, L1] = eje === 'x' ? [b, d, B, D] : [a, c, A, C], z = (l) => H(eje === 'x' ? l : pos) + s;
      pozos.push({ clase: 'aire', pts: banda(l0, l1, -et, s) });
      cortado.push({ clase: 'techo-cortado', pts: banda(L0, l0, 0, s) }, { clase: 'techo-cortado', pts: banda(l1, L1, 0, s) }, { clase: 'vidrio-cortado', linea: P([[L0, z(L0)], [L1, z(L1)]]) });
    } else if (cerca >= 0 && eje === 'x') lejos.push({ clase: 'techo-borde', hondo: cerca, pts: banda(B, D, 0, s) });
    else if (cerca >= 0 && hacia * m.alturas.pendiente < 0) { // justo delante de la cubierta, que se pinta a ras del borde del techo
      const h = Math.max(0, Math.min(...techos(m).map((t) => hondo(t.rect[hacia > 0 ? 1 : 3])))) - 0.005;
      lejos.push({ clase: 'techo-borde', hondo: h, pts: rectP(A, C, H(hacia > 0 ? B : D), H(hacia > 0 ? D : B) + s) }, { clase: 'vidrio-techo', hondo: h - 0.001, pts: rectP(a, c, H(hacia > 0 ? b : d) + s, H(hacia > 0 ? d : b) + s) });
    }
  }

  /**
   * Techo de vidrio: caída `s` (en y el del patio, en x el de los autos), perfiles a lo largo de ella y una viga en el borde de afuera.
   * De lado se ve el perfil inclinado; de frente, el vidrio entre su borde alto y su borde bajo.
   */
  const vidriado = (t, caida, H) => {
    const { rect: [a, b, c, d], perfil: [pa, pg] } = t, [ba, alto] = t.borde, bg = alto + (t.acero ? 0.02 : 0), [s0, s1, k0, k1] = caida === 'y' ? [b, d, a, c] : [a, c, b, d]; // la viga va bajo la plancha
    const [p0, p1] = eje === caida ? [s0, s1] : [k0, k1];
    const cerca = Math.min(hondo(p0), hondo(p1)), fondo = Math.max(hondo(p0), hondo(p1)), corta = cerca < 0;
    if (fondo <= 0) return;
    const h = Math.max(cerca, 0) + 0.01, lado = caida === 'y' && t.plancha; // la plancha va al lado y no al final
    if (eje !== caida) {
      lejos.push({ clase: 'perfil', hondo: h, pts: P([[s0, H(s0) - pg], [s1, H(s1) - pg], [s1, H(s1)], [s0, H(s0)]]) });
      (corta ? cortado : lejos).push({ clase: corta ? 'techo-cortado' : 'perfil', hondo: h, pts: rectP(s1 - ba, s1, H(s1) - bg, H(s1)) });
      const o = t.abierto && [t.abierto[caida === 'x' ? 0 : 1], t.abierto[caida === 'x' ? 2 : 3], t.abierto[caida === 'x' ? 1 : 0], t.abierto[caida === 'x' ? 3 : 2]];
      const sv = lado ? (pos > lado[0] ? s0 : s1) : t.plancha ? t.plancha[0] : s1; // hasta dónde llega el vidrio
      if (corta && sv > s0) for (const [u, v] of o && pos > o[2] && pos < o[3] ? sinHueco(s0, sv, o[0], o[1]) : [[s0, sv]]) cortado.push({ clase: 'vidrio-cortado', linea: P([[u, H(u)], [v, H(v)]]) });
      if (corta && t.plancha && sv < s1) cortado.push({ clase: 'techo-cortado', pts: P([[sv, H(sv) - 0.03], [s1, H(s1) - 0.03], [s1, H(s1)], [sv, H(sv)]]) });
      return;
    }
    const cercano = corta ? pos : hacia > 0 ? s0 : s1, lejano = hacia > 0 ? s1 : s0, z = Math.min(H(cercano), H(lejano)), zl = Math.max(H(cercano), H(lejano));
    const barra = (x) => { const q = (t.fuertes?.en.includes(x) ? t.fuertes.perfil[0] : pa) / 2; return [Math.max(k0, x - q), Math.min(k1, x + q)]; };
    lejos.push({ clase: t.lamina ? 'vidrio-techo lamina' : 'vidrio-techo', hondo: h, pts: rectP(k0, lado ? lado[0] : k1, z, zl) });
    if (lado) lejos.push({ clase: 'cubierta', hondo: h, pts: rectP(lado[0], k1, z, zl) });
    for (const x of perfiles(t, caida)) lejos.push({ clase: 'perfil', hondo: h, pts: rectP(...barra(x), z, zl) });
    const chapa = !lado && t.plancha && pos > t.plancha[0]; if (chapa && hacia < 0) lejos.push({ clase: 'cubierta', hondo: h, pts: rectP(k0, k1, H(cercano), H(t.plancha[0])) });
    if (corta) {
      const o = t.abierto && [t.abierto[caida === 'x' ? 0 : 1], t.abierto[caida === 'x' ? 2 : 3], t.abierto[caida === 'x' ? 1 : 0], t.abierto[caida === 'x' ? 3 : 2]];
      const kv = lado ? lado[0] : k1; if (lado) cortado.push({ clase: 'techo-cortado', pts: rectP(kv, k1, H(pos) - 0.03, H(pos)) });
      for (const [u, v] of o && pos > o[0] && pos < o[1] ? sinHueco(k0, kv, o[2], o[3]) : [[k0, kv]]) cortado.push(chapa ? { clase: 'techo-cortado', pts: rectP(u, v, H(pos) - 0.03, H(pos)) } : { clase: 'vidrio-cortado', linea: P([[u, H(pos)], [v, H(pos)]]) });
      for (const x of perfiles(t, caida)) cortado.push({ clase: 'techo-cortado', pts: rectP(...barra(x), H(pos) - pg, H(pos)) });
    }
    if (hondo(s1) > 0) lejos.push({ clase: 'perfil', hondo: hondo(s1), pts: rectP(k0, k1, H(s1) - bg, H(s1)) });
  };
  /** Vigas que sostienen un techo largo a medio camino (`apoyos`) y sus paneles solares. */
  const sobreTecho = (t, H, caida) => {
    const { rect: [a, b, c, d], perfil: [, pg], borde: [ba, bg] } = t, [p0, p1] = eje === 'x' ? [a, c] : [b, d], [k0, k1] = caida === 'y' ? [a, c] : [b, d];
    if (Math.max(hondo(p0), hondo(p1)) <= 0) return;
    const h = Math.max(Math.min(hondo(p0), hondo(p1)), 0);
    for (const x of t.apoyos ?? []) {
      const z = H(x) - pg;
      if (eje !== caida) lejos.push({ clase: 'perfil', hondo: h, pts: rectP(x - ba / 2, x + ba / 2, z - bg, z) });
      else if (hondo(x) > 0) lejos.push({ clase: 'perfil', hondo: hondo(x), pts: rectP(k0, k1, z - bg, z) });
    }
    for (const q of paneles(t)) {
      const s = t.paneles.sobre, e = s + t.paneles.espesor, [x0, y0, x1, y1] = caida === 'y' ? [q[1], q[0], q[3], q[2]] : q; // x, a lo largo de la caída
      if (eje !== caida) lejos.push({ clase: 'panel-solar', hondo: h, pts: P([[x0, H(x0) + s], [x1, H(x1) + s], [x1, H(x1) + e], [x0, H(x0) + e]]) });
      else if (Math.max(hondo(x0), hondo(x1)) > 0) { const [z0, z1] = [H(x0), H(x1)].sort((q, r) => q - r), tapa = caida === 'y' && hacia < 0 ? H(Math.min(p1, pos)) : 0; if (z1 + e > tapa) lejos.push({ clase: 'panel-solar', hondo: h, pts: rectP(y0, y1, Math.max(z0 + s, tapa), z1 + e) }); } // desde el frente solo asoman sobre el borde alto
    }
  };

  if (m.techoPatio) {
    const t = m.techoPatio, d = t.rect[3], H = (y) => altoPatio(t, y);
    vidriado(t, 'y', H);
    for (const [e, f, i, j] of t.pilares) {
      const [q0, q1, l0, l1] = eje === 'x' ? [e, i, f, j] : [f, j, e, i], hp = Math.min(hondo(q0), hondo(q1));
      if (hp > 0) lejos.push({ clase: 'perfil', hondo: hp, pts: rectP(l0, l1, -losa, H(d) - t.borde[1]) });
    }
  }

  /** Techo opaco aparte de la casa, con caída en `caida`: de lado se ve inclinado; de frente, su borde y la cubierta si sube hacia el fondo. */
  const opaco = (t, caida, H) => {
    const { rect: [a, b, c, d], espesor: g } = t, [s0, s1, k0, k1] = caida === 'y' ? [b, d, a, c] : [a, c, b, d];
    const [p0, p1] = eje === caida ? [s0, s1] : [k0, k1];
    const cerca = Math.min(hondo(p0), hondo(p1)), fondo = Math.max(hondo(p0), hondo(p1)), corta = cerca < 0;
    if (fondo <= 0) return;
    const en = corta ? cortado : lejos, clase = corta ? 'techo-cortado' : 'techo-borde';
    if (eje !== caida) return en.push({ clase, hondo: cerca, pts: P([[s0, H(s0) - g], [s1, H(s1) - g], [s1, H(s1)], [s0, H(s0)]]) });
    const s = corta ? pos : hacia > 0 ? s0 : s1, z = H(s), zf = H(hacia > 0 ? s1 : s0);
    if (zf > z) lejos.push({ clase: 'cubierta', hondo: Math.max(cerca, 0), pts: rectP(k0, k1, z, zf) });
    en.push({ clase, hondo: cerca, pts: rectP(k0, k1, z - g, z) });
  };
  const postes = (t, caida, H) => {
    for (const [e, f, h, i] of t.pilares) {
      const [q0, q1, l0, l1] = eje === 'x' ? [e, h, f, i] : [f, i, e, h];
      const hp = Math.min(hondo(q0), hondo(q1)), top = (l) => H(eje === caida ? (q0 + q1) / 2 : l) - t.espesor;
      if (hp > 0) lejos.push({ clase: 'pilar', hondo: hp, pts: P([[l0, -losa], [l1, -losa], [l1, top(l1)], [l0, top(l0)]]) });
    }
  };

  for (const t of techosCostado(m)) {
    const caida = t.caida ?? 'x', H = (s) => altoAutos(t, s, s);
    (t.modulos ? vidriado : opaco)(t, caida, H);
    postes(t, caida, H);
    if (t.modulos) sobreTecho(t, H, caida);
  }
  if (m.techoTerraza) { const H = (y) => altoPatio(m.techoTerraza, y); opaco(m.techoTerraza, 'y', H); postes(m.techoTerraza, 'y', H); }

  for (const { rect: [a, b, c, d], alto } of m.pantallas ?? []) {
    const [q0, q1, l0, l1] = eje === 'x' ? [a, c, b, d] : [b, d, a, c], cerca = Math.min(hondo(q0), hondo(q1));
    if (Math.max(hondo(q0), hondo(q1)) <= 0) continue;
    const pts = rectP(l0, l1, 0, alto);
    if (cerca < 0) cortado.push({ clase: 'cortado', pts }); else lejos.push({ clase: l1 - l0 > 0.5 ? 'pantalla' : 'perfil', hondo: cerca, pts });
  }
  for (const { en, radio, alto } of m.arbustos ?? []) {
    const [c, l] = eje === 'x' ? en : [en[1], en[0]], medio = (alto + losa) / 2;
    // Con la casa de por medio no se ve.
    const tapado = m.cuerpos.some(({ rect: q }) => { const [p0, p1, l0, l1] = eje === 'x' ? [q[0], q[2], q[1], q[3]] : [q[1], q[3], q[0], q[2]]; return l > l0 && l < l1 && Math.min(hondo(p0), hondo(p1)) > 0 && hondo((p0 + p1) / 2) < hondo(c); });
    if (hondo(c) > 0 && !tapado) lejos.push({ clase: 'mata', hondo: hondo(c), pts: P(Array.from({ length: 20 }, (_, i) => { const g = (i * Math.PI) / 10, r = (v) => Math.sign(v) * Math.abs(v) ** 0.6; return [l + radio * r(Math.cos(g)), medio * (1 + r(Math.sin(g))) - losa]; })) });
  }

  // Muro que separa la terraza de los autos.
  if (m.divisor) for (const { rect: [a, b, c, d], z0: base, z1: alto } of trozosDivisor(m.divisor)) {
    const [q0, q1, l0, l1] = eje === 'x' ? [a, c, b, d] : [b, d, a, c], cerca = Math.min(hondo(q0), hondo(q1));
    if (Math.max(hondo(q0), hondo(q1)) > 0) (cerca < 0 ? cortado : lejos).push({ clase: cerca < 0 ? 'viga-cortada' : m.divisor.fibro && eje === 'x' && hacia < 0 ? 'fibro' : 'divisor', hondo: cerca, pts: rectP(l0, l1, base, alto) });
  }

  // Cielo raso visto hacia el bosque: baja al alejarse. Va por franjas, para que cada cosa tape lo que tiene detrás.
  if (m.cieloRaso && eje === 'y' && hacia < 0) for (const [a, b, c, d] of rectsRaso(m)) for (let y = b, paso = 0.2; y < Math.min(d, pos) - 1e-6; y += paso) {
    const y1 = Math.min(y + paso, d, pos);
    lejos.push({ clase: 'cielo-raso', hondo: pos - (y + y1) / 2, pts: rectP(a, c, altoCieloRaso(m, y), altoCieloRaso(m, y1) + 0.01) });
  }

  // La piscina va bajo el suelo del claro: solo se ve en los cortes que pasan por ella.
  if (m.piscina) {
    const { rect: [a, b, c, d], hondo: h, muro: g, agua } = m.piscina, [q0, q1, l0, l1] = eje === 'x' ? [a, c, b, d] : [b, d, a, c], z = altoTerreno(m, d) - losa;
    if (dentro.length && pos > q0 && pos < q1) cortado.push(
      { clase: 'losa-cortada', fuera: true, pts: P([[l0 - g, z], [l0 - g, z - h - g], [l1 + g, z - h - g], [l1 + g, z], [l1, z], [l1, z - h], [l0, z - h], [l0, z]]) },
      { clase: 'agua', fuera: true, pts: rectP(l0, l1, z - h, z - agua) });
  }

  const rangoZ = (l) => altoTecho(m, eje === 'x' ? l : pos) - et;
  const cielos = tramosCielo(m, vista, dentro);
  const entretecho = cielos.filter((c) => !c.inclinado).map(({ l0, l1 }) => ({ clase: 'entretecho', pts: P([[l0, cielo], [l1, cielo], [l1, rangoZ(l1)], [l0, rangoZ(l0)]]) }));
  for (const { l0, l1, raso } of cielos) if (raso) { const z = (l) => altoCieloRaso(m, eje === 'x' ? l : pos); entretecho.push({ clase: 'entretecho', pts: P([[l0, z(l0)], [l1, z(l1)], [l1, rangoZ(l1)], [l0, rangoZ(l0)]]) }); }
  // Focos embutidos: su borde, a ras del cielo. Mirando al frente el cielo sube y no se ven.
  // Solo los focos de las piezas que cruza el corte: los de otra quedan detrás de un muro.
  const cruzado = ([x, y]) => m.recintos.some((r) => m.cieloRaso.recintos.includes(r.id) && r.rects.some(([a, b, c, d]) => x > a && x < c && y > b && y < d) && r.rects.some(([a, b, c, d]) => (eje === 'x' ? pos > a && pos < c : pos > b && pos < d)));
  if (cielos.some((c) => c.raso)) for (const [x, y] of m.cieloRaso.focos.filter(cruzado)) {
    const [p, l] = eje === 'x' ? [x, y] : [y, x], z = altoCieloRaso(m, y);
    if (hondo(p) >= 0 && (eje === 'x' || hacia < 0) && cielos.some((c) => c.raso && l > c.l0 && l < c.l1)) entretecho.push({ clase: 'foco', pts: rectP(l - 0.06, l + 0.06, z - 0.02, z + 0.03) });
  }
  const losas = dentro.map(([l0, l1]) => ({ clase: 'losa-cortada', pts: rectP(l0, l1, -losa, 0) }));
  const fondoInterior = dentro.map(([l0, l1]) => ({ clase: 'aire', pts: rectP(l0, l1, 0, cielo) }));
  for (const { l0, l1, inclinado } of cielos) if (inclinado) fondoInterior.push({ clase: 'aire', pts: P([[l0, 0], [l1, 0], [l1, rangoZ(l1)], [l0, rangoZ(l0)]]) });

  // A igual profundidad, los muros van antes que lo que se apoya en ellos.
  const orden = { cubierta: 0, 'techo-borde': 1 };
  lejos.sort((p, q) => q.hondo - p.hondo || (orden[p.clase] ?? 2) - (orden[q.clase] ?? 2));
  const plintos = [];
  if (!dentro.length) {
    for (const { rect: [a, b, c, d] } of techos({ ...m, alturas: { ...m.alturas, alero: 0 } })) {
      const [l0, l1, p0, p1] = eje === 'x' ? [b, d, a, c] : [a, c, b, d];
      if (Math.max(hondo(p0), hondo(p1)) > 0) plintos.push({ clase: 'zocalo', pts: rectP(l0, l1, -losa, 0) });
    }
  }
  const piezas = [...fondoInterior, ...pozos, ...plintos, ...lejos, ...entretecho, ...losas, ...cortado];
  const lim = recorte ? recorte.map(U).sort((p, q) => p - q) : null;
  return { piezas, dentro: dentro.map(([p, q]) => [U(p), U(q)].sort((x, y) => x - y)), limites: lim, U, su, cielos: cielos.map((c) => { const [p, q] = [U(c.l0), U(c.l1)].sort((x, y) => x - y); return { p, q, inclinado: c.inclinado, raso: c.raso }; }) };
}

/** Nombre de los recintos que atraviesa un corte, con su centro y largo útil. */
export function recintosDelCorte(m, { eje, pos }) {
  const out = [];
  for (const r of m.recintos) {
    const tramos = [];
    for (const [a, b, c, d] of r.rects) {
      const [p0, p1, l0, l1] = eje === 'x' ? [a, c, b, d] : [b, d, a, c];
      if (pos >= p0 && pos <= p1) tramos.push([l0, l1]);
    }
    if (tramos.length) out.push({ id: r.id, nombre: r.nombre, ini: Math.min(...tramos.map((t) => t[0])), fin: Math.max(...tramos.map((t) => t[1])) });
  }
  return out.sort((p, q) => p.ini - q.ini);
}

/** Caras a las que se pega la huincha al medir: solo las de muros, vanos y muebles que estén junto al punto. */
export function guias(m, [x, y], cerca = 0.4) {
  const xs = [], ys = [];
  const junto = (a, b, c, d) => x > a - cerca && x < c + cerca && y > b - cerca && y < d + cerca;
  for (const w of m.muros) {
    if (w.base) continue;
    const t = tramo(w), f0 = t.fijo - t.esp / 2, f1 = t.fijo + t.esp / 2;
    if (!(t.h ? junto(t.ini, f0, t.fin, f1) : junto(f0, t.ini, f1, t.fin))) continue;
    (t.h ? ys : xs).push(f0, f1);
    (t.h ? xs : ys).push(t.ini, t.fin, ...w.vanos.flatMap((v) => [v.de, v.a]));
  }
  for (const { rect: [a, b, c, d] } of [...m.muebles, m.quincho, m.piscina, ...(m.divisor ? trozosDivisor(m.divisor).slice(0, 1) : []), m.banoAfuera, m.gas?.gabinete, m.gas?.calefont].filter(Boolean)) if (junto(a, b, c, d)) { xs.push(a, c); ys.push(b, d); }
  return { xs, ys };
}

/* ---------- La piel con sus encuentros (V60) ----------
   `piel` fija el reparto del siding para que las hiladas calcen con antepechos y dinteles: `hiladas` tablas entre `desde` y `hasta`, y el arranque `bajo` hiladas más abajo, tapando el canto de la losa.
   `forro` es la lata (o madera) que viste el fondo de cada vano, del vidrio hacia afuera; con `sale`, además un marco que asoma del muro. */
/** Alto a la vista de cada tabla en esta versión. */
export const vistaDe = (m) => (m.piel ? (m.piel.hasta - m.piel.desde) / m.piel.hiladas : SIDING);
/** Donde parte la primera hilada, bajo el piso terminado. */
export const arranquePiel = (m) => (m.piel ? m.piel.desde - (Math.round(m.piel.desde / vistaDe(m)) + (m.piel.bajo ?? 1)) * vistaDe(m) : 0);
const caraDe = (w) => { const t = tramo(w), q = w.ext === 'N' || w.ext === 'O' ? -1 : 1; return { t, q, cara: t.fijo + (q * t.esp) / 2 }; };
/** Rectángulo en planta de algo pegado a un muro: de `l0` a `l1` a lo largo y de `a` a `b` medido desde el eje del muro hacia afuera. */
const enMuro = (w, l0, l1, a, b) => { const { t, q } = caraDe(w), [u, v] = [t.fijo + q * a, t.fijo + q * b].sort((x, y) => x - y); return t.h ? [l0, u, l1, v] : [u, l0, v, l1]; };
/** Uniones verticales del siding de un muro: `[l, z0, z1]`. Tabla de 3,66 m cortada a `largo` (múltiplo de los listones), trabada a tercios; ninguna unión a menos de `libre` del borde de un vano. */
export function juntasPiel(m, w) {
  if (!m.piel || !w.ext) return [];
  const { largo = 3.6, traba = 3, libre = 0.4 } = m.piel, v = vistaDe(m), z00 = arranquePiel(m), { t } = caraDe(w), l = [];
  const cumbre = Math.max(altoMuro(m, w, t.h ? t.fijo : t.ini), altoMuro(m, w, t.h ? t.fijo : t.fin));
  for (let i = 0, z = z00; z < cumbre - 0.01; i++, z += v) {
    const medio = z + v / 2, corta = w.vanos.filter((o) => o.tipo !== 'paso' && medio > (o.ante ?? 0) && medio < Math.max(o.dintel, altoVano(o, o.a)));
    const liston = largo / Math.round(largo / 0.4), puestas = [];
    for (let u0 = t.ini + ((i % traba) * largo) / traba; u0 < t.fin - 0.3; u0 += largo) {
      let u = u0; if (u < t.ini + 0.3) continue;
      // Cerca de un vano la unión se corre al listón que sigue hacia afuera; dentro del vano no hace falta, porque ahí la tabla ya se corta.
      const o = corta.find((q) => u > q.de - libre && u < q.a + libre);
      if (o) { if (u >= o.de && u <= o.a) continue; const k = (x) => (x - t.ini) / liston; u = u < o.de ? t.ini + Math.floor(k(o.de - libre) + 1e-9) * liston : t.ini + Math.ceil(k(o.a + libre) - 1e-9) * liston; }
      if (u < t.ini + 0.3 || u > t.fin - 0.3 || corta.some((q) => u > q.de - libre + 1e-9 && u < q.a + libre - 1e-9) || puestas.some((x) => Math.abs(x - u) < 1e-6)) continue;
      const tope = altoMuro(m, w, t.h ? t.fijo : u); if (z >= tope - 0.01) continue;
      puestas.push(u); l.push([u, z, Math.min(z + v, tope)]);
    }
    // Si entre dos cortes (unión, vano o esquina) queda un tramo más largo que la tabla, se parte en el último listón que alcanza.
    const bordes = [t.ini, t.fin, ...puestas, ...corta.flatMap((q) => [q.de, q.a])].sort((x, y) => x - y);
    const hay = (u) => altoMuro(m, w, t.h ? t.fijo : u) > z + 0.01; // en un muro de costado, las hiladas de arriba existen solo donde el muro es más alto
    for (let k = 1; k < bordes.length; k++) {
      let a = bordes[k - 1], b = bordes[k]; if (corta.some((q) => (a + b) / 2 > q.de && (a + b) / 2 < q.a)) continue;
      while (!hay(a) && a < b) a += 0.05; while (!hay(b) && b > a) b -= 0.05;
      while (b - a > 3.66) { const u = t.ini + Math.floor((a + largo - t.ini) / liston + 1e-9) * liston; if (u <= a + 0.3 || !hay(u)) break; l.push([u, z, Math.min(z + v, altoMuro(m, w, t.h ? t.fijo : u))]); a = u; }
    }
  }
  return l;
}
/** Tablas de siding de un muro, cortando en uniones y vanos: `{ tablas, piezas, metros }`. Una pieza es un tramo corrido de una hilada. */
export function despiece(m, w) {
  const v = vistaDe(m), { t } = caraDe(w), juntas = juntasPiel(m, w), piezas = [];
  for (let z = arranquePiel(m); ; z += v) {
    const medio = z + v / 2, tope = (u) => altoMuro(m, w, t.h ? t.fijo : u); if (medio > Math.max(tope(t.ini), tope(t.fin))) break;
    const cortes = [t.ini, t.fin, ...juntas.filter((j) => Math.abs(j[1] - z) < 1e-6).map((j) => j[0])], huecos = w.vanos.filter((o) => o.tipo !== 'paso' && medio > (o.ante ?? 0) && medio < Math.max(o.dintel, altoVano(o, o.a))).map((o) => [o.de, o.a]);
    for (const [a, b] of huecos) cortes.push(a, b);
    cortes.sort((a, b) => a - b);
    for (let i = 1; i < cortes.length; i++) { let [a, b] = [cortes[i - 1], cortes[i]]; const c = (a + b) / 2; if (b - a < 0.02 || huecos.some(([p, q]) => c > p && c < q)) continue; while (medio > tope(a) && a < b) a += 0.05; while (medio > tope(b) && b > a) b -= 0.05; if (b - a >= 0.05) piezas.push([a, b, z]); } // en los costados, la hilada llega hasta donde el muro tiene ese alto
  }
  // Cuántas tablas de 3,66 m: cada pieza sale de la primera tabla empezada donde quepa, y los despuntes de menos de 30 cm se botan.
  const metros = piezas.reduce((s, [a, b]) => s + b - a, 0), restos = []; let tablas = 0;
  for (const largo of piezas.map(([a, b]) => b - a).sort((a, b) => b - a)) { const i = restos.findIndex((r) => r >= largo - 1e-9); if (i >= 0) restos[i] -= largo; else { tablas++; restos.push(3.66 - largo); } }
  return { piezas, metros, tablas, despunte: restos.reduce((s, r) => s + r, 0) };
}
/** Lo que se ve de la piel además de las tablas: arranque bajo el piso, forros de vano, esquineros, cortagotera de arriba y el paño de madera de la entrada. Va a fachadas, cortes y 3D. */
export function piezasPiel(m) {
  const l = [], pieza = (r, z0, z1, mat, es) => l.push({ r0: r, r1: r, z0, z1, mat, tipo: 'afuera', es });
  const ext = m.muros.filter((w) => w.ext);
  if (m.piel) {
    const z00 = arranquePiel(m), { esquinero: e = 0, corona } = m.piel, g = 0.004;
    for (const w of ext) {
      const { t } = caraDe(w), d = t.esp / 2;
      if (z00 < 0) pieza(enMuro(w, t.ini, t.fin, d - 0.03, d + (w.id === m.entrada?.muro ? 0 : 0.002)), z00, 0, m.revestimiento, 'siding');
      if (e) for (const u of [t.ini, t.fin]) pieza(enMuro(w, Math.min(u, u + (u === t.ini ? e : -e)), Math.max(u, u + (u === t.ini ? e : -e)), d, d + g), z00, altoMuro(m, w, t.h ? t.fijo : u), 'marco', 'esquinero');
      if (corona && t.h) pieza(enMuro(w, t.ini, t.fin, d, d + corona.sale), altoMuro(m, w, t.fijo) - corona.baja, altoMuro(m, w, t.fijo), 'marco', 'corona');
    }
  }
  if (m.forro) {
    const { material = 'lata', grueso = 0.004, sale = 0, cara = 0.04, desde = 0.036 } = m.forro, mat = material === 'madera' ? 'canto' : 'marco', es = material === 'madera' ? 'forro-madera' : 'forro';
    for (const w of ext) for (const v of w.vanos.filter((o) => o.tipo === 'ventana' && (!m.forro.muros || m.forro.muros.includes(w.id)))) {
      const d = caraDe(w).t.esp / 2, z0 = v.ante ?? 0, recto = !v.dintelA, z1 = recto ? v.dintel : Math.min(v.dintel, v.dintelA), alfeizar = m.botaguas ? d - 0.05 : d;
      pieza(enMuro(w, v.de, v.de + grueso, desde, d + sale), z0, z1, mat, es); pieza(enMuro(w, v.a - grueso, v.a, desde, d + sale), z0, z1, mat, es);
      if (recto) pieza(enMuro(w, v.de, v.a, desde, d + sale), z1 - grueso, z1, mat, es);
      pieza(enMuro(w, v.de, v.a, desde, alfeizar), z0, z0 + grueso, mat, es);
      if (sale && recto) { // marco que asoma: cuatro lados por fuera del vano
        pieza(enMuro(w, v.de - cara, v.de, d, d + sale), z0 - cara, z1 + cara, mat, es); pieza(enMuro(w, v.a, v.a + cara, d, d + sale), z0 - cara, z1 + cara, mat, es);
        pieza(enMuro(w, v.de, v.a, d, d + sale), z1, z1 + cara, mat, es); pieza(enMuro(w, v.de, v.a, d, d + sale), z0 - cara, z0 - 0.03, mat, es);
      }
    }
  }
  if (m.entrada) { // la puerta se reconoce por un paño de madera a su lado, del piso al dintel, con una banca
    const w = m.muros.find((q) => q.id === m.entrada.muro), d = caraDe(w).t.esp / 2, { pano: [a, b, alto], grueso = 0.02, banca } = m.entrada;
    pieza(enMuro(w, a, b, d, d + grueso), 0, alto, 'divisor', 'entrada');
    if (banca) { const [p, q, fondo, z, canto] = banca; pieza(enMuro(w, p, q, d + grueso, d + grueso + fondo), z - canto, z, 'canto', 'banca'); for (const u of [p + 0.08, q - 0.12]) pieza(enMuro(w, u, u + 0.04, d + grueso + 0.04, d + grueso + fondo - 0.04), 0, z - canto, 'marco', 'banca'); }
  }
  return l;
}
/** Las uniones del siding como ranuras para el 3D: cajas de 3 mm apenas salidas del muro. */
export const ranurasPiel = (m) => m.muros.filter((w) => w.ext).flatMap((w) => { const d = w.esp / 2; return juntasPiel(m, w).map(([l, z0, z1]) => { const r = enMuro(w, l - 0.0015, l + 0.0015, d, d + 0.0012); return { r0: r, r1: r, z0: z0 + 0.002, z1 }; }); });
