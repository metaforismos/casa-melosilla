// Lo que Andrés decidió tiene que seguir cumpliéndose en la última versión (`hoy`). Quedan solo las últimas cinco: ninguna prueba depende de una más vieja.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { cajas, techosCostado, paneles, perfiles, area, esAlta, altoTecho, altoCieloRaso, vigaOculta, vigasDe, bajoViga, aceroOculto, altoTerreno, aLaObra, seQueda, fondoCasa, largoCasa, dentroDe, centroFuego, altoMuro, altoVano, tramo, proyectar, recintosDelCorte, techos, guias } from '../publico/geometria.js';
import { plantar, ESPECIES, PROPIOS } from '../publico/bosque.js';
import { paradas } from '../publico/tresd.js';
import { ceramicas, espaldaDe, lisos } from '../publico/enseres.js';
import { terreno, excavacion, guia } from '../publico/dibujo.js';
import { ficha, ultima } from '../herramientas/ficha.mjs';

const leer = (f) => JSON.parse(readFileSync(new URL(`../modelo/${f}`, import.meta.url)));
const archivos = readdirSync(new URL('../modelo/', import.meta.url)).filter((f) => /^v\d+p?\.json$/.test(f)), hoy = leer(`${ultima()}.json`);
const cerca = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.006, `${msg}: ${a} ≠ ${b}`);
const seTopan = (p, q) => Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > 0.005 && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > 0.005;
const pieza = (id) => hoy.recintos.find((r) => r.id === id).rects[0], vano = (id, recinto) => hoy.muros.find((w) => w.id === id).vanos.find((v) => v.recinto === recinto);
const suyos = (id) => { const [a, b, c, d] = pieza(id); return hoy.muebles.filter(({ rect: [e, f, g, h] }) => e >= a - 0.01 && f >= b - 0.01 && g <= c + 0.01 && h <= d + 0.01); }, uno = (l, tipo) => l.find((q) => q.tipo === tipo).rect;

test('Se guardan las últimas cinco versiones (Andrés)', () => { const l = archivos.filter((f) => !/p\.json$/.test(f)); assert.ok(l.length <= 5, `hay ${l.length}: borrar la más vieja, queda en git`); /* las de prueba (v53p) no cuentan */ });

/* ---------- Reglas para cada versión ---------- */
test('Ningún vidrio alto toca una viga', () => {
  for (const f of archivos) {
    const n = leer(f); let revisadas = 0;
    for (const w of n.muros) for (const v of w.vanos.filter(esAlta)) for (const b of vigasDe(n)) {
      const t = tramo(w), k = t.esp / 2, r = t.h ? [v.de, t.fijo - k, v.a, t.fijo + k] : [t.fijo - k, v.de, t.fijo + k, v.a]; if (Math.min(r[2], b.rect[2]) - Math.max(r[0], b.rect[0]) < -1e-9 || Math.min(r[3], b.rect[3]) - Math.max(r[1], b.rect[1]) < -1e-9) continue;
      const l0 = Math.max(r[t.h ? 0 : 1], b.rect[t.h ? 0 : 1]), l1 = Math.min(r[t.h ? 2 : 3], b.rect[t.h ? 2 : 3]);
      for (const l of [l0, l1]) { const libre = bajoViga(n, b, t.h ? t.fijo : l) - altoVano(v, l); assert.ok(libre >= 0.1, `${f} ${v.recinto}: ${b.id} en ${b.rect} a ${libre.toFixed(2)} m del vidrio`); } revisadas++;
    }
    assert.ok(revisadas >= 5, `${f}: ${revisadas} encuentros revisados`);
  }
});

for (const f of archivos) {
  const n = leer(f);
  test(`${f}: el techo queda sobre el cielo en toda la casa`, () => {
    for (const { rect: [, b, , d] } of n.cuerpos) for (const y of [b, d]) assert.ok(altoTecho(n, y) - n.alturas.espesorTecho > n.alturas.cielo, `y = ${y}`);
  });
  test(`${f}: vanos dentro de su muro, sin traslapes y bajo el techo`, () => {
    for (const w of n.muros) {
      const t = tramo(w);
      const vs = [...w.vanos].sort((p, q) => p.de - q.de);
      vs.forEach((v, i) => {
        assert.ok(v.de >= t.ini && v.a <= t.fin && v.a > v.de, `${w.id} vano ${v.de}–${v.a}`);
        assert.ok((v.ante ?? 0) < altoVano(v, v.a), `${w.id} vano sin alto`);
        for (const l of [v.de, v.a]) assert.ok((v.ante ?? 0) <= altoVano(v, l) && altoVano(v, l) <= altoMuro(n, w, t.h ? t.fijo : l) - 0.1, `${w.id} alto`);
        // Dos vanos pueden compartir el largo si uno queda sobre el otro, con al menos 30 cm para la viga.
        for (const o of vs.slice(0, i)) assert.ok(v.de >= o.a || (v.ante ?? 0) >= Math.max(o.dintel, o.dintelA ?? 0) + 0.3 || (o.ante ?? 0) >= Math.max(v.dintel, v.dintelA ?? 0) + 0.3, `${w.id} traslape`);
      });
    }
  });
  test(`${f}: muebles dentro de un recinto y sin chocar entre sí`, () => {
    const dentro = (q) => n.recintos.some((r) => {
      // Un mueble puede cruzar dos rectángulos del mismo recinto: se comprueba su área cubierta.
      const [a, b, c, d] = q.rect;
      const cub = r.rects.reduce((s, [e, g, h, i]) => s + Math.max(0, Math.min(c, h) - Math.max(a, e)) * Math.max(0, Math.min(d, i) - Math.max(b, g)), 0);
      return cub >= (c - a) * (d - b) * 0.97;
    });
    for (const q of n.muebles.filter((x) => x.sobre && !['aereo', 'calefont', 'estanteria'].includes(x.tipo))) assert.ok(n.muebles.some((x) => x.tipo === 'meson' && x.rect[0] <= q.rect[0] && x.rect[1] <= q.rect[1] && x.rect[2] >= q.rect[2] && x.rect[3] >= q.rect[3]), `${q.tipo} fuera del mesón`);
    const casa = n.muebles.filter((q) => q.tipo !== 'auto' && !q.sobre && !q.fuera);
    for (const q of casa) assert.ok(dentro(q), `${q.tipo} ${q.rect} fuera de recinto`);
    for (let i = 0; i < casa.length; i++) for (let j = i + 1; j < casa.length; j++) {
      const [a, b, c, d] = casa[i].rect, [e, g, h, k] = casa[j].rect;
      assert.ok(!(Math.min(c, h) - Math.max(a, e) > 0.005 && Math.min(d, k) - Math.max(b, g) > 0.005), `chocan ${casa[i].tipo} y ${casa[j].tipo}`);
    }
  });
  test(`${f}: todas las fachadas y cortes se proyectan`, () => {
    for (const v of [...n.cortes, ...n.fachadas]) {
      const { piezas } = proyectar(n, v);
      assert.ok(piezas.length > 5, v.id);
      for (const p of piezas) for (const [u, z] of p.pts ?? p.linea) assert.ok(Number.isFinite(u) && Number.isFinite(z), `${v.id} ${p.clase}`);
    }
    for (const c of n.cortes) assert.ok(recintosDelCorte(n, c).length, `corte ${c.id} sin recintos`);
    assert.equal(techos(n).length, n.cuerpos.length);
  });
}

