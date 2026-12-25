// La luz del 3D. Mientras uno se mueve, sol y cielo parejo. Al quedarse quieto se van sumando tomas con el sol y el cielo desde
// otro punto cada vez: así las sombras quedan suaves y los rincones se oscurecen solos, como en una foto.
import * as THREE from 'three';
import { ANCHO, ALTO, TOPE } from './dia.js';

const SOL = [17, 31, 24], CENTRO = [18, 0, 7], LEJOS = 75; // de dónde viene el sol y hacia dónde alumbra, en metros
const LAMPARA = 5.4; // fuerza de la luz de techo
const DIA = 6.4, SOMBRA = 0.78; // el sol, y cuánto queda del cielo afuera: con sol, la sombra es bastante más oscura que lo asoleado
const OJO = [1.12, 1.25]; // cuánto se abre el ojo afuera y adentro
const PAREJA = 2.1, PESO = 5; // la vista en movimiento cuenta como cinco tomas: el cambio no se nota
// Sombras de contacto: con la imagen quieta, cada toma oscurece lo que queda tapado por algo cercano (un rincón, un mueble sobre el piso, debajo de una mesa).
// Se mira a tres distancias que se turnan, en metros; como las tomas se suman queda suave y en movimiento no cuesta nada.
const RADIOS = [0.22, 0.6, 1.4], CONTACTO = 8;
const vanDerCorput = (i, b) => { let f = 1, s = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; s += f * (i % b); } return s; };

/* ---------- Luz del momento ----------
   Adentro de la casa la luz del cielo y sus rebotes vienen calculados (`dia.js`) en una textura por cara de cada pieza; el sol directo lo dibuja el 3D con su sombra.
   Apagada (`uReal` en cero), los materiales se ven igual que siempre. */
const PIEZAS = 16, sinMapa = new THREE.DataArrayTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, 1); sinMapa.needsUpdate = true;
const U = { uReal: { value: 0 }, uMapa: { value: sinMapa }, uCaja: { value: Array.from({ length: PIEZAS }, () => new THREE.Vector4()) }, uTecho: { value: Array.from({ length: PIEZAS }, () => new THREE.Vector2()) }, uPiezas: { value: 0 }, uSolAdentro: { value: 1 }, uBrilla: { value: 1 }, uDesdeAdentro: { value: 0 } };
const LUCES = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', '$&\n\t\tif ( adentro ) directLight.color *= UNROLLED_LOOP_INDEX == 0 ? uSolAdentro : 0.;');
/** Prepara un material para la luz del momento. El vidrio solo ajusta su reflejo; el de las ventanas (`'ventana'`), además, casi no refleja visto desde adentro. */
export function conLuzReal(mat, vidrio = false) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 enMundo = vec4( transformed, 1. );\n#ifdef USE_INSTANCING\nenMundo = instanceMatrix * enMundo;\n#endif\nvMundo = ( modelMatrix * enMundo ).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vMundo; uniform float uReal, uSolAdentro, uBrilla, uDesdeAdentro; uniform int uPiezas; uniform vec4 uCaja[ ${PIEZAS} ]; uniform vec2 uTecho[ ${PIEZAS} ]; uniform highp sampler2DArray uMapa;
bool adentro = false; vec3 repartida = vec3( 0. );
void buscarLuz( vec3 P, vec3 N ) {
  vec2 p = P.xz + N.xz * .08; float cerca = .24; int k = -1;
  for ( int i = 0; i < ${PIEZAS}; i ++ ) { if ( i >= uPiezas ) break; vec2 q = max( max( uCaja[ i ].xy - p, p - uCaja[ i ].zw ), 0. ); float d = length( q ); if ( d < cerca && P.y < uTecho[ i ].x + uTecho[ i ].y * P.z + .12 ) { cerca = d; k = i; } }
  if ( k < 0 || P.y < -.1 ) return;
  adentro = true; vec4 c = uCaja[ k ]; vec3 w = N * N, q = vec3( ( P.xz - c.xy ) / ( c.zw - c.xy ), P.y / ${TOPE} ); float b = float( k * 6 );
  repartida = w.x * texture( uMapa, vec3( q.yz, b + ( N.x > 0. ? 0. : 1. ) ) ).rgb + w.z * texture( uMapa, vec3( q.xz, b + ( N.z > 0. ? 2. : 3. ) ) ).rgb + w.y * texture( uMapa, vec3( q.xy, b + ( N.y > 0. ? 4. : 5. ) ) ).rgb;
}`)
      .replace('#include <lights_fragment_begin>', `${vidrio ? '' : 'if ( uReal > .5 ) buscarLuz( vMundo, inverseTransformDirection( normal, viewMatrix ) );'}
