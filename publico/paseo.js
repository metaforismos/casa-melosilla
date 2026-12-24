// Caminar por el 3D: qué frena el paso y a dónde lleva un clic. Solo cálculo, en metros del plano (x, y) y sin pantalla.
import { tramo, altoTerreno, cajas } from './geometria.js';

export const OJOS = 1.6; // altura de la mirada sobre el piso
export const RADIO = 0.3; // lo más cerca que se llega a un muro
const LEJOS = [-40, -45, 75, 60]; // hasta dónde se camina

const seCruza = (v) => (v.tipo === 'ventana' ? v.abre === 'corredera' && !v.ante : true);
const alPiso = (m) => m.muros.filter((w) => !(w.base > 0));
const enRect = ([a, b, c, d], x, y, e = 0) => x > a - e && x < c + e && y > b - e && y < d + e;

/** Rectángulos que no se atraviesan: muros sin sus puertas, muebles altos, el muro de la terraza, el quincho, la piscina y los troncos. */
export function solidos(m) {
  const s = [];
  for (const w of alPiso(m)) {
    const t = tramo(w), e = t.esp / 2;
    let l = t.ini;
    const hasta = (f) => { if (f - l > 0.01) s.push(t.h ? [l, t.fijo - e, f, t.fijo + e] : [t.fijo - e, l, t.fijo + e, f]); };
    for (const v of w.vanos.filter(seCruza).sort((p, q) => p.de - q.de)) { hasta(v.de); l = v.a; }
    hasta(t.fin);
  }
  for (const q of m.muebles) if (q.tipo !== 'auto') for (const c of cajas(q)) if (c.z0 < 1.2 && c.z1 > 1.5 || q.tipo === 'tina') s.push([c.x0, c.y0, c.x1, c.y1]);
  if (m.divisor) s.push(m.divisor.rect);
  if (m.quincho) s.push(m.quincho.rect);
  if (m.piscina) s.push(m.piscina.rect);
  for (const { en: [x, y], tronco: t, choca } of m.arboles ?? []) if (!choca) s.push([x - t / 2, y - t / 2, x + t / 2, y + t / 2]);
  return s;
}

/** Puertas y pasos: el hueco, su centro y hacia dónde se cruzan. */
export const puertas = (m) => alPiso(m).flatMap((w) => w.vanos.filter(seCruza).map((v) => {
  const t = tramo(w), e = t.esp / 2, l = (v.de + v.a) / 2;
  return { h: t.h, fijo: t.fijo, dintel: v.dintel, centro: t.h ? [l, t.fijo] : [t.fijo, l], rect: t.h ? [v.de, t.fijo - e, v.a, t.fijo + e] : [t.fijo - e, v.de, t.fijo + e, v.a] };
}));

const topa = (s, x, y) => s.find((r) => enRect(r, x, y, RADIO - 1e-6));

/** Cuánto se ha entrado al margen de un muro; cero o menos es estar libre. */
const hondura = ([a, b, c, d], x, y) => Math.min(x - a, c - x, y - b, d - y) + RADIO;

/** Avanza (dx, dy) y, si hay un muro, se desliza a lo largo de él. Quien parte pegado a uno puede alejarse, no acercarse. */
export function mover(s, [x, y], dx, dy) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.1)), libre = (p, q) => s.every((r) => hondura(r, p, q) <= Math.max(0, hondura(r, x, y)) + 1e-6);
  for (let i = 0; i < n; i++) {
    if (libre(x + dx / n, y)) x += dx / n;
    if (libre(x, y + dy / n)) y += dy / n;
  }
  return [Math.min(LEJOS[2], Math.max(LEJOS[0], x)), Math.min(LEJOS[3], Math.max(LEJOS[1], y))];
}

/** El punto libre más cercano: saca de un muro o de un mueble. */
export function librar(s, [x, y]) {
  if (!topa(s, x, y)) return [x, y];
  for (let r = 0.05; r < 3; r += 0.05) for (let i = 0; i < 24; i++) {
    const g = (i * Math.PI) / 12, p = [x + r * Math.cos(g), y + r * Math.sin(g)];
    if (!topa(s, ...p)) return p;
  }
  return [x, y];
}

