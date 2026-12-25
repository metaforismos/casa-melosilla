import { correr } from './paralelo.mjs'; import { op, zonas, una } from './casos.mjs'; import { momentoClaro, zona } from './motor.mjs';
import { momento, sol, haciaElSol, claridad } from '../../../../../publico/dia.js';
const t0 = Date.now(), G = Math.PI / 180, dias = [['21 dic', 12, 21], ['21 mar', 3, 21], ['21 jun', 6, 21]], H = +(process.argv[2] ?? 8.3), horas = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
const quienes = { A: ['v53p', {}], B: ['v52', { luc: [una(5.6), una(8.4)] }], hoy: ['v52', {}] }, N = 7000;
const casos = [], quien = [];
for (const [d, mes, dia] of dias) { const C = [], hs = []; for (const h of horas) { const s = sol(momento(2027, mes, dia, h)); if (s.alto < 3 * G) continue; const c = claridad(s.alto); C.push(momentoClaro(haciaElSol(s), c.sol, c.cielo)); hs.push([h, s.alto / G, s.azimut / G]); }
  for (const [k, [v, o]] of Object.entries(quienes)) { const z = zonas(N); delete z.medio; delete z.entrada; z.fondo[2] = N; for (const q of ['o1', 'o2', 'o3', 'o4']) z[q][2] = N / 2; casos.push({ v, o: { H, terreno: { piso: 1 }, ...o }, zonas: z, C }); quien.push([d, k, hs]); } }
const nub = await correr(Object.values(quienes).map(([v, o]) => ({ v, o: { H, terreno: { piso: 1 }, ...o }, zonas: zonas(30000) })));
const r = await correr(casos), ojo = (q, i) => (q.o1[i].v + q.o2[i].v + q.o3[i].v + q.o4[i].v) / 4, K = Object.keys(quienes);
for (const [d] of dias) { console.log(`\n${d}  (lux; despejado: piso promedio / fondo / a la altura del ojo · [sol directo promedio en el piso]   |   nublado: piso / fondo / ojo)`);
  const idx = quien.map((q, i) => i).filter((i) => quien[i][0] === d), hs = quien[idx[0]][2];
  hs.forEach(([h, alt, az], i) => { const E = 300 + 21000 * Math.sin(alt * G); console.log(`${String(h).padStart(2)}:00 sol ${alt.toFixed(0).padStart(2)}° rumbo ${az.toFixed(0).padStart(3)}`, ...idx.map((j, n) => { const q = r[j], u = nub[n], R = (v) => String(Math.round(v)).padStart(4); return `| ${K[n]}: ${R(q.prom[i].v)} /${R(q.fondo[i].v)} /${R(ojo(q, i))} [${Math.round(q.prom[i].sol)}] · nub ${R(u.prom[0].v * E)} /${R(u.fondo[0].v * E)} /${R(ojo(u, 0) * E)}`; })); }); }
console.log((Date.now() - t0) / 1000, 's');
