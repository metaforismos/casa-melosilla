// Caminar por el 3D: qué frena el paso y a dónde lleva un clic. Solo cálculo, en metros del plano (x, y) y sin pantalla.
import { tramo, altoTerreno, desnivel, cajas, seQueda, trozosDivisor, tabiqueBano } from './geometria.js';

export const OJOS = 1.6; // altura de la mirada sobre el piso
export const RADIO = 0.3; // lo más cerca que se llega a un muro
const LEJOS = [-40, -45, 75, 60]; // hasta dónde se camina

const seCruza = (v) => (v.tipo === 'ventana' ? v.abre === 'corredera' && !v.ante : true);
const alPiso = (m) => [...m.muros.filter((w) => !(w.base > 0)), ...tabiqueBano(m)];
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
  for (const q of m.muebles) if (q.tipo !== 'auto') for (const c of cajas(q)) if (c.z0 < 1.2 && c.z1 > 1.5 || ['tina', 'bodega'].includes(q.tipo)) s.push([c.x0, c.y0, c.x1, c.y1]);
  if (m.divisor) s.push(trozosDivisor(m.divisor)[0].rect);
  if (m.banoAfuera) { const { rect: [a, b, c, d], muro: g } = m.banoAfuera; s.push([a, b, c, b + g], [a, d - g, c, d], [c - g, m.bodega ? m.banoAfuera.tabique : b, c, d]); }
  if (m.bodega) { const { rect: [a, b, c, d], muro: g, sacos } = m.bodega; s.push([a, b, c, b + g], [a + g, d - g, c, d], [c - g, b, c, d], sacos.rect); }
  if (m.closetSolar) s.push(m.closetSolar.rect);
  if (m.estanque) { const { en: [x, y], radio: r } = m.estanque; s.push([x - r, y - r, x + r, y + r]); }
  if (m.quincho) s.push(m.quincho.rect);
  if (m.gas) s.push(m.gas.gabinete.rect, ...(m.gas.calefont ? [m.gas.calefont.rect] : []));
  if (m.piscina) s.push(m.piscina.rect);
  for (const { en: [x, y], tronco: t } of (m.arboles ?? []).filter(seQueda)) s.push([x - t / 2, y - t / 2, x + t / 2, y + t / 2]);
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
  const zona = m.exterior.find((e) => e.tipo !== 'jardin' && enRect(e.rect, x, y)); if (zona) return -0.02 + desnivel(zona, y);
  if (m.escalera && enRect(m.escalera.rect, x, y)) { const [, b, , d] = m.escalera.rect, abajo = altoTerreno(m, d) - m.alturas.losa; return -0.02 + ((abajo + 0.02) * (y - b)) / (d - b); }
  return altoTerreno(m, y, x) - m.alturas.losa;
}
export const bajoTecho = (m, x, y) => m.cuerpos.some((c) => enRect(c.rect, x, y)) || (!!m.bodega && enRect(m.bodega.rect, x, y)); // la bodega es una pieza cerrada

/**
 * Dónde se queda y qué se mira al cruzar una puerta: el medio de la pared del fondo o, en un pasillo, su lado más largo. Nunca hacia atrás.
 * En una pieza chica se entra apenas, para alcanzar a verla.
 */
function entrada(m, s, p, lado) {
  const k = p.h ? 1 : 0, o = 1 - k, c = [...p.centro], v = [0, 0];
  c[k] = lado > 0 ? p.rect[k + 2] + 0.1 : p.rect[k] - 0.1;
  const r = m.recintos.flatMap((q) => q.rects ?? []).find((q) => enRect(q, ...c)), fondo = r ? Math.abs((lado > 0 ? r[k + 2] : r[k]) - p.fijo) : 9;
  c[k] = p.fijo + lado * Math.min(0.9, Math.max(0.36, fondo * 0.36));
  const en = librar(s, c); v[k] = lado * 4;
  if (r) {
    const menos = en[o] - r[o], mas = r[o + 2] - en[o];
    if (fondo < 1.7 && r[o + 2] - r[o] > 3 * fondo) { v[k] = 0; v[o] = mas > menos ? mas : -menos; }
    else { const hay = Math.max(0.3, Math.abs((lado > 0 ? r[k + 2] : r[k]) - en[k])); v[k] = lado * hay; v[o] = Math.max(-1.7 * hay, Math.min(1.7 * hay, (mas - menos) / 2)); }
  }
  return { en, giro: Math.atan2(v[1], v[0]), inclina: -Math.min(0.42, Math.atan(0.4 / Math.hypot(...v))) };
}

/** Camino por varios puntos, con las esquinas redondeadas: `en(k)` da el lugar en la fracción `k` del recorrido. */
export function ruta(puntos) {
  const l = [0]; for (let i = 1; i < puntos.length; i++) l.push(l[i - 1] + Math.hypot(puntos[i][0] - puntos[i - 1][0], puntos[i][1] - puntos[i - 1][1]));
  const largo = l.at(-1), punto = (d) => { let i = 1; while (i < l.length - 1 && d > l[i]) i++; const f = (d - l[i - 1]) / (l[i] - l[i - 1] || 1); return [0, 1].map((j) => puntos[i - 1][j] + (puntos[i][j] - puntos[i - 1][j]) * f); };
  return { largo, en(k) { const d = k * largo, w = Math.min(0.35, d, largo - d), q = [-1, -0.5, 0, 0.5, 1].map((x) => punto(d + x * w)); return [0, 1].map((j) => q.reduce((a, b) => a + b[j], 0) / 5); } };
}

/** A dónde se camina al hacer clic en [x, y, z]: al piso, al otro lado de una puerta o cerca de lo que se tocó. */
export function destino(m, s, desde, [x, y, z]) {
  const alto = z - nivel(m, x, y), lleva = (p, piso) => ({ en: librar(s, p), piso });
  const p = puertas(m).find((q) => alto < q.dintel + 0.05 && enRect(q.rect, x, y, 0.06));
  if (p) {
    const k = p.h ? 1 : 0, lado = desde[k] < p.fijo ? 1 : -1, antes = [...p.centro];
    antes[k] = p.fijo - lado * Math.min(0.7, Math.abs(desde[k] - p.fijo));
    return { ...entrada(m, s, p, lado), piso: false, por: [antes] };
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
