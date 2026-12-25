import { correr } from './paralelo.mjs'; import { op, zonas, pc } from './casos.mjs';
const H = +(process.argv[2] ?? 8.3), l = Object.entries(op), t = Date.now();
const r = await correr(l.map(([, [v, o]]) => ({ v, o: { H, terreno: { piso: 1 }, ...o }, zonas: zonas(60000) })));
console.log(`Cielo nublado, % de la luz de afuera. Bosque de ${H} m`);
l.forEach(([k], i) => { const q = r[i], ojo = (q.o1[0].v + q.o2[0].v + q.o3[0].v + q.o4[0].v) / 4; console.log(k.padEnd(28), 'promedio', pc(q.prom[0]), '| fondo', pc(q.fondo[0]), '| medio', pc(q.medio[0]), '| entrada', pc(q.entrada[0]), '| a la altura del ojo', (ojo * 100).toFixed(2)); });
console.log((Date.now() - t) / 1000, 's');
