// Los muros y el techo de Metalcon (V59; Andrés, 28-dic: «Dibujala como la opción definitiva»), que sostienen la casa menos el living comedor, donde va el fierro de `estructura.js`. Sin pantalla.
// Sale de `estructura.metalcon` y de los muros del modelo: si se mueve una ventana, los pies la siguen. Lo comprobado está en docs/revision/calculos/estructura/verifica59.py.

import { acero, altoTecho, altoVano, bajoViga, fmt } from './geometria.js';
import { cimientoCorrido, murosMadera, pedazos } from './madera.js';

const ALA = 0.038, CANAL = 0.03, VIGA = 0.15; // lo que se ve de un pie y de un canal; alto de las vigas y los dinteles
/** Los grupos de la V59, en el orden en que se construyen, como `GRUPOS` en estructura.js. */
export const GRUPOS_METALCON = [
  { id: 'zapata', color: '#7fb9c6', nombre: 'Zapatas', dice: 'Solo en el living comedor: reciben los pilares de fierro y llevan el peso al suelo firme.' },
  { id: 'fundacion', color: '#a8a597', nombre: 'Cimientos', dice: 'Vigas que amarran las zapatas del living y, en el resto, una faja de hormigón bajo cada muro que carga.' },
  { id: 'radier', color: '#cbc5b2', nombre: 'Radier', dice: 'El piso de hormigón, con su relleno y su aislación debajo.' },
  { id: 'metalcon', color: '#5b93b8', nombre: 'Muros de Metalcon', dice: 'Pies de acero galvanizado cada 40 cm. Fuera del living cargan el techo: no se pueden abrir ni mover después.' },
  { id: 'tablero', color: '#e6c78d', claro: 0.16, nombre: 'Placa contra el sismo', dice: 'Tablero OSB atornillado al Metalcon, en los muros y sobre las vigas de techo. Evita que la casa se ladee.' },
  { id: 'ancla', color: '#b3452c', nombre: 'Anclajes de los muros', dice: 'Fierros que amarran las puntas de cada muro al cimiento, para que no se levanten en un sismo.' },
  { id: 'liviana', color: '#3f7396', nombre: 'Vigas de techo de Metalcon', dice: 'Van del cerro al frente, apoyadas en los muros y tapadas por el cielo.' },
  { id: 'fierro', color: '#153731', nombre: 'Vigas y pilares de fierro', dice: 'Sostienen el techo del living comedor y la cocina sin pilares a la vista. Nada de esto se ve.' },
  { id: 'cruz', color: '#c4761b', nombre: 'Cruces contra el sismo', dice: 'Evitan que el living se ladee. Van escondidas: en muros sin ventanas y sobre el cielo.' },
  { id: 'afuera', color: '#6a4a7c', nombre: 'Techo de la terraza y los autos', dice: 'Pilares, vigas y zapatas propias, separados de la casa.' },
];

/** V60 (Franklin, 1-ene-2027: «el metalcon es solo para el techo y los muros son de panel SIP»): los mismos grupos, con los muros de panel. */
export const GRUPOS_SIP = GRUPOS_METALCON.map((g) => (g.id === 'metalcon' ? { id: 'sip', color: '#d9b36c', nombre: 'Muros de panel SIP', dice: 'Dos placas OSB con poliestireno al medio, clavadas a soleras y postes de pino. Fuera del living cargan el techo y resisten el sismo: no se pueden abrir ni mover después.' }
  : g.id === 'tablero' ? { ...g, nombre: 'Tablero del techo', dice: 'Tablero OSB atornillado sobre las vigas de techo. Amarra los muros entre sí.' } : g.id === 'liviana' ? { ...g, nombre: 'Vigas de techo y dinteles de Metalcon', dice: 'Las vigas van del cerro al frente, apoyadas en los muros y tapadas por el cielo. Los dinteles pasan sobre puertas y ventanas.' } : g));
