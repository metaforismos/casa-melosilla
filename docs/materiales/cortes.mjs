// Cuántas barras hay que comprar: se cortan las piezas de verdad, no los metros sumados. Un pilar de 3,04 m gasta una barra de 6 m entera.
// Uso: node docs/materiales/cortes.mjs [vNN]   → la lista de corte, que es lo que pide un proveedor para cotizar.
import { acero, aceroAutos, altoPilar } from '../../publico/geometria.js';

const HOLGURA = 0.05; // lo que una pieza puede quedar corta y lo absorbe su placa: las vigas de 6,04 m salen de una barra de 6

/** Las piezas de tubo y viga de la casa, por perfil: largos en metros. */
export function piezasCasa(m) {
  const l = {}; if (!m.estructura) return l;
  for (const v of acero(m)) (l[v.perfil] ??= []).push(v.largo);
  for (const q of m.estructura.pilares) (l[q[2]] ??= []).push(altoPilar(m, q) + 0.1); // de la viga de fundación al marco
  return l;
}
/** Las del techo de los autos. */
export function piezasAutos(m) {
  const l = {}, { vigas, pilares } = aceroAutos(m);
  for (const q of [...vigas, ...pilares]) (l[q.perfil] ??= []).push(q.largo ?? q.z1 - q.z0);
  return l;
}
/** Barras de `largo` metros para esas piezas. La que no cabe en una barra se suelda de varias; las demás van enteras, de la más larga a la más corta. */
export function barras(piezas, largo) {
  let n = 0; const trozos = [], quedan = [];
  for (const p of piezas) { const llenas = Math.floor((p + HOLGURA) / largo + 1e-9), resto = p - llenas * largo; n += llenas; if (resto > HOLGURA) trozos.push(resto); }
  for (const p of trozos.sort((a, b) => b - a)) { const i = quedan.findIndex((q) => q >= p - 0.005); if (i < 0) { n++; quedan.push(largo - p); } else quedan[i] -= p; }
  return n;
}

// Con `then` y no con `await`: cantidades.mjs importa este archivo y el `await` se esperaría a sí mismo.
if (process.argv[1]?.endsWith('cortes.mjs')) Promise.all([import('./cantidades.mjs'), import('../../herramientas/ficha.mjs')]).then(([{ leerModelo }, { ultima }]) => {
  const m = leerModelo(process.argv[2] ?? ultima()), f = (v) => v.toFixed(2).replace('.', ',');
  for (const [donde, l] of [['Casa', piezasCasa(m)], ['Techo de los autos', piezasAutos(m)]]) for (const [k, p] of Object.entries(l)) {
    const n = {}; for (const x of [...p].sort((a, b) => b - a)) n[f(x)] = (n[f(x)] ?? 0) + 1;
    console.log(`${donde} | ${k} | ${Object.entries(n).map(([x, c]) => `${c} de ${x}`).join(', ')} | ${f(p.reduce((a, b) => a + b, 0))} m | ${barras(p, 6)} barras de 6 m | ${barras(p, 12)} de 12 m`);
  }
});
