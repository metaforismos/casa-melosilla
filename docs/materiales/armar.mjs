// Junta las cantidades del modelo con los precios y arma la página privada de materiales y cotizaciones.
// Uso: node docs/materiales/armar.mjs [v30]   → local/materiales/index.html (se publica como página privada en Claude; no va en el servidor)
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { ultima } from '../../herramientas/ficha.mjs';
import { leerModelo, lista, medidas } from './cantidades.mjs';

const aqui = (f) => new URL(f, import.meta.url), IVA = 1.19, SALIDA = process.env.PRECIOS ? new URL(`file://${process.env.PRECIOS}/`) : aqui('../../local/materiales/');
export const IMPREVISTOS = 12;

export function cargarPrecios() {
  const p = new Map();
  const de = process.env.PRECIOS ? new URL(`file://${process.env.PRECIOS}/`) : aqui('precios/');   // PRECIOS: otra carpeta, para probar la página
  for (const f of readdirSync(de).filter((x) => x.endsWith('.json')).sort()) for (const x of JSON.parse(readFileSync(new URL(f, de)))) {
    if (p.has(x.id)) throw new Error(`Precio repetido: ${x.id} (${f})`);
    p.set(x.id, x);
  }
  return p;
}

/** Precio de un envase con IVA. La mano de obra («mo-…») se paga con boleta y va tal cual; lo demás que venga neto suma el IVA. */
const conIva = (p) => Math.round(p.precio * (p.iva_incluido === false && !p.id.startsWith('mo-') ? IVA : 1));

/** Lo que cuesta un renglón con un producto dado: cuántos envases hay que comprar y el total. */
function precia(r, x) {
  const neta = r.q * (1 + r.sobra / 100), rinde = x.rinde || 1, entero = !r.mo && (rinde !== 1 || x.unidad === 'un'), envases = entero ? Math.ceil(neta / rinde - 1e-6) : neta / rinde;
  return { neta, envases, entero, unidad: x.unidad, formato: x.formato, precioUn: conIva(x), total: Math.round(envases * conIva(x)), tipo: x.tipo, tienda: x.tienda, url: /^https:\/\//.test(x.url ?? '') ? x.url : '', nota: x.nota, producto: x.producto, corto: x.corto ?? x.producto, ...(x.flotante ? { flotante: true } : {}) };
}

export function presupuesto(m, precios = cargarPrecios()) {
  const partidas = lista(m).map((p) => ({ ...p, renglones: p.renglones.map((r) => {
    const clave = r.fijo ?? r.precio, x = precios.get(clave);
    if (!x) throw new Error(`Falta el precio de «${clave}» (${p.nombre})`);
    if (r.mo) return { ...r, ...precia(r, x) };
    // Las alternativas son los precios que dicen `opcion_de`: se compran para la misma cantidad del plano.
    const otras = [...precios.values()].filter((y) => y.opcion_de?.includes(clave));
    return { ...r, clave, ...precia(r, x), ...(x.elegido ? { elegido: true } : {}), ...(otras.length ? { opciones: [x, ...otras].map((y) => ({ id: y.id, ...precia(r, y) })).sort((a, b) => a.total - b.total) } : {}), ...(r.pegado ? { sinPegar: precia({ ...r, q: r.q - r.pegado }, x) } : {}) };
  }) }));
  for (const p of partidas) { p.materiales = p.renglones.filter((r) => !r.mo).reduce((s, r) => s + r.total, 0); p.obra = p.renglones.filter((r) => r.mo).reduce((s, r) => s + r.total, 0); }
  return partidas;
}

if (process.argv[1]?.endsWith('armar.mjs')) {
  const m = leerModelo(process.argv[2] ?? ultima()), partidas = presupuesto(m), k = medidas(m), todas = partidas.flatMap((p) => p.renglones), total = todas.reduce((s, r) => s + r.total, 0);
  const datos = { version: m.nombre, imprevistos: IMPREVISTOS, planta: Math.round(k.planta), partidas };
  mkdirSync(SALIDA, { recursive: true });
  const busca = (id) => todas.find((r) => r.precio === id), ven = partidas.find((p) => p.id === 'ventanas'), poli = cargarPrecios().get('policarbonato'), un = (v) => (v / 1e6).toFixed(1).replace('.', ',');
  const MAESTROS = /^(mo-|inst-(ventana|split|estufa)|colocar-puerta|montaje-vigas)/, imp = 1 + IMPREVISTOS / 100, maestros = todas.filter((r) => MAESTROS.test(r.precio)).reduce((s, r) => s + r.total, 0);
  // Con constructora: 1,24 a 1,53 veces la obra sin el profesional a cargo (docs/revision/informe-constructor.md, sección 5).
  const casa = partidas.filter((p) => p.grupo === 'casa').reduce((s, p) => s + p.materiales + p.obra, 0) * imp, sinProf = casa - busca('direccion').total * imp, ent = (v) => Math.round(v / 1e6);
  const cifras = { maestros: ent(maestros), obra20: ent(maestros * 0.2 * imp), casa: ent(casa), consmin: ent(sinProf * 1.24), consmax: ent(sinProf * 1.53), ventanas: un(ven.materiales + ven.obra), vidrio: un(busca('vidrio-techo').total), poli: un(poli ? (busca('vidrio-techo').neta / poli.rinde) * conIva(poli) : 0) };
  writeFileSync(new URL('index.html', SALIDA), readFileSync(aqui('pagina.html'), 'utf8').replace(/\[\[(\w+)\]\]/g, (_, c) => cifras[c]).replace('/*DATOS*/null', () => JSON.stringify(datos).replace(/</g, '\\u003c')));
  const M = (v) => (v / 1e6).toFixed(1).replace('.', ',').padStart(6), g = (id) => partidas.filter((p) => p.grupo === id).reduce((s, p) => s + p.materiales + p.obra, 0);
  for (const p of partidas) console.log(`${p.grupo.padEnd(8)} ${p.nombre.padEnd(44)} ${M(p.materiales)} + ${M(p.obra)} = ${M(p.materiales + p.obra)}`);
  console.log(`\nCasa ${M(g('casa'))} · afuera ${M(g('afuera'))} · parcela ${M(g('parcela'))} · total ${M(total)} · con imprevistos ${M(total * (1 + IMPREVISTOS / 100))}`);
  for (const t of ['pagina', 'buscador', 'estimado']) console.log(`${t}: ${todas.filter((r) => r.tipo === t).length} renglones, ${Math.round((100 * todas.filter((r) => r.tipo === t).reduce((s, r) => s + r.total, 0)) / total)} % de la plata`);
}