/** Con panel SIP el muro tiene el grueso del panel y sus dos placas son las que resisten. */
export const murosMetalcon = (m) => { const Q = m.estructura.metalcon, S = Q.sip; return S ? murosMadera(m, { ...Q, pies: { ...Q.pies, afuera: S.afuera, adentro: S.adentro } }).map((w) => ({ ...w, caras: w.caras ? 2 : 0 })) : murosMadera(m, Q); };
/** Lo que baja del techo el alto de los muros: la plancha, su tablero y la viga que se apoya encima. */
const bajaMuro = (m) => m.estructura.plancha + m.estructura.metalcon.placa + VIGA;
/** Los pedazos llenos que resisten el sismo fuera del living, los mismos que cuenta verifica59.py: de 60 cm o más y no más altos que 4 veces su ancho. */
export function resisten(m, q) {
  const [xv, xc] = m.estructura.metalcon.vivo, corta = q.h ? (q.fijo < 3 ? xc : xv) : Infinity; if (!q.caras || (!q.h && q.fijo > xv)) return [];
  return pedazos(q).map(([a, b]) => [a, Math.min(b, corta)]).filter(([a, b]) => b - a >= Math.max((altoTecho(m, q.h ? q.fijo : (a + b) / 2) - bajaMuro(m)) / 4, 0.6));
}

/** Los pies, canales y dinteles de un muro: `cajas`, las que siguen la pendiente en `vigas`, y `palos`, `[clave, largo]`, para cortarlos. */
function entramado(m, q, fierros, pilares) {
  const Q = m.estructura.metalcon, cajas = [], vigas = [], palos = [], k = q.d / 2, [pie, canal] = q.ext ? ['c-90x085', 'u-92x085'] : ['c-60x085', 'u-62x085'], cada = q.w.ext === 'S' ? Q.pies.frente : Q.pies.cada, juntos = Q.puntas[q.id] ?? 2;
  const eje = q.fijo + (q.ext ? q.lado * 0.005 : 0), r = (a, b, e = k) => (q.h ? [a, eje - e, b, eje + e] : [eje - e, a, eje + e, b]), topan = ([a, b, c, d], [e, f, g, h]) => a < g - 1e-6 && c > e + 1e-6 && b < h - 1e-6 && d > f + 1e-6;
  // Hasta dónde sube cada pie: a la viga de Metalcon o, en el living, a la de fierro que pasa por encima.
  const encima = (a, b) => fierros.filter((v) => topan(r(a, b), v.rect)).map((v) => v.baja + v.alto), baja = (a, b) => Math.max(bajaMuro(m), ...encima(a, b)), cota = (u) => altoTecho(m, q.h ? eje : u), cima = (a, b) => cota(a) - baja(a, b);
  const palo = (clave, l) => palos.push([clave, l]), acostado = (a, b, z) => { cajas.push({ r: r(a, b), z0: z, z1: z + CANAL }); palo(canal, b - a); };
  const puestos = [], para = (u, z0, z1 = cima(u, u + ALA)) => { const s = r(u, u + ALA); if (z1 - z0 < 0.06 || pilares.some((p) => topan(s, p))) return; cajas.push({ r: s, z0, z1 }); palo(pie, z1 - z0); };
  const huecos = []; for (const v of [...q.w.vanos].sort((a, b) => a.de - b.de || (a.ante ?? 0) - (b.ante ?? 0))) { const o = huecos.at(-1); if (o && v.de < o.a) { o.v.push(v); o.a = Math.max(o.a, v.a); } else huecos.push({ de: v.de, a: v.a, v: [v] }); }
  // Canal de abajo, que se corta en las puertas y en los pilares; el de arriba sigue el techo y baja donde pasa el fierro.
  const tapan = pilares.filter((p) => topan(r(q.ini, q.fin), p)).map((p) => (q.h ? [p[0], p[2]] : [p[1], p[3]])), cortes = [...huecos.filter((x) => !x.v[0].ante).map((o) => [o.de, o.a]), ...tapan].sort((a, b) => a[0] - b[0]);
  let p = q.ini; for (const [a, b] of [...cortes, [q.fin, q.fin]]) { if (a - p > 0.05) acostado(p, a, 0); p = Math.max(p, b); }
  const quiebres = [q.ini, ...fierros.filter((v) => topan(r(q.ini, q.fin), v.rect)).flatMap((v) => (q.h ? [v.rect[0], v.rect[2]] : [v.rect[1], v.rect[3]])).filter((u) => u > q.ini && u < q.fin), q.fin].sort((a, b) => a - b);
  for (let i = 1; i < quiebres.length; i++) { const [a, b] = [quiebres[i - 1], quiebres[i]]; if (b - a > 0.05) { vigas.push({ r: r(a, b), baja: baja(a + 0.01, b - 0.01), alto: CANAL }); palo(canal, b - a); } }
  const firme = (u) => resisten(m, q).some(([a, b]) => Math.abs(a - u) < 1e-6 || Math.abs(b - u) < 1e-6);
  for (const [u, s] of [[q.ini, 1], [q.fin, -1], ...resisten(m, q).flatMap(([a, b]) => (q.w.vanos.some((v) => v.de === b) || Math.abs(b - q.fin) < 1e-6 ? [] : [[b, -1]]))]) for (let i = 0; i < (firme(u) ? juntos : 1); i++) { const x = s > 0 ? u + i * ALA : u - (i + 1) * ALA; puestos.push(x); para(x, CANAL); }
  for (const o of huecos) { // junto a un pilar de fierro, el dintel llega solo hasta él
    const arriba = o.v.at(-1), zd = (u) => altoVano(arriba, u), sube = arriba.dintelA && arriba.dintelA !== arriba.dintel, [a, b] = [Math.max(o.de - ALA, ...tapan.filter((t) => t[1] <= o.de + 1e-6).map((t) => t[1])), Math.min(o.a + ALA, ...tapan.filter((t) => t[0] >= o.a - 1e-6).map((t) => t[0]))], bajo = Math.min(zd(o.de), zd(o.a)), entra = Math.max(zd(o.de) - cima(o.de, o.a), zd(o.a) - cota(o.a) + baja(o.de, o.a)) + VIGA <= 1e-6;
    for (const [u, s] of [[o.de, -1], [o.a, 1]]) for (let i = 0; i < Math.max(2, firme(u) ? juntos : 2); i++) { const x = s > 0 ? u + i * ALA : u - (i + 1) * ALA; puestos.push(x); para(x, CANAL, ...(i || !entra ? [] : [bajo])); } // el primero recibe el dintel; los demás siguen hasta arriba
    if (entra) { if (sube) vigas.push({ r: r(a, b), baja: cota(o.de) - zd(o.de) - VIGA, alto: VIGA }); else cajas.push({ r: r(a, b), z0: zd(o.de), z1: zd(o.de) + VIGA }); for (let i = 0; i < 2; i++) { if (q.ext || !i) palo('c-150x100', b - a); palo(canal, b - a); } } // dintel con su canal arriba y abajo: dos C de 15 cm afuera y una adentro, donde el muro mide 6 cm
    else acostado(o.de, o.a, bajo);
    const pisos = o.v.flatMap((v, i) => (v.ante ? [[i ? altoVano(o.v[i - 1], v.de) + CANAL : CANAL, v.ante - CANAL]] : [])); for (const [i, v] of o.v.entries()) { if (v.ante) acostado(v.de, v.a, v.ante - CANAL); if (i) acostado(v.de, v.a, altoVano(o.v[i - 1], v.de)); }
    for (let u = o.de + cada; u < o.a - 0.1; u += cada) { for (const [z0, z1] of pisos) para(u, z0, z1); para(u, zd(u) + (entra ? VIGA : CANAL)); }
  }
  for (let u = q.ini + cada; u < q.fin - 0.1; u += cada) if (!huecos.some((o) => u > o.de - ALA && u < o.a) && !puestos.some((x) => Math.abs(x - u) < ALA + 0.03)) para(u, CANAL);
  return { cajas, vigas, palos };
}

