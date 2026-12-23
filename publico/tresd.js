// La misma casa en 3D. Ejes: X = x del plano, Y = altura, Z = y del plano.
import * as THREE from 'three';
import { tramo, altoMuro, altoVano, altoTecho, altoCieloRaso, vigaOculta, altoAutos, techosCostado, paneles, partesQuincho, altoPatio, perfiles, altoTerreno, techos, cajas } from './geometria.js';
import { OJOS, solidos, puertas, mover, librar, nivel, bajoTecho, destino, bajada, mirarAbierto, esRueda } from './paseo.js';

const PIEL = 0.03; // tablas por fuera, blanco por dentro

function tablas(base, junta, paso = 0.18) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 64, 64);
  g.fillStyle = junta; g.fillRect(0, 0, 4, 64);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / paso, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const mate = (color, mas = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...mas });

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

/** Paradas de una versión: `miradas` del modelo cambia las que ya existen o suma otras; `tras` dice detrás de cuál van. */
export function paradas(m) {
  const l = MIRADAS.map((q) => ({ ...q, ...m?.miradas?.find((x) => x.id === q.id) }));
  for (const q of m?.miradas ?? []) if (q.tras) {
    const i = l.findIndex((x) => x.id === q.id), [p] = i < 0 ? [q] : l.splice(i, 1);
    l.splice(l.findIndex((x) => x.id === q.tras) + 1, 0, p);
  }
  return l;
}

