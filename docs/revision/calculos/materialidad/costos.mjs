// La V58 con esqueleto de acero contra la misma casa en madera, tal como está dibujada en la vista «Estructura». Uso: node docs/revision/calculos/materialidad/costos.mjs
// Los materiales salen de `publico/materiales.json` (los mismos de la página); la mano de obra, de las tarifas de la lista. Nada está cotizado.
import { readFileSync } from 'node:fs';
import { leerModelo, medidas } from '../../../materiales/cantidades.mjs';
import { listaMadera } from '../../../materiales/madera.mjs';
import { cargarPrecios, presupuesto } from '../../../materiales/armar.mjs';
import { suParte, piezasEstructura } from '../../../../publico/estructura.js';
import { piezasMadera } from '../../../../publico/madera.js';
const m = leerModelo('v58'), k = medidas(m), T = cargarPrecios(), L = JSON.parse(readFileSync(new URL('../../../../publico/materiales.json', import.meta.url))), M = (v) => (v / 1e6).toFixed(1).padStart(6);
const fila = (l) => new Map(l.map((f) => [f.clave, f])), A = fila(L.partidas.flatMap((p) => p.filas)), B = fila(L.madera.filas), vale = (F, l) => l.reduce((s, [c, q]) => { const f = F.get(c); return s + suParte(f, f.opciones.find((o) => o.id === c) ?? f.opciones[0], q); }, 0);
const P = presupuesto(m, T), mo = (id, clave) => P.find((p) => p.id === id).renglones.filter((r) => r.mo && r.precio === clave).reduce((s, r) => s + r.total, 0), tarifa = (id) => T.get(id).precio * (T.get(id).iva_incluido ? 1 : 1.19);
const pa = piezasEstructura(m), pb = piezasMadera(m), lleva = (l, g) => l.filter((p) => g(p.grupo)).flatMap((p) => p.lleva), casa = (g) => g !== 'afuera', fund = (g) => ['zapata', 'fundacion', 'cimiento'].includes(g);
const deK = (l, c) => lleva(l, casa).filter(([x]) => x === c).reduce((s, [, q]) => s + q, 0), m2 = pb.filter((p) => p.grupo === 'placa').reduce((s, p) => s + p.m2, 0), adentro = listaMadera(m).adentro, fierro = deK(pb, 'placas-acero') / 0.08 * 1.08;
// Mano de obra de lo que cambia. El radier, el siding, el yeso y el techo de los autos son iguales en las dos. mo-tabique vale para un tabique liviano: el que carga cuesta la mitad más.
const manoA = { 'zapatas': mo('fundacion', 'mo-zapata'), 'fabricar y montar el acero': mo('acero', 'mo-acero'), 'paneles de los muros': mo('sip', 'mo-sip'), 'lana del techo': mo('piel', 'mo-lana-techo'), 'tabiques que en madera cargan': adentro * tarifa('mo-tabique') };
const manoB = { 'muros que cargan (1,5 veces un tabique)': (k.muros + adentro) * tarifa('mo-tabique') * 1.5, 'clavar la placa OSB ($5.000 el m², supuesto)': m2 * 5000, 'vigas y dinteles (el doble de la V56)': 2 * tarifa('vigas'), 'viga y postes de fierro': fierro * tarifa('mo-acero'), 'paneles del techo': k.techo * tarifa('mo-sip'), 'anclajes de punta (40 a $15.000, supuesto)': 40 * 15000, 'lana de los muros': k.muros * 3500 };
const suma = (o) => Object.values(o).reduce((s, v) => s + v, 0), mat = { a: vale(A, [...lleva(pa, casa), ...L.madera.cierra.acero]), b: vale(B, [...lleva(pb, casa), ...L.madera.cierra.madera]) }, af = { a: vale(A, lleva(pa, (g) => !casa(g))), b: vale(B, lleva(pb, (g) => !casa(g))) };
const zap = vale(A, lleva(pa, fund)) + manoA.zapatas - vale(B, lleva(pb, fund));
console.log('Materiales, con el techo de afuera: acero', M(mat.a + af.a), '| madera', M(mat.b + af.b));
for (const [n, o] of [['acero', manoA], ['madera', manoB]]) { console.log(`Mano de obra en ${n}`, M(suma(o))); for (const [x, v] of Object.entries(o)) console.log('   ', M(v), x); }
const ahorro = mat.a + suma(manoA) - mat.b - suma(manoB), kg = P.find((p) => p.id === 'acero').renglones.find((r) => r.precio === 'mo-acero').q;
console.log('\nAhorro con madera, como está dibujada', M(ahorro), '| con las mismas zapatas de hoy', M(ahorro - zap), `(las zapatas valen ${M(zap).trim()} más que los cimientos)`);
console.log('Con 12 % de imprevistos', M(ahorro * 1.12), 'y', M((ahorro - zap) * 1.12));
const hoy = P.find((p) => p.id === 'acero').renglones.reduce((s, r) => s + r.total, 0) / kg; console.log(`Acero de la casa hoy: $${Math.round(hoy)} por kilo, puesto`);
for (const x of [3700, 4500, 6150]) console.log(`  si sale a $${x}: ahorro`, M(ahorro + (x - hoy) * kg), '| con zapatas', M(ahorro - zap + (x - hoy) * kg));
console.log('  si la mano de obra de la madera sale 50 % más:', M(ahorro - suma(manoB) / 2), '| con zapatas', M(ahorro - zap - suma(manoB) / 2));