test('Ninguna viga queda a la vista y el dormitorio principal lleva cielo liso con focos', () => {
  for (const f of archivos) {
    const n = leer(f), d1 = n.recintos.find((r) => r.id === 'dorm-1').rects;
    const vigas = vigasDe(n), oculta = n.vigas ? n.vigas.tramos.every((v) => vigaOculta(n, v)) : vigas.every((v) => aceroOculto(n, v)); assert.ok(vigas.length && oculta, `${f}: viga a la vista`);
    assert.ok(vigas.every((v) => v.id === 'dintel' || n.cieloRaso.bajo + n.alturas.espesorTecho > v.baja + v.alto) && n.cieloInclinado.includes('dorm-1'), `${f}: el cielo tapa las vigas y sigue la pendiente`);
    for (const w of n.muros.filter((q) => q.ext)) for (const v of w.vanos.filter(esAlta)) { const t = tramo(w); for (const l of [v.de, v.a]) assert.ok(altoCieloRaso(n, t.h ? t.fijo - t.esp / 2 : l) - altoVano(v, l) >= 0.1, `${f}: ${v.recinto} topa el cielo`); }
    const suyos = n.cieloRaso.focos.filter(([x, y]) => d1.some(([a, b, c, d]) => x > a && x < c && y > b && y < d)), cama = n.muebles.find((q) => q.tipo === 'cama' && d1.some(([a, b, c, d]) => q.rect[0] >= a && q.rect[2] <= c && q.rect[1] >= b && q.rect[3] <= d)).rect;
    assert.ok(suyos.length >= (n.electrico?.foco ? 2 : 4), `${f}: focos del dormitorio principal`); // desde la V47 son más potentes
    for (const [x, y] of suyos) {
      assert.ok(d1.some(([a, b, c, d]) => x - a >= 0.3 && c - x >= 0.3 && y - b >= 0.3 && d - y >= 0.3), `foco ${x}, ${y} pegado a un muro`);
      assert.ok(!(x > cama[0] && x < cama[2] && y > cama[1] && y < cama[3]), `foco ${x}, ${y} sobre la cama`);
      for (const { id, rect: [e, g, h, i] } of vigas) if (id !== 'techo') assert.ok(Math.hypot(Math.max(e - x, 0, x - h), Math.max(g - y, 0, y - i)) >= 0.07, `foco ${x}, ${y} bajo una viga`);
    }
  }
});

test('La ficha de la casa está al día con la última versión y cuadra', () => {
  const texto = readFileSync(new URL('../docs/ficha.md', import.meta.url), 'utf8');
  assert.equal(texto, ficha(hoy), 'correr: node herramientas/ficha.mjs');
  // El vidrio repartido por recinto suma lo mismo que la lista de ventanas.
  const num = (s) => Number(s.replace(',', '.')) || 0, filas = (titulo) => texto.split(`## ${titulo}`)[1].split('\n## ')[0].split('\n').filter((l) => /^\| /.test(l)).slice(1).map((l) => l.split('|').map((c) => c.trim()));
  const porRecinto = filas('Recintos').reduce((s, f) => s + num(f[4]), 0), lista = filas('Ventanas').reduce((s, f) => s + num(f[7]), 0);
  assert.ok(Math.abs(porRecinto - lista) < 0.06, `${porRecinto} contra ${lista}`);
});

/* ---------- La planta ---------- */
test('La casa es un rectángulo, sin galería ni patio interior', () => {
  assert.equal(hoy.cuerpos.length, 1);
  assert.deepEqual(hoy.huella, [[0, 0], [18, 0], [18, 9], [0, 9]]);
  assert.ok(hoy.exterior.every((e) => !['jardin', 'patio'].includes(e.tipo)));
  assert.ok(!hoy.recintos.some((r) => /galer/i.test(r.nombre)) && !paradas(hoy).some((p) => p.id === 'patio'));
  assert.ok(!/galería|patio/i.test(JSON.stringify([hoy.miradas.filter((q) => !q.quita), hoy.cortes, hoy.fachadas, hoy.muros])));
});

test('Pasillo de 1,20 m corrido hacia el cerro y habitaciones más profundas que lo del otro lado', () => {
  const [, b, , d] = pieza('pasillo'), cerro = ['estudio', 'bano-2', 'bano-suite'].map(pieza), camas = ['dorm-1', 'dorm-2', 'dorm-3'].map(pieza);
  cerca(d - b, 1.2, 'ancho del pasillo'); assert.ok((b + d) / 2 < 4.5 - 0.5, 'queda más cerca del cerro que del frente');
  for (const r of cerro) { cerca(r[3] - r[1], r === cerro[2] ? 1.9 : 3, 'fondo hacia el cerro'); assert.ok(r[3] < b); } // V63: el baño de la suite va a lo ancho, con el vestidor detrás
  for (const r of camas) assert.ok(r[3] - r[1] >= (r === camas[0] ? 3.75 : 4.3) && r[1] > d); assert.ok(area(camas) > 1.35 * area(cerro), 'habitaciones más grandes');
  // Desde la cocina hacia la suite: logia, estudio y baño.
  const orden = ['comun', 'logia', 'estudio', 'bano-2', 'bano-suite'].map(pieza); orden.slice(1).forEach((r, i) => assert.ok(r[2] < orden[i][0]));
  for (const q of hoy.muebles.filter((x) => !x.fuera)) assert.ok(!(q.rect[1] < d && q.rect[3] > b && q.rect[0] < 10.8 && q.rect[2] > 4.2), `${q.tipo} en el pasillo`);
  // La huincha se pega a las caras de los muros.
  const pegar = (v, l) => l.reduce((p, q) => (Math.abs(q - v) < Math.abs(p - v) ? q : p)), en = (y) => pegar(y, guias(hoy, [7, y]).ys); cerca(en(4.4) - en(3.25), 1.2, 'huincha');
});

test('Se entra derecho desde los autos y bajo techo, y la terraza tiene una ventana fija', () => {
  const autos = hoy.muros.find((w) => w.id === 'autos').vanos, [ventana, ...otras] = autos.filter((v) => /^Comedor/.test(v.recinto) && !esAlta(v)), alta = autos.find(esAlta), entrada = autos.find((v) => v.tipo === 'puerta');
  assert.ok(!otras.length && ventana.hojas === 1 && !ventana.abre && alta.de === ventana.de && alta.a === ventana.a, 'una ventana fija a la terraza y el vidrio alto de su ancho');
  const [p, q] = hoy.muros.find((w) => w.id === 'costado').vanos.filter((v) => v.recinto === 'Dormitorio principal'), tv = hoy.muebles.find((x) => x.tipo === 'tv').rect, cama = hoy.muebles.find((x) => x.tipo === 'cama').rect;
  cerca(q.de - p.a, 2.5, 'entre ventanas'); assert.ok(tv[1] - p.a >= 0.1 && q.de - tv[3] >= 0.1, 'TV entre las dos ventanas'); cerca((tv[1] + tv[3]) / 2, (cama[1] + cama[3]) / 2, 'TV frente a la cama');
  assert.equal(hoy.muebles.filter((x) => x.tipo === 'tina').length, 1);
  assert.ok(hoy.muebles.some((x) => x.tipo === 'ducha' && x.puerta), 'el otro baño, con puerta de vidrio');
  const logia = hoy.muros.find((w) => w.id === 'norte').vanos.filter((v) => v.recinto === 'Logia').map((v) => v.tipo);
  assert.deepEqual(logia.sort(), ['puerta', 'ventana']);
  // Paso recto y techado desde los autos hasta la puerta, y vidrios altos que no tocan el cielo. Los muebles van de un lado o del otro: bajo el techo, hacia el cerro, o pasado el techo (el estar de la V61).
  const t = hoy.techoAutos, afuera = hoy.muebles.filter((x) => x.fuera), y0 = Math.max(...afuera.filter((x) => x.rect[1] < t.pilares[1][1]).map((x) => x.rect[3]), hoy.divisor.rect[3]);
  assert.ok(t.pilares[1][1] - y0 >= 1.5 && entrada.a - y0 >= 0.5); for (const x of afuera) assert.ok(x.rect[3] <= y0 || x.rect[1] >= t.rect[3] + 0.2, `${x.nombre ?? x.tipo} estorba el paso techado`);
  const alto = hoy.muros.find((w) => w.id === 'frente').vanos.filter(esAlta).at(-1);
  assert.ok(altoCieloRaso(hoy, 8.9) - alto.dintel >= 0.1 && altoCieloRaso(hoy, alta.de) - alta.dintel >= 0.1);
  for (const [x, y] of hoy.cieloRaso.focos) for (const { id, rect: [a, b, c, d] } of vigasDe(hoy)) if (id !== 'techo') assert.ok(Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d)) >= 0.07, `foco ${x}, ${y} bajo una viga`);
});

