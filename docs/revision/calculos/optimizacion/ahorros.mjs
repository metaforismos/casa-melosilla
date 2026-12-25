// Cuánto baja el costo con cada cambio, recalculando la lista de materiales de la V51. Solo lectura: no toca el modelo ni los precios.
// Uso: node ahorros.mjs. Cifras con IVA, antes de imprevistos. «Estimado» quiere decir que el precio nuevo lo supuse yo.
import { readFileSync } from 'node:fs';

const P = new URL('../../../../', import.meta.url);
const { presupuesto, cargarPrecios } = await import(new URL('docs/materiales/armar.mjs', P));
const { leerModelo, medidas } = await import(new URL('docs/materiales/cantidades.mjs', P));
const { tablas } = await import(new URL('docs/materiales/tablas.mjs', P));
const { excavacion } = await import(new URL('publico/dibujo.js', P));

const precios = cargarPrecios(), suma = (l) => l.reduce((s, p) => s + p.materiales + p.obra, 0);
let base = leerModelo('v51'), lista = presupuesto(base, precios), TOTAL = suma(lista), habla = true; // al final se cambian por los de la casa corta para sumar sin contar nada dos veces
const mejores = JSON.parse(readFileSync(new URL('docs/materiales/precios/mejores.json', P)));
const M = (v) => `$${(v / 1e6).toFixed(2).replace('.', ',')} M`, area = ([a, b, c, d]) => (c - a) * (d - b);
const con = (g) => { const m = structuredClone(base); g(m); return m; };
const baja = (g) => TOTAL - suma(presupuesto(con(g), precios));
const R = (partida, clave, para) => { const r = lista.find((p) => p.id === partida).renglones.find((q) => (q.fijo ?? q.precio) === clave && (!para || q.para.includes(para))); if (!r) throw new Error(`${partida}: ${clave}`); return r; };
const di = (que, v, nota = '') => { if (habla) console.log(`${que.padEnd(66)} ${M(v).padStart(10)}  ${nota}`); return v; };

