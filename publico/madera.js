// La estructura en madera, para compararla con la de acero (V58; Andrés, 28-dic: «que sea una opción disponible en la vista de estructura»). Sin pantalla: la usan el 3D, el plano, la ficha, la lista y las pruebas.
// No reemplaza a nada: la casa, su lista y su total siguen con acero. Sale de `estructuraMadera` y de los muros del modelo; lo que se prueba está en docs/revision/calculos/materialidad/.

import { altoTecho, altoVano, cuerpoViga, fmt, tramo } from './geometria.js';
import { piezasEstructura } from './estructura.js';

const PINO = 0.041, RADIER = 0.1, LARGO = 3.2; // grueso de un pino de 2"; alto del radier; lo que mide un palo de tienda: un pie más largo se corta de uno de 4 m
/** Los grupos, en el orden en que se construyen, como `GRUPOS` en estructura.js. `claro` se ve transparente. */
export const GRUPOS_MADERA = [
  { id: 'cimiento', color: '#a8a597', nombre: 'Cimientos', dice: 'Una faja de hormigón bajo cada muro que carga, en vez de zapatas. Sirve si el suelo firme está cerca.' },
  { id: 'radier', color: '#cbc5b2', claro: 0.62, nombre: 'Radier', dice: 'El piso de hormigón, con su relleno y su aislación debajo. Es el mismo con acero.' },
  { id: 'muro', color: '#c08a4a', nombre: 'Muros de madera', dice: 'Pies derechos de pino cada 40 cm. Cargan el techo: no se pueden abrir ni mover después.' },
  { id: 'placa', color: '#e6c78d', claro: 0.5, nombre: 'Placa contra el sismo', dice: 'Tablero OSB clavado a los pies derechos. Evita que la casa se ladee: hace lo que en acero hacen las cruces.' },
  { id: 'ancla', color: '#b3452c', nombre: 'Anclajes de los muros', dice: 'Fierros que amarran las puntas de cada muro al cimiento, para que no se levanten en un sismo.' },
  { id: 'viga', color: '#7d4f24', nombre: 'Vigas de techo', dice: 'Van del cerro al frente, sobre el cielo, y sostienen el panel del techo.' },
  { id: 'fierro', color: '#153731', nombre: 'Viga y postes de fierro', dice: 'Lo único de la casa que sigue en fierro: la viga que cruza el living y los postes que la reciben a ella y al techo de afuera.' },
  { id: 'afuera', color: '#6a4a7c', nombre: 'Techo de la terraza y los autos', dice: 'Igual que con acero: cubre 7 m sin apoyos y ahí la madera no conviene.' },
];

