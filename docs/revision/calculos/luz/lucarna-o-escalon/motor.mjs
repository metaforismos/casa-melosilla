// Trazado de rayos propio sobre el modelo real (v52 / v53p): casa, techo de zinc, corte del cerro y bosque como volumen, no como un horizonte parejo.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const R = fileURLToPath(new URL('../../../../../', import.meta.url));
const g = await import(R + 'publico/geometria.js');
export const modelo = (v) => JSON.parse(readFileSync(`${R}modelo/${v}.json`));
const PI = Math.PI, azar = Math.random;
// Reflexiones: tabla blanca con junturas, cielo blanco, piso madera, zinc negro (color de tresd.js, 0,07 a 0,11), follaje, tierra
export const BASE = { muro: 0.75, cielo: 0.8, piso: 0.35, zinc: 0.1, mueble: 0.45, follaje: 0.08, tierra: 0.18, tauA: 0.78, tauB: 0.76, sucioA: 0.92, sucioB: 0.8, marcoB: 0.8, H: 10, despeje: 0, corte: null, piso1: 1 };

/* ---------- Casa ---------- */
export function armar(m0, o = {}) {
  const q = { ...BASE, ...o }, m = structuredClone(m0), S = { prim: [], vid: [], m, q };
  m.terreno = { ...m.terreno, ...(q.terreno ?? {}) };
  const A = m.alturas, [T0, B] = [A.techoAlto, -A.pendiente], luc = q.luc ?? [], pasInc = q.pasInc || m.cieloInclinado.includes('pasillo');
  const caja = (x0, y0, a0, x1, y1, a1, r, b0 = 0, b1 = 0) => { if (x1 - x0 > 1e-6 && y1 - y0 > 1e-6) S.prim.push([x0, x1, y0, y1, a0, b0, a1, b1, r]); };
  const losa = (x0, y0, x1, y1, a0, a1, b, r, hoyos = []) => { // plancha con caída y hoyos
    const xs = [x0, x1], ys = [y0, y1]; hoyos.forEach((h) => { xs.push(h[0], h[1]); ys.push(h[2], h[3]); });
    const u = [...new Set(xs)].filter((v) => v >= x0 && v <= x1).sort((p, s) => p - s), v = [...new Set(ys)].filter((w) => w >= y0 && w <= y1).sort((p, s) => p - s);
    for (let i = 0; i + 1 < u.length; i++) for (let j = 0; j + 1 < v.length; j++) { const cx = (u[i] + u[i + 1]) / 2, cy = (v[j] + v[j + 1]) / 2; if (!hoyos.some((h) => cx > h[0] && cx < h[1] && cy > h[2] && cy < h[3])) caja(u[i], v[j], a0, u[i + 1], v[j + 1], a1, r, b, b); }
  };
  // Vidrio de una ventana: lo que tapan rodones de 2 cm, parantes de 10 cm entre paños y el marco de la hoja que abre
  const pasa = (v) => { const w = v.a - v.de, h = (v.dintelA ? (v.dintel + v.dintelA) / 2 : v.dintel) - v.ante, hj = v.hoja ?? (v.abre ? v : null); let f = (w - 0.04 - 0.1 * ((v.hojas ?? 1) - 1)) * (h - 0.04); if (hj) { const hw = hj.a - hj.de, hh = v.dintel - (hj.ante ?? v.ante); f -= hw * hh - (hw - 2 * g.MARCO) * (hh - 2 * g.MARCO); } return q.tauA * q.sucioA * (f / (w * h)); };
  S.pasaEscalon = null;
  for (const w of m.muros) {
    const t = g.tramo(w), y = t.fijo, ext = w.ext, e = t.esp / 2, piezas = [];
    const alto = (p) => { const sube = typeof w.alto === 'number' ? w.alto : null; return sube; };
    // tramos a lo largo: vanos
    const cor = [t.ini, t.fin]; w.vanos.forEach((v) => cor.push(v.de, v.a)); cor.sort((p, s) => p - s);
    if (!t.h && A.salto && A.salto.y > t.ini && A.salto.y < t.fin) cor.push(A.salto.y), cor.sort((p, s) => p - s);
    const hastaTecho = ext || w.alto === 'techo' || (pasInc && !A.salto && ['pasillo-cerro', 'pasillo-frente'].includes(w.id));
    const extra = (p) => (A.salto && p > A.salto.y - 1e-6 && (w.id === 'escalon' || p > A.salto.y + 1e-6) ? A.salto.alto : 0);
    for (let i = 0; i + 1 < cor.length; i++) {
      const s = cor[i], f = cor[i + 1], c = (s + f) / 2; if (f - s < 1e-6) continue;
      const topa = typeof w.alto === 'number' ? [w.alto, 0] : hastaTecho ? (t.h ? [T0 - A.espesorTecho + B * y + (w.id === 'escalon' ? A.salto.alto : extra(y)), 0] : [T0 - A.espesorTecho + extra(c), B]) : [A.cielo, 0];
      const hs = w.vanos.filter((v) => v.de < c && v.a > c).sort((p, r) => (p.ante ?? 0) - (r.ante ?? 0)); let z = w.base ?? 0;
      const poner = (za, zb, b1 = 0) => { if (!b1 && zb - za < 1e-6) return;
        const capas = ext ? (/[NO]/.test(ext) ? [[-e, -e + 0.02, q.zinc], [-e + 0.02, e, q.muro]] : [[-e, e - 0.02, q.muro], [e - 0.02, e, q.zinc]]) : [[-e, e, q.muro]];
        for (const [p, r, rr] of capas) t.h ? caja(s, y + p, za, f, y + r, zb, rr) : caja(y + p, s, za, y + r, f, zb, rr, 0, b1); };
      for (const v of hs) { poner(z, v.ante ?? 0); z = v.dintelA ? (v.dintel + v.dintelA) / 2 : v.dintel; }
      poner(z, topa[0], topa[1]);
    }
    w.vanos.forEach((v) => { const z1 = v.dintelA ? (v.dintel + v.dintelA) / 2 : v.dintel;
      if (v.tipo === 'ventana') { const tau = pasa(v); if (w.id === 'escalon') S.pasaEscalon = tau; if (!(w.id === 'escalon' && q.tapar)) S.vid.push([t.h ? 1 : 0, y, 0, v.de, v.a, v.ante, z1, tau]); else caja(v.de, y - 0.03, v.ante, v.a, y + 0.03, z1, q.muro); }
      else if (!(q.abiertas ?? []).includes(w.id + ':' + w.vanos.indexOf(v))) t.h ? caja(v.de, y - 0.02, 0, v.a, y + 0.02, z1, q.muro) : caja(y - 0.02, v.de, 0, y + 0.02, v.a, z1, q.muro); });
  }
  // Techo: por debajo blanco, por arriba zinc
  const planos = A.salto ? [[-0.1, 3.1, 0], [3.1, 9.1, A.salto.alto]] : [[-0.1, 9.1, 0]];
  for (const [a, b, s] of planos) { losa(-0.1, a, 18.1, b, T0 - A.espesorTecho + s, T0 - 0.02 + s, B, q.cielo, luc); losa(-0.1, a, 18.1, b, T0 - 0.02 + s, T0 + s, B, q.zinc, luc); }
  // Cielos
  for (const r of m.recintos) for (const [a, b, c, d] of r.rects) {
    if (r.id === 'pasillo') { if (!pasInc) losa(a - 0.05, b - 0.05, c, d + 0.05, A.cielo, A.cielo + 0.02, 0, q.cielo, luc); continue; }
    if (m.cieloRaso.recintos.includes(r.id)) { const k = T0 - A.espesorTecho - m.cieloRaso.bajo, corta = A.salto && b < 3.1 && d > 3.1;
      for (const [y0, y1, s] of corta ? [[b - 0.05, 3.1, 0]] : [[b - 0.05, d + 0.05, A.salto && (b + d) / 2 > A.salto.y ? A.salto.alto : 0]]) losa(a - 0.05, y0, c + 0.05, y1, k + s, k + s + 0.02, B, q.cielo); }
    else losa(a - 0.05, b - 0.05, c + 0.05, d + 0.05, A.cielo, A.cielo + 0.02, 0, q.cielo);
  }
  // Piso, muebles, techo de la terraza
  caja(-0.1, -0.1, -0.15, 18.1, 9.1, 0, q.piso);
  const ALTOS = { cama: 0.55, divan: 0.5, sofa: 0.7, mesa: 0.75, isla: 0.9, meson: 0.9, refrigerador: 1.8, velador: 0.5, recibidor: 0.9, estufa: 1, silla: 0.45 };
  for (const f of m.muebles.filter((u) => !u.fuera)) { const [a, b, c, d] = f.rect, h = f.tipo === 'closet' ? 2.55 : ALTOS[f.tipo]; if (h) caja(a, b, 0, c, d, h, f.tipo === 'closet' ? q.muro : q.mueble); }
  const ta = m.techoAutos; { const [a, b, c, d] = ta.plancha, z = ta.alto - ta.pendiente * (a + 3 - 18.1); caja(a, b, z - 0.1, c, d, z, q.zinc); S.vid.push([2, ta.alto - 0.15, 0, ta.rect[0], a, ta.rect[1], ta.rect[3], 0.5]); }
  // Lucarnas: pozo recto forrado en blanco, brocal de 10 cm sobre el techo y vidrio con la misma caída; `abre` lo ensancha abajo
  for (const [a, b, c, d] of luc) { const e = 0.012, z0 = pasInc ? T0 - A.espesorTecho + B * c - 0.0 : A.cielo, z1 = T0 + (q.brocal ?? 0.1);
    for (const l of [[a, c, a + e, d], [b - e, c, b, d], [a, c, b, c + e], [a, d - e, b, d]]) caja(l[0], l[1], z0, l[2], l[3], z1, q.cielo, 0, B);
    for (const l of [[a - 0.03, c - 0.03, a, d + 0.03], [b, c - 0.03, b + 0.03, d + 0.03], [a, c - 0.03, b, c], [a, d, b, d + 0.03]]) caja(l[0], l[1], T0 + (pasInc ? -0.02 : -0.1), l[2], l[3], z1, q.zinc, B, B);
    if (!pasInc) for (const l of [[a - 0.03, c - 0.03, a, d + 0.03], [b, c - 0.03, b + 0.03, d + 0.03], [a, c - 0.03, b, c], [a, d, b, d + 0.03]]) caja(l[0], l[1], z0, l[2], l[3], T0 - 0.1, q.cielo, 0, B);
    S.vid.push([2, z1 - 0.005, B, a, b, c, d, q.tauB * q.marcoB * q.sucioB]); }
  S.P = Float64Array.from(S.prim.flat()); S.n = S.prim.length;
  S.bosque = q.sinBosque ? null : bosque(m, q);
  return S;
}

