// Junta las cantidades del modelo con los precios y arma la página privada de materiales y cotizaciones.
// Uso: node docs/materiales/armar.mjs   → local/materiales/index.html (página privada en Claude: lleva mano de obra y total) y publico/materiales.json (lo que muestra la página de la casa).
// Toma siempre la última versión.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { ultima } from '../../herramientas/ficha.mjs';
import { leerModelo, lista, medidas } from './cantidades.mjs';
import { barras } from './cortes.mjs';
import { listaMadera } from './madera.mjs';

const aqui = (f) => new URL(f, import.meta.url), IVA = 1.19, SALIDA = process.env.PRECIOS ? new URL(`file://${process.env.PRECIOS}/`) : aqui('../../local/materiales/');
export const IMPREVISTOS = 12;

export function cargarPrecios() {
  const p = new Map();
  const de = process.env.PRECIOS ? new URL(`file://${process.env.PRECIOS}/`) : aqui('precios/');   // PRECIOS: otra carpeta, para probar la página
  for (const f of readdirSync(de).filter((x) => x.endsWith('.json')).sort()) for (const x of JSON.parse(readFileSync(new URL(f, de)))) {
    if (p.has(x.id)) throw new Error(`Precio repetido: ${x.id} (${f})`);
    p.set(x.id, x);
  }
  // `igual_a`: el mismo producto en otra partida, para que su total no se mezcle (el hormigón de la piscina no es del radier).
  for (const [id, x] of p) if (x.igual_a) { const { opcion_de, elegido, ...base } = p.get(x.igual_a); p.set(id, { ...base, ...x }); }
  return p;
}

/** Precio de un envase con IVA. La mano de obra («mo-…») se paga con boleta y va tal cual; lo demás que venga neto suma el IVA. */
const conIva = (p) => Math.round(p.precio * (p.iva_incluido === false && !p.id.startsWith('mo-') ? IVA : 1));

