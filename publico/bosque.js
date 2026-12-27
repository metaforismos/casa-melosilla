// El lugar en el 3D, según las fotos que tomó Andrés el 23-dic-2026: hojarasca, bosque nativo cerrado que sube por el cerro y el árbol frente al living.
// Las fotos no se publican. Todo se dibuja aquí con sus colores y proporciones, siempre igual (sin azar entre una visita y otra).
import * as THREE from 'three';
import { altoTerreno, areaPasto, enPasto, plantasDe, centroFuego, dentroDe, seQueda } from './geometria.js';

const azar = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };

/* ---------- Dónde va cada planta ---------- */

/** Especies del bosque: alto y copa en metros a escala 1, y cuánto pesan en la mezcla. */
export const ESPECIES = {
  oscuro: { alto: 8, copa: 5.4, parte: 0.55 }, claro: { alto: 9, copa: 4.8, parte: 0.33 }, alto: { alto: 13, copa: 5.6, parte: 0.12 },
  mata: { alto: 2.6, copa: 3.6 }, amarilla: { alto: 1.7, copa: 2.2 },
};
const alSegmento = ([x, y], [a, b], [c, d]) => { const u = c - a, v = d - b, t = Math.min(1, Math.max(0, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); return Math.hypot(x - a - t * u, y - b - t * v); };

/**
 * Lugares de los árboles y las matas. Dejan libre la casa con todo lo de afuera, las vistas de cada parada y 5 m alrededor del fuego del quincho.
 * `vistas` son las paradas que miran la casa desde afuera (`de`, `a`): ninguna copa se cruza entre ellas y la casa ni les tapa la mirada de cerca.
 */
export function plantar(m, vistas) {
  if (m.estanque) { // se planta igual que sin él y después se sacan los que estorban: así el resto del bosque no cambia
    const { estanque: { en, planza }, ...sin } = m, mira = vistas.find((q) => q.id === 'estanque'), pasos = [...planza.slice(1).map((q, i) => [planza[i], q]), ...(mira ? [[mira.de, en]] : [])];
    return plantar(sin, vistas.filter((q) => q !== mira)).filter(({ tipo, en: p, e }) => { const copa = ESPECIES[tipo].copa * e; return Math.hypot(p[0] - en[0], p[1] - en[1]) > copa / 2 + 2.2 && !pasos.some((s) => alSegmento(p, ...s) < (s[0] === mira?.de ? copa / 2 + 0.4 : 0.8 + copa * 0.12)); });
  }
  const r = azar(7), salen = [], obra = [...m.cuerpos, ...m.exterior, ...(m.piscina ? [m.piscina] : [])].map((q) => q.rect);
  const [x0, x1, y1] = [Math.min(...obra.map((q) => q[0])), Math.max(...obra.map((q) => q[2])), Math.max(...obra.map((q) => q[3]))];
  const borde = Array.from({ length: 13 }, (_, i) => [x0 + ((x1 - x0) * i) / 12, 0]).concat([[x0, y1], [x1, y1], [x0, 6], [x1, 6]]);
  const fuego = m.quincho && centroFuego(m.quincho), claro = m.claro?.borde, huellas = (m.claro?.huellas ?? []).flatMap((l) => l.slice(1).map((q, i) => [l[i], q])), propios = (m.arboles ?? []).filter(seQueda);
  // Con el claro medido, el bosque llega hasta su orilla y solo se despeja la obra, la huella, los árboles con nombre y el lugar exacto donde uno se para.
  const medido = (p, copa) => !dentroDe(claro, ...p) && !claro.some((q, i) => alSegmento(p, q, claro[(i + 1) % claro.length]) < copa * 0.24) && !huellas.some((h) => alSegmento(p, ...h) < m.claro.ancho / 2 + copa * 0.3)
    && !propios.some((a) => Math.hypot(p[0] - a.en[0], p[1] - a.en[1]) < (a.copa + copa) * 0.36) && !vistas.some(({ de }) => de[2] < 14 && Math.hypot(p[0] - de[0], p[1] - de[1]) < copa / 2 + 1.6);
  const libre = (p, copa) => (!claro || medido(p, copa)) && !obra.some(([a, b, c, d]) => Math.hypot(Math.max(a - p[0], 0, p[0] - c), Math.max(b - p[1], 0, p[1] - d)) < copa / 2 + 1)
    && !(!claro && vistas.some(({ de, a }) => borde.some((q) => alSegmento(p, de, q) < copa / 2 + 0.6) || (Math.hypot(p[0] - de[0], p[1] - de[1]) < 24 && (p[0] - de[0]) * (a[0] - de[0]) + (p[1] - de[1]) * (a[1] - de[1]) > -copa * Math.hypot(a[0] - de[0], a[1] - de[1]))))
    && !(m.quincho && Math.hypot(p[0] - fuego[0], p[1] - fuego[1]) < 5 + copa / 2);
  const poner = (tipo, x, y, e) => { if (libre([x, y], ESPECIES[tipo].copa * e)) salen.push({ tipo, en: [x, y], e, giro: r() * 6.283, tono: r(), lejos: Math.hypot(Math.max(x0 - x, 0, x - x1), Math.min(0, y), Math.max(0, y - y1)) > 26 }); };
  const especie = () => { let k = r(); for (const t of ['oscuro', 'claro']) if ((k -= ESPECIES[t].parte) < 0) return t; return 'alto'; };
  if (claro) {
    // Bosque por todos lados: más tupido a menos de 25 m, con matas en la orilla, y de relleno hasta donde alcanza la vista.
    for (const [a, b, c, d, paso] of [[-24, -28, 62, 48, 3.7], [-62, -96, 100, -28, 5], [-62, -28, -24, 48, 5.2], [62, -28, 100, 48, 5.2], [-62, 48, 100, 92, 5.6]])
      for (let j = 0, y = d; y > b; j++, y -= paso * 0.87) for (let x = a + (j % 2) * paso * 0.5; x < c; x += paso) poner(especie(), x + (r() - 0.5) * paso * 0.7, y - r() * paso * 0.5, 0.74 + r() * 0.4);
    claro.forEach((q, i) => {
      const s = claro[(i + 1) % claro.length], l = Math.hypot(s[0] - q[0], s[1] - q[1]), afuera = dentroDe(claro, (q[0] + s[0]) / 2 + (s[1] - q[1]) * 0.05 / l, (q[1] + s[1]) / 2 - (s[0] - q[0]) * 0.05 / l) ? -1 : 1, [u, v] = [(afuera * (s[1] - q[1])) / l, (-afuera * (s[0] - q[0])) / l];
      for (let k = 0.6; k < l; k += 1.15) for (const [lejos, chica] of [[1.1, 0.55], [2.3, 0.8], [4, 1]]) { const g = lejos + r() * 0.7; poner(r() < 0.1 ? 'amarilla' : 'mata', q[0] + ((s[0] - q[0]) * k) / l + u * g, q[1] + ((s[1] - q[1]) * k) / l + v * g, chica * (0.75 + r() * 0.5)); }
    });
    for (let x = -24; x < 62; x += 3) for (let y = -26; y < 46; y += 3) poner('mata', x + r() * 2, y + r() * 2, 0.8 + r() * 0.5);
    return salen;
  }
  // El cerro completo detrás, los dos costados y el fondo del claro, que cierra la vista desde adentro de la casa.
  for (const [a, b, c, d, paso] of [[-46, -30, 80, -3.6, 4.1], [-62, -96, 100, -31, 5], [-50, -3.6, -6, 36, 5.2], [42, -3.6, 88, 36, 5.2], [-50, 44, 100, 86, 5.6]])
    for (let j = 0, y = d; y > b; j++, y -= paso * 0.87) for (let x = a + (j % 2) * paso * 0.5; x < c; x += paso) poner(especie(), x + (r() - 0.5) * paso * 0.7, y - r() * paso * 0.5, 0.78 + r() * 0.42);
  // Matas en la orilla: en las fotos el bosque llega cerrado hasta el suelo.
  for (let x = -40; x < 78; x += 2.3) { poner(r() < 0.24 ? 'amarilla' : 'mata', x + r() * 1.4, -3.4 - r() * 2.4, 0.6 + r() * 0.5); for (const y of [-7, -11, -15.5, -21]) poner('mata', x + r() * 1.4, y - r() * 4, 0.75 + r() * 0.6); }
  for (let y = -2; y < 40; y += 2.6) for (const x of [-6 - r() * 3, 44 + r() * 3]) poner(r() < 0.3 ? 'amarilla' : 'mata', x, y, 0.6 + r() * 0.5);
  for (let x = -48; x < 98; x += 2.6) for (const y of [43, 48, 54]) poner('mata', x + r() * 1.5, y + r() * 3, 0.7 + r() * 0.5);
  return salen;
}

/* ---------- Texturas, con los colores medidos en las fotos ---------- */

/** Cuatro ramilletes de hojas sobre fondo transparente. */
function hojas() {
  const n = 1024, h = n / 2, [, g] = lienzo(n, n), r = azar(3);
  for (let q = 0; q < 4; q++) {
    g.save(); g.beginPath(); g.rect((q % 2) * h, (q >> 1) * h, h, h); g.clip(); g.translate((q % 2) * h + h / 2, (q >> 1) * h + h / 2);
    // Ramitas con sus hojas y aire entre ellas: de lejos se ve moteado, no como una mancha.
    const puntas = [];
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * 6.283 + r() * 0.5, l = h * (0.26 + r() * 0.21), b = a + (r() - 0.5) * 1.1, [x, y] = [Math.cos(a) * l * 0.55, Math.sin(a) * l * 0.55], [u, v] = [x + Math.cos(b) * l * 0.45, y + Math.sin(b) * l * 0.45];
      g.strokeStyle = '#4d443a'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(x, y, u, v); g.stroke();
      for (let k = 0.2; k <= 1.02; k += 0.075) puntas.push([2 * k * (1 - k) * x + k * k * u, 2 * k * (1 - k) * y + k * k * v, b]);
    }
    for (let i = 0; i < 60; i++) { const a = r() * 6.283, l = h * 0.4 * Math.sqrt(r()); puntas.push([Math.cos(a) * l, Math.sin(a) * l, a]); }
    // Primero las de abajo, oscuras; encima las que reciben luz. Unas pocas brillan, como las de peumo y boldo.
    for (const luz of [0, 1]) for (const [x, y, a] of puntas) for (const lado of [-1, 1]) {
      const c = 0.2 + luz * 0.26 + r() ** 2 * 0.52, giro = a + lado * (0.5 + r() * 0.9), l = 7 + r() * 8.5, w = l * (0.62 + r() * 0.4), d = 5 + r() * 15;
      g.save(); g.translate(x + Math.cos(giro) * d + (r() - 0.5) * 12, y + Math.sin(giro) * d + (r() - 0.5) * 12); g.rotate(giro + (r() - 0.5) * 0.8);
      g.fillStyle = `rgb(${[0.84 + r() * 0.16, 1, 0.78 + r() * 0.1].map((t) => Math.min(255, Math.round(290 * c * t))).join()})`;
      g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * 0.1, -w, l, 0); g.quadraticCurveTo(-l * 0.1, w, -l, 0); g.fill();
      g.strokeStyle = `rgba(255,255,235,${0.1 + luz * 0.16})`; g.lineWidth = 1.1; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke();
      g.restore();
    }
    g.restore();
  }
  // Lo transparente lleva también color de hoja: si no, de lejos los bordes se ven negros.
  const px = new Uint8Array(g.getImageData(0, 0, n, n).data.buffer);
  for (let i = 0; i < px.length; i += 4) if (px[i + 3] < 8) { px[i] = 96; px[i + 1] = 108; px[i + 2] = 84; px[i + 3] = 0; }
  const t = new THREE.DataTexture(px, n, n);
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  return t;
}

