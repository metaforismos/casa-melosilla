// Calcula la luz del momento sin detener el 3D. Primero una versión rápida y después la fina; si llega otro pedido, la fina del anterior no se hace.
import { repartir } from './dia.js';

let casa = null, pedido = null, espera = 0;
function trabajar(rayos) {
  const { id, ...p } = pedido, r = repartir({ ...casa, ...p, rayos });
  postMessage({ ...r, id, fina: rayos === 1 }, [r.luz.buffer]);
  if (rayos < 1) espera = setTimeout(() => trabajar(1), 120); // deja entrar un pedido más nuevo
}
onmessage = ({ data }) => {
  if (data.m) { casa = data; return; }
  pedido = data; clearTimeout(espera); espera = setTimeout(() => trabajar(0.25), 0);
};