/* ---------- Bosque y cerro: un solo relieve en cuadros de 50 cm ---------- */
const X0 = -50, Y0 = -62, PASO = 0.5, NX = 264, NY = 268;
const dentro = (p, x, y) => { let k = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) k = !k; return k; };
export function bosque(m, q, hoy = false) {
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const suelo = new Float32Array(NX * NY), copa = new Float32Array(NX * NY), libre = new Uint8Array(NX * NY), claro = m.claro.borde, talud = m.terreno.corte;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * PASO, y = Y0 + j * PASO, k = j * NX + i, nat = g.altoTerreno(m, y) - 0.15, z = hoy ? nat : g.altoTerreno(m, y, x) - 0.15; suelo[k] = z; copa[k] = z;
    libre[k] = dentro(claro, x, y) || (!hoy && (g.aLaObra(m, x, y) < 1.2 || Math.abs(z - nat) > 0.05)) ? 1 : 0; }
  if (!hoy && q.despeje) { const l = libre.slice(), n = Math.round(q.despeje / PASO); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { if (!l[j * NX + i] || Y0 + j * PASO > 1) continue; for (let b = -n; b <= 0; b++) if (j + b >= 0) libre[(j + b) * NX + i] = 1; } }
  // Copas en trama de 4 m, de porte variable; el tronco tiene que caer en suelo de bosque
  for (let cy = Y0; cy < Y0 + NY * PASO; cy += 3.6) for (let cx = X0; cx < X0 + NX * PASO; cx += 4) {
    const x = cx + (r() - 0.5) * 2, y = cy + (r() - 0.5) * 2, f = 0.75 + r() * 0.45, H = q.H * f, rad = 2.8 * f * Math.sqrt(q.H / 10), i0 = Math.round((x - X0) / PASO), j0 = Math.round((y - Y0) / PASO);
    if (i0 < 0 || j0 < 0 || i0 >= NX || j0 >= NY || libre[j0 * NX + i0]) continue; const z = g.altoTerreno(m, y) - 0.15, n = Math.ceil(rad / PASO);
    for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) { const i = i0 + a, j = j0 + b; if (i < 0 || j < 0 || i >= NX || j >= NY) continue; const d = Math.hypot(X0 + i * PASO - x, Y0 + j * PASO - y) / rad; if (d < 1) copa[j * NX + i] = Math.max(copa[j * NX + i], z + H * (0.6 + 0.4 * Math.sqrt(1 - d * d))); }
  }
  for (let k = 0; k < NX * NY; k++) if (!libre[k] && copa[k] - suelo[k] < 3) copa[k] = suelo[k] + 3; // sotobosque
  // Árboles con nombre: el gris y los que se quedan; el 7 («por definir») solo si se pide
  for (const a of m.arboles) if (g.seQueda(a) || (a.n === 7 && q.arbol7)) { const z = g.altoTerreno(m, a.en[1]) - 0.15; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const d = Math.hypot(X0 + i * PASO - a.en[0], Y0 + j * PASO - a.en[1]) / (a.copa / 2); if (d < 1 && !(X0 + i * PASO > 0 && X0 + i * PASO < 18 && Y0 + j * PASO > 0 && Y0 + j * PASO < 9)) copa[j * NX + i] = Math.max(copa[j * NX + i], z + a.alto * (0.65 + 0.35 * Math.sqrt(1 - d * d))); } }
  let tope = -9; const top = new Float32Array(NX * NY); for (let k = 0; k < NX * NY; k++) { top[k] = Math.max(suelo[k], copa[k]); tope = Math.max(tope, top[k]); }
  return { top, suelo, tope };
}
/** Sale un rayo hacia afuera: 0 cielo, 1 copas, 2 suelo. */
export function afuera(F, x, y, z, dx, dy, dz) {
  if (!F) return dz > 0 ? 0 : 2; const h = Math.hypot(dx, dy); if (h < 1e-6) return dz > 0 ? 0 : 2;
  const k = 0.4 / h; for (let s = k; s < 220 * k; s += k) { const Z = z + dz * s; if (Z > F.tope && dz > 0) return 0; const i = ((x + dx * s - X0) / PASO + 0.5) | 0, j = ((y + dy * s - Y0) / PASO + 0.5) | 0; if (i < 0 || j < 0 || i >= NX || j >= NY) return dz > 0.05 ? 0 : 1; const c = j * NX + i; if (Z < F.top[c]) return F.top[c] - F.suelo[c] > 1 ? 1 : 2; }
  return dz > 0 ? 0 : 2;
}
export function horizonte(F, x, y, z, az) { const dx = Math.cos(az), dy = Math.sin(az); let a = -90; for (let s = 0.5; s < 70; s += 0.25) { const i = ((x + dx * s - X0) / PASO + 0.5) | 0, j = ((y + dy * s - Y0) / PASO + 0.5) | 0; if (i < 0 || j < 0 || i >= NX || j >= NY) break; a = Math.max(a, Math.atan2(F.top[j * NX + i] - z, s) * 180 / PI); } return a; }

