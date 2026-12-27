// La luz de un momento real: dónde está el sol y cuánta luz de día llega a cada muro, piso y cielo de la casa, con sus rebotes.
// Es cálculo puro, sin pantalla: corre aparte (`dia-obrero.js`) y también en las pruebas. Cielo despejado siempre.
import { MARCO, tramo, altoTecho, altoVano, altoAutos, techosCostado, paneles, franjasDe, seQueda } from './geometria.js';

export const ANCHO = 16, ALTO = 12, TOPE = 3.7; // cada cara de una pieza se calcula en 16 × 12 puntos; los muros, hasta 3,70 m de alto
export const LUGAR = [-33.3, -71.4]; // Casablanca
const G = Math.PI / 180;

/* ---------- Hora y sol ---------- */

const partes = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Santiago', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
/** Fecha y hora de pared en Chile: { a, m, d, h } con la hora en decimales. */
export function enChile(f) { const p = Object.fromEntries(partes.formatToParts(f).map((q) => [q.type, +q.value])); return { a: p.year, m: p.month, d: p.day, h: p.hour + p.minute / 60 }; }
/** El instante en que los relojes de Chile marcan esa hora, con el horario de invierno o de verano que corresponda. */
export function momento(a, m, d, h) {
  const t = Date.UTC(a, m - 1, d, 0, Math.round(h * 60)), c = enChile(new Date(t + 4 * 36e5)), visto = Date.UTC(c.a, c.m - 1, c.d, 0, Math.round(c.h * 60));
  return new Date(2 * t + 4 * 36e5 - visto);
}
/** Alto del sol y hacia dónde está (desde el norte, hacia el oriente), en radianes. Fórmulas de la NOAA. */
export function sol(f, [lat, lon] = LUGAR) {
  const inicio = Date.UTC(f.getUTCFullYear(), 0, 1), dias = (f - inicio) / 864e5, g = (2 * Math.PI * (dias - 0.5)) / 365.25;
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const h = ((((dias % 1) * 1440 + eq + 4 * lon) / 4 - 180) * G), l = lat * G;
  const alto = Math.asin(Math.sin(l) * Math.sin(dec) + Math.cos(l) * Math.cos(dec) * Math.cos(h));
  return { alto, azimut: (Math.atan2(-Math.cos(dec) * Math.sin(h), Math.sin(dec) * Math.cos(l) - Math.cos(dec) * Math.cos(h) * Math.sin(l)) + 2 * Math.PI) % (2 * Math.PI) };
}
/** Hacia el sol en ejes de la casa. `frente` es hacia dónde mira el frente, en grados desde el norte: con la espalda al cerro, el oriente. */
export function haciaElSol({ alto, azimut }, frente = 90) { const g = azimut - (frente - 90) * G; return [Math.cos(alto) * Math.cos(g), Math.cos(alto) * Math.sin(g), Math.sin(alto)]; }
/** Luz de cielo despejado, en lux: la del sol de frente y la del cielo en el suelo (manual de la IES). Bajo el horizonte quedan el crepúsculo y, de noche, algo de luna. */
export function claridad(alto) {
  const s = Math.sin(alto);
  return alto > 0 ? { sol: 128000 * Math.exp(-0.21 / Math.max(s, 0.01)), cielo: 800 + 15500 * Math.sqrt(s) } : { sol: 0, cielo: Math.max(2.5, 800 * Math.exp((alto / G) * 0.9)) };
}
/** Cuánto asoma el sol sobre el cerro de atrás, de 0 a 1. */
export function sobreElCerro(m, [x, y, z]) { const p = Math.hypot(x, y), cerro = Math.atan((m.terreno?.pendiente ?? 0.24) * Math.max(0, -y / p)); return Math.min(1, Math.max(0, (Math.atan2(z, p) - cerro) / (1.5 * G) + 0.5)); }

/* ---------- La casa como piezas unidas por vanos ---------- */

const LADOS = ['O', 'E', 'N', 'S']; // caras 0 a 3; 4 es el piso y 5, el cielo
const ROCE = 0.02;
/** Cuánto vidrio queda en una ventana cuya hoja lleva marco de PVC (V48), comparado con el bastidor de 5 cm que ya cuenta el 0,62. */
function conMarco(m, v) {
  const h = v.hoja ?? (v.abre ? v : null); if (!m.interior?.hojas || !h) return 1;
  const w = h.a - h.de, z = v.dintel - (h.ante ?? v.ante), limpio = (e) => (w - 2 * e) * (z - 2 * e), todo = (v.a - v.de) * (v.dintel - v.ante);
  return 1 - (limpio(0.05) - limpio(MARCO)) / (todo - w * z + limpio(0.05));
}

