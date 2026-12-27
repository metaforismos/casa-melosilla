// Cuánta luz dan los focos de cada pieza de noche: directa punto por punto (foco difuso) más un rebote parejo.
// Uso: node docs/revision/calculos/luz/focos.mjs [v47]. Es una guía para decidir cuántos poner, no un estudio de iluminación.
import { readFileSync } from 'node:fs';
import { focosDe } from '../../../../publico/electrico.js';
import { altoAutos, altoCielo, trozosDivisor } from '../../../../publico/geometria.js';

const MANTENCION = 0.8, REBOTE = 0.55, PLANO = 0.75; // pérdida con los años, reflexión media (tabla y cielo blancos, piso y muebles) y alto de medida
export function luzDePiezas(m, lumen = (l) => l.lumen ?? (l.ip ? m.electrico.sellado?.lumen : m.electrico.foco?.lumen) ?? 450) {
  const alto = ([, y], r) => altoCielo(m, r, y);
  return m.recintos.map((r) => {
    const en = ([x, y]) => r.rects.some(([a, b, c, d]) => x > a && x < c && y > b && y < d), luces = m.electrico.luces.filter((l) => !l.tipo).flatMap((l) => focosDe(m, l).filter(en).map((f) => ({ f, lm: lumen(l) * MANTENCION, z: alto(f, r) })));
    const piso = r.rects.reduce((s, [a, b, c, d]) => s + (c - a) * (d - b), 0), h = r.rects.reduce((s, [a, b, c, d]) => s + (c - a) * (d - b) * alto([0, (b + d) / 2], r), 0) / piso, muros = r.rects.reduce((s, [a, b, c, d]) => s + 2 * (c - a + d - b), 0) * h;
    const lm = luces.reduce((s, q) => s + q.lm, 0), rebote = (lm * REBOTE) / ((2 * piso + muros) * (1 - REBOTE));
    const lux = ([x, y], z = PLANO) => rebote + luces.reduce((s, q) => { const k = q.z - z, d2 = (x - q.f[0]) ** 2 + (y - q.f[1]) ** 2 + k * k; return s + (q.lm / Math.PI) * (k * k) / (d2 * d2); }, 0);
    const pts = r.rects.flatMap(([a, b, c, d]) => { const l = []; for (let x = a + 0.3; x < c - 0.25; x += 0.2) for (let y = b + 0.3; y < d - 0.25; y += 0.2) l.push(lux([x, y])); return l; });
    return { id: r.id, m2: piso, focos: luces.length, media: pts.reduce((s, v) => s + v, 0) / pts.length, minima: Math.min(...pts), lux };
  });
}
/** Lo mismo en el piso de afuera, solo luz directa, con la sombra de los autos (1,50 m de alto), del muro y del baño exterior. Devuelve los lux de un punto y el resumen de una franja sin contar lo que ocupan los autos. */
export function luzDeAfuera(m) {
  const t = m.techoAutos, e = m.electrico.afuera, lm = e.lumen * MANTENCION, z = (x, y) => altoAutos(t, x, y) - t.perfil[1] - e.fondo, autos = m.muebles.filter((q) => q.tipo === 'auto').map((q) => q.rect), cajas = [...autos.map((r) => [...r, 1.5]), ...trozosDivisor(m.divisor).map((q) => [...q.rect, q.z1]), ...[m.banoAfuera, m.bodega, m.closetSolar].filter(Boolean).map((q) => [...q.rect, q.alto])];
  const tapa = (p, q) => cajas.some(([a, b, c, d, h]) => { let t0 = 0, t1 = 1; for (const [o, f, lo, hi] of [[p[0], q[0], a, c], [p[1], q[1], b, d], [p[2], q[2], 0, h]]) { const k = f - o; if (Math.abs(k) < 1e-9) { if (o < lo || o > hi) return false; continue; } const u = (lo - o) / k, v = (hi - o) / k; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } return t1 - t0 > 1e-4; });
  const focos = (ids) => m.electrico.luces.filter((l) => ids.includes(l.id)).flatMap((l) => l.focos), lux = (ids, x, y, h = 0.02) => focos(ids).reduce((s, [a, b]) => { const k = z(a, b) - h, d2 = (x - a) ** 2 + (y - b) ** 2 + k * k; return s + (tapa([a, b, z(a, b)], [x, y, h]) ? 0 : ((lm / Math.PI) * k * k) / (d2 * d2)); }, 0);
  const franja = (ids, [a, b, c, d]) => { const p = []; for (let x = a + 0.05; x < c; x += 0.15) for (let y = b + 0.05; y < d; y += 0.15) if (!autos.some((q) => x > q[0] && x < q[2] && y > q[1] && y < q[3])) p.push(lux(ids, x, y)); const media = p.reduce((s, v) => s + v, 0) / p.length, minima = Math.min(...p); return { media, minima, parejo: minima / media }; };
  return { lux, franja, z };
}
if (process.argv[1]?.endsWith('focos.mjs')) {
  const m = JSON.parse(readFileSync(new URL(`../../../../modelo/${process.argv[2] ?? 'v47'}.json`, import.meta.url)));
  for (const p of luzDePiezas(m)) console.log(p.id.padEnd(12), `${p.m2.toFixed(1)} m²`, `${p.focos} focos`, `media ${Math.round(p.media)} lux`, `mínima ${Math.round(p.minima)}`);
}