/** Lo que cuesta un renglón con un producto dado: cuántos envases hay que comprar y el total. */
function precia(r, x) {
  const neta = r.q * (1 + r.sobra / 100), rinde = x.rinde || 1, entero = !r.mo && (rinde !== 1 || x.unidad === 'un'), envases = r.piezas && (rinde >= 5 || r.corta) ? barras(r.piezas, rinde) : entero ? Math.ceil(neta / rinde - 1e-6) : neta / rinde;
  return { neta, envases, entero, unidad: x.unidad, formato: x.formato, precioUn: conIva(x), total: Math.round(envases * conIva(x)), tipo: x.tipo, tienda: x.tienda, url: /^https:\/\//.test(x.url ?? '') ? x.url : '', nota: x.nota, producto: x.producto, corto: x.corto ?? x.producto, ...(x.flotante ? { flotante: true } : {}) };
}

/** Un renglón de la lista con su precio y sus alternativas. */
function conPrecio(r, precios, nombre) {
  const clave = r.fijo ?? r.precio, x = precios.get(clave);
  if (!x) throw new Error(`Falta el precio de «${clave}» (${nombre})`);
  if (r.mo) return { ...r, ...precia(r, x) };
  // Las alternativas son los precios que dicen `opcion_de`: se compran para la misma cantidad del plano.
  const otras = [...precios.values()].filter((y) => y.opcion_de?.includes(clave));
  return { ...r, clave, ...precia(r, x), ...(x.elegido ? { elegido: true } : {}), ...(otras.length ? { opciones: [x, ...otras].map((y) => ({ id: y.id, ...precia(r, y) })).sort((a, b) => a.total - b.total) } : {}), ...(r.pegado ? { sinPegar: precia({ ...r, q: r.q - r.pegado }, x) } : {}) };
}
export function presupuesto(m, precios = cargarPrecios()) {
  const partidas = lista(m).map((p) => ({ ...p, renglones: p.renglones.map((r) => conPrecio(r, precios, p.nombre)) }));
  for (const p of partidas) { p.materiales = p.renglones.filter((r) => !r.mo).reduce((s, r) => s + r.total, 0); p.obra = p.renglones.filter((r) => r.mo).reduce((s, r) => s + r.total, 0); }
  return partidas;
}

/**
 * Lo que muestra la página de la casa: los materiales con su proveedor, su link y su precio, y las alternativas. Es abierta: no lleva mano de obra, notas ni de dónde sale un descuento.
 * Una misma cosa que va en dos partes (el zinc de la casa y el del garage) es una sola fila.
 */
export function paraLaCasa(m, precios = cargarPrecios()) {
  const filas = new Map(), partidas = [], opciones = (r) => (r.opciones ? r.opciones.map((o) => opcion(o, o.id)) : [opcion(r, r.clave)]);
  const opcion = (o, id) => ({ id, nombre: o.corto, tienda: o.tienda?.replace(/ \(precio colaborador\)/, '') ?? '', url: /intelligence\.eglo/.test(o.url) ? '' : o.url, un: o.precioUn, unidad: o.unidad, formato: o.entero ? o.formato ?? '' : '', cuantos: o.envases, entero: o.entero, total: o.total, ...(o.tipo === 'estimado' ? { estimado: true } : {}) });
  for (const p of presupuesto(m, precios)) {
    const suyas = [];
    for (const r of p.renglones) {
      if (r.mo) continue;
      const ops = opciones(r), ya = filas.get(r.clave);
      if (ya) { for (const o of ya.opciones) { const x = ops.find((q) => q.id === o.id); o.cuantos += x.cuantos; o.total += x.total; } ya.q += r.q; continue; }
      const f = { clave: r.clave, que: r.que, para: r.para, q: r.q, unidad: r.unidad, opciones: ops, ...(r.elegido ? { elegido: true } : {}) }; filas.set(r.clave, f); suyas.push(f);
    }
    if (suyas.length) partidas.push({ nombre: p.nombre, ...(p.incluye ? { incluye: p.incluye } : {}), filas: suyas });
  }
  // La misma casa con la estructura en madera, solo para comparar: va aparte y no entra en la lista ni en sus totales.
  const q = listaMadera(m), madera = q && { filas: q.renglones.map((x) => { const r = conPrecio(x, precios, 'estructura de madera'); return { clave: r.clave, que: r.que, para: r.para, q: r.q, unidad: r.unidad, opciones: opciones(r), ...(r.elegido ? { elegido: true } : {}) }; }), cierra: q.cierra };
  return { version: m.id, partidas, ...(madera ? { madera } : {}) };
}
/** Lo que ya se marcó como elegido en la página de la casa. */
const elegidos = () => fetch('https://casa-melosilla.up.railway.app/api/elecciones', { signal: AbortSignal.timeout(6000) }).then((r) => (r.ok ? r.json() : {}), () => ({}));

if (process.argv[1]?.endsWith('armar.mjs')) {
  const m = leerModelo(process.argv[2] ?? ultima()), partidas = presupuesto(m), k = medidas(m), todas = partidas.flatMap((p) => p.renglones), total = todas.reduce((s, r) => s + r.total, 0);
  const datos = { version: m.nombre, imprevistos: IMPREVISTOS, planta: Math.round(k.planta), partidas };
  datos.elecciones = await elegidos();
  mkdirSync(SALIDA, { recursive: true });
  if (!process.env.PRECIOS) writeFileSync(aqui(`../../publico/materiales${/p$/.test(m.id) ? `-${m.id}` : ''}.json`), JSON.stringify(paraLaCasa(m)) + '\n');
  const busca = (id) => todas.find((r) => r.precio === id), ven = partidas.find((p) => p.id === 'ventanas'), un = (v) => (v / 1e6).toFixed(1).replace('.', ',');
  const MAESTROS = /^(mo-|inst-(ventana|split|estufa)|colocar-puerta|montaje-vigas)/, imp = 1 + IMPREVISTOS / 100, maestros = todas.filter((r) => MAESTROS.test(r.precio)).reduce((s, r) => s + r.total, 0);
  // Con constructora: 1,24 a 1,53 veces la obra sin el profesional a cargo (docs/revision/informe-constructor.md, sección 5).
  const casa = partidas.filter((p) => p.grupo === 'casa').reduce((s, p) => s + p.materiales + p.obra, 0) * imp, sinProf = casa - busca('direccion').total * imp, ent = (v) => Math.round(v / 1e6);
  const cifras = { maestros: ent(maestros), obra20: ent(maestros * 0.2 * imp), casa: ent(casa), consmin: ent(sinProf * 1.24), consmax: ent(sinProf * 1.53), ventanas: un(ven.materiales + ven.obra) };
  writeFileSync(new URL('index.html', SALIDA), readFileSync(aqui('pagina.html'), 'utf8').replace(/\[\[(\w+)\]\]/g, (_, c) => cifras[c]).replace('/*DATOS*/null', () => JSON.stringify(datos).replace(/</g, '\\u003c')));
  const M = (v) => (v / 1e6).toFixed(1).replace('.', ',').padStart(6), g = (id) => partidas.filter((p) => p.grupo === id).reduce((s, p) => s + p.materiales + p.obra, 0);
  for (const p of partidas) console.log(`${p.grupo.padEnd(8)} ${p.nombre.padEnd(44)} ${M(p.materiales)} + ${M(p.obra)} = ${M(p.materiales + p.obra)}`);
  console.log(`\nCasa ${M(g('casa'))} · afuera ${M(g('afuera'))} · parcela ${M(g('parcela'))} · total ${M(total)} · con imprevistos ${M(total * (1 + IMPREVISTOS / 100))}`);
  for (const t of ['pagina', 'buscador', 'estimado']) console.log(`${t}: ${todas.filter((r) => r.tipo === t).length} renglones, ${Math.round((100 * todas.filter((r) => r.tipo === t).reduce((s, r) => s + r.total, 0)) / total)} % de la plata`);
}