const repetida = (c) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/** Hojarasca: astillas, hojas secas y ramitas sobre tierra rojiza. Lo que sale por un borde entra por el otro, para que no se note la repetición. */
function hojarasca() {
  const n = 1024, [c, g] = lienzo(n, n), r = azar(11), uno = (l) => l[Math.floor(r() * l.length)];
  g.fillStyle = '#7b5d50'; g.fillRect(0, 0, n, n);
  const repetir = (x, y, l, f) => { for (const a of [-n, 0, n]) for (const b of [-n, 0, n]) if (x + a > -l && x + a < n + l && y + b > -l && y + b < n + l) { g.save(); g.translate(x + a, y + b); f(); g.restore(); } };
  for (let i = 0; i < 260; i++) { const x = r() * n, y = r() * n, l = 40 + r() * 90, q = g.createRadialGradient(0, 0, 0, 0, 0, l), k = uno(['150,110,92', '88,64,56', '166,126,106']); q.addColorStop(0, `rgba(${k},.3)`); q.addColorStop(1, `rgba(${k},0)`); repetir(x, y, l, () => { g.fillStyle = q; g.fillRect(-l, -l, 2 * l, 2 * l); }); }
  for (let i = 0; i < 9000; i++) {
    const x = r() * n, y = r() * n, a = r() * 6.283, l = 4 + r() ** 2 * 15, w = l * (0.16 + r() * 0.34), k = uno(['#4e3a34', '#5f463d', '#866a5e', '#9a7a6a', '#a98876', '#b89a86', '#c9b09b', '#d9c6b2', '#8a5a48', '#6b4f45']);
    repetir(x, y, l, () => { g.rotate(a); g.fillStyle = 'rgba(48,32,28,.35)'; g.beginPath(); g.ellipse(1.5, 2, l, w, 0, 0, 6.283); g.fill(); g.fillStyle = k; g.beginPath(); g.ellipse(0, 0, l, w, 0, 0, 6.283); g.fill(); });
  }
  for (let i = 0; i < 70; i++) {
    const x = r() * n, y = r() * n, a = r() * 6.283, l = 30 + r() * 70, f = (r() - 0.5) * 26, k = uno(['#d8c7ae', '#b59c82', '#8d7462', '#c6b199']), w = 1.6 + r() * 2.6;
    repetir(x, y, l, () => { g.rotate(a); g.lineCap = 'round'; for (const [q, col] of [[2.5, 'rgba(48,32,28,.4)'], [0, k]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(-l, q); g.quadraticCurveTo(0, f + q, l, q); g.stroke(); } });
  }
  return repetida(c);
}

function corteza() {
  const [c, g] = lienzo(128, 256), r = azar(5);
  g.fillStyle = '#c9c4bd'; g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 420; i++) { const x = r() * 128, y = r() * 256, l = 8 + r() * 34, k = 90 + r() * 130; g.strokeStyle = `rgba(${k},${k - 5},${k - 10},.55)`; g.lineWidth = 1 + r() * 3; for (const b of [-256, 0, 256]) { g.beginPath(); g.moveTo(x, y + b); g.lineTo(x + (r() - 0.5) * 7, y + b + l); g.stroke(); } }
  return repetida(c);
}

