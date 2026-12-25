// Cuánta tierra se saca y cuánto alto hay que sostener si la casa de la V51 se corre hacia el frente, se sube el piso
// o si solo la terraza y los autos se alinean con el frente. Solo lectura. Uso: node terreno.mjs
import { readFileSync } from 'node:fs';
const P = new URL('../../../../', import.meta.url);
const { altoTerreno, aLaObra } = await import(new URL('publico/geometria.js', P));
const { excavacion } = await import(new URL('publico/dibujo.js', P));
const base = JSON.parse(readFileSync(new URL('modelo/v51.json', P), 'utf8')), f = (x, d = 1) => x.toFixed(d).replace('.', ',');
const con = (g) => { const m = structuredClone(base); g(m); return m; };
/** Lo mismo que excavacion(), pero con un muro vertical a 1 m de la obra en vez del talud de 45°. */
const conMuro = (m, q = 0.25) => { let v = 0; for (let y = -14; y < 13; y += q) for (let x = -12; x < 48; x += q) if (aLaObra(m, x + q / 2, y + q / 2) <= 1) v += Math.max(0, altoTerreno(m, y + q / 2)) * q * q; return Math.round(v); };
const fila = (t, m) => console.log(`${t.padEnd(52)} ${String(Math.round(excavacion(m).volumen)).padStart(4)} m³ con talud, ${String(conMuro(m)).padStart(3)} con muro a 1 m · alto a 1 m del muro del fondo ${f(altoTerreno(m, -1.1), 2)} m`);

console.log('Cerro de 35 % (fotos)');
fila('V51 como está', base);
for (const d of [1, 2, 3, 4, 5, 6]) fila(`Casa, terraza y autos ${d} m hacia el frente`, con((m) => { m.terreno.inicio -= d; }));
// El fondo de la terraza y de los autos baja del muro del fondo (y = 0) a y = 3: los autos quedan en línea con el frente de la casa.
const alFrente = (m, d) => { for (const e of m.exterior) if (['terraza', 'autos'].includes(e.tipo)) e.rect = [e.rect[0], e.rect[1] + d, e.rect[2], e.tipo === 'autos' ? e.rect[3] + d : e.rect[3]]; for (const e of m.exterior) if (e.tipo === 'acceso') e.rect[1] += d; };
for (const d of [1, 2, 3]) { const m = con((q) => alFrente(q, d)); fila(`Solo terraza y autos ${d} m hacia el frente`, m); console.log(`${''.padEnd(52)}      a 1 m de los autos: ${f(altoTerreno(m, d - 1), 2)} m`); }
for (const d of [1, 2]) fila(`Casa ${d} m hacia el frente, terraza y autos ${3} más`, con((m) => { m.terreno.inicio -= d; alFrente(m, 3); }));

console.log('\nSi el cerro es más parado (49 %, las marcas de las fotos)');
const parado = (m) => { m.terreno.pendiente = 4 / 8.1; };
fila('V51 como está', con(parado));
for (const d of [2, 3, 6]) fila(`Casa, terraza y autos ${d} m hacia el frente`, con((m) => { parado(m); m.terreno.inicio -= d; }));