console.log(`V51: ${M(TOTAL)}; con 12 % de imprevistos, ${M(TOTAL * 1.12)}\n\n== Tamaño ==`);
di('1 m menos de largo, de la V50 a la V51', suma(presupuesto(leerModelo('v50'), precios)) - TOTAL);
/** Casa de 15,24 m: sale el dormitorio 3 (la visita duerme en el estudio, que ya tiene cama) y, si `sinBano`, el baño de visitas. Solo para costear: no es un plano. */
const corta = (m, sinBano = true) => {
  const q = 2.76, L = 18 - q, W = (id) => m.muros.find((w) => w.id === id), saca = (...ids) => { m.muros = m.muros.filter((w) => !ids.includes(w.id)); };
  m.huella = m.huella.map(([x, y]) => [x ? L : 0, y]); m.cuerpos[0].rect[2] = L;
  W('norte').a[0] = L; W('frente').a[0] = L; W('autos').de[0] = W('autos').a[0] = L;
  const corre = (v) => { v.de -= q; v.a -= q; if (v.hoja) { v.hoja.de -= q; v.hoja.a -= q; } };
  W('frente').vanos = W('frente').vanos.filter((v) => v.recinto !== 'Dormitorio 3'); for (const v of W('frente').vanos) if (v.de > 10.8) corre(v);
  for (const v of W('norte').vanos) if (v.recinto === 'Cocina') corre(v);
  saca('t-visitas-logia', 't-visitas-lado', 't-d3-living', 'closet-d3');
  W('pasillo-cerro').a[0] = 8.04; W('pasillo-cerro').vanos = W('pasillo-cerro').vanos.filter((v) => v.recinto !== 'Estudio');
  Object.assign(W('t-logia-hall'), { de: [8.04, 3.16], a: [11.58, 3.16] }); W('t-logia-hall').vanos = [{ ...W('t-logia-hall').vanos[0], de: 8.2, a: 9.1, recinto: 'Estudio' }];
  W('pasillo-frente').a[0] = 8.04; W('pasillo-frente').vanos = W('pasillo-frente').vanos.filter((v) => v.recinto !== 'Dormitorio 3');
  for (const [id, x] of [['t-estudio-logia', 9.26], ['t-logia-cocina', 11.58], ['sobre-pasillo', 8.04]]) W(id).de[0] = W(id).a[0] = x;
  W('t-d2-d3').alto = 'techo'; W('recibidor').de[0] -= q; W('recibidor').a[0] -= q;
  const re = Object.fromEntries(m.recintos.map((r) => [r.id, r]));
  re.pasillo.rects = [[4.22, 3.22, 8.1, 4.42]]; re.estudio.rects = [[6.44, 0.1, 9.2, 3.1]]; re.logia.rects = [[9.32, 0.1, 11.52, 3.1]]; re.comun.rects = [[11.64, 0.1, 15.14, 3.22], [8.1, 3.22, 15.14, 8.9]];
  m.recintos = m.recintos.filter((r) => !['dorm-3', 'visitas'].includes(r.id));
  const fuera = (o) => (o.tipo === 'closet' && o.rect[0] === 8.1) || (o.tipo === 'cama' && o.rect[0] === 8.14) || o.tipo === 'lavamanos' || (o.tipo === 'wc' && o.rect[0] === 11.22);
  m.muebles = m.muebles.filter((o) => !fuera(o)).map((o) => (o.rect[0] >= 10.8 || o.tipo === 'lavadora' ? { ...o, rect: [o.rect[0] - q, o.rect[1], o.rect[2] - q, o.rect[3]] } : o));
  const meson = m.muebles.filter((o) => o.tipo === 'meson').find((o) => Math.abs(o.rect[3] - 0.86) < 0.01); meson.rect[0] = 11.74;
  m.vigas.tramos = m.vigas.tramos.map(([x, a, b]) => (x > 10.8 ? [x - q, x - q < 11.6 ? 3.22 : a, b] : [x, a, b]));
  for (const e of m.exterior) { e.rect[0] -= q; e.rect[2] -= q; }
  m.gas.gabinete.rect[0] -= q; m.gas.gabinete.rect[2] -= q;
};
const mc = con(corta), pc = presupuesto(mc, precios), kc = medidas(mc);
const dentro = ([x, y]) => (x > 8.1 && x < 10.74 && y > 4.4 && y < 8.95) || (x > 11.15 && x < 12.72 && y > 2.04 && y < 3.2), en = (o) => o.en ?? o.focos?.[0] ?? (Array.isArray(o) ? o : null);
const puntos = [...base.electrico.puntos, ...base.electrico.luces.flatMap((l) => l.focos ?? [])].filter((o) => en(o) && dentro(en(o))).length, split = precios.get('split-9').precio + precios.get('inst-split').precio;
di(`Casa de 15,24 m, sin dormitorio 3 ni baño de visitas`, TOTAL - suma(pc) + split + puntos * 40000, `${kc.planta.toFixed(1)} m² por fuera; incluye 1 split y ${puntos} puntos eléctricos; excavación ${Math.round(excavacion(mc).volumen)} m³`);
for (const p of lista) { const n = pc.find((q) => q.id === p.id), d = p.materiales + p.obra - n.materiales - n.obra; if (Math.abs(d) > 5e4) console.log(`      ${p.nombre}: ${M(d)}`); }
di('Solo el baño de visitas (queda como parte de la logia)', baja((m) => { m.muebles = m.muebles.filter((o) => o.tipo !== 'lavamanos' && !(o.tipo === 'wc' && o.rect[0] === 11.22)); m.recintos = m.recintos.filter((r) => r.id !== 'visitas'); m.recintos.find((r) => r.id === 'logia').rects = [[9.82, 0.1, 12.66, 3.1]]; m.muros = m.muros.filter((w) => !['t-visitas-logia', 't-visitas-lado'].includes(w.id)); m.muros.find((w) => w.id === 't-logia-hall').vanos = []; }));

