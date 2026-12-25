// Lo que Andrés decidió tiene que seguir cumpliéndose en la última versión (`hoy`). Quedan solo las últimas cinco: ninguna prueba depende de una más vieja.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { cajas, techosCostado, paneles, perfiles, area, esAlta, altoTecho, altoCieloRaso, vigaOculta, altoTerreno, aLaObra, seQueda, fondoCasa, largoCasa, dentroDe, centroFuego, altoMuro, altoVano, tramo, proyectar, recintosDelCorte, techos, guias } from '../publico/geometria.js';
import { plantar, ESPECIES, PROPIOS } from '../publico/bosque.js';
import { paradas } from '../publico/tresd.js';
import { ceramicas, espaldaDe, lisos } from '../publico/enseres.js';
import { terreno, excavacion, guia } from '../publico/dibujo.js';
import { ficha, ultima } from '../herramientas/ficha.mjs';

const leer = (f) => JSON.parse(readFileSync(new URL(`../modelo/${f}`, import.meta.url)));
const archivos = readdirSync(new URL('../modelo/', import.meta.url)).filter((f) => /^v\d+\.json$/.test(f)), hoy = leer(`${ultima()}.json`);
const cerca = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.006, `${msg}: ${a} ≠ ${b}`);
const seTopan = (p, q) => Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > 0.005 && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > 0.005;
const pieza = (id) => hoy.recintos.find((r) => r.id === id).rects[0], vano = (id, recinto) => hoy.muros.find((w) => w.id === id).vanos.find((v) => v.recinto === recinto);
const suyos = (id) => { const [a, b, c, d] = pieza(id); return hoy.muebles.filter(({ rect: [e, f, g, h] }) => e >= a - 0.01 && f >= b - 0.01 && g <= c + 0.01 && h <= d + 0.01); }, uno = (l, tipo) => l.find((q) => q.tipo === tipo).rect;

test('Se guardan las últimas cinco versiones (Andrés)', () => { assert.ok(archivos.length <= 5, `hay ${archivos.length}: borrar la más vieja, queda en git`); });

