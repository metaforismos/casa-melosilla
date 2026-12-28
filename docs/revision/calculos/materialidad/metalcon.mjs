// Lo que dice Franklin (28-dic): vigas de fierro en el living comedor y Metalcon en el resto. Contra la V58 en acero y contra la opción en madera. Uso: node docs/revision/calculos/materialidad/metalcon.mjs
// Living (x ≥ 10,80): el acero de la V58 tal cual. Resto: los muros, placas, anclajes y cimientos de la opción en madera, cambiando cada palo por su perfil. Nada está cotizado.
import { readFileSync } from 'node:fs';
import { leerModelo, medidas } from '../../../materiales/cantidades.mjs';
import { cargarPrecios, presupuesto } from '../../../materiales/armar.mjs';
import { listaMadera } from '../../../materiales/madera.mjs';
import { suParte, piezasEstructura } from '../../../../publico/estructura.js';
import { piezasMadera } from '../../../../publico/madera.js';
const CORTE = 10.8, m = leerModelo('v58'), k = medidas(m), T = cargarPrecios(), L = JSON.parse(readFileSync(new URL('../../../../publico/materiales.json', import.meta.url))), M = (v) => (v / 1e6).toFixed(1).padStart(6);
// Precios vistos el 28-dic-2026, con IVA, por metro: Construalt (montante 90 × 0,85, 6 m, $9.390) y Sodimac (canal 92 × 0,85, 6 m, $8.900; C de 150 × 1,0, 4 m, $15.828; C de 150 × 0,85, 6 m, $20.082). 10 % de pérdida.
const PERFIL = { pie: 9390 / 6 * 1.1, c150x10: 15828 / 4 * 1.1, c150x085: 20082 / 6 * 1.1 };
const fila = (l) => new Map(l.map((f) => [f.clave, f])), A = fila(L.partidas.flatMap((p) => p.filas)), B = fila(L.madera.filas), vale = (F, l) => l.reduce((s, [c, q]) => { const f = F.get(c); return s + suParte(f, f.opciones.find((o) => o.id === c) ?? f.opciones[0], q); }, 0);
const P = presupuesto(m, T), tarifa = (id) => T.get(id).precio * (T.get(id).iva_incluido ? 1 : 1.19), mo = (id, c) => P.find((p) => p.id === id).renglones.filter((r) => r.mo && r.precio === c).reduce((s, r) => s + r.total, 0);
const lados = (p) => [...(p.cajas ?? []).map((c) => [c.r[0], c.r[2]]), ...(p.vigas ?? []).map((v) => [v.r[0], v.r[2]]), ...(p.barras ?? []).map((b) => [b[0][0], b[1][0]]), ...(p.placas ?? []).map((q) => q.t.h ? [Math.min(...q.pts.map((t) => t[0])), Math.max(...q.pts.map((t) => t[0]))] : [q.t.fijo, q.t.fijo])];
const enLiving = (p, borde) => { const l = lados(p), a = Math.min(...l.map((x) => Math.min(...x))), b = Math.max(...l.map((x) => Math.max(...x))); return b - a < 0.3 ? +((a + b) / 2 >= CORTE - (borde ? 0.2 : -0.2)) : Math.max(0, Math.min(1, (b - CORTE) / (b - a))); };
const pa = piezasEstructura(m).filter((p) => p.grupo !== 'afuera'), pb = piezasMadera(m).filter((p) => p.grupo !== 'afuera'), FUND = ['zapata', 'fundacion', 'cimiento'];
const parte = (l, borde, f, g) => l.filter((p) => g(p.grupo)).flatMap((p) => p.lleva.map(([c, q]) => [c, q * f(enLiving(p, borde))]));
const liv = (g) => parte(pa, true, (x) => x, g), resto = (g) => parte(pb, false, (x) => 1 - x, g), es = (...a) => (g) => a.includes(g);
const kgDe = (l) => l.reduce((s, [c, q]) => s + (c === 'placas-acero' ? q : c === 'cruz-16' || c.startsWith('cruz') ? 0 : (KG[c] ?? 0) * q), 0), KG = { 'tubo-100x100x4': 12.06, 'tubo-75x75x4': 8.92, 'tubo-150x100x5': 18.84, 'tubo-200x100x4': 18.34, 'tubo-150x50x3': 9.14, 'tubo-100x50x3': 6.78, 'ipe-240': 30.7 };
const deAcero = (g) => !FUND.includes(g) && g !== 'radier', acero = liv(deAcero), todoAcero = pa.filter((p) => deAcero(p.grupo)).flatMap((p) => p.lleva), kg = kgDe(acero), kgHoy = P.find((p) => p.id === 'acero').renglones.find((r) => r.precio === 'mo-acero').q;
const techoFuera = vale(A, piezasEstructura(m).filter((p) => p.grupo === 'afuera').flatMap((p) => p.lleva)), radier = vale(A, pa.find((p) => p.grupo === 'radier').lleva), fL = (k.largoFuera - CORTE) / k.largoFuera, cierra = Object.fromEntries(Object.entries(L.madera.cierra).map(([x, l]) => [x, vale(x === 'acero' ? A : B, l)]));
const metros = (re) => pb.filter((p) => p.grupo === 'muro').reduce((s, p) => s + (1 - enLiving(p, false)) * (p.palos ?? []).filter(([c]) => re.test(c)).reduce((a, [, l]) => a + l, 0), 0), osb = pb.filter((p) => p.grupo === 'placa').reduce((s, p) => s + p.m2 * (1 - enLiving(p, false)), 0);
const vig = { c150x10: 0, c150x085: 0 }; for (const v of m.estructuraMadera.vigas) for (const [x, a, b] of v.tramos) if (x < CORTE) vig[b - a > 3.5 ? 'c150x10' : 'c150x085'] += (b - a) * (v.clave.includes('laminada') ? 0.97 / 0.4 : v.clave === 'pino-2x8' ? 0.48 / 0.4 : 1);
const osbM2 = tarifa('osb-11') / T.get('osb-11').rinde * 1.12, adentro = listaMadera(m).adentro, muroFuera = k.muros * (1 - fL), eps = tarifa('eps-radier') / T.get('eps-radier').rinde;
const mat = {
  'radier': radier, 'fundación del living (zapatas y vigas)': vale(A, liv(es('zapata', 'fundacion'))), 'cimientos del resto': vale(B, resto(es('cimiento'))),
  [`acero del living, ${Math.round(kg)} kg`]: vale(A, acero), 'pies y canales de Metalcon': metros(/pino-2x[46]|solera/) * PERFIL.pie + metros(/2x8/) * PERFIL.c150x10,
  'placa OSB de los muros': osb * osbM2, 'anclajes de punta': vale(B, resto(es('ancla'))), 'vigas de techo de Metalcon': vig.c150x10 * PERFIL.c150x10 + vig.c150x085 * PERFIL.c150x085, 'placa OSB del techo, para que trabaje como tapa': k.techo * (1 - fL) * osbM2,
  'tornillos (supuesto, $1.500 el m²)': (osb + k.techo * (1 - fL)) * 1500, 'cierre del living y techo completo, como la V58': cierra.acero - (1 - fL) * vale(A, L.madera.cierra.acero.filter(([c]) => c.startsWith('sip') || c === 'pino-2x3')), 'lana de los muros': muroFuera * tarifa('lana-120') / T.get('lana-120').rinde * 1.08, 'aislación por fuera (5 cm, corta el paso del frío por el fierro)': muroFuera * eps,
  'techo de la terraza y los autos': techoFuera,
};
const mano = { [`acero del living`]: mo('acero', 'mo-acero') * kg / kgDe(todoAcero), 'zapatas del living': liv(es('zapata')).filter(([c]) => c === 'emplantillado').length && pa.filter((p) => p.grupo === 'zapata' && enLiving(p, true) >= .5).length * tarifa('mo-zapata'), 'muros de Metalcon (1,5 veces un tabique)': (muroFuera + adentro) * tarifa('mo-tabique') * 1.5, 'placa OSB, muros y techo ($5.000 el m², supuesto)': (osb + k.techo * (1 - fL)) * 5000, 'vigas de techo (como en madera)': 2 * tarifa('vigas') * (1 - fL), 'paneles del living': mo('sip', 'mo-sip') * fL, 'lana de techo y muros, y aislación por fuera': mo('piel', 'mo-lana-techo') + muroFuera * 3500 * 2, 'anclajes ($15.000 cada uno, supuesto)': pb.filter((p) => p.grupo === 'ancla' && !enLiving(p, false)).length * 15000 };
const suma = (o) => Object.values(o).reduce((s, v) => s + v, 0);
console.log('Vigas en el living y Metalcon en el resto\nMateriales', M(suma(mat))); for (const [n, v] of Object.entries(mat)) console.log('   ', M(v), n);
console.log('Mano de obra', M(suma(mano))); for (const [n, v] of Object.entries(mano)) console.log('   ', M(v), n);
const manoAcero = mo('fundacion', 'mo-zapata') + mo('acero', 'mo-acero') + mo('sip', 'mo-sip') + mo('piel', 'mo-lana-techo') + adentro * tarifa('mo-tabique'), hoy = vale(A, todoAcero) + vale(A, pa.filter((p) => !deAcero(p.grupo)).flatMap((p) => p.lleva)) + cierra.acero + techoFuera + manoAcero, total = suma(mat) + suma(mano);
const zapResto = pa.filter((p) => p.grupo === 'zapata' && enLiving(p, true) < .5), fundResto = vale(A, parte(pa, true, (x) => 1 - x, es('zapata', 'fundacion'))) + zapResto.length * tarifa('mo-zapata') - vale(B, resto(es('cimiento'))), parteResto = 1 - kg / kgDe(todoAcero), porKg = P.find((p) => p.id === 'acero').renglones.reduce((s, r) => s + r.total, 0) / kgHoy;
console.log('Total', M(total), '| acero, V58', M(hoy), '| ahorro', M(hoy - total), '| si el resto necesita las zapatas de hoy', M(hoy - total - fundResto));
for (const x of [3700, 4500]) console.log(`  con el acero montado a $${x} el kilo: ahorro`, M(hoy - total + (x - porKg) * kgHoy * parteResto));
console.log('  con la mano de obra del Metalcon 50 % más cara: ahorro', M(hoy - total - (mano['muros de Metalcon (1,5 veces un tabique)'] + mano['placa OSB, muros y techo ($5.000 el m², supuesto)'] + mano['vigas de techo (como en madera)']) / 2));