/** Cielo claro con nubes altas y suaves, como el de las fotos. */
export function cielo(conBosque) {
  const [w, h] = [1024, 512], [c, g] = lienzo(w, h), r = azar(21), q = g.createLinearGradient(0, 0, 0, h * 0.52);
  q.addColorStop(0, '#9fc0e4'); q.addColorStop(0.55, '#c3d9ef'); q.addColorStop(1, '#eef3f4');
  g.fillStyle = q; g.fillRect(0, 0, w, h * 0.52); g.fillStyle = '#eef3f4'; g.fillRect(0, h * 0.5, w, h);
  g.filter = 'blur(9px)';
  for (let i = 0; i < 90; i++) { const y = h * (0.06 + r() * 0.4), x = r() * w, l = 40 + r() * 120; g.fillStyle = `rgba(255,255,255,${0.1 + r() * 0.24})`; for (const a of [-w, 0, w]) { g.beginPath(); g.ellipse(x + a, y, l, 4 + r() * 11, -0.12, 0, 6.283); g.fill(); } }
  if (conBosque) { // lo que reflejan los vidrios y el zinc: el bosque alrededor y el suelo de hojas
    g.filter = 'blur(3px)'; g.fillStyle = '#7b6a5c'; g.fillRect(-9, h * 0.5, w + 18, h);
    for (let i = 0; i < 260; i++) { const k = r(); g.fillStyle = `rgb(${[62, 80, 54].map((v) => Math.round(v * (0.6 + k * 0.75))).join()})`; g.beginPath(); g.ellipse(r() * w, h * (0.44 + r() * 0.09), 14 + r() * 22, h * (0.03 + r() * 0.05), 0, 0, 6.283); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Mapa del claro para pintar el suelo: rojo, cuánto bosque hay encima; verde, la huella pisada; azul, el pasto. Cubre `MAPA` metros. */
const MAPA = [-24, -28, 86, 86];
function mapaClaro(m) {
  const k = 6, [c, g] = lienzo(MAPA[2] * k, MAPA[3] * k), via = (l) => { g.beginPath(); l.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo']((x - MAPA[0]) * k, (y - MAPA[1]) * k)); };
  g.fillStyle = '#f00'; g.fillRect(0, 0, c.width, c.height); g.filter = `blur(${k}px)`; g.fillStyle = '#000'; via(m.claro.borde); g.closePath(); g.fill();
  for (const b of m.pasto?.panos ?? []) { via(b); g.closePath(); g.fill(); }
  g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; g.strokeStyle = '#0f0';
  m.claro.huellas.forEach((l, i) => { via(l); g.lineWidth = k * m.claro.ancho * (i ? 0.45 : 0.85); g.stroke(); });
  for (const b of m.pasto?.panos ?? []) { g.filter = 'blur(1.5px)'; g.fillStyle = '#00f'; via(b); g.closePath(); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.flipY = false;
  return t;
}

/* ---------- Formas ---------- */

/** Junta geometrías con posición, normal, uv y color en una sola. */
function juntar(l) {
  const s = new THREE.BufferGeometry(), ix = [];
  let base = 0;
  for (const g of l) { for (const i of g.index.array) ix.push(i + base); base += g.attributes.position.count; }
  for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) if (l[0].attributes[k]) { const a = new Float32Array(base * n); let p = 0; for (const g of l) { a.set(g.attributes[k].array, p); p += g.attributes[k].array.length; } s.setAttribute(k, new THREE.BufferAttribute(a, n)); }
  s.setIndex(ix);
  return s;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z); // aquí y es la altura, como en three

/** Rama que pasa por `puntos` y se angosta de `r0` a `r1`. */
function rama(puntos, r0, r1, lados = 6, largo = 7) {
  const curva = new THREE.CatmullRomCurve3(puntos), g = new THREE.TubeGeometry(curva, largo, 1, lados), p = g.attributes.position, c = V(0, 0, 0), v = V(0, 0, 0);
  for (let i = 0; i <= largo; i++) { curva.getPointAt(i / largo, c); const k = r0 + (r1 - r0) * (i / largo); for (let j = 0; j <= lados; j++) { const q = i * (lados + 1) + j; v.fromBufferAttribute(p, q).sub(c).multiplyScalar(k).add(c); p.setXYZ(q, v.x, v.y, v.z); } }
  const uv = g.attributes.uv, L = curva.getLength();
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 2, uv.getX(i) * L);
  return g;
}

/** Copa: masas de hojas `[x, y, alto, radio]`. Cada ramillete mira hacia afuera y se oscurece hacia adentro y abajo. */
function copa(masas, porMasa, talla, r) {
  const p = [], no = [], uv = [], co = [], ix = [], centro = V(0, 0, 0), total = masas.reduce((s, q) => s + q[3] ** 2, 0);
  let [bajo, alto] = [1e9, -1e9];
  for (const [x, y, z, k] of masas) { centro.add(V(x, z, y).multiplyScalar(k * k / total)); bajo = Math.min(bajo, z - k); alto = Math.max(alto, z + k); }
  const d = V(0, 0, 0), u = V(0, 0, 0), w = V(0, 0, 0), o = V(0, 0, 0), q = V(0, 0, 0);
  for (const [x, y, z, k] of masas) for (let i = 0, n = Math.round(porMasa * k * k * masas.length / total); i < n; i++) {
    const h = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996 + r(), s = Math.sqrt(1 - h * h), hondo = 0.62 + 0.38 * Math.sqrt(r());
    d.set(Math.cos(a) * s, h, Math.sin(a) * s); o.set(x, z, y).addScaledVector(d, k * hondo);
    const mira = d.clone().add(V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.3)).normalize();
    u.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(mira).normalize(); w.crossVectors(mira, u);
    const t = talla * (0.75 + r() * 0.5), luz = 0.4 + 0.6 * Math.min(1, Math.max(0, (o.y - bajo) / (alto - bajo)) * 0.75 + (hondo - 0.62) * 0.9), cx = r() < 0.5 ? 0 : 0.5, cy = r() < 0.5 ? 0 : 0.5, b = p.length / 3;
    q.copy(o).sub(centro).normalize().multiplyScalar(0.6).add(d).add(V(0, 0.45, 0)).normalize();
    for (const [i0, j0] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = o.clone().addScaledVector(u, i0 * t).addScaledVector(w, j0 * t); p.push(v.x, v.y, v.z); no.push(q.x, q.y, q.z); uv.push(cx + (i0 + 1) / 4, cy + (j0 + 1) / 4); co.push(luz, luz, luz); }
    ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  for (const [k, l, n] of [['position', p, 3], ['normal', no, 3], ['uv', uv, 2], ['color', co, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n));
  g.setIndex(ix);
  return g;
}

/** Árbol de varios troncos, como los del lugar: se abren desde el suelo y cada uno lleva su masa de hojas. */
function arbol(tipo, semilla) {
  const { alto: H, copa: C } = ESPECIES[tipo], r = azar(semilla), n = tipo === 'alto' ? 3 : 4, desde = tipo === 'oscuro' ? 0.36 : 0.5, masas = [], palos = [], palitos = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + r() * 0.9, l = C * (0.2 + r() * 0.12), k = C * (0.25 + r() * 0.07), z = H * (desde + 0.14 + r() * (0.8 - desde - 0.14)), [x, y] = [Math.cos(a) * l, Math.sin(a) * l];
    const curva = [V(0, -0.2, 0), V(x * 0.35 + (r() - 0.5) * 0.3, z * 0.35, y * 0.35 + (r() - 0.5) * 0.3), V(x * 0.6 + (r() - 0.5) * 0.7, z * 0.7, y * 0.6), V(x, z + k * 0.4, y)];
    masas.push([x, y, z, k]); palos.push(rama(curva, 0.16 + r() * 0.05, 0.05)); palitos.push(rama(curva, 0.18, 0.06, 3, 3));
  }
  masas.push([(r() - 0.5) * 0.6, (r() - 0.5) * 0.6, H - C * 0.27, C * 0.27], [0, 0, H * (desde + 0.22), C * 0.32]);
  return { madera: juntar(palos), palitos: juntar(palitos), hojas: copa(masas, 42, 0.5, r), lejos: copa(masas, 8, 1.2, r) };
}
function mata(tipo, semilla) {
  const { alto: H, copa: C } = ESPECIES[tipo], r = azar(semilla), k = H * 0.4, masas = [[0, 0, H * 0.6, k]];
  for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283 + r(); masas.push([Math.cos(a) * C * 0.27, Math.sin(a) * C * 0.27, H * (0.3 + r() * 0.2), k * (0.7 + r() * 0.25)]); }
  return { hojas: copa(masas, 17, 0.36, r), lejos: copa(masas, 5, 0.75, r) };
}

/** El árbol frente al living, calcado de la foto: tronco que se abre casi en el suelo, una rama gruesa a la izquierda, dos a la derecha y los cortes de la poda. Mide 6,8 m de alto y 5,3 m de copa a escala 1. */
const DEL_LIVING = {
  ramas: [
    [[0, 0, -0.25], [0.02, 0.05, 0.3], [-0.02, 0.02, 0.82], 0.31, 0.24], [[0, 0, 0.62], [-0.42, 0.1, 1.35], [-0.86, 0.14, 2.1], [-0.94, 0.02, 2.75], [-0.72, -0.1, 3.4], [-1.1, 0, 4.6], 0.17, 0.05],
    [[0.04, 0, 0.6], [0.4, 0.05, 1.3], [0.8, 0.15, 1.95], [1.32, 0.2, 2.4], [1.7, 0.25, 3.4], 0.15, 0.04], [[0.34, 0.03, 1.2], [0.46, -0.15, 1.9], [0.52, -0.25, 2.6], [0.4, -0.2, 4.4], [0.35, 0, 5.8], 0.11, 0.035],
    [[-0.3, 0.05, 1.15], [-0.42, -0.35, 1.9], [-0.35, -0.7, 2.7], [-0.4, -1, 4], 0.075, 0.03],
    // Cortes de la poda, a ras del tronco.
    [[0, 0.1, 0.72], [-0.02, 0.38, 0.8], 0.12, 0.115], [[0, 0.1, 0.25], [0.12, 0.42, 0.24], 0.12, 0.115], [[0.02, 0, 0.12], [0.62, 0.22, 0.06], 0.13, 0.11],
  ],
  masas: [[-1.45, 0.1, 4.35, 1.3], [0.45, 0, 4.95, 1.5], [1.6, 0.2, 3.85, 1.2], [0.2, 0.55, 3.55, 1.1], [0.3, -0.1, 6, 0.95], [-0.5, -1.1, 4.5, 1.25], [0.7, 1.15, 4.5, 1.2], [-2.15, 0.4, 3.7, 0.6], [2.25, -0.4, 4.6, 0.65], [-0.75, 0.2, 5.95, 0.6], [1.3, -1.5, 5.2, 0.7], [-1.05, 1.6, 3.8, 0.7]],
};

/** Los demás árboles con nombre, también leídos de las fotos. Cada uno: ramas, masas de hojas, alto y copa a escala 1, y sus colores. */
export const PROPIOS = {
  living: { ...DEL_LIVING, alto: 6.8, copa: 5.3, hoja: 'oscuro', palo: 'claro', porMasa: 58, talla: 0.3 },
  // Dos troncos de corteza rugosa: uno se tiende en arco sobre la huella y el otro sube.
  arco: { alto: 8.5, copa: 5, hoja: 'claro', palo: 'rugosa', porMasa: 40, talla: 0.3,
    ramas: [
      [[0, 0, -0.25], [0.02, 0, 0.5], [0, -0.05, 1.05], 0.3, 0.27],
      [[0, 0, 0.7], [0.15, -0.75, 1.75], [0.35, -1.75, 2.75], [0.5, -2.7, 3.7], [0.6, -3.35, 4.35], [0.65, -3.9, 4.3], [0.7, -4.5, 3.75], 0.23, 0.08],
      [[0, 0.02, 0.8], [0.1, 0.3, 2.2], [0.05, 0.25, 3.8], [0.3, 0, 5.6], [0.2, 0.1, 7.4], 0.21, 0.05], [[0.05, 0.25, 3.6], [-0.7, 0.5, 4.8], [-1.3, 0.6, 6.2], 0.09, 0.03],
      [[0.6, -3.5, 4.35], [0.5, -4, 5.1], [0.7, -4.6, 5.7], 0.07, 0.03], [[0.12, -0.7, 1.7], [0.1, -0.66, 2], 0.13, 0.125],
    ],
    masas: [[0.3, 0.1, 7.3, 1.25], [-1.2, 0.6, 6.2, 1.1], [1, -0.4, 6.4, 1.05], [0.2, 1.1, 6, 1], [0.7, -4.6, 5.2, 0.95], [0.75, -4.9, 3.9, 0.8], [0.2, -3.9, 5.9, 0.75], [-0.3, -0.3, 5.3, 0.8]] },
  // El árbol gris de la esquina del dormitorio principal, calcado de la foto tomada desde el bosque (25-dic): un tronco grueso que se tiende hacia el frente y cuatro varas rectas de corteza gris, con la copa arriba.
  gris: { alto: 10, copa: 6.5, hoja: 'oscuro', palo: 'claro', porMasa: 46, talla: 0.3,
    ramas: [
      [[-0.25, 0.05, -0.25], [-0.25, 0.12, 0.5], [-0.3, 0.38, 1.3], [-0.22, 0.6, 2.3], [-0.15, 0.95, 3.5], [-0.05, 1.3, 4.7], [0.05, 1.7, 6], [0.1, 2, 7.4], 0.29, 0.08],
      [[0.2, -0.1, -0.2], [0.22, -0.12, 2.5], [0.3, -0.2, 5.5], [0.35, -0.35, 8.6], 0.11, 0.035], [[0.42, 0.2, -0.2], [0.5, 0.22, 3], [0.62, 0.3, 6], [0.8, 0.35, 9], 0.1, 0.03],
      [[0.05, 0.3, -0.2], [0.05, 0.36, 2.8], [0, 0.5, 5.8], [-0.1, 0.7, 8.2], 0.09, 0.03], [[0.3, -0.35, -0.2], [0.36, -0.5, 3], [0.5, -0.8, 6.2], [0.7, -1.2, 8.4], 0.075, 0.03],
      [[-0.07, 1.25, 4.5], [-0.5, 0.8, 5.3], [-1, 0.3, 6.3], [-1.4, 0, 7.2], 0.06, 0.025],
    ],
    masas: [[0.1, 2.1, 7.9, 1.35], [0.5, 0.2, 9, 1.45], [-0.3, 0.8, 8.4, 1.2], [0.9, -0.5, 8.3, 1.2], [-1.5, 0, 7.6, 1.1], [1.6, 1, 7.7, 1.05], [-0.6, 2.9, 7.2, 0.95], [0.8, -1.6, 7.9, 1], [-1.9, 1.5, 7, 0.8], [2.3, -0.3, 7.4, 0.8], [0.2, 0.9, 9.6, 0.9], [-0.9, -1.4, 7.5, 0.85]] },
  torcido: { alto: 5.5, copa: 3.6, hoja: 'oscuro', palo: 'claro', porMasa: 40, talla: 0.3,
    ramas: [[[0, 0, -0.2], [-0.35, 0, 0.5], [-0.15, -0.1, 1.3], [0.35, -0.2, 2.1], [0.2, 0, 3.2], [0.4, 0, 4.6], 0.17, 0.04], [[-0.1, -0.1, 1.4], [-0.7, -0.1, 2.3], [-0.9, 0.1, 3.4], 0.09, 0.03]],
    masas: [[0.4, 0, 4.5, 1], [-0.8, 0.1, 3.5, 0.95], [0.9, -0.5, 3.6, 0.9], [0.1, 0.8, 3.5, 0.85], [0, -0.7, 2.6, 0.7]] },
};

/* ---------- Montaje ---------- */

/** Materiales y formas del lugar, que se arman una vez. `poner` devuelve el entorno de una versión. */
export function lugar() {
  const uniforme = (m, f, clave) => { m.onBeforeCompile = f; m.customProgramCacheKey = () => clave; return m; };
  const hoja = hojas(), palo = corteza();
  // El borde suave de las hojas no debe dejar el lienzo transparente: se vería el blanco de la página.
  const SIN_HALO = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const verde = (color) => uniforme(new THREE.MeshLambertMaterial({ color, map: hoja, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.42, alphaToCoverage: true, ...SIN_HALO }), (s) => {
    // La luz sigue la forma de la copa y no la de cada ramillete; de lejos las hojas no se adelgazan, y un ramillete visto de canto se desvanece.
    // Encima va un moteado fijo en el lugar, del tamaño de un puñado de hojas.
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHoja;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvHoja = ( modelMatrix * instanceMatrix * vec4( position, 1. ) ).xyz;\n#else\nvHoja = ( modelMatrix * vec4( position, 1. ) ).xyz;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHoja; float mota( vec3 p ) { p = fract( floor( p ) * vec3( .1031, .1030, .0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }').replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
      .replace('#include <map_fragment>', '#include <map_fragment>\nvec2 hx = dFdx( vMapUv ) * 1024., hy = dFdy( vMapUv ) * 1024.; diffuseColor.a *= 1. + max( 0., .5 * log2( max( dot( hx, hx ), dot( hy, hy ) ) ) ) * .17;\nfloat canto = abs( dot( normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ), normalize( vViewPosition ) ) ); diffuseColor.a *= smoothstep( .08, .34, canto ); diffuseColor.rgb *= .5 + .62 * mota( vHoja * 11. ) + .46 * mota( vHoja * 4.3 + 7. );');
  }, 'hojas');
  const HOJAS = { oscuro: verde('#71897a'), claro: verde('#80947c'), alto: verde('#8c9c80'), mata: verde('#7f9079'), amarilla: verde('#a9b25c') };
  const MADERA = { oscuro: '#6d5f55', claro: '#978d83', alto: '#7d7166' };
  MADERA.rugosa = '#55524c';
  for (const k in MADERA) MADERA[k] = new THREE.MeshLambertMaterial({ color: MADERA[k], map: palo });
  const FORMAS = { oscuro: [arbol('oscuro', 1), arbol('oscuro', 2)], claro: [arbol('claro', 3), arbol('claro', 4)], alto: [arbol('alto', 5)], mata: [mata('mata', 6), mata('mata', 7)], amarilla: [mata('amarilla', 8)] };

  // Suelo del claro y del cerro: la misma hojarasca, con manchas de maleza y de greda, y más oscura bajo los árboles. `pasto` es ese suelo cubierto de verde.
  const nadaEncima = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); nadaEncima.needsUpdate = true;
  const claro = { mapaClaro: { value: nadaEncima }, medido: { value: 0 } };
  const seco = hojarasca(), tierra = (pasto) => uniforme(new THREE.MeshLambertMaterial({ color: '#ffffff', map: seco, side: THREE.DoubleSide }), (s) => {
    Object.assign(s.uniforms, claro);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSitio;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSitio = ( modelMatrix * vec4( position, 1. ) ).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vSitio; uniform sampler2D mapaClaro; uniform float medido;
float dado( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float nube( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f *= f * ( 3. - 2. * f ); return mix( mix( dado( i ), dado( i + vec2( 1, 0 ) ), f.x ), mix( dado( i + vec2( 0, 1 ) ), dado( i + 1. ), f.x ), f.y ); }`)
      .replace('#include <map_fragment>', `vec2 q = vSitio.xz; mat2 gira = mat2( .8, .6, -.6, .8 );
float n1 = nube( q * .23 ) * .6 + nube( q * .71 ) * .28 + nube( q * 2.6 ) * .12, n2 = nube( q * .17 + 40. ) * .65 + nube( q * .9 + 9. ) * .35, fino = nube( q * 17. ) * .5 + nube( q * 41. ) * .5;
vec3 tierra = mix( texture2D( map, q / 2.1 ).rgb, texture2D( map, gira * q / 3.3 ).rgb, smoothstep( .35, .65, nube( q * .55 + 7. ) ) );
tierra = mix( tierra, tierra * vec3( 1.13, 1., .9 ), smoothstep( .58, .72, n2 ) );
float maleza = ${pasto ? '.88' : 'smoothstep( .6, .74, n1 + ( fino - .5 ) * .3 ) * .72'};
tierra = mix( vec3( dot( tierra, vec3( .3, .59, .11 ) ) ), tierra, .74 );
vec2 en = ( q - vec2( -24., -28. ) ) / vec2( 86., 86. ); vec4 lugar = medido * texture2D( mapaClaro, clamp( en, .002, .998 ) );
maleza *= 1. - max( lugar.g, lugar.r * .8 );
tierra = mix( tierra, vec3( .165, .215, .085 ) * ( .5 + fino ), maleza );
tierra = mix( tierra, vec3( .5, .37, .29 ) * ( .72 + .5 * nube( q * 7. ) * fino + .2 * n2 ), lugar.g * ( .35 + .5 * smoothstep( .3, .65, n1 ) ) ); // greda pisada
tierra = mix( tierra, mix( vec3( .065, .13, .033 ), vec3( .155, .24, .075 ), fino * .65 + n2 * .35 ), smoothstep( .3, .7, lugar.b + ( fino - .5 ) * .35 ) ); // pasto
diffuseColor.rgb *= tierra * mix( mix( 1., .5, smoothstep( -4., -13., vSitio.z ) ), mix( 1., .55, lugar.r ), medido );`);
  }, pasto ? 'pasto' : 'tierra');
  const suelo = tierra(false), pasto = tierra(true);
  const seca = new THREE.MeshLambertMaterial({ color: '#b7a48c', map: palo });
  const brizna = uniforme(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }, 'brizna'); // las dos caras toman la luz del cielo

  const compartidas = new Set(Object.values(FORMAS).flat().flatMap((f) => Object.values(f)));
  const nada = () => {}; // el clic atraviesa las hojas y llega al suelo
  const k4 = new THREE.Matrix4(), giro = new THREE.Quaternion(), tinte = new THREE.Color(), EJE = V(0, 1, 0);
  function repetir(geo, mat, l, nivel, sombra) {
    const q = new THREE.InstancedMesh(geo, mat, l.length);
    l.forEach((a, i) => { q.setMatrixAt(i, k4.compose(V(a.en[0], nivel(a.en[1], a.en[0]), a.en[1]), giro.setFromAxisAngle(EJE, a.giro), V(a.e, a.e, a.e))); q.setColorAt(i, tinte.setHSL(0.2 + a.tono * 0.17, 0.15, 0.62 + ((a.tono * 7.3) % 1) * 0.24)); });
    q.castShadow = sombra; q.receiveShadow = sombra; q.raycast = nada;
    return q;
  }

  function poner(m, vistas) {
    const g = new THREE.Group(), nivel = (y, x) => altoTerreno(m, y, x) - m.alturas.losa, plantas = plantar(m, vistas);
    for (const t in FORMAS) FORMAS[t].forEach((f, i) => {
      const l = plantas.filter((a) => a.tipo === t && Math.floor(a.tono * 97) % FORMAS[t].length === i), cerca = l.filter((a) => !a.lejos), lejos = l.filter((a) => a.lejos);
      if (cerca.length) { g.add(repetir(f.hojas, HOJAS[t], cerca, nivel, true)); if (f.madera) g.add(repetir(f.madera, MADERA[t], cerca, nivel, true)); }
      if (lejos.length) { g.add(repetir(f.lejos, HOJAS[t], lejos, nivel, false)); if (f.madera) g.add(repetir(f.palitos, MADERA[t], lejos, nivel, false)); }
    });
    // Árboles con nombre, dibujados uno por uno. Los que se sacan no van.
    for (const { en: [x, y], alto, copa: c, forma = 'living' } of (m.arboles ?? []).filter(seQueda)) {
      const f = PROPIOS[forma];
      if (!f) continue;
      const r = azar(31), P = ([a, b, z]) => V(a, z, b), palos = f.ramas.map((l) => rama(l.slice(0, -2).map(P), l.at(-2), l.at(-1), 10, l.length > 5 ? 18 : 5));
      for (const q of [new THREE.Mesh(juntar(palos), MADERA[f.palo]), new THREE.Mesh(copa(f.masas, f.porMasa, f.talla, r), HOJAS[f.hoja])]) { q.scale.set(c / f.copa, alto / f.alto, c / f.copa); q.position.set(x, nivel(y, x), y); q.castShadow = q.receiveShadow = true; q.raycast = nada; g.add(q); }
    }
    if (claro.mapaClaro.value !== nadaEncima) claro.mapaClaro.value.dispose();
    claro.medido.value = m.claro ? 1 : 0; claro.mapaClaro.value = m.claro ? mapaClaro(m) : nadaEncima;
    g.add(ramasCaidas(m, nivel)); if (m.pasto) g.add(brotes(m, nivel)); if (m.plantas) g.add(...macizos(m, nivel));
    return g;
  }
  /** Las hojas del pasto, en matitas de 5 a 9 cm sobre el suelo ya pintado de verde. */
  function brotes(m, nivel) {
    const r = azar(43), b = m.pasto.panos.flat(), e = m.escalera?.rect, z = m.piscina, [x0, x1, y0, y1] = [0, 1].flatMap((k) => [Math.min, Math.max].map((f) => f(...b.map((q) => q[k])))), p = [], no = [], co = [];
    for (let i = 0; i < 11; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * 0.09, x = Math.cos(a) * d, z = Math.sin(a) * d, t = r() * 6.283, w = 0.0035 + r() * 0.002, u = r() * 6.283, cae = 0.01 + r() * 0.035, h = 0.05 + r() * 0.04, k = 0.75 + r() * 0.4;
      p.push(x - Math.cos(t) * w, 0, z - Math.sin(t) * w, x + Math.cos(t) * w, 0, z + Math.sin(t) * w, x + Math.cos(u) * cae, h, z + Math.sin(u) * cae);
      no.push(0, 1, 0, 0, 1, 0, 0, 1, 0); co.push(0.1 * k, 0.17 * k, 0.035 * k, 0.1 * k, 0.17 * k, 0.035 * k, 0.21 * k, 0.33 * k, 0.1 * k);
    }
    const g = new THREE.BufferGeometry(); for (const [k, l] of [['position', p], ['normal', no], ['color', co]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, 3));
    const n = Math.round(areaPasto(m) * 75), q = new THREE.InstancedMesh(g, brizna, n);
    for (let i = 0; i < n;) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), s = 0.8 + r() * 0.45; if (!enPasto(m, x, y) || (e && x > e[0] && x < e[2] && y < e[3]) || (z && x > z.rect[0] - z.borde && x < z.rect[2] + z.borde && y > z.rect[1] - z.borde && y < z.rect[3] + z.borde)) continue; q.setMatrixAt(i, k4.compose(V(x, nivel(y, x), y), giro.setFromAxisAngle(EJE, r() * 6.283), V(s, s, s))); q.setColorAt(i++, tinte.setRGB(0.85 + r() * 0.35, 0.9 + r() * 0.2, 0.8 + r() * 0.3)); }
    q.receiveShadow = true; q.raycast = nada;
    return q;
  }
  /** Fila de matas verdes frente a la casa (agapantos): hojas largas que se doblan y, en algunas, la flor. */
  function macizos(m, nivel) {
    const r = azar(61), { x: [x0, x1], y: fila, cada, alto } = m.plantas, matas = plantasDe(m), arma = (flor) => {
      const p = [], no = [], co = [], tri = (a, b, c, q, s) => { for (const [v, k] of [[a, q], [b, q], [c, s]]) { p.push(...v); no.push(0, 1, 0); co.push(...k); } };
      for (let i = 0; i < 46; i++) {
        const u = r() * 6.283, h = alto * (0.6 + r() * 0.4), sale = 0.12 + r() * 0.2, w = 0.011 + r() * 0.005, k = 0.7 + r() * 0.5, [cx, cz] = [Math.cos(u), Math.sin(u)], b = 0.05 * r();
        const en = (t) => [cx * (b + sale * t * t), h * (1.7 * t - 0.85 * t * t) / 0.85, cz * (b + sale * t * t)], N = 5;
        for (let j = 0; j < N; j++) { const [A, B] = [en(j / N), en((j + 1) / N)], [g0, g1] = [j / N, (j + 1) / N].map((t) => w * (1 - t ** 3)), lado = ([x, y, z], g) => [x - cz * g, y, z + cx * g], q = [0.035, 0.085, 0.022].map((v) => v * k * (0.6 + j / N)), s = [0.075, 0.17, 0.045].map((v) => v * k * (0.6 + j / N)); tri(lado(A, -g0), lado(A, g0), lado(B, g1), q, s); tri(lado(A, -g0), lado(B, g1), lado(B, -g1), q, s); }
      }
      if (flor) for (const [fx, fz, fh] of [[0.05, 0.03, 1.35], [-0.07, -0.02, 1.2]]) {
        const h = alto * fh; tri([fx - 0.004, 0, fz], [fx + 0.004, 0, fz], [fx, h, fz], [0.06, 0.13, 0.04], [0.06, 0.13, 0.04]);
        for (let i = 0; i < 60; i++) { const a = i * 2.39996, v = 1 - (1.6 * i) / 60, s = Math.sqrt(Math.max(0, 1 - v * v)), c = [fx + Math.cos(a) * s * 0.055, h + v * 0.05, fz + Math.sin(a) * s * 0.055], j = () => (r() - 0.5) * 0.04, q = [0.2, 0.2, 0.55], t = [0.36, 0.36, 0.75]; tri([c[0] + j(), c[1] + j(), c[2] + j()], [c[0] + j(), c[1] + j(), c[2] + j()], [c[0] + j(), c[1] + j(), c[2] + j()], q, t); }
      }
      const g = new THREE.BufferGeometry(); for (const [k, l] of [['position', p], ['normal', no], ['color', co]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, 3)); return g;
    };
    return [0, 1].map((flor) => { const l = matas.filter((_, i) => (i % 3 === 1) === !!flor), q = new THREE.InstancedMesh(arma(flor), brizna, l.length); l.forEach(([x, y], i) => { const s = 0.88 + r() * 0.24; q.setMatrixAt(i, k4.compose(V(x, nivel(y, x), y), giro.setFromAxisAngle(EJE, r() * 6.283), V(s, s, s))); q.setColorAt(i, tinte.setRGB(1, 1, 1)); }); q.castShadow = q.receiveShadow = true; q.raycast = nada; return q; });
  }
  /** Ramas secas en el suelo del claro. */
  function ramasCaidas(m, nivel) {
    const r = azar(17), n = m.claro ? 420 : 170, q = new THREE.InstancedMesh(rama([V(-0.5, 0.012, 0), V(-0.1, 0.03, 0.07), V(0.5, 0.012, -0.03)], 0.014, 0.006, 4, 5), seca, n), obra = [...m.cuerpos, ...m.exterior, ...(m.piscina ? [m.piscina] : [])].map((o) => o.rect);
    for (let i = 0; i < n;) { const x = -8 + r() * 54, y = -4 + r() * 42, l = 0.4 + r() ** 2 * 1.7; if (obra.some(([a, b, c, d]) => x > a - 1.2 && x < c + 1.2 && y > b - 1.2 && y < d + 1.2) || enPasto(m, x, y)) continue; q.setMatrixAt(i++, k4.compose(V(x, nivel(y, x), y), giro.setFromAxisAngle(EJE, r() * 6.283), V(l, 1 + l * 0.4, l))); }
    q.receiveShadow = true; q.raycast = nada;
    return q;
  }
  return { suelo, pasto, poner, compartidas };
}