${LUCES}
#if defined( RE_IndirectDiffuse )
vec3 sinReflejo = irradiance;
#endif`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
if ( uReal > .5 ) {
float k = adentro ? min( 1., dot( repartida, vec3( .3, .59, .11 ) ) * .3 ) : uBrilla; // los reflejos bajan con la luz del lugar
#if defined( RE_IndirectDiffuse )
irradiance = adentro ? repartida : mix( sinReflejo, irradiance, k );
#endif
#if defined( RE_IndirectSpecular )
radiance *= k;
#endif
}${vidrio === 'ventana' ? `
#if defined( RE_IndirectSpecular )
radiance *= 1. - .75 * uDesdeAdentro; // desde adentro, de día, un vidrio casi no refleja: lo de afuera es mucho más claro que la pieza
#endif` : ''}`);
  };
  mat.customProgramCacheKey = () => (vidrio === 'ventana' ? 'ventana-real' : vidrio ? 'vidrio-real' : 'luz-real');
  return mat;
}
const medio = THREE.DataUtils.toHalfFloat;
/** Pone en los materiales la luz que calculó `repartir`; `k` pasa de lux a la escala del 3D. `ojo` acerca los rincones oscuros a los claros, como la vista,
    y los colores del rebote van a media fuerza, porque uno se acostumbra a ellos. */
export function ponerReparto({ luz, cajas }, k, ojo) {
  const capas = cajas.length * 6, d = new Uint16Array(luz.length);
  for (let i = 0; i < luz.length; i += 4) {
    const l = 0.3 * luz[i] + 0.59 * luz[i + 1] + 0.11 * luz[i + 2], f = l > 0 ? (ojo(l) / l) * k : 0;
    for (let c = 0; c < 3; c++) d[i + c] = medio(Math.min(60000, f * (0.45 * luz[i + c] + 0.55 * l)));
  }
  if (U.uMapa.value.image.depth !== capas || U.uMapa.value === sinMapa) { if (U.uMapa.value !== sinMapa) U.uMapa.value.dispose(); const t = new THREE.DataArrayTexture(d, ANCHO, ALTO, capas); t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; U.uMapa.value = t; } else U.uMapa.value.image.data = d;
  U.uMapa.value.needsUpdate = true; U.uPiezas.value = Math.min(PIEZAS, cajas.length);
  cajas.slice(0, PIEZAS).forEach((c, i) => { U.uCaja.value[i].set(...c.rect); U.uTecho.value[i].set(c.c0, c.c1); });
}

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
  const sol = foco('#ffe9c8', DIA), cielo = foco('#e6f0ff', 0);
  escena.add(pareja);
  // Luz de techo de la pieza donde uno está. Apagada, queda bajo tierra: sacarla de la escena obligaría a rearmar todos los materiales.
  const lampara = new THREE.SpotLight('#fff3e0', 0, 9, 1.32, 1, 1.1);
  lampara.castShadow = true; lampara.shadow.mapSize.set(1024, 1024); lampara.shadow.camera.near = 0.03; lampara.shadow.bias = -0.002; lampara.shadow.normalBias = 0.02;
  escena.add(lampara, lampara.target);
  let pieza = null;
  let real = null; // la luz del momento, si está puesta: { dir, sol, tono, cielo, exposicion, fondo, adentro, lampara }
  const colgar = (dx = 0, dz = 0) => { const [x, y, z] = pieza ?? [0, 0, -30]; lampara.position.set(x + dx, z, y + dz); lampara.target.position.set(x + dx, z - 1, y + dz); lampara.intensity = pieza ? real?.lampara ?? LAMPARA : 0; };
  colgar();
  const haciaElSol = new THREE.Vector3(), lado = new THREE.Vector3(), alto = new THREE.Vector3(), ARRIBA = new THREE.Vector3(0, 1, 0);
  const situar = (x, y, z) => { haciaElSol.set(x, y, z).normalize(); lado.crossVectors(ARRIBA, haciaElSol).normalize(); alto.crossVectors(haciaElSol, lado); };
  situar(...SOL);
  const poner = (l, d) => l.position.set(...CENTRO).addScaledVector(d, LEJOS);
  const d = new THREE.Vector3();

  // Lienzos: `toma` es la imagen del momento y `suma`, el promedio de todas.
  const toma = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) }), suma = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const plano = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), aparte = new THREE.Scene().add(plano), fija = new THREE.Camera();
  plano.frustumCulled = false;
  const VERTICE = 'varying vec2 u; void main() { u = uv; gl_Position = vec4( position.xy, 0., 1. ); }';
  // Suma una toma al promedio. Con `fuerza`, antes le pone las sombras de contacto: `d` es la profundidad de la toma, `inv` y `lente` llevan un punto de la pantalla a su lugar frente al ojo.
  const copiar = new THREE.ShaderMaterial({ uniforms: { t: { value: toma.texture }, d: { value: toma.depthTexture }, inv: { value: camara.projectionMatrixInverse }, lente: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() }, n: { value: 0 }, radio: { value: 1 }, fuerza: { value: 0 }, ojo: { value: 1 } }, vertexShader: VERTICE, fragmentShader: `uniform sampler2D t, d; uniform mat4 inv; uniform vec2 lente, px; uniform float n, radio, fuerza, ojo; varying vec2 u;