/** Cada rectángulo de cada recinto, con su cielo y los vanos de sus cuatro lados. `abierta(clave)` dice si esa puerta está abierta. */
export function piezas(m, abierta = () => false) {
  const { cielo, techoAlto, pendiente, espesorTecho } = m.alturas;
  const P = m.recintos.flatMap((r) => r.rects.map((rect) => {
    const inclinado = m.cieloInclinado?.includes(r.id), baja = m.cieloRaso?.recintos.includes(r.id) ? m.cieloRaso.bajo : 0;
    return { id: r.id, rect, a: rect[0], b: rect[1], c: rect[2], d: rect[3], c0: inclinado ? techoAlto - espesorTecho - baja : cielo, c1: inclinado ? -pendiente : 0, piso: r.piso, vanos: [[], [], [], [], [], []] };
  })), fuera = [];
  const pieza = (x, y) => P.findIndex(({ rect: [a, b, c, d] }) => x > a - ROCE && x < c + ROCE && y > b - ROCE && y < d + ROCE);
  const techoDe = (p, y) => P[p].c0 + P[p].c1 * y;
  // Rectángulos que se tocan: paso libre, salvo el muro que cuelga sobre él.
  P.forEach((p, i) => P.forEach((q, j) => {
    if (i === j) return;
    for (const [k, eje] of [[1, 0], [3, 1]]) { // el lado E o S de p contra el O o N de q
      if (Math.abs(p.rect[eje + 2] - q.rect[eje]) > ROCE) continue;
      const o = 1 - eje, de = Math.max(p.rect[o], q.rect[o]), a = Math.min(p.rect[o + 2], q.rect[o + 2]), linea = p.rect[eje + 2];
      if (a - de < 0.05) continue;
      let z1 = 9;
      for (const w of m.muros) { const t = tramo(w); if (w.base && t.h === (eje === 1) && Math.abs(t.fijo - linea) < 0.15 && t.ini < a && t.fin > de) z1 = w.base; }
      const v = { de, a, z0: 0, z1, z1b: z1, t: 1, esp: 0 };
      p.vanos[k].push({ ...v, va: j }); q.vanos[k - 1].push({ ...v, va: i });
    }
  }));
  for (const w of m.muros) { const t = tramo(w); w.vanos.forEach((v, n) => {
    const clave = `${w.id}:${n}`, vidrio = v.tipo === 'ventana' || v.vidriada;
    if (!vidrio && !abierta(clave)) return;
    const medio = (v.de + v.a) / 2, lado = (s) => pieza(...(t.h ? [medio, t.fijo + s * (t.esp / 2 + 0.05)] : [t.fijo + s * (t.esp / 2 + 0.05), medio])), [p, q] = [lado(-1), lado(1)];
    const base = { de: v.de, a: v.a, z0: v.ante ?? 0, z1: v.dintel, z1b: v.dintelA ?? v.dintel, esp: t.esp, clave };
    for (const [i, j, k] of [[p, q, t.h ? 3 : 1], [q, p, t.h ? 2 : 0]]) if (i >= 0) {
      const o = { ...base, va: j, t: !vidrio ? 1 : j >= 0 ? 0.85 : (v.traslucido ? 0.5 : 0.62) * conMarco(m, v) }; // lo que pasa por el vidrio, con su marco y algo de polvo
      if (j < 0) { o.luz = fuera.length; fuera.push({ pieza: i, lado: k, v: o }); }
      P[i].vanos[k].push(o);
    }
  }); }
  // Lucarnas: un vano en el cielo, con el pozo que sube hasta el vidrio. Pasa menos que por una ventana (0,49): junto al marco, acostado junta hojas y polvo.
  for (const { rect: [de, b, a, d], brocal } of m.lucarnas ?? []) {
    const p = pieza((de + a) / 2, (b + d) / 2), v = { de, a, z0: b, z1: d, z1b: d, esp: altoTecho(m, b) + brocal - techoDe(p, b), va: -1, t: 0.49, luz: fuera.length };
    fuera.push({ pieza: p, lado: 5, v }); P[p].vanos[5].push(v);
  }
  return { P, fuera, pieza, techoDe };
}