/** Los muros que cargan, de madera o de Metalcon (V59): los de afuera y los de adentro que nombra el modelo. `d` es el ancho del pie derecho y `ini` y `fin` van de cara a cara, sin encimarse en las esquinas. */
export function murosMadera(m, q = m.estructuraMadera) {
  const dF = q.pies.afuera / 2, dA = q.pies.adentro / 2, cargan = m.muros.filter((w) => w.ext || q.muros[w.id]), fuera = { x: [0, m.cuerpos[0].rect[2]], y: [0, m.cuerpos[0].rect[3]] };
  return cargan.map((w) => {
    const t = tramo(w), [p, r] = t.h ? [w.de[0], w.a[0]] : [w.de[1], w.a[1]], eje = t.h ? 'x' : 'y', borde = (u, s) => {
      if (w.ext) return t.h ? u + s * dF : u - s * dF; // los del cerro y el frente pasan de largo; los costados van entre ellos
      if (fuera[eje].includes(u)) return u - s * dF;
      const topa = cargan.find((o) => !o.ext && tramo(o).h !== t.h && Math.abs(tramo(o).fijo - u) < 1e-6 && [o.de, o.a].some((k) => k[t.h ? 1 : 0] === t.fijo)), sigue = cargan.some((o) => o !== w && !o.ext && tramo(o).h === t.h && tramo(o).fijo === t.fijo && [o.de, o.a].some((k) => k[t.h ? 0 : 1] === u));
      return t.h ? (topa && !sigue ? u + s * dA : u) : cargan.some((o) => !o.ext && tramo(o).h && Math.abs(tramo(o).fijo - u) < 1e-6 && Math.min(o.de[0], o.a[0]) <= t.fijo && Math.max(o.de[0], o.a[0]) >= t.fijo) ? u - s * dA : u;
    };
    return { w, id: w.id, nombre: w.ext ? { N: 'Muro del cerro', S: 'Muro del frente', O: 'Muro del costado de la suite', E: 'Muro del costado de la terraza' }[w.ext] : q.muros[w.id], h: t.h, fijo: t.fijo, ini: borde(Math.min(p, r), -1), fin: borde(Math.max(p, r), 1), d: w.ext ? 2 * dF : 2 * dA, ext: !!w.ext, lado: { N: -1, O: -1 }[w.ext] ?? 1, caras: q.sinPlaca.includes(w.id) ? 0 : q.dobles?.includes(w.id) ? 2 : 1 };
  });
}
/** Los pedazos de un muro entre puertas y ventanas: `[desde, hasta]`. */
export function pedazos(q) {
  const l = []; let p = q.ini; for (const [a, b] of [...q.w.vanos.map((v) => [v.de, v.a]).sort((a, b) => a[0] - b[0]), [q.fin, q.fin]]) { if (a > p) l.push([p, a]); p = Math.max(p, b); }
  return l;
}
/** Los que resisten el sismo. Los que miden más de 3,5 veces su ancho no cuentan (SDPWS). */
export function llenos(m, q) {
  return !q.caras ? [] : pedazos(q).filter(([a, b]) => (altoTecho(m, q.h ? q.fijo : (a + b) / 2) - m.alturas.espesorTecho) / (b - a) <= 3.5);
}
/** Los postes de fierro: `[x, y, lado, perfil, qué recibe]`. */
export const postesMadera = (m) => { const { fierro: f, apoyosAutos: a } = m.estructuraMadera; return [...f.x.map((x) => [x, f.y, f.poste, '75x75x4', 'Recibe la viga del living']), ...a.map(([x, y]) => [x, y, 0.1, '100x100x4', 'Recibe el techo de afuera'])]; };