/** Las piezas de Metalcon con su cimiento, con la misma forma que `piezasEstructura(m)`, que las suma a las de fierro. */
export function piezasMetalcon(m) {
  const e = m.estructura, Q = e.metalcon, l = [], P = e.perfiles, muros = murosMetalcon(m), bajo = e.plancha + Q.placa, L = m.cuerpos[0].rect[2], F = m.cuerpos[0].rect[3], k = m.muros.find((w) => w.ext).esp / 2;
  const pon = (grupo, nombre, medida, forma, lleva, mas = {}) => l.push({ grupo, nombre, medida, ...forma, ...mas, lleva: Object.entries(lleva.reduce((s, [c, n]) => ({ ...s, [c]: (s[c] ?? 0) + n }), {})) });
  for (const [nombre, medida, forma, lleva] of cimientoCorrido(m, Q.cimiento)) pon('fundacion', nombre, medida, forma, lleva);
  const fierros = acero(m).filter((v) => v.id !== 'techo'), pilares = e.pilares.map(([x, y, p]) => [x - P[p].ancho / 2, y - P[p].alto / 2, x + P[p].ancho / 2, y + P[p].alto / 2]);
  for (const w of muros) {
    const S = Q.sip, { palos, ...forma } = entramado(m, S ? { ...w, d: w.ext ? Q.pies.afuera : Q.pies.adentro } : w, fierros, pilares), largo = w.fin - w.ini, alto = (u, b) => altoTecho(m, w.h ? w.fijo : u) - b, hasta = w.ext ? bajo : bajaMuro(m), [a, b] = [alto(w.ini, hasta), alto(w.fin, hasta)], m2 = (largo * (a + b)) / 2 - w.w.vanos.reduce((s, v) => s + (v.a - v.de) * (altoVano(v, (v.de + v.a) / 2) - (v.ante ?? 0)), 0), [p, q] = [alto(w.ini, bajaMuro(m)), alto(w.fin, bajaMuro(m))], pies = palos.filter(([c]) => /^c-[69]/.test(c)).length;
    if (S) { // el panel entero, con sus soleras, los postes de las uniones y de las puntas, y el borde de cada vano; del entramado quedan solo los dinteles
      const mm = Math.round(1000 * w.d), [sip, pino] = w.ext ? ['sip-114', 'pino-solera'] : ['sip-92', 'pino-2x3'], media = (p + q) / 2, postes = Math.ceil(largo / 1.22) + 1 + resisten(m, w).length * 2 * ((Q.puntas[w.id] ?? 2) - 1), bordes = w.w.vanos.reduce((s, v) => s + 2 * (v.a - v.de) + 2 * (altoVano(v, (v.de + v.a) / 2) - (v.ante ?? 0)), 0), madera = 2 * largo + postes * media + bordes;
      const dintel = { cajas: forma.cajas.filter(({ z0, z1 }) => Math.abs(z1 - z0 - VIGA) < 1e-9), vigas: forma.vigas.filter((v) => v.alto === VIGA) }, c150 = palos.filter(([c]) => c === 'c-150x100'), lc = c150.reduce((s, [, l]) => s + l, 0), canal = w.ext ? 'u-92x085' : 'u-62x085', nd = dintel.cajas.length + dintel.vigas.length;
      pon('sip', w.nombre, `Panel de ${mm} mm, ${fmt(largo)} m de largo y ${w.h || Math.abs(p - q) < 0.1 ? fmt(p) : `${fmt(p)} a ${fmt(q)}`} m de alto, ${Math.round(m2)} m². ${w.caras ? `Sus dos placas van clavadas cada ${(Q.tornillo[w.id] ?? 150) / 10} cm` : 'Carga el techo; no se cuenta contra el sismo'}`, { placas: [{ t: { h: w.h, fijo: w.fijo }, pts: [[w.ini, 0], [w.fin, 0], [w.fin, b], [w.ini, a]], huecos: w.w.vanos.map((v) => { const z = v.ante ?? 0.0005; return [[v.de, z], [v.a, z], [v.a, altoVano(v, v.a)], [v.de, altoVano(v, v.de)]]; }), a0: -w.d / 2, a1: w.d / 2 }] }, [[sip, m2], [pino, madera], ['clavo', madera * 2 * (w.caras && (Q.tornillo[w.id] ?? 150) < 150 ? 0.03 : 0.02)], ['espuma-pu', m2 / 10], ['anclaje', Math.ceil(largo / 0.8)]], { m2, muro: w.id });
      if (nd) pon('liviana', `Dinteles del ${w.nombre[0].toLowerCase()}${w.nombre.slice(1)}`, `${w.ext ? 'Dos perfiles C' : 'Un perfil C'} de 15 cm y 1 mm sobre cada vano, dentro del panel: ${nd}`, dintel, [['c-150x100', lc], [canal, w.ext ? lc : 2 * lc], ['tornillo-lenteja', 16 * nd]], { palos: [...c150, ...c150.flatMap(([, l]) => (w.ext ? [[canal, l]] : [[canal, l], [canal, l]]))], muro: w.id });
    } else
    pon('metalcon', w.nombre, `Perfiles de ${w.ext ? 9 : 6} cm cada ${100 * (w.w.ext === 'S' ? Q.pies.frente : Q.pies.cada)} cm, ${fmt(largo)} m de largo y ${w.h || Math.abs(p - q) < 0.1 ? fmt(p) : `${fmt(p)} a ${fmt(q)}`} m de alto`, forma, [...palos, ['anclaje', Math.ceil(largo / 0.8)], ['tornillo-lenteja', pies * 4 + w.w.vanos.length * 16]], { palos, muro: w.id });
    if (w.caras && !S) { const cada = Q.tornillo[w.id] ?? 150, d = w.d / 2 + (w.ext ? 0.005 : 0), [a0, a1] = w.lado > 0 ? [d, d + Q.placa] : [-d - Q.placa, -d]; // por fuera va a ras de los pilares de fierro, que miden 1 cm más que los pies
      pon('tablero', `Placa del ${w.nombre[0].toLowerCase()}${w.nombre.slice(1)}`, `OSB de 11,1 mm por ${w.ext ? 'fuera' : 'una cara'}, ${Math.round(m2)} m², con un tornillo cada ${cada / 10} cm en los bordes`, { placas: [{ t: { h: w.h, fijo: w.fijo }, pts: [[w.ini, 0], [w.fin, 0], [w.fin, b], [w.ini, a]], huecos: w.w.vanos.map((v) => { const z = v.ante ?? 0.0005; return [[v.de, z], [v.a, z], [v.a, altoVano(v, v.a)], [v.de, altoVano(v, v.de)]]; }), a0, a1 }] }, [['osb-11', m2], ['tornillo-osb', m2 * (cada < 150 ? 34 : 25)]], { m2, muro: w.id }); }
    for (const [de, fin] of resisten(m, w)) for (const [u, s] of [[de, 1], [fin, -1]]) { const x = u + s * ((Q.puntas[w.id] ?? 2) * ALA + 0.004), z = [Math.min(x, x + s * 0.05), Math.max(x, x + s * 0.05)], g = 0.025; pon('ancla', 'Anclaje', 'Aguanta 1,5 toneladas, con su perno al cimiento', { cajas: [{ r: w.h ? [z[0], w.fijo - g, z[1], w.fijo + g] : [w.fijo - g, z[0], w.fijo + g, z[1]], z0: CANAL, z1: 0.4 }] }, [['ancla-muro', 1]], { muro: w.id }); }
  }
  for (const [[a, b], [x]] of Q.dinteles) pon('liviana', 'Dintel del paso', `Dos perfiles C de 15 cm y 1 mm, ${fmt(x - a)} m`, { vigas: [{ r: [a, b - 0.04, x, b + 0.04], baja: bajo + VIGA, alto: VIGA }] }, [['c-150x100', 2 * (x - a)], ['u-92x085', 2 * (x - a)], ['tornillo-lenteja', 16]], { palos: [['c-150x100', x - a], ['c-150x100', x - a], ['u-92x085', x - a], ['u-92x085', x - a]] });
  for (const v of Q.vigas) for (const x of v.x) { const [y0, y1] = v.y, largo = y1 - y0; pon('liviana', v.nombre, `Perfil C de 15 cm y 0,85 mm, ${fmt(largo)} m. Van cada ${v.cada} cm`, { vigas: [{ r: [x - 0.02, y0, x + 0.02, y1], baja: bajo, alto: VIGA }] }, [[v.clave, largo], ['tornillo-lenteja', 12]], { palos: [[v.clave, largo]] }); }
  for (const [a, b, x, y] of Q.bordes) { const orilla = b === 0 ? -0.045 : b === F ? 0.045 : 0; pon('liviana', orilla ? 'Canal del borde del techo' : 'Canal entre vigas', `Perfil U de 15 cm, ${fmt(x - a)} m`, { vigas: [{ r: [a, b + orilla - 0.005, x, y + orilla + 0.005], baja: bajo, alto: VIGA }] }, [['u-153x085', x - a]], { palos: [['u-153x085', x - a]] }); }
  // El tablero del techo, en paños que rodean las lucarnas.
  const [xv, xc] = Q.vivo, corta = Q.vigas.at(-1).y[1]; let panos = [[-k, -k, xc, corta], [-k, corta, xv, F + k]];
  for (const { rect: [a, b, c, d] } of m.lucarnas ?? []) panos = panos.flatMap(([p, q, r, s]) => (a >= r || c <= p || b >= s || d <= q ? [[p, q, r, s]] : [[p, q, a, s], [c, q, r, s], [a, q, c, b], [a, d, c, s]].filter(([p2, q2, r2, s2]) => r2 - p2 > 1e-6 && s2 - q2 > 1e-6)));
  const m2 = panos.reduce((s, [a, b, c, d]) => s + (c - a) * (d - b), 0) * Math.hypot(1, m.alturas.pendiente);
  pon('tablero', 'Tablero del techo', `OSB de 11,1 mm sobre las vigas, ${Math.round(m2)} m². Amarra los muros entre sí`, { vigas: panos.map((r) => ({ r, baja: e.plancha, alto: Q.placa })) }, [['osb-11', m2], ['tornillo-osb', m2 * 20]], { m2 });
  return l;
}
