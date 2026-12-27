// Escribe la ficha de la casa (medidas, recintos, ventanas, puertas, cantidades y supuestos) desde el modelo, para que nunca diga otra cosa que el dibujo.
// Uso: node herramientas/ficha.mjs [v30]   → docs/ficha.md
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { circuitos, demanda, focosDe } from '../publico/electrico.js';
import { area, altoTecho, altoCieloRaso, altoMuro, esAlta, fmt, fondoCasa, largoCasa, paneles, techosCostado, tramo } from '../publico/geometria.js';

const leer = (v) => JSON.parse(readFileSync(new URL(`../modelo/${v}.json`, import.meta.url)));

/** Los circuitos, para entregárselos al instalador. */
function electricidad(m) {
  const kw = (x) => x.toFixed(1).replace('.', ','), d = demanda(m), n = (tipo) => m.electrico.puntos.filter((p) => p.tipo === tipo).length;
  return `## Circuitos eléctricos

Anteproyecto: lo revisa, calcula y declara (TE1) un instalador autorizado por la SEC. ${n('enchufe')} enchufes, ${n('fija')} conexiones fijas y ${m.electrico.interruptores.length} interruptores. Con las reglas del RIC 03 la casa pide ${kw(d.pedida)} kW; lo que va con batería, ${kw(d.respaldo)} kW.

| N° | Circuito | Automático | Cable | Diferencial | Carga | Con batería |
|---|---|---|---|---|---|---|
${circuitos(m).map((c) => `| ${c.id} | ${c.nombre} | ${c.amp} A | ${String(c.cable).replace('.', ',')} mm² | ${c.dif} | ${kw(c.w / 1000)} kW | ${c.respaldo ? 'Sí' : '–'} |`).join('\n')}

`;
}

export const ultima = () => readdirSync(new URL('../modelo/', import.meta.url)).filter((f) => /^v\d+\.json$/.test(f)).map((f) => f.slice(0, -5)).sort((a, b) => a.slice(1) - b.slice(1)).at(-1);
const tabla = (cabeza, filas) => [`| ${cabeza.join(' | ')} |`, `|${cabeza.map(() => '---').join('|')}|`, ...filas.map((f) => `| ${f.join(' | ')} |`)].join('\n');
const LADO = { N: 'Cerro', S: 'Frente', O: 'Costado de la suite', E: 'Terraza' }, COMUN = /^(Cocina|Comedor|Living)/;
const altoMedio = (v) => (v.dintel + (v.dintelA ?? v.dintel)) / 2 - (v.ante ?? 0), m2 = (v) => (v.a - v.de) * altoMedio(v);

