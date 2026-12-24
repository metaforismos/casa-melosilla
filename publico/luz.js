// La luz del 3D. Mientras uno se mueve, sol y cielo parejo. Al quedarse quieto se van sumando tomas con el sol y el cielo desde
// otro punto cada vez: así las sombras quedan suaves y los rincones se oscurecen solos, como en una foto.
import * as THREE from 'three';

const SOL = [17, 31, 24], CENTRO = [18, 0, 7], LEJOS = 75; // de dónde viene el sol y hacia dónde alumbra, en metros
const LAMPARA = 5.4; // fuerza de la luz de techo
const PAREJA = 2.1, PESO = 5; // la vista en movimiento cuenta como cinco tomas: el cambio no se nota
const vanDerCorput = (i, b) => { let f = 1, s = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; s += f * (i % b); } return s; };

/** `encima` es una escena chica (el aro del puntero) que se dibuja sobre la imagen sin volver a empezarla. */
export function luz(r, escena, camara, encima) {
  const TOMAS = matchMedia('(pointer: coarse)').matches ? 28 : 64;
  r.shadowMap.enabled = true; r.shadowMap.autoUpdate = false; // las sombras se calculan al cambiar algo, no en cada cuadro
  r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.28;
  const pareja = new THREE.HemisphereLight('#f4f8ff', '#b9a895', PAREJA);
  const foco = (color, fuerza) => {
    const l = new THREE.DirectionalLight(color, fuerza);
    l.target.position.set(...CENTRO); l.castShadow = true; l.shadow.mapSize.set(2048, 2048);
    Object.assign(l.shadow.camera, { left: -31, right: 31, top: 31, bottom: -31, near: 5, far: 150 });
    l.shadow.bias = -0.0005; l.shadow.normalBias = 0.035;
    escena.add(l, l.target);
    return l;
  };
  const sol = foco('#ffe9c8', 4), cielo = foco('#e6f0ff', 0);
  escena.add(pareja);
  // Luz de techo de la pieza donde uno está. Apagada, queda bajo tierra: sacarla de la escena obligaría a rearmar todos los materiales.
  const lampara = new THREE.SpotLight('#fff3e0', 0, 9, 1.32, 1, 1.1);
  lampara.castShadow = true; lampara.shadow.mapSize.set(1024, 1024); lampara.shadow.camera.near = 0.03; lampara.shadow.bias = -0.002; lampara.shadow.normalBias = 0.02;
  escena.add(lampara, lampara.target);
  let pieza = null;
  const colgar = (dx = 0, dz = 0) => { const [x, y, z] = pieza ?? [0, 0, -30]; lampara.position.set(x + dx, z, y + dz); lampara.target.position.set(x + dx, z - 1, y + dz); lampara.intensity = pieza ? LAMPARA : 0; };
  colgar();
  const haciaElSol = new THREE.Vector3(...SOL).normalize(), lado = new THREE.Vector3(0, 1, 0).cross(haciaElSol).normalize(), alto = haciaElSol.clone().cross(lado);
  const poner = (l, d) => l.position.set(...CENTRO).addScaledVector(d, LEJOS);
  const d = new THREE.Vector3();

  // Lienzos: `toma` es la imagen del momento y `suma`, el promedio de todas.
  const toma = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), suma = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const plano = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), aparte = new THREE.Scene().add(plano), fija = new THREE.Camera();
  plano.frustumCulled = false;
  const VERTICE = 'varying vec2 u; void main() { u = uv; gl_Position = vec4( position.xy, 0., 1. ); }';
  const copiar = new THREE.ShaderMaterial({ uniforms: { t: { value: toma.texture } }, vertexShader: VERTICE, fragmentShader: 'uniform sampler2D t; varying vec2 u; void main() { gl_FragColor = vec4( texture2D( t, u ).rgb, 1. ); }',
    depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, transparent: true });
  const revelar = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: VERTICE, depthTest: false, depthWrite: false,
    fragmentShader: 'uniform sampler2D t; varying vec2 u; void main() { vec2 c = u - .5; gl_FragColor = vec4( texture2D( t, u ).rgb * ( 1. - dot( c, c ) * .25 ), 1. );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\nvec3 f = clamp( gl_FragColor.rgb, 0., 1. ); f = mix( f, f * f * ( 3. - 2. * f ), .42 ); gl_FragColor.rgb = clamp( mix( vec3( dot( f, vec3( .3, .59, .11 ) ) ), f, 1.1 ), 0., 1. );\n}' // con el contraste y el color de una foto
  });
  const pasar = (mat, textura, a) => { plano.material = mat; if (mat.uniforms.t.value !== textura) mat.uniforms.t.value = textura; r.setRenderTarget(a); r.autoClear = false; r.render(aparte, fija); r.autoClear = true; };
  const mostrar = (t) => { ultima = t; pasar(revelar, t, null); r.autoClear = false; r.render(encima, camara); r.autoClear = true; };
  const medida = new THREE.Vector2();

  let ultima = null, fin = false, movida = true, n = 0, espera = 0, cuadro = 0, inicio = 0;
  const listo = (v) => { fin = v; r.domElement.parentElement.dataset.nitida = +v; }; // para las capturas
  const REBOTE = [new THREE.Color('#b9a895'), new THREE.Color('#efe6d8')];
  let adentro = null, claro = 1;
  function normal(techado) {
    // Adentro el ojo se abre y la luz rebota en el piso y los muros claros.
    if (adentro !== techado) { adentro = techado; movida = true; r.toneMappingExposure = techado ? 1.6 * claro : 1.36; pareja.groundColor.copy(REBOTE[+techado]); if (pieza) pareja.groundColor.multiplyScalar(1.7); } // la luz de techo rebota en el piso y aclara el cielo
    if (!movida) return;
    movida = false; colgar(); poner(sol, haciaElSol); poner(cielo, d.set(0.1, 1, 0.1).normalize()); cielo.intensity = 0; pareja.intensity = PAREJA * (pieza ? 0.62 : 1);
    camara.clearViewOffset(); r.shadowMap.needsUpdate = true;
  }
  const cortar = () => { clearTimeout(espera); cancelAnimationFrame(cuadro); espera = cuadro = 0; };

  let ultimo = 0, lento = 0, escala = 1;
  function tamano(k) { const w = Math.round(medida.x * k), h = Math.round(medida.y * k); if (toma.width !== w || toma.height !== h) toma.setSize(w, h); }
  /** Dibuja ahora mismo, y si nadie se mueve sigue afinando la imagen. `techado`: adentro la luz rebota más. */
  function pintar(techado, techo, k = 1) {
    if (`${techo}` !== `${pieza}` || k !== claro) { pieza = techo ?? null; claro = k; adentro = null; }
    cortar(); normal(!!techado);
    // En movimiento la imagen baja de resolución si el equipo no alcanza los 60 cuadros; al detenerse vuelve completa.
    const ahora = performance.now(), dt = ahora - ultimo; ultimo = ahora;
    if (dt > 1000) escala = Math.min(1, escala + 0.12);
    if (dt < 120) { lento += ((dt > 19 ? 1 : 0) - lento) * 0.12; if (lento > 0.45 && escala > 0.5) { escala = Math.max(0.5, escala - 0.12); lento = 0.2; } }
    r.getDrawingBufferSize(medida); tamano(dt < 120 ? escala : 1);
    r.setRenderTarget(toma); r.render(escena, camara); mostrar(toma.texture); listo(false);
    espera = setTimeout(() => { n = 0; inicio = performance.now(); afinar(techado); }, 160);
  }
  function afinar(techado) {
    if (!n) { if (suma.width !== medida.x || suma.height !== medida.y) suma.setSize(medida.x, medida.y); copiar.blendAlpha = 1; pasar(copiar, toma.texture, suma); }
    n++; movida = true;
    const parte = techado ? 0.42 : 0.78, a = vanDerCorput(n, 2) * 6.2832, k = 0.022 * Math.sqrt(vanDerCorput(n, 3));
    poner(sol, d.copy(haciaElSol).addScaledVector(lado, Math.cos(a) * k).addScaledVector(alto, Math.sin(a) * k));
    // El cielo alumbra igual desde todos lados: un punto distinto en cada toma.
    const h = 0.05 + 0.95 * vanDerCorput(n, 5), g = n * 2.39996, s = Math.sqrt(1 - h * h);
    poner(cielo, d.set(Math.cos(g) * s, h, Math.sin(g) * s)); cielo.intensity = 2 * PAREJA * parte; pareja.intensity = PAREJA * (pieza ? 0.5 : techado ? 0.84 : 1 - parte);
    if (pieza) colgar((vanDerCorput(n, 2) - 0.5) * 0.5, (vanDerCorput(n, 3) - 0.5) * 0.5); // sombras suaves, como de una lámpara ancha
    camara.setViewOffset(medida.x, medida.y, vanDerCorput(n, 2) - 0.5, vanDerCorput(n, 3) - 0.5, medida.x, medida.y);
    r.shadowMap.needsUpdate = true; tamano(1);
    r.setRenderTarget(toma); r.render(escena, camara);
    copiar.blendAlpha = 1 / (n + PESO); pasar(copiar, toma.texture, suma); mostrar(suma.texture);
    // En un equipo lento se queda con menos tomas en vez de calentarlo.
    if (n < TOMAS && !(n >= 16 && performance.now() - inicio > 5000)) cuadro = requestAnimationFrame(() => afinar(techado)); else { cuadro = 0; listo(true); camara.clearViewOffset(); }
  }
  return { pintar, repasar() { if (ultima) mostrar(ultima); }, cambio() { movida = true; }, get tomas() { return n; }, get fin() { return fin; } };
}