/* ---------- Rayos ---------- */
let ht = 0, hr = 0, hq = 0, hnx = 0, hny = 0, hnz = 0;
export function pega(S, ox, oy, oz, dx, dy, dz) { // hq: cuánto pasó por los vidrios; hr: reflexión de lo que pegó; ht infinito si sale
  const P = S.P; let t = 1e9; ht = 1e9; const ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12);
  for (let k = 0, n = S.n * 9; k < n; k += 9) {
    let a = 1e-6, b = t, e = -1; let u = (P[k] - ox) * ix, v = (P[k + 1] - ox) * ix; if (u > v) { const w = u; u = v; v = w; } if (u > a) { a = u; e = 0; } if (v < b) b = v; if (a > b) continue;
    u = (P[k + 2] - oy) * iy; v = (P[k + 3] - oy) * iy; if (u > v) { const w = u; u = v; v = w; } if (u > a) { a = u; e = 1; } if (v < b) b = v; if (a > b) continue;
    let den = dz - P[k + 5] * dy, num = P[k + 4] + P[k + 5] * oy - oz; // z >= a0 + b0 y
    if (Math.abs(den) < 1e-12) { if (num > 0) continue; } else { const s = num / den; if (den > 0) { if (s > a) { a = s; e = 2; } } else if (s < b) b = s; } if (a > b) continue;
    den = dz - P[k + 7] * dy; num = P[k + 6] + P[k + 7] * oy - oz; // z <= a1 + b1 y
    if (Math.abs(den) < 1e-12) { if (num < 0) continue; } else { const s = num / den; if (den > 0) { if (s < b) b = s; } else if (s > a) { a = s; e = 3; } } if (a > b || e < 0 || a >= t) continue;
    t = a; ht = a; hr = P[k + 8]; if (e === 0) { hnx = dx > 0 ? -1 : 1; hny = hnz = 0; } else if (e === 1) { hny = dy > 0 ? -1 : 1; hnx = hnz = 0; } else { const c = e === 2 ? P[k + 5] : P[k + 7], m = Math.hypot(1, c), g = e === 2 ? -1 : 1; hnx = 0; hny = (-c / m) * g; hnz = g / m; }
  }
  hq = 1; for (const v of S.vid) { const eje = v[0]; let s, c, p, q;
    if (eje === 2) { const den = dz - v[2] * dy; if (Math.abs(den) < 1e-9) continue; s = (v[1] + v[2] * oy - oz) / den; if (s < 1e-6 || s >= t) continue; p = ox + s * dx; q = oy + s * dy; c = Math.abs(den) / Math.hypot(1, v[2]); }
    else { const d = eje ? dy : dx; if (Math.abs(d) < 1e-9) continue; s = (v[1] - (eje ? oy : ox)) / d; if (s < 1e-6 || s >= t) continue; p = eje ? ox + s * dx : oy + s * dy; q = oz + s * dz; c = Math.abs(d); }
    if (p > v[3] && p < v[4] && q > v[5] && q < v[6]) hq *= v[7] * (1 - (1 - c) ** 3); } // un termopanel pierde más de lado: 0,87 a 60° y 0,65 a 70°
}
/** Cielo CIE cubierto, con 1 lux en el suelo. */
const cubierto = (dz) => ((9 / 7) * (1 + 2 * dz)) / 3 / PI;
/** Cielo CIE despejado (tipo 12): luminancia relativa. */
const claro12 = (dz, cx) => { const x = Math.acos(Math.min(1, Math.max(-1, cx))); return (1 - Math.exp(-0.32 / Math.max(dz, 0.02))) * (0.91 + 10 * Math.exp(-3 * x) + 0.45 * cx * cx); };
export function momentoClaro(d, sol, cielo) { let s = 0; const n = 4000; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, a = i * 2.39996, r = Math.sqrt(u), z = Math.sqrt(1 - u); s += claro12(z, Math.cos(a) * r * d[0] + Math.sin(a) * r * d[1] + z * d[2]); } return { d, sol, cielo, L0: cielo / ((s / n) * PI) }; }