/* ---------- Trazar un rayo por la casa ---------- */

let hp = 0, hf = 0, hx = 0, hy = 0, hz = 0, ht = 0, hv = 0; // dónde pegó: pieza (-1 afuera), cara, punto, cuánto pasó por los vidrios y por qué vano salió
function trazar(P, p, x, y, z, dx, dy, dz) {
  ht = 1;
  for (let n = 0; n < 14; n++) {
    const r = P[p], c0 = r.c0, c1 = r.c1;
    let t = 1e9, f = 4;
    if (dx > 1e-9) { t = (r.c - x) / dx; f = 1; } else if (dx < -1e-9) { t = (r.a - x) / dx; f = 0; }
    if (dy > 1e-9) { const u = (r.d - y) / dy; if (u < t) { t = u; f = 3; } } else if (dy < -1e-9) { const u = (r.b - y) / dy; if (u < t) { t = u; f = 2; } }
    if (dz < 0) { const u = -z / dz; if (u < t) { t = u; f = 4; } }
    const sube = dz - c1 * dy; if (sube > 1e-9) { const u = (c0 + c1 * y - z) / sube; if (u < t) { t = u; f = 5; } }
    if (t < 0) t = 0;
    x += dx * t; y += dy * t; z += dz * t;
    hp = p; hf = f; hx = x; hy = y; hz = z;
    if (f === 5) for (const v of r.vanos[5]) if (x > v.de && x < v.a && y > v.z0 && y < v.z1) { // sube por el pozo: si toca su costado, ahí termina
      const k = v.esp / sube, x1 = x + dx * k, y1 = y + dy * k; if (!(x1 > v.de && x1 < v.a && y1 > v.z0 && y1 < v.z1)) return;
      ht *= v.t; hp = -1; hv = v.luz; hx = x1; hy = y1; hz = z + dz * k; return;
    }
    if (f > 3) return;
    const l = f < 2 ? y : x, dl = f < 2 ? dy : dx, dn = Math.abs(f < 2 ? dx : dy), lista = r.vanos[f];
    let v = null;
    for (let i = 0; i < lista.length; i++) { const q = lista[i]; if (l > q.de && l < q.a && z > q.z0 && z < q.z1 + ((q.z1b - q.z1) * (l - q.de)) / (q.a - q.de)) { v = q; break; } }
    if (!v) return;
    // Cruza el espesor del muro: si toca el canto del vano, ahí termina.
    const k = v.esp / dn, l1 = l + dl * k, z1 = z + dz * k;
    if (v.esp && !(l1 > v.de && l1 < v.a && z1 > v.z0 && z1 < v.z1 + ((v.z1b - v.z1) * (l1 - v.de)) / (v.a - v.de))) return;
    ht *= v.t; x += dx * k; y += dy * k; z = z1;
    if (v.va < 0) { hp = -1; hv = v.luz; hx = x; hy = y; hz = z; return; }
    p = v.va; const s = P[p]; // entra justo por el borde de la pieza vecina
    if (f === 0) x = s.c; else if (f === 1) x = s.a; else if (f === 2) y = s.d; else y = s.b;
    if (z > s.c0 + s.c1 * y) return;
  }
}

/** El lugar que uno tiene delante, a un paso y medio a lo más, sin atravesar muros ni puertas cerradas. */
export function adelante({ P, pieza }, x, y, giro, largo = 1.5) {
  const p = pieza(x, y); if (p < 0) return [x, y];
  const c = Math.cos(giro), s = Math.sin(giro); trazar(P, p, x, y, 1.2, c, s, 0);
  const d = Math.min(largo, Math.max(0, Math.hypot(hx - x, hy - y) - 0.25)); return [x + c * d, y + s * d];
}

/* ---------- Lo de afuera ---------- */