const terraza = area(base.exterior.find((e) => e.tipo === 'terraza').rect), abiertoM2 = 5.9 * 3.1;
/** Todo lo que no es tamaño, para la casa que esté puesta en `base`. */
function menores() {
const x = {};
if (habla) console.log('\n== Terraza y autos ==');
const T = base.techoAutos, cubre = (x0) => { const v = area([T.rect[0], T.rect[1], x0, T.rect[3]]) - Math.max(0, Math.min(x0, T.abierto[2]) - T.abierto[0]) * (T.abierto[3] - T.abierto[1]); return v; };
const v0 = cubre(T.plancha[0]), v1 = cubre(20.48), vidrio = R('techo-autos', 'vidrio-techo').total / v0, goma = R('techo-autos', 'perfil-policarbonato').total / v0, zinc = R('techo-autos', 'zinc-negro').total / area(T.plancha) + precios.get('mo-plancha').precio;
x.vidrio = di('Zinc en la terraza y vidrio solo en 2,38 m junto a la casa', (v0 - v1) * (vidrio + goma - zinc), `${v0.toFixed(1)} → ${v1.toFixed(1)} m² de vidrio; el m² baja de $${Math.round(vidrio + goma)} a $${Math.round(zinc)}`);
const kg = (1213.8 + 357) * 1, porKg = (R('techo-autos', 'acero-tubular').total + R('techo-autos', 'costanera').total + R('techo-autos', 'mo-acero').total) / kg;
di('Acero del techo: cada 10 % menos de kilos', 0.1 * kg * porKg, `${Math.round(kg)} kg a $${Math.round(porKg)} puestos; ${(kg / area(T.rect)).toFixed(0)} kg por m² de techo, estimado`);
const pastelon = R('terraza', 'pavimento-terraza').opciones.find((o) => o.id === 'pastelon-serena').total;
const peinado = terraza * 4000 + terraza * 0.02 * 1.05 * R('terraza', 'hormigon-g20').precioUn;
x.peinado = di('Terraza de hormigón peinado, sin pastelón encima', pastelon + R('terraza', 'adhesivo').total + R('terraza', 'mo-pavimento').total - peinado, 'estimado: $4.000 por m² de peinado, cortes y sello, y 2 cm más de espesor');
const baseT = ['relleno-estabilizado', 'hormigon-g20', 'malla-acma', 'ripio-10', 'mo-losa'].reduce((s, q) => s + R('terraza', q).total, 0);
x.maicillo = di('Los 3,1 m sin techo de la terraza, de maicillo', abiertoM2 * ((baseT + peinado) / terraza - 5049 * 1.1), `${abiertoM2.toFixed(1)} m²; sobre lo anterior`);

if (habla) console.log('\n== Obra de la casa ==');
const alto = (y) => { const d = Math.max(0, base.terreno.inicio - y); return base.terreno.pendiente * (d < 3 ? d * d / 6 : d - 1.5); };
let y20 = 9; while (alto(y20) < 0.2) y20 -= 0.01; const queda = (9.1 - y20) / 9.2; x.y20 = y20;
x.relleno = di('Relleno solo donde el corte no saca ya la tierra del bosque', (1 - queda) * (R('fundacion', 'relleno-estabilizado').total + R('terraza', 'relleno-estabilizado').total), `el corte pasa de 20 cm desde y = ${y20.toFixed(1)}: hace falta en el ${Math.round(queda * 100)} % del frente. Vale solo con la casa donde está`);
const paredes = tablas(base), mTabla = paredes.m2;
x.empaste = di('Pintar tabla sin empastarla, y sin masilla fina detrás', mTabla * 4000 + mTabla * 800 * 0.5, `estimado: ${mTabla.toFixed(0)} m² a $6.000 en vez de $10.000`);
x.guardapolvo = di('Sin guardapolvo: la última tabla llega al piso', R('pisos', 'guardapolvo').total);
x.espejos = di('Espejos sin luz (la luz ya está comprada aparte)', R('banos', 'espejo').total - R('banos', 'espejo').opciones[0].total);
const nPuertas = lista.find((p) => p.id === 'puertas').renglones.find((q) => q.que.startsWith('Puertas escondidas')).q;
x.puertas = di('Puertas escondidas de un mismo ancho, con hoja de tienda', nPuertas * (140000 - 38000 - 35000), 'estimado: hoja lisa de $38.000 más $35.000 de marco embutido');
di('Solo las 2 puertas del hall escondidas, las otras 6 lisas con marco', 6 * (140000 + 25000 + 2 * 1790 + 45000 - 55880 - 19980), 'con la Sinfonia blanca de la lista; excluye lo anterior en esas 6');
const cocina = R('cocina', 'muebles-cocina').total + R('cocina', 'cubierta-cuarzo').total;
x.cocina = di('Cocina con cuarzo cotizada junta, a $550.000 por metro', cocina - R('cocina', 'muebles-cocina').neta * 550000, `hoy ${M(cocina)} por ${R('cocina', 'muebles-cocina').neta.toFixed(2)} m: $${Math.round(cocina / R('cocina', 'muebles-cocina').neta)} por metro`);
x.split = di('Dormitorio 3 sin split (dejar el tubo puesto)', split);
di('Clósets: interior de tienda y puertas del carpintero', R('closets', 'closet-medida').neta * (350000 - 220000), 'estimado: $220.000 por metro');
di('Cerámica solo en ducha y tina', baja((m) => { delete m.interior.banos; }));
di('Tabla solo en living, comedor, hall y pasillo', (() => { const otras = paredes.recintos ?? paredes.lista ?? []; const m2 = otras.filter((r) => !['comun', 'pasillo'].includes(r.id)).reduce((s, r) => s + r.m2, 0), m2t = lista.find((p) => p.id === 'tablas'); return ((m2t.materiales + m2t.obra) / mTabla) * m2 - m2 * 700; })(), 'el resto, yeso-cartón pintado');
const seco = R('pisos', 'piso-maderato').q, piso = R('pisos', 'piso-maderato').total + seco * 1.05 * (R('pisos', 'adhesivo').total + R('pisos', 'frague').total + R('pisos', 'frague-cafe').total) / (212 * 1.05) + seco * 18000;
di('Radier pulido y sellado en vez de Maderato', piso - seco * 10000, `estimado: el m² baja de $${Math.round(piso / seco)} a $10.000`);
di('Ventanas que abren hacia arriba en PVC blanco en vez de nogal', R('ventanas', 'ventana-proyectante').total * (1 - 1 / 1.32), 'el folio nogal suma 32 % (v48.json)');
di('Techo con SIP de 114 en vez de 160 (no conviene)', lista.find((p) => p.id === 'sip').renglones.find((q) => q.que.startsWith('Panel SIP de 160')).total * (1 - 52513 / 67546));
di('Una batería en vez de dos', 1099990);
return x;
}
const v = menores();
console.log('\nSe puede dejar para después (no es ahorro):', M(['techo-autos', 'quincho', 'solar'].reduce((s, id) => { const p = lista.find((q) => q.id === id); return s + p.materiales + p.obra; }, 0)));

