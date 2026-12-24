// Cuántas tablas llevan las paredes: mira cada cara de cada muro, fila por fila, y reparte los cortes en tablas de 3,20 m.
import { tramo, altoMuro, altoCieloRaso } from '../../publico/geometria.js';

export const TABLA = { largo: 3.2, avance: 0.108 }; // ficha Arauco, machihembrado 3/4 × 5": 115 mm de ancho, avanza 108
const PASO = 0.01, MINIMO = 0.02;

/** Caras de muro que se ven desde adentro, cortadas por recinto. Una puerta escondida lleva la tabla del muro: por ese lado no cuenta como vano. Los recintos de `interior.lisos` (baños) no llevan tabla. */
export function caras(m) {
  const lisos = m.interior.lisos ?? [], en = ([a, b, c, d], x, y, h = 0) => x > a - h && x < c + h && y > b - h && y < d + h;
  const dentro = (x, y) => m.recintos.find((r) => r.rects.some((q) => en(q, x, y))), closets = m.muebles.filter((q) => q.tipo === 'closet' && q.obra);
  const mesones = m.muebles.filter((q) => q.tipo === 'meson' && dentro((q.rect[0] + q.rect[2]) / 2, (q.rect[1] + q.rect[3]) / 2)?.id === 'comun'), l = [];
  for (const w of m.muros) {
    const t = tramo(w), lados = w.ext ? [w.ext === 'N' || w.ext === 'O' ? 1 : -1] : [-1, 1];
    for (const s of lados) {
      let cara = null;
      for (let i = 0, n = Math.round((t.fin - t.ini) / PASO); i <= n; i++) {
        const u = t.ini + (i + 0.5) * PASO, v = t.fijo + s * (t.esp / 2 + 0.03), [x, y] = t.h ? [u, v] : [v, u], r = i < n && dentro(x, y);
        // Dentro de un clóset no hay tabla; tras los muebles de cocina parte donde termina la cerámica.
        const visto = r && !closets.some((q) => en(q.rect, x, y, 0.04)), piso = visto && mesones.some((q) => en(q.rect, x, y, 0.09)) ? 0.9 + m.interior.salpicadero : (w.base ?? 0);
        const techo = visto && Math.min(altoMuro(m, w, y), m.cieloRaso.recintos.includes(r.id) ? altoCieloRaso(m, y) : m.alturas.cielo);
        if (cara && (!visto || cara.recinto !== r || cara.piso !== piso)) { l.push(cara); cara = null; }
        if (visto) { cara ??= { muro: w, vanos: [...w.vanos.filter((v) => !(v.oculta && v.cara === s)), ...(t.h ? m.muebles.filter((q) => q.tipo === 'aereo' && Math.abs((s > 0 ? q.rect[1] : q.rect[3]) - t.fijo - (s * t.esp) / 2) < 0.03).map((q) => ({ de: q.rect[0], a: q.rect[2], ante: q.base, dintel: q.alto })) : [])], recinto: r, piso, liso: lisos.includes(r.id), de: u - PASO / 2, techo: [] }; cara.techo.push(techo); cara.a = u + PASO / 2; }
      }
    }
  }
  return l;
}

const tapa = (v, u) => { const k = (u - v.de) / (v.a - v.de); return k >= 0 && k <= 1 ? [v.ante ?? 0, v.dintel + ((v.dintelA ?? v.dintel) - v.dintel) * k] : null; };

/** Largos de tabla de una cara, fila por fila. Una fila que un vano corta solo en parte va entera y se rebaja. */
function largos(c) {
  const l = [], alto = Math.max(...c.techo);
  for (let z = c.piso; z < alto - MINIMO; z += TABLA.avance) {
    let corrido = 0;
    const cierra = () => { if (corrido > MINIMO) l.push(corrido); corrido = 0; };
    c.techo.forEach((h, i) => {
      const u = c.de + (i + 0.5) * PASO, vano = c.vanos.some((v) => { const q = tapa(v, u); return q && q[0] <= z + 1e-6 && q[1] >= Math.min(z + TABLA.avance, h) - 1e-6; });
      if (h > z + MINIMO && !vano) corrido += PASO; else cierra();
    });
    cierra();
  }
  return l;
}

/** Metros cuadrados que se ven de una cara, sin los vanos. */
const area = (c) => c.techo.reduce((s, h, i) => { const u = c.de + (i + 0.5) * PASO, x = c.vanos.reduce((a, v) => { const q = tapa(v, u); return a + (q ? Math.max(0, Math.min(q[1], h) - Math.max(q[0], c.piso)) : 0); }, 0); return s + PASO * Math.max(0, h - c.piso - x); }, 0);

/** Tablas por recinto: los retazos de un recinto se aprovechan solo ahí. `m2` es la pared con tabla y `liso`, la de los baños (con su cerámica). */
export function tablas(m) {
  const por = new Map(); let liso = 0;
  for (const c of caras(m)) {
    if (c.liso) { liso += area(c); continue; }
    const r = por.get(c.recinto.id) ?? { id: c.recinto.id, nombre: c.recinto.nombre, m2: 0, metros: 0, largos: [] }; por.set(r.id, r);
    const l = largos(c); r.m2 += area(c); r.metros += l.reduce((s, x) => s + x, 0); r.largos.push(...l);
  }
  const lista = [...por.values()].map(({ largos: l, ...r }) => {
    const trozos = l.flatMap((x) => [...Array(Math.floor(x / TABLA.largo + 1e-6)).fill(TABLA.largo), x % TABLA.largo]).filter((x) => x > MINIMO).sort((a, b) => b - a), sobra = [];
    for (const x of trozos) { const i = sobra.findIndex((s) => s >= x - 1e-6); if (i < 0) sobra.push(TABLA.largo - x - 0.005); else sobra[i] -= x + 0.005; }
    return { ...r, tablas: sobra.length };
  });
  const suma = (k) => lista.reduce((s, r) => s + r[k], 0);
  return { lista, liso, m2: suma('m2'), metros: suma('metros'), tablas: suma('tablas') };
}