test('Una parada dentro de cada espacio', () => {
  // Cada recinto tiene una parada a pie en su interior: los baños no pueden volver a quedar fuera.
  const pie = paradas(hoy).filter((p) => p.de[2] < 3), en = (r, [x, y]) => r.rects.some(([a, b, c, d]) => x > a && x < c && y > b && y < d);
  for (const r of hoy.recintos.filter((q) => !['vestidor', 'paso-suite', 'pasillo', 'visitas'].includes(q.id))) assert.ok(pie.some((p) => en(r, p.de)), `${r.nombre} no tiene parada`);
  // Estos se miran desde su entrada.
  assert.ok(['vestidor', 'galeria', 'visitas'].every((id) => pie.some((p) => p.id === id)));
});

/* ---------- El terreno medido ---------- */
const lejosDe = ([a, b, c, d], [x, y]) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - y, 0, y - d));
const alTramo = ([x, y], [a, b], [c, d]) => { const u = c - a, v = d - b, t = Math.min(1, Math.max(0, ((x - a) * u + (y - b) * v) / (u * u + v * v))); return Math.hypot(x - a - t * u, y - b - t * v); };
const porHuella = (p) => Math.min(...hoy.claro.huellas[0].slice(1).map((q, i) => alTramo(p, hoy.claro.huellas[0][i], q)));

test('El terreno: cada distancia dibujada es la que anotó Andrés, con hasta 1 m de diferencia', () => {
  for (const { de, a, son } of hoy.claro.medidas) {
    const plano = Math.hypot(a[0] - de[0], a[1] - de[1]), sube = altoTerreno(hoy, a[1]) - altoTerreno(hoy, de[1]);
    assert.ok(Math.abs(Math.hypot(plano, sube) - son) < 1.05, `${son} m: el dibujo mide ${plano.toFixed(2)}`);
  }
});

test('El terreno: los autos entran por la huella y llegan a su techo sin topar con árboles, casa ni terraza', () => {
  const { huellas: [h], ancho, borde, puntos } = hoy.claro, entrada = puntos.find((q) => q.texto === 'Entrada').en[1], acceso = hoy.exterior.find((e) => e.tipo === 'acceso').rect, obra = [...hoy.cuerpos, ...hoy.exterior.filter((e) => e.tipo === 'terraza')];
  for (const a of hoy.arboles.filter(seQueda)) assert.ok(porHuella(a.en) > ancho / 2 + a.tronco / 2, a.nombre);
  for (let i = 1; i < h.length; i++) for (let t = 0; t <= 1; t += 0.1) {
    const p = [0, 1].map((k) => h[i - 1][k] + (h[i][k] - h[i - 1][k]) * t);
    assert.ok(obra.every((o) => lejosDe(o.rect, p) > ancho / 2), `la huella roza la obra en ${p}`);
    assert.ok(dentroDe(borde, ...p) || p[1] > entrada + 0.2, `la huella se sale del claro en ${p}`);
  }
  // Desde la V50 la casa va 6 m más cerca del cerro: la huella de 20 m es el cauce que se rellena, y de ahí a los autos se sigue derecho.
  const frente = [(acceso[0] + acceso[2]) / 2, acceso[3]], cerca = h.slice(1).flatMap((q, i) => [0, 0.25, 0.5, 0.75, 1].map((t) => [0, 1].map((k) => h[i][k] + (q[k] - h[i][k]) * t))).sort((u, v) => Math.hypot(u[0] - frente[0], u[1] - frente[1]) - Math.hypot(v[0] - frente[0], v[1] - frente[1]))[0];
  assert.ok(Math.hypot(cerca[0] - frente[0], cerca[1] - frente[1]) < 7, 'de la huella a los autos, menos de 7 m');
  for (const a of hoy.arboles.filter(seQueda)) assert.ok(alTramo(a.en, frente, cerca) > ancho / 2 + a.tronco / 2, `${a.nombre} estorba la llegada a los autos`);
});

test('El terreno: todo árbol con nombre que se queda tiene su forma en el 3D', () => {
  // El árbol gris pasó a quedarse en la V50 y no se dibujaba: Andrés tomó por él un árbol del relleno, lejos de la esquina.
  for (const v of archivos.map(leer)) for (const a of (v.arboles ?? []).filter(seQueda)) assert.ok(PROPIOS[a.forma ?? 'living'], `${v.id}: ${a.nombre} (${a.forma})`);
});

test('El terreno: los árboles que se quedan tienen el tronco a 1 m o más de la obra, y los que caen dentro no se quedan', () => {
  for (const a of hoy.arboles) {
    const d = Math.min(...[...hoy.cuerpos, ...hoy.exterior.filter((e) => e.tipo !== 'jardin')].map((o) => lejosDe(o.rect, a.en)));
    if (seQueda(a)) assert.ok(d >= 1, `${a.nombre} a ${d.toFixed(2)} m`); // el árbol gris queda a 1,2 m del dormitorio (Andrés y Franklin, V50)
    if (d < a.tronco / 2 + 0.5) assert.ok(!seQueda(a), a.nombre);
  }
});

test('El terreno: queda plano a 1 m de lo construido y nunca más alto que el cerro de hoy', () => {
  for (let x = -12; x < 50; x += 0.7) for (let y = -14; y < 20; y += 0.7) {
    const cerro = altoTerreno(hoy, y), queda = altoTerreno(hoy, y, x);
    // Junto a los autos y su rampa se pone tierra: ahí queda más alto que hoy, pero nunca sobre el piso.
    const rampa = hoy.exterior.some((e) => ['autos', 'acceso'].includes(e.tipo) && lejosDe(e.rect, [x, y]) < 1.5); assert.ok(queda <= (rampa ? Math.max(cerro, 0) : cerro) + 1e-9 && queda >= -hoy.terreno.piso - 1e-9, `${x}, ${y}`);
    if (aLaObra(hoy, x, y) <= 1) assert.ok(queda <= 1e-9, `${x}, ${y}`);
  }
  const { hondo, volumen } = excavacion(hoy);
  assert.ok(hondo > 2.5 && hondo < 4.5 && volumen > 600 && volumen < 1000, `${hondo} m, ${volumen} m³`); // desde la V50 la casa entra 9 m en el cerro
});

test('El terreno: el bosque respeta el claro, la huella, la obra y el fuego', () => {
  const fuego = centroFuego(hoy.quincho), plantas = plantar(hoy, paradas(hoy).filter((q) => q.ancho)), obra = [...hoy.cuerpos, ...hoy.exterior].map((o) => o.rect);
  assert.ok(plantas.length > 600, String(plantas.length));
  for (const p of plantas) {
    const copa = ESPECIES[p.tipo].copa * p.e;
    assert.ok(!dentroDe(hoy.claro.borde, ...p.en), `árbol dentro del claro en ${p.en}`);
    assert.ok(Math.min(...obra.map((r) => lejosDe(r, p.en))) >= copa / 2 + 1 - 1e-9);
    assert.ok(porHuella(p.en) > hoy.claro.ancho / 2);
    assert.ok(Math.hypot(p.en[0] - fuego[0], p.en[1] - fuego[1]) >= 5 + copa / 2 - 1e-9);
  }
});

