// Artefactos y muebles del 3D, con su forma: baños, cocina, logia y clósets. Solo para las versiones que traen `interior`;
// las anteriores siguen con las cajas de geometria.js. Las medidas de afuera son siempre las del plano; el detalle es de referencia.
import * as THREE from 'three';
import { tramo, cajas, altoCieloRaso, altoCielo, conPlafon } from './geometria.js';

const CERCA = 0.16; // hasta dónde un mueble se considera apoyado en un muro
const recintoDe = (q, m) => { const [a, b, c, d] = q.rect, x = (a + c) / 2, y = (b + d) / 2; return m.recintos.flatMap((r) => r.rects.map((rect) => ({ id: r.id, rect }))).find(({ rect: [e, f, g, h] }) => x > e && x < g && y > f && y < h); };
/** Distancia de cada lado del mueble a la orilla de su recinto. */
const holguras = (q, r) => ({ N: q.rect[1] - r[1], S: r[3] - q.rect[3], O: q.rect[0] - r[0], E: r[2] - q.rect[2] });
/** El lado que va contra el muro: el que dice el plano o, de los lados largos, el más cercano. Si es casi cuadrado, cualquiera de los cuatro. */
export function espaldaDe(q, m) {
  if (q.espalda) return q.espalda;
  const [a, b, c, d] = q.rect, h = holguras(q, recintoDe(q, m)?.rect ?? q.rect), k = (c - a) / (d - b), l = k > 1.3 ? ['N', 'S'] : k < 1 / 1.3 ? ['O', 'E'] : ['N', 'S', 'O', 'E'];
  return l.reduce((p, s) => (h[s] < h[p] - 1e-6 ? s : p));
}

/** El mesón con los otros que le tocan: una cocina en L es una sola. */
function corrido(q, m) {
  const l = [q], toca = ([a, b, c, d], [e, f, g, h]) => a < g + 0.03 && c > e - 0.03 && b < h + 0.03 && d > f - 0.03;
  for (const p of l) for (const x of m.muebles) if (x.tipo === 'meson' && !l.includes(x) && toca(p.rect, x.rect)) l.push(x);
  return l;
}

/** Paños de cerámica pegados al muro: ducha y tina por los lados que tocan muro, y el muro de la cocina sobre el mesón. Rodean las ventanas. */
export function ceramicas(m) {
  const { ceramica: alto, salpicadero } = m.interior, g = 0.012, l = [], entero = m.interior.banos === 'ceramica'; // `banos: 'ceramica'` (V41): los baños van enteros, de piso a cielo
  if (entero) porPieza(m, l, g);
  for (const q of m.muebles) {
    const humedo = q.tipo === 'ducha' || q.tipo === 'tina', junta = q.tipo === 'meson' ? corrido(q, m) : [q], cocina = q.tipo === 'meson' && m.muebles.some((e) => e.tipo === 'encimera' && junta.some((x) => dentro(e, x)));
    if ((!humedo || entero) && !cocina) continue;
    const r = recintoDe(q, m).rect, h = holguras(q, r), todo = [0, 1, 2, 3].map((i) => (i < 2 ? Math.min : Math.max)(...junta.map((x) => x.rect[i]))), hh = holguras({ rect: todo }, r), [z0, z1] = humedo ? [0, alto] : [0.9, 0.9 + salpicadero];
    for (const lado of humedo ? ['N', 'S', 'O', 'E'] : [espaldaDe(q, m)]) {
      if (h[lado] > CERCA || lado === q.puerta) continue;
      const enX = lado === 'N' || lado === 'S', [i, j] = enX ? [0, 2] : [1, 3], fijo = { N: r[1], S: r[3], O: r[0], E: r[2] }[lado];
      const de = hh[enX ? 'O' : 'N'] < CERCA ? r[i] : q.rect[i], a = hh[enX ? 'E' : 'S'] < CERCA ? r[j] : q.rect[j];
      forra(m, l, lado, fijo, de, a, z0, z1, g);
    }
  }
  return l;
}
/** Forra un tramo de muro, entre `de` y `a`, rodeando sus vanos. */
function forra(m, l, lado, fijo, de, a, z0, z1, g) {
  const enX = lado === 'N' || lado === 'S';
  const vanos = m.muros.filter((w) => { const t = tramo(w); return t.h === enX && Math.abs(Math.abs(t.fijo - fijo) - t.esp / 2) < 0.03; }).flatMap((w) => w.vanos).filter((v) => v.a > de && v.de < a);
  const cortes = [...new Set([de, a, ...vanos.flatMap((v) => [v.de, v.a]).filter((x) => x > de && x < a)])].sort((x, y) => x - y);
  for (let k = 1; k < cortes.length; k++) {
    const [p, s] = [cortes[k - 1], cortes[k]], v = vanos.find((w) => w.de < (p + s) / 2 && w.a > (p + s) / 2);
    for (const [e, f] of v ? [[z0, Math.min(z1, v.ante ?? 0)], [Math.max(z0, v.dintel), z1]] : [[z0, z1]]) if (f - e > 0.01) {
      const [n0, n1] = lado === 'N' || lado === 'O' ? [fijo, fijo + g] : [fijo - g, fijo];
      l.push(enX ? { x0: p, y0: n0, z0: e, x1: s, y1: n1, z1: f } : { x0: n0, y0: p, z0: e, x1: n1, y1: s, z1: f });
    }
  }
}
/** Los baños no llevan tabla: su pared va lisa, de piso a cielo, salvo que vaya entera con cerámica. */
export const lisos = (m) => (m.interior.banos === 'ceramica' ? [] : porPieza(m, [], 0.004));
function porPieza(m, l, g) {
  for (const r of m.recintos.filter((q) => m.interior.lisos?.includes(q.id))) for (const [a, b, c, d] of r.rects) {
    forra(m, l, 'N', b, a, c, 0, m.alturas.cielo, g); forra(m, l, 'S', d, a, c, 0, m.alturas.cielo, g);
    forra(m, l, 'O', a, b, d, 0, m.alturas.cielo, g); forra(m, l, 'E', c, b, d, 0, m.alturas.cielo, g);
  }
  return l;
}
const dentro = (e, q) => e.rect[0] > q.rect[0] - 0.01 && e.rect[2] < q.rect[2] + 0.01 && e.rect[1] > q.rect[1] - 0.01 && e.rect[3] < q.rect[3] + 0.01;

/** Luces de techo de las piezas con cielo plano, `[x, y, lúmenes]`: las del plano eléctrico si dice qué foco se usa (V47); si no, una cada 1,8 m a lo largo de la pieza. */
export function plafones(m) {
  const e = m.electrico, plano = m.recintos.filter((r) => conPlafon(m, r)).flatMap((r) => r.rects);
  if (e?.foco) return e.luces.filter((l) => !l.tipo && l.focos).flatMap((l) => l.focos.map((f) => [...f, (l.ip ? e.sellado : e.foco).lumen])).filter(([x, y]) => plano.some(([a, b, c, d]) => x > a && x < c && y > b && y < d));
  return m.recintos.filter((r) => !m.cieloInclinado?.includes(r.id)).flatMap((r) => {
    const [a, b, c, d] = r.rects[0], enX = c - a >= d - b, largo = enX ? c - a : d - b, n = Math.max(1, Math.round(largo / 1.8));
    return Array.from({ length: n }, (_, i) => { const u = (enX ? a : b) + (largo * (i + 0.5)) / n; return enX ? [u, (b + d) / 2] : [(a + c) / 2, u]; });
  });
}

