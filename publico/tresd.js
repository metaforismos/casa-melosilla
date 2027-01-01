// La misma casa en 3D. Ejes: X = x del plano, Y = altura, Z = y del plano.
import * as THREE from 'three';
import { SIDING, vistaDe, piezasPiel, ranurasPiel, guardapolvos, MARCO, tramo, conHuecos, porFuera, altoMuro, altoCielo, altoVano, altoTecho, altoCieloRaso, vigaOculta, aceroAutos, altoAutos, cuerpoViga, techosCostado, paneles, partesQuincho, piezasAfuera, piezasPiso, desnivel, vidriosDe, franjasDe, costanerasDe, altoPatio, perfiles, altoTerreno, techos, cajas, largoCasa, fondoCasa, trozosDivisor, tabiqueBano, piezasLivianas, puertasCloset, plataforma, altoEstanque } from './geometria.js';
import { lugar, cielo as pintarCielo, plantar, ESPECIES } from './bosque.js';
import { luz as montarLuz, conLuzReal, ponerReparto } from './luz.js';
import { sol as solEn, haciaElSol, claridad, sobreElCerro, tonoSol, enElPiso, adelante, piezas, copas } from './dia.js';
import { loQueEs, loQueLleva, loSuyo } from './materiales.js';
import { GRUPOS, TUBO, piezasEstructura } from './estructura.js';
import { GRUPOS_METALCON, GRUPOS_SIP } from './metalcon.js';
import { GRUPOS_MADERA, piezasMadera } from './madera.js';
import { taller, ceramicas, lisos, plafones, luzDe } from './enseres.js';
import { OJOS, solidos, puertas, mover, librar, nivel, bajoTecho, destino, bajada, mirarAbierto, ruta, esRueda } from './paseo.js';

const PIEL = 0.03; // tablas por fuera, blanco por dentro