test('El terreno: cada árbol lleva su número, qué pasa con él y cuánto puede errar su lugar, y los arbustos se sacan', () => {
  const t = terreno(hoy);
  hoy.arboles.forEach((a, i) => {
    assert.equal(a.n, i + 1, a.nombre);
    assert.ok(['se queda', 'se saca', 'por definir'].includes(a.destino) && a.margen > 0, a.nombre);
    if (/^Arbusto/.test(a.nombre)) assert.equal(a.destino, 'se saca', a.nombre); // Andrés, 25-dic: «arbustos se remueven»
    assert.ok(t.svg.includes(`${a.n} · ${a.nombre}`), a.nombre);
  });
  // Franklin, 25-dic: el árbol gris queda casi en la esquina del frente del dormitorio principal y se queda; el inclinado se saca para que entren los camiones.
  const de = (n) => hoy.arboles.find((a) => a.nombre === n), gris = de('Árbol gris');
  assert.ok(seQueda(gris) && Math.hypot(gris.en[0], gris.en[1] - fondoCasa(hoy)) < 2, 'el árbol gris marca la esquina'); assert.equal(de('Árbol inclinado').destino, 'se saca');
});

test('El terreno: lo que se cortó el 28-dic queda como tocón, sin copa, y el claro llega hasta donde estaba el árbol delgado', () => {
  const t = terreno(hoy).svg, cortados = hoy.arboles.filter((a) => a.cortado);
  assert.deepEqual(cortados.map((a) => a.n), [1, 5, 8]);
  for (const a of cortados) assert.ok(a.destino === 'se saca' && !seQueda(a) && dentroDe(hoy.claro.borde, ...a.en), a.nombre);
  assert.equal(t.match(/class="tocon"/g).length, 2 * cortados.length); assert.equal(t.match(/class="copa/g).length, hoy.arboles.length - cortados.length);
  assert.ok(t.includes('cortado el 28-dic'));
});

test('El terreno: se dibuja solo si está medido', () => {
  const t = terreno(hoy);
  for (const { nombre } of hoy.arboles) assert.ok(t.svg.includes(nombre), nombre);
  for (const { son } of hoy.claro.medidas) assert.ok(t.svg.includes(`${son} m`));
  assert.ok(!/NaN|undefined/.test(t.svg));
  assert.ok(!guia({ ...hoy, claro: undefined }, null, 'paseo').svg.includes('claro') && guia(hoy, null, 'paseo').svg.includes('claro'));
});

/* ---------- Ventanas ---------- */
test('Casi todo el vidrio es fijo y se abre lo justo para que el aire cruce', () => {
  const vs = hoy.muros.filter((w) => w.ext).flatMap((w) => w.vanos.filter((v) => v.tipo === 'ventana').map((v) => ({ ...v, muro: w.id })));
  const m2 = (v) => (v.a - v.de) * ((v.dintel + (v.dintelA ?? v.dintel)) / 2 - v.ante), abren = vs.filter((v) => v.hoja || v.abre), hoja = (v) => (v.hoja ? { ...v, ...v.hoja } : v);
  assert.ok(abren.every((v) => ['proyectante', 'abatible'].includes(hoja(v).abre ?? 'proyectante')), 'ninguna corredera');
  assert.ok(abren.reduce((s, v) => s + m2(hoja(v)), 0) < 0.3 * vs.reduce((s, v) => s + m2(v), 0), 'menos del 30 % del vidrio se abre'); // un cuarto hasta la V52: después Andrés sumó la hoja de la suite y la ventana del WC de visitas
  for (const v of abren.filter((x) => x.hoja)) assert.ok(v.hoja.de >= v.de && v.hoja.a <= v.a && v.hoja.ante >= v.ante && v.hoja.ante < v.dintel && v.hoja.ante >= 0.8, `${v.recinto}: hoja dentro de su ventana y a 80 cm o más del piso`);
  assert.ok(vs.filter((v) => esAlta(v) || v.muro === 'autos').every((v) => !v.hoja && !v.abre), 'los vidrios altos y los de la terraza van fijos');
  // Cada pieza se ventila, y el aire cruza: hay hojas en el muro del cerro y en el del frente.
  for (const r of ['Baño suite', 'Baño 2', 'Vestidor', 'Estudio', 'Logia', 'WC de visitas', 'Cocina', 'Comedor', 'Living', 'Dormitorio principal', 'Dormitorio Alicia', 'Dormitorio 3']) assert.ok(abren.some((v) => v.recinto === r), `${r} sin ventana que se abra`);
  for (const id of ['norte', 'frente', 'costado']) assert.ok(abren.filter((v) => v.muro === id).length >= 2, id);
});

// Hasta la V52. Después van todas proyectantes (Andrés, 25-dic: «Haz las ventanas proyectantes, no como salida de emergencia»).
test('Cada dormitorio tiene una hoja que se abre de lado y deja salir', { skip: Number(hoy.id.slice(1)) > 52 }, () => {
  const vs = hoy.muros.filter((w) => w.ext).flatMap((w) => w.vanos.filter((v) => v.tipo === 'ventana').map((v) => ({ ...v, w })));
  const salidas = vs.filter((v) => (v.hoja ?? v).abre === 'abatible');
  assert.deepEqual(salidas.map((v) => v.recinto).sort(), ['Dormitorio 3', 'Dormitorio Alicia', 'Dormitorio principal'], 'una por dormitorio');
  for (const v of salidas) {
    const h = { dintel: v.dintel, ...v, ...v.hoja }, t = tramo(v.w), ancho = h.a - h.de - 0.17, alto = h.dintel - h.ante - 0.12;
    // Descontado el marco (6 cm por lado) y la hoja abierta (5 cm): el mínimo de la IRC R310.
    assert.ok(ancho >= 0.508 && alto >= 0.61 && ancho * alto >= 0.53 && h.ante <= 1.118, `${v.recinto}: paso de ${ancho.toFixed(2)} × ${alto.toFixed(2)} m`);
    assert.ok(['de', 'a'].includes(h.bisagra) && h.de >= v.de && h.a <= v.a, 'la hoja cabe en su ventana');
    // Adentro, 60 cm libres frente a la hoja; afuera nada la topa.
    const dentro = t.h ? [h.de, t.fijo - 0.7, h.a, t.fijo] : [t.fijo, h.de, t.fijo + 0.7, h.a];
    for (const q of [...hoy.muebles.filter((k) => k.tipo !== 'alfombra'), ...hoy.exterior]) assert.ok(q.rect[0] >= dentro[2] || q.rect[2] <= dentro[0] || q.rect[1] >= dentro[3] || q.rect[3] <= dentro[1], `${v.recinto}: ${q.nombre ?? q.tipo} tapa la salida`);
  }
});

/* ---------- Pieza por pieza ---------- */
test('Dormitorio principal: TV de 75 pulgadas centrada frente a la cama y 2,50 m entre las ventanas', () => {
  const de = (t) => suyos('dorm-1').find((q) => q.tipo === t), tv = de('tv'), cama = de('cama'), [i, d] = hoy.muros.find((w) => w.id === 'costado').vanos.filter((v) => v.recinto === 'Dormitorio principal'), dorm = pieza('dorm-1'), medio = (tv.rect[1] + tv.rect[3]) / 2;
  assert.ok(d.de - i.a >= 2.5 - 1e-9, `${d.de - i.a} m entre ventanas`); cerca(i.a - i.de, d.a - d.de, 'iguales');
  assert.ok(Math.abs(Math.hypot(tv.rect[3] - tv.rect[1], tv.z[1] - tv.z[0]) / 0.0254 - 75) < 0.5, 'pulgadas');
  cerca(medio, (cama.rect[1] + cama.rect[3]) / 2, 'centro de la TV y de la cama'); assert.ok(tv.rect[1] - i.a >= 0.1 && d.de - tv.rect[3] >= 0.1, 'entre las ventanas, sin tocarlas'); /* V63: el clóset del vestidor corre la cama 29 cm al frente; las ventanas no se mueven */ cerca(medio, (dorm[1] + dorm[3]) / 2, 'centro del dormitorio');
});

test('Dormitorio principal: cama de 200 × 200 con un velador de 50 × 40 a cada lado, y se pasa bien alrededor', () => {
  const [, b, c, d] = pieza('dorm-1'), l = suyos('dorm-1'), cama = l.find((q) => q.tipo === 'cama').rect, tv = l.find((q) => q.tipo === 'tv').rect, [v1, v2] = l.filter((q) => q.tipo === 'velador').map((q) => q.rect);
  cerca(cama[2] - cama[0] - 0.05, 2, 'largo del colchón, sin el respaldo'); cerca(cama[3] - cama[1], 2, 'ancho del colchón');
  for (const v of [v1, v2]) { cerca(v[3] - v[1], 0.5, 'ancho del velador'); cerca(v[2] - v[0], 0.4, 'fondo del velador'); cerca(v[2], c, 'contra el muro'); }
  cerca((cama[1] + cama[3]) / 2, (tv[1] + tv[3]) / 2, 'frente a la TV'); assert.ok(v1[3] <= cama[1] && v2[1] >= cama[3], 'uno a cada lado');
  assert.ok(cama[1] - b >= 0.85 && d - cama[3] >= 0.85, 'paso a los lados'); assert.ok(v1[1] - b >= 0.35 && d - v2[3] >= 0.35, 'entre velador y muro'); /* hasta la V60, 1,18 y 0,66 m: lo que ganó el vestidor */ assert.ok(cama[0] - tv[2] >= 1.75, 'a los pies');
});

test('Dormitorio de Alicia con lugar para jugar, y el 3 sigue funcionando', () => {
  const A = pieza('dorm-2'), T = pieza('dorm-3'), l2 = suyos('dorm-2'), otros = suyos('dorm-3'), m2 = (r) => area([r]), de = (l, tipo) => l.find((q) => q.tipo === tipo).rect;
  assert.ok(m2(A) > m2(T) + 4, 'el de Alicia es más grande');
  // Alicia: cama con respaldo al living, fuera de la línea de la puerta, y piso libre para jugar frente a la ventana.
  const cama = de(l2, 'cama'), puerta = vano('pasillo-frente', 'Dormitorio Alicia'), ventana = vano('frente', 'Dormitorio Alicia'), juegos = de(l2, 'alfombra'), repisa = de(l2, 'juguetero');
  cerca(cama[2] - cama[0], 2, 'largo de la cama'); cerca(cama[3] - cama[1], 1.05, 'ancho de la cama'); assert.ok(A[2] - cama[2] < 0.1 && cama[0] >= puerta.a + 0.6, 'la cama queda fuera de la línea de la puerta');
  assert.ok(cama[0] - repisa[2] >= 1.2, 'paso entre la repisa y la cama'); assert.ok(m2(juegos) > 2 && juegos[3] <= A[3]); cerca(cajas(l2.find((q) => q.tipo === 'juguetero'))[0].z1, 0.75, 'repisa a la altura de Alicia');
  // Dormitorio 3: cama de plaza y media con 60 cm a los pies.
  const doble = de(otros, 'cama'); assert.ok(T[2] - doble[2] >= 0.595 && doble[1] - de(otros, 'closet')[3] >= 0.85 && T[3] - doble[3] >= 1.2);
  // En los dos: la puerta abre sin topar, la salida queda despejada y la ventana cabe entre los muros.
  for (const [l, r, nombre] of [[l2, A, 'Dormitorio Alicia'], [otros, T, 'Dormitorio 3']]) {
    const p = vano('pasillo-frente', nombre), v = vano('frente', nombre); assert.ok(v.de - r[0] >= 0.35 && r[2] - v.a >= 0.35, `ventana de ${nombre}`); assert.ok(v.hoja.a - v.hoja.de >= 0.69);
    for (const q of l.filter((x) => x.tipo !== 'alfombra')) assert.ok(!seTopan(q.rect, [p.de, r[1], p.a, r[1] + p.a - p.de]) && !seTopan(q.rect, [v.hoja.de, 8.1, v.hoja.a, 8.9]), `${nombre}: ${q.tipo}`);
  }
});

test('Cocina en L con ventana al quincho y recibidor abierto en la entrada', () => {
  const [, ala] = hoy.muebles.filter((q) => q.tipo === 'meson' && q.rect[0] > 12.75), v = vano('autos', 'Cocina, al quincho'), entrada = vano('autos', 'Entrada'), L = largoCasa(hoy);
  assert.ok(v.de >= ala.rect[1] && v.a <= ala.rect[3] && v.ante >= 1 && !v.abre && !v.hoja, 'fija y sobre el mesón'); assert.ok(hoy.quincho.fuego[0] - L - 0.1 >= 1.8, 'lejos del fuego');
  // Andrés: ventanas menos altas, para dejar muro de trabajo sobre el mesón.
  for (const w of [v, vano('norte', 'Cocina')]) { cerca(w.ante - 0.9, 0.5, 'muro sobre el mesón'); cerca(w.ante, 0.9 + hoy.interior.salpicadero, 'la cerámica termina donde parte la ventana'); assert.ok(!w.hoja || w.hoja.ante === w.ante); }
  assert.ok(ala.rect[0] - hoy.muebles.find((q) => q.tipo === 'isla').rect[2] >= 1.2, 'paso entre la isla y el ala');
  // Desde la puerta se alcanzan los percheros, y se pasa a la cocina y al pasillo sin topar.
  const adentro = hoy.muebles.filter((q) => !q.fuera && !q.sobre && q.tipo !== 'auto').map((q) => q.rect), ancho = entrada.a - entrada.de, muro = [L - 1.7, 2.96, L, 3.08];
  for (const q of adentro) assert.ok(!seTopan(q, [L - 0.1 - ancho, entrada.de, L - 0.1, entrada.a]), `la puerta topa con ${q}`);
  const libre = (x, y) => Math.min(...[...adentro, muro].map((q) => Math.hypot(Math.max(0, q[0] - x, x - q[2]), Math.max(0, q[1] - y, y - q[3]))));
  for (const [x, y] of [[L - 1, 4.3], [L - 2.2, 4], [L - 2.2, 3], [L - 1.45, 2], [14.5, 4], [11.5, 3.9]]) assert.ok(libre(x, y) >= 0.45, `paso angosto en ${x}, ${y}: ${libre(x, y).toFixed(2)}`);
  assert.equal(entrada.bisagra, 'a', 'la hoja gira hacia el living y no tapa los percheros');
  // La cerámica rodea la ventana nueva y llega a la esquina.
  const c = ceramicas(hoy).filter((q) => q.x0 > 12 && q.z0 >= 0.9); assert.ok(c.some((q) => q.y1 < 0.2 && q.x1 > L - 0.12) && c.some((q) => q.x1 > L - 0.12 && q.y0 < 0.11));
  for (const q of c.filter((x) => x.x0 > L - 0.2)) assert.ok(q.y1 <= v.de + 1e-6 || q.y0 >= v.a - 1e-6 || q.z1 <= v.ante + 1e-6, 'tapa la ventana al quincho');
});

test('El refrigerador va en la esquina de la terraza, lejos de la puerta de la logia y sin tapar la ventana', () => {
  const q = hoy.muebles.find((x) => x.tipo === 'refrigerador').rect, v = hoy.muros.find((w) => w.id === 'autos').vanos.find((x) => x.recinto === 'Cocina, al quincho');
  const [, cerro, ala] = hoy.muebles.filter((x) => x.tipo === 'meson').sort((p, k) => p.rect[0] - k.rect[0]).map((x) => x.rect);
  assert.ok(largoCasa(hoy) - 0.1 - q[2] < 0.06 && 2.96 - q[3] >= 0.099 && 2.96 - q[3] < 0.15, 'en la esquina, con lugar para abrir'); assert.ok(q[0] - 12.78 > 4, 'lejos de la puerta de la logia');
  assert.ok(v.a <= q[1] - 0.05 && v.de >= ala[1] && v.a <= ala[3], 'la ventana sobre el mesón y no tras el refrigerador'); assert.ok(v.a < 2.8 && v.a - v.de >= 1.7 - 1e-9, 'corrida hacia el cerro');
  assert.ok(q[1] - ala[3] < 0.06 && ala[1] === cerro[1], 'mesón corrido hasta el refrigerador');
  const isla = hoy.muebles.find((x) => x.tipo === 'isla').rect; assert.ok(q[0] - isla[2] >= 1.2, 'paso frente al refrigerador');
});

test('Mueble aéreo a la izquierda de la ventana de la ladera, alineado con ella y sin tapar nada', () => {
  const q = hoy.muebles.find((x) => x.tipo === 'aereo' && x.espalda === 'N'), v = hoy.muros.find((w) => w.id === 'norte').vanos.find((x) => x.recinto === 'Cocina'), p = hoy.muros.find((w) => w.id === 't-logia-cocina').vanos[0], meson = hoy.muebles.find((x) => x.tipo === 'meson' && x.rect[0] === 12.8).rect;
  assert.ok(q.rect[2] < v.de && v.de - q.rect[2] >= 0.08, 'a la izquierda, sin tocar el vidrio'); assert.deepEqual([q.base, q.alto], [v.ante, v.dintel]); assert.ok(Math.abs(q.base - 0.9 - hoy.interior.salpicadero) < 1e-9, 'parte donde termina la cerámica');
  assert.ok(q.rect[3] < p.de - 0.3, 'lejos de la puerta de la logia'); assert.ok(meson[3] - q.rect[3] >= 0.35, 'más corto que el mesón, para no topar con la cabeza');
  const fuego = hoy.muebles.find((x) => x.tipo === 'encimera').rect; assert.ok(fuego[0] - q.rect[2] > 1.5, 'lejos del fuego'); assert.ok(altoTecho(hoy, 0.1) - hoy.cieloRaso.bajo - q.alto > 0.15, 'cabe bajo el cielo');
});

test('El comedor queda lejos del baño de visitas y la TV frente al sofá', () => {
  const p = hoy.muros.find((w) => w.id === 'pasillo-cerro').vanos.find((v) => v.recinto === 'Baño de visitas'), puerta = [(p.de + p.a) / 2, 3.16], medio = (q) => [(q.rect[0] + q.rect[2]) / 2, (q.rect[1] + q.rect[3]) / 2], lejos = (q) => Math.hypot(medio(q)[0] - puerta[0], medio(q)[1] - puerta[1]);
  const mesa = hoy.muebles.find((q) => q.tipo === 'mesa' && !q.fuera), [sofa] = hoy.muebles.filter((q) => q.tipo === 'sofa'), tv = hoy.muebles.find((q) => q.tipo === 'tv' && q.rect[0] > pieza('pasillo')[2]); assert.ok(lejos(mesa) > lejos(sofa) + 1.5);
  assert.equal(sofa.espalda, 'E'); assert.ok(tv.rect[2] < sofa.rect[0] && Math.abs(medio(tv)[1] - medio(sofa)[1]) < 0.35, 'al frente'); const ojos = sofa.rect[0] + 0.45 - tv.rect[2]; assert.ok(ojos > 2.4 && ojos < 3.2, `a ${ojos.toFixed(2)} m`);
  assert.equal(hoy.muros.find((w) => w.id === 't-d3-living').vanos.length, 0, 'muro entero');
});

test('Los clósets son parte de los muros, de piso a cielo', () => {
  const closets = hoy.muebles.filter((q) => q.tipo === 'closet'), muros = hoy.muros.map((w) => { const t = tramo(w), e = t.esp / 2; return t.h ? [t.ini - e, t.fijo - e, t.fin + e, t.fijo + e] : [t.fijo - e, t.ini - e, t.fijo + e, t.fin + e]; });
  assert.equal(closets.length, 5);
  for (const q of closets) {
    const [a, b, c, d] = q.rect, [caja] = cajas(q), x = q.espalda === 'N' || q.espalda === 'S', fondo = q.espalda === 'S' ? d : b; assert.ok(q.obra); cerca(caja.z1, hoy.alturas.cielo, 'llega al cielo');
    // Por atrás y por los dos costados toca un muro: no queda ningún lado a la vista.
    const toca = ([e, f, g, h]) => muros.some(([i, j, k, l]) => i <= e + 0.011 && k >= g - 0.011 && j <= f + 0.011 && l >= h - 0.011);
    const lados = x ? [[a, fondo, c, fondo], [a, b, a, d], [c, b, c, d]] : [[a, b, a, d], [a, b, c, b], [a, d, c, d]]; const entero = ([e, f, g, h]) => toca([e, f, g, h]) || (e === g && f < 4.48 && h > 4.48 && toca([e, f, g, 4.48]) && toca([e, 4.48, g, h])); /* el muro de la suite son dos, que se juntan en 4,48 */ lados.forEach((l, i) => assert.ok(entero(l), `clóset ${q.rect}: lado ${i} a la vista`));
  }
  // Los muros nuevos no tapan marcos de puertas ni muebles.
  const nuevos = hoy.muros.filter((w) => /^closet-/.test(w.id)); assert.equal(nuevos.length, 5);
  for (const v of hoy.muros.find((w) => w.id === 'pasillo-frente').vanos) for (const w of nuevos.filter((n) => n.de[1] === 4.48)) assert.ok(w.de[0] - w.esp / 2 >= v.a + 0.07 || w.de[0] + w.esp / 2 <= v.de - 0.07, `${w.id} topa con el marco de ${v.recinto}`);
  for (const w of nuevos) { const r = muros[hoy.muros.indexOf(w)]; for (const q of hoy.muebles) assert.ok(!(Math.min(q.rect[2], r[2]) - Math.max(q.rect[0], r[0]) > 0.041 && Math.min(q.rect[3], r[3]) - Math.max(q.rect[1], r[1]) > 0.005), `${w.id} choca con ${q.tipo}`); }
});

/* ---------- Baños y logia ---------- */
test('En el baño 2 el WC y el lavamanos van en la misma pared y el otro lado queda libre', () => {
  const [a, , c] = pieza('bano-2'), l = suyos('bano-2'), de = (t) => l.find((q) => q.tipo === t), wc = de('wc').rect, lava = de('vanitorio').rect, ducha = de('ducha').rect, eje = (wc[1] + wc[3]) / 2;
  assert.deepEqual([de('wc').espalda, de('vanitorio').espalda], ['O', 'O']); assert.ok(wc[0] - a <= 0.05 && lava[0] - a <= 0.05 && ducha[0] - a <= 0.05, 'los tres contra el mismo muro');
  assert.ok(eje - ducha[3] >= 0.4 - 1e-9 && lava[1] - eje >= 0.4, 'espacio a los lados del WC'); cerca(lava[3] - lava[1], 1.08, 'el mueble no se achica'); assert.ok(c - Math.max(wc[2], lava[2]) >= 1.4, 'paso libre');
  const puerta = vano('pasillo-cerro', 'Baño 2'); assert.ok(de('ducha').puerta && !de('tina'), 'shower door y sin tina'); assert.ok(puerta.de >= Math.max(wc[2], lava[2]) + 0.3, 'se entra derecho');
});

test('Los tres baños van con cerámica de piso a cielo por las cuatro paredes', () => {
  const c = ceramicas(hoy); assert.equal(lisos(hoy).length, 0); assert.deepEqual([...hoy.interior.lisos].sort(), ['bano-2', 'bano-suite', 'visitas', 'wc-visitas']);
  for (const r of hoy.recintos.filter((q) => hoy.interior.lisos.includes(q.id))) {
    const [[a, b, d, e]] = r.rects, suya = c.filter((q) => q.x0 >= a - 0.001 && q.x1 <= d + 0.001 && q.y0 >= b - 0.001 && q.y1 <= e + 0.001);
    for (const [lado, l] of [['N', suya.filter((q) => q.y0 < b + 0.001 && q.x1 - q.x0 > 0.02)], ['S', suya.filter((q) => q.y1 > e - 0.001 && q.x1 - q.x0 > 0.02)], ['O', suya.filter((q) => q.x0 < a + 0.001 && q.y1 - q.y0 > 0.02)], ['E', suya.filter((q) => q.x1 > d - 0.001 && q.y1 - q.y0 > 0.02)]]) {
      assert.ok(l.length && Math.max(...l.map((q) => q.z1)) === hoy.alturas.cielo && Math.min(...l.map((q) => q.z0)) === 0, `${r.nombre}, lado ${lado}`);
    }
  }
  // La cerámica rodea las ventanas del cerro, no las tapa.
  for (const q of c) for (const v of hoy.muros.find((w) => w.id === 'norte').vanos.filter((k) => k.tipo === 'ventana')) assert.ok(q.y0 > 0.12 || q.x1 <= v.de + 1e-6 || q.x0 >= v.a - 1e-6 || q.z1 <= v.ante + 1e-6 || q.z0 >= v.dintel - 1e-6, `tapa la ventana de ${v.recinto}`);
  for (const [tipo, lado] of [['tina', 'O'], ['ducha', 'N'], ['congelador', 'N']]) for (const q of hoy.muebles.filter((k) => k.tipo === tipo)) assert.equal(espaldaDe(q, hoy), lado, `${tipo}: la espalda contra su muro`);
});

test('Los paneles solares van sobre los autos y caben en el techo', () => {
  const t = hoy.techoAutos, ps = paneles(t), autos = hoy.exterior.find((e) => e.tipo === 'autos').rect; assert.equal(ps.length, 15);
  for (const [a, b, c, d] of ps) assert.ok(a >= autos[0] && b >= t.rect[1] && c <= t.rect[2] && d <= t.rect[3]);
  ps.forEach((p, i) => ps.slice(i + 1).forEach((q) => assert.ok(!seTopan(p, q))));
});

test('El baño de la suite queda con una ventana, un lavamanos y el espejo a su medida', () => {
  const suyas = hoy.muros.flatMap((w) => w.vanos).filter((v) => v.tipo === 'ventana' && /^Baño suite/.test(v.recinto)), [a, b, c, d] = hoy.recintos.find((r) => r.id === 'bano-suite').rects[0];
  const sobre = hoy.muros.flatMap((w) => w.vanos).filter((v) => v.recinto === 'Baño suite, sobre la tina'); assert.deepEqual([suyas.length, sobre.length, suyas[0].abre, sobre[0].abre], [2, 1, 'proyectante', undefined], 'V63: una que se abre y la que era del vestidor, fija'); 
  const van = hoy.muebles.filter((q) => q.tipo === 'vanitorio' && q.rect[0] < c && q.rect[1] < d); assert.equal(van.length, 1);
  const { rect: r, espejo } = van[0], luz = hoy.electrico.luces.find((l) => l.id === 'espejo-suite'), tina = hoy.muebles.find((q) => q.tipo === 'tina').rect;
  cerca(r[2] - r[0], 1.2, 'largo del vanitorio'); cerca((r[0] + r[2]) / 2, luz.focos[0][0], 'la luz va al centro'); assert.deepEqual(espejo, [1, 2]); assert.ok(luz.alto > espejo[1] && luz.alto < 2.2, 'la luz va sobre el espejo');
  const puerta = vano('t-bano-suite', 'Baño suite'); assert.ok(r[0] - puerta.a >= 0.4 && puerta.de - tina[2] >= 0.2 && r[3] <= d && r[2] <= c, 'la puerta cabe entre la tina y el lavamanos');
});

test('La estufa va al centro del living comedor y todo el frente es simétrico', () => {
  const [a, , c] = hoy.recintos.find((r) => r.id === 'comun').rects[1], medio = (a + c) / 2, vs = hoy.muros.find((w) => w.id === 'frente').vanos.filter((v) => v.de > a), e = hoy.muebles.find((q) => q.tipo === 'estufa'), igual = (l, t) => { const s = l.map((x) => +(x - medio).toFixed(3)).sort((p, q) => p - q); s.forEach((x, i) => cerca(x, -s[s.length - 1 - i], t)); };
  cerca((e.rect[0] + e.rect[2]) / 2, medio, 'estufa'); cerca(e.ducto.en[0], medio, 'tubo'); for (const l of [vs.filter((v) => !esAlta(v)), vs.filter(esAlta)]) { assert.equal(l.length, 2); igual(l.flatMap((v) => [v.de, v.a]), 'ventanas'); }
  igual(vs.filter((v) => v.hoja).flatMap((v) => [v.hoja.de, v.hoja.a]), 'hojas que se abren'); if (hoy.vigas) igual(hoy.vigas.tramos.map(([x]) => x).filter((x) => x > a), 'vigas'); /* la de acero va escondida y se corre 28 cm por el tubo de la estufa */ igual(hoy.cieloRaso.focos.filter(([x, y]) => x > a && y > 6).map(([x]) => x), 'focos');
  const mesa = hoy.muebles.find((q) => q.tipo === 'mesa' && !q.fuera).rect, v = vs.find((q) => q.recinto === 'Comedor'); cerca((mesa[0] + mesa[2]) / 2, (v.de + v.a) / 2, 'la mesa, al centro de su ventana');
  const separa = ([p, q, r, s], [f, g, h, i]) => Math.hypot(Math.max(f - r, 0, p - h), Math.max(g - s, 0, q - i)), frente = [e.rect[0], e.rect[1] - 1.5, e.rect[2], e.rect[1]];
  for (const q of hoy.muebles.filter((k) => !k.fuera && !['estufa', 'tv'].includes(k.tipo) && k.rect[0] > a && k.rect[1] > 4.5)) { assert.ok(separa(frente, q.rect) > 0.03, `${q.tipo} frente a la estufa`); assert.ok(separa(e.rect, q.rect) >= 0.8, `${q.tipo} a ${separa(e.rect, q.rect).toFixed(2)} m de la estufa`); }
});

test('Ningún vidrio es opaco, tampoco en los baños (Andrés)', () => { for (const v of hoy.muros.flatMap((w) => w.vanos)) assert.ok(!v.traslucido, v.recinto); });

test('Lavadora y secadora lado a lado con un mueble encima, y el congelador sigue bajo el mesón', () => {
  const [L, S] = hoy.muebles.filter((q) => q.tipo === 'lavadora'), a = hoy.muebles.find((q) => q.tipo === 'aereo' && q.espalda === 'S'), meson = hoy.muebles.find((q) => q.tipo === 'meson' && q.rect[0] < 12.6), c = hoy.muebles.find((q) => q.tipo === 'congelador'), [e, , g] = pieza('logia');
  assert.ok(L.rect[2] <= S.rect[0] && L.rect[1] === S.rect[1] && L.rect[0] >= e && S.rect[2] <= g, 'caben una al lado de la otra'); for (const q of [L, S]) assert.ok(q.rect[2] - q.rect[0] >= 0.6 && !hoy.muebles.some((x) => x !== q && x !== a && x.rect[0] < q.rect[2] && x.rect[2] > q.rect[0] && x.rect[1] < q.rect[1] && x.rect[3] > q.rect[1] - 1), 'un metro libre para abrirlas');
  assert.ok(a.rect[0] <= L.rect[0] + 0.01 && a.rect[2] >= S.rect[2] - 0.01 && a.base - 0.85 >= 0.5 && a.alto < hoy.alturas.cielo, 'el mueble cubre las dos');
  assert.ok(c.bajo && c.rect[0] >= meson.rect[0] && c.rect[2] <= meson.rect[2] - 0.14, 'congelador bajo el mesón, con lugar para las cañerías');
});

test('El lavavajillas va en la cocina, bajo el mesón y al lado del lavaplatos, no en la logia (Andrés)', () => {
  const l = hoy.muebles.filter((q) => q.tipo === 'lavavajillas'), [q] = l, pila = hoy.muebles.find((x) => x.tipo === 'lavaplatos').rect, isla = hoy.muebles.find((x) => x.tipo === 'isla').rect, en = hoy.electrico.puntos.find((p) => /^Lavavajillas/.test(p.para)).en;
  assert.equal(l.length, 1); assert.ok(q.rect[0] > pieza('logia')[2] && q.rect[2] - q.rect[0] >= 0.6 - 1e-9, 'en la cocina, de 60 cm');
  assert.ok(pila[0] - q.rect[2] >= 0 && pila[0] - q.rect[2] < 0.1, 'junto al lavaplatos'); assert.ok(en[0] > q.rect[0] && en[0] < q.rect[2], 'con su enchufe detrás'); assert.ok(isla[1] - q.rect[3] >= 1.1, 'espacio para abrirlo');
});

test('El vestidor tiene una ventana que se abre, libre de los clósets', () => {
  const v = vano('costado', 'Vestidor'), closets = suyos('vestidor').filter((q) => q.tipo === 'closet'); assert.equal(v.abre, 'proyectante'); assert.equal(closets.length, 3);
  for (const { rect: [a, b, , d] } of closets) assert.ok(a > 0.5 || d <= v.de - 0.1 || b >= v.a + 0.1, 'ningún clóset la tapa');
});

test('Los clósets del vestidor (V63) traen repisas, colgadores y cajones, suman 5,4 m o más y con las puertas abiertas se pasa', () => {
  const l = suyos('vestidor').filter((q) => q.tipo === 'closet'), sur = l.find((q) => q.espalda === 'S'), norte = l.filter((q) => q.espalda === 'N'); assert.deepEqual(sur.adentro, ['largo', 'cajones', 'doble']);
  assert.ok(l.reduce((s, q) => s + q.rect[2] - q.rect[0], 0) >= 5.4); for (const q of l) { cerca(q.rect[3] - q.rect[1], 0.6, 'fondo para colgar'); const modulo = (q.rect[2] - q.rect[0]) / q.adentro.length; assert.ok(modulo >= 0.85 && modulo <= 1.01, 'módulos'); }
  for (const q of norte) assert.ok(sur.rect[1] - q.rect[3] - 2 * 0.5 >= 0.6, 'se pasa con una puerta abierta a cada lado');
  assert.ok(sur.rect[0] - pieza('vestidor')[0] >= 1.1, 'el paso al dormitorio');
});

test('El techo de la suite se apoya en el muro del baño y en el panel detrás del clóset (V63), y el cálculo previo cumple', () => {
  const Q = hoy.estructura.metalcon, y = (id) => hoy.muros.find((w) => w.id === id).de[1], [b, p] = [y('t-bano-suite'), y('t-paso-dorm')], lineas = new Set([-0.045, b, p, 9.045]);
  assert.ok(p - suyos('vestidor').find((q) => q.espalda === 'S').rect[3] < 0.07, 'pegado al clóset');
  const suite = Q.vigas.filter((v) => v.x.every((x) => x < 4.1)); assert.equal(suite.length, 3); for (const v of suite) assert.ok(v.y.every((q) => lineas.has(q)), v.nombre);
  for (const u of [b, p]) assert.ok(Q.cimiento.tramos.some((t) => t[1] === u && t[3] === u), `cimiento en ${u}`);
  const t = readFileSync(new URL(`../docs/revision/calculos/estructura/verifica${hoy.id.slice(1)}.txt`, import.meta.url), 'utf8'); assert.match(t, new RegExp(`muros en y = ${b}:`)); assert.match(t, new RegExp(`muros en y = ${p}:`)); assert.ok(t.trim().endsWith('TODO CUMPLE'));
});

test('Todas las puertas interiores van escondidas en la pared, con pomo, y al abrir no topan con nada', () => {
  // La del WC de visitas no: queda adentro de ese baño, entre dos paredes de cerámica (ver v54.test).
  const puertas = hoy.muros.filter((w) => !w.ext).flatMap((w) => w.vanos.filter((v) => v.tipo !== 'ventana' && v.recinto !== 'WC de visitas').map((v) => ({ ...v, w }))); assert.equal(puertas.length, 8);
  for (const p of puertas) {
    const h = p.w.de[1] === p.w.a[1], fijo = h ? p.w.de[1] : p.w.de[0], filas = p.dintel / hoy.interior.tabla;
    assert.ok(p.tipo === 'puerta' && p.oculta && Math.abs(p.cara) === 1 && p.giro === -p.cara, `${p.recinto}: a ras del lado que se ve y abre hacia el otro`); cerca(filas, Math.round(filas), `${p.recinto}: la junta cae entre dos tablas`);
    // Por el lado que se ve hay pared de tabla, no cerámica.
    const medio = (p.de + p.a) / 2, ve = fijo + p.cara * 0.2, [x, y] = h ? [medio, ve] : [ve, medio], r = hoy.recintos.find((q) => q.rects.some(([a, b, c, d]) => x > a && x < c && y > b && y < d)); assert.ok(r && !hoy.interior.lisos.includes(r.id), `${p.recinto}: se ve desde ${r?.id}`);
    // La hoja barre un cuarto de círculo desde la bisagra, 2 cm por dentro de su cara.
    const eje = p[p.bisagra], s = p.bisagra === 'a' ? -1 : 1, radio = p.a - p.de, o = fijo + p.cara * 0.02;
    for (let g = 0; g <= 90; g += 5) for (let k = 0.1; k <= 1; k += 0.1) { const l = eje + s * radio * k * Math.cos((g * Math.PI) / 180), t = o + p.giro * radio * k * Math.sin((g * Math.PI) / 180), [u, v] = h ? [l, t] : [t, l];
      for (const q of hoy.muebles.filter((m) => !m.fuera && m.tipo !== 'alfombra')) assert.ok(!(u > q.rect[0] && u < q.rect[2] && v > q.rect[1] && v < q.rect[3]), `${p.recinto}: la hoja topa con ${q.tipo}`); }
  }
  // Baño 2: el interruptor queda al lado del pomo y el toallero, fuera de la puerta abierta y lejos del agua.
  const bano = puertas.find((p) => p.recinto === 'Baño 2'), i = hoy.electrico.interruptores.find((x) => x.donde === 'Baño 2').en, t = hoy.electrico.puntos.find((x) => /^Toallero/.test(x.para) && x.en[0] > 6).en, ducha = hoy.muebles.find((q) => q.tipo === 'ducha').rect;
  assert.ok(bano.de - i[0] < 0.25 && i[0] < bano.de); assert.ok(t[1] < 3.18 - (bano.a - bano.de) - 0.25 && t[1] - ducha[3] >= 0.6);
});
