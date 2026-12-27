// Cuánto cambia el costo de la V56 si se construye como dicen las láminas de Franklin (27-dic-2026), con la planta de la V56 (18 × 9 m) y los precios de la lista.
// Uso: node docs/revision/calculos/laminas-franklin/costos.mjs
// Los kilos y m³ salen de los perfiles y medidas que escribe cada lámina; lo que dice «supuesto» lo puso Claude.
import { presupuesto } from '../../../materiales/armar.mjs';
import { leerModelo } from '../../../materiales/cantidades.mjs';

const P = presupuesto(leerModelo('v56')), todas = P.flatMap((p) => p.renglones.map((r) => ({ ...r, partida: p.nombre, id: r.clave ?? r.precio })));
const suma = (partida, ids) => todas.filter((r) => r.partida === partida && (!ids || ids.includes(r.id))).reduce((s, r) => s + r.total, 0);
const un = (id) => { const r = todas.find((x) => x.id === id); return r.total / r.q; };            // precio por unidad de obra, con su pérdida
const ACERO = un('acero-tubular'), G25 = un('hormigon-g25'), FIERRO = 395120 / 303.3, FABRICAR = [2000, 3800];   // $/kg de fabricar y montar: 3.800 es el de la lista; 2.000, supuesto para una obra de varias toneladas
const M = (v) => (v / 1e6).toFixed(1).replace('.', ','), r2 = ([a, b]) => `${M(a)} a ${M(b)}`, filas = [];
const pon = (que, lo, hi = lo, nota = '') => filas.push({ que, lo, hi, nota });

// 1. Esqueleto de acero y techo sin SIP (láminas 5, 7, 8, 10, 11 y 12)
const L = 18, F = 9, kg = {
  'vigas de techo 150x50x3, 10 líneas': 10 * (L + 0.74) * 9.0,
  'marcos 200x100x4': (3 * 10.1 + 3 * 3.6 + 4.9 + 2 * 5.1) * 18.0,
  'IPE 240, principal y maestra': 319 + 6.2 * 30.7,
  'pilares': 6 * 3.6 * 18.8 + 22 * 2.9 * 12.1 + 6 * 3.6 * 12.1,
  'travesaños, dinteles y amarre (amarre: supuesto)': (20 + 2 * L) * 6.7,
  'cruces (largos: supuesto)': 200,
}, casaKg = Object.values(kg).reduce((a, b) => a + b, 0) * 1.06;                                     // 6 % en placas y pernos, supuesto
const sale = suma('Paneles SIP', ['sip-162-alt', 'tornillo-sip']) + 168.6 * 12000 + suma('Vigas y madera') - suma('Vigas y madera', ['pino-solera']);
const entra = 168.6 * (6800 * 1.08 + 3000 + 800) + 168.6 * 4000;                                      // lana de 120 mm (Sodimac, 6.800 $/m²), ponerla, barrera de vapor y la diferencia de la plancha PV-4: supuestos salvo la lana
const muros = suma('Paneles SIP', ['sip-114']) * (67546 / 52513 - 1) + 131.6 * (1.1 * 4600 + 5000);   // SIP de 160 en vez de 114, y fibrocemento de 6 mm bajo el siding (4.600 $/m², supuesto)
pon('Esqueleto de acero, techo sin SIP y muros SIP de 160', ...FABRICAR.map((f) => casaKg * (ACERO + f) + entra + muros - sale), `${Math.round(casaKg)} kg de acero; sale ${M(sale)} de vigas de madera y techo SIP`);

// 2. Zapatas y vigas de fundación (láminas 1, 2 y 3)
const vigas = 4 * L + (8 * 3.16 + 4 * 1.34 + 6 * 4.5), m3 = 18 * 0.432 + 3 * 0.768 + 1.152 + 6 * 0.576 + vigas * 0.1 + L * F * 0.1;
const fe = vigas * (4 * 0.888 + (1 / 0.15) * 1.2 * 0.395) + 28 * 24;
const hoy = suma('Fundación y radier', ['hormigon-g20', 'hormigon-g25', 'fierro-10']), obra = suma('Fundación y radier', ['mo-radier']);
pon('28 zapatas y vigas de fundación bajo cada muro', m3 * G25 + fe * FIERRO - hoy + obra * 0.3, m3 * G25 + fe * FIERRO - hoy + obra * 0.5, `${m3.toFixed(0)} m³ de hormigón contra 31; ${Math.round(fe)} kg de fierro contra 303; ${Math.round(vigas)} m de vigas; mano de obra 30 a 50 % más, supuesto`);