/** Cada palo de un muro: `cajas`, las que siguen la pendiente en `vigas`, y `palos`, `[clave, largo]`, para cortarlos. */
function entramado(m, q, postes) {
  const cajas = [], vigas = [], palos = [], k = q.d / 2, baja = m.alturas.espesorTecho, cada = m.estructuraMadera.pies.cada, grueso = q.ext ? 'pino-2x6' : 'pino-2x4';
  const r = (a, b, e = k) => (q.h ? [a, q.fijo - e, b, q.fijo + e] : [q.fijo - e, a, q.fijo + e, b]), techo = (u) => altoTecho(m, q.h ? q.fijo - k : u) - baja - 2 * PINO;
  const palo = (l, clave = grueso) => palos.push([l > LARGO && clave === grueso ? `${grueso}-4m` : clave, l]), acostado = (a, b, z, clave) => { cajas.push({ r: r(a, b), z0: z, z1: z + PINO }); palo(b - a, clave); };
  const topa = ([a, b, c, d]) => postes.some(([x, y, l]) => a < x + l / 2 && c > x - l / 2 && b < y + l / 2 && d > y - l / 2), puestos = [], pie = (u, z0, z1 = techo(u)) => { const s = r(u, u + PINO); if (z1 - z0 < 0.06 || topa(s)) return; cajas.push({ r: s, z0, z1 }); palo(z1 - z0); };
  const huecos = []; for (const v of [...q.w.vanos].sort((a, b) => a.de - b.de || (a.ante ?? 0) - (b.ante ?? 0))) { const o = huecos.at(-1); if (o && v.de < o.a) { o.v.push(v); o.a = Math.max(o.a, v.a); } else huecos.push({ de: v.de, a: v.a, v: [v] }); }
  // Solera de abajo, impregnada, que se corta en las puertas; dos arriba, que siguen el techo.
  let p = q.ini; for (const o of [...huecos.filter((x) => !x.v[0].ante), { de: q.fin, a: q.fin }]) { if (o.de - p > 0.05) acostado(p, o.de, 0, q.ext ? 'pino-2x6-imp' : 'pino-solera'); p = o.a; }
  vigas.push({ r: r(q.ini, q.fin), baja, alto: 2 * PINO }); palo(q.fin - q.ini); palo(q.fin - q.ini);
  for (const u of [q.ini, q.fin - PINO]) { puestos.push(u); pie(u, PINO); }
  for (const o of huecos) {
    const arriba = o.v.at(-1), zd = (u) => altoVano(arriba, u), sube = arriba.dintelA && arriba.dintelA !== arriba.dintel, alto = 0.185;
    for (const [entero, corto] of [[o.de - 2 * PINO, o.de - PINO], [o.a + PINO, o.a]]) { puestos.push(entero, corto); pie(entero, PINO); pie(corto, PINO, Math.min(zd(o.de), zd(o.a))); }
    const [a, b] = [o.de - PINO, o.a + PINO]; if (sube) vigas.push({ r: r(a, b), baja: altoTecho(m, o.de) - zd(o.de) - alto, alto }); else cajas.push({ r: r(a, b), z0: zd(o.de), z1: zd(o.de) + alto }); palos.push(['pino-2x8', b - a], ['pino-2x8', b - a]); // dintel: dos de 2 × 8"
    const pisos = o.v.flatMap((v, i) => (v.ante ? [[i ? altoVano(o.v[i - 1], v.de) + PINO : PINO, v.ante - PINO]] : [])); for (const [i, v] of o.v.entries()) { if (v.ante) acostado(v.de, v.a, v.ante - PINO); if (i) acostado(v.de, v.a, altoVano(o.v[i - 1], v.de)); }
    for (let u = o.de + cada; u < o.a - 0.1; u += cada) { for (const [z0, z1] of pisos) pie(u, z0, z1); pie(u, zd(u) + alto); }
  }
  for (let u = q.ini + cada; u < q.fin - 0.1; u += cada) if (!huecos.some((o) => u > o.de - PINO && u < o.a) && !puestos.some((x) => Math.abs(x - u) < PINO + 0.03)) pie(u, PINO);
  return { cajas, vigas, palos };
}

/** La faja de hormigón bajo cada muro que carga, de orilla o de adentro: `[nombre, medida, forma, lleva]`. La usan la madera y el Metalcon. */
export function cimientoCorrido(m, c) {
  const cm = (v) => Math.round(v * 100);
  return c.tramos.map(([a, b, x, y]) => {
    const largo = Math.hypot(x - a, y - b), orilla = [0, m.cuerpos[0].rect[2]].includes(a) && a === x || [0, m.cuerpos[0].rect[3]].includes(b) && b === y, faja = (e) => (b === y ? [a - (orilla ? e / 2 : 0), b - e / 2, x + (orilla ? e / 2 : 0), y + e / 2] : [a - e / 2, b, a + e / 2, y]), [e, h] = c.sobre, z = -RADIER - h;
    if (orilla) return ['Cimiento de orilla', `${cm(c.ancho)} × ${cm(c.alto)} cm, con un muro de ${cm(e)} × ${cm(h)} cm encima. ${fmt(largo)} m de largo`, { cajas: [{ r: faja(c.ancho), z0: z - c.alto, z1: z }, { r: faja(e), z0: z, z1: -RADIER }] }, [['hormigon-g25', largo * (c.ancho * c.alto + e * h)], ['fierro-10', largo * 5], ['moldaje', (largo * h * 2) / 3], ['emplantillado', largo * c.ancho * 0.05], ['alambre', largo * 0.05]]];
    return ['Cimiento de adentro', `${cm(c.adentro[0])} × ${cm(c.adentro[1])} cm y ${fmt(largo)} m de largo`, { cajas: [{ r: faja(c.adentro[0]), z0: -RADIER - c.adentro[1], z1: -RADIER }] }, [['hormigon-g25', largo * c.adentro[0] * c.adentro[1]], ['fierro-10', largo * 3.5], ['emplantillado', largo * c.adentro[0] * 0.05], ['alambre', largo * 0.035]]];
  });
}