/** Dónde alumbra la luz de techo de la pieza que contiene el punto; nada en los espacios de cielo inclinado, que reciben luz de día. */
export function luzDe(m, x, y) {
  const r = m.recintos.find((q) => q.rects.some(([a, b, c, d]) => x > a - 0.06 && x < c + 0.06 && y > b - 0.06 && y < d + 0.06));
  if (!r && m.bodega) { const [a, b, c, d] = m.bodega.rect; if (x > a && x < c && y > b && y < d) return [(a + c) / 2, (b + d) / 2, m.bodega.alto - 0.12]; }
  if (!r || !conPlafon(m, r)) return null;
  const [a, b, c, d] = r.rects[0]; return [(a + c) / 2, (b + d) / 2, altoCielo(m, r, (b + d) / 2) - 0.05];
}

/** Espejo de verdad: vuelve a dibujar la pieza desde el otro lado del vidrio, solo cuando se está cerca. */
function espejo(ancho, alto, zona) {
  const lienzo = new THREE.WebGLRenderTarget(1024, Math.round((1024 * alto) / ancho), { type: THREE.HalfFloatType, samples: 4 }), mat = new THREE.ShaderMaterial({
    uniforms: { t: { value: lienzo.texture }, matriz: { value: new THREE.Matrix4() }, vivo: { value: 0 } },
    vertexShader: 'uniform mat4 matriz; varying vec4 u; void main() { u = matriz * vec4( position, 1. ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    fragmentShader: 'uniform sampler2D t; uniform float vivo; varying vec4 u; void main() { gl_FragColor = vec4( mix( vec3( .52, .55, .55 ), texture2DProj( t, u ).rgb * vec3( .93, .96, .95 ), vivo ), 1. ); }',
  });
  const x = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), mat), otra = new THREE.PerspectiveCamera(), n = new THREE.Vector3(), en = new THREE.Vector3(), ojo = new THREE.Vector3(), giro = new THREE.Matrix4(), mira = new THREE.Vector3(), corte = new THREE.Plane(), c4 = new THREE.Vector4(), q4 = new THREE.Vector4();
  let dibujando = false; x.userData.espejo = true;
  x.onBeforeRender = (r, escena, camara) => {
    if (dibujando) return;
    en.setFromMatrixPosition(x.matrixWorld); ojo.setFromMatrixPosition(camara.matrixWorld); n.set(0, 0, 1).applyMatrix4(giro.extractRotation(x.matrixWorld));
    const [a, b, c, d] = zona, cerca = ojo.x > a - 1.2 && ojo.x < c + 1.2 && ojo.z > b - 1.2 && ojo.z < d + 1.2, v = en.clone().sub(ojo);
    mat.uniforms.vivo.value = +cerca;
    if (!cerca || v.dot(n) > 0) return;
    v.reflect(n).negate().add(en); otra.position.copy(v);
    giro.extractRotation(camara.matrixWorld);
    mira.set(0, 0, -1).applyMatrix4(giro).add(ojo); mira.subVectors(en, mira).reflect(n).negate().add(en);
    otra.up.set(0, 1, 0).applyMatrix4(giro).reflect(n); otra.lookAt(mira); otra.near = camara.near; otra.far = camara.far; otra.updateMatrixWorld(); otra.projectionMatrix.copy(camara.projectionMatrix);
    mat.uniforms.matriz.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(otra.projectionMatrix).multiply(otra.matrixWorldInverse).multiply(x.matrixWorld);
    // Lo que queda detrás del espejo no se dibuja: el plano de corte de la cámara pasa por el vidrio.
    corte.setFromNormalAndCoplanarPoint(n, en).applyMatrix4(otra.matrixWorldInverse); c4.set(corte.normal.x, corte.normal.y, corte.normal.z, corte.constant);
    const p = otra.projectionMatrix.elements;
    q4.set((Math.sign(c4.x) + p[8]) / p[0], (Math.sign(c4.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]); c4.multiplyScalar(2 / c4.dot(q4));
    p[2] = c4.x; p[6] = c4.y; p[10] = c4.z + 1 - 0.003; p[14] = c4.w;
    const antes = r.getRenderTarget(), limpia = r.autoClear;
    dibujando = true; x.visible = false; r.autoClear = true; r.setRenderTarget(lienzo); r.render(escena, otra); r.setRenderTarget(antes); r.autoClear = limpia; x.visible = true; dibujando = false;
  };
  x.userData.soltar = () => { lienzo.dispose(); mat.dispose(); };
  return x;
}

