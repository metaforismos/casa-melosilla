// ¿Una lucarna o dos? Cielo del pasillo pegado al techo (`pasInc`). Cielo nublado; 127 lux por cada 1 % en invierno a las 13:00 (de los 156 lux de B).
import { correr } from './paralelo.mjs'; import { una, pc, zonas } from './casos.mjs';
const T = { H: 8.3, terreno: { piso: 1 }, pasInc: 1 }, l = [['sin lucarna, cielo alto', []], ['una en 5,6', [una(5.6)]], ['una en 6,6', [una(6.6)]], ['una en 6,2', [una(6.2)]], ['dos en 5,9 y 9,2', [una(5.9), una(9.2)]]];
const r = await correr(l.flatMap(([, luc]) => [0.8, 0.6].map((sucioB) => ({ v: 'v52', o: { ...T, luc, sucioB }, zonas: zonas(60000) }))));
l.forEach(([k], i) => { for (const [j, s] of [[0, ''], [1, ' con hojas y polvo']]) { const q = r[2 * i + j]; console.log((k + s).padEnd(44), 'prom', pc(q.prom[0]), 'fondo', pc(q.fondo[0]), 'medio', pc(q.medio[0]), 'entrada', pc(q.entrada[0]), '| lux invierno 13 h, peor tramo', (Math.min(q.fondo[0].v, q.medio[0].v, q.entrada[0].v) * 12700).toFixed(0)); } });