/** Monta el 3D en `el`. Avisa cuando alguien camina (`alCaminar`), cuando mira a otro lado (`alMirar`) y dónde está (`alPintar`). */
export function montar(el, { alCaminar, alMirar, alPintar }) {
  const r = new THREE.WebGLRenderer({ antialias: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.shadowMap.enabled = true;
  r.shadowMap.autoUpdate = false; // el sol no se mueve: las sombras se calculan al cambiar la casa y no en cada cuadro
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.15;
  el.append(r.domElement);
  const nota = document.createElement('p');
  nota.className = 'nota-3d';
  nota.textContent = 'Cerro, árboles y luz aproximados';
  nota.title = 'El cerro sube 24 m en 100 m, como la parcela 32 en el plano de venta, hasta ubicar la casa';
  el.append(nota);

  const escena = new THREE.Scene();
  escena.background = new THREE.Color('#eef3f4');
  escena.fog = new THREE.Fog('#eef3f4', 60, 170);
  escena.add(new THREE.HemisphereLight('#ffffff', '#e4e1d8', 2.0));
  const sol = new THREE.DirectionalLight('#fff1dc', 2.4);
  sol.position.set(26, 24, 26); sol.target.position.set(12.5, 0, 5);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -24, right: 24, top: 22, bottom: -22, near: 5, far: 80 });
  sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03;
  escena.add(sol, sol.target);

  const camara = new THREE.PerspectiveCamera(50, 1, 0.05, 320);
  const pintar = () => { r.render(escena, camara); alPintar(e); };

  const M = {
    tabla: mate('#ffffff', { map: tablas('#dcc49d', '#a98a5e') }), zinc: mate('#ffffff', { map: tablas('#3b4346', '#22282a', 0.2), roughness: 0.55, metalness: 0.25 }), blanco: mate('#f7f5f0'), cubierta: mate('#55625f', { side: THREE.DoubleSide }),
    piso: mate('#e9e2d3'), galeria: mate('#d9b98a'), humedo: mate('#d5e0e0'), losa: mate('#c9c7bf'), suelo: mate('#a9b394'), ladera: mate('#8f9c74', { side: THREE.DoubleSide }), curva: new THREE.LineBasicMaterial({ color: '#5d6a48', transparent: true, opacity: 0.55 }), patio: mate('#dcd8c8'), terraza: mate('#d9cfba'), jardin: mate('#9db083'), mata: mate('#6f8a5a', { flatShading: true }), acceso: mate('#cfcabb'), autos: mate('#c3c0b6'),
    agua: mate('#4f9fb0', { transparent: true, opacity: 0.78, roughness: 0.12 }), vaso: mate('#d5e6e6'), bloque: mate('#b4b2a9'), panel: mate('#1d2c40', { roughness: 0.25, metalness: 0.3 }), marco: mate('#3c4644'), puerta: mate('#b98a55'), vidrio: mate('#bfdbe0', { transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false }), traslucido: mate('#e8f1f2', { transparent: true, opacity: 0.8, depthWrite: false }),
    madera: mate('#cda673'), textil: mate('#f2efe8'), tapiz: mate('#8fa39a'), piedra: mate('#8b908c'), loza: mate('#ffffff', { roughness: 0.4 }), oscuro: mate('#23302d'), auto: mate('#aab3b5', { roughness: 0.4 }), autoVidrio: mate('#4a5a5e', { roughness: 0.2 }),
    canto: mate('#a87d52'), divisor: mate('#ffffff', { map: tablas('#bb8d60', '#80592f', 0.14) }), foco: new THREE.MeshBasicMaterial({ color: '#fff4d8' }),
    tronco: mate('#6d5a48'), copa: mate('#5f7a5a'),
  };
  let casa = null, techo = null, modelo = null, lista = MIRADAS, mirada = 'llegada', conTecho = true;
  let fijos = [], hojas = []; // lo que frena el paso y las hojas de puerta que se abren al acercarse

  /* ---------- Moverse ----------
     A pie se camina a la altura de los ojos; desde el aire se gira alrededor de la casa.
     `giro` se mide en la planta (0 hacia los autos, 90° hacia el frente) e `inclina` es hacia arriba. */
  const e = { aire: false, x: 0, y: 0, z: OJOS, giro: 0, inclina: 0, fov: 50, centro: [0, 0, 0], lejos: 0 };
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, entre = (v, a, b) => Math.min(b, Math.max(a, v));
  const teclas = new Set();
  let viaje = null, empuje = 0, caminado = false, cuadro = 0, antes = 0;

  /** Lente vertical que deja ver al menos `ancho` grados de lado a lado, también en un teléfono parado. */
  const abrirLente = (fov, ancho) => { const g = Math.PI / 360; return Math.min(100, Math.max(fov, Math.atan(Math.tan(ancho * g) / camara.aspect) / g)); };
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
  function irA(p, { deUna = false, giro } = {}) {
    const [x, y] = librar(fijos, p), a = { x, y, z: nivel(modelo, x, y) + OJOS, inclina: entre(e.inclina, -0.12, 0.08), giro: e.giro, fov: lente(x, y) };
    if (deUna || e.aire || giro !== undefined) { a.giro = mirarAbierto(fijos, [x, y], giro ?? e.giro); a.inclina = -0.04; }
    a.giro = e.giro + Math.atan2(Math.sin(a.giro - e.giro), Math.cos(a.giro - e.giro));
    const largo = Math.hypot(x - e.x, y - e.y, a.z - e.z);
    empuje = 0; teclas.clear(); e.aire = false; caminar();
    if (deUna || calmo) { viaje = null; Object.assign(e, a); abrir(0); mirar(); pintar(); } else { viaje = { t: 0, dura: entre(largo / 7, 0.45, 1.6), de: { ...e }, a }; pedir(); }
  }
  const lente = (x, y) => abrirLente(bajoTecho(modelo, x, y) ? 74 : 62, 52);

  /** Abre la puerta más cercana y cierra las demás. Devuelve si alguna se está moviendo. */
  function abrir(dt) {
    let cerca = null, d = 1.5, mueve = false;
    if (caminado && !e.aire) for (const h of hojas) { const k = Math.hypot(e.x - h.centro[0], e.y - h.centro[1]); if (k < d) { d = k; cerca = h; } }
    for (const h of hojas) {
      const meta = h === cerca ? h.abierta : 0, falta = meta - h.eje.rotation.y;
      if (Math.abs(falta) < 0.004 || !dt) h.eje.rotation.y = meta; else { h.eje.rotation.y += falta * (1 - Math.exp(-dt * 8)); mueve = true; }
    }
    return mueve;
  }

  function paso(ahora) {
    const dt = antes ? Math.min(0.25, (ahora - antes) / 1000) : 1 / 60;
    cuadro = 0; antes = ahora;
    let sigue = false;
    if (viaje) {
      const { de, a } = viaje, u = Math.min(1, (viaje.t += dt / viaje.dura)), k = u * u * (3 - 2 * u);
      for (const q of ['x', 'y', 'z', 'giro', 'inclina', 'fov']) e[q] = de[q] + (a[q] - de[q]) * k;
      if (u === 1) viaje = null; else sigue = true;
    } else {
      const va = (...l) => l.some((t) => teclas.has(t)), avance = va('ArrowUp', 'KeyW') - va('ArrowDown', 'KeyS'), lado = va('KeyD') - va('KeyA'), giro = va('ArrowRight') - va('ArrowLeft');
      if (giro) e.giro += giro * dt * (e.aire ? -0.9 : 1.35);
      if (e.aire) { if (avance) e.lejos = entre(e.lejos * Math.exp(-avance * dt), 9, 130); if (lado) e.giro -= lado * dt * 0.9; }
      else if (avance || lado || Math.abs(empuje) > 0.003) {
        const v = (bajoTecho(modelo, e.x, e.y) ? 2.4 : 4.5) * dt, m = empuje * (1 - Math.exp(-dt * 9)), f = avance * v + m, l = lado * v;
        empuje -= m;
        [e.x, e.y] = mover(fijos, [e.x, e.y], Math.cos(e.giro) * f - Math.sin(e.giro) * l, Math.sin(e.giro) * f + Math.cos(e.giro) * l);
        sigue = true;
      }
      if (avance || lado || giro) sigue = true;
      if (caminado && !e.aire) {
        // El piso y el lente se acomodan de a poco al pasar de afuera a adentro.
        const k = 1 - Math.exp(-dt * 7), z = nivel(modelo, e.x, e.y) + OJOS, f = lente(e.x, e.y);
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
  aro.rotation.x = -Math.PI / 2; aro.visible = false; escena.add(aro);
  function apuntar(ev) {
    if (!casa) return null;
    const { left, top, width, height } = r.domElement.getBoundingClientRect();
    rayo.setFromCamera(new THREE.Vector2(((ev.clientX - left) / width) * 2 - 1, 1 - ((ev.clientY - top) / height) * 2), camara);
    const [t] = rayo.intersectObjects(casa.children.filter((o) => o.visible), true);
    if (!t) return null;
    const p = [t.point.x, t.point.z, t.point.y];
    return (e.aire ? bajada : destino)(modelo, fijos, [e.x, e.y], p);
  }

  const lienzo = r.domElement, dedos = new Map();
  let arrastre = 0, separa = 0, encima = null, ultimaRueda = 0, rueda = false;
  lienzo.style.touchAction = 'none';
  const porPunto = () => (e.aire ? 0.005 : (e.fov * Math.PI) / 180 / lienzo.clientHeight * 1.15);
  const sinAro = () => { encima = null; if (aro.visible) { aro.visible = false; pedir(); } };
  lienzo.addEventListener('pointerdown', (ev) => { if (ev.button) return; document.activeElement?.blur(); if (!dedos.size) arrastre = 0; dedos.set(ev.pointerId, ev); lienzo.setPointerCapture(ev.pointerId); separa = 0; });
  lienzo.addEventListener('pointermove', (ev) => {
    const a = dedos.get(ev.pointerId);
    if (!a) { // sin apretar: el aro muestra dónde se va a llegar
      if (ev.pointerType !== 'mouse' || viaje) return;
      if (!encima) requestAnimationFrame(() => {
        if (!encima) return;
        const q = apuntar(encima), antesVisible = aro.visible; encima = null;
        lienzo.style.cursor = q ? 'pointer' : 'grab';
        aro.visible = !!q?.piso;
        if (aro.visible) { const [x, y] = q.en; aro.position.set(x, nivel(modelo, x, y) + 0.03, y); aro.scale.setScalar(entre(Math.hypot(x - e.x, y - e.y, e.z) / 5, 1, 7)); }
        if (aro.visible || antesVisible) pedir();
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
  for (const t of ['pointerup', 'pointercancel']) lienzo.addEventListener(t, (ev) => { dedos.delete(ev.pointerId); separa = 0; lienzo.style.cursor = 'grab'; });
  lienzo.addEventListener('pointerleave', sinAro);
  lienzo.addEventListener('click', (ev) => {
    if (arrastre > (ev.pointerType === 'touch' ? 12 : 5) || ev.detail > 1) return;
    const q = apuntar(ev);
    if (q) { sinAro(); irA(q.en, q); }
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
    if (el.hidden || !TECLAS.includes(ev.code) || ev.target.closest?.('input, textarea, select')) return;
    ev.preventDefault(); apretar(ev.code);
  });
  addEventListener('keyup', (ev) => teclas.delete(ev.code));
  addEventListener('blur', () => teclas.clear());

  const malla = (geo, mat, sombra = true) => { const x = new THREE.Mesh(geo, mat); x.castShadow = sombra; x.receiveShadow = true; return x; };
  const caja = (x0, y0, z0, x1, y1, z1, mat, sombra) => {
    const b = malla(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(z1 - z0), Math.abs(y1 - y0)), mat, sombra);
    b.position.set((x0 + x1) / 2, (z0 + z1) / 2, (y0 + y1) / 2);
    return b;
  };

  /** Lámina vertical del muro entre a0 y a1 (a través), con sus vanos y la cumbre siguiendo el techo. */
  function lamina(m, w, a0, a1, mat, recorte) {
    const t = tramo(w), ini = t.ini + recorte, fin = t.fin - recorte;
    const alto = (l) => altoMuro(m, w, t.h ? t.fijo : l);
    const z0 = w.base ?? 0;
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

  function vano(g, w, v) {
    const t = tramo(w), z0 = v.ante ?? 0;
    let en = g;
    const C = (l0, l1, a0, a1, b0, b1, mat, s) => en.add(t.h ? caja(l0, t.fijo + a0, b0, l1, t.fijo + a1, b1, mat, s) : caja(t.fijo + a0, l0, b0, t.fijo + a1, l1, b1, mat, s));
    if (v.tipo === 'ventana' && v.dintelA) {
      const e = 0.04, p = 0.03;
      g.add(placa(t, bordeVano(v, z0), -0.006, 0.006, M.vidrio, [], false), placa(t, bordeVano(v, z0), -p, p, M.marco, [bordeVano(v, z0, e)]));
      for (let i = 1; i < (v.hojas || 1); i++) { const l = v.de + ((v.a - v.de) * i) / v.hojas; C(l - e / 2, l + e / 2, -p, p, z0, altoVano(v, l) - e / 2, M.marco); }
    } else if (v.abre === 'proyectante') {
      // Marco fijo y una hoja colgada del borde de arriba, dibujada entreabierta hacia afuera.
      const e = 0.035, p = 0.03, marco = (l0, l1, b0, b1, q) => { C(l0, l1, -q, q, b0, b0 + e, M.marco); C(l0, l1, -q, q, b1 - e, b1, M.marco); C(l0, l0 + e, -q, q, b0, b1, M.marco); C(l1 - e, l1, -q, q, b0, b1, M.marco); };
      marco(v.de, v.a, z0, v.dintel, p);
      const eje = new THREE.Group(), afuera = w.ext === 'E' || w.ext === 'S' ? 1 : -1, b1 = v.dintel - e;
      en = new THREE.Group();
      marco(v.de + e, v.a - e, z0 + e, b1, 0.02); C(v.de + e, v.a - e, -0.006, 0.006, z0 + e, b1, M.vidrio, false);
      if (t.h) { eje.position.set(0, b1, t.fijo); en.position.set(0, -b1, -t.fijo); eje.rotation.x = -afuera * 0.2; } else { eje.position.set(t.fijo, b1, 0); en.position.set(-t.fijo, -b1, 0); eje.rotation.z = afuera * 0.2; }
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
    } else if (v.tipo === 'puerta') {
      // La hoja cuelga de su bisagra para poder abrirse al acercarse.
      const bis = v.bisagra === 'a' ? v.a : v.de, s = v.bisagra === 'a' ? -1 : 1, eje = new THREE.Group();
      en = new THREE.Group();
      C(v.de + 0.01, v.a - 0.01, -0.02, 0.02, 0.01, v.dintel, v.negra ? M.marco : M.puerta);
      const [x, y] = t.h ? [bis, t.fijo] : [t.fijo, bis];
      eje.position.set(x, 0, y); en.position.set(-x, 0, -y); eje.add(en); g.add(eje);
      // De «a lo largo del muro» a «hacia adentro», por el lado que dice la planta.
      const giro = v.giro ?? 1, cruz = t.h ? s * giro : -s * giro;
      hojas.push({ eje, abierta: -cruz * 1.45, centro: t.h ? [(v.de + v.a) / 2, t.fijo] : [t.fijo, (v.de + v.a) / 2] });
    }
    else if (v.tipo === 'corredera') { const c = v.cara * (t.esp / 2 + 0.03); C(v.guarda[0], v.guarda[1], c - 0.018, c + 0.018, 0.01, v.dintel + 0.05, M.puerta); }
  }

  /** Losa inclinada del techo sobre un rectángulo de la planta. */
  const losaTecho = (m, r) => inclinada(r, (y) => altoTecho(m, y), m.alturas.espesorTecho, M.cubierta);
  function inclinada([a, b, c, d], H, et, mat, sombra) {
    const s = new THREE.Shape([[b, H(b) - et], [d, H(d) - et], [d, H(d)], [b, H(b)]].map(([y, z]) => new THREE.Vector2(-y, z)));
    const x = malla(new THREE.ExtrudeGeometry(s, { depth: c - a, bevelEnabled: false }), mat, sombra);
    x.rotation.y = Math.PI / 2; x.position.x = a;
    return x;
  }

  /** Ladera detrás de la casa: malla que sigue el perfil del terreno. */
  function ladera(m) {
    const [x0, x1, fondo, n] = [-90, 115, 110, 60], v = [], ix = [];
    // Filas más juntas cerca de la casa, donde el terreno empieza a subir.
    for (let j = 0; j <= n; j++) {
      const y = -1.6 - fondo * (j / n) ** 2, h = altoTerreno(m, y) - m.alturas.losa;
      v.push(x0, h, y, x1, h, y);
      if (j) { const k = 2 * j; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(ix); g.computeVertexNormals();
    const cerro = malla(g, M.ladera, false), curvas = [];
    // Curvas de nivel cada 2 m, como en el plano de venta.
    for (let y = -1.6, h = 2; y > -1.6 - fondo; y -= 0.05) if (altoTerreno(m, y) >= h) { curvas.push(x0, h - m.alturas.losa + 0.04, y, x1, h - m.alturas.losa + 0.04, y); h += 2; }
    const c = new THREE.BufferGeometry();
    c.setAttribute('position', new THREE.Float32BufferAttribute(curvas, 3));
    cerro.add(new THREE.LineSegments(c, M.curva));
    return cerro;
  }

  /** Bloque que va de un rectángulo a otro más arriba: sirve para muros y para la campana, que se angosta. */
  function bloque({ r0, r1, z0, z1, mat }) {
    const v = [[r0, z0], [r1, z1]].flatMap(([[a, b, c, d], z]) => [[a, z, b], [c, z, b], [c, z, d], [a, z, d]]), caras = [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(caras.flatMap(([a, b, c, d]) => [a, b, c, a, c, d].flatMap((i) => v[i])), 3));
    g.computeVertexNormals();
    return malla(g, M[mat]);
  }

  function bosque(m) {
    // Árboles de referencia con posiciones fijas (sin azar) que suben por la ladera; más ralos hacia arriba.
    const g = new THREE.Group(), pos = [];
    for (let i = 0; i < 620; i++) {
      const u = (i * 0.618034) % 1, w = (i * 0.754878) % 1;
      pos.push([-55 + u * 136, -4 - 92 * w ** 1.2, 0.45 + ((i * 0.569840) % 1) * 0.45]);
    }
    // Con quincho, ninguna rama a menos de 5 m del ducto.
    if (m.quincho) { const [x, y] = m.quincho.ducto.en; pos.splice(0, pos.length, ...pos.filter(([a, b, e]) => Math.hypot(a - x, b - y) > 5 + 1.7 * e)); }
    const tronco = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.15, 5, 7), M.tronco, pos.length);
    const copa = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.7, 1), M.copa, pos.length);
    const k = new THREE.Matrix4();
    pos.forEach(([x, y, e], i) => {
      const z = altoTerreno(m, y) - m.alturas.losa;
      tronco.setMatrixAt(i, k.makeScale(e, e, e).setPosition(x, z + 2.4 * e, y));
      copa.setMatrixAt(i, k.makeScale(e, e * 1.35, e).setPosition(x, z + 5.7 * e, y));
    });
    tronco.castShadow = copa.castShadow = true;
    g.add(tronco, copa);
    return g;
  }

  function cargar(m) {
    if (casa) { escena.remove(casa); casa.traverse((o) => o.geometry?.dispose()); }
    modelo = m; casa = new THREE.Group(); techo = new THREE.Group();
    fijos = solidos(m); hojas = []; r.shadowMap.needsUpdate = true;
    const { losa, cielo } = m.alturas;
    let campo = new THREE.CircleGeometry(170, 64);
    if (m.piscina) {
      // El suelo se abre donde va la piscina, para que se vea el fondo bajo el agua.
      const { rect: [a, b, c, d], hondo: h, muro: g, borde: o, agua } = m.piscina, z = -losa, forma = new THREE.Shape().absarc(0, 0, 170, 0, Math.PI * 2);
      forma.holes.push(new THREE.Path([[a, b], [a, d], [c, d], [c, b]].map(([x, y]) => new THREE.Vector2(x - 12.5, 5 - y))));
      campo = new THREE.ShapeGeometry(forma, 32);
      const anillo = (k, z0, z1, mat) => casa.add(caja(a - k, b - k, z0, c + k, b, z1, mat), caja(a - k, d, z0, c + k, d + k, z1, mat), caja(a - k, b, z0, a, d, z1, mat), caja(c, b, z0, c + k, d, z1, mat));
      anillo(g, z - h, z - 0.01, M.vaso); anillo(o, z - 0.004, z + 0.03, M.terraza);
      casa.add(caja(a, b, z - h - g, c, d, z - h, M.vaso), caja(a, b, z - agua - 0.01, c, d, z - agua, M.agua, false));
    }
    const suelo = malla(campo, M.suelo, false);
    suelo.rotation.x = -Math.PI / 2; suelo.position.set(12.5, -losa - 0.005, 5);
    casa.add(suelo, ladera(m), bosque(m));
    for (const e of m.exterior) { const [a, b, c, d] = e.rect; casa.add(caja(a, b, -losa, c, d, e.tipo === 'jardin' ? -losa + 0.012 : -0.02, M[e.tipo], false)); }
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
    piso(m.cuerpos.map((c) => c.rect), M.piso, 0);
    for (const q of m.recintos) if (q.piso) piso(q.rects, M[q.piso], 0.004);
    const piel = m.revestimiento === 'zinc' ? M.zinc : M.tabla;
    for (const w of m.muros) {
      const e = w.esp / 2;
      if (!w.ext) casa.add(lamina(m, w, -e, e, M.blanco, 0));
      else {
        const alMenos = w.ext === 'N' || w.ext === 'O'; // la cara de afuera mira al lado negativo del eje
        casa.add(lamina(m, w, alMenos ? -e : e - PIEL, alMenos ? -e + PIEL : e, piel, 0.002), lamina(m, w, alMenos ? -e + PIEL : -e, alMenos ? e : e - PIEL, M.blanco, PIEL + 0.002));
      }
      w.vanos.forEach((v) => vano(casa, w, v));
    }
    for (const q of m.muebles) for (const c of cajas(q)) casa.add(caja(c.x0, c.y0, c.z0 + (q.tipo === 'auto' ? -0.02 : 0.004), c.x1, c.y1, c.z1, M[c.mat] || M.madera));
    if (m.quincho) for (const q of partesQuincho(m.quincho)) casa.add(bloque(q));
    if (m.divisor) { const { rect: [a, b, c, d], base, alto } = m.divisor; casa.add(placa({ h: false, fijo: (a + c) / 2 }, [[b, base], [d - 0.04, base], [d - 0.04, alto], [b, alto]], (a - c) / 2, (c - a) / 2, M.divisor), caja(a - 0.004, d - 0.04, base, c + 0.004, d, alto, M.canto)); } // el canto va liso
    for (const t of techos(m)) techo.add(losaTecho(m, t.rect));
    for (const t of techosCostado(m)) {
      const { rect: [a, b, c, d], espesor: g, pilares } = t, H = (x) => altoAutos(t, x);
      // Este techo cae en x: se dibuja de frente y se estira en y.
      const plano = (x0, y0, x1, y1, baja, et, mat, sombra) => {
        const x = malla(new THREE.ExtrudeGeometry(new THREE.Shape([[x0, H(x0) - baja - et], [x1, H(x1) - baja - et], [x1, H(x1) - baja], [x0, H(x0) - baja]].map((p) => new THREE.Vector2(...p))), { depth: y1 - y0, bevelEnabled: false }), mat, sombra);
        x.position.z = y0; techo.add(x);
      };
      if (!t.modulos) plano(a, b, c, d, 0, g, M.cubierta);
      else {
        const { perfil: [pa, pg], borde: [ba, bg] } = t, v = 0.02;
        plano(a, b, c, d, 0, v, M.vidrio, false);
        techo.add(caja(c - ba, b, H(c) - bg, c, d, Math.min(H(c), H(c - ba)) - v, M.marco));
        for (const y of perfiles(t, 'x')) plano(a, Math.max(b, y - pa / 2), c - ba, Math.min(d, y + pa / 2), v, pg - v, M.marco);
      }
      for (const [e, f, h, i] of pilares) techo.add(caja(e, f, -losa, h, i, H(h) - g, M.marco));
      for (const x of t.apoyos ?? []) techo.add(caja(x - t.borde[0] / 2, b, H(x) - t.perfil[1] - t.borde[1], x + t.borde[0] / 2, d, H(x) - t.perfil[1], M.marco));
      if (t.placa) plano(...t.placa, -0.012, 0.012, M.cubierta); // paño de plancha por donde pasa el ducto
      for (const p of paneles(t)) plano(...p, -t.paneles.sobre - t.paneles.espesor, t.paneles.espesor, M.panel);
    }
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
    else for (const r of m.recintos) for (const [a, b, c, d] of r.rects) techo.add(m.cieloInclinado.includes(r.id) ? inclinada([a - 0.01, b - 0.01, c + 0.01, d + 0.01], m.cieloRaso?.recintos.includes(r.id) ? (y) => altoCieloRaso(m, y) + 0.02 : bajo, 0.02, M.blanco) : caja(a, b, cielo, c, d, cielo + 0.02, M.blanco, false));
    if (m.vigas) for (const [x, y0, y1] of m.vigas.tramos.filter((v) => !vigaOculta(m, v))) techo.add(inclinada([x - m.vigas.ancho / 2, y0, x + m.vigas.ancho / 2, y1], (y) => bajo(y) - 0.01, m.vigas.alto, M.madera));
    // Focos embutidos: aro del color del marco y luz, a ras del cielo inclinado.
    for (const [x, y] of m.cieloRaso?.focos ?? []) for (const [r, h, mat] of [[0.065, 0.006, M.loza], [0.05, 0.01, M.foco]]) {
      const f = malla(new THREE.CylinderGeometry(r, r, h, 24), mat, false);
      f.position.set(x, altoCieloRaso(m, y) - h / 2, y); f.rotation.x = Math.atan(m.alturas.pendiente); techo.add(f);
    }
    techo.visible = conTecho;
    casa.add(techo); escena.add(casa);
    // Si la parada actual no existe en esta versión o se mira desde otro lugar, la cámara se acomoda.
    const donde = () => JSON.stringify(lista.find((c) => c.id === mirada) ?? null), antes = donde();
    lista = paradas(m);
    if (donde() === 'null') ir('llegada'); else if (donde() !== antes) ir(mirada); else pintar();
  }
  function ir(id) {
    const q = lista.find((c) => c.id === id);
    mirada = id;
    const d = q.a.map((v, i) => v - q.de[i]), largo = Math.hypot(...d);
    // Las paradas desde lo alto giran alrededor de la casa; las demás son a pie.
    Object.assign(e, { aire: q.de[2] > 3, x: q.de[0], y: q.de[1], z: q.de[2], giro: Math.atan2(d[1], d[0]), inclina: Math.asin(d[2] / largo), centro: q.a, lejos: largo });
    viaje = null; empuje = 0; caminado = false; teclas.clear(); aro.visible = false;
    encuadre(); abrir(0); mirar(); pintar();
  }
  /** En pantallas angostas se abre el lente para que las vistas de afuera muestren la casa entera. */
  function encuadre() {
    const q = lista.find((c) => c.id === mirada);
    e.fov = caminado ? lente(e.x, e.y) : q.ancho ? abrirLente(q.fov, q.ancho) : q.fov;
    camara.fov = e.fov; camara.updateProjectionMatrix();
  }
  function medir() {
    const { clientWidth: w, clientHeight: h } = el;
    if (!w || !h) return;
    r.setSize(w, h); camara.aspect = w / h; encuadre(); pintar();
  }
  new ResizeObserver(medir).observe(el);
  ir('llegada');
  return { get miradas() { return lista; }, get mirada() { return mirada; }, get techo() { return conTecho; }, get modelo() { return modelo; }, cargar, ir, irA, medir, apretar, soltar: (t) => teclas.delete(t), ponerTecho(v) { conTecho = v; if (techo) techo.visible = v; r.shadowMap.needsUpdate = true; pintar(); } };
}
