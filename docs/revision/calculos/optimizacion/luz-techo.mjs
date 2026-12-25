// Cuánta luz pierde la casa si el techo de la terraza va de zinc en vez de vidrio. Usa el cálculo de luz del 3D (dia.js), cielo despejado y sin árboles.
// Uso: node luz-techo.mjs [6|9|12] (mes; sin mes, los tres). Es comparación entre versiones: cada cifra suelta puede errar al doble.
import { readFileSync } from 'node:fs';
const P = new URL('../../../../', import.meta.url);
const { sol, momento, haciaElSol, claridad, sobreElCerro, repartir, enElPiso } = await import(new URL('publico/dia.js', P));
const base = JSON.parse(readFileSync(new URL('modelo/v51.json', P), 'utf8'));
const con = (x) => { const m = structuredClone(base); if (x !== null) m.techoAutos.plancha[0] = x; if (x === 18.1) delete m.techoAutos.abierto; return m; };
// La plancha se extiende desde los autos hacia la casa: hasta 20,48 deja una franja de vidrio de 2,38 m junto a la casa; hasta 18,10 es todo zinc.
const CASOS = [['V51: vidrio en toda la terraza', con(null)], ['Vidrio solo en 2,38 m junto a la casa', con(20.48)], ['Todo zinc', con(18.1)]];
const ZONAS = { cocina: [13, 0.8, 17.2, 3], comedor: [14.6, 5, 17.6, 8.6], living: [11.2, 5, 14.2, 8.6] };
const MES = Number(process.argv[2]);
for (const [mes, nombre] of [[6, '21 de junio'], [9, '21 de septiembre'], [12, '21 de diciembre']].filter(([q]) => !MES || q === MES)) for (const h of [10, 13, 16]) {
  const s = sol(momento(2027, mes, 21, h)), c = claridad(s.alto), dir = haciaElSol(s), fila = [];
  for (const [, m] of CASOS) {
    const r = repartir({ m, dir, solLux: c.sol * sobreElCerro(m, dir), cieloLux: c.cielo, rayos: 1 });
    fila.push(Object.values(ZONAS).map(([a, b, x, y]) => { let t = 0, n = 0; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const q = enElPiso(r, a + ((i + 0.5) * (x - a)) / 12, b + ((j + 0.5) * (y - b)) / 12); t += q.cielo + q.sol; n++; } return t / n; }));
  }
  console.log(`${nombre} ${h} h`.padEnd(24), Object.keys(ZONAS).map((z, k) => `${z}: ${Math.round(fila[0][k])} lux; franja ${Math.round((100 * fila[1][k]) / fila[0][k])} %, zinc ${Math.round((100 * fila[2][k]) / fila[0][k])} %`).join(' | '));
}