/** Compras de `mejores.json` más baratas que lo que está en la lista; `firme` = con precio a la vista, las otras piden confirmar algo. */
const compras = (l, saltar = []) => { const s = { firme: 0, confirmar: 0 }, no = ['zinc-madipro', 'calefont-estanca', 'adhesivo-toro', 'diferencial-lexo', 'lana-construplaza'];
  for (const p of l) for (const r of p.renglones) { if (r.mo || !r.opciones || saltar.includes(`${p.id}/${r.clave}`)) continue;
    for (const t of ['firme', 'confirmar']) { const ids = mejores.filter((q) => q.opcion_de.includes(r.clave) && !no.includes(q.id) && q.corto.includes('por confirmar') === (t === 'confirmar')).map((q) => q.id), b = Math.min(...r.opciones.filter((o) => ids.includes(o.id)).map((o) => o.total)); if (b < r.total) s[t] += r.total - b; } }
  return s; };
const c = compras(lista); console.log(`Compras ya encontradas: ${M(c.firme)} con precio a la vista y ${M(c.confirmar)} por confirmar`);
const nada = ['relleno', 'empaste', 'guardapolvo', 'espejos', 'puertas', 'cocina', 'split'], terr = ['vidrio', 'peinado', 'maicillo'], S = (x, ks) => ks.reduce((t, k) => t + x[k], 0);
const unSplit = (l) => { const r = l.find((p) => p.id === 'clima').renglones.find((q) => q.clave === 'split-9'), o = Math.min(...r.opciones.map((q) => q.total)); return (r.total - o) / r.q; };
// El relleno de la franja que pasa a maicillo ya salió, en parte, con «relleno»: esa parte se resta de las sumas.
const repetido = (x) => abiertoM2 * R('terraza', 'relleno-estabilizado').total / terraza * Math.min(1, Math.max(0, (x.y20 - 6) / 3.1));
const fila = (que, v) => console.log(`${que.padEnd(66)} ${M(v).padStart(10)}  con imprevistos, ${M(v * 1.12)}`);
console.log('\n== Sumas, sin contar nada dos veces ==');
const cA = compras(lista, ['terraza/adhesivo']), a = S(v, nada) + cA.firme - unSplit(lista), t = S(v, terr) - repetido(v);
fila('A. Lo que no cambia la casa, más las compras con precio a la vista', a); fila('B. Terraza y su techo', t); fila('A + B', a + t); console.log(`   la obra queda en ${M(TOTAL - a - t)}; con imprevistos, ${M((TOTAL - a - t) * 1.12)}`);
const tam = TOTAL - suma(pc) + split + puntos * 40000, total0 = TOTAL; base = mc; lista = pc; TOTAL = suma(pc); habla = false;
const v2 = menores(), a2 = S(v2, nada) - v2.split + compras(pc, ['terraza/adhesivo']).firme - unSplit(pc), t2 = S(v2, terr) - repetido(v2);
fila('C. Casa de 15,24 m, sola', tam); fila('A + B + C', a2 + t2 + tam); console.log(`   la obra queda en ${M(total0 - a2 - t2 - tam)}; con imprevistos, ${M((total0 - a2 - t2 - tam) * 1.12)}`);