/** Las piezas de madera, con la misma forma que `piezasEstructura(m)`, más `placas`: tableros `{ t, pts, huecos, a0, a1 }`, con los puntos en [largo, alto]. */
export function piezasMadera(m) {
  const q = m.estructuraMadera; if (!q) return [];
  const l = [], cm = (v) => Math.round(v * 100), c = q.cimiento, muros = murosMadera(m), postes = postesMadera(m), baja = m.alturas.espesorTecho, P = m.estructura.perfiles;
  const pon = (grupo, nombre, medida, forma, lleva, mas = {}) => l.push({ grupo, nombre, medida, ...forma, ...mas, lleva: Object.entries(lleva.reduce((s, [k, n]) => ({ ...s, [k]: (s[k] ?? 0) + n }), {})) });
  for (const [nombre, medida, forma, lleva] of cimientoCorrido(m, c)) pon('cimiento', nombre, medida, forma, lleva);
  const [bl, bh] = c.poste; for (const [x, y] of postes) pon('cimiento', 'Base de un poste', `${cm(bl)} × ${cm(bl)} cm y ${fmt(bh)} m de alto`, { cajas: [{ r: [x - bl / 2, y - bl / 2, x + bl / 2, y + bl / 2], z0: -RADIER - bh, z1: -RADIER }] }, [['hormigon-g25', bl * bl * bh], ['fierro-10', bl * bl * bh * 60]]);
  const deAcero = piezasEstructura(m); l.push(...deAcero.filter((p) => p.grupo === 'radier'));

  for (const w of muros) {
    const { palos, ...forma } = entramado(m, w, postes), largo = w.fin - w.ini, alto = (u) => altoTecho(m, w.h ? w.fijo : u) - baja, [a, b] = [alto(w.ini), alto(w.fin)], m2 = (largo * (a + b)) / 2 - w.w.vanos.reduce((s, v) => s + (v.a - v.de) * (altoVano(v, (v.de + v.a) / 2) - (v.ante ?? 0)), 0);
    pon('muro', w.nombre, `Pino de 2 × ${w.ext ? 6 : 4}", ${fmt(largo)} m de largo y ${w.h || Math.abs(a - b) < 0.1 ? fmt(a) : `${fmt(a)} a ${fmt(b)}`} m de alto`, forma, [...palos, ['anclaje', Math.ceil(largo / 0.8)], ['clavo', m2 * 0.15]], { palos, muro: w.id });
    const borde = [[w.ini, 0], [w.fin, 0], [w.fin, b], [w.ini, a]], huecos = w.w.vanos.map((v) => { const z = v.ante ?? 0.0005; return [[v.de, z], [v.a, z], [v.a, altoVano(v, v.a)], [v.de, altoVano(v, v.de)]]; });
    for (let i = 0; i < w.caras; i++) { const s = i ? -w.lado : w.lado, k = w.d / 2, [a0, a1] = s > 0 ? [k, k + q.placa] : [-k - q.placa, -k]; pon('placa', `Placa del ${w.nombre[0].toLowerCase()}${w.nombre.slice(1)}`, `OSB de 11,1 mm por ${i ? 'dentro' : w.ext ? 'fuera' : 'una cara'}, ${Math.round(m2)} m²${w.caras > 1 ? '. Aquí va por las dos caras: hay poco muro entre ventanas' : ''}`, { placas: [{ t: { h: w.h, fijo: w.fijo }, pts: borde, huecos, a0, a1 }] }, [['osb-11', m2], ['clavo', m2 * (w.caras > 1 ? 0.3 : 0.2)]], { m2, muro: w.id }); }
    for (const [de, hasta] of llenos(m, w)) for (const [u, s] of [[de, 1], [hasta, -1]]) {
      const firme = w.caras > 1, e = firme ? 0.07 : 0.05, x = u + s * (PINO + 0.004), z = [Math.min(x, x + s * e), Math.max(x, x + s * e)], g = e / 2; pon('ancla', firme ? 'Anclaje firme' : 'Anclaje', firme ? 'Aguanta 2,4 toneladas: en el frente hay poco muro y cada pedazo tira más' : 'Aguanta 1,5 toneladas, con su perno al cimiento', { cajas: [{ r: w.h ? [z[0], w.fijo - g, z[1], w.fijo + g] : [w.fijo - g, z[0], w.fijo + g, z[1]], z0: PINO, z1: firme ? 0.6 : 0.4 }] }, [[firme ? 'ancla-firme' : 'ancla-muro', 1]]);
    }
  }
  const [gd, hd] = q.dintel; for (const [[a, b], [x, y]] of q.dinteles) { // sobre un paso sin muro: recibe las vigas y las lleva a los muros vecinos. Del alto de la viga más alta que se cuelga en él, así queda sobre el cielo
    const h = b === y, g = gd / 2, largo = h ? x - a : y - b; pon('viga', 'Dintel', `Pino laminado de ${cm(gd)} × ${cm(hd)} cm, ${fmt(largo)} m`, { vigas: [{ r: h ? [a, b - g, x, b + g] : [a - g, b, a + g, y], baja, alto: hd }] }, [['viga-laminada-m3', largo * gd * hd], ['conector-grande', 2]]);
  }
  for (const v of q.vigas) for (const [x, y0, y1] of v.tramos) {
    const [g, h] = v.seccion, largo = y1 - y0; pon('viga', v.nombre, `${v.dice}, ${fmt(largo)} m`, { vigas: [{ r: [x - g / 2, y0, x + g / 2, y1], baja, alto: h }] }, [v.clave === 'viga-laminada-m3' ? [v.clave, largo * g * h] : [v.clave, largo], [v.clave === 'viga-laminada-m3' ? 'conector-grande' : 'conector', 2]], v.clave === 'viga-laminada-m3' ? {} : { palos: [[v.clave, largo]] });
  }
  const f = q.fierro, [x0, x1] = f.x, fierros = [];
  fierros.push(['Viga del living', `Doble T de 26 cm de alto, ${fmt(x1 - x0)} m`, { vigas: cuerpoViga({ rect: [x0, f.y - f.ala / 2, x1, f.y + f.ala / 2], eje: 'x', perfil: 'IPE', baja, alto: f.alto }) }, 'viga-apoyo', x1 - x0, f.kg]);
  for (const [x, y, s, perfil, dice] of postes) { const z1 = altoTecho(m, y - f.ala / 2) - baja - (y === f.y ? f.alto : 2 * PINO); fierros.push(['Poste de fierro', `Tubo de ${perfil.replaceAll('x', ' × ')} mm, ${fmt(z1 + RADIER)} m. ${dice}`, { cajas: [{ r: [x - s / 2, y - s / 2, x + s / 2, y + s / 2], z0: -RADIER, z1 }] }, perfil === '75x75x4' ? 'poste-viga' : 'tubo-100x100x4', z1 + RADIER, P[perfil].kg]); }
  const metros = fierros.reduce((s, v) => s + v[4], 0); for (const [nombre, medida, forma, clave, n, kg] of fierros) pon('fierro', nombre, medida, forma, [[clave, n], ['placas-acero', n * kg * 0.08], ['anticorrosivo-viga', n / metros]]);
  l.push(...deAcero.filter((p) => p.grupo === 'afuera')); return l;
}