/* ---------- Reglas para cada versión ---------- */
test('Ningún vidrio alto toca una viga', () => {
  for (const f of archivos) {
    const n = leer(f), g = n.vigas, medio = g.ancho / 2;
    let revisadas = 0;
    for (const w of n.muros) for (const v of w.vanos.filter(esAlta)) for (const [x, y0, y1] of g.tramos) {
      const t = tramo(w), llega = t.h ? [y0, y1].filter((y) => Math.abs(y - t.fijo) <= t.esp && x + medio > v.de && x - medio < v.a) : Math.abs(x - t.fijo) <= t.esp / 2 + medio ? [y0, y1] : [];
      for (const y of llega) { revisadas++; const bajo = altoTecho(n, y) - n.alturas.espesorTecho - g.alto; assert.ok(bajo - Math.max(v.dintel, v.dintelA ?? 0) >= 0.1, `${f} ${v.recinto}: viga en x ${x} a ${(bajo - v.dintel).toFixed(2)} m del vidrio`); }
    }
    assert.ok(revisadas >= 9, `${f}: ${revisadas} encuentros revisados`);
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
    for (const q of n.muebles.filter((x) => x.sobre && !['aereo', 'calefont'].includes(x.tipo))) assert.ok(n.muebles.some((x) => x.tipo === 'meson' && x.rect[0] <= q.rect[0] && x.rect[1] <= q.rect[1] && x.rect[2] >= q.rect[2] && x.rect[3] >= q.rect[3]), `${q.tipo} fuera del mesón`);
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
    assert.ok(n.vigas.tramos.length && n.vigas.tramos.every((v) => vigaOculta(n, v)), `${f}: viga a la vista`);
    assert.ok(n.cieloRaso.bajo > n.vigas.alto && n.cieloInclinado.includes('dorm-1'), `${f}: el cielo tapa las vigas y sigue la pendiente`);
    for (const w of n.muros.filter((q) => q.ext)) for (const v of w.vanos.filter(esAlta)) { const t = tramo(w); for (const l of [v.de, v.a]) assert.ok(altoCieloRaso(n, t.h ? t.fijo - t.esp / 2 : l) - altoVano(v, l) >= 0.1, `${f}: ${v.recinto} topa el cielo`); }
    const suyos = n.cieloRaso.focos.filter(([x, y]) => d1.some(([a, b, c, d]) => x > a && x < c && y > b && y < d)), cama = n.muebles.find((q) => q.tipo === 'cama' && d1.some(([a, b, c, d]) => q.rect[0] >= a && q.rect[2] <= c && q.rect[1] >= b && q.rect[3] <= d)).rect;
    assert.ok(suyos.length >= (n.electrico?.foco ? 2 : 4), `${f}: focos del dormitorio principal`); // desde la V47 son más potentes
    for (const [x, y] of suyos) {
      assert.ok(d1.some(([a, b, c, d]) => x - a >= 0.3 && c - x >= 0.3 && y - b >= 0.3 && d - y >= 0.3), `foco ${x}, ${y} pegado a un muro`);
      assert.ok(!(x > cama[0] && x < cama[2] && y > cama[1] && y < cama[3]), `foco ${x}, ${y} sobre la cama`);
      for (const [g, y0, y1] of n.vigas.tramos) assert.ok(y < y0 || y > y1 || Math.abs(x - g) >= n.vigas.ancho / 2 + 0.07, `foco ${x}, ${y} bajo una viga`);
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
  for (const r of cerro) { cerca(r[3] - r[1], 3, 'fondo hacia el cerro'); assert.ok(r[3] < b); }
  for (const r of camas) assert.ok(r[3] - r[1] >= 4.3 && r[1] > d); assert.ok(area(camas) > 1.35 * area(cerro), 'habitaciones más grandes');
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
  cerca(q.de - p.a, 2.5, 'entre ventanas'); cerca((tv[1] + tv[3]) / 2, (p.de + q.a) / 2, 'TV al medio'); cerca((tv[1] + tv[3]) / 2, (cama[1] + cama[3]) / 2, 'TV frente a la cama');
  assert.equal(hoy.muebles.filter((x) => x.tipo === 'tina').length, 1);
  assert.ok(hoy.muebles.some((x) => x.tipo === 'ducha' && x.puerta), 'el otro baño, con puerta de vidrio');
  const logia = hoy.muros.find((w) => w.id === 'norte').vanos.filter((v) => v.recinto === 'Logia').map((v) => v.tipo);
  assert.deepEqual(logia.sort(), ['puerta', 'ventana']);
  // Paso recto y techado desde los autos hasta la puerta, y vidrios altos que no tocan el cielo.
  const t = hoy.techoAutos, y0 = Math.max(...hoy.muebles.filter((x) => x.fuera).map((x) => x.rect[3]), hoy.divisor.rect[3]);
  assert.ok(t.pilares[1][1] - y0 >= 1.5 && entrada.a - y0 >= 0.5);
  const alto = hoy.muros.find((w) => w.id === 'frente').vanos.filter(esAlta).at(-1);
  assert.ok(altoCieloRaso(hoy, 8.9) - alto.dintel >= 0.1 && altoCieloRaso(hoy, alta.de) - alta.dintel >= 0.1);
  for (const [x, y] of hoy.cieloRaso.focos) for (const [g, a, b] of hoy.vigas.tramos) assert.ok(y < a || y > b || Math.abs(x - g) >= 0.13, `foco ${x}, ${y} bajo una viga`);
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
    assert.ok(queda <= cerro + 1e-9 && queda >= 0);
    if (aLaObra(hoy, x, y) <= 1) assert.equal(queda, 0, `${x}, ${y}`);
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
  assert.ok(abren.reduce((s, v) => s + m2(hoja(v)), 0) < 0.25 * vs.reduce((s, v) => s + m2(v), 0), 'menos de un cuarto del vidrio se abre');
  for (const v of abren.filter((x) => x.hoja)) assert.ok(v.hoja.de >= v.de && v.hoja.a <= v.a && v.hoja.ante >= v.ante && v.hoja.ante < v.dintel && v.hoja.ante >= 0.8, `${v.recinto}: hoja dentro de su ventana y a 80 cm o más del piso`);
  assert.ok(vs.filter((v) => esAlta(v) || v.muro === 'autos').every((v) => !v.hoja && !v.abre), 'los vidrios altos y los de la terraza van fijos');
  // Cada pieza se ventila, y el aire cruza: hay hojas en el muro del cerro y en el del frente.
  for (const r of ['Baño suite', 'Baño 2', 'Vestidor', 'Estudio', 'Logia', 'Cocina', 'Comedor', 'Living', 'Dormitorio principal', 'Dormitorio Alicia', 'Dormitorio 3']) assert.ok(abren.some((v) => v.recinto === r), `${r} sin ventana que se abra`);
  for (const id of ['norte', 'frente', 'costado']) assert.ok(abren.filter((v) => v.muro === id).length >= 2, id);
});

test('Cada dormitorio tiene una hoja que se abre de lado y deja salir', () => {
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
  cerca(medio, (cama.rect[1] + cama.rect[3]) / 2, 'centro de la TV y de la cama'); cerca(medio, (i.a + d.de) / 2, 'centro entre las ventanas'); cerca(medio, (dorm[1] + dorm[3]) / 2, 'centro del dormitorio');
});

test('Dormitorio principal: cama de 200 × 200 con un velador de 50 × 40 a cada lado, y se pasa bien alrededor', () => {
  const [, b, c, d] = pieza('dorm-1'), l = suyos('dorm-1'), cama = l.find((q) => q.tipo === 'cama').rect, tv = l.find((q) => q.tipo === 'tv').rect, [v1, v2] = l.filter((q) => q.tipo === 'velador').map((q) => q.rect);
  cerca(cama[2] - cama[0] - 0.05, 2, 'largo del colchón, sin el respaldo'); cerca(cama[3] - cama[1], 2, 'ancho del colchón');
  for (const v of [v1, v2]) { cerca(v[3] - v[1], 0.5, 'ancho del velador'); cerca(v[2] - v[0], 0.4, 'fondo del velador'); cerca(v[2], c, 'contra el muro'); }
  cerca((cama[1] + cama[3]) / 2, (tv[1] + tv[3]) / 2, 'frente a la TV'); assert.ok(v1[3] <= cama[1] && v2[1] >= cama[3], 'uno a cada lado');
  assert.ok(cama[1] - b >= 1.1 && d - cama[3] >= 1.1, 'paso a los lados'); assert.ok(v1[1] - b >= 0.6 && d - v2[3] >= 0.6, 'entre velador y muro'); assert.ok(cama[0] - tv[2] >= 1.8, 'a los pies');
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

test('Estudio: escritorio de muro a muro, cama con el respaldo hacia el pasillo, sin clóset y con el piso libre', () => {
  const l = suyos('estudio'), [a, b, c, d] = pieza('estudio'), mesa = uno(l, 'escritorio'), cama = l.find((q) => q.tipo === 'divan'), puerta = vano('pasillo-cerro', 'Estudio');
  assert.ok(c - a - (mesa[2] - mesa[0]) < 0.1, 'escritorio de muro a muro'); assert.ok(cama.espalda === 'S' && d - cama.rect[3] < 0.1 && cama.rect[2] - cama.rect[0] >= 1.95);
  assert.ok(cama.rect[1] - mesa[3] >= 1.3, 'espacio entre la cama y el escritorio');
  const ancho = puerta.a - puerta.de; for (const q of l) assert.ok(!seTopan(q.rect, [puerta.de, d - ancho, puerta.a, d]), `${q.tipo} topa con la puerta`);
  assert.deepEqual(l.map((q) => q.tipo).sort(), ['divan', 'escritorio', 'silla']);
});

test('Cocina en L con ventana al quincho y recibidor abierto en la entrada', () => {
  const [, ala] = hoy.muebles.filter((q) => q.tipo === 'meson' && q.rect[0] > 12.8), v = vano('autos', 'Cocina, al quincho'), entrada = vano('autos', 'Entrada'), L = largoCasa(hoy);
  assert.ok(v.de >= ala.rect[1] && v.a <= ala.rect[3] && v.ante >= 1 && !v.abre && !v.hoja, 'fija y sobre el mesón'); assert.ok(hoy.quincho.fuego[0] - L - 0.1 >= 2.5, 'lejos del fuego');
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
  const q = hoy.muebles.find((x) => x.tipo === 'aereo' && x.espalda === 'N'), v = hoy.muros.find((w) => w.id === 'norte').vanos.find((x) => x.recinto === 'Cocina'), p = hoy.muros.find((w) => w.id === 't-logia-cocina').vanos[0], meson = hoy.muebles.find((x) => x.tipo === 'meson' && x.rect[0] === 12.82).rect;
  assert.ok(q.rect[2] < v.de && v.de - q.rect[2] >= 0.08, 'a la izquierda, sin tocar el vidrio'); assert.deepEqual([q.base, q.alto], [v.ante, v.dintel]); assert.ok(Math.abs(q.base - 0.9 - hoy.interior.salpicadero) < 1e-9, 'parte donde termina la cerámica');
  assert.ok(q.rect[3] < p.de - 0.3, 'lejos de la puerta de la logia'); assert.ok(meson[3] - q.rect[3] >= 0.35, 'más corto que el mesón, para no topar con la cabeza');
  const fuego = hoy.muebles.find((x) => x.tipo === 'encimera').rect; assert.ok(fuego[0] - q.rect[2] > 1.5, 'lejos del fuego'); assert.ok(altoTecho(hoy, 0.1) - hoy.cieloRaso.bajo - q.alto > 0.15, 'cabe bajo el cielo');
});

test('El comedor queda lejos del baño de visitas y la TV frente al sofá', () => {
  const p = hoy.muros.find((w) => w.id === 't-logia-hall').vanos[0], puerta = [(p.de + p.a) / 2, 3.16], medio = (q) => [(q.rect[0] + q.rect[2]) / 2, (q.rect[1] + q.rect[3]) / 2], lejos = (q) => Math.hypot(medio(q)[0] - puerta[0], medio(q)[1] - puerta[1]);
  const mesa = hoy.muebles.find((q) => q.tipo === 'mesa' && !q.fuera), [sofa] = hoy.muebles.filter((q) => q.tipo === 'sofa'), tv = hoy.muebles.find((q) => q.tipo === 'tv' && q.rect[0] > 10); assert.ok(lejos(mesa) > lejos(sofa) + 1.5);
  assert.equal(sofa.espalda, 'E'); assert.ok(tv.rect[2] < sofa.rect[0] && Math.abs(medio(tv)[1] - medio(sofa)[1]) < 0.35, 'al frente'); const ojos = sofa.rect[0] + 0.45 - tv.rect[2]; assert.ok(ojos > 2.4 && ojos < 3.2, `a ${ojos.toFixed(2)} m`);
  assert.equal(hoy.muros.find((w) => w.id === 't-d3-living').vanos.length, 0, 'muro entero');
});

test('Los clósets son parte de los muros, de piso a cielo', () => {
  const closets = hoy.muebles.filter((q) => q.tipo === 'closet'), muros = hoy.muros.map((w) => { const t = tramo(w), e = t.esp / 2; return t.h ? [t.ini - e, t.fijo - e, t.fin + e, t.fijo + e] : [t.fijo - e, t.ini - e, t.fijo + e, t.fin + e]; });
  assert.equal(closets.length, 3);
  for (const q of closets) {
    const [a, b, c, d] = q.rect, [caja] = cajas(q), x = q.espalda === 'N'; assert.ok(q.obra); cerca(caja.z1, hoy.alturas.cielo, 'llega al cielo');
    // Por atrás y por los dos costados toca un muro: no queda ningún lado a la vista.
    const toca = ([e, f, g, h]) => muros.some(([i, j, k, l]) => i <= e + 0.011 && k >= g - 0.011 && j <= f + 0.011 && l >= h - 0.011);
    const lados = x ? [[a, b, c, b], [a, b, a, d], [c, b, c, d]] : [[a, b, a, d], [a, b, c, b], [a, d, c, d]]; lados.forEach((l, i) => assert.ok(toca(l), `clóset ${q.rect}: lado ${i} a la vista`));
  }
  // Los muros nuevos no tapan marcos de puertas ni muebles.
  const nuevos = hoy.muros.filter((w) => /^closet-/.test(w.id)); assert.equal(nuevos.length, 3);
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

test('Baño de visitas con la puerta al hall, antes del pasillo; la hoja y la de la logia giran libres', () => {
  const bano = vano('t-logia-hall', 'Baño de visitas'), logia = vano('t-logia-cocina', 'Logia'); assert.ok(bano.de >= pieza('pasillo')[2] + 0.4, 'fuera del pasillo');
  // Baño: la hoja cuelga 8 cm adentro del muro y al girar no toca el lavamanos ni el WC; el hall queda libre.
  const [a, b, c, d] = pieza('visitas'), eje = [bano.a, d + 0.08], radio = bano.a - bano.de, dentro = hoy.muebles.filter((q) => ['wc', 'lavamanos'].includes(q.tipo) && q.rect[0] >= a && q.rect[1] >= b && q.rect[2] <= c && q.rect[3] <= d);
  assert.equal(dentro.length, 2); assert.equal(bano.bisagra, 'a', 'se apoya en el muro de la cocina');
  for (const q of dentro) { const [e, f, g, h] = q.rect, lejos = Math.hypot(Math.max(e - eje[0], 0, eje[0] - g), Math.max(f - eje[1], 0, eje[1] - h)); assert.ok(lejos >= radio + 0.08, `${q.tipo} queda a ${lejos.toFixed(2)} m de la bisagra`); }
  const wc = dentro.find((q) => q.tipo === 'wc').rect, lava = dentro.find((q) => q.tipo === 'lavamanos').rect, centro = (wc[1] + wc[3]) / 2; assert.ok(centro - b >= 0.4 && d - centro >= 0.4, 'espacio a los lados del WC'); assert.ok(d - lava[3] >= 0.6, 'espacio para usar el lavamanos'); assert.ok(wc[0] - a < 0.05 && c - wc[2] >= 0.6, 'el WC va contra la logia, con lugar al frente');
  // Logia: la hoja abierta queda junto al muro del baño, sin topar el mesón, y la puerta no se achica.
  const suelo = pieza('logia'), meson = hoy.muebles.find((q) => q.pellet).rect; cerca(logia.a - logia.de, 1.04, 'ancho'); assert.ok(logia.bisagra === 'a' && logia.a <= suelo[3] && logia.de >= meson[3] + 0.1, 'gira libre'); assert.ok(suelo[3] - meson[3] >= 1.2, 'paso de la cocina al cerro');
});

test('Los tres baños van con cerámica de piso a cielo por las cuatro paredes', () => {
  const c = ceramicas(hoy); assert.equal(lisos(hoy).length, 0); assert.equal(hoy.interior.lisos.length, 3);
  for (const r of hoy.recintos.filter((q) => hoy.interior.lisos.includes(q.id))) {
    const [[a, b, d, e]] = r.rects, suya = c.filter((q) => q.x0 >= a - 0.001 && q.x1 <= d + 0.001 && q.y0 >= b - 0.001 && q.y1 <= e + 0.001);
    for (const [lado, l] of [['N', suya.filter((q) => q.y0 < b + 0.001 && q.x1 - q.x0 > 0.02)], ['S', suya.filter((q) => q.y1 > e - 0.001 && q.x1 - q.x0 > 0.02)], ['O', suya.filter((q) => q.x0 < a + 0.001 && q.y1 - q.y0 > 0.02)], ['E', suya.filter((q) => q.x1 > d - 0.001 && q.y1 - q.y0 > 0.02)]]) {
      assert.ok(l.length && Math.max(...l.map((q) => q.z1)) === hoy.alturas.cielo && Math.min(...l.map((q) => q.z0)) === 0, `${r.nombre}, lado ${lado}`);
    }
  }
  // La cerámica rodea las ventanas del cerro, no las tapa.
  for (const q of c) for (const v of hoy.muros.find((w) => w.id === 'norte').vanos.filter((k) => k.tipo === 'ventana')) assert.ok(q.y0 > 0.12 || q.x1 <= v.de + 1e-6 || q.x0 >= v.a - 1e-6 || q.z1 <= v.ante + 1e-6 || q.z0 >= v.dintel - 1e-6, `tapa la ventana de ${v.recinto}`);
  for (const [tipo, lado] of [['tina', 'N'], ['ducha', 'N'], ['congelador', 'N'], ['vanitorio', 'O']]) for (const q of hoy.muebles.filter((k) => k.tipo === tipo)) assert.equal(espaldaDe(q, hoy), lado, `${tipo}: la espalda contra su muro`);
});

test('Los paneles solares van sobre los autos y caben en el techo', () => {
  const t = hoy.techoAutos, ps = paneles(t), autos = hoy.exterior.find((e) => e.tipo === 'autos').rect; assert.equal(ps.length, 15);
  for (const [a, b, c, d] of ps) assert.ok(a >= autos[0] && b >= t.rect[1] && c <= t.rect[2] && d <= t.rect[3]);
  ps.forEach((p, i) => ps.slice(i + 1).forEach((q) => assert.ok(!seTopan(p, q))));
});

test('El baño de la suite queda con una ventana, un lavamanos y el espejo a su medida', () => {
  const suyas = hoy.muros.flatMap((w) => w.vanos).filter((v) => v.tipo === 'ventana' && /^Baño suite/.test(v.recinto)), [a, b, c, d] = hoy.recintos.find((r) => r.id === 'bano-suite').rects[0];
  assert.equal(suyas.length, 1); assert.equal(suyas[0].abre, 'proyectante');
  const van = hoy.muebles.filter((q) => q.tipo === 'vanitorio' && q.rect[0] < c && q.rect[1] < d); assert.equal(van.length, 1);
  const { rect: r, espejo } = van[0], luz = hoy.electrico.luces.find((l) => l.id === 'espejo-suite'), tina = hoy.muebles.find((q) => q.tipo === 'tina').rect;
  cerca(r[3] - r[1], 1.2, 'largo del vanitorio'); cerca((r[1] + r[3]) / 2, luz.focos[0][1], 'la luz va al centro'); assert.deepEqual(espejo, [1, 2]); assert.ok(luz.alto > espejo[1] && luz.alto < 2.2, 'la luz va sobre el espejo');
  assert.ok(r[1] - tina[3] >= 0.4 && r[3] <= d - 0.05 && r[0] > a, 'cabe entre la tina y la puerta');
});

test('La estufa va al centro del living comedor y todo el frente es simétrico', () => {
  const [a, , c] = hoy.recintos.find((r) => r.id === 'comun').rects[1], medio = (a + c) / 2, vs = hoy.muros.find((w) => w.id === 'frente').vanos.filter((v) => v.de > a), e = hoy.muebles.find((q) => q.tipo === 'estufa'), igual = (l, t) => { const s = l.map((x) => +(x - medio).toFixed(3)).sort((p, q) => p - q); s.forEach((x, i) => cerca(x, -s[s.length - 1 - i], t)); };
  cerca((e.rect[0] + e.rect[2]) / 2, medio, 'estufa'); cerca(e.ducto.en[0], medio, 'tubo'); for (const l of [vs.filter((v) => !esAlta(v)), vs.filter(esAlta)]) { assert.equal(l.length, 2); igual(l.flatMap((v) => [v.de, v.a]), 'ventanas'); }
  igual(vs.filter((v) => v.hoja).flatMap((v) => [v.hoja.de, v.hoja.a]), 'hojas que se abren'); igual(hoy.vigas.tramos.map(([x]) => x).filter((x) => x > a), 'vigas'); igual(hoy.cieloRaso.focos.filter(([x, y]) => x > a && y > 6).map(([x]) => x), 'focos');
  const mesa = hoy.muebles.find((q) => q.tipo === 'mesa' && !q.fuera).rect, v = vs.find((q) => q.recinto === 'Comedor'); cerca((mesa[0] + mesa[2]) / 2, (v.de + v.a) / 2, 'la mesa, al centro de su ventana');
  const separa = ([p, q, r, s], [f, g, h, i]) => Math.hypot(Math.max(f - r, 0, p - h), Math.max(g - s, 0, q - i)), frente = [e.rect[0], e.rect[1] - 1.5, e.rect[2], e.rect[1]];
  for (const q of hoy.muebles.filter((k) => !k.fuera && !['estufa', 'tv'].includes(k.tipo) && k.rect[0] > a && k.rect[1] > 4.5)) { assert.ok(separa(frente, q.rect) > 0.03, `${q.tipo} frente a la estufa`); assert.ok(separa(e.rect, q.rect) >= 0.8, `${q.tipo} a ${separa(e.rect, q.rect).toFixed(2)} m de la estufa`); }
});

test('Ningún vidrio es opaco, tampoco en los baños (Andrés)', () => { for (const v of hoy.muros.flatMap((w) => w.vanos)) assert.ok(!v.traslucido, v.recinto); });

test('En la suite, tina, WC y lavamanos van en la misma pared, con las distancias del baño 2', () => {
  const de = (tipo, x) => hoy.muebles.find((q) => q.tipo === tipo && q.rect[0] < x + 2.3 && q.rect[0] >= x && q.rect[3] < 3.1).rect, [a, , c] = hoy.recintos.find((r) => r.id === 'bano-suite').rects[0], tina = de('tina', 0), wc = de('wc', 0), van = de('vanitorio', 0), eje = (wc[1] + wc[3]) / 2;
  for (const q of [tina, wc, van]) assert.ok(q[0] - a < 0.05, 'contra el muro del costado'); assert.ok(eje - tina[3] >= 0.399 && van[1] - eje >= 0.459, 'WC entre los dos, con lugar'); assert.ok(c - wc[2] >= 1.5, 'el otro lado queda libre');
  assert.ok(!hoy.muebles.some((q) => q.rect[0] > 1 && q.rect[2] <= c && q.rect[1] > 1 && q.rect[3] < 3.1), 'nada al frente');
});

test('Lavadora y secadora lado a lado con un mueble encima, y el pellet y el congelador siguen en la logia', () => {
  const [L, S] = hoy.muebles.filter((q) => q.tipo === 'lavadora'), a = hoy.muebles.find((q) => q.tipo === 'aereo' && q.espalda === 'S'), meson = hoy.muebles.find((q) => q.pellet), c = hoy.muebles.find((q) => q.tipo === 'congelador'), [e, , g] = hoy.recintos.find((r) => r.id === 'logia').rects[1];
  assert.ok(L.rect[2] <= S.rect[0] && L.rect[1] === S.rect[1] && L.rect[0] >= e && S.rect[2] <= g, 'caben una al lado de la otra'); for (const q of [L, S]) assert.ok(q.rect[2] - q.rect[0] >= 0.6 && !hoy.muebles.some((x) => x !== q && x !== a && x.rect[0] < q.rect[2] && x.rect[2] > q.rect[0] && x.rect[1] < q.rect[1] && x.rect[3] > q.rect[1] - 1), 'un metro libre para abrirlas');
  assert.ok(a.rect[0] <= L.rect[0] + 0.01 && a.rect[2] >= S.rect[2] - 0.01 && a.base - 0.85 >= 0.5 && a.alto < hoy.alturas.cielo, 'el mueble cubre las dos');
  const { de, a: fin, sacos } = meson.pellet; assert.ok(Math.floor((fin - de - 0.04) / 0.38) * Math.floor(0.76 / 0.12) >= sacos, 'caben los sacos'); assert.ok(c.bajo && c.rect[0] >= fin && c.rect[2] <= meson.rect[2] - 0.14, 'congelador bajo el mesón, con lugar para las cañerías');
});

test('El vestidor tiene una ventana que se abre, libre del clóset y del muro', () => {
  const w = hoy.muros.find((q) => q.id === 'norte'), v = w.vanos.find((q) => q.recinto === 'Vestidor'), [a, b, c] = hoy.recintos.find((r) => r.id === 'vestidor').rects[0], closet = hoy.muebles.find((q) => q.tipo === 'closet' && q.rect[0] === a).rect;
  assert.equal(v.abre, 'proyectante'); assert.ok(v.de - closet[2] >= 0.1 && c - v.a >= 0.1, 'deja muro a los dos lados'); assert.ok(b < 0.2);
  const tv = hoy.muros.find((q) => q.id === 'costado').vanos.find((q) => q.abre === 'proyectante' && q.recinto === 'Dormitorio principal');
  cerca(v.a - v.de, tv.a - tv.de, 'mismo ancho que la del dormitorio'); assert.deepEqual([v.ante, v.dintel], [tv.ante, tv.dintel]);
});

test('El clóset del vestidor trae repisas, colgadores y cajones, y con sus puertas abiertas se pasa', () => {
  const q = hoy.muebles.find((x) => x.tipo === 'closet' && x.adentro), [a, b, c, d] = q.rect, [, , e] = hoy.recintos.find((r) => r.id === 'vestidor').rects[0]; assert.deepEqual(q.adentro, ['largo', 'cajones', 'doble']);
  cerca((d - b) / q.adentro.length, 1); assert.ok(e - c - (d - b) / q.adentro.length / 2 >= 0.45, 'paso con una puerta abierta'); assert.ok(c - a >= 0.6, 'fondo para colgar');
});

test('Todas las puertas interiores van escondidas en la pared, con pomo, y al abrir no topan con nada', () => {
  const puertas = hoy.muros.filter((w) => !w.ext).flatMap((w) => w.vanos.filter((v) => v.tipo !== 'ventana').map((v) => ({ ...v, w }))); assert.equal(puertas.length, 8);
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

/* ---------- Lo que cambió desde la anterior: se borra cuando la anterior salga ---------- */
test('V48: fuera de eso, la casa es la V47', () => {
  const v47 = leer('v47.json'), v48 = leer('v48.json'), igual = (n) => { const x = structuredClone(n); for (const k of ['id', 'nombre', 'fecha', 'resumen', 'fuente', 'supuestos', 'miradas']) delete x[k];
    for (const w of x.muros) w.vanos = w.vanos.filter((v) => v.recinto !== 'Vestidor' && v.recinto !== 'Baño suite, sobre el espejo');
    delete x.interior.hojas; const agua = (q) => q.rect[0] < 2.4 && q.rect[3] < 3.1, logia = (q) => q.rect[0] > 9.8 && q.rect[2] < 12.7 && q.rect[3] <= 3.1; // la suite y la logia tienen su propia prueba
    x.muebles = x.muebles.filter((q) => !(['vanitorio', 'wc'].includes(q.tipo) && agua(q)) && !(['torre', 'lavadora', 'congelador', 'aereo', 'meson'].includes(q.tipo) && logia(q))); x.electrico.luces = x.electrico.luces.filter((l) => l.id !== 'espejo-suite');
    for (const w of x.muros) w.vanos = w.vanos.map((v) => (v.tipo !== 'ventana' && !w.ext ? { recinto: v.recinto, de: v.de, a: v.a } : v)); // cambia cómo son las puertas interiores, no dónde van
    for (const q of x.muebles) { delete q.adentro; if (q.tipo === 'isla') delete q.rotulo; } delete x.rotulos; // dónde se escribe un nombre no cambia la casa
    // El frente del living comedor se corre para quedar centrado (tiene su propia prueba): aquí se compara que nada cambie de tamaño ni de alto.
    for (const v of x.muros.flatMap((w) => w.vanos)) delete v.traslucido;
    const l = (n) => +n.toFixed(3), f = x.muros.find((w) => w.id === 'frente'); f.vanos = f.vanos.map((v) => (v.de < 11 ? v : { ...v, de: 0, a: l(v.a - v.de), ...(v.hoja ? { hoja: { ...v.hoja, de: l(v.hoja.de - v.de), a: l(v.hoja.a - v.de) } } : {}) }));
    x.vigas.tramos = x.vigas.tramos.filter(([k]) => k < 10.8); x.cieloRaso.focos = x.cieloRaso.focos.map(([k, y]) => [k < 10.8 ? k : 0, y]); x.cortes = x.cortes.filter((c) => c.id !== 'C');
    x.muebles = x.muebles.filter((q) => q.tipo !== 'estufa').map((q) => (['mesa', 'silla'].includes(q.tipo) && !q.fuera && q.rect[0] > 15 ? { ...q, rect: [l(q.rect[2] - q.rect[0]), l(q.rect[3] - q.rect[1])] } : q));
    for (const k of ['interruptores', 'puntos']) x.electrico[k] = x.electrico[k].filter((p) => !(p.donde === 'Baño 2' || (/^(Toallero|Secadora|Congelador|Estufa a pellet|Frente de la casa)/.test(p.para ?? '')))); return x; };
  assert.deepEqual(igual(v48), igual(v47));
});

test('V51: el espacio común baja a 7,20 m, lo de afuera se corre un metro y lo demás es la V50 (Andrés)', () => {
  const v50 = leer('v50.json'), v51 = leer('v51.json'), l = (n) => +n.toFixed(3), corre = (q) => [l(q[0] - 1), q[1], l(q[2] - 1), q[3]];
  cerca(largoCasa(v50) - largoCasa(v51), 1, 'un metro menos'); const [, r] = v51.recintos.find((q) => q.id === 'comun').rects; cerca(r[2] - r[0], 7.04, 'entre las caras de los muros');
  // Dormitorios, baños, pasillo y logia no cambian, ni el terreno ni dónde están los árboles.
  const privado = (m) => ({ recintos: m.recintos.filter((q) => q.id !== 'comun'), muebles: m.muebles.filter((q) => q.rect[2] < 11), vanos: m.muros.map((w) => w.vanos.filter((v) => w.id !== 'autos' && v.a < 12.6)), vigas: m.vigas.tramos.filter(([x]) => x < 10.8), focos: m.cieloRaso.focos.filter(([x]) => x < 10.8), luces: m.electrico.circuitos, alturas: m.alturas, interior: m.interior });
  assert.deepEqual(privado(v51), privado(v50)); assert.deepEqual([v51.terreno, v51.claro, v51.arboles.map((q) => q.en)], [v50.terreno, v50.claro, v50.arboles.map((q) => q.en)]);
  // El muro de los autos y lo que va detrás son los mismos, un metro más acá.
  const muro = (m) => m.muros.find((w) => w.id === 'autos').vanos; assert.deepEqual(muro(v51), muro(v50));
  const fuera = (m, f) => [m.exterior, m.muebles.filter((q) => q.fuera || q.tipo === 'auto'), m.electrico.equipos.filter((q) => q.rect[0] > 18), m.quincho, m.divisor, { rect: m.techoAutos.rect }, { rect: m.techoAutos.plancha }].flat().map((q) => f(q.rect));
  assert.deepEqual(fuera(v51, (q) => q), fuera(v50, corre));
  // Tres personas y visitas: mesa para seis.
  const sillas = v51.muebles.filter((q) => q.tipo === 'silla' && !q.fuera && q.rect[0] > 11), mesa = v51.muebles.find((q) => q.tipo === 'mesa' && !q.fuera).rect; assert.equal(sillas.length, 6); cerca(mesa[3] - mesa[1], 1.8, 'largo de la mesa');
});

test('V50: la casa va contra el cerro, desde el árbol gris, y la casa misma es la de la V49', () => {
  // Cambia el lugar, no la casa: todo lo medido en el terreno se corre 6 m hacia el frente.
  const v49 = leer('v49.json'), v50 = leer('v50.json'), d = v50.terreno.inicio - v49.terreno.inicio, corre = ([x, y]) => [x, +(y + d).toFixed(2)];
  const igual = (n) => { const x = structuredClone(n); for (const k of ['id', 'nombre', 'fecha', 'resumen', 'supuestos', 'claro', 'arboles', 'terreno', 'miradas']) delete x[k]; return x; };
  assert.deepEqual(igual(v50), igual(v49)); assert.ok(Math.abs(d - 6) < 1e-9);
  // Las paradas de afuera siguen al lugar: la llegada y el claro se miran desde 6 m más al frente, y se suma la del árbol gris.
  const afuera = (q) => (['llegada', 'claro'].includes(q.id) ? { ...q, de: [q.de[0], +(q.de[1] + d).toFixed(2), q.de[2]] } : q);
  assert.deepEqual(v50.miradas.filter((q) => q.id !== 'gris'), v49.miradas.map(afuera));
  assert.deepEqual(v50.claro.borde, v49.claro.borde.map(corre)); assert.deepEqual(v50.claro.huellas, v49.claro.huellas.map((h) => h.map(corre)));
  for (const a of v49.arboles) assert.deepEqual(v50.arboles.find((q) => q.nombre === a.nombre).en, corre(a.en), a.nombre);
});

test('V49: el calefont sale de la logia, y lo demás es la V48', () => {
  const igual = (n) => { const x = structuredClone(n); for (const k of ['id', 'nombre', 'fecha', 'resumen', 'fuente', 'supuestos', 'miradas']) delete x[k];
    x.muebles = x.muebles.filter((q) => q.tipo !== 'calefont'); x.electrico.puntos = x.electrico.puntos.filter((p) => !/^Calefont/.test(p.para ?? '')); delete x.gas.calefont; delete x.gas.caneria; for (const k of x.lluvia.canaletas) k.bajadas = k.bajadas.map(([a]) => a); return x; };
  assert.deepEqual(igual(leer('v49.json')), igual(leer('v48.json')));
});