/** Copas de los árboles como esferas achatadas: [x, y, alto del centro, radio, medio alto]. `plantas` viene de `plantar`. */
export function copas(m, plantas, especies, nivel) {
  const l = plantas.filter((a) => !a.lejos && especies[a.tipo]).map((a) => { const { alto, copa } = especies[a.tipo], h = alto * a.e, z = nivel(a.en[1], a.en[0]); return [...a.en, z + h * 0.64, copa * a.e * 0.46, h * 0.36]; });
  for (const { en, alto, copa } of (m.arboles ?? []).filter(seQueda)) l.push([...en, nivel(en[1], en[0]) + alto * 0.68, copa * 0.46, alto * 0.32]);
  return l;
}
/** Cuánto pasa entre las hojas por ese camino: cada copa deja un quinto. */
function entreHojas(C, x, y, z, dx, dy, dz) {
  let pasa = 1;
  for (let i = 0; i < C.length; i++) {
    const c = C[i], k = c[3] / c[4], ox = c[0] - x, oy = c[1] - y, oz = (c[2] - z) * k, ez = dz * k, a = dx * dx + dy * dy + ez * ez, b = ox * dx + oy * dy + oz * ez;
    if (b > 0 && ox * ox + oy * oy + oz * oz - (b * b) / a < c[3] * c[3]) { pasa *= 0.2; if (pasa < 0.02) return 0; }
  }
  return pasa;
}
/** Techos de la terraza y de los autos, uno o dos: el vidrio deja pasar casi toda la luz y el policarbonato opal, la mitad; la plancha y los paneles, nada; el paño abierto, toda. */
export const bajoElAlero = (m, x, y, z, dx, dy, dz) => (dz <= 0 ? 1 : techosCostado(m).reduce((pasa, t) => pasa && pasa * pasaPor(t, x, y, z, dx, dy, dz), 1));
function pasaPor(t, x, y, z, dx, dy, dz) {
  const u = (altoAutos(t, x) - z) / (dz + t.pendiente * dx); if (u < 0) return 1;
  const X = x + dx * u, Y = y + dy * u, en = ([a, b, c, d]) => X > a && X < c && Y > b && Y < d;
  if (!en(t.rect) || (t.abierto && en(t.abierto))) return 1;
  return !t.modulos || (t.placa && en(t.placa)) || (t.plancha && en(t.plancha)) || franjasDe(t).some(en) || paneles(t).some(([a, b, c, d]) => en([a, b, c, d])) ? 0 : t.lamina ? 0.5 : 0.72;
}

/* ---------- Luz en cada superficie ---------- */

const PARED = [0.78, 0.77, 0.74], CIELO = [0.82, 0.81, 0.79], PISO = { humedo: [0.3, 0.27, 0.23] }, MADERA = [0.44, 0.36, 0.27];
const N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
/** Color del sol según su altura: naranja al borde del cerro, casi blanco a mediodía. */
export function tonoSol(alto) { const k = Math.min(1, Math.max(0, alto / (32 * G))), c = [1.5 - 0.44 * k, 0.86 + 0.14 * k, 0.34 + 0.44 * k ** 0.6], l = lum(...c); return c.map((v) => v / l); }
const AZUL = [0.86, 1.01, 1.31];

/**
 * Reparte la luz del momento por la casa. Devuelve `luz`: por cada pieza y cara, 16 × 12 puntos con rojo, verde y azul en lux (cielo y rebotes, sin el sol
 * directo, que el 3D dibuja con su sombra) y, aparte, el sol directo que cae ahí. `lamparas` son [x, y, alto, lúmenes]; con `verLampara` va también su luz directa.
 */