// Correr la casa 3 m hacia el frente: lo que se mueve dentro del presupuesto (el muro que sostiene el corte va aparte, en lugar.py).
base = leerModelo('v51'); base.terreno.inicio -= 3; lista = presupuesto(base, precios); TOTAL = suma(lista);
const v3 = menores(); console.log(`\nCasa 3 m hacia el frente: la excavación baja ${M(total0 - TOTAL)}; el ahorro de relleno pasa de ${M(v.relleno)} a ${M(v3.relleno)}`);
console.log('Mesón en la casa de 15,24 m:', kc.meson ?? '', mc.muebles.filter((o) => ['meson', 'isla'].includes(o.tipo)).map((o) => o.rect.map((q) => q.toFixed(2)).join(' ')).join(' | '), '· renglón cocina', pc.find((p) => p.id === 'cocina').renglones.find((q) => q.clave === 'muebles-cocina').para);

// Andrés pasó el techo de la terraza a policarbonato acanalado (25-dic, V52): «vidrio» sale de las sumas, porque ya no hay vidrio que cambiar por zinc.
console.log('\n== Sumas sin el punto del vidrio (V52 en adelante) ==');
fila('B sin el vidrio', t - v.vidrio); fila('A + B sin el vidrio', a + t - v.vidrio); fila('A + B + C sin el vidrio', a2 + t2 + tam - v2.vidrio);