const azar = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/** Lienzo de alturas (claro = alto), a la mitad del tamaño de su color: encima se dibuja con las mismas medidas. */
const alturas = (l) => { const c = document.createElement('canvas'); c.width = c.height = l / 2; const h = c.getContext('2d', { willReadFrequently: true }); h.scale(0.5, 0.5); h.fillStyle = '#808080'; h.fillRect(0, 0, l, l); return h; };
const gris = (v) => `rgb(${[v, v, v].map(Math.round).join()})`;
/** El relieve que toma la luz: del dibujo de alturas sale hacia dónde se inclina la superficie en cada punto (junturas, costuras, grano). Queda en la textura de color `t` y calza con ella. */
const RELIEVE = 2.2;
function relieve(h, t) {
  const c = h.canvas, l = c.width, a = h.getImageData(0, 0, l, l), d = a.data, z = new Float32Array(l * l);
  for (let i = 0; i < z.length; i++) z[i] = (d[i * 4] / 255) * RELIEVE;
  for (let y = 0, i = 0; y < l; y++) for (let x = 0; x < l; x++, i += 4) {
    const dx = z[y * l + ((x + 1) % l)] - z[y * l + ((x + l - 1) % l)], dy = z[((y + 1) % l) * l + x] - z[((y + l - 1) % l) * l + x], k = 127.5 / Math.hypot(dx, dy, 1);
    d[i] = 127.5 - dx * k; d[i + 1] = 127.5 + dy * k; d[i + 2] = 127.5 + k;
  }
  h.putImageData(a, 0, 0);
  const n = new THREE.CanvasTexture(c); n.wrapS = n.wrapT = THREE.RepeatWrapping; n.repeat.copy(t.repeat); n.anisotropy = t.anisotropy;
  t.userData.relieve = n;
  return t;
}
/** Tablas de `paso` metros con su veta, su nudo y su propio tono; con `veta` en cero, planchas lisas de zinc. La textura va en metros. */
function tablas(base, junta, paso = 0.18, veta = 1) {
  const n = 8, l = 1024, c = document.createElement('canvas'), r = azar(Math.round(paso * 1000) + 7), h = alturas(l), r2 = azar(Math.round(paso * 1000) + 31);
  c.width = c.height = l;
  const g = c.getContext('2d'), w = l / n;
  g.fillStyle = base; g.fillRect(0, 0, l, l);
  for (let i = 0; i < n; i++) {
    const x = i * w, claro = r() < 0.5;
    h.fillStyle = gris(128 + (r2() - 0.5) * (veta ? 24 : 8)); h.fillRect(x, 0, w, l); // cada tabla queda a su propio nivel
    g.save(); g.beginPath(); g.rect(x, 0, w, l); g.clip(); h.save(); h.beginPath(); h.rect(x, 0, w, l); h.clip();
    g.fillStyle = `rgba(${claro ? '255,246,230' : '40,24,10'},${(veta ? 0.05 : 0.02) + r() * (veta ? 0.13 : 0.04)})`; g.fillRect(x, 0, w, l);
    for (let k = 0; k < 46 * veta; k++) { const u = x + r() * w, d = (r() - 0.5) * 16, oscura = r() < 0.7; g.strokeStyle = `rgba(${oscura ? '74,44,18' : '255,240,214'},${0.05 + r() * 0.14})`; h.strokeStyle = oscura ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.13)'; h.lineWidth = g.lineWidth = 0.8 + r() * 2.4; for (const q of [g, h]) { q.beginPath(); q.moveTo(u, 0); q.bezierCurveTo(u + d, l * 0.33, u - d, l * 0.66, u, l); q.stroke(); } }
    if (veta && r() < 0.6) { const u = x + w * (0.25 + r() * 0.5), v = r() * l; for (let k = 5; k > 0; k--) { g.strokeStyle = 'rgba(70,38,14,.24)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(u, v, k * 2.6, k * 5.4, 0, 0, 6.283); g.stroke(); } }
    g.restore(); h.restore();
    // La juntura entre dos tablas va hundida; la costura de la plancha, levantada.
    if (veta) { h.fillStyle = '#000'; h.fillRect(x, 0, 5, l); } else { const q = h.createLinearGradient(x, 0, x + 26, 0); q.addColorStop(0, '#808080'); q.addColorStop(0.27, '#fff'); q.addColorStop(0.73, '#fff'); q.addColorStop(1, '#808080'); h.fillStyle = q; h.fillRect(x, 0, 26, l); }
    if (veta) { g.fillStyle = junta; g.fillRect(x, 0, 5, l); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 5, 0, 2, l); } else { g.fillStyle = junta; g.fillRect(x, 0, 11, l); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x + 11, 0, 5, l); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + 16, 0, 9, l); }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / (paso * n), 1 / (paso * n)); t.userData.metros = true;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return relieve(h, t);
}
/** Las costuras de un techo de plancha corren con la caída: la misma plancha de los muros, girada. */
const girada = (t) => { t.rotation = t.userData.relieve.rotation = Math.PI / 2; return t; };
/** Superficies interiores, en metros: tabla horizontal pintada (`paso` = ancho de la tabla), madera lisa sin junturas y palmetas de `w` × `h`. */
function tela(metros, base, dibuja, l = 1024) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); let h = null; c.width = c.height = l; g.fillStyle = base; g.fillRect(0, 0, l, l); dibuja(g, l, azar(4177), () => (h ??= alturas(l))); // quien tiene relieve pide su lienzo de alturas
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / metros, 1 / metros); t.userData.metros = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  return h ? relieve(h, t) : t;
}
const tablaPintada = (paso) => tela(paso * 8, '#f4f2ec', (g, l, r, alto) => { const h = alto(), r2 = azar(53); for (let i = 0; i < 8; i++) { const y = (i * l) / 8; h.fillStyle = gris(128 + (r2() - 0.5) * 10); h.fillRect(0, y, l, l / 8); h.fillStyle = '#2c2c2c'; h.fillRect(0, y, l, 6); g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '120,110,95'},${0.02 + r() * 0.035})`; g.fillRect(0, y, l, l / 8); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(0, y + 6, l, 3); g.fillStyle = '#a9a59b'; g.fillRect(0, y, l, 4); g.fillStyle = '#cfcbc1'; g.fillRect(0, y + 4, l, 2); } });
/** Siding de fibrocemento: tabla horizontal montada, con la veta en relieve. El borde de abajo de cada una sale y le hace sombra a la siguiente; cada 3,66 m va una unión, corrida de una fila a otra. */
const siding = (base, vista = SIDING, uniones = true, desde = 0) => {
  const F = 8, LARGO = 3.66, t = tela(vista * F, base, (g, l, r, alto) => {
    const h = alto(), b = l / F;
    for (let i = 0; i < F; i++) {
      const y = i * b, x = ((i * 3) % F) * (l / F) + r() * 40, q = h.createLinearGradient(0, y, 0, y + b); q.addColorStop(0, '#5c5c5c'); q.addColorStop(1, '#c4c4c4'); h.fillStyle = q; h.fillRect(0, y, l, b);
      g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.05})`; g.fillRect(0, y, l, b);
      for (let k = 0; k < 34; k++) { const v = y + 8 + r() * (b - 12), d = (r() - 0.5) * 7, u = r() * l, w = 60 + r() * 420, osc = r() < 0.7; g.strokeStyle = `rgba(${osc ? '0,0,0' : '255,255,255'},${0.04 + r() * 0.08})`; h.strokeStyle = osc ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.12)'; h.lineWidth = g.lineWidth = 1 + r() * 1.6; for (const z of [g, h]) for (const o of [0, -l]) { z.beginPath(); z.moveTo(u + o, v); z.bezierCurveTo(u + o + w * 0.3, v + d, u + o + w * 0.7, v - d, u + o + w, v); z.stroke(); } }
      const s = g.createLinearGradient(0, y, 0, y + 20); s.addColorStop(0, 'rgba(0,0,0,.72)'); s.addColorStop(0.35, 'rgba(0,0,0,.42)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(0, y, l, 20);
      g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, y + b - 3, l, 3); if (uniones) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x % l, y, 1.6, b); }
    }
  });
  for (const q of [t, t.userData.relieve]) { q.repeat.x = 1 / LARGO; q.offset.y = -desde / (vista * F); } // con `piel` (V60) una hilada parte justo en `desde` y las uniones se dibujan una por una
  return t;
};
const maderaLisa = (base, veta) => tela(1.3, base, (g, l, r) => { for (let i = 0; i < 190; i++) { const x = r() * l, d = (r() - 0.5) * 26; g.strokeStyle = `rgba(${r() < 0.6 ? veta : '255,238,208'},${0.03 + r() * 0.07})`; g.lineWidth = 0.8 + r() * 3; for (const k of [-l, 0, l]) { g.beginPath(); g.moveTo(x + k, 0); g.bezierCurveTo(x + k + d, l * 0.33, x + k - d, l * 0.66, x + k, l); g.stroke(); } } });
const palmetas = (base, junta, w, h) => tela(w * 2, base, (g, l, r, alto) => { const f = (w * 2) / h, a = l / 2, b = l / f, z = alto(); z.strokeStyle = '#4a4a4a'; z.lineWidth = 4; for (let j = 0; j < f; j++) for (let i = -1; i < 2; i++) { const x = i * a + (j % 2 ? a / 2 : 0), y = j * b; g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '70,60,48'},${r() * 0.05})`; g.fillRect(x, y, a, b); g.strokeStyle = junta; g.lineWidth = 3; g.strokeRect(x, y, a, b); z.strokeRect(x, y, a, b); } });
/** Porcelanato rústico de la terraza (RAK Lounge gris, Andrés): piezas de `w` × `h` metros a junta seguida, con el jaspeado a lo largo y el grano de la foto de la tienda. */
const porcelanato = (base, junta, w, h) => tela(w * 2, base, (g, l, r, alto) => {
  const z = alto(), n = Math.round((w * 2) / h), a = l / 2, b = l / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < 2; i++) {
    const [x, y] = [i * a, j * b], tono = (r() - 0.5) * 0.07;
    g.save(); g.beginPath(); g.rect(x, y, a, b); g.clip();
    g.fillStyle = tono > 0 ? `rgba(255,252,248,${tono * 3})` : `rgba(96,84,76,${-tono})`; g.fillRect(x, y, a, b);
    for (let k = 0; k < 90; k++) { const [largo, u, v] = [a * (0.12 + r() * 0.4), x + r() * a, y + r() * b], claro = r() < 0.5; g.fillStyle = `rgba(${claro ? '255,251,246' : '118,104,96'},${0.006 + r() * 0.016})`; g.beginPath(); g.ellipse(u, v, largo / 2, 4 + r() * 16, 0, 0, 6.2832); g.fill(); }
    g.restore();
  }
  for (let i = 0; i < 16000; i++) { const [u, v, t] = [r() * l, r() * l, r()]; g.fillStyle = `rgba(${t < 0.5 ? '92,80,74' : '255,252,248'},${0.05 + r() * 0.1})`; g.fillRect(u, v, 1.4, 1.4); z.fillStyle = t < 0.5 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.16)'; z.fillRect(u, v, 2, 2); }
  for (const [q, color] of [[g, junta], [z, '#4a4a4a']]) { q.fillStyle = color; for (let i = 0; i <= 2; i++) q.fillRect(i * a - 1.3, 0, 2.6, l); for (let j = 0; j <= n; j++) q.fillRect(0, j * b - 1.3, l, 2.6); }
});
/**
 * Piso de la casa: gres Klipen Maderato Almendro mate (KPG-10-1197), 20 × 120 cm, medido en la foto de MK (25-dic). Cuatro estampas que se giran, como salen de la caja: veta que rodea los nudos,
 * manchas pardas y rizos claros. Es liso: solo se hunde la junta, de 3 mm. Entre filas las tablas se corren 20 cm, lo máximo que pide MK para un gres hecho en América (viene de Perú).
 */
const CORRE = [0, 1, 2, 1, 2, 3, 4, 3, 4, 5, 0, 5]; // de a 20 cm; la última fila calza con la primera
const gres = () => tela(2.4, '#a9967c', (g, l, r, alto) => {
  const N = 256, dado = Float32Array.from({ length: N * N }, r), W = Math.round(l / 2), H = Math.round(l / 12), junta = (0.003 * l) / 2.4, z = alto();
  const ruido = (x, y) => { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); const i = a & 255, j = (b & 255) * N, i1 = (a + 1) & 255, j1 = ((b + 1) & 255) * N; return (dado[j + i] * (1 - u) + dado[j + i1] * u) * (1 - v) + (dado[j1 + i] * (1 - u) + dado[j1 + i1] * u) * v; };
  const paso = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // Los nudos de cada estampa, en centímetros: a lo largo, a lo ancho y porte.
  const estampas = [[[64, 14, 0.95], [37, 6, 0.4], [1, 9, 0.6]], [[90, 4, 0.7]], [[29, 2, 0.6], [103, 14, 0.5]], [[50, 18, 0.45]]].map((nudos, n) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d'), a = q.createImageData(W, H), d = a.data, o = n * 61.7;
    for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 4) {
      const x = (k / W) * 120, y = (j / H) * 20; let v = y + (ruido(x * 0.035 + o, y * 0.09 + o) - 0.5) * 3, mancha = 0, cerca = 0;
      for (const [nx, ny, t] of nudos) { const u = (x - nx) / (15 * t + 4), w = (y - ny) / (2.6 * t + 1), e = Math.exp(-u * u); v += e * 1.8 * t * Math.tanh(w); cerca = Math.max(cerca, Math.exp(-u * u * 0.35 - w * w * 0.12)); mancha = Math.max(mancha, t ** 0.4 * Math.exp(-u * u * 2.6 - w * w * 0.9)); }
      const ancha = ruido(x * 0.045 + o, v * 0.55 + o) * 0.6 + ruido(x * 0.11 + o, v * 1.5) * 0.4, fibra = ruido(x * 0.4 + o, v * 5.5), fina = ruido(x * 1.1, v * 15 + o);
      const oscuro = paso(0.42, 0.85, ancha) * 0.42 + paso(0.55, 0.95, fibra) * 0.2 + paso(0.6, 1, fina) * 0.16 + (mancha > 0.04 ? paso(0.12, 1, mancha + (fibra - 0.5) * 0.35 + (ancha - 0.5) * 0.7) * 1.1 : 0);
      const rizo = cerca < 0.1 ? 0 : paso(0.55, 0.95, Math.sin(v * 4.4 + ruido(x * 0.2 + o, y * 0.7) * 11)) * paso(0.1, 0.5, cerca) * paso(0.35, 0.6, ruido(x * 0.07 + 9, y * 0.3 + o)), claro = paso(0.45, 0.1, ancha) * 0.45 + paso(0.4, 0.05, fibra) * 0.25 + rizo * 0.8;
      const t = Math.min(1, oscuro), s = Math.min(1, claro) * (1 - t);
      d[i] = 175 - 50 * t + 18 * s; d[i + 1] = 156 - 50 * t + 20 * s; d[i + 2] = 130 - 48 * t + 23 * s; d[i + 3] = 255;
    }
    q.putImageData(a, 0, 0); return c;
  });
  // Se dibuja acostado y queda parado: las tablas corren a lo largo de la textura.
  g.setTransform(0, 1, 1, 0, 0, 0); z.setTransform(0, 0.5, 0.5, 0, 0, 0);
  const h = l / 12; let antes = -1;
  CORRE.forEach((c, j) => { for (const i of [0, 1]) {
    let n; do n = Math.floor(r() * 4); while (n === antes); antes = n;
    const x = ((c / 12 + i / 2) % 1) * l, vuelta = r() < 0.5, tono = (r() - 0.5) * 0.09;
    for (const u of x + l / 2 > l ? [x, x - l] : [x]) {
      g.save(); g.translate(u + l / 4, (j + 0.5) * h); if (vuelta) g.rotate(Math.PI); g.drawImage(estampas[n], -l / 4, -h / 2, l / 2, h);
      g.fillStyle = tono > 0 ? `rgba(255,248,236,${tono})` : `rgba(74,56,36,${-tono})`; g.fillRect(-l / 4, -h / 2, l / 2, h); g.restore();
    }
    for (const [q, color] of [[g, '#7d6b53'], [z, '#3c3c3c']]) { q.fillStyle = color; q.fillRect(x - junta / 2, j * h, junta, h); if (x === 0) q.fillRect(l - junta / 2, j * h, junta / 2, h); }
  } });
  for (const [q, color] of [[g, '#7d6b53'], [z, '#3c3c3c']]) { q.fillStyle = color; for (let j = 0; j <= 12; j++) q.fillRect(0, j * h - junta / 2, l, junta); }
}, 2048);
/** Grano fino de hormigón o estuco, también en metros. */
function grano(base, fuerza = 0.1) {
  const l = 512, c = document.createElement('canvas'), r = azar(91), h = alturas(l);
  c.width = c.height = l;
  const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, l, l);
  for (let i = 0; i < (fuerza > 0.2 ? 9000 : 2600); i++) { const oscuro = r() < 0.5, cuanto = r() * fuerza; g.fillStyle = `rgba(${oscuro ? '60,52,42' : '255,255,255'},${cuanto})`; h.fillStyle = `rgba(${oscuro ? '0,0,0' : '255,255,255'},${Math.min(1, cuanto * 2.5)})`; const x = r() * l, y = r() * l, k = 0.8 + r() ** 5 * (fuerza > 0.2 ? 5 : 26); for (const a of [-l, 0, l]) for (const b of [-l, 0, l]) for (const q of [g, h]) { q.beginPath(); q.arc(x + a, y + b, k, 0, 6.283); q.fill(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.5, 0.5); t.userData.metros = true; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return relieve(h, t);
}
const mate = (color, mas = {}) => conLuzReal(new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...(mas.map?.userData.relieve && { normalMap: mas.map.userData.relieve }), ...mas }), mas.transparent);

// Miradas a la altura de los ojos (1,60 m) salvo la aérea. [x, y del plano, altura]
// Van en el orden en que se recorre la casa; `texto` acompaña a quien la mira por primera vez.
const MIRADAS = [
  { id: 'llegada', nombre: 'Llegada', de: [12.5, 32, 1.7], a: [12.5, 5.4, 3], fov: 40, ancho: 70, texto: 'Así se ve la casa al llegar. La puerta de entrada está al fondo del patio.' },
  { id: 'patio', nombre: 'Patio', de: [6.2, 9.7, 1.6], a: [7.6, 8.9, 1.72], fov: 74, texto: 'El patio une los dormitorios con el living. Se entra por la puerta de madera.' },
  { id: 'living', nombre: 'Living y comedor', de: [18.95, 9.7, 1.6], a: [19.95, 8.4, 1.52], fov: 72, texto: 'Living, comedor y cocina en un solo espacio. Gira para ver las ventanas del frente.' },
  { id: 'galeria', nombre: 'Galería', de: [16.9, 0.72, 1.6], a: [15.4, 0.71, 1.56], fov: 66, texto: 'La galería lleva a los dormitorios, con ventanas hacia el bosque.' },
  { id: 'suite', nombre: 'Dormitorio principal', de: [0.6, 7.2, 1.6], a: [1.6, 8.7, 1.78], fov: 74, texto: 'El dormitorio principal, con la TV frente a la cama y ventanas al frente y al patio.' },
  { id: 'costado', nombre: 'De costado', de: [66, 13, 6], a: [14, -9, 5.5], fov: 40, ancho: 58, texto: 'Desde el lado de los autos se ve cómo el cerro sube detrás de la casa.' },
  { id: 'aire', nombre: 'Desde el aire', de: [27, 27, 18], a: [14, 4.8, 0], fov: 40, ancho: 66, texto: 'La casa completa. Toca un lugar para bajar hasta ahí, o «Sin techo» para ver los espacios por dentro.' },
];

/** Vistas para comparar versiones (V60): las mismas cámaras en todas, para que cambie la casa y no el punto de vista. No son paradas del recorrido
    ni mueven el bosque. `orto` mira desde muy lejos con un lente muy largo, sin niebla y sin lo que queda delante: casi una fachada dibujada. */
export const CRITICA = [
  { id: 'c-frontal', nombre: '1. Fachada frontal, de frente', de: [15, 409, 22], a: [15, 9, 1.6], fov: 1.2, ancho: 5, orto: 1, texto: 'El frente completo, sin perspectiva: sirve para medir proporciones, ritmo y alineaciones.' },
  { id: 'c-persona', nombre: '2. Frente, a la altura de una persona', de: [9, 25, 1.2], a: [9, 9, 1.7], fov: 40, ancho: 64, texto: 'El frente de la casa como lo ve alguien parado en el pasto.' },
  { id: 'c-suite', nombre: '3. Desde el extremo de la suite', de: [0.6, 15.6, 1.6], a: [10.5, 8.6, 1.9], fov: 72, ancho: 84, texto: 'En diagonal desde el lado del dormitorio principal y el árbol gris.' },
  { id: 'c-vehiculo', nombre: '4. Desde la llegada de los autos', de: [33, 16.5, 1.5], a: [16, 5.5, 1.8], fov: 56, ancho: 74, texto: 'En diagonal desde donde llegan los autos.' },
  { id: 'c-jardin', nombre: '5. Desde el jardín y la piscina', de: [14.4, 18.2, 1.2], a: [14.4, 9, 1.5], fov: 50, ancho: 70, texto: 'Desde el otro lado de la piscina, mirando el living comedor y la terraza.' },
  { id: 'c-acceso', nombre: '6. El acceso principal', de: [22.4, 7.4, 1.6], a: [18, 4.3, 1.45], fov: 58, texto: 'Llegando a la puerta de entrada por la terraza.' },
  { id: 'c-quincho', nombre: '7. Del quincho al jardín', de: [20.5, 1.5, 1.6], a: [20.3, 12, 0.9], fov: 66, texto: 'Desde el fuego, mirando la mesa, el pasto y la piscina.' },
  { id: 'c-autos', nombre: '8. De los autos a la puerta', de: [26.85, 6.3, 1.6], a: [18, 4.5, 1.4], fov: 58, texto: 'Al bajar del auto: el paso techado hasta la puerta de entrada.' },
  { id: 'c-cerro', nombre: '9. Fachada posterior, desde el cerro', de: [10, -15, 9.6], a: [12, 0, 2.6], fov: 46, ancho: 70, claro: 1, texto: 'La casa vista desde la ladera, con su techo y sus instalaciones. Sin el bosque, que desde ahí la tapa.' },
  { id: 'c-aerea', nombre: '10. Vista aérea del emplazamiento', de: [15, 44, 36], a: [15, 6, 0], fov: 40, ancho: 60, texto: 'El conjunto en el claro: casa, terraza, autos, piscina, entrada y cerro.' },
  { id: 'c-living', nombre: '11. Living hacia el jardín', de: [14.4, 3.9, 1.6], a: [14.4, 9, 1.75], fov: 74, texto: 'Desde la cocina, el living comedor con sus ventanas y vidrios altos al frente.' },
  { id: 'c-cocina', nombre: '12. Cocina hacia el living', de: [17.2, 1.1, 1.6], a: [12.4, 7.4, 1.35], fov: 74, texto: 'Desde el rincón de la cocina hacia el living.' },
  { id: 'c-pasillo', nombre: '13. Pasillo con luz cenital', de: [10.65, 3.82, 1.6], a: [4.2, 3.82, 1.8], fov: 70, texto: 'El pasillo de 1,20 m con sus dos lucarnas.' },
  { id: 'c-dormitorio', nombre: '14. Dormitorio principal', de: [3.75, 4.85, 1.6], a: [0.9, 8.3, 1.6], fov: 74, texto: 'El dormitorio principal desde su puerta.' },
].map((q) => ({ ...q, critica: true }));
/** Qué se ve de la escena: todo; la casa sin muebles, autos ni plantas; o la maqueta blanca, para mirar solo el volumen. */
export const MODOS = ['todo', 'casa', 'maqueta'];

/** Desde dónde se mira la estructura sola: de frente y no tan alto, para que se vea también lo que va enterrado. */
const ESQUELETO = { de: [36.4, 36, 16.6], a: [20.9, 2.4, 0], fov: 36, ancho: 63 }, ESQUELETO_PARADO = { de: [49, 25.4, 21.4], a: [18, 4.2, 0], fov: 50, ancho: 36 }; // en un teléfono parado, a lo largo

/** Paradas de una versión: `miradas` del modelo cambia las que ya existen, saca una (`quita`) o suma otras; `tras` dice detrás de cuál van. */
export function paradas(m) {
  const l = MIRADAS.map((q) => ({ ...q, ...m?.miradas?.find((x) => x.id === q.id) })).filter((q) => !q.quita);
  for (const q of m?.miradas ?? []) if (q.tras) {
    const i = l.findIndex((x) => x.id === q.id), [p] = i < 0 ? [q] : l.splice(i, 1);
    l.splice(l.findIndex((x) => x.id === q.tras) + 1, 0, p);
  }
  return l;
}

/** Monta el 3D en `el`. Avisa cuando alguien camina (`alCaminar`), cuando mira a otro lado (`alMirar`) y dónde está (`alPintar`). */
export function montar(el, { alCaminar, alMirar, alPintar, alLuz = () => {}, alTocar = () => {} }) {
  const r = new THREE.WebGLRenderer({ antialias: false });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  el.append(r.domElement);

  const escena = new THREE.Scene();
  escena.background = pintarCielo();
  escena.fog = new THREE.Fog('#eef3f4', 60, 170);
  escena.backgroundIntensity = 1.5;
  const capa = new THREE.Scene(), camara = new THREE.PerspectiveCamera(50, 1, 0.05, 320), luz = montarLuz(r, escena, camara, capa);
  const pintar = () => { const dentro = !!modelo && !e.aire && bajoTecho(modelo, e.x, e.y); if (dia?.hecha) ajustarOjo(); luz.pintar(dentro, dia ? dia.colgada ?? null : dentro && modelo.interior ? luzDe(modelo, e.x, e.y) : null, modelo?.interior ? 1.28 : 1); alPintar(e); };
  // Lo que reflejan el vidrio, el zinc, los paneles y el agua. Parte como un cielo pintado y, al cargar una casa, pasa a ser el lugar de verdad (`reflejar`).
  const pulido = new THREE.PMREMGenerator(r), brillo = (() => { const t = pintarCielo(true), q = pulido.fromEquirectangular(t); t.dispose(); return q; })(), reflejo = brillo.texture, brilla = (envMapIntensity) => ({ envMap: reflejo, envMapIntensity });
  const cubo = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }), ojoCubo = new THREE.CubeCamera(0.3, 320, cubo), SUELO_REFLEJADO = 0.4;
  /** El bosque, el cerro y el cielo de verdad, mirados desde el centro de la casa sin ella: eso es lo que se ve reflejado en los vidrios y los metales. */
  function reflejar(m, entorno) {
    const vistos = casa.children.map((o) => o.visible);
    for (const o of casa.children) o.visible = entorno.includes(o);
    // El suelo va más oscuro: lo que mira hacia abajo (un alero, el techo de los autos) refleja suelo a la sombra, no el claro asoleado.
    for (const t of [sitio.suelo, sitio.pasto]) t.color.setScalar(SUELO_REFLEJADO);
    ojoCubo.position.set(largoCasa(m) / 2, 1.6, fondoCasa(m) / 2); luz.alrededor(ojoCubo); pulido.fromCubemap(cubo.texture, brillo);
    for (const t of [sitio.suelo, sitio.pasto]) t.color.setScalar(1);
    casa.children.forEach((o, i) => { o.visible = vistos[i]; });
  }

  const M = {
    tabla: mate('#ffffff', { map: tablas('#dcc49d', '#a98a5e') }), zinc: mate('#ffffff', { map: tablas('#444c4f', '#1f2527', 0.2, 0), roughness: 0.42, metalness: 0.55, ...brilla(0.8) }), pizarra: mate('#ffffff', { map: siding('#39414b'), roughness: 0.85 }), blanco: mate('#f3f0ea'), cubierta: mate('#ffffff', { map: girada(tablas('#55625f', '#3a4341', 0.2, 0)), side: THREE.DoubleSide, roughness: 0.5, metalness: 0.4, ...brilla(0.7) }),
    piso: mate('#ffffff', { map: tablas('#cfb088', '#8d6b45', 0.16), roughness: 0.55, ...brilla(0.35) }), galeria: mate('#ffffff', { map: tablas('#cfb088', '#8d6b45', 0.16), roughness: 0.55, ...brilla(0.35) }), maderato: mate('#f6e7d0', { map: gres(), roughness: 0.7, ...brilla(0.2) }), humedo: mate('#ffffff', { map: grano('#cfd6d4', 0.08), roughness: 0.4, ...brilla(0.4) }), losa: mate('#ffffff', { map: grano('#b5b2a8') }), patio: mate('#dcd8c8'), terraza: mate('#d0d5dc', { map: porcelanato('#cdc3be', '#a39a94', 0.6, 0.3), roughness: 0.82 }), mata: mate('#6f8a5a', { flatShading: true }), acceso: mate('#ffffff', { map: grano('#97806d', 0.34) }), autos: mate('#ffffff', { map: grano('#a9a59b', 0.16) }),
    agua: mate('#4f9fb0', { transparent: true, opacity: 0.78, roughness: 0.06, ...brilla(1.1) }), vaso: mate('#d5e6e6'), bloque: mate('#b4b2a9'), panel: mate('#14202f', { roughness: 0.12, metalness: 0.6, ...brilla(1) }), marco: mate('#2b3230', { roughness: 0.45, metalness: 0.4, ...brilla(0.6) }), puerta: mate('#ffffff', { map: tablas('#b98a55', '#7c5429', 0.12) }), vidrio: conLuzReal(new THREE.MeshPhysicalMaterial({ color: '#2c3f3d', transparent: true, opacity: 0.15, roughness: 0.02, depthWrite: false, ior: 2.3, ...brilla(5) }), 'ventana'), // `ior`: de frente refleja como un termopanel, con sus cuatro caras traslucido: mate('#e8f1f2', { transparent: true, opacity: 0.8, depthWrite: false }),
    madera: mate('#ffffff', { map: tablas('#c69d68', '#a87f4d', 0.3), roughness: 0.6 }), textil: mate('#f2efe8'), tapiz: mate('#8fa39a'), piedra: mate('#8b908c'), loza: mate('#fafafa', { roughness: 0.2, ...brilla(0.6) }), oscuro: mate('#23302d'), auto: mate('#9aa4a7', { roughness: 0.28, metalness: 0.6, ...brilla(1) }), autoVidrio: mate('#1d2426', { roughness: 0.06, ...brilla(1.2) }),
    tanque: mate('#33424a', { roughness: 0.5, ...brilla(0.35) }), canto: mate('#a87d52'), divisor: mate('#ffffff', { map: tablas('#bb8d60', '#80592f', 0.14) }), fibro: mate('#cfd0cb', { roughness: 0.85 }), tubo: mate('#8f979a', { roughness: 0.3, metalness: 0.55, ...brilla(0.7) }), ranura: mate('#7d807b'), juntaPiel: mate('#14171b', { roughness: 1 }), foco: new THREE.MeshBasicMaterial({ color: '#fff4d8' }),
  };
  // Terminaciones de las versiones con `interior`. Las tablas dependen del ancho que diga el modelo.
  Object.assign(M, {
    pared: mate('#ffffff', { roughness: 0.62 }), hoja: mate('#ffffff', { map: maderaLisa('#8c6a4a', '58,36,18'), roughness: 0.5, ...brilla(0.25) }), cerco: mate('#6e5139', { roughness: 0.55 }), pomo: mate('#c99a63', { roughness: 0.5 }), junta: mate('#77736b'), contorno: mate('#9b968c', { roughness: 0.8 }), nogal: mate('#ffffff', { map: maderaLisa('#5d3f2b', '34,20,12'), roughness: 0.5, ...brilla(0.25) }), mueble: mate('#ffffff', { map: maderaLisa('#bd9c70', '112,78,44'), roughness: 0.55, ...brilla(0.2) }), interiorMueble: mate('#e9e5dc'),
    ceramica: mate('#ffffff', { map: palmetas('#eef1ef', '#a9aeaa', 0.6, 0.3), roughness: 0.22, ...brilla(0.25) }), banoPiso: mate('#ffffff', { map: palmetas('#8f7f6e', '#6c6054', 0.6, 0.3), roughness: 0.6, ...brilla(0.12) }), cromo: mate('#8b9294', { roughness: 0.2, metalness: 0.85, ...brilla(0.9) }), acero: mate('#b9bfc1', { roughness: 0.38, metalness: 0.6, ...brilla(0.9) }),
    rodon: mate('#d3aa72', { roughness: 0.5 }), estufa: mate('#1f2423', { roughness: 0.55, metalness: 0.3, ...brilla(0.4) }), brasero: new THREE.MeshBasicMaterial({ color: '#2a1008' }), llama: new THREE.MeshBasicMaterial({ color: '#ff9a3c' }),
    opal: mate('#f1f2ea', { transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, roughness: 0.5, ...brilla(0.4) }), onda: mate('#3a4245', { side: THREE.DoubleSide, roughness: 0.42, metalness: 0.55, ...brilla(0.8) }), // plancha acanalada: policarbonato y zinc
    cristal: mate('#cfe3de', { transparent: true, opacity: 0.16, roughness: 0.03, depthWrite: false, ...brilla(1) }),
  });
  const BLANCA = mate('#efeeea', { roughness: 0.95 }), HIELO = mate('#dfe7ea', { transparent: true, opacity: 0.3, depthWrite: false, roughness: 0.1 }); // la maqueta: todo de un material, y el vidrio apenas
  const NOMBRE = new Map(Object.entries(M).map(([k, v]) => [v, k])); // de un material a su nombre, para saber qué se tocó
  const sitio = lugar();
  let casa = null, techo = null, modelo = null, lista = MIRADAS, mirada = 'llegada', conTecho = true;
  let dia = null; // la luz de un momento, si está puesta
  let zocalos = [], fijos = [], hojas = [], armarios = []; // lo que frena el paso, las hojas de puerta que se abren al acercarse y los módulos de clóset que se abren al tocarlos
  let huesos = null, solo = false, pintadas = []; // la estructura sola (V57), si es lo que se ve, y las piezas que están marcadas
  let esqueletos = {}, armado = 'acero'; // el de acero y, para comparar, el de madera (V58): cuál se mira
  let amplio = 0; // lente para mirar de cerca un clóset abierto
  let modo = 'todo', verde = null, deFrente = false; // V60: qué se ve (`MODOS`) y el grupo de árboles y plantas

  /* ---------- Moverse ----------
     A pie se camina a la altura de los ojos; desde el aire se gira alrededor de la casa.
     `giro` se mide en la planta (0 hacia los autos, 90° hacia el frente) e `inclina` es hacia arriba. */
  const e = { aire: false, x: 0, y: 0, z: OJOS, giro: 0, inclina: 0, fov: 50, centro: [0, 0, 0], lejos: 0 };
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, entre = (v, a, b) => Math.min(b, Math.max(a, v));
  const teclas = new Set();
  let viaje = null, empuje = 0, caminado = false, deja = null, cuadro = 0, antes = 0;

  /** Lente vertical que deja ver al menos `ancho` grados de lado a lado, también en un teléfono parado. */
  const abrirLente = (fov, ancho = 0) => { const g = Math.PI / 360; return Math.min(100, Math.max(fov, Math.atan(Math.tan(ancho * g) / camara.aspect) / g)); };
  /** En las paradas y al caminar, el lado largo de la pantalla no pasa de `LARGO` grados, como un lente de 17 mm: más abierto, los muebles se estiran y las piezas parecen más grandes de lo que son. */
  const LARGO = 94, tope = (fov) => { const g = Math.PI / 360; return Math.min(fov, camara.aspect > 1 ? Math.atan(Math.tan(LARGO * g) / camara.aspect) / g : LARGO); };
  function mirar() {
    const p = Math.cos(e.inclina), d = [Math.cos(e.giro) * p, Math.sin(e.giro) * p, Math.sin(e.inclina)];
    if (e.aire) [e.x, e.y, e.z] = e.centro.map((c, i) => c - d[i] * e.lejos);
    camara.position.set(e.x, e.z, e.y);
    camara.lookAt(e.x + d[0], e.z + d[2], e.y + d[1]);
    if (Math.abs(camara.fov - e.fov) > 0.01) { camara.fov = e.fov; camara.updateProjectionMatrix(); }
  }
  const pedir = () => { cuadro ||= requestAnimationFrame(paso); };
  /** Lo que se ve sigue a los dedos: a pie gira la cabeza; desde el aire, la casa. */
  function girar(dx, dy) {
    if (e.aire) { e.giro -= dx; e.inclina = entre(e.inclina - dy, -1.45, 0); } else {
      e.giro += dx; e.inclina = entre(e.inclina + dy, -1.3, 1.3);
      // Durante un trayecto se puede mirar alrededor sin detenerlo.
      if (viaje) { viaje.de.giro += dx; viaje.a.giro += dx; viaje.de.inclina = viaje.a.inclina = e.inclina; }
    }
    alMirar(); pedir();
  }
  const acercar = (k) => { e.lejos = entre(e.lejos * Math.exp(k), 9, 130); alMirar(); pedir(); };
  /** Camina `metros` hacia donde se mira; desde el aire, acerca. */
  function empujar(metros) { if (e.aire) return acercar(-metros * 0.06); viaje = null; empuje += metros; caminar(); pedir(); }
  function caminar() { if (!caminado) { caminado = true; alCaminar(); } }

  /** Va a un punto de la planta. De un clic se llega caminando; desde el plano, de una vez. */
  function irA(p, { deUna = false, giro, inclina, por } = {}) {
    const [x, y] = librar(fijos, p), a = { x, y, z: nivel(modelo, x, y) + OJOS, inclina: entre(e.inclina, -0.12, 0.08), giro: e.giro, fov: lente(x, y) };
    if (por) { a.giro = giro; a.inclina = inclina; } // por una puerta se llega mirando el lugar
    else if (deUna || e.aire || giro !== undefined) { a.giro = mirarAbierto(fijos, [x, y], giro ?? e.giro); a.inclina = -0.04; }
    a.giro = e.giro + Math.atan2(Math.sin(a.giro - e.giro), Math.cos(a.giro - e.giro));
    const largo = Math.hypot(x - e.x, y - e.y, a.z - e.z), camino = por && ruta([[e.x, e.y], ...por, [x, y]]);
    empuje = amplio = 0; teclas.clear(); e.aire = false; caminar();
    if (deUna || calmo) { viaje = null; Object.assign(e, a); abrir(0); mirar(); pintar(); } else { viaje = { t: 0, dura: camino ? entre(camino.largo / 2.2, 1.5, 4) : entre(largo / 7, 0.45, 1.6), de: { ...e }, a, camino }; // una puerta se cruza a paso de caminata
      pedir(); }
  }
  const lente = (x, y) => abrirLente(tope(bajoTecho(modelo, x, y) ? 74 : 62), 52);

  /** Abre la puerta más cercana y cierra las demás. Devuelve si alguna se está moviendo. */
  function abrir(dt) {
    let cerca = null, d = 1.5, mueve = false;
    if (caminado && !e.aire) for (const h of hojas) { const k = Math.hypot(e.x - h.centro[0], e.y - h.centro[1]); if (k < d) { d = k; cerca = h; } }
    for (const h of hojas) {
      const meta = +(h === cerca || (h.junto && h.junto === cerca?.junto) || (!caminado && [deja].flat().includes(h.clave)) || (dia ? dia.abiertas && h.interior : !!h.corre)), falta = meta - h.k; // sin luz del momento, las correderas quedan abiertas
      if (!falta) continue;
      if (Math.abs(falta) < 0.003 || !dt) h.k = meta; else { h.k += falta * (1 - Math.exp(-dt * 8)); mueve = true; }
      h.poner(h.k);
    }
    for (const { userData: { modulo: q } } of armarios) { // se cierran solos al irse
      if (q.meta && !viaje && (e.aire || Math.hypot(e.x - q.en[0], e.y - q.en[1]) > 2.2)) q.meta = 0;
      if (q.k === q.meta) continue;
      const falta = q.meta - q.k; if (Math.abs(falta) < 0.003 || !dt) q.k = q.meta; else { q.k += falta * (1 - Math.exp(-dt * 4)); mueve = true; }
      q.poner(q.k);
    }
    if (dia && !mueve) repartirLuz();
    return mueve;
  }

  /** Abre o cierra un módulo de clóset. Al abrirlo, uno se para al frente, a mirar lo que hay adentro. */
  function tocarArmario(o) {
    const q = o.userData.modulo; q.meta = 1 - q.meta; caminar();
    if (!q.meta) return pedir();
    const ve = o.localToWorld(q.frente.clone().setZ(q.frente.z + 0.72));
    irA([ve.x, ve.z], { por: [], giro: Math.atan2(q.en[1] - ve.z, q.en[0] - ve.x), inclina: -0.28 });
    amplio = abrirLente(88, 79); if (viaje) viaje.a.fov = amplio; else { e.fov = amplio; mirar(); pintar(); }
  }

  function paso(ahora) {
    const dt = antes ? Math.min(0.25, (ahora - antes) / 1000) : 1 / 60;
    cuadro = 0; antes = ahora;
    let sigue = false;
    if (viaje) {
      const { de, a } = viaje, u = Math.min(1, (viaje.t += dt / viaje.dura)), k = u * u * (3 - 2 * u);
      for (const q of ['x', 'y', 'z', 'giro', 'inclina', 'fov']) e[q] = de[q] + (a[q] - de[q]) * k;
      if (viaje.camino) [e.x, e.y] = viaje.camino.en(k);
      if (u === 1) viaje = null; else sigue = true;
    } else {
      const va = (...l) => l.some((t) => teclas.has(t)), avance = va('ArrowUp', 'KeyW') - va('ArrowDown', 'KeyS'), lado = va('KeyD') - va('KeyA'), giro = va('ArrowRight') - va('ArrowLeft');
      if (giro) e.giro += giro * dt * (e.aire ? -0.9 : 1.35);
      if (e.aire) { if (avance) e.lejos = entre(e.lejos * Math.exp(-avance * dt), 9, 130); if (lado) e.giro -= lado * dt * 0.9; }
      else if (avance || lado || Math.abs(empuje) > 0.003) {
        const v = (bajoTecho(modelo, e.x, e.y) ? 2.4 : 4.5) * dt, m = empuje * (1 - Math.exp(-dt * 9)), f = avance * v + m, l = lado * v;
        empuje -= m; amplio = 0;
        [e.x, e.y] = mover(fijos, [e.x, e.y], Math.cos(e.giro) * f - Math.sin(e.giro) * l, Math.sin(e.giro) * f + Math.cos(e.giro) * l);
        sigue = true;
      }
      if (avance || lado || giro) sigue = true;
      if (caminado && !e.aire) {
        // El piso y el lente se acomodan de a poco al pasar de afuera a adentro.
        const k = 1 - Math.exp(-dt * 7), z = nivel(modelo, e.x, e.y) + OJOS, f = amplio || lente(e.x, e.y);
        if (Math.abs(z - e.z) > 0.003 || Math.abs(f - e.fov) > 0.05) { e.z += (z - e.z) * k; e.fov += (f - e.fov) * k; sigue = true; }
      }
    }
    if (abrir(dt)) sigue = true;
    mirar(); pintar();
    if (sigue) pedir(); else antes = 0;
  }

  /* Qué hay bajo el puntero: se busca en la casa y el terreno, no en el aro. */
  const rayo = new THREE.Raycaster(), aro = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.23, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthWrite: false }));
  rayo.params.Line.threshold = 0.001;
  aro.rotation.x = -Math.PI / 2; aro.visible = false; aro.material.toneMapped = false; capa.add(aro);
  /* Modo materiales: tocar no camina, dice de qué es lo tocado y lo marca con un aro. */
  let tocando = false;
  const marca = new THREE.Mesh(new THREE.RingGeometry(0.72, 1, 48), new THREE.MeshBasicMaterial({ color: '#ad4a29', side: THREE.DoubleSide, depthTest: false }));
  marca.visible = false; marca.material.toneMapped = false; capa.add(marca);
  const desmarcar = () => { if (pintadas.length) marcarPiezas([]); if (marca.visible) { marca.visible = false; luz.repasar(); } };
  function tocar(ev) {
    if (solo) { const t = golpeHueso(ev); return alTocar(t ? { pieza: huesos.piezas[t.object.userData.pieza] } : null); }
    const t = casa && golpe(ev); if (!t) return alTocar(null);
    let o = t.object, hondo = 0, arriba = false; const mat = NOMBRE.get(o.userData.suyo ?? o.material) ?? (o.userData.espejo ? 'espejo' : '');
    while (o && !o.userData.de && o !== casa) { o = o.parent; hondo++; if (o === techo) arriba = true; }
    const dato = { mat, p: [t.point.x, t.point.z, t.point.y], de: o?.userData.de, techo: arriba, hoja: hondo > 0 }, que = loQueEs(modelo, dato);
    const n = t.face.normal.clone().transformDirection(t.object.matrixWorld); if (n.dot(rayo.ray.direction) > 0) n.negate();
    marca.position.copy(t.point).addScaledVector(n, 0.01); marca.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    marca.scale.setScalar(entre(t.distance * 0.022, 0.03, 0.8)); marca.visible = !!que; luz.repasar();
    alTocar(que ?? null, ...(typeof que === 'string' ? [loSuyo(modelo, que, dato), loQueLleva(modelo, que, dato)] : []));
  }
  function golpe(ev) {
    const { left, top, width, height } = r.domElement.getBoundingClientRect();
    rayo.setFromCamera(new THREE.Vector2(((ev.clientX - left) / width) * 2 - 1, 1 - ((ev.clientY - top) / height) * 2), camara);
    return rayo.intersectObjects(casa.children.filter((o) => o.visible && (conTecho || o !== techo)), true)[0];
  }
  /** En la estructura se toca lo que se ve. A un fierro delgado se le puede errar por unos puntos, y el radier deja tocar lo que se ve debajo. */
  function golpeHueso(ev) {
    const l = [...huesos.children, ...techo.children].filter((o) => o.userData.pieza !== undefined), { left, top, width, height } = r.domElement.getBoundingClientRect(), k = ev.pointerType === 'touch' ? 11 : 5;
    const es = (...g) => (t) => g.includes(huesos.piezas[t.object.userData.pieza].grupo), hormigon = es('radier', 'fundacion', 'zapata', 'cimiento'), en = (dx, dy) => { rayo.setFromCamera(new THREE.Vector2(((ev.clientX + dx - left) / width) * 2 - 1, 1 - ((ev.clientY + dy - top) / height) * 2), camara); return rayo.intersectObjects(l, false); };
    const justo = en(0, 0); if (justo[0] && !es('radier')(justo[0])) return justo[0];
    let cerca = null; for (const c of [k / 2, k]) for (let i = 0; i < 8; i++) { const [t] = en(c * Math.cos(i * 0.7854), c * Math.sin(i * 0.7854)); if (t && !hormigon(t)) return t; cerca ??= t; }
    return justo.find((t) => !es('radier')(t)) ?? justo[0] ?? cerca;
  }
  function apuntar(ev) {
    const t = casa && golpe(ev);
    if (!t) return null;
    if (!e.aire) for (let o = t.object; o; o = o.parent) if (o.userData.modulo) return { modulo: o };
    const p = [t.point.x, t.point.z, t.point.y];
    return (e.aire ? bajada : destino)(modelo, fijos, [e.x, e.y], p);
  }

  const lienzo = r.domElement, dedos = new Map();
  let arrastre = 0, separa = 0, encima = null, ultimaRueda = 0, rueda = false;
  lienzo.style.touchAction = 'none';
  const porPunto = () => (e.aire ? 0.005 : (e.fov * Math.PI) / 180 / lienzo.clientHeight * 1.15);
  const sinAro = () => { encima = null; if (aro.visible) { aro.visible = false; luz.repasar(); } };
  lienzo.addEventListener('pointerdown', (ev) => { if (ev.button) return; document.activeElement?.blur(); if (!dedos.size) arrastre = 0; dedos.set(ev.pointerId, ev); lienzo.setPointerCapture(ev.pointerId); separa = 0; });
  lienzo.addEventListener('pointermove', (ev) => {
    const a = dedos.get(ev.pointerId);
    if (!a) { // sin apretar: el aro muestra dónde se va a llegar
      if (ev.pointerType !== 'mouse' || viaje || tocando || solo) return;
      if (!encima) requestAnimationFrame(() => {
        if (!encima) return;
        const q = apuntar(encima), antesVisible = aro.visible; encima = null;
        lienzo.style.cursor = q ? 'pointer' : 'grab';
        aro.visible = !!q?.piso;
        if (aro.visible) { const [x, y] = q.en; aro.position.set(x, nivel(modelo, x, y) + 0.03, y); aro.scale.setScalar(entre(Math.hypot(x - e.x, y - e.y, e.z) / 5, 1, 7)); }
        if ((aro.visible || antesVisible) && !cuadro) luz.repasar(); // el aro no cambia la imagen de abajo
      });
      encima = ev;
      return;
    }
    const dx = ev.clientX - a.clientX, dy = ev.clientY - a.clientY;
    arrastre += Math.hypot(dx, dy); dedos.set(ev.pointerId, ev);
    if (dedos.size === 1) { if (arrastre > 4) { sinAro(); lienzo.style.cursor = 'grabbing'; girar(-dx * porPunto(), dy * porPunto()); } } else {
      const [p, q] = dedos.values(), s = Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY);
      if (separa) e.aire ? acercar(Math.log(separa / s)) : empujar((s - separa) * 0.018);
      separa = s; arrastre = 99;
    }
  });
  for (const t of ['pointerup', 'pointercancel']) lienzo.addEventListener(t, (ev) => { dedos.delete(ev.pointerId); separa = 0; lienzo.style.cursor = tocando || solo ? 'pointer' : 'grab'; });
  lienzo.addEventListener('pointerleave', sinAro);
  lienzo.addEventListener('click', (ev) => {
    if (arrastre > (ev.pointerType === 'touch' ? 12 : 5) || ev.detail > 1) return;
    if (tocando || solo) return tocar(ev);
    const q = apuntar(ev);
    if (q) { sinAro(); if (q.modulo) tocarArmario(q.modulo); else irA(q.en, q); }
  });
  // Trackpad: dos dedos miran alrededor y al separarlos se avanza. Con la rueda de un mouse se avanza.
  el.addEventListener('wheel', (ev) => {
    ev.preventDefault(); sinAro();
    if (ev.timeStamp - ultimaRueda > 180) rueda = esRueda(ev);
    ultimaRueda = ev.timeStamp;
    if (ev.ctrlKey) return e.aire ? acercar(entre(ev.deltaY, -40, 40) * 0.01) : empujar(-entre(ev.deltaY, -40, 40) * 0.035);
    if (rueda) return empujar(-Math.sign(ev.deltaY) * 0.7);
    girar(ev.deltaX * porPunto(), -ev.deltaY * porPunto());
  }, { passive: false });
  // Safari avisa el pellizco con sus propios eventos.
  let escala = 1;
  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) el.addEventListener(t, (ev) => {
    ev.preventDefault();
    if (t === 'gesturechange' && !dedos.size) e.aire ? acercar(Math.log(escala / ev.scale)) : empujar(Math.log(ev.scale / escala) * 4);
    escala = ev.scale;
  });
  const TECLAS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'];
  const apretar = (t) => { viaje = null; sinAro(); teclas.add(t); if (e.aire || t === 'ArrowLeft' || t === 'ArrowRight') alMirar(); else caminar(); pedir(); };
  addEventListener('keydown', (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return teclas.clear();
    if (el.hidden || !TECLAS.includes(ev.code) || ev.target.closest?.('input, textarea, select, #opciones')) return;
    ev.preventDefault(); apretar(ev.code);
  });
  addEventListener('keyup', (ev) => teclas.delete(ev.code));
  addEventListener('blur', () => teclas.clear());

  const malla = (geo, mat, sombra = true) => { const x = new THREE.Mesh(geo, mat); x.castShadow = sombra; x.receiveShadow = true; return x; };
  /** Caja con los cantos matados en `r` metros, como un mueble de verdad: el canto toma un brillo y entre dos piezas queda una sombra fina. */
  function blanda(w, h, d, r) {
    const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), q = new THREE.Vector3(), medio = [w / 2 - r, h / 2 - r, d / 2 - r];
    g.userData.cara = n.clone(); // hacia dónde mira cada cara, para poner la veta
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); q.set(v.x - Math.sign(v.x) / 6, v.y - Math.sign(v.y) / 6, v.z - Math.sign(v.z) / 6).normalize();
      p.setXYZ(i, Math.sign(v.x) * medio[0] + q.x * r, Math.sign(v.y) * medio[1] + q.y * r, Math.sign(v.z) * medio[2] + q.z * r); n.setXYZ(i, q.x, q.y, q.z);
    }
    return g;
  }
  const caja = (x0, y0, z0, x1, y1, z1, mat, sombra, canto = 0) => {
    const [w, h, d] = [Math.abs(x1 - x0), Math.abs(z1 - z0), Math.abs(y1 - y0)], r = Math.min(canto, 0.45 * Math.min(w, h, d));
    const b = malla(r > 0.001 ? blanda(w, h, d, r) : new THREE.BoxGeometry(w, h, d), mat, sombra);
    b.position.set((x0 + x1) / 2, (z0 + z1) / 2, (y0 + y1) / 2);
    if (mat.map?.userData.metros) {
      // La veta corre a lo largo de la pieza, en su tamaño real.
      const { position: p, uv } = b.geometry.attributes, k = b.geometry.userData.cara ?? b.geometry.attributes.normal, largoX = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
      for (let i = 0; i < p.count; i++) { const [u, v, w] = [p.getX(i) + b.position.x, p.getY(i) + b.position.y, p.getZ(i) + b.position.z]; if (Math.abs(k.getY(i)) > 0.5) uv.setXY(i, largoX ? w : u, largoX ? u : w); else uv.setXY(i, Math.abs(k.getX(i)) > 0.5 ? w : u, v); }
    }
    return b;
  };

  // Los muebles llevan los cantos matados; lo de tela es más redondo, y los autos, más todavía.
  const CANTO = 0.006, REDONDO = new Map([[M.textil, 0.03], [M.tapiz, 0.03], [M.auto, 0.12], [M.autoVidrio, 0.12]]);
  const mueble = (x0, y0, z0, x1, y1, z1, mat, sombra) => caja(x0, y0, z0, x1, y1, z1, mat, sombra, REDONDO.get(mat) ?? CANTO);
  const enser = taller({ M, malla, caja: mueble });

  /** Lámina vertical del muro entre a0 y a1 (a través), con sus vanos y la cumbre siguiendo el techo. */
  function lamina(m, w, a0, a1, mat, recorte) {
    const t = tramo(w), ini = t.ini + recorte, fin = t.fin - recorte;
    const z0 = w.base ?? 0;
    const alto = (l) => altoMuro(m, w, t.h ? t.fijo : l);
    return placa(t, [[ini, z0], [fin, z0], [fin, alto(fin)], [ini, alto(ini)]], a0, a1, mat, w.vanos.map((v) => bordeVano(v, v.ante ?? 0.0005)));
  }
  function bordeVano(v, b, e = 0) {
    const alto = (l) => altoVano(v, l) - e;
    // Vidrio triangular: el borde de arriba se junta con el de abajo antes de llegar al extremo.
    const punta = v.dintelA ? v.de + ((b + 2 * e - v.dintel) * (v.a - v.de)) / (v.dintelA - v.dintel) : v.de;
    if (v.dintelA && punta >= v.de + e - 1e-6) return [[punta, b + e], [v.a - e, b + e], [v.a - e, alto(v.a - e)]];
    return [[v.de + e, b + e], [v.a - e, b + e], [v.a - e, alto(v.a - e)], [v.de + e, alto(v.de + e)]];
  }

  /** Pieza plana y vertical con forma libre [largo, alto], puesta a lo largo de un muro entre a0 y a1 de su eje. */
  function placa(t, puntos, a0, a1, mat, huecos = [], sombra = true) {
    // En los muros que corren hacia el fondo el largo se invierte para que la extrusión quede del lado correcto.
    const s = t.h ? 1 : -1, V = ([l, z]) => new THREE.Vector2(s * l, z);
    const forma = new THREE.Shape(puntos.map(V));
    for (const h of huecos) forma.holes.push(new THREE.Path(h.map(V)));
    const x = malla(new THREE.ExtrudeGeometry(forma, { depth: a1 - a0, bevelEnabled: false }), mat, sombra);
    if (t.h) x.position.set(0, 0, t.fijo + a0);
    else { x.rotation.y = Math.PI / 2; x.position.set(t.fijo + a0, 0, 0); }
    return x;
  }

  /**
   * Ventana sin marco (V41): el termopanel va apretado entre rodones, de madera natural por dentro y con forro negro por fuera.
   * Entre un paño fijo y una hoja que se abre hay un pie derecho; solo la hoja lleva bastidor.
   */
  function sinMarco(g, w, v, t, z0) {
    const adentro = w.ext === 'N' || w.ext === 'O' ? 1 : -1, vidrio = v.traslucido ? M.traslucido : M.vidrio, r = 0.022, pie = 0.022, hondo = 0.05;
    const marco = (en, borde, hueco, a, b, mat, filo) => { // un cuadro parado en el muro, entre `a` y `b` desde el vidrio hacia un lado; `filo` redondea el canto
      const s = t.h ? 1 : -1, V = ([l, z]) => new THREE.Vector2(s * l, z), f = new THREE.Shape(borde.map(V)); f.holes.push(new THREE.Path(hueco.map(V)));
      const [p, q] = [Math.min(a, b), Math.max(a, b)], x = malla(new THREE.ExtrudeGeometry(f, { depth: q - p - 2 * filo, bevelEnabled: filo > 0, bevelSize: filo, bevelOffset: -filo, bevelThickness: filo, bevelSegments: 4 }), mat);
      if (t.h) x.position.z = t.fijo + p + filo; else { x.rotation.y = Math.PI / 2; x.position.x = t.fijo + p + filo; }
      en.add(x);
    };
    const pieza = (en, l0, l1, a0, a1, b0, b1, mat, s) => en.add(t.h ? caja(l0, t.fijo + a0, b0, l1, t.fijo + a1, b1, mat, s) : caja(t.fijo + a0, l0, b0, t.fijo + a1, l1, b1, mat, s));
    /** Paño fijo con sus dos rodones: `forma(e)` da el contorno metido `e` hacia adentro. */
    const pano = (forma) => { g.add(placa(t, forma(0), -0.012, 0.012, vidrio, [], false)); marco(g, forma(-0.004), forma(r), adentro * 0.013, adentro * (0.013 + r), M.rodon, 0.009); marco(g, forma(-0.004), forma(r), -adentro * 0.013, -adentro * (0.013 + r), M.marco, 0.004); };
    const cuadro = (l0, l1, b0, b1) => (e) => [[l0 + e, b0 + e], [l1 - e, b0 + e], [l1 - e, b1 - e], [l0 + e, b1 - e]];
    const parante = (l0, l1, b0, b1) => { pieza(g, l0, l1, adentro > 0 ? 0 : -hondo, adentro > 0 ? hondo : 0, b0, b1, M.rodon); pieza(g, l0, l1, adentro > 0 ? -hondo : 0, adentro > 0 ? 0 : hondo, b0, b1, M.marco); };
    if (v.dintelA) {
      for (let i = 0, k = v.hojas || 1; i < k; i++) {
        const l0 = v.de + ((v.a - v.de) * i) / k + (i ? pie : 0), l1 = v.de + ((v.a - v.de) * (i + 1)) / k - (i < k - 1 ? pie : 0);
        pano((e) => [[l0 + e, z0 + e], [l1 - e, z0 + e], [l1 - e, altoVano(v, l1 - e) - e], [l0 + e, altoVano(v, l0 + e) - e]]);
        if (i) { const c = l0 - pie; parante(c - pie, c + pie, z0, altoVano(v, c) - 0.004); }
      }
      return;
    }
    const h = v.hoja ?? (v.abre ? { ...v, ante: z0 } : null);
    if (!h) {
      for (let i = 0, k = v.hojas || 1; i < k; i++) {
        const c = v.de + ((v.a - v.de) * i) / k; if (i) parante(c - pie, c + pie, z0, v.dintel);
        pano(cuadro(c + (i ? pie : 0), v.de + ((v.a - v.de) * (i + 1)) / k - (i < k - 1 ? pie : 0), z0, v.dintel));
      }
      return;
    }
    // Lo que no es la hoja va fijo: a los lados y debajo de ella.
    if (h.de - v.de > 0.01) { pano(cuadro(v.de, h.de - pie, z0, v.dintel)); parante(h.de - pie, h.de + pie, z0, v.dintel); }
    if (v.a - h.a > 0.01) { pano(cuadro(h.a + pie, v.a, z0, v.dintel)); parante(h.a - pie, h.a + pie, z0, v.dintel); }
    const h0 = h.de - v.de > 0.01 ? h.de + pie : h.de, h1 = v.a - h.a > 0.01 ? h.a - pie : h.a;
    if (h.ante - z0 > 0.01) { pano(cuadro(h0, h1, z0, h.ante - pie)); parante(h0, h1, h.ante - pie, h.ante + pie); }
    if (modelo.interior.hojas) { // V48: la que se abre es una ventana completa, con marco y hoja de PVC nogal; sin marco van solo los paños fijos (Andrés)
      const b0 = h.ante - z0 > 0.01 ? h.ante + pie : h.ante, forma = cuadro(h0, h1, b0, v.dintel), afuera = -adentro, fijo = new THREE.Group(), eje = new THREE.Group(), en = new THREE.Group(), k = 0.045, b1 = v.dintel - k;
      marco(fijo, forma(0), forma(0.05), -0.035, 0.035, M.nogal, 0.003); marco(en, forma(k + 0.003), forma(MARCO), -0.03, 0.034, M.nogal, 0.004); en.add(placa(t, forma(MARCO - 0.01), -0.012, 0.012, vidrio, [], false));
      const lado = h.bisagra === 'a' ? h0 + 0.077 : h1 - 0.077, medio = h.abre === 'abatible' ? [lado, (b0 + b1) / 2] : [(h0 + h1) / 2, b0 + 0.077], [du, dz] = h.abre === 'abatible' ? [0.012, 0.065] : [0.065, 0.012]; // la manilla
      pieza(en, medio[0] - du, medio[0] + du, Math.min(adentro * 0.03, adentro * 0.06), Math.max(adentro * 0.03, adentro * 0.06), medio[1] - dz, medio[1] + dz, M.marco);
      if (h.abre === 'abatible') {
        const l = h.bisagra === 'a' ? h1 - k : h0 + k, giro = (h.bisagra === 'a' ? -1 : 1) * afuera * 0.35, [x, y] = t.h ? [l, t.fijo] : [t.fijo, l];
        eje.position.set(x, 0, y); en.position.set(-x, 0, -y); eje.rotation.y = t.h ? -giro : giro;
      } else if (t.h) { eje.position.set(0, b1, t.fijo); en.position.set(0, -b1, -t.fijo); eje.rotation.x = -afuera * 0.2; } else { eje.position.set(t.fijo, b1, 0); en.position.set(-t.fijo, -b1, 0); eje.rotation.z = afuera * 0.2; }
      eje.add(en); g.add(fijo, eje); return;
    }
    // Hasta la V47. La hoja: bastidor de madera, entreabierta hacia afuera, colgada de arriba o de un lado.
    const b0 = h.ante - z0 > 0.01 ? h.ante + pie : h.ante, b1 = v.dintel, l0 = h0 + 0.004, l1 = h1 - 0.004, s0 = b0 + 0.004, s1 = b1 - 0.004, afuera = -adentro, eje = new THREE.Group(), en = new THREE.Group(), forma = cuadro(l0, l1, s0, s1);
    en.add(placa(t, forma(0.045), -0.012, 0.012, vidrio, [], false)); marco(en, forma(0), forma(0.05), 0, adentro * 0.03, M.rodon, 0.004); marco(en, forma(0), forma(0.05), 0, afuera * 0.028, M.marco, 0.002);
    if (h.abre === 'abatible') {
      const l = h.bisagra === 'a' ? l1 : l0, giro = (h.bisagra === 'a' ? -1 : 1) * afuera * 0.35, [x, y] = t.h ? [l, t.fijo] : [t.fijo, l];
      eje.position.set(x, 0, y); en.position.set(-x, 0, -y); eje.rotation.y = t.h ? -giro : giro;
    } else if (t.h) { eje.position.set(0, s1, t.fijo); en.position.set(0, -s1, -t.fijo); eje.rotation.x = -afuera * 0.2; } else { eje.position.set(t.fijo, s1, 0); en.position.set(-t.fijo, -s1, 0); eje.rotation.z = afuera * 0.2; }
    eje.add(en); g.add(eje);
  }

  /** Botaguas y cortagotera (`botaguas`, V53): dos latas negras dobladas. La de abajo cae hacia afuera, sale `sale` del muro y baja en un doblez para que el agua gotee; la de arriba asoma sobre el vano. */
  function hojalata(w, v) {
    const t = tramo(w), q = w.ext === 'N' || w.ext === 'O' ? -1 : 1, e = t.esp / 2, { sale, doblez } = modelo.botaguas, z = v.ante, x0 = e - 0.05, x1 = e + sale, k = 0.02, g = 0.003;
    // Perfil visto de canto, en (hacia afuera, alto), estirado a lo ancho del vano.
    const perfil = [[x0, z + 0.014], [x1, z + 0.004], [x1, z - doblez], [x1 - g, z - doblez], [x1 - g, z + 0.004 - g], [x0, z + 0.014 - g]], x = malla(sinCostura(new THREE.ExtrudeGeometry(new THREE.Shape(perfil.map(([a, b]) => new THREE.Vector2(q * a, b))), { depth: v.a - v.de + 2 * k, bevelEnabled: false }), M.marco), M.marco);
    if (t.h) { x.rotation.y = -Math.PI / 2; x.position.set(v.a + k, 0, t.fijo); } else x.position.set(t.fijo, 0, v.de - k);
    const [a0, a1] = q > 0 ? [e, e + 0.022] : [-e - 0.022, -e];
    return [x, placa(t, [[v.de - k, v.dintel], [v.a + k, altoVano(v, v.a)], [v.a + k, altoVano(v, v.a) + 0.03], [v.de - k, v.dintel + 0.03]], a0, a1, M.marco)];
  }

  function vano(g, w, v, n) {
    const t = tramo(w), z0 = v.ante ?? 0;
    let en = g;
    const C = (l0, l1, a0, a1, b0, b1, mat, s) => en.add(t.h ? caja(l0, t.fijo + a0, b0, l1, t.fijo + a1, b1, mat, s) : caja(t.fijo + a0, l0, b0, t.fijo + a1, l1, b1, mat, s));
    if (v.tipo === 'ventana' && modelo.interior?.ventanas === 'rodon') sinMarco(g, w, v, t, z0);
    else if (v.tipo === 'ventana' && v.dintelA) {
      const e = 0.04, p = 0.03;
      g.add(placa(t, bordeVano(v, z0), -0.006, 0.006, M.vidrio, [], false), placa(t, bordeVano(v, z0), -p, p, M.marco, [bordeVano(v, z0, e)]));
      for (let i = 1; i < (v.hojas || 1); i++) { const l = v.de + ((v.a - v.de) * i) / v.hojas; C(l - e / 2, l + e / 2, -p, p, z0, altoVano(v, l) - e / 2, M.marco); }
    } else if (v.abre === 'proyectante' || v.abre === 'abatible' || v.hoja) {
      const h = v.hoja ?? { ...v, ante: z0 }, vidrio = v.traslucido ? M.traslucido : M.vidrio;
      if (v.hoja) {
        // Lo que no es la hoja va fijo: a los lados y debajo de ella.
        const e = 0.05, p = 0.03;
        for (const [l0, l1, b0, b1] of [[v.de, h.de, z0, v.dintel], [h.a, v.a, z0, v.dintel], [h.de, h.a, z0, h.ante]]) if (l1 - l0 > 0.01 && b1 - b0 > 0.01) {
          C(l0, l1, -0.006, 0.006, b0, b1, vidrio, false);
          C(l0, l1, -p, p, b0, b0 + e, M.marco); C(l0, l1, -p, p, b1 - e, b1, M.marco); C(l0, l0 + e, -p, p, b0, b1, M.marco); C(l1 - e, l1, -p, p, b0, b1, M.marco);
        }
      }
      // Marco fijo y una hoja entreabierta hacia afuera: colgada del borde de arriba o, si es abatible, de un lado.
      const e = 0.035, p = 0.03, marco = (l0, l1, b0, b1, q) => { C(l0, l1, -q, q, b0, b0 + e, M.marco); C(l0, l1, -q, q, b1 - e, b1, M.marco); C(l0, l0 + e, -q, q, b0, b1, M.marco); C(l1 - e, l1, -q, q, b0, b1, M.marco); };
      marco(h.de, h.a, h.ante, v.dintel, p);
      const eje = new THREE.Group(), afuera = w.ext === 'E' || w.ext === 'S' ? 1 : -1, b1 = v.dintel - e;
      en = new THREE.Group();
      marco(h.de + e, h.a - e, h.ante + e, b1, 0.02); C(h.de + e, h.a - e, -0.006, 0.006, h.ante + e, b1, vidrio, false);
      if (h.abre === 'abatible') {
        const l = h.bisagra === 'a' ? h.a - e : h.de + e, giro = (h.bisagra === 'a' ? -1 : 1) * afuera * 0.35, [x, y] = t.h ? [l, t.fijo] : [t.fijo, l];
        eje.position.set(x, 0, y); en.position.set(-x, 0, -y); eje.rotation.y = t.h ? -giro : giro;
      } else if (t.h) { eje.position.set(0, b1, t.fijo); en.position.set(0, -b1, -t.fijo); eje.rotation.x = -afuera * 0.2; } else { eje.position.set(t.fijo, b1, 0); en.position.set(-t.fijo, -b1, 0); eje.rotation.z = afuera * 0.2; }
      eje.add(en); g.add(eje);
    } else if (v.abre === 'corredera') {
      // Dos hojas de vidrio en rieles paralelos; la del lado `de` va corrida, para que se vea que es una salida.
      const e = 0.05, p = 0.05, medio = (v.a - v.de) / 2;
      C(v.de, v.a, -p, p, v.dintel - e, v.dintel, M.marco); C(v.de, v.a, -p, p, 0.001, 0.02, M.marco); C(v.de, v.de + e, -p, p, 0, v.dintel, M.marco); C(v.a - e, v.a, -p, p, 0, v.dintel, M.marco);
      for (const [l0, l1, c] of [[v.de + medio - e, v.a - e, 0.024], [v.de + medio * 0.85, v.de + medio * 1.85, -0.024]]) {
        const q = 0.02, b0 = 0.02, b1 = v.dintel - e;
        C(l0, l1, c - 0.006, c + 0.006, b0, b1, M.vidrio, false);
        C(l0, l1, c - q, c + q, b0, b0 + e, M.marco); C(l0, l1, c - q, c + q, b1 - e, b1, M.marco); C(l0, l0 + e, c - q, c + q, b0, b1, M.marco); C(l1 - e, l1, c - q, c + q, b0, b1, M.marco);
      }
    } else if (v.tipo === 'ventana') {
      const e = 0.05, p = 0.03;
      C(v.de, v.a, -0.006, 0.006, z0, v.dintel, v.traslucido ? M.traslucido : M.vidrio, false);
      C(v.de, v.a, -p, p, z0, z0 + e, M.marco); C(v.de, v.a, -p, p, v.dintel - e, v.dintel, M.marco);
      C(v.de, v.de + e, -p, p, z0, v.dintel, M.marco); C(v.a - e, v.a, -p, p, z0, v.dintel, M.marco);
      for (let i = 1; i < (v.hojas || 1); i++) { const l = v.de + ((v.a - v.de) * i) / v.hojas; C(l - e / 2, l + e / 2, -p, p, z0, v.dintel, M.marco); }
    } else if (v.vidriada) {
      const e = 0.09, p = 0.03;
      C(v.de, v.a, -0.006, 0.006, 0.01, v.dintel, M.vidrio, false);
      C(v.de, v.a, -p, p, 0.01, e, M.marco); C(v.de, v.a, -p, p, v.dintel - e, v.dintel, M.marco); C(v.de, v.de + e, -p, p, 0.01, v.dintel, M.marco); C(v.a - e, v.a, -p, p, 0.01, v.dintel, M.marco);
    } else if (v.oculta) {
      // Puerta escondida en la pared (V40): la misma tabla del muro, a ras de `cara`, sin marco. Abre hacia el otro lado, así bisagras y canto quedan por dentro.
      const q = v.cara, f = (q * t.esp) / 2, atras = f - q * 0.04, [bis, s] = v.bisagra === 'a' ? [v.a, -1] : [v.de, 1], junta = 0.004, eje = new THREE.Group();
      const E = (l0, l1, a, b, b0, b1, mat) => C(l0, l1, Math.min(a, b), Math.max(a, b), b0, b1, mat);
      for (const [l0, l1, b0] of [[v.de, v.de + junta, 0], [v.a - junta, v.a, 0], [v.de, v.a, v.dintel - 0.003]]) E(l0, l1, f - q * 0.005, f - q * 0.002, b0, v.dintel, M.junta); // la sombra de la junta
      // Contorno grueso para reconocer la puerta en el dibujo (Andrés, V48): la junta de verdad es de 4 mm. Por dentro de un baño va sobre la cerámica.
      const raya = 0.022, dentroDe = [(v.de + v.a) / 2, t.fijo - q * 0.3], loza = modelo.recintos.some((r) => modelo.interior.lisos?.includes(r.id) && r.rects.some(([x0, y0, x1, y1]) => { const [x, y] = t.h ? dentroDe : [dentroDe[1], dentroDe[0]]; return x > x0 && x < x1 && y > y0 && y < y1; }));
      for (const [a, k] of [[f, q * 0.002], [-f, -q * (loza ? 0.014 : 0.002)]]) for (const [l0, l1, b0, b1] of [[v.de - raya, v.de, 0, v.dintel + raya], [v.a, v.a + raya, 0, v.dintel + raya], [v.de, v.a, v.dintel, v.dintel + raya]]) E(l0, l1, a, a + k, b0, b1, M.contorno);
      en = new THREE.Group();
      E(v.de + junta, v.a - junta, f - q * 0.014, f, 0.008, v.dintel - 0.003, M.pared);
      E(v.de + 0.001, v.a - 0.001, atras, f - q * 0.014, 0.008, v.dintel, M.blanco);
      if (zocalos.some((z) => z.puerta === v)) { const [grueso, alto] = modelo.interior.guardapolvo; E(v.de + junta, v.a - junta, f, f + q * grueso, 0.008, alto, M.blanco); }
      const l = v.bisagra === 'a' ? v.de + 0.07 : v.a - 0.07;
      for (const [a, k] of [[f, q], [atras, -q]]) for (const [r, d0, d1] of [[0.009, 0, 0.016], [0.02, 0.014, 0.034]]) {
        const pomo = malla(new THREE.CylinderGeometry(r, r, d1 - d0, 28), M.pomo), a0 = t.fijo + a + (k * (d0 + d1)) / 2;
        if (t.h) { pomo.rotation.x = Math.PI / 2; pomo.position.set(l, 1.03, a0); } else { pomo.rotation.z = Math.PI / 2; pomo.position.set(a0, 1.03, l); }
        en.add(pomo);
      }
      const [x, y] = t.h ? [bis, t.fijo + atras] : [t.fijo + atras, bis], cruz = (t.h ? s : -s) * v.giro;
      eje.position.set(x, 0, y); en.position.set(-x, 0, -y); eje.add(en); g.add(eje);
      hojas.push({ clave: `${w.id}:${n}`, interior: true, k: 0, poner: (k) => { eje.rotation.y = -cruz * 1.52 * k; }, centro: t.h ? [(v.de + v.a) / 2, t.fijo] : [t.fijo, (v.de + v.a) / 2] });
    } else if (v.tipo === 'puerta') {
      // La hoja cuelga de su bisagra para poder abrirse al acercarse.
      const bis = v.bisagra === 'a' ? v.a : v.de, s = v.bisagra === 'a' ? -1 : 1, eje = new THREE.Group();
      en = new THREE.Group();
      C(v.de + 0.01, v.a - 0.01, -0.02, 0.02, 0.01, v.dintel, v.negra ? M.marco : v.blanca ? M.blanco : v.celosia ? M.fibro : modelo.interior ? M.hoja : M.puerta);
      for (const [z0, z1] of v.celosia ?? []) for (let i = 0, k = 8; i < k; i++) { const z = z0 + ((i + 0.25) * (z1 - z0)) / k; C(v.de + 0.09, v.a - 0.09, -0.022, 0.022, z, z + 0.018, M.marco, false); }
      if (v.celosia) { const l = v.bisagra === 'a' ? v.de + 0.045 : v.a - 0.045; C(l - 0.006, l + 0.006, 0.02, 0.045, 0.95, 1.13, M.marco); } else if (modelo.interior) { const l = v.bisagra === 'a' ? v.de + 0.07 : v.a - 0.07, q = v.bisagra === 'a' ? 1 : -1; for (const s of [1, -1]) { C(l - 0.022, l + 0.022, s * 0.02, s * 0.026, 0.93, 1.13, M.marco); C(l - 0.008, l + 0.008, s * 0.02, s * 0.06, 1.03, 1.046, M.marco); C(Math.min(l, l + q * 0.12), Math.max(l, l + q * 0.12), s * 0.05, s * 0.064, 1.03, 1.046, M.marco); } } // manilla por las dos caras
      const [x, y] = t.h ? [bis, t.fijo] : [t.fijo, bis];
      eje.position.set(x, 0, y); en.position.set(-x, 0, -y); eje.add(en); g.add(eje);
      // De «a lo largo del muro» a «hacia adentro», por el lado que dice la planta.
      const giro = v.giro ?? 1, cruz = t.h ? s * giro : -s * giro;
      hojas.push({ clave: `${w.id}:${n}`, interior: !w.ext && !v.celosia, junto: v.celosia && w.id, k: 0, poner: (k) => { eje.rotation.y = -cruz * 1.45 * k; }, centro: t.h ? [(v.de + v.a) / 2, t.fijo] : [t.fijo, (v.de + v.a) / 2] });
    }
    else if (v.tipo === 'corredera') {
      const c = v.cara * (t.esp / 2 + 0.03), hoja = new THREE.Group(), corre = (v.de + v.a - v.guarda[0] - v.guarda[1]) / 2; en = hoja; g.add(hoja);
      hojas.push({ clave: `${w.id}:${n}`, interior: !w.ext, corre: true, k: 1, poner: (k) => { hoja.position[t.h ? 'x' : 'z'] = corre * (1 - k); }, centro: t.h ? [(v.de + v.a) / 2, t.fijo] : [t.fijo, (v.de + v.a) / 2] });
      C(v.guarda[0], v.guarda[1], c - 0.018, c + 0.018, 0.01, v.dintel + 0.05, modelo.interior ? M.hoja : M.puerta);
      if (modelo.interior) { const l = Math.abs(v.guarda[1] - v.de) < Math.abs(v.guarda[0] - v.a) ? v.guarda[1] - 0.09 : v.guarda[0] + 0.09, k = c + v.cara * 0.018; C(l - 0.012, l + 0.012, Math.min(k, k + v.cara * 0.025), Math.max(k, k + v.cara * 0.025), 0.9, 1.2, M.marco); en = g; C(Math.min(v.guarda[0], v.de), Math.max(v.guarda[1], v.a), c - 0.012, c + 0.012, v.dintel + 0.05, v.dintel + 0.09, M.marco); }
    }
    if (modelo.interior && v.tipo !== 'ventana' && !v.oculta && !v.celosia) {
      // Marco de madera por las dos caras del tabique: dibuja la puerta contra la pared blanca.
      const p = 0.07, e = t.esp / 2; en = g;
      const mat = v.negra ? M.marco : v.blanca ? M.blanco : M.cerco, dentro = w.ext === 'N' || w.ext === 'O' ? 1 : -1; // en un muro de afuera, solo por dentro
      for (const s of w.ext ? [dentro] : [1, -1]) if (v.tipo !== 'corredera' || s !== v.cara) for (const [l0, l1, b0, b1] of [[v.de - p, v.de, 0, v.dintel + p], [v.a, v.a + p, 0, v.dintel + p], [v.de, v.a, v.dintel, v.dintel + p]]) C(l0, l1, Math.min(s * e, s * (e + 0.014)), Math.max(s * e, s * (e + 0.014)), b0, b1, mat);
      C(v.de, v.de + 0.012, -e, e, 0, v.dintel, mat); C(v.a - 0.012, v.a, -e, e, 0, v.dintel, mat); C(v.de, v.a, -e, e, v.dintel - 0.012, v.dintel, mat);
    }
  }

  /** Losa inclinada del techo sobre un rectángulo de la planta. */
  function losaTecho(m, r) {
    const H = (y) => altoTecho(m, y), g = new THREE.Group();
    for (const p of conHuecos(m, r)) { const x = inclinada(p, H, m.alturas.espesorTecho, M.cubierta), { groups: [, { start, count }], attributes: { uv } } = x.geometry; for (let i = start; i < start + count; i++) uv.setY(i, uv.getY(i) - (p[0] - r[0])); g.add(x); } // las costuras siguen de un pedazo al otro
    return g;
  }
  /** Lucarna: pozo forrado en blanco, base negra que sube sobre la plancha y vidrio fijo con su borde. */
  function lucarna(m, q) {
    const H = (y) => altoTecho(m, y), s = q.brocal, et = m.alturas.espesorTecho, g = new THREE.Group(), anillo = (r, h, sube, alto, mat) => { for (const [a, b, c, d] of [[r[0], r[1], h[0], r[3]], [h[2], r[1], r[2], r[3]], [h[0], r[1], h[2], h[1]], [h[0], h[3], h[2], r[3]]]) g.add(inclinada([a, b, c, d], (y) => H(y) + sube, alto, mat)); };
    const forro = porFuera(q, 0.018), base = porFuera(q); anillo(forro, q.rect, s, s + et + 0.004, M.blanco); anillo(base, forro, s, s + 0.03, M.marco); anillo(porFuera(q, 0.06), q.rect, s + 0.035, 0.035, M.marco);
    g.add(inclinada(q.rect, (y) => H(y) + s + 0.028, 0.02, M.vidrio, false)); return g;
  }
  /** En un techo de plancha las costuras van en las caras grandes; los cantos de los costados quedan lisos. */
  const sinCostura = (geo, mat) => { if (mat.map?.rotation) { const { start, count } = geo.groups[0], uv = geo.attributes.uv; for (let i = start; i < start + count; i++) uv.setXY(i, 0, 0.1); } return geo; };
  function inclinada([a, b, c, d], H, et, mat, sombra) {
    const s = new THREE.Shape([[b, H(b) - et], [d, H(d) - et], [d, H(d)], [b, H(b)]].map(([y, z]) => new THREE.Vector2(-y, z)));
    const x = malla(sinCostura(new THREE.ExtrudeGeometry(s, { depth: c - a, bevelEnabled: false }), mat), mat, sombra);
    x.rotation.y = Math.PI / 2; x.position.x = a;
    return x;
  }

  /** Plancha acanalada de verdad: ondas de 7,6 cm y 1,8 de alto que corren con la caída, en x o, con `enY`, hacia el cerro. */
  function acanalada([a, b, c, d], H, mat, enY) {
    const [k0, k1, s0, s1] = enY ? [a, c, d, b] : [b, d, a, c], n = Math.round(((k1 - k0) / 0.076) * 8), g = new THREE.PlaneGeometry(1, 1, 1, n), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const s = i % 2 ? s1 : s0, k = k0 + ((k1 - k0) * (i >> 1)) / n, z = H(s) - 0.009 + 0.009 * Math.cos((k / 0.076) * 6.28319); p.setXYZ(i, enY ? k : s, z, enY ? s : k); }
    g.computeVertexNormals(); return malla(g, mat);
  }

  /** Ladera: malla que sigue el perfil del terreno. Donde se corta para la casa va más tupida, para que se lea el talud. */
  function ladera(m) {
    const inicio = m.terreno?.inicio ?? -1.6, corta = !!m.terreno?.corte, v = [], ix = [], ys = [], xs = [];
    if (corta) for (let y = inicio; y > -9; y -= 0.4) ys.push(y);
    if (m.terreno?.piso) { const fin = Math.max(...m.exterior.map((e) => e.rect[3])) + 2; for (let y = inicio + 0.4; y < fin; y += 0.4) ys.unshift(y); } // la rampa de los autos va más allá del cerro
    const y0 = corta ? -9 : inicio; for (let j = 0; j <= 60; j++) ys.push(y0 - 110 * (j / 60) ** 2);
    if (corta) { xs.push(-90, -50, -20); for (let x = -12; x <= 50; x += 0.5) xs.push(x); xs.push(60, 80, 115); } else xs.push(-90, 115);
    if (m.estanque) { const [a, b, c, d] = plataforma(m); for (const y of [b - 0.02, b + 0.01, d - 0.01, d + 0.02]) ys.push(y); for (const x of [a - 0.02, a + 0.01, c - 0.01, c + 0.02]) xs.push(x); ys.sort((p, q) => q - p); xs.sort((p, q) => p - q); } // el corte plano bajo el estanque
    ys.forEach((y, j) => xs.forEach((x, i) => { const k = j * xs.length + i; v.push(x, altoTerreno(m, y, x) - m.alturas.losa, y); if (i && j && !(m.piscina && x > m.piscina.rect[0] && xs[i - 1] < m.piscina.rect[2] && ys[j - 1] > m.piscina.rect[1] && y < m.piscina.rect[3])) ix.push(k - xs.length - 1, k - xs.length, k - 1, k - xs.length, k, k - 1); }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2));
    g.setIndex(ix); g.computeVertexNormals();
    return malla(g, sitio.suelo, false);
  }

  /** Bloque que va de un rectángulo a otro más arriba: sirve para muros y para la campana, que se angosta. */
  const bloque = (q) => bloques([q], q.mat);
  /** Varios bloques del mismo material en una sola malla: los guardapolvos son decenas de piezas. */
  function bloques(l, mat) {
    const caras = [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]], g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(l.flatMap(({ r0, r1, z0, z1 }) => { const v = [[r0, z0], [r1, z1]].flatMap(([[a, b, c, d], z]) => [[a, z, b], [c, z, b], [c, z, d], [a, z, d]]); return caras.flatMap(([a, b, c, d]) => [a, b, c, a, c, d].flatMap((i) => v[i])); }), 3));
    g.computeVertexNormals();
    return malla(g, M[mat]);
  }

  /** Tubo que llena una caja: corre por su lado más largo. */
  function redondo({ r0: [a, b, c, d], z0, z1, mat, tubo }) {
    const lados = [c - a, z1 - z0, d - b], disco = { z: 1, y: 2 }[tubo], eje = disco ?? lados.indexOf(Math.max(...lados)), r = (disco ? c - a : Math.min(...lados)) / 2, x = malla(new THREE.CylinderGeometry(r, r, lados[eje], 20), M[mat]);
    if (eje === 0) x.rotation.z = Math.PI / 2; if (eje === 2) x.rotation.x = Math.PI / 2;
    x.position.set((a + c) / 2, (z0 + z1) / 2, (b + d) / 2); return x;
  }

  /* ---------- La estructura sola (V57) ----------
     Lo que sostiene la casa, sin muros, techo ni bosque, con el suelo transparente. Se arma la primera vez que se pide. */
  const HUESO = Object.fromEntries([...GRUPOS, ...GRUPOS_MADERA, ...GRUPOS_METALCON, ...GRUPOS_SIP.filter((g) => g.id === 'sip')].map(({ id, color, claro }) => [id, mate(color, id === 'radier' || claro ? { transparent: true, opacity: claro ?? 0.62, depthWrite: false } : { roughness: 0.75 })])), CIELO = escena.background;
  const TIERRA = mate('#a98f63', { transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }), MARCADA = mate('#ffc21a', { roughness: 0.6 }), MARCADA_CLARA = mate('#ffc21a', { transparent: true, opacity: 0.6, depthWrite: false });
  /** Los cien palos de un muro en una sola malla: así el 3D sigue liviano. */
  function unir(l, mat, sombra) {
    const partes = l.map((o) => { o.updateMatrix(); return (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry).applyMatrix4(o.matrix); }), g = new THREE.BufferGeometry();
    for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const v = new Float32Array(partes.reduce((s, p) => s + p.attributes[k].array.length, 0)); let i = 0; for (const p of partes) { v.set(p.attributes[k].array, i); i += p.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(v, n)); }
    return malla(g, mat, sombra);
  }
  const piezasDe = (cual) => (cual === 'madera' ? piezasMadera(modelo) : piezasEstructura(modelo));
  function armarHuesos(m, cual) {
    const g = new THREE.Group(); g.piezas = piezasDe(cual);
    g.piezas.forEach((q, i) => {
      const mat = HUESO[q.grupo], pon = (x) => { x.userData.pieza = i; g.add(x); };
      if (q.palos && q.cajas) return pon(unir([...q.cajas.map(({ r: [a, b, c, d], z0, z1 }) => caja(a, b, z0, c, d, z1, mat)), ...q.vigas.map(({ r, baja, alto }) => inclinada(r, (y) => altoTecho(m, y) - baja, alto, mat))], mat, true));
      for (const { t, pts, huecos, a0, a1 } of q.placas ?? []) pon(placa(t, pts, a0, a1, mat, huecos, false));
      for (const { r: [a, b, c, d], z0, z1 } of q.cajas ?? []) pon(caja(a, b, z0, c, d, z1, mat, q.grupo !== 'radier'));
      for (const { r, baja, alto } of q.vigas ?? []) pon(inclinada(r, (y) => altoTecho(m, y) - baja, alto, mat));
      for (const [p, s] of q.barras ?? []) { // van de 16 mm: aquí más gruesas, o de lejos no se verían
        const a = new THREE.Vector3(p[0], p[2], p[1]), b = new THREE.Vector3(s[0], s[2], s[1]), x = malla(new THREE.CylinderGeometry(0.022, 0.022, a.distanceTo(b), 8), mat);
        x.position.lerpVectors(a, b, 0.5); x.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize()); pon(x);
      }
      if (q.fuera) for (const o of techo.children) if (o.userData.hueso) o.userData.pieza = i;
    });
    const [x0, y0, x1, y1] = [-2, -0.9, 32, 11.5], p = new THREE.PlaneGeometry(1, 1, 68, 25), v = p.attributes.position;
    for (let i = 0; i < v.count; i++) { const x = x0 + (v.getX(i) + 0.5) * (x1 - x0), y = y0 + (0.5 - v.getY(i)) * (y1 - y0); v.setXYZ(i, x, altoTerreno(m, y, x) - m.alturas.losa, y); }
    p.computeVertexNormals(); g.add(malla(p, TIERRA, false)); return g;
  }
  function marcarPiezas(l) {
    for (const [o, mat] of pintadas) o.material = mat; pintadas = [];
    const van = new Set(l.map((q) => huesos.piezas.indexOf(q)));
    if (solo && van.size) for (const o of [...huesos.children, ...techo.children]) if (van.has(o.userData.pieza)) { pintadas.push([o, o.material]); o.material = o.material.transparent ? MARCADA_CLARA : MARCADA; }
    pintar();
  }
  /** Deja a la vista solo la estructura, o devuelve la casa completa. No mueve la cámara. */
  function soloHuesos(v) {
    if (pintadas.length) marcarPiezas([]);
    if (v) { if (!esqueletos[armado]) casa.add(esqueletos[armado] = armarHuesos(modelo, armado)); huesos = esqueletos[armado]; }
    const suyos = Object.values(esqueletos); solo = v; for (const o of casa.children) o.visible = v ? o === huesos || o === techo : !suyos.includes(o);
    for (const o of techo.children) { o.visible = !v || !!o.userData.hueso; if (o.userData.hueso) o.material = v ? HUESO.afuera : M.marco; }
    if (!v) verTecho();
    escena.background = v ? new THREE.Color('#e6edea').multiplyScalar(1.9) : CIELO; sinAro(); desmarcar(); lienzo.style.cursor = v || tocando ? 'pointer' : 'grab'; luz.cambio();
  }
  /** `cual`: la de acero o la de madera. Pasar de una a otra no mueve la cámara, para compararlas desde el mismo punto. */
  function verEstructura(v, cual = 'acero') { if ((v === solo && (!v || cual === armado)) || (v && !modelo.estructura)) return; if (v && modo !== 'todo') { modo = 'todo'; vestir(); verTecho(); } if (!v) return ir(mirada); const cambia = solo; armado = cual; soloHuesos(true); if (cambia) pintar(); else pararse(esqueleto()); }
  const esqueleto = () => (camara.aspect < 0.8 ? ESQUELETO_PARADO : ESQUELETO);

  /* ---------- Luz de un momento ----------
     El sol va donde está a esa hora y `dia-obrero.js` calcula cuánta luz llega a cada pieza, según qué puertas estén abiertas. De noche se prende la luz de la pieza. */
  const K = 1 / 20000, INVISIBLE = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); // K: de lux a la escala del 3D
  let obrero = null;
  const vista = (lux) => 200 * (lux / 200) ** 0.8; // cómo se ve una luz al lado de otra: diez veces menos lux no se ve diez veces más oscuro
  /** Sin techo, con la luz del momento, el techo no se ve pero sigue dando sombra: así las piezas muestran la luz que de verdad tienen. */
  function verTecho() {
    if (solo) return; // la luz del momento se apaga un instante después: el techo se repone al volver a la casa
    const oculto = !conTecho && !!dia; techo.visible = conTecho || oculto;
    techo.traverse((o) => { if (!o.isMesh) return; o.userData.suyo ??= o.material; o.material = oculto ? INVISIBLE : vestido(o); });
  }
  /** El material que le toca a una pieza según el modo: el suyo o, en la maqueta, blanco. */
  const vestido = (o) => { const suyo = o.userData.suyo, uno = Array.isArray(suyo) ? suyo[0] : suyo; return modo !== 'maqueta' || !suyo ? suyo : uno.transparent || uno === M.vidrio ? HIELO : BLANCA; };
  /** Muestra u oculta muebles, autos y plantas, y viste la casa según el modo. */
  function vestir() {
    if (!casa || solo) return;
    for (const o of casa.children) if (o.userData.de?.mueble || o === verde) o.visible = modo === 'todo' && !(o === verde && deFrente);
    const aparte = [verde, ...Object.values(esqueletos)];
    for (const c of casa.children) if (!aparte.includes(c)) c.traverse((o) => { if (!o.isMesh || o.material === INVISIBLE) return; o.userData.suyo ??= o.material; o.material = vestido(o); });
  }
  function ponerModo(v) { if (v === modo || !MODOS.includes(v)) return; if (solo) verEstructura(false); modo = v; verTecho(); vestir(); luz.cambio(); pintar(); }
  function llevarCasa() {
    const m = modelo; dia.hecha = dia.pedida = dia.casa = null;
    obrero.postMessage({ m, copas: copas(m, plantar(m, paradas(m).filter((q) => q.ancho)), ESPECIES, (y, x) => altoTerreno(m, y, x) - m.alturas.losa) });
  }
  const piezaDe = (x, y) => modelo.recintos.find((r) => r.rects.some(([a, b, c, d]) => x > a - 0.07 && x < c + 0.07 && y > b - 0.07 && y < d + 0.07));
  /** Las luces de una pieza, o las de toda la casa: plafones de 1.300 lúmenes y focos embutidos de 450, o lo que diga la ficha del foco elegido. */
  const cuartoEn = (m, x, y) => m.recintos.find((q) => q.rects.some(([a, b, c, d]) => x > a && x < c && y > b && y < d));
  const lamparasDe = (r) => [...plafones(modelo).map(([x, y, lm = 1300]) => [x, y, altoCielo(modelo, cuartoEn(modelo, x, y), y) - 0.06, lm]), ...(modelo.cieloRaso?.focos ?? []).map(([x, y]) => [x, y, altoCieloRaso(modelo, y) - 0.04, modelo.electrico?.foco?.lumen ?? 450])].filter(([x, y]) => !r || piezaDe(x, y) === r);
  /** Dónde está la atención: lo que uno tiene delante, o el lugar donde está. */
  const lugarDe = () => (e.aire ? null : adelante(dia.casa, e.x, e.y, e.giro));
  /** Pide el reparto de luz si cambió la hora, una puerta o, de noche, la pieza donde se está. */
  function repartirLuz() {
    const s = solEn(dia.fecha), dir = haciaElSol(s, modelo.terreno?.frente), c = claridad(s.alto), asoma = sobreElCerro(modelo, dir), noche = s.alto < -0.035;
    const abiertas = hojas.filter((h) => h.k === 1).map((h) => h.clave), puertas = `${abiertas}`;
    if (dia.puertas !== puertas || !dia.casa) { dia.puertas = puertas; dia.casa = piezas(modelo, (k) => abiertas.includes(k)); }
    const lugar = lugarDe(), aqui = lugar && piezaDe(...lugar), clave = JSON.stringify([+dia.fecha, puertas, noche && (aqui?.id ?? '')]);
    if (dia.pedida === clave) return;
    // Con una sola lámpara la dibuja el 3D, con las sombras de los muebles; si son varias, o se mira desde afuera, van en el reparto.
    const lamparas = noche ? lamparasDe(aqui) : [], colgada = aqui && lamparas.length === 1 ? lamparas[0].slice(0, 3) : null;
    el.dataset.espera = '1';
    Object.assign(dia, { pedida: clave, espera: true, proxima: { s, dir, asoma, noche, colgada, cieloLux: c.cielo, solLux: c.sol * asoma } });
    obrero.postMessage({ id: (dia.id = (dia.id ?? 0) + 1), abiertas, dir, solLux: c.sol * asoma, cieloLux: c.cielo, lamparas, verLampara: !colgada });
  }
  function recibirLuz({ data }) {
    if (!dia || data.id !== dia.id) return;
    Object.assign(dia, dia.proxima, { hecha: data, espera: !data.fina }); if (data.fina) delete el.dataset.espera; ponerReparto(data, K, vista);
    luz.momento({ dir: [dia.dir[0], dia.dir[2], dia.dir[1]], tono: tonoSol(dia.s.alto), azul: [0.9, 1.01, 1.2], suelo: [0.4, 0.36, 0.3], lampara: (1300 / Math.PI) * 1.25 * K, ...ojo(true) });
    luz.cambio(); pintar(); alLuz();
  }
  /** Cómo se acomoda el ojo: un lugar oscuro se ve oscuro, pero no negro; y lo de afuera, visto desde adentro, no encandila. */
  function ojo(deUna) {
    const { hecha: h, cieloLux, solLux } = dia, l = lugarDe(), p = l && enElPiso(h, ...l), afuera = h.suelo, abierta = e.aire && !conTecho && !dia.noche; // sin techo, siempre con la misma apertura: así se comparan las piezas y las horas
    const lux = p ? Math.max(1, vista(h.media[p.pieza] + (dia.colgada ? 60 : 0))) : abierta ? 260 : Math.max(4, afuera * 0.6);
    const meta = 0.62 * (lux / 1000) ** (lux < 1000 ? 0.32 : 0.08), pide = (meta * Math.PI) / (0.8 * lux * K);
    const exposicion = deUna || calmo || !dia.exposicion ? pide : dia.exposicion * Math.exp(Math.log(pide / dia.exposicion) * 0.18); dia.exposicion = exposicion; dia.pide = pide;
    const baja = p || abierta ? Math.min(1, (2.2 * Math.PI) / (0.8 * Math.max(1, afuera) * K * exposicion)) : 1;
    return { sol: solLux * K * baja, cielo: cieloLux * K * 1.25 * baja, exposicion, adentro: 0.62 / baja, brilla: ((cieloLux * K) / 2.1) * baja * 1.6, fondo: Math.max(0.0004, cieloLux * K * 1.6) * baja };
  }
  function ajustarOjo() { luz.exponer(ojo(false)); if (Math.abs(Math.log(dia.pide / dia.exposicion)) > 0.03) pedir(); }
  function informe() {
    const l = lugarDe(), p = l && enElPiso(dia.hecha, ...l);
    return { alto: dia.s.alto, dir: dia.dir, asoma: dia.asoma, noche: dia.noche, afuera: !p, ...(p && { lux: p.cielo, sol: p.sol, rincon: dia.hecha.rincon[p.pieza] }) };
  }
  /** `fecha` es el instante que se quiere ver y `abiertas`, si las puertas de adentro van abiertas. Con `null` vuelve la luz de siempre. */
  function luzDelDia(q) {
    if (!q) { if (!dia) return; dia = null; delete el.dataset.espera; obrero?.terminate(); obrero = null; luz.momento(null); verTecho(); abrir(0); luz.cambio(); pintar(); return; }
    const nueva = !dia; dia = { ...dia, ...q };
    if (nueva) { obrero = new Worker(new URL('./dia-obrero.js', import.meta.url), { type: 'module' }); obrero.onmessage = recibirLuz; obrero.onerror = (x) => console.error('Luz del día:', x.message); llevarCasa(); verTecho(); }
    antes = 0; if (nueva) { abrir(0); } else pedir();
    if (nueva) repartirLuz();
  }

  function cargar(m) {
    if (casa) { escena.remove(casa); casa.traverse((o) => { o.userData.soltar?.(); if (!sitio.compartidas.has(o.geometry)) o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); }
    const era = solo; if (era) soloHuesos(false);
    modelo = m; casa = new THREE.Group(); techo = new THREE.Group(); huesos = null; esqueletos = {}; pintadas = [];
    fijos = solidos(m); hojas = []; armarios = []; luz.cambio();
    const { losa, cielo } = m.alturas, de = (que, f) => { const n = casa.children.length; f(); for (const o of casa.children.slice(n)) o.userData.de = que; }; // cada pieza sabe de qué parte del modelo salió
    let campo = new THREE.CircleGeometry(170, 64);
    if (m.piscina) de({ piscina: true }, () => {
      // El suelo se abre donde va la piscina, para que se vea el fondo bajo el agua.
      const { rect: [a, b, c, d], hondo: h, muro: g, borde: o, agua } = m.piscina, z = altoTerreno(m, d) - losa, forma = new THREE.Shape().absarc(0, 0, 170, 0, Math.PI * 2);
      forma.holes.push(new THREE.Path([[a, b], [a, d], [c, d], [c, b]].map(([x, y]) => new THREE.Vector2(x - 12.5, 5 - y))));
      campo = new THREE.ShapeGeometry(forma, 32);
      const anillo = (k, z0, z1, mat) => casa.add(caja(a - k, b - k, z0, c + k, b, z1, mat), caja(a - k, d, z0, c + k, d + k, z1, mat), caja(a - k, b, z0, a, d, z1, mat), caja(c, b, z0, c + k, d, z1, mat));
      anillo(g, z - h, z - 0.01, M.vaso); anillo(o, z - 0.004, z + 0.03, M.terraza);
      casa.add(caja(a, b, z - h - g, c, d, z - h, M.vaso), caja(a, b, z - agua - 0.01, c, d, z - agua, M.agua, false));
    });
    if (m.grava) de({ jardin: 'grava-frente' }, () => { const [a, b, c, d] = m.grava, z = altoTerreno(m, d) - losa; casa.add(caja(a, b, z, c, d, z + 0.03, M.acceso, false)); });
    const suelo = malla(campo, sitio.suelo, false); suelo.userData.de = { jardin: 'pasto-rollo' }; // solo donde hay pasto: lo mira `loQueEs`
    suelo.rotation.x = -Math.PI / 2; suelo.position.set(12.5, -losa - 0.005 - (m.terreno?.piso ?? 0), 5);
    const entorno = [suelo, ladera(m), sitio.poner(m, paradas(m).filter((q) => q.ancho))];
    casa.add(...entorno); verde = entorno[2]; verde.visible = modo === 'todo' && !deFrente; // si la versión llega después de elegir la vista
    if (m.estanque) { // V56: en el cerro, sobre su radier; la planza y el rebalse siguen enterrados
      const { en: [x, y], radio: r, alto: h, radier: [l, g] } = m.estanque, z = altoEstanque(m), perfil = [[0, 0], [r - 0.03, 0], [r, 0.03]], tubo = (r0, z0, z1) => redondo({ r0, z0, z1, mat: 'oscuro' });
      for (let k = 0.2; k < h - 0.5; k += 0.2) perfil.push([r, k - 0.03], [r - 0.018, k - 0.012], [r - 0.018, k + 0.012], [r, k + 0.03]);
      perfil.push([r, h - 0.36], [r - 0.06, h - 0.27], [0.3, h - 0.07], [0.29, h - 0.06], [0.29, h - 0.01], [0.27, h], [0, h]);
      de({ estanque: 'radier' }, () => casa.add(caja(x - l / 2, y - l / 2, z - g - 0.15, x + l / 2, y + l / 2, z, M.bloque)));
      de({ estanque: 'tanque' }, () => { const q = malla(new THREE.LatheGeometry(perfil.map((p) => new THREE.Vector2(...p)), 56), M.tanque); q.position.set(x, z, y); casa.add(q); });
      const s = plataforma(m)[3], [u] = m.estanque.planza[0], [w] = m.estanque.rebalse[0];
      de({ estanque: 'planza' }, () => casa.add(tubo([u - 0.03, y + Math.sqrt(r * r - (u - x) ** 2) - 0.05, u + 0.03, s], z + 0.07, z + 0.13), tubo([w - 0.03, y + Math.sqrt(r * r - (w - x) ** 2) - 0.05, w + 0.03, y + Math.sqrt(r * r - (w - x) ** 2) + 0.12], h + z - 0.46, h + z - 0.4), tubo([w - 0.03, y + Math.sqrt(r * r - (w - x) ** 2) + 0.09, w + 0.03, y + Math.sqrt(r * r - (w - x) ** 2) + 0.15], z - g, h + z - 0.4)));
    }
    for (const e of m.exterior) { const [a, b, c, d] = e.rect; if (e.baja) { casa.add(inclinada(e.rect, (y) => desnivel(e, y) - 0.02, losa - 0.02, M[e.tipo], false)); continue; } casa.add(caja(a, b, -losa, c, d, e.tipo === 'jardin' ? -losa + 0.012 : -0.02, e.tipo === 'jardin' ? sitio.pasto : M[e.tipo], false)); }
    for (const { en: [x, y], radio, alto } of m.arbustos ?? []) {
      const q = malla(new THREE.IcosahedronGeometry(1, 3), M.mata), h = (alto + losa) / 2, pos = q.geometry.attributes.position;
      // Esfera aplastada hacia un cubo: así se lee como arbusto y no como huevo.
      for (let i = 0; i < pos.count; i++) { const v = ['getX', 'getY', 'getZ'].map((f) => pos[f](i)), k = v.reduce((s, c) => s + Math.abs(c) ** 3.2, 0) ** (-1 / 3.2); pos.setXYZ(i, ...v.map((c) => c * k)); }
      q.geometry.computeVertexNormals();
      q.scale.set(radio, h, radio); q.rotation.y = x * 2.4; q.position.set(x, h - losa, y); casa.add(q);
    }
    for (const { rect: [a, b, c, d], alto } of m.pantallas ?? []) {
      // Tablillas giradas a 45°: cierran la vista hacia las piezas y dejan pasar la luz y el aire.
      const n = Math.floor((d - b - 0.1) / 0.08), t = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, alto - 0.05, 0.016), M.marco, n), k = new THREE.Matrix4().makeRotationY(Math.PI / 4);
      for (let i = 0; i < n; i++) t.setMatrixAt(i, k.setPosition((a + c) / 2, (alto + 0.05) / 2, b + 0.09 + i * 0.08));
      t.castShadow = t.receiveShadow = true;
      casa.add(t, caja(a, b, alto - 0.04, c, d, alto, M.marco), caja(a, b, 0.03, c, d, 0.07, M.marco), ...[b, (b + d) / 2, d - 0.05].map((y) => caja(a + 0.025, y, -losa, c - 0.025, y + 0.05, alto, M.marco)));
    }
    for (const { rect: [a, b, c, d] } of techos({ ...m, alturas: { ...m.alturas, alero: 0 } })) casa.add(caja(a + 0.004, b + 0.004, -losa, c - 0.004, d - 0.004, -0.004, M.losa, false));
    const piso = (rects, mat, z) => rects.forEach(([a, b, c, d]) => casa.add(caja(a, b, z - 0.004, c, d, z, mat, false)));
    const elegido = M[m.interior?.piso]; // el piso elegido va en toda la casa menos baños y logia
    piso(m.cuerpos.map((c) => c.rect), elegido ?? M.piso, 0);
    for (const q of m.recintos) if (q.piso) piso(q.rects, m.interior && q.piso === 'humedo' ? M.banoPiso : (q.piso !== 'humedo' && elegido) || M[q.piso], 0.004);
    if (m.interior && M.pared.userData.paso !== m.interior.tabla) { M.pared.map?.dispose(); M.pared.normalMap?.dispose(); M.pared.map = tablaPintada(m.interior.tabla); M.pared.normalMap = M.pared.map.userData.relieve; M.pared.userData.paso = m.interior.tabla; M.pared.needsUpdate = true; }
    const pared = m.interior ? M.pared : M.blanco; zocalos = guardapolvos(m);
    if (M.pizarra.userData.vista !== (m.piel ? vistaDe(m) : undefined)) { M.pizarra.map.dispose(); M.pizarra.normalMap?.dispose(); M.pizarra.map = m.piel ? siding('#39414b', vistaDe(m), false, m.piel.desde) : siding('#39414b'); M.pizarra.normalMap = M.pizarra.map.userData.relieve; M.pizarra.userData.vista = m.piel ? vistaDe(m) : undefined; M.pizarra.needsUpdate = true; }
    M.fibro.color.set(m.divisor?.oscuro ? '#3f464f' : '#cfd0cb'); // V60: lo que mira a los autos va del color de la casa
    const piel = M[m.revestimiento] ?? M.tabla;
    for (const w of m.muros) {
      const e = w.esp / 2;
      if (!w.ext) casa.add(lamina(m, w, -e, e, pared, 0));
      else {
        const alMenos = w.ext === 'N' || w.ext === 'O'; // la cara de afuera mira al lado negativo del eje
        casa.add(lamina(m, w, alMenos ? -e : e - PIEL, alMenos ? -e + PIEL : e, piel, 0.002), lamina(m, w, alMenos ? -e + PIEL : -e, alMenos ? e : e - PIEL, pared, PIEL + 0.002));
      }
      w.vanos.forEach((v, n) => de({ muro: w, vano: v }, () => vano(casa, w, v, n)));
      if (m.botaguas && w.ext) for (const v of w.vanos.filter((q) => q.tipo === 'ventana')) de({ botaguas: true }, () => casa.add(...hojalata(w, v)));
    }
    if (m.interior) for (const c of lisos(m)) casa.add(caja(c.x0, c.y0, c.z0, c.x1, c.y1, c.z1, M.blanco, false));
    const orilla = zocalos.filter((q) => !q.puerta); if (orilla.length) de({ guardapolvo: true }, () => casa.add(bloques(orilla.map((q) => ({ r0: q.rect, r1: q.rect, z0: 0, z1: m.interior.guardapolvo[1] })), 'blanco')));
    if (m.interior) for (const c of ceramicas(m)) casa.add(caja(c.x0, c.y0, c.z0, c.x1, c.y1, c.z1, M.ceramica, false));
    for (const q of m.muebles) de({ mueble: q }, () => { const armado = enser(q, m); if (armado) casa.add(armado); else for (const c of cajas(q)) casa.add(mueble(c.x0, c.y0, c.z0 + (q.tipo === 'auto' ? -0.02 : 0.004), c.x1, c.y1, c.z1, m.interior && (c.mat === 'madera' || !M[c.mat]) ? M.mueble : M[c.mat] || M.madera)); });
    if (m.quincho) for (const q of partesQuincho(m.quincho)) de({ quincho: true }, () => casa.add(bloque(q)));
    const sosten = piezasPiso(m); // piso en alto: sobrecimiento y gradas
    for (const es of new Set(sosten.map((q) => q.es))) de({ piso: es }, () => { const l = sosten.filter((q) => q.es === es); casa.add(bloques(l, l[0].mat)); });
    if (m.franja) de({ franja: true }, () => { const [a, b, c, d] = m.franja.rect; casa.add(caja(a, b, -0.02, c, d, -0.012, M.patio, false)); }); // hormigón al ras de la grava
    for (const q of piezasAfuera(m)) de({ afuera: q.es }, () => casa.add(q.tubo ? redondo(q) : bloque(q)));
    for (const { r0: [a, b, c, d], z0, z1, mat, es } of piezasPiel(m)) de({ piel: es }, () => casa.add(caja(a, b, z0, c, d, z1, M[mat])));
    if (m.piel) de({ piel: 'siding' }, () => casa.add(bloques(ranurasPiel(m), 'juntaPiel')));
    if (m.divisor) {
      const { rect: [a, b, c, d], base, alto, fibro = 0, paso: q } = m.divisor, cara = (x0, x1, mat) => placa({ h: false, fijo: (a + c) / 2 }, [...(q ? [[q.de, q.dintel], [q.a, q.dintel], [q.a, base]] : [[b, base]]), [d - 0.04, base], [d - 0.04, alto], [b, alto]], x0, x1, mat);
      if (q) casa.add(caja(a - 0.004, q.a - 0.004, base, c, q.a + 0.04, q.dintel, M.canto), caja(a - 0.004, q.de, q.dintel - 0.004, c, q.a + 0.04, q.dintel + 0.04, M.canto)); // la entrada al baño, con el canto liso
      if (fibro) { casa.add(cara((c - a) / 2 - fibro, (c - a) / 2, M.fibro)); for (let y = b + 1.2; y < d - 0.1; y += 1.2) if (!m.banoAfuera || y > m.banoAfuera.rect[3]) casa.add(caja(c, y - 0.003, base, c + 0.001, y + 0.003, alto, M.ranura, false)); } // planchas de 1,20 m hacia los autos
      casa.add(cara((a - c) / 2, (c - a) / 2 - fibro, M.divisor), caja(a - 0.004, d - 0.04, base, c + 0.004, d, alto, M.canto)); } // el canto va liso
    for (const { r0: [a, b, c, d], z0, z1, mat, es } of piezasLivianas(m, false)) de({ bano: es }, () => casa.add(caja(a, b, z0, c, d, z1, M[mat])));
    for (const w of [...tabiqueBano(m), ...puertasCloset(m)]) w.vanos.forEach((v, n) => de({ muro: w, vano: v }, () => vano(casa, w, v, n)));
    for (const t of techos(m)) techo.add(losaTecho(m, t.rect));
    for (const q of m.lucarnas ?? []) { const l = lucarna(m, q); l.userData.de = { lucarna: true }; techo.add(l); }
    const sinAfuera = techo.children.length;
    for (const t of techosCostado(m)) {
      const { rect: [a, b, c, d], espesor: g, pilares } = t, H = (s) => altoAutos(t, s, s), enY = t.caida === 'y';
      // Si cae en x se dibuja de frente y se estira en y; si cae hacia el cerro, como el de la casa.
      const plano = (x0, y0, x1, y1, baja, et, mat, sombra) => {
        if (enY) return techo.add(inclinada([x0, y0, x1, y1], (y) => H(y) - baja, et, mat, sombra));
        const x = malla(sinCostura(new THREE.ExtrudeGeometry(new THREE.Shape([[x0, H(x0) - baja - et], [x1, H(x1) - baja - et], [x1, H(x1) - baja], [x0, H(x0) - baja]].map((p) => new THREE.Vector2(...p))), { depth: y1 - y0, bevelEnabled: false }), mat), mat, sombra);
        if (mat === M.zinc) { const uv = x.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); } // la plancha de los muros, con las costuras hacia donde cae el agua
        x.position.z = y0; techo.add(x);
      };
      if (!t.modulos) plano(a, b, c, d, 0, g, M.cubierta);
      else {
        const { perfil: [pa, pg], borde: [ba, bg] } = t, v = 0.02, fierro = !!t.acero; // con `acero` (V58) las vigas y los pilares salen de `aceroAutos`
        for (const p of vidriosDe(t)) if (t.lamina) { const x = acanalada(p, H, M.opal, enY); x.userData.pasa = 0.5; techo.add(x); } else plano(...p, 0, v, M.vidrio, false);
        for (const p of franjasDe(t)) techo.add(acanalada(p, H, M.onda, enY));
        if (enY) { // costaneras a lo largo, viga del frente, perfiles hacia el cerro y el marco del paño abierto
          const [e, , f, h] = t.abierto, fin = t.plancha[0];
          if (!fierro) for (const y of costanerasDe(t)) techo.add(caja(a, y - 0.02, H(y) - v - 0.05, fin, y + 0.02, H(y) - v - 0.003, M.marco));
          plano(...t.plancha, 0, v, M.cubierta); if (!fierro) techo.add(caja(a, d - ba, H(d) - bg, c, d, H(d - ba) - v, M.marco), caja(e, h, H(h) - pg, f, h + pa, H(h) - v, M.marco));
          if (!fierro) for (const x of perfiles(t, 'y')) plano(Math.max(a, x - pa / 2), x > e + 0.1 && x < f - 0.1 ? h : b, Math.min(c, x + pa / 2), d - ba, v, pg - v, M.marco);
        } else {
          for (const x of costanerasDe(t)) techo.add(caja(x - 0.02, t.abierto && x > t.abierto[0] && x < t.abierto[2] ? t.abierto[3] : b, H(x) - v - 0.05, x + 0.02, d, H(x) - v - 0.003, M.marco));
          if (t.plancha) plano(...t.plancha, 0, v, M.zinc); // zinc sobre los autos (V47)
          if (t.abierto) for (const x of [t.abierto[0], t.abierto[2]]) techo.add(caja(x - 0.025, t.abierto[1], H(x) - pg, x + 0.025, t.abierto[3], H(x) + 0.04, M.marco)); // borde del paño abierto
          techo.add(caja(c - ba, b, H(c) - bg, c, d, Math.min(H(c), H(c - ba)) - v, M.marco));
          for (const y of perfiles(t, 'x')) plano(a, Math.max(b, y - pa / 2), c - ba, Math.min(d, y + pa / 2), v, pg - v, M.marco);
        }
      }
      if (t.acero) {
        const { vigas, pilares: pies, apoyos } = aceroAutos(m), pon = (x, clave) => { x.userData.de = { fierro: clave }; techo.add(x); };
        for (const q of vigas) for (const { r, baja, alto } of cuerpoViga(q)) pon(inclinada(r, (y) => H(y) - baja, alto, M.marco), TUBO[q.perfil]);
        for (const { rect: [e, f, h, i], z0, z1, perfil } of pies) pon(caja(e, f, z0, h, i, z1, M.marco), TUBO[perfil]);
        for (const { rect: [e, f, h, i], z0, z1 } of apoyos) pon(caja(e, f, z0, h, i, z1, M.marco), 'placas-acero');
        const x = m.huella[1][0] + m.muros.find((w) => w.ext).esp / 2, forro = inclinada([x, b, a + 0.07, d], (y) => H(y) + 0.006, 0.004, M.cubierta); forro.userData.de = { fierro: 'hojalateria' }; techo.add(forro); // tapa la separación con la casa
      } else for (const [e, f, h, i] of pilares) techo.add(caja(e, f, -losa, h, i, H(enY ? i : h) - g, M.marco));
      if (!t.acero) for (const x of t.apoyos ?? []) techo.add(enY ? caja(a, x - t.borde[0] / 2, H(x) - t.perfil[1] - t.borde[1], c, x + t.borde[0] / 2, H(x) - t.perfil[1], M.marco) : caja(x - t.borde[0] / 2, b, H(x) - t.perfil[1] - t.borde[1], x + t.borde[0] / 2, d, H(x) - t.perfil[1], M.marco));
      if (t.placa) plano(...t.placa, -0.012, 0.012, M.cubierta); // paño de plancha por donde pasa el ducto
      for (const p of paneles(t)) plano(...p, -t.paneles.sobre - t.paneles.espesor, t.paneles.espesor, M.panel);
    }
    for (const o of techo.children.slice(sinAfuera)) if (o.material === M.marco && !m.techoAutos.acero) o.userData.hueso = true; // el fierro del techo de afuera, para ver la estructura sola
    if (m.techoPatio) {
      const t = m.techoPatio, { rect: [a, b, c, d], perfil: [pa, pg], borde: [ba, bg], pilares } = t, H = (y) => altoPatio(t, y), v = 0.02;
      techo.add(inclinada(t.rect, H, v, M.vidrio, false), caja(a, d - ba, H(d) - bg, c, d, H(d) - v, M.marco));
      for (const x of perfiles(t)) techo.add(inclinada([Math.max(a, x - pa / 2), b, Math.min(c, x + pa / 2), d - ba], (y) => H(y) - v, pg - v, M.marco));
      for (const [e, f, i, j] of pilares) techo.add(caja(e, f, -losa, i, j, H(d) - bg, M.marco));
    }
    if (m.techoTerraza) {
      const t = m.techoTerraza, H = (y) => altoPatio(t, y);
      techo.add(inclinada(t.rect, H, t.espesor, M.cubierta));
      for (const [e, f, i, j] of t.pilares) techo.add(caja(e, f, -losa, i, j, H(j) - t.espesor, M.marco));
    }
    // Cielo: plano en toda la casa, o por recinto cuando alguno sigue la inclinación del techo.
    const bajo = (y) => altoTecho(m, y) - m.alturas.espesorTecho - 0.004;
    if (!m.cieloInclinado) for (const { rect: [a, b, c, d] } of m.cuerpos) techo.add(caja(a, b, cielo, c, d, cielo + 0.02, M.blanco, false));
    else for (const r of m.recintos) for (const [a, b, c, d] of r.rects) techo.add(...(m.cieloInclinado.includes(r.id) ? conHuecos(m, [a - 0.01, b - 0.01, c + 0.01, d + 0.01]).map((p) => inclinada(p, m.cieloRaso?.recintos.includes(r.id) ? (y) => altoCieloRaso(m, y) + 0.02 : (y) => bajo(y) + 0.02, 0.02, M.blanco)) : [caja(a, b, cielo, c, d, cielo + 0.02, M.blanco, false)]));
    if (m.vigas) for (const [x, y0, y1] of m.vigas.tramos.filter((v) => !vigaOculta(m, v))) techo.add(inclinada([x - m.vigas.ancho / 2, y0, x + m.vigas.ancho / 2, y1], (y) => bajo(y) - 0.01, m.vigas.alto, M.madera));
    // Focos embutidos: aro del color del marco y luz, a ras del cielo inclinado.
    const ficha = m.electrico?.foco, aro = ficha ? [[ficha.d / 2, 0.006, M.loza], [ficha.d / 2 - 0.018, 0.01, M.foco]] : null;
    for (const [x, y] of m.cieloRaso?.focos ?? []) for (const [r, h, mat] of aro ?? [[0.065, 0.006, M.loza], [0.05, 0.01, M.foco]]) {
      const f = malla(new THREE.CylinderGeometry(r, r, h, 24), mat, false);
      f.position.set(x, altoCieloRaso(m, y) - h / 2, y); f.rotation.x = Math.atan(m.alturas.pendiente); techo.add(f);
    }
    if (m.interior) for (const [x, y] of plafones(m)) for (const [r, h, mat] of aro ?? [[0.11, 0.022, M.loza], [0.095, 0.026, M.foco]]) { const f = malla(new THREE.CylinderGeometry(r, r, h, 32), mat, false); const q = cuartoEn(m, x, y); f.position.set(x, altoCielo(m, q, y) - h / 2, y); if (m.cieloInclinado?.includes(q?.id)) f.rotation.x = Math.atan(m.alturas.pendiente); techo.add(f); }
    verTecho();
    casa.add(techo); escena.add(casa); luz.media(techo.children.filter((x) => x.userData.pasa));
    reflejar(m, entorno); if (modo !== 'todo') vestir();
    casa.updateMatrixWorld(true); casa.traverse((o) => { const q = o.userData.modulo; if (q) { const p = o.localToWorld(q.frente.clone()); q.en = [p.x, p.z]; armarios.push(o); } });
    if (dia) { if (m.interior) { llevarCasa(); verTecho(); } else luzDelDia(null); }
    // Si la parada actual no existe en esta versión o se mira desde otro lugar, la cámara se acomoda.
    const donde = () => JSON.stringify(lista.find((c) => c.id === mirada) ?? null), antes = donde();
    lista = [...paradas(m), ...CRITICA];
    if (donde() === 'null') ir('llegada'); else if (era || donde() !== antes) ir(mirada); else pintar();
  }
  function ir(id) {
    if (solo) soloHuesos(false);
    mirada = id; pararse(lista.find((c) => c.id === id));
  }
  function pararse(q) {
    const d = q.a.map((v, i) => v - q.de[i]), largo = Math.hypot(...d);
    // Las paradas desde lo alto giran alrededor de la casa; las demás son a pie.
    Object.assign(e, { aire: q.de[2] > 3, x: q.de[0], y: q.de[1], z: q.de[2], giro: Math.atan2(d[1], d[0]), inclina: Math.asin(d[2] / largo), centro: q.a, lejos: largo });
    viaje = null; empuje = amplio = 0; caminado = false; deja = q.abre ?? null; for (const o of armarios) o.userData.modulo.meta = 0; teclas.clear(); aro.visible = marca.visible = false;
    deFrente = !!(q.orto || q.claro); if (verde && !solo) verde.visible = modo === 'todo' && !deFrente; // de frente, el bosque taparía la fachada
    camara.near = q.orto ?? 0.05; camara.far = q.orto ? 700 : 320; escena.fog.near = q.orto ? 5000 : 60; escena.fog.far = q.orto ? 9000 : 170; // de frente y desde lejos, nada delante ni niebla
    encuadre(); abrir(0); mirar(); pintar();
  }
  /** En pantallas angostas se abre el lente para que las vistas de afuera muestren la casa entera. */
  function encuadre() {
    const q = solo ? esqueleto() : lista.find((c) => c.id === mirada);
    e.fov = caminado ? lente(e.x, e.y) : abrirLente(tope(q.fov), q.ancho);
    camara.fov = e.fov; camara.updateProjectionMatrix();
  }
  function medir() {
    const { clientWidth: w, clientHeight: h } = el;
    if (!w || !h) return;
    r.setSize(w, h); camara.aspect = w / h; encuadre(); pintar();
  }
  new ResizeObserver(medir).observe(el);
  ir('llegada');
  return { get miradas() { return lista; }, get mirada() { return mirada; }, get techo() { return conTecho; }, get modelo() { return modelo; }, get tocando() { return tocando; }, get estructura() { return solo; }, get piezas() { return huesos?.piezas ?? []; }, piezasDe, get modo() { return modo; }, ponerModo, verEstructura, marcarPiezas, tocarMateriales(v) { tocando = v; sinAro(); desmarcar(); lienzo.style.cursor = v ? 'pointer' : 'grab'; }, desmarcar, cargar, ir, irA, medir, ponerTecho(v) { conTecho = v; if (techo) verTecho(); luz.cambio(); pintar(); }, get nitida() { return luz.fin && !dia?.espera; }, luzDelDia, get luzAqui() { return dia?.hecha ? informe() : null; } };
}