vec3 lugar( vec2 q ) { vec4 p = inv * vec4( q * 2. - 1., texture2D( d, q ).x * 2. - 1., 1. ); return p.xyz / p.w; }
void main() {
  vec3 c = texture2D( t, u ).rgb; float tapa = 0.;
  if ( fuerza > 0. && texture2D( d, u ).x < 1. ) {
    // Hacia dónde mira la superficie: sale de sus vecinos, por el lado que no salta a otro objeto.
    vec3 p = lugar( u ), l = lugar( u - vec2( px.x, 0. ) ), r = lugar( u + vec2( px.x, 0. ) ), b = lugar( u - vec2( 0., px.y ) ), a = lugar( u + vec2( 0., px.y ) );
    vec3 N = normalize( cross( abs( l.z - p.z ) < abs( r.z - p.z ) ? p - l : r - p, abs( b.z - p.z ) < abs( a.z - p.z ) ? p - b : a - p ) );
    vec2 en = radio * lente * .5 / - p.z; // el radio, visto en la pantalla
    float giro = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) + n * .61803 );
    for ( int i = 0; i < 8; i ++ ) {
      float g = 6.2832 * giro + float( i ) * 2.39996; vec3 v = lugar( u + vec2( cos( g ), sin( g ) ) * sqrt( ( float( i ) + giro ) / 8. ) * en ) - p; float lejos = length( v );
      tapa += max( 0., dot( N, v ) / ( lejos + 1e-4 ) - .08 ) * ( 1. - smoothstep( .6, 1., lejos / radio ) );
    }
    // Donde da el sol la sombra de contacto casi no se ve; y de muy lejos no se alcanza a leer.
    tapa *= fuerza / 8. * ( 1. - .7 * smoothstep( 2.4, 5., dot( c, vec3( .3, .59, .11 ) ) * ojo ) ) * smoothstep( 1.5, 5., en.y / px.y );
    tapa /= 1. + 1.6 * tapa; // un rincón se oscurece cerca de un 40 % y nada llega a negro
  }
  gl_FragColor = vec4( c * ( 1. - tapa ), 1. );
}`,
    depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, transparent: true });
  const revelar = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: VERTICE, depthTest: false, depthWrite: false,
    fragmentShader: 'uniform sampler2D t; varying vec2 u; void main() { vec2 c = u - .5; gl_FragColor = vec4( texture2D( t, u ).rgb * ( 1. - dot( c, c ) * .25 ), 1. );\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\nvec3 f = clamp( gl_FragColor.rgb, 0., 1. ); f = mix( f, f * f * ( 3. - 2. * f ), .42 ); gl_FragColor.rgb = clamp( mix( vec3( dot( f, vec3( .3, .59, .11 ) ) ), f, 1.1 ), 0., 1. );\n}' // con el contraste y el color de una foto
  });
  const pasar = (mat, textura, a) => { plano.material = mat; if (mat.uniforms.t.value !== textura) mat.uniforms.t.value = textura; r.setRenderTarget(a); r.autoClear = false; r.render(aparte, fija); r.autoClear = true; };
  const mostrar = (t) => { ultima = t; pasar(revelar, t, null); r.autoClear = false; r.render(encima, camara); r.autoClear = true; };
  const medida = new THREE.Vector2();

  let ultima = null, fin = false, movida = true, n = 0, espera = 0, cuadro = 0, inicio = 0;
  const listo = (v) => { fin = v; r.domElement.parentElement.dataset.nitida = +v; }; // para las capturas
  const REBOTE = [new THREE.Color('#b9a895'), new THREE.Color('#efede9')];
  let adentro = null, claro = 1;
  function normal(techado) {
    // Adentro el ojo se abre y la luz rebota en el piso y los muros claros.
    if (adentro !== techado) { adentro = techado; movida = true; r.toneMappingExposure = techado ? OJO[1] * claro : OJO[0]; pareja.groundColor.copy(REBOTE[+techado]); if (pieza) pareja.groundColor.multiplyScalar(1.3); } // la luz de techo rebota en el piso y aclara el cielo
    if (!movida) return;
    if (real) { movida = false; colgar(); poner(sol, haciaElSol); poner(cielo, d.set(0.1, 1, 0.1).normalize()); cielo.intensity = 0; exponer(real); camara.clearViewOffset(); r.shadowMap.needsUpdate = true; return; }
    movida = false; colgar(); poner(sol, haciaElSol); poner(cielo, d.set(0.1, 1, 0.1).normalize()); cielo.intensity = 0; pareja.intensity = PAREJA * (pieza ? 0.62 : adentro ? 1 : SOMBRA);
    camara.clearViewOffset(); r.shadowMap.needsUpdate = true;
  }
  const cortar = () => { clearTimeout(espera); cancelAnimationFrame(cuadro); espera = cuadro = 0; };

  let ultimo = 0, lento = 0, escala = 1;
  function tamano(k) { const w = Math.round(medida.x * k), h = Math.round(medida.y * k); if (toma.width !== w || toma.height !== h) toma.setSize(w, h); }
  /** Dibuja ahora mismo, y si nadie se mueve sigue afinando la imagen. `techado`: adentro la luz rebota más. */
  function pintar(techado, techo, k = 1) {
    if (`${techo}` !== `${pieza}` || k !== claro) { pieza = techo ?? null; claro = k; adentro = null; }
    cortar(); if (n) colar(0); normal(!!techado); U.uDesdeAdentro.value = +!!techado;
    // En movimiento la imagen baja de resolución si el equipo no alcanza los 60 cuadros; al detenerse vuelve completa.
    const ahora = performance.now(), dt = ahora - ultimo; ultimo = ahora;
    if (dt > 1000) escala = Math.min(1, escala + 0.12);
    if (dt < 120) { lento += ((dt > 19 ? 1 : 0) - lento) * 0.12; if (lento > 0.45 && escala > 0.5) { escala = Math.max(0.5, escala - 0.12); lento = 0.2; } }
    r.getDrawingBufferSize(medida); tamano(dt < 120 ? escala : 1);
    r.setRenderTarget(toma); r.render(escena, camara); mostrar(toma.texture); listo(false);
    espera = setTimeout(() => { n = 0; inicio = performance.now(); afinar(techado); }, 160);
  }
  /** Lo que deja pasar una parte de la luz (`userData.pasa`, el policarbonato opal): hace sombra solo en esa parte de las tomas, y sumadas dan media sombra. */
  let medias = [];
  const colar = (k) => { for (const x of medias) x.castShadow = k > x.userData.pasa; };
  function afinar(techado) {
    if (!n) { if (suma.width !== medida.x || suma.height !== medida.y) suma.setSize(medida.x, medida.y); copiar.blendAlpha = 1; copiar.uniforms.fuerza.value = 0; pasar(copiar, toma.texture, suma); }
    n++; movida = true; colar(vanDerCorput(n, 7));
    const parte = techado ? 0.42 : 0.78, a = vanDerCorput(n, 2) * 6.2832, k = 0.022 * Math.sqrt(vanDerCorput(n, 3));
    poner(sol, d.copy(haciaElSol).addScaledVector(lado, Math.cos(a) * k).addScaledVector(alto, Math.sin(a) * k));
    // El cielo alumbra igual desde todos lados: un punto distinto en cada toma.
    const h = 0.05 + 0.95 * vanDerCorput(n, 5), g = n * 2.39996, s = Math.sqrt(1 - h * h);
    poner(cielo, d.set(Math.cos(g) * s, h, Math.sin(g) * s)); cielo.intensity = 2 * PAREJA * parte * (techado ? 1 : SOMBRA); pareja.intensity = PAREJA * (pieza ? 0.5 : techado ? 0.84 : (1 - parte) * SOMBRA);
    if (real) { cielo.intensity = 2 * real.cielo * 0.78; pareja.intensity = real.cielo * 0.22; }
    if (pieza) colgar((vanDerCorput(n, 2) - 0.5) * 0.5, (vanDerCorput(n, 3) - 0.5) * 0.5); // sombras suaves, como de una lámpara ancha
    camara.setViewOffset(medida.x, medida.y, vanDerCorput(n, 2) - 0.5, vanDerCorput(n, 3) - 0.5, medida.x, medida.y);
    r.shadowMap.needsUpdate = true; tamano(1);
    r.setRenderTarget(toma); r.render(escena, camara);
    const q = copiar.uniforms, lente = camara.projectionMatrix.elements; q.fuerza.value = CONTACTO; q.radio.value = RADIOS[n % RADIOS.length]; q.n.value = n; q.ojo.value = r.toneMappingExposure; q.lente.value.set(lente[0], lente[5]); q.px.value.set(1 / medida.x, 1 / medida.y);
    copiar.blendAlpha = 1 / (n + PESO); pasar(copiar, toma.texture, suma); mostrar(suma.texture);
    // En un equipo lento se queda con menos tomas en vez de calentarlo.
    if (n < TOMAS && !(n >= 16 && performance.now() - inicio > 5000)) cuadro = requestAnimationFrame(() => afinar(techado)); else { cuadro = 0; listo(true); camara.clearViewOffset(); }
  }
  const COMUN = { sol: sol.color.clone(), cielo: cielo.color.clone(), arriba: pareja.color.clone(), decae: lampara.decay, lejos: lampara.distance, fondo: escena.backgroundIntensity, niebla: escena.fog.color.clone() };
  /** Acomoda el ojo al lugar donde se está, sin volver a calcular sombras. */
  function exponer(q) {
    Object.assign(real, q); sol.intensity = q.sol; pareja.intensity = q.cielo; r.toneMappingExposure = q.exposicion;
    U.uSolAdentro.value = q.adentro; U.uBrilla.value = q.brilla; escena.backgroundIntensity = q.fondo; escena.fog.color.copy(COMUN.niebla).multiplyScalar(q.fondo / COMUN.fondo);
  }
  /** Pone la luz de un momento, o vuelve a la de siempre con `null`. */
  function momento(q) {
    const cambia = !!q !== !!real; real = q; U.uReal.value = q ? 1 : 0; movida = true; adentro = null;
    if (q) {
      situar(...q.dir); sol.color.setRGB(...q.tono); cielo.color.setRGB(...q.azul); pareja.color.setRGB(...q.azul); pareja.groundColor.setRGB(...q.suelo); lampara.color.set('#ffe3b8'); lampara.decay = 2; lampara.distance = 0;
      exponer(q);
    } else if (cambia) {
      situar(...SOL); sol.color.copy(COMUN.sol); sol.intensity = DIA; cielo.color.copy(COMUN.cielo); pareja.color.copy(COMUN.arriba); lampara.color.set('#fff3e0'); lampara.decay = COMUN.decae; lampara.distance = COMUN.lejos; escena.backgroundIntensity = COMUN.fondo; escena.fog.color.copy(COMUN.niebla);
    }
  }
  /** El lugar con la luz de siempre, para lo que reflejan los vidrios y los metales: `ojo` lo mira en sus seis caras, con lo que quien llama dejó a la vista.
      Va en la escala del cielo pintado: el fondo sin subir y las luces bajadas en lo mismo. */
  function alrededor(ojo) {
    const era = real, k = 1 / COMUN.fondo; if (era) momento(null);
    poner(sol, haciaElSol); sol.intensity = DIA * k; cielo.intensity = lampara.intensity = 0; pareja.intensity = PAREJA * SOMBRA * k; pareja.groundColor.copy(REBOTE[0]); escena.backgroundIntensity = 1;
    r.shadowMap.needsUpdate = true; ojo.update(r, escena);
    sol.intensity = DIA; escena.backgroundIntensity = COMUN.fondo; if (era) momento(era);
    adentro = null; movida = true; // la próxima vista vuelve a poner sus luces y sus sombras
  }
  return { momento, exponer, alrededor, pintar, repasar() { if (ultima) mostrar(ultima); }, cambio() { movida = true; }, media(l) { medias = l; colar(0); }, get tomas() { return n; }, get fin() { return fin; } };
}
