// Las lucarnas dibujadas en la V53 de prueba: una (centro en 6,2) o dos simétricas (6,2 y 8,88), con su base de 20 cm y el cielo del pasillo pegado al techo.
// Uso: node dos.mjs. Cielo nublado; 127 lux por cada 1 % en invierno a las 13:00, como en una.mjs.
import { correr } from './paralelo.mjs'; import { una, pc, zonas } from './casos.mjs';
const T = { H: 8.3, terreno: { piso: 1 }, pasInc: 1, brocal: 0.2 }, l = [['hoy (V52)', { v: 'v52', o: { H: 8.3 } }], ['una en 6,2', { v: 'v52', o: { ...T, luc: [una(6.2)] } }], ['dos en 6,2 y 8,88', { v: 'v52', o: { ...T, luc: [una(6.2), una(8.88)] } }], ['dos, con hojas y polvo', { v: 'v52', o: { ...T, luc: [una(6.2), una(8.88)], sucioB: 0.6 } }]];
const r = await correr(l.map(([, c]) => ({ ...c, zonas: zonas(60000) })));
l.forEach(([k], i) => { const q = r[i]; console.log(k.padEnd(26), 'prom', pc(q.prom[0]), 'fondo', pc(q.fondo[0]), 'medio', pc(q.medio[0]), 'entrada', pc(q.entrada[0]), '| lux invierno 13 h, peor tramo', (Math.min(q.fondo[0].v, q.medio[0].v, q.entrada[0].v) * 12700).toFixed(0)); });