export function ficha(m) {
  const fuera = m.muros.filter((w) => w.ext), dentro = m.muros.filter((w) => !w.ext && !w.base), L = largoCasa(m), F = fondoCasa(m), e = fuera[0].esp, fondo = (y) => altoCieloRaso(m, y);
  const vent = fuera.flatMap((w) => w.vanos.filter((v) => v.tipo === 'ventana').map((v) => ({ ...v, w }))).map((v, i) => ({ ...v, id: `V${i + 1}` }));
  const puertas = m.muros.flatMap((w) => w.vanos.filter((v) => v.tipo !== 'ventana').map((v) => ({ ...v, w }))).map((v, i) => ({ ...v, id: `P${i + 1}` }));
  const hoja = (v) => (v.hoja ? { dintel: v.dintel, ...v.hoja } : v.abre ? v : null), abren = vent.filter(hoja), total = vent.reduce((s, v) => s + m2(v), 0), seAbre = abren.reduce((s, v) => s + m2(hoja(v)), 0);
  const deRecinto = (r) => vent.filter((v) => (r.id === 'comun' ? COMUN.test(v.recinto) : v.recinto.split(',')[0] === r.nombre));
  const como = (v) => { const h = hoja(v), salida = h?.abre === 'abatible' ? ' (salida de emergencia)' : ''; return !h ? 'Fija' : v.hoja ? `Fija, con hoja ${h.abre ?? 'proyectante'} de ${fmt(h.a - h.de)} × ${fmt(altoMedio(h))}${salida}` : v.abre[0].toUpperCase() + v.abre.slice(1) + salida; };
  // Área de un muro desde el piso hasta donde llega, sin descontar vanos y sin contar dos veces las esquinas.
  const caraMuro = (w) => { const t = tramo(w), x = w.ext ? e / 2 : 0, n = 200, paso = (t.fin - t.ini - 2 * x) / n; let s = 0; for (let i = 0; i < n; i++) s += paso * altoMuro(m, w, t.h ? t.fijo : t.ini + x + (i + 0.5) * paso); return s; };
  const vanos = (ws) => ws.flatMap((w) => w.vanos).reduce((s, v) => s + m2(v), 0), largo = (ws) => ws.reduce((s, w) => s + tramo(w).fin - tramo(w).ini, 0), suma = (ws) => ws.reduce((s, w) => s + caraMuro(w), 0);
  const util = m.recintos.reduce((s, r) => s + area(r.rects), 0), techo = (L + e) * (F + e) * Math.hypot(1, m.alturas.pendiente), ts = techosCostado(m);
  return `# Ficha de la casa, ${m.nombre}

Sale del modelo \`modelo/${m.id}.json\` con \`node herramientas/ficha.mjs\`: no editarla a mano. Metros y m².

## Medidas generales

${tabla(['Qué', 'Medida'], [
    ['Largo × fondo, entre ejes de muros', `${fmt(L)} × ${fmt(F)} · ${fmt(L * F)} m²`],
    ['Largo × fondo, por fuera', `${fmt(L + e)} × ${fmt(F + e)} · ${fmt((L + e) * (F + e))} m²`],
    ['Superficie útil, sin muros', `${fmt(util)} m²`],
    ['Alto del techo, por fuera', `${fmt(altoTecho(m, 0))} hacia el cerro y ${fmt(altoTecho(m, F))} al frente, ${Math.abs(m.alturas.pendiente * 100)} % de pendiente`],
    ['Cielo inclinado (living, comedor, cocina, hall y dormitorio principal)', `sube hacia el frente y llega a ${fmt(fondo(F - e / 2))}; en el muro del cerro, ${fmt(fondo(e / 2))}`],
    ['Cielo plano (lo demás)', fmt(m.alturas.cielo)],
    ['Muros exteriores y tabiques', `${fmt(e)} y ${fmt(dentro[0].esp)} de espesor`],
    ...m.exterior.filter((x) => x.tipo === 'terraza' || x.tipo === 'autos').map((x) => [x.tipo === 'autos' ? 'Autos' : x.nombre, `${fmt(x.rect[2] - x.rect[0])} × ${fmt(x.rect[3] - x.rect[1])} · ${fmt(area([x.rect]))} m²`]),
    ...ts.map((t, i) => [ts.length < 2 ? 'Techo de la terraza y los autos' : i ? 'Techo de los autos' : 'Techo de la terraza', `${fmt(t.rect[2] - t.rect[0])} × ${fmt(t.rect[3] - t.rect[1])}, baja ${t.pendiente * 100} % hacia afuera${ts.length > 1 ? `, desde ${fmt(t.alto)} de alto` : ''}${t.paneles ? `, con ${paneles(t).length} paneles de ${fmt(t.paneles.medida[0])} × ${fmt(t.paneles.medida[1])}` : ''}`]),
  ])}

## Recintos

${tabla(['Recinto', 'Medida libre', 'm²', 'Vidrio m²', 'Vidrio / piso', 'Se abre m²'], m.recintos.map((r) => {
    const a = area(r.rects), vs = deRecinto(r), g = vs.reduce((s, v) => s + m2(v), 0), [x0, y0, x1, y1] = r.rects[0];
    return [r.nombre, r.rects.length > 1 ? 'en L' : `${fmt(x1 - x0)} × ${fmt(y1 - y0)}`, fmt(a), g ? fmt(g) : '–', g ? `${Math.round((100 * g) / a)} %` : '–', g ? fmt(vs.filter(hoja).reduce((s, v) => s + m2(hoja(v)), 0)) : '–'];
  }))}

## Ventanas

${vent.length} ventanas, ${fmt(total)} m² de vidrio. Se abren ${abren.length} hojas, ${fmt(seAbre)} m². Numeradas por lado, del cerro en adelante.

${tabla(['N°', 'Dónde', 'Lado', 'Ancho × alto', 'Desde el piso', 'Cómo es', 'm²'], vent.map((v) => [v.id, v.recinto + (esAlta(v) && !/alt/i.test(v.recinto) ? ', vidrio alto' : ''), LADO[v.w.ext], `${fmt(v.a - v.de)} × ${v.dintelA ? `${fmt(v.dintel - v.ante)} a ${fmt(v.dintelA - v.ante)}` : fmt(v.dintel - v.ante)}`, fmt(v.ante ?? 0), como(v) + (v.traslucido ? ', vidrio translúcido' : ''), fmt(m2(v))]))}

## Puertas

${tabla(['N°', 'A dónde da', 'Ancho × alto', 'Cómo es'], puertas.map((v) => [v.id, v.recinto, `${fmt(v.a - v.de)} × ${fmt(v.dintel)}`, `${v.tipo === 'corredera' ? 'Corredera' : 'Gira'}${v.w.ext ? ', exterior' : ''}${v.oculta ? ', escondida en la pared' : ''}`]))}

## Cantidades de referencia

Medidas del dibujo, sin pérdidas ni traslapes. Sirven para pedir cotizaciones, no reemplazan una cubicación.

${tabla(['Qué', 'Cantidad'], [
    ['Losa', `${fmt((L + e) * (F + e))} m²`],
    ['Muros exteriores', `${fmt(largo(fuera) - 4 * e)} m de largo · ${fmt(suma(fuera))} m² con vanos · ${fmt(suma(fuera) - vanos(fuera))} m² sin ellos`],
    ['Tabiques', `${fmt(largo(dentro))} m de largo · ${fmt(suma(dentro))} m² con vanos · ${fmt(suma(dentro) - vanos(dentro))} m² sin ellos`],
    ['Techo de la casa', `${fmt(techo)} m², sin aleros`],
    ['Vidrio', `${fmt(total)} m²: ${fmt(total - seAbre)} fijo y ${fmt(seAbre)} que se abre`],
    ['Focos embutidos', m.electrico ? m.electrico.luces.filter((l) => !l.tipo && l.circuito !== 19).reduce((s, l) => s + focosDe(m, l).length, 0) : m.cieloRaso.focos.length],
  ])}

${m.electrico ? electricidad(m) : ''}## Lo que está supuesto

Lo que Andrés no dio o falta comprobar, tal como está en el modelo.

${m.supuestos.map((s, i) => `${i + 1}. ${s}`).join('\n')}
`;
}

if (process.argv[1]?.endsWith('ficha.mjs')) {
  const v = process.argv[2] ?? ultima();
  writeFileSync(new URL('../docs/ficha.md', import.meta.url), ficha(leer(v)));
  console.log(`docs/ficha.md al día con ${v}`);
}