/** Entrega `enser(q, m)`: el mueble armado, o nada si basta con sus cajas. */
export function taller({ M, malla, caja }) {
  const rect = (u0, v0, u1, v1, r) => { const k = Math.min(r, (u1 - u0) / 2, (v1 - v0) / 2) || 0.0001, s = new THREE.Path(); s.moveTo(u0 + k, v0).lineTo(u1 - k, v0).absarc(u1 - k, v0 + k, k, -Math.PI / 2, 0).lineTo(u1, v1 - k).absarc(u1 - k, v1 - k, k, 0, Math.PI / 2).lineTo(u0 + k, v1).absarc(u0 + k, v1 - k, k, Math.PI / 2, Math.PI).lineTo(u0, v0 + k).absarc(u0 + k, v0 + k, k, Math.PI, Math.PI * 1.5); return s; };
  /** Forma vista desde arriba, levantada de z0 a z1, con sus huecos. */
  const alza = (contorno, z0, z1, mat, huecos = [], filo = 0) => {
    const f = new THREE.Shape(contorno.getPoints(14)); f.holes.push(...huecos);
    const x = malla(new THREE.ExtrudeGeometry(f, { depth: z1 - z0 - 2 * filo, curveSegments: 14, bevelEnabled: filo > 0, bevelSize: filo, bevelOffset: -filo, bevelThickness: filo, bevelSegments: 3 }), mat);
    x.rotation.x = Math.PI / 2; x.position.y = z1 - filo; return x; // al girarla, lo que crece va hacia abajo
  };
  const cil = (u, v, z0, z1, r, mat, n = 24) => { const x = malla(new THREE.CylinderGeometry(r, r, z1 - z0, n), mat); x.position.set(u, (z0 + z1) / 2, v); return x; };
  const cano = (puntos, r, mat = M.cromo) => malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos.map(([u, v, z]) => new THREE.Vector3(u, z, v)), false, 'catmullrom', 0.12), 32, r, 10), mat);
  /** Óvalo del asiento del WC: recto atrás y redondo adelante. */
  const asiento = (w, v0, v1) => { const s = new THREE.Path(), k = v1 - w * 0.75; s.moveTo(-w / 2, v0).lineTo(-w / 2, k); s.absellipse(0, k, w / 2, v1 - k, Math.PI, 0, true); s.lineTo(w / 2, v0); return s; };
  /** Frentes de puerta con su luz entre hojas y un tirador cada una. */
  const frentes = (l, u0, u1, v, z0, z1, n, tirador, mat = M.mueble) => {
    const w = (u1 - u0) / n;
    for (let i = 0; i < n; i++) {
      const p = u0 + i * w, par = i % 2 === 0; l.push(caja(p + 0.002, v - 0.02, z0, p + w - 0.002, v, z1, mat));
      if (tirador === 'alto') { const u = n === 1 || par ? p + w - 0.05 : p + 0.035; l.push(caja(u, v, 0.95, u + 0.014, v + 0.024, 1.35, M.marco)); }
      if (tirador === 'pomo') for (const [r, d0, d1] of [[0.006, 0, 0.012], [0.015, 0.01, 0.026]]) { const x = malla(new THREE.CylinderGeometry(r, r, d1 - d0, 24), M.pomo); x.rotation.x = Math.PI / 2; x.position.set(n === 1 || par ? p + w - 0.045 : p + 0.045, 1.03, v + (d0 + d1) / 2); l.push(x); }
      if (tirador === 'filo') l.push(caja(p + w / 2 - 0.08, v, z1 - 0.045, p + w / 2 + 0.08, v + 0.02, z1 - 0.033, M.marco));
    }
  };
  const grifo = (u, v, z, largo = 0.13, alto = 0.16) => [cil(u, v, z, z + 0.03, 0.022, M.cromo), cano([[u, v, z], [u, v, z + alto * 0.7], [u, v + 0.02, z + alto], [u, v + largo - 0.02, z + alto], [u, v + largo, z + alto - 0.035]], 0.011), caja(u + 0.012, v - 0.006, z + 0.05, u + 0.062, v + 0.006, z + 0.062, M.cromo)];

  /* Clóset que se abre al tocarlo (V48): un módulo de dos puertas por cada nombre de `adentro`, de izquierda a derecha mirándolo de frente. La ropa es de referencia. */
  const REPISA = 2.08, TELA = [M.textil, M.tapiz, M.loza, M.marco];
  const tabla = (l, u0, u1, z, hondo) => l.push(caja(u0, 0.012, z, u1, hondo, z + 0.018, M.interiorMueble));
  /** Una prenda vista de costado al colgador: cuello, hombros caídos y el ruedo un poco más ancho. */
  const prenda = (u, v, z, k, ancho, mat) => {
    const h = ancho / 2, s = new THREE.Shape(); s.moveTo(-0.05, -0.055).quadraticCurveTo(0, -0.075, 0.05, -0.055).quadraticCurveTo(h * 0.8, -0.1, h, -0.17).lineTo(h * 1.06, -k).lineTo(-h * 1.06, -k).lineTo(-h, -0.17).quadraticCurveTo(-h * 0.8, -0.1, -0.05, -0.055);
    const x = malla(new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelSize: 0.01, bevelOffset: -0.01, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 8 }), mat); x.rotation.y = Math.PI / 2; x.position.set(u - 0.008, z, v); return x;
  };
  function colgador(l, u0, u1, z, largos, ancho) {
    const x = malla(new THREE.CylinderGeometry(0.013, 0.013, u1 - u0, 20), M.acero), v = 0.32, cada = (u1 - u0 - 0.16) / (largos.length - 1); x.rotation.z = Math.PI / 2; x.position.set((u0 + u1) / 2, z, v); l.push(x);
    largos.forEach((k, i) => { const u = u0 + 0.08 + i * cada; l.push(cil(u, v, z - 0.07, z + 0.022, 0.003, M.acero, 8), prenda(u, v, z, k, ancho, TELA[[1, 0, 3, 2, 1, 3, 0, 1, 2, 3, 0][(i + largos.length) % 11]])); });
  }
  const pila = (l, u, z, n, k) => { for (let i = 0; i < n; i++) l.push(alza(rect(u + (i % 2) * 0.008, 0.14, u + 0.3, 0.48 - (i % 3) * 0.01, 0.03), z + i * 0.05, z + i * 0.05 + 0.046, TELA[(i + k) % 4], [], 0.01)); };
  const ADENTRO = {
    largo(l, u0, u1, hondo) { // abrigos y vestidos, con los zapatos abajo
      tabla(l, u0, u1, 0.3, hondo - 0.04); colgador(l, u0, u1, 2.02, [1.32, 1.42, 1.18, 1.42, 1.05, 1.3, 1.38, 1.12, 1.24], 0.44);
      for (const z of [0.1, 0.318]) for (let i = 0; i < 3; i++) for (const s of [0, 0.105]) l.push(alza(rect(u0 + 0.08 + i * 0.3 + s, 0.2, u0 + 0.17 + i * 0.3 + s, 0.47, 0.04), z, z + 0.075, TELA[(i + (z > 0.2 ? 1 : 3)) % 4], [], 0.012));
      l.push(alza(rect(u0 + 0.14, 0.08, u0 + 0.78, 0.5, 0.05), REPISA + 0.018, REPISA + 0.27, M.tapiz, [], 0.02)); // maleta
    },
    cajones(l, u0, u1, hondo) { // dos filas de cuatro cajones y, arriba, seis casillas
      const c = (u0 + u1) / 2, h = 0.21; l.push(caja(u0, 0.012, 0.1, u1, hondo - 0.07, 0.94, M.marco), caja(c - 0.009, 0.012, 0.1, c + 0.009, hondo - 0.04, REPISA, M.interiorMueble));
      for (const [a, b] of [[u0, c - 0.009], [c + 0.009, u1]]) for (let i = 0; i < 4; i++) l.push(caja(a + 0.003, hondo - 0.07, 0.1 + i * h, b - 0.003, hondo - 0.05, 0.1 + (i + 1) * h - 0.02, M.mueble)); // se tiran del canto de arriba
      for (const z of [0.94, 1.32, 1.7]) tabla(l, u0, u1, z, hondo - 0.04);
      [[0, 0.958, 5], [1, 0.958, 3], [0, 1.338, 3], [1, 1.338, 5], [0, 1.718, 4], [1, 1.718, 2]].forEach(([d, z, n], k) => pila(l, (d ? c : u0) + 0.09, z, n, k));
    },
    doble(l, u0, u1, hondo) { tabla(l, u0, u1, 1.08, hondo - 0.04); colgador(l, u0, u1, 2.02, [0.8, 0.86, 0.78, 0.86, 0.8, 0.84, 0.76, 0.82, 0.78, 0.85, 0.8], 0.42); colgador(l, u0, u1, 1.03, [0.72, 0.78, 0.72, 0.8, 0.74, 0.78, 0.7, 0.76, 0.72], 0.42); l.push(...[0.1, 0.52].map((u) => alza(rect(u0 + u, 0.1, u0 + u + 0.34, 0.46, 0.02), REPISA + 0.018, REPISA + 0.24, M.textil, [], 0.008))); },
  };
  function armario(L, F, l, alto, adentro, tirador) {
    const w = L / adentro.length, g = 0.009, hondo = F - 0.026, T = M.interiorMueble;
    adentro.forEach((que, i) => {
      const u0 = i * w, u1 = u0 + w, p = [caja(u0, 0, 0, u1, 0.012, alto, T), caja(u0, 0, 0, u1, hondo, 0.1, T), caja(u0, 0, alto - 0.018, u1, hondo, alto, T), caja(u0, 0, 0, u0 + g, hondo, alto, T), caja(u1 - g, 0, 0, u1, hondo, alto, T)], modulo = new THREE.Group(), dos = [], ejes = [];
      tabla(p, u0 + g, u1 - g, REPISA, hondo - 0.04); ADENTRO[que](p, u0 + g, u1 - g, hondo);
      frentes(dos, u0, u1, F, 0.008, alto - 0.004, 2, tirador, M.pared);
      for (const [j, u] of [u0, u1].entries()) { const eje = new THREE.Group(), hoja = new THREE.Group(); eje.position.set(u, 0, F); hoja.position.set(-u, 0, -F); hoja.add(...dos.slice(j * dos.length / 2, (j + 1) * dos.length / 2)); eje.add(hoja); ejes.push(eje); }
      modulo.add(...p, ...ejes); l.push(modulo);
      modulo.userData.modulo = { k: 0, meta: 0, frente: new THREE.Vector3((u0 + u1) / 2, 0, F), poner: (k) => ejes.forEach((eje, j) => { eje.rotation.y = (j ? 1 : -1) * 1.55 * k; }) };
    });
  }

  const HACE = {
    estufa(L, F, l, { q, alto, aLocal }) { // a pellet: cuerpo negro, vidrio al frente con el fuego y el ducto por detrás
      const h = q.alto, [x, y] = q.ducto.en, [u, v] = aLocal([x, y, x, y]), t = 0.05;
      l.push(alza(rect(0, 0, L, F - 0.03, 0.05), 0.03, h - 0.03, M.estufa, [], 0.008), alza(rect(-0.008, -0.008, L + 0.008, F, 0.05), h - 0.03, h, M.estufa, [], 0.008));
      for (const [a, b] of [[t, t], [L - t, t], [t, F - 0.09], [L - t, F - 0.09]]) l.push(cil(a, b, 0, 0.03, 0.018, M.estufa));
      l.push(caja(0.03, F - 0.034, 0.06, L - 0.03, F - 0.012, h - 0.06, M.marco), caja(0.07, F - 0.013, 0.24, L - 0.07, F - 0.009, h - 0.12, M.brasero, false), caja(L - 0.062, F - 0.012, 0.32, L - 0.05, F + 0.012, 0.52, M.cromo));
      for (let i = 0; i < 7; i++) { const f = malla(new THREE.ConeGeometry(0.018 + (i % 3) * 0.006, 0.09 + ((i * 5) % 4) * 0.035, 10), M.llama, false); f.scale.z = 0.12; f.position.set(L / 2 + (i - 3) * 0.032, 0.275 + (0.09 + ((i * 5) % 4) * 0.035) / 2, F - 0.0075); l.push(f); }
      if (q.ducto.muro) { // sube por dentro, delgado, y cruza el muro arriba con su tapa
        const tubo = q.ducto.color === 'acero' ? M.tubo : M.estufa, z = q.ducto.alto, tumbado = (r, v0, v1, h) => { const x = malla(new THREE.CylinderGeometry(r, r, v1 - v0, 24), tubo); x.rotation.x = Math.PI / 2; x.position.set(u, h, (v0 + v1) / 2); l.push(x); }, codo = malla(new THREE.SphereGeometry(0.041, 24, 16), tubo);
        tumbado(0.04, v, 0, 0.2); tumbado(0.04, v - 0.16, v, z); tumbado(0.075, v - 0.141, v - 0.133, z); codo.position.set(u, z, v);
        l.push(cil(u, v, 0.13, z, 0.04, tubo), cil(u, v, 0.12, 0.27, 0.046, tubo), cil(u, v, 1.24, 1.3, 0.044, tubo), codo); return;
      }
      l.push(malla(new THREE.CylinderGeometry(0.04, 0.04, -v, 20), M.estufa)); l.at(-1).rotation.x = Math.PI / 2; l.at(-1).position.set(u, 0.2, v / 2);
      l.push(cil(u, v, 0.13, alto - 0.5, 0.04, M.estufa), cil(u, v, 0.12, 0.27, 0.046, M.estufa), cil(u, v, alto - 0.5, alto - 0.12, 0.065, M.estufa), cil(u, v, alto - 0.12, alto - 0.08, 0.03, M.estufa), cil(u, v, alto - 0.08, alto, 0.11, M.estufa));
    },
    closet: (L, F, l, { alto, q, m }) => {
      // En obra: puertas con la misma tabla de la pared, de piso a cielo y a ras de sus muros. Abren con un toque, sin tirador, o con uno redondo de madera (`interior.tirador`, V41).
      if (q.adentro) return armario(L, F, l, alto, q.adentro, m.interior.tirador === 'madera' ? 'pomo' : '');
      if (q.obra) { l.push(caja(0, 0, 0, L, F - 0.026, alto, M.interiorMueble), caja(0, F - 0.026, 0, L, F - 0.022, alto, M.marco)); frentes(l, 0, L, F, 0.008, alto - 0.004, Math.max(1, Math.round(L / 0.5)), m.interior.tirador === 'madera' ? 'pomo' : '', M.pared); return; }
      l.push(caja(0, 0, 0, L, F - 0.05, alto, M.interiorMueble), caja(0, F - 0.05, 0.07, L, F - 0.022, alto, M.marco), caja(0, F - 0.05, 0, L, F - 0.04, 0.07, M.marco)); frentes(l, 0, L, F, 0.07, alto, Math.max(1, Math.round(L / 0.5)), 'alto');
    },
    vanitorio(L, F, l, { q, zona }) {
      const n = L > 1.35 ? 2 : 1, bw = 0.46, bf = 0.3, hoyos = Array.from({ length: n }, (_, i) => { const u = (L * (i + 0.5)) / n; return [u - bw / 2, F / 2 - bf / 2 + 0.03, u + bw / 2, F / 2 + bf / 2 + 0.03]; });
      l.push(caja(0, 0, 0.1, L, F - 0.022, 0.68, M.interiorMueble), caja(0.03, 0, 0, L - 0.03, F - 0.06, 0.1, M.marco), alza(rect(0, 0, L, F - 0.022, 0), 0.68, 0.8, M.interiorMueble, hoyos.map((h) => rect(...h, 0.06))));
      frentes(l, 0, L, F - 0.002, 0.1, 0.45, 2 * n, 'filo'); frentes(l, 0, L, F - 0.002, 0.454, 0.79, 2 * n, 'filo');
      l.push(alza(rect(0, 0, L, F, 0.006), 0.8, 0.85, M.loza, hoyos.map((h) => rect(...h, 0.06)), 0.004));
      for (const [a, b, c, d] of hoyos) l.push(alza(rect(a - 0.012, b - 0.012, c + 0.012, d + 0.012, 0.07), 0.7, 0.845, M.loza, [rect(a, b, c, d, 0.06)]), alza(rect(a, b, c, d, 0.06), 0.7, 0.712, M.loza), cil((a + c) / 2, (b + d) / 2, 0.712, 0.716, 0.022, M.cromo), ...grifo((a + c) / 2, 0.06, 0.85));
      const [z0, z1] = q.espejo ?? [1.05, 1.9], w = L - 0.08, h = z1 - z0, x = espejo(w, h, zona); x.position.set(L / 2, z0 + h / 2, 0.004); // `espejo`: de qué alto a qué alto, si arriba va una ventana
      l.push(x, caja(0.03, -0.02, z0 - 0.01, L - 0.03, 0, z1 + 0.01, M.marco), caja(0.12, -0.01, z1 + 0.06, L - 0.12, 0.05, z1 + 0.085, M.foco, false));
    },
    wc(L, F, l) {
      const g = new THREE.Group(); g.position.x = L / 2;
      g.add(alza(asiento(0.27, 0, F - 0.09), 0, 0.2, M.loza, [], 0.01), alza(asiento(0.33, 0, F - 0.035), 0.17, 0.33, M.loza, [], 0.03), alza(asiento(0.37, 0, F), 0.29, 0.4, M.loza, [], 0.025), alza(asiento(0.365, 0.17, F - 0.005), 0.405, 0.43, M.loza, [], 0.01),
        alza(rect(-0.19, 0, 0.19, 0.18, 0.04), 0.36, 0.76, M.loza, [], 0.01), alza(rect(-0.2, -0.004, 0.2, 0.19, 0.045), 0.763, 0.79, M.loza, [], 0.008), cil(0, 0.095, 0.79, 0.796, 0.024, M.cromo));
      l.push(g);
    },
    tina(L, F, l, { junto }) {
      const b = [0.09, 0.08, L - 0.09, F - 0.08];
      l.push(alza(rect(0, 0, L, F, 0.02), 0, 0.56, M.loza, [rect(...b, 0.22)], 0.008), alza(rect(b[0], b[1], b[2], b[3], 0.22), 0.1, 0.14, M.loza));
      // La grifería va en la cabecera que toca muro: llave, salida y ducha teléfono en su barra.
      const u = junto.der < junto.izq ? L : 0, s = u ? -1 : 1, w = u - s * 0.03, v = F / 2;
      l.push(cil(b[0] + (u ? L - 0.42 : 0.22), v, 0.14, 0.144, 0.025, M.cromo), cano([[w, v, 0.72], [w + s * 0.17, v, 0.72], [w + s * 0.19, v, 0.695]], 0.018), caja(Math.min(w, w + s * 0.05), v - 0.09, 0.8, Math.max(w, w + s * 0.05), v + 0.09, 0.85, M.cromo),
        cil(w + s * 0.05, v + 0.2, 1.05, 1.75, 0.009, M.cromo), cano([[w + s * 0.05, v + 0.2, 1.62], [w + s * 0.12, v + 0.2, 1.66]], 0.012), cil(w + s * 0.13, v + 0.2, 1.635, 1.66, 0.045, M.cromo), cano([[w + s * 0.04, v + 0.06, 0.81], [w + s * 0.1, v + 0.12, 0.72], [w + s * 0.12, v + 0.2, 0.95], [w + s * 0.1, v + 0.2, 1.6]], 0.006));
    },
    ducha(L, F, l, { junto, abre }) {
      l.push(alza(rect(0, 0, L, F, 0.01), 0, 0.055, M.loza, [rect(0.05, 0.05, L - 0.05, F - 0.06, 0.03)], 0.004), alza(rect(0.05, 0.05, L - 0.05, F - 0.06, 0.03), 0.01, 0.024, M.loza), cil(L / 2, 0.2, 0.024, 0.03, 0.045, M.cromo));
      const u = junto.der < junto.izq ? L : 0, s = u ? -1 : 1, w = u - s * 0.035, v = F * 0.45;
      l.push(cano([[w + s * 0.05, v, 1.0], [w + s * 0.05, v, 2.08], [w + s * 0.09, v, 2.13], [w + s * 0.4, v, 2.13], [w + s * 0.42, v, 2.1]], 0.011), cil(w + s * 0.42, v, 2.075, 2.09, 0.12, M.cromo, 40), caja(Math.min(w, w + s * 0.06), v - 0.14, 0.98, Math.max(w, w + s * 0.06), v + 0.14, 1.025, M.cromo),
        cil(w + s * 0.1, v + 0.1, 1.42, 1.44, 0.045, M.cromo), cano([[w + s * 0.05, v + 0.05, 0.99], [w + s * 0.12, v + 0.12, 0.8], [w + s * 0.11, v + 0.11, 1.41]], 0.006));
      if (abre) { // shower door de corredera: un paño fijo y una hoja que corre por delante
        const f = F - 0.03, m = L / 2, alto = 1.95;
        l.push(caja(0, f - 0.004, 0.055, m + 0.04, f + 0.004, alto, M.cristal, false), caja(m - 0.04, f + 0.016, 0.06, L - 0.02, f + 0.024, alto, M.cristal, false), caja(0, f - 0.014, alto, L, f + 0.03, alto + 0.04, M.cromo), caja(0, f - 0.014, 0.05, L, f + 0.03, 0.062, M.cromo),
          ...[0, L - 0.02].map((p) => caja(p, f - 0.014, 0.05, p + 0.02, f + 0.03, alto, M.cromo)), ...[m + 0.036, m - 0.044].map((p, i) => caja(p, f + (i ? 0.012 : -0.008), 0.06, p + 0.008, f + (i ? 0.028 : 0.008), alto, M.cromo)), cil(m + 0.05, f + 0.045, 0.95, 1.25, 0.008, M.cromo));
      }
    },
    lavadora(L, F, l, { q }) {
      l.push(alza(rect(0, 0, L, F - 0.01, 0.02), 0.02, 0.85, M.loza, [], 0.006), caja(0.03, F - 0.012, 0.735, L - 0.03, F - 0.004, 0.82, M.interiorMueble));
      const aro = (r0, g, mat, z = 0.42) => { const x = malla(new THREE.CylinderGeometry(r0, r0, g, 48), mat); x.rotation.x = Math.PI / 2; x.position.set(L / 2, z, F - 0.012 + g / 2); return x; };
      l.push(aro(0.215, 0.018, M.cromo), aro(0.175, 0.026, M.oscuro)); const p = aro(0.026, 0.03, M.cromo, 0.778); p.position.x = q.nombre === 'S' ? L - 0.1 : 0.1; l.push(p);
    },
    torre(L, F, l) { // la secadora va sobre la lavadora
      const arriba = []; HACE.lavadora(L, F, l, { q: { nombre: 'L' } }); HACE.lavadora(L, F, arriba, { q: { nombre: 'S' } });
      for (const x of arriba) { x.position.y += 0.87; l.push(x); }
    },
    lavamanos(L, F, l, { zona }) { // chico y colgado del muro, sin mueble
      const h = rect(0.05, 0.075, L - 0.05, F - 0.035, 0.05);
      l.push(alza(rect(0, 0, L, F, 0.04), 0.71, 0.85, M.loza, [h], 0.008), alza(h, 0.72, 0.735, M.loza), cil(L / 2, F / 2, 0.735, 0.739, 0.018, M.cromo), cil(L / 2, 0.09, 0.42, 0.71, 0.018, M.cromo), ...grifo(L / 2, 0.045, 0.85));
      const w = L - 0.02, x = espejo(w, 0.8, zona); x.position.set(L / 2, 1.5, 0.004);
      l.push(x, caja(0.0, -0.02, 1.09, L, 0, 1.91, M.marco));
    },
    congelador: (L, F, l, { q }) => {
      if (q.bajo) { l.push(caja(0, F - 0.03, 0.06, L, F, 0.85, M.loza), caja(0.1, F, 0.77, L - 0.1, F + 0.02, 0.784, M.cromo)); return; }
      l.push(caja(0, 0, 0.03, L, F - 0.05, 1.75, M.loza), caja(0, F - 0.045, 0.06, L, F, 1.75, M.loza), caja(0.04, F, 0.7, 0.055, F + 0.03, 1.25, M.cromo));
    },
    lavavajillas: (L, F, l) => { l.push(caja(0, F - 0.03, 0.1, L, F, 0.85, M.acero), caja(0.08, F, 0.77, L - 0.08, F + 0.02, 0.784, M.cromo)); }, // bajo el mesón
    refrigerador: (L, F, l) => { l.push(caja(0, 0, 0.03, L, F - 0.05, 1.8, M.marco), ...[[0, 0.06, L, 0.66], [0, 0.668, L / 2 - 0.003, 1.8], [L / 2 + 0.003, 0.668, L, 1.8]].map(([u0, z0, u1, z1]) => caja(u0, F - 0.047, z0, u1, F, z1, M.acero)), ...[L / 2 - 0.045, L / 2 + 0.031].map((u) => caja(u, F, 0.85, u + 0.014, F + 0.03, 1.45, M.marco)), caja(0.12, F, 0.6, L - 0.12, F + 0.03, 0.614, M.marco)); },
    calefont(L, F, l, { q, aLocal }) { // blanco, con su visor, y el tubo que sube y sale por el muro del cerro
      const [x, y] = q.ducto.en, k = 0.05, z = q.ducto.alto, [u, v] = aLocal([x, y, x, y]), fin = u + 0.25, largo = L / 2 - fin; // lo de afuera lo pone `piezasAfuera`
      l.push(alza(rect(0, 0, L, F, 0.03), q.base, q.alto, M.loza, [], 0.008), caja(L / 2 - 0.05, F, q.base + 0.14, L / 2 + 0.05, F + 0.003, q.base + 0.18, M.oscuro), cil(L / 2, v, q.alto, z + k, k, M.loza));
      const t = malla(new THREE.CylinderGeometry(k, k, largo, 24), M.loza); t.rotation.z = Math.PI / 2; t.position.set((L / 2 + fin) / 2, z, v); l.push(t);
      for (const du of [-0.09, -0.03, 0.03, 0.09]) l.push(cil(L / 2 + du, 0.035, q.base - 0.22, q.base, 0.008, M.cromo)); // agua y gas
    },
    bodega(L, F, l, { q }) { l.push(caja(0, 0, 0.08, L, F - 0.02, q.alto - 0.03, M.canto), caja(0.05, 0.05, 0, L - 0.05, F - 0.08, 0.08, M.marco), caja(-0.02, 0, q.alto - 0.03, L + 0.02, F + 0.03, q.alto, M.marco)); frentes(l, 0, L, F, 0.09, q.alto - 0.04, 3, 'alto', M.divisor); },
    aereo(L, F, l, { q }) { // colgado: misma madera de abajo, y el tirador en el borde de abajo
      const n = Math.max(1, Math.round(L / 0.5)), w = L / n; l.push(caja(0, 0, q.base, L, F - 0.02, q.alto, M.interiorMueble)); frentes(l, 0, L, F, q.base, q.alto, n);
      for (let i = 0; i < n; i++) l.push(caja((i + 0.5) * w - 0.08, F, q.base + 0.033, (i + 0.5) * w + 0.08, F + 0.02, q.base + 0.045, M.marco));
    },
    meson(L, F, l, { m, q, aLocal }) {
      const pila = m.muebles.filter((x) => x.tipo === 'lavaplatos' && dentro(x, q)).map((x) => aLocal(x.rect)), fuego = m.muebles.find((x) => x.tipo === 'encimera' && dentro(x, q)), hoyos = () => pila.map(([a, b, c, d]) => rect(a + 0.03, b + 0.03, c - 0.03, d - 0.03, 0.03));
      l.push(caja(0, 0, 0.1, L, F - 0.05, 0.66, M.interiorMueble), alza(rect(0, 0, L, F - 0.05, 0), 0.66, 0.86, M.interiorMueble, hoyos()), caja(0, 0, 0, L, F - 0.08, 0.1, M.marco), caja(0, F - 0.05, 0.1, L, F - 0.042, 0.85, M.marco));
      // En la esquina de una cocina en L no hay puertas: ahí tapa el otro mesón.
      const h = fuego && aLocal(fuego.rect), tapado = corrido(q, m).slice(1).map((x) => aLocal(x.rect)).filter(([, v0, , v1]) => v0 < F + 0.02 && v1 > F + 0.02), libre = tapado.reduce(([a, b], [e, , g]) => (e <= a + 0.02 ? [Math.max(a, g), b] : g >= b - 0.02 ? [a, Math.min(b, e)] : [a, b]), [0, L]);
      const pe = q.pellet && aLocal([q.pellet.de, q.rect[1], q.pellet.a, q.rect[3]]); // el pellet lleva sus propias puertas
      const lv = m.muebles.filter((x) => x.tipo === 'lavavajillas' && dentro(x, q)).map((x) => aLocal(x.rect)); // ahí va su puerta, no la del mueble
      const corta = (h ? [[libre[0], h[0]], [h[2], libre[1]]] : pe ? [[libre[0], pe[0]], [pe[0], pe[2]], [pe[2], libre[1]]] : [libre]).flatMap(([a, b]) => { const x = lv.find(([e, , g]) => e >= a && g <= b); return x ? [[a, x[0]], [x[2], b]] : [[a, b]]; });
      for (const [a, b] of corta) if (b - a > 0.1) frentes(l, a, b, F - 0.02, 0.1, 0.85, Math.max(1, Math.round((b - a) / 0.55)), 'filo');
      if (h) l.push(caja(h[0] + 0.1, F - 0.04, 0.12, h[2] - 0.1, F - 0.015, 0.7, M.oscuro), caja(h[0] + 0.1, F - 0.04, 0.705, h[2] - 0.1, F - 0.015, 0.845, M.acero), caja(h[0] + 0.16, F - 0.015, 0.63, h[2] - 0.16, F + 0.02, 0.645, M.cromo), caja(h[0], F - 0.04, 0.1, h[0] + 0.098, F - 0.02, 0.85, M.mueble), caja(h[2] - 0.098, F - 0.04, 0.1, h[2], F - 0.02, 0.85, M.mueble));
      l.push(alza(rect(0, 0, L, F, 0), 0.86, 0.9, M.piedra, hoyos(), 0.002));
    },
    isla(L, F, l) { l.push(caja(0.02, 0.02, 0.1, L - 0.02, F - 0.05, 0.86, M.mueble), caja(0.06, 0.06, 0, L - 0.06, F - 0.09, 0.1, M.marco), caja(0.02, F - 0.05, 0.1, L - 0.02, F - 0.042, 0.85, M.marco)); frentes(l, 0.02, L - 0.02, F - 0.02, 0.1, 0.85, Math.round(L / 0.55), 'filo'); l.push(alza(rect(0, 0, L, F, 0.004), 0.86, 0.9, M.piedra, [], 0.002)); },
    lavaplatos(L, F, l) {
      const b = [0.04, 0.06, L - 0.04, F - 0.04];
      l.push(alza(rect(0, 0, L, F, 0.03), 0.9, 0.906, M.acero, [rect(...b, 0.05)]), alza(rect(b[0] - 0.006, b[1] - 0.006, b[2] + 0.006, b[3] + 0.006, 0.055), 0.72, 0.904, M.acero, [rect(...b, 0.05)]), alza(rect(...b, 0.05), 0.71, 0.722, M.acero), cil(L / 2, F / 2, 0.722, 0.727, 0.04, M.cromo), ...grifo(L / 2, 0.03, 0.906, 0.2, 0.32));
    },
    encimera(L, F, l, { m, q }) {
      l.push(alza(rect(0, 0, L, F, 0.012), 0.9, 0.908, M.oscuro));
      for (const [u, v, r] of [[0.27, 0.28, 0.09], [0.73, 0.28, 0.075], [0.27, 0.74, 0.075], [0.73, 0.74, 0.1]]) { const x = malla(new THREE.RingGeometry(r - 0.004, r, 48), M.acero, false); x.rotation.x = -Math.PI / 2; x.position.set(u * L, 0.909, v * F); l.push(x); }
      // Campana de acero al muro, con su ducto hasta el cielo.
      const s = holguras(q, recintoDe(q, m).rect)[espaldaDe(q, m)], w = 0.6, u = L / 2, techo = m.cieloRaso ? altoCieloRaso(m, q.rect[1] - s) : m.alturas.cielo;
      l.push(caja(u - w / 2, -s, 1.58, u + w / 2, -s + 0.48, 1.65, M.acero), caja(u - 0.13, -s, 1.65, u + 0.13, -s + 0.26, techo + 0.02, M.acero));
    },
  };
  HACE.despensa = HACE.closet;
  HACE.velador = (L, F, l) => { l.push(caja(0, 0, 0.12, L, F - 0.022, 0.5, M.mueble), ...[[0.02, 0.02], [L - 0.05, 0.02], [0.02, F - 0.06], [L - 0.05, F - 0.06]].map(([u, v]) => caja(u, v, 0, u + 0.03, v + 0.03, 0.12, M.marco))); frentes(l, 0, L, F, 0.14, 0.48, 1, 'filo'); };
  // Mueble para llegar: cubierta donde dejar las llaves, un cajón y, abajo, lugar para zapatos.
  HACE.recibidor = (L, F, l) => {
    l.push(caja(0, 0, 0.83, L, F, 0.86, M.mueble), caja(0, 0, 0, 0.03, F - 0.01, 0.83, M.mueble), caja(L - 0.03, 0, 0, L, F - 0.01, 0.83, M.mueble), caja(0.03, 0, 0.64, L - 0.03, F - 0.03, 0.83, M.interiorMueble), caja(0.03, 0.01, 0.34, L - 0.03, F - 0.03, 0.36, M.mueble), caja(0.03, 0.01, 0.08, L - 0.03, F - 0.03, 0.1, M.mueble));
    frentes(l, 0.03, L - 0.03, F - 0.008, 0.65, 0.825, 1, 'filo');
    l.push(alza(rect(0.12, 0.09, 0.4, 0.26, 0.03), 0.86, 0.885, M.marco, [rect(0.13, 0.1, 0.39, 0.25, 0.025)]), alza(rect(0.12, 0.09, 0.4, 0.26, 0.03), 0.86, 0.866, M.marco), cil(0.22, 0.17, 0.866, 0.872, 0.018, M.cromo), caja(0.235, 0.165, 0.866, 0.3, 0.175, 0.871, M.cromo));
  };
  // Repisa baja y abierta para juguetes, con cajones de tela en la fila de abajo y libros y cosas sueltas arriba.
  HACE.juguetero = (L, F, l) => {
    const n = Math.max(2, Math.round(L / 0.42)), w = (L - 0.025) / n;
    l.push(caja(0, 0, 0.725, L, F, 0.75, M.mueble), caja(0, 0, 0.05, L, F, 0.075, M.mueble), caja(0, 0, 0.39, L, F, 0.41, M.mueble), caja(0, 0, 0.05, L, 0.012, 0.73, M.interiorMueble));
    for (let i = 0; i <= n; i++) l.push(caja(i * w, 0, 0, i * w + 0.025, F, 0.73, M.mueble));
    for (let i = 0; i < n; i++) {
      const u = i * w + 0.045, v = (i + 1) * w - 0.02;
      l.push(caja(u, 0.03, 0.078, v, F - 0.02, 0.33, i % 2 ? M.tapiz : M.textil));
      if (i % 2) l.push(caja(u + 0.03, 0.06, 0.41, u + 0.17, F - 0.1, 0.53, M.textil)); else for (let k = 0; k < 5; k++) l.push(caja(u + k * 0.034, 0.05, 0.41, u + k * 0.034 + 0.028, F - 0.08 - (k % 3) * 0.02, 0.6 + (k * 7 % 4) * 0.02, [M.tapiz, M.textil, M.mueble][k % 3]));
    }
  };
  // Dos tablas con colgadores: la de arriba para los grandes y la de abajo para Alicia. Las prendas son de referencia.
  HACE.perchero = (L, F, l) => {
    for (const [z, cada] of [[1.62, 0.16], [1.06, 0.2]]) {
      l.push(caja(0, 0, z, L, 0.022, z + 0.12, M.mueble));
      const n = Math.floor((L - 0.12) / cada), u0 = (L - (n - 1) * cada) / 2;
      for (let i = 0; i < n; i++) { const p = malla(new THREE.CylinderGeometry(0.011, 0.011, 0.075, 16), M.marco); p.rotation.x = Math.PI / 2 - 0.2; p.position.set(u0 + i * cada, z + 0.065, 0.055); l.push(p); }
    }
    for (const [u, w, z0, z1, mat] of [[0.05, 0.3, 0.72, 1.66, M.tapiz], [L - 0.36, 0.3, 1.24, 1.66, M.textil]]) l.push(alza(rect(u, 0.024, u + w, 0.1, 0.035), z0, z1, mat, [], 0.012));
  };

  // Piano de muro, de frente: la caja atrás, el teclado de 88 teclas hacia uno y los tres pedales.
  const deUna = (formas, z0, z1, mat) => { const x = malla(new THREE.ExtrudeGeometry(formas.map((f) => new THREE.Shape(f.getPoints(2))), { depth: z1 - z0, bevelEnabled: false }), mat); x.rotation.x = Math.PI / 2; x.position.y = z1; return x; };
  HACE.piano = (L, F, l) => {
    const W = M.hoja, e = 0.045, t = 0.14, w = (L - 2 * t) / 52, v1 = F - 0.05, blancas = Array.from({ length: 52 }, (_, i) => i);
    for (const u of [0, L - e]) l.push(caja(u, 0, 0, u + e, 0.36, 1.195, W), caja(u, 0.36, 0.56, u + e, F, 0.75, W), caja(u, 0.36, 0, u + e, F - 0.02, 0.05, W), caja(u, F - 0.08, 0.05, u + e, F - 0.03, 0.56, W));
    l.push(caja(e, 0, 0.75, L - e, 0.32, 1.195, W), caja(e, 0, 0.05, L - e, 0.33, 0.56, W), caja(e, 0, 0, L - e, 0.3, 0.05, M.marco), alza(rect(0, 0, L, 0.385, 0.01), 1.195, 1.22, W, [], 0.004));
    l.push(caja(e, 0.3, 0.56, L - e, F - 0.02, 0.64, W), caja(e, v1, 0.64, L - e, F - 0.02, 0.672, W), caja(e, 0.3, 0.64, L - e, 0.4, 0.75, W), ...[[e, t], [L - t, L - e]].map(([a, b]) => caja(a, 0.4, 0.64, b, v1, 0.69, W)), caja(t, 0.4, 0.64, L - t, v1, 0.66, M.marco));
    l.push(deUna(blancas.map((i) => rect(t + i * w + 0.0007, 0.4, t + (i + 1) * w - 0.0007, v1, 0.001)), 0.66, 0.68, M.loza), deUna(blancas.filter((i) => i < 51 && 'ACDFG'.includes('ABCDEFG'[i % 7])).map((i) => rect(t + (i + 1) * w - 0.0055, 0.4, t + (i + 1) * w + 0.0055, v1 - 0.055, 0.001)), 0.68, 0.692, M.marco));
    l.push(caja(L / 2 - 0.38, 0.32, 0.8, L / 2 + 0.38, 0.352, 0.812, W), caja(L / 2 - 0.38, 0.32, 0.812, L / 2 + 0.38, 0.33, 1.06, W), ...[-0.225, 0.005].map((u) => caja(L / 2 + u, 0.33, 0.812, L / 2 + u + 0.22, 0.333, 1.11, M.loza))); // atril con una partitura
    for (const u of [-0.09, 0, 0.09]) l.push(alza(rect(L / 2 + u - 0.012, 0.32, L / 2 + u + 0.012, 0.43, 0.012), 0.035, 0.045, M.cromo));
  };
  HACE.banqueta = (L, F, l) => { l.push(alza(rect(0, 0, L, F, 0.02), 0.43, 0.5, M.marco, [], 0.012), caja(0.01, 0.01, 0.37, L - 0.01, F - 0.01, 0.43, M.hoja), ...[[0.01, 0.01], [L - 0.055, 0.01], [0.01, F - 0.055], [L - 0.055, F - 0.055]].map(([u, v]) => caja(u, v, 0, u + 0.045, v + 0.045, 0.37, M.hoja))); };
  // Estantería abierta con libros: cinco niveles entre `base` y `alto`. Los libros son de referencia.
  HACE.estanteria = (L, F, l, { q }) => {
    const e = 0.02, n = 5, h = (q.alto - q.base - e) / n, W = M.mueble, TAPAS = [M.tapiz, M.hoja, M.textil, M.marco, M.cerco, M.loza]; let k = Math.round(q.rect[0] * 10);
    const azar = () => { k = (k * 73 + 41) % 997; return k / 997; };
    for (const u of [0, L - e]) l.push(caja(u, 0, q.base, u + e, F, q.alto, W));
    for (let i = 0; i <= n; i++) l.push(caja(e, 0, q.base + i * h, L - e, F, q.base + i * h + e, W));
    l.push(caja(e, 0, q.base, L - e, 0.008, q.alto, W));
    for (let i = 0; i < n; i++) {
      const z = q.base + i * h + e, fin = L - e - (i % 2 ? 0.11 : 0.015); let u = e + 0.004;
      while (u < fin - 0.02) { const w = Math.min(0.018 + azar() * 0.026, fin - u), alto = (h - e) * (0.68 + azar() * 0.24); l.push(caja(u, 0.04, z, u + w - 0.0015, 0.17 + azar() * 0.05, z + alto, TAPAS[Math.floor(azar() * TAPAS.length)])); u += w; }
      if (i % 2) for (let j = 0; j < 3; j++) l.push(caja(L - e - 0.1, 0.05 + j * 0.005, z + j * 0.028, L - e - 0.006, 0.22 - j * 0.012, z + j * 0.028 + 0.026, TAPAS[(i + j * 2) % TAPAS.length])); // unos pocos acostados
    }
  };
  // Guitarra acústica en su atril, apenas echada hacia atrás.
  HACE.guitarra = (L, F, l) => {
    const g = new THREE.Group(), s = new THREE.Shape(), medio = [[0.12, 0, 0.185, 0.06, 0.185, 0.14], [0.185, 0.21, 0.1175, 0.23, 0.1175, 0.295], [0.1175, 0.34, 0.14, 0.35, 0.14, 0.4], [0.14, 0.46, 0.09, 0.49, 0, 0.49]];
    s.moveTo(0, 0); let p = [0, 0]; for (const k of medio) { s.bezierCurveTo(...k); } for (const k of [...medio].reverse()) { const i = medio.indexOf(k); p = i ? medio[i - 1].slice(4) : [0, 0]; s.bezierCurveTo(-k[2], k[3], -k[0], k[1], -p[0], p[1]); }
    const plancha = (v0, v1, mat, k = 1) => { const x = malla(new THREE.ExtrudeGeometry(s, { depth: v1 - v0, bevelEnabled: false, curveSegments: 20 }), mat); x.scale.set(k, k, 1); x.position.set(0, (1 - k) * 0.24, v0); return x; }, disco = (z, r, v, mat) => { const x = malla(new THREE.CylinderGeometry(r, r, 0.002, 40), mat); x.rotation.x = Math.PI / 2; x.position.set(0, z, v); return x; };
    g.add(plancha(0, 0.092, M.hoja), plancha(0.092, 0.095, M.mueble, 0.985), disco(0.33, 0.054, 0.0955, M.hoja), disco(0.33, 0.044, 0.0965, M.marco), caja(-0.085, 0.095, 0.125, 0.085, 0.104, 0.15, M.hoja), caja(-0.027, 0.07, 0.38, 0.027, 0.1, 0.82, M.hoja), caja(-0.027, 0.1, 0.375, 0.027, 0.105, 0.82, M.marco), caja(-0.036, 0.075, 0.82, 0.036, 0.095, 1, M.hoja));
    for (const z of [0.86, 0.905, 0.95]) for (const u of [-0.054, 0.036]) g.add(caja(u, 0.08, z, u + 0.018, 0.09, z + 0.014, M.loza));
    for (let i = 0; i < 6; i++) g.add(caja(-0.0215 + i * 0.0086 - 0.0005, 0.1065, 0.14, -0.0215 + i * 0.0086 + 0.0005, 0.1075, 0.83, M.acero));
    g.position.set(L / 2, 0.13, 0.16); g.rotation.x = -0.14; l.push(g);
    const c = L / 2; l.push(cano([[c, 0.02, 0.01], [c, 0.09, 0.5]], 0.008, M.marco), ...[-1, 1].flatMap((k) => [cano([[c + k * 0.15, F - 0.03, 0.01], [c + k * 0.1, 0.17, 0.12], [c, 0.09, 0.5]], 0.008, M.marco), cano([[c + k * 0.1, 0.15, 0.12], [c + k * 0.1, 0.3, 0.115], [c + k * 0.1, 0.31, 0.15]], 0.008, M.marco)]));
  };

  return function enser(q, m) {
    const hace = m.interior && HACE[q.tipo]; if (!hace) return null;
    const lado = q.tipo === 'isla' ? 'S' : ['lavaplatos', 'encimera'].includes(q.tipo) ? espaldaDe(m.muebles.find((x) => x.tipo === 'meson' && dentro(q, x)) ?? q, m) : espaldaDe(q, m);
    // Todo se arma mirando el mueble de frente: `u` a la derecha, `v` desde el muro hacia uno.
    const [a, b, c, d] = q.rect, enX = lado === 'N' || lado === 'S', g = new THREE.Group(), l = [], r = recintoDe(q, m)?.rect ?? q.rect, h = holguras(q, r);
    const [x, y] = { N: [a, b], S: [c, d], O: [a, d], E: [c, b] }[lado], aLocal = ([e, f, i, j]) => ({ N: [e - x, f - y, i - x, j - y], S: [x - i, y - j, x - e, y - f], O: [y - j, e - x, y - f, i - x], E: [f - y, x - i, j - y, x - e] })[lado];
    const junto = { N: { izq: h.O, der: h.E }, S: { izq: h.E, der: h.O }, O: { izq: h.S, der: h.N }, E: { izq: h.N, der: h.S } }[lado];
    hace(enX ? c - a : d - b, enX ? d - b : c - a, l, { m, q, aLocal, junto, zona: r, abre: !!q.puerta, alto: Math.max(...cajas(q).map((k) => k.z1)) });
    g.position.set(x, 0.004 + (q.piso ?? 0), y); g.rotation.y = { N: 0, S: Math.PI, O: Math.PI / 2, E: -Math.PI / 2 }[lado];
    g.add(...l); return g;
  };
}
