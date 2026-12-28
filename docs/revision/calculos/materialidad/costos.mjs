// Esqueleto de acero (V58) contra madera y panel (V56), con los mismos precios de la lista. Uso: node docs/revision/calculos/materialidad/costos.mjs
import { presupuesto } from '../../../materiales/armar.mjs';
import { leerModelo } from '../../../materiales/cantidades.mjs';
const UF = 40800, M = (v) => (v / 1e6).toFixed(1).padStart(6), suma = (r) => r.reduce((s, x) => s + x.total, 0);
const de = (v) => { const P = presupuesto(leerModelo(v)); return (id) => suma(P.find((p) => p.id === id)?.renglones ?? []); };
const a = de('v58'), b = de('v56'), casa = ['acero', 'madera', 'sip', 'piel'];
for (const id of [...casa, 'fundacion', 'techo-autos']) console.log(id.padEnd(12), 'acero', M(a(id)), '| madera', M(b(id)));
// Lo que le falta a la V56 para compararla de igual a igual (estimado, sin cotizar)
const extra = { 'placa OSB de 11,1 mm en 26 m de tabiques, 3 m de alto (MINVU, 0,2607 UF/m² + IVA)': 26 * 3 * 0.2607 * UF * 1.19, 'vigas de los dormitorios al doble (hoy al 145 %)': 0.9e6, '44 anclajes de punta de muro, $25.000 puestos': 44 * 25000, 'amarres de techo a muro por el viento': 0.5e6 };
for (const [k, v] of Object.entries(extra)) console.log('  +', k, M(v));
const s = (f, l) => l.reduce((t, id) => t + f(id), 0), ex = Object.values(extra).reduce((x, y) => x + y, 0), kg = 4767, hoy = a('acero') / kg;
const cascara = s(a, casa) - s(b, casa) - ex, fund = a('fundacion') - b('fundacion');
console.log('Ahorro sin tocar la fundación', M(cascara), '| con la fundación de la V56', M(cascara + fund), '| con 12 % de imprevistos', M(cascara * 1.12), 'a', M((cascara + fund) * 1.12));
console.log(`Acero de la casa hoy: $${Math.round(hoy)}/kg`);
for (const k of [3700, 6150, 7700]) console.log(`  si el acero sale a $${k}/kg todo puesto: ahorro`, M(cascara + (k - hoy) * kg), 'a', M(cascara + fund + (k - hoy) * kg));
console.log('  si la mano de obra de la madera sale 50 % más: ', M(-0.5 * (3603058 + 2669494)));