// 3. Ventanas (láminas 12, 19, 20 y 29): 45,7 m², todas con marco; en el frente, de piso a cielo y con vidrio laminado
const ven = suma('Ventanas'), V = (m2) => 45.7 * (m2 + 26000) + 33 * 74375 + 600000;
pon('Ventanales de piso a cielo y ventanas con marco', V(170000) - ven, V(238000) - ven, '45,7 m² contra 39,4; 170.000 a 238.000 $/m²: el alto es el de la lista, el bajo es supuesto');

// 4. Quincho y autos (láminas 21 a 26)
const qKg = (12 * 3.4 * 14.9 + 4 * 7 * 18 + 3 * 12.4 * 18 + (7 * 14 + 3 * 7.1) * 9) * 1.05, hoyKg = 1234 + 164.7 + 362.9, zap = 12 * 0.81 - 1.2;
pon('Techo del quincho y los autos más grande, con 12 pilares', ...FABRICAR.map((f) => (qKg - hoyKg) * (ACERO + f) + zap * (G25 + 60 * FIERRO) + 540000), `${Math.round(qKg)} kg contra ${Math.round(hoyKg)}; zapatas ${(12 * 0.81).toFixed(1)} m³ contra 1,2; techo de 97 m² contra 73`);

// 5. Sistema solar (láminas 21, 23 y 24): 16 paneles y 20 kWh contra 10 paneles y 10 kWh
const paneles = 6 * (128790 + 52580), bat = 1099990;
pon('16 paneles y batería de 20 kWh', paneles + 2 * bat, paneles + 2 * bat, 'a precio de la batería de la lista, 220.000 $/kWh');

// 6. Escalones con jardineras, muro de contención y riego (lámina 30)
pon('Escalones largos con jardineras y muro de contención', 3e6 - suma('Gradas al pasto'), 5e6 - suma('Gradas al pasto'), 'estimación gruesa: unos 8 m³ de hormigón delgado, porcelanato, tierra, goteo y plantas');

// 7. Aguas (láminas 4 y 13 a 18)
pon('Riego con aguas grises: filtro, estanque de 1.000 litros y bomba', 1.5e6, 2.5e6, 'estimación gruesa, sin cotizar; no incluye el proyecto para la SEREMI');
pon('Segundo calefont con su gabinete, ducto y gas', suma('Gas y agua caliente', ['calefont', 'gabinete-calefont', 'helada-calefont', 'ducto-calefont', 'inst-calefont']), suma('Gas y agua caliente', ['calefont', 'gabinete-calefont', 'helada-calefont', 'ducto-calefont', 'inst-calefont']) + 150000);
pon('Canal de hormigón y vereda en vez de canaleta', 1e6, 1.8e6, 'estimación gruesa');
pon('Fosa a 30 m, dos drenes de 30 m y siete cámaras', 0.8e6, 2e6, 'estimación gruesa: la lista trae 2,2 M por la fosa instalada y cuatro cámaras');

console.log('Más que la V56, en millones de pesos y sin imprevistos\n');
for (const f of filas) console.log(`${f.que.padEnd(66)} ${r2([f.lo, f.hi]).padStart(14)}   ${f.nota}`);
const lo = filas.reduce((s, f) => s + f.lo, 0), hi = filas.reduce((s, f) => s + f.hi, 0), total = todas.reduce((s, r) => s + r.total, 0);
console.log(`\nTodo junto: ${r2([lo, hi])} · con 12 % de imprevistos ${r2([lo * 1.12, hi * 1.12])} · la V56 suma ${M(total)} y ${M(total * 1.12)}`);

// Lo que baja
const pared = 274.9, tabla = suma('Paredes de tabla blanca'), ranurado = Math.ceil((pared * 1.1) / (1.22 * 2.44)) * 18990 + pared * 700;
console.log(`\nTerciado ranurado en vez de tabla: ${M(tabla)} → ${r2([ranurado + pared * 5000, ranurado + pared * 9000])}, baja ${r2([tabla - ranurado - pared * 9000, tabla - ranurado - pared * 5000])} (poner planchas: 5.000 a 9.000 $/m²)`);
const tierra = suma('Terreno, agua, fosa y luz', ['excavacion']);
console.log(`Movimiento de tierra: la lista trae ${M(tierra)} por 702 m³; con los niveles de Franklin serían 117 m³ de corte y escarpe, ${M(117 * 5950)}, más comprar 87 m³ de relleno`);
console.log(`Muros SIP en múltiplos de 1,22: bajar la pérdida de 15 a 5 % son ${M((suma('Paneles SIP', ['sip-114']) * 10) / 115)}`);