const pt = [0, 0, 0], nn = [0, 0, 0];
/** Un camino: suma en `sal` la luz que llega a la superficie por cada momento (`C` vacío: cielo cubierto con 1 lux afuera). */
function camino(S, C, sal, dir) {
  const q = S.q, F = S.bosque; let w = 1, [x, y, z] = pt, [nx, ny, nz] = nn; const K = C.length;
  for (let k = 0; k < 40; k++) {
    for (let c = 0; c < K; c++) { const s = C[c]; if (!s.sol) continue; const cs = nx * s.d[0] + ny * s.d[1] + nz * s.d[2]; if (cs <= 0) continue; pega(S, x, y, z, s.d[0], s.d[1], s.d[2]); if (ht < 1e8 || afuera(F, x, y, z, s.d[0], s.d[1], s.d[2])) continue; const e = w * cs * hq * s.sol; sal[c] += e; if (!k) dir[c] += e; }
    const u = azar(), v = 2 * PI * azar(), r = Math.sqrt(u), a = r * Math.cos(v), b = r * Math.sin(v), h = Math.sqrt(1 - u);
    let tx, ty, tz; if (Math.abs(nx) > 0.9) { const m = Math.hypot(nz, nx); tx = nz / m; ty = 0; tz = -nx / m; } else { const m = Math.hypot(nz, ny); tx = 0; ty = -nz / m; tz = ny / m; }
    const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx, dx = a * tx + b * bx + h * nx, dy = a * ty + b * by + h * ny, dz = a * tz + b * bz + h * nz;
    pega(S, x, y, z, dx, dy, dz); w *= hq; if (w <= 0) return;
    if (ht > 1e8) { const que = afuera(F, x, y, z, dx, dy, dz);
      if (!K) sal[0] += w * PI * (que === 0 ? cubierto(dz) : que === 1 ? q.follaje / PI : (q.tierra * 0.5) / PI);
      else for (let c = 0; c < K; c++) { const s = C[c]; let L; if (que === 0) L = s.L0 * claro12(dz, dx * s.d[0] + dy * s.d[1] + dz * s.d[2]); else if (que === 1) { const m = Math.hypot(dx, dy, 0.7) || 1; L = (0.8 * q.follaje / PI) * (0.7 * s.cielo + 0.7 * s.sol * Math.max(0, (-dx * s.d[0] - dy * s.d[1] + 0.7 * s.d[2]) / m)); } else L = (q.tierra / PI) * (0.6 * s.cielo + 0.4 * s.sol * Math.max(0, s.d[2])); sal[c] += w * PI * L; }
      return; }
    w *= hr; x += dx * ht + hnx * 1e-4; y += dy * ht + hny * 1e-4; z += dz * ht + hnz * 1e-4; nx = hnx; ny = hny; nz = hnz;
    if (k > 4) { const p = Math.min(0.9, Math.max(hr, 0.1)); if (azar() > p) return; w /= p; }
  }
}
/** Promedio de lux en una zona [x0, x1, y0, y1, z] mirando hacia `n`. Devuelve media, error y sol directo por momento. */
export function zona(S, [x0, x1, y0, y1, z], n, N, C = []) {
  const K = Math.max(1, C.length), m = new Float64Array(K), m2 = new Float64Array(K), dd = new Float64Array(K), sal = new Float64Array(K), dir = new Float64Array(K);
  for (let i = 0; i < N; i++) { sal.fill(0); dir.fill(0); pt[0] = x0 + azar() * (x1 - x0); pt[1] = y0 + azar() * (y1 - y0); pt[2] = z; nn[0] = n[0]; nn[1] = n[1]; nn[2] = n[2]; camino(S, C, sal, dir); for (let c = 0; c < K; c++) { m[c] += sal[c]; m2[c] += sal[c] * sal[c]; dd[c] += dir[c]; } }
  return Array.from(m, (v, c) => ({ v: v / N, e: Math.sqrt(Math.max(0, m2[c] / N - (v / N) ** 2) / N), sol: dd[c] / N }));
}
/** Cambios al modelo para probar: alto del vidrio de A. */
export function cambiar(m, o = {}) { if (o.vidrio && m.alturas.salto) { const d = o.vidrio - 0.3; m.alturas.salto.alto += d; m.muros.find((w) => w.id === 'escalon').vanos[0].dintel += d; } return m; }
/** Cuánto del sol directo llega a un punto: 0 si algo lo tapa. */
export function libre(S, p, v) { pega(S, p[0], p[1], p[2], ...v); if (ht < 1e8) return 0; const q = hq; return afuera(S.bosque, p[0], p[1], p[2], ...v) ? 0 : q; }
