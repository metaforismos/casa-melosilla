// Cuenta previa del esqueleto de la V57: esfuerzo y flecha de cada viga con el peso del techo, y presión de cada zapata. No reemplaza al calculista: no ve sismo, viento ni uniones.
// Uso: node docs/revision/calculos/estructura/previo.mjs
import { leerModelo } from '../../../materiales/cantidades.mjs';
import { acero, largoCasa } from '../../../../publico/geometria.js';

const m = leerModelo('v57'), e = m.estructura, P = e.perfiles, L = largoCasa(m), E = 200000; // MPa
const PESO = 0.45, USO = 1; // kN/m²: techo con su cielo (supuesto), y sobrecarga de techo entera, sin reducir por pendiente ni por área
const q = PESO + USO, ejes = [0, 1.8, 4.1, 6.3, 9.2, 12.7, 14.1, 18], abajo = [0, 4.1, 8, 10.8, 14.1, 18];
const ancho = (l, x) => { const i = l.indexOf(x); return ((l[i + 1] ?? x) - (l[i - 1] ?? x)) / 2; };
const sec = (k) => { if (k === 'IPE 240') return { I: 3892e4, W: 324e3 }; const b = P[k].ancho * 1000, h = P[k].alto * 1000, t = +k.split('x')[2], I = (b * h ** 3 - (b - 2 * t) * (h - 2 * t) ** 3) / 12; return { I, W: I / (h / 2) }; };
const fila = (que, k, luz, M, flecha) => console.log(`${que.padEnd(34)} ${k.padEnd(10)} ${luz.toFixed(2)} m  ${M.toFixed(1).padStart(5)} kN·m  ${(M * 1e6 / sec(k).W).toFixed(0).padStart(4)} MPa  ${flecha.toFixed(0).padStart(3)} mm (L/${(luz * 1000 / flecha).toFixed(0)})`);
const pareja = (que, k, w, luz) => fila(que, k, luz, (w * luz ** 2) / 8, (5 * w * (luz * 1000) ** 4) / (384 * E * sec(k).I));
const puntual = (que, k, R, luz, a) => { const b = luz - a, x = Math.sqrt((luz ** 2 - Math.min(a, b) ** 2) / 3); fila(que, k, luz, (R * a * b) / luz, (R * 1000 * Math.min(a, b) * 1000 * ((luz ** 2 - Math.min(a, b) ** 2) * 1e6) ** 1.5) / (9 * Math.sqrt(3) * luz * 1000 * E * sec(k).I)); return x; };

console.log(`Techo ${PESO} + ${USO} kN/m². Un tubo corriente aguanta unos 160 MPa en uso; una flecha de L/300 o menos no se nota.`);
const paso = Math.max(...e.costaneras.y.slice(1, -1).map((y, i) => (e.costaneras.y[i + 2] - e.costaneras.y[i]) / 2));
pareja('Viga de techo, la más cargada', e.costaneras.perfil, q * paso, 4.1);
for (const x of [4.1, 8, 10.8]) pareja(`Marco en x ${x}, piezas del frente`, '200x100x4', q * ancho(abajo, x), 4.52);
pareja('Viga principal, tramo largo', 'IPE 240', q * ancho(abajo, 14.1) + 0.3, 5.84);
const R = 1.25 * (q * ancho(abajo, 14.1) * 9) / 2; puntual('Viga maestra, con la principal encima', 'IPE 240', R, 5.3, 1.4); puntual('Dintel de la cocina', '200x100x4', q * ancho(abajo, 14.1) * 1.58, 1.8, 0.55);

// Lo que baja por cada pilar: su parte de techo más el muro, a 0,45 kN/m² y 3,4 m de alto; el hormigón de la zapata pesa 25 kN/m³.
const filas = [0, 3.16, 4.48, 5.94, 9], carga = (x, y) => { const xs = e.pilares.filter((p) => p[1] === y).map((p) => p[0]).sort((a, b) => a - b), ys = filas.filter((f) => f === y || (x > 11 ? f !== 4.48 && f !== 5.94 : f !== 5.94)); return q * Math.max(ancho(xs, x), 0.9) * ancho(ys, y) + (y === 0 || y === 9 || x === 0 || x === L ? 0.45 * 3.4 * 3 : 0); };
const presion = e.zapatas.en.map(([k, x, y]) => { const [a, b, h] = e.zapatas.tipos[k], suyos = e.pilares.filter((p) => p[1] === y && Math.abs(p[0] - x) < a / 2); let N = suyos.reduce((s, p) => s + carga(p[0], y), 0); if (y === 3.16 && (x === 12.7 || x === L)) N += (R * (x === L ? 1.4 : 3.9)) / 5.3; return { k, x, y, N, p: (N / (a * b) + 25 * h) / 98.1 }; }).sort((a, b) => b.p - a.p);
console.log('\nZapatas más cargadas:'); for (const z of presion.slice(0, 5)) console.log(`${z.k} en ${z.x}, ${z.y}: ${z.N.toFixed(0)} kN, ${z.p.toFixed(2)} kg/cm²`);