export function repartir({ m, abiertas = [], dir, solLux, cieloLux, copas: C = [], lamparas = [], verLampara = false, rayos = 1 }) {
  const lista = new Set(abiertas), { P, fuera } = piezas(m, (k) => lista.has(k)), n = P.length * 6 * ANCHO * ALTO;
  let semilla = 12345; const azar = () => { semilla = (semilla + 0x6d2b79f5) | 0; let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const directa = new Float32Array(n * 3), solar = new Float32Array(n), lampara = new Float32Array(n), brillo = new Float32Array(n * 3), rebote = new Float32Array(n * 3);
  const [sx, sy, sz] = dir, tono = tonoSol(Math.asin(sz)), suelo = cieloLux + solLux * Math.max(0, sz);
  // Cielo despejado: más claro hacia el horizonte y alrededor del sol. Se ajusta para que en el suelo sume los lux del momento.
  const forma = (x, y, z) => 1 + 0.7 * (1 - z) + 3 * Math.exp(-4.5 * Math.acos(Math.min(1, Math.max(-1, x * sx + y * sy + z * sz))));
  let suma = 0; for (let i = 0; i < 400; i++) { const u = (i + 0.5) / 400, a = i * 2.39996, s = Math.sqrt(u); suma += forma(Math.cos(a) * s, Math.sin(a) * s, Math.sqrt(1 - u)); }
  const L0 = cieloLux / ((suma / 400) * Math.PI), pend = m.terreno?.pendiente ?? 0.24;
  const FOLLAJE = [0.05, 0.065, 0.035].map((v) => (v * (cieloLux + solLux * 0.35)) / Math.PI), TIERRA = [0.2, 0.17, 0.13].map((v) => (v * (cieloLux * 0.8 + solLux * Math.max(0, sz) * 0.5)) / Math.PI);
  // Lo que se ve desde cada ventana, en 48 × 16 direcciones: cielo, copas o suelo.
  const AZ = 48, EL = 16, vista = fuera.map(({ pieza, lado, v }) => {
    const r = P[pieza].rect, l = (v.de + v.a) / 2, medio = (v.z0 + v.z1) / 2, z = lado === 5 ? P[pieza].c0 + P[pieza].c1 * medio + v.esp : medio, x = lado > 1 ? l : lado ? r[2] + v.esp : r[0] - v.esp, y = lado === 5 ? medio : lado < 2 ? l : lado === 3 ? r[3] + v.esp : r[1] - v.esp, q = new Float32Array(AZ * EL);
    for (let j = 0; j < EL; j++) for (let i = 0; i < AZ; i++) { const e = ((j + 0.5) / EL) * 1.5708, a = ((i + 0.5) / AZ) * 6.28319, c = Math.cos(e), dx = c * Math.cos(a), dy = c * Math.sin(a), dz = Math.sin(e); q[j * AZ + i] = dz < -dy * pend ? 0 : entreHojas(C, x, y, z, dx, dy, dz) * bajoElAlero(m, x, y, z, dx, dy, dz); }
    return q;
  });
  const cielo = new Float64Array(3);
  const mirarAfuera = (w, dx, dy, dz) => {
    if (dz <= 0) { cielo.set(TIERRA); return; }
    const j = Math.min(EL - 1, (Math.asin(Math.min(1, dz)) / 1.5708) * EL | 0), i = ((Math.atan2(dy, dx) / 6.28319 + 1) % 1) * AZ | 0, k = vista[w][j * AZ + i], q = k * L0 * forma(dx, dy, dz);
    for (let c = 0; c < 3; c++) cielo[c] = q * AZUL[c] + (1 - k) * FOLLAJE[c];
  };
  // Hasta qué ventanas se puede ver desde cada pieza, pasando por tres vanos a lo más.
  const llega = P.map((_, i) => { const d = new Map([[i, 0]]), cola = [i]; for (const p of cola) if (d.get(p) < 3) for (const v of P[p].vanos.flat()) if (v.va >= 0 && !d.has(v.va)) { d.set(v.va, d.get(p) + 1); cola.push(v.va); } return fuera.flatMap((w, k) => (d.has(w.pieza) ? [[k, d.get(w.pieza)]] : [])); });
  const albedo = (p, f) => (f < 4 ? PARED : f === 5 ? CIELO : PISO[P[p].piso] ?? MADERA);

  let qx = 0, qy = 0, qz = 0;
  const punto = (p, f, i, j) => { // un punto dentro del cuadro (i, j) de una cara
    const { a, b, c, d, c0, c1 } = P[p], u = Math.min(0.995, Math.max(0.005, (i + azar()) / ANCHO)), v = (j + azar()) / ALTO;
    qx = f === 0 ? a : f === 1 ? c : a + u * (c - a); qy = f === 2 ? b : f === 3 ? d : f < 2 ? b + u * (d - b) : b + Math.min(0.995, Math.max(0.005, v)) * (d - b);
    const alto = c0 + c1 * qy; qz = f === 4 ? 0 : f === 5 ? alto : Math.min(v * TOPE, alto - 0.03);
  };
  const CIELOS = Math.max(1, Math.round(4 * rayos)), SOLES = Math.max(2, Math.round(4 * rayos));
  for (let p = 0, o = 0; p < P.length; p++) for (let f = 0; f < 6; f++) for (let j = 0; j < ALTO; j++) for (let i = 0; i < ANCHO; i++, o++) {
    const [nx, ny, nz] = N[f];
    for (const [k, saltos] of llega[p]) {
      const w = fuera[k], { v, lado } = w, { rect: r, c0, c1 } = P[w.pieza], arriba = lado === 5, veces = saltos ? Math.max(1, CIELOS >> 1) : CIELOS;
      for (let s = 0; s < veces; s++) {
        punto(p, f, i, j); const x = qx, y = qy, z = qz, l = v.de + azar() * (v.a - v.de), z1 = v.z1 + ((v.z1b - v.z1) * (l - v.de)) / (v.a - v.de), h = v.z0 + ((s + azar()) / veces) * (z1 - v.z0);
        let dx = (lado > 1 ? l : lado ? r[2] : r[0]) - x, dy = (arriba ? h : lado < 2 ? l : lado === 3 ? r[3] : r[1]) - y, dz = (arriba ? c0 + c1 * h : h) - z; const r2 = Math.max(0.04, dx * dx + dy * dy + dz * dz), g = Math.hypot(dx, dy, dz) || 1; dx /= g; dy /= g; dz /= g;
        const coseno = dx * nx + dy * ny + dz * nz; if (coseno <= 0) continue;
        trazar(P, p, x, y, z, dx, dy, dz); if (hp >= 0 || hv !== k) continue;
        mirarAfuera(k, dx, dy, dz);
        const e = (ht * coseno * Math.abs(arriba ? dz - c1 * dy : lado < 2 ? dx : dy) * (v.a - v.de) * (z1 - v.z0)) / r2 / veces;
        for (let c = 0; c < 3; c++) directa[o * 3 + c] += cielo[c] * e;
      }
    }
    const deFrente = sx * nx + sy * ny + sz * nz;
    if (solLux > 0 && deFrente > 0) for (let s = 0; s < SOLES; s++) {
      punto(p, f, i, j); trazar(P, p, qx, qy, qz, sx, sy, sz);
      if (hp < 0) solar[o] += (solLux * deFrente * ht * entreHojas(C, hx, hy, hz, sx, sy, sz) * bajoElAlero(m, hx, hy, hz, sx, sy, sz)) / SOLES;
    }
    for (const [lx, ly, lz, lm] of lamparas) {
      punto(p, f, i, j); const dx = lx - qx, dy = ly - qy, dz = lz - qz, g = Math.hypot(dx, dy, dz) || 1, coseno = (dx * nx + dy * ny + dz * nz) / g; if (coseno <= 0 || dz <= 0) continue;
      // Se traza desde la superficie hacia la lámpara: si el rayo sigue más allá de ella sin chocar antes, le llega.
      trazar(P, p, qx, qy, qz, dx / g, dy / g, dz / g); if (hp >= 0 && Math.hypot(hx - qx, hy - qy, hz - qz) < g - 0.08) continue;
      lampara[o] += ((lm / Math.PI) * (dz / g) * coseno) / Math.max(0.15, g * g);
    }
  }
  // Rebotes: cada superficie recoge lo que devuelven las que ve, varias veces, hasta que casi no cambia.
  const CALIDA = [1.13, 0.98, 0.74], tomar = (vueltas, cuantos, destino) => {
    for (let vuelta = 0; vuelta < vueltas; vuelta++) {
      for (let p = 0, o = 0; p < P.length; p++) for (let f = 0; f < 6; f++) { const al = albedo(p, f); for (let k = 0; k < ANCHO * ALTO; k++, o++) for (let c = 0; c < 3; c++) brillo[o * 3 + c] = al[c] * (directa[o * 3 + c] + solar[o] * tono[c] + lampara[o] * CALIDA[c] + rebote[o * 3 + c]); }
      for (let p = 0, o = 0; p < P.length; p++) for (let f = 0; f < 6; f++) for (let j = 0; j < ALTO; j++) for (let i = 0; i < ANCHO; i++, o++) {
        let R = 0, V = 0, A = 0; const gira = azar(), corre = azar();
        for (let s = 0; s < cuantos; s++) {
          const u = (s + corre) / cuantos, a = (s * 0.618034 + gira) * 6.28319, g = Math.sqrt(u), e = Math.cos(a) * g, h = Math.sin(a) * g, k = Math.sqrt(1 - u);
          punto(p, f, i, j);
          if (f < 2) trazar(P, p, qx, qy, qz, f ? -k : k, e, h); else if (f < 4) trazar(P, p, qx, qy, qz, e, f === 2 ? k : -k, h); else trazar(P, p, qx, qy, qz, e, h, f === 4 ? k : -k);
          if (hp < 0) continue; // lo que viene de afuera ya se contó
          const h1 = P[hp], U = hf < 2 ? (hy - h1.b) / (h1.d - h1.b) : (hx - h1.a) / (h1.c - h1.a), W = hf < 4 ? hz / TOPE : (hy - h1.b) / (h1.d - h1.b);
          const q = 3 * ((((hp * 6 + hf) * ALTO + Math.min(ALTO - 1, Math.max(0, W * ALTO | 0))) * ANCHO) + Math.min(ANCHO - 1, Math.max(0, U * ANCHO | 0)));
          R += brillo[q] * ht; V += brillo[q + 1] * ht; A += brillo[q + 2] * ht;
        }
        destino[o * 3] = R / cuantos; destino[o * 3 + 1] = V / cuantos; destino[o * 3 + 2] = A / cuantos;
      }
      if (destino !== rebote) return;
    }
  };
  tomar(rayos < 0.5 ? 4 : 7, Math.max(6, Math.round(10 * rayos)), rebote);
  const final = new Float32Array(n * 3); tomar(1, Math.max(16, Math.round(64 * rayos)), final);
  // Se junta todo y se suaviza dentro de cada cara, sin cruzar esquinas.
  const luz = new Float32Array(n * 4), total = (o, c) => directa[o * 3 + c] + final[o * 3 + c] + (verLampara ? lampara[o] * CALIDA[c] : 0);
  for (let t = 0; t < P.length * 6; t++) { const b = t * ANCHO * ALTO; for (let j = 0; j < ALTO; j++) for (let i = 0; i < ANCHO; i++) {
    const o = b + j * ANCHO + i; let peso = 0;
    for (let y = Math.max(0, j - 1); y <= Math.min(ALTO - 1, j + 1); y++) for (let x = Math.max(0, i - 1); x <= Math.min(ANCHO - 1, i + 1); x++) { const k = (x === i ? 2 : 1) * (y === j ? 2 : 1), q = b + y * ANCHO + x; peso += k; for (let c = 0; c < 3; c++) luz[o * 4 + c] += k * total(q, c); }
    for (let c = 0; c < 3; c++) luz[o * 4 + c] /= peso;
    luz[o * 4 + 3] = solar[o];
  } }
  // Promedio de cada pieza, para acomodar el ojo: lo que devuelven sus muros y su piso.
  const media = P.map((_, p) => { let s = 0, k = 0; for (let f = 0; f < 5; f++) for (let j = 0; j < (f < 4 ? 8 : ALTO); j++) for (let i = 0; i < ANCHO; i++, k++) { const o = 4 * (((p * 6 + f) * ALTO + j) * ANCHO + i); s += lum(luz[o], luz[o + 1], luz[o + 2]); } return s / k; });
  // Los rincones: el piso más oscuro de cada pieza, sin contar el décimo más oscuro.
  const rincon = P.map((_, p) => { const b = 4 * (p * 6 + 4) * ALTO * ANCHO, l = Array.from({ length: ALTO * ANCHO }, (_, i) => lum(luz[b + 4 * i], luz[b + 4 * i + 1], luz[b + 4 * i + 2])).sort((x, y) => x - y); return l[l.length / 10 | 0]; });
  return { luz, media, rincon, cajas: P.map((p) => ({ id: p.id, rect: p.rect, c0: p.c0, c1: p.c1 })), suelo };
}
/** Lux que llegan al piso en un punto: [cielo y rebotes, sol directo]. Nada si el punto está afuera. */
export function enElPiso({ luz, cajas }, x, y) {
  const p = cajas.findIndex(({ rect: [a, b, c, d] }) => x > a - 0.07 && x < c + 0.07 && y > b - 0.07 && y < d + 0.07); if (p < 0) return null;
  const { rect: [a, b, c, d] } = cajas[p], en = (v, n) => Math.min(n - 1, Math.max(0, v * n | 0)), o = 4 * (((p * 6 + 4) * ALTO + en((y - b) / (d - b), ALTO)) * ANCHO + en((x - a) / (c - a), ANCHO));
  return { pieza: p, id: cajas[p].id, cielo: lum(luz[o], luz[o + 1], luz[o + 2]), sol: luz[o + 3] };
}