/** Nivel del piso bajo un punto: la casa, las terrazas o el terreno. */
export function nivel(m, x, y) {
  if (m.cuerpos.some((c) => enRect(c.rect, x, y))) return 0;
  if (m.exterior.some((e) => e.tipo !== 'jardin' && enRect(e.rect, x, y))) return -0.02;
  return altoTerreno(m, y, x) - m.alturas.losa;
}
export const bajoTecho = (m, x, y) => m.cuerpos.some((c) => enRect(c.rect, x, y));

/** A dónde se camina al hacer clic en [x, y, z]: al piso, al otro lado de una puerta o cerca de lo que se tocó. */
export function destino(m, s, desde, [x, y, z]) {
  const alto = z - nivel(m, x, y), lleva = (p, piso) => ({ en: librar(s, p), piso });
  const p = puertas(m).find((q) => alto < q.dintel + 0.05 && enRect(q.rect, x, y, 0.06));
  if (p) {
    const k = p.h ? 1 : 0, lado = desde[k] < p.fijo ? 1 : -1, c = [...p.centro];
    c[k] = p.fijo + lado * 0.9;
    return { ...lleva(c, false), giro: p.h ? (lado * Math.PI) / 2 : lado > 0 ? 0 : Math.PI }; // se entra mirando hacia adentro
  }
  if (alto < 0.2) return Math.hypot(x - desde[0], y - desde[1]) < 60 ? lleva([x, y], true) : null;
  const d = Math.hypot(x - desde[0], y - desde[1]);
  if (alto > 2.3 && bajoTecho(m, x, y) && z < 4 && d < 8 && bajoTecho(m, ...desde)) return null; // el cielo
  if (d < 1.2 || d > 60) return null;
  return lleva([x - ((x - desde[0]) / d) * 0.9, y - ((y - desde[1]) / d) * 0.9], false);
}

/** A dónde se baja al hacer clic desde el aire: a ese lugar o, si es un muro o un mueble, unos pasos antes y mirándolo. */
export function bajada(m, s, desde, [x, y, z]) {
  const alto = z - nivel(m, x, y);
  if (alto < 0.2 || (alto > 2.3 && bajoTecho(m, x, y))) return { en: librar(s, [x, y]), piso: true };
  const d = Math.hypot(x - desde[0], y - desde[1]) || 1, u = (desde[0] - x) / d, v = (desde[1] - y) / d;
  const [a, b] = librar(s, [x + u * 0.4, y + v * 0.4]);
  let k = 0;
  while (k < 3 && !topa(s, a + u * (k + 0.1), b + v * (k + 0.1))) k += 0.1;
  const en = [a + u * k, b + v * k];
  return { en, piso: true, giro: Math.atan2(y - en[1], x - en[0]) };
}

/** Metros libres al frente, hasta 12. */
export function despejado(s, [x, y], giro) {
  let d = 0;
  while (d < 12 && !topa(s, x + d * Math.cos(giro), y + d * Math.sin(giro))) d += 0.2;
  return d;
}
/** Al caer en un lugar nuevo se conserva la dirección, salvo que quede de cara a un muro: ahí se mira hacia lo más abierto. */
export function mirarAbierto(s, p, giro) {
  if (despejado(s, p, giro) >= 2) return giro;
  const l = Array.from({ length: 16 }, (_, i) => giro + (i * Math.PI) / 8);
  return l.reduce((a, b) => (despejado(s, p, b) > despejado(s, p, a) + 0.1 ? b : a));
}

/** ¿El giro viene de la rueda de un mouse y no de dos dedos en el trackpad? La rueda avanza de a pasos de 120. */
export const esRueda = (e) => e.deltaMode !== 0 || (!e.deltaX && !!e.deltaY && !!e.wheelDeltaY && e.wheelDeltaY % 120 === 0 && e.wheelDeltaY !== -3 * e.deltaY);
