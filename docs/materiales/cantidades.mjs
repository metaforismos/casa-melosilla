// Lista de materiales de la casa: cada cantidad sale del modelo o dice de dónde se estimó.
// Uso: node docs/materiales/cantidades.mjs [v30]   muestra la lista. La página la arma armar.mjs.
import { readFileSync } from 'node:fs';
import { SIDING, vistaDe, arranquePiel, despiece, puertasCloset, piezasBano, guardapolvos, altoAutos, altoMuro, altoTerreno, area, areaPasto, costanerasDe, desnivel, esAlta, fmt, fondoCasa, franjasDe, largoCasa, plantasDe, techosCostado, tramo, vidriosDe, vigaApoyo, acero, aceroAutos, altoPilar, altoTecho, BARRA, tirantes } from '../../publico/geometria.js';
import { APOYO, aceroAfuera, vigaFundacion } from '../../publico/estructura.js';
import { cimientoCorrido } from '../../publico/madera.js';
import { piezasMetalcon } from '../../publico/metalcon.js';
import { circuitos, focosDe } from '../../publico/electrico.js';
import { excavacion } from '../../publico/dibujo.js';
import { ultima } from '../../herramientas/ficha.mjs';
import { tablas } from './tablas.mjs';
import { piezasAutos, piezasCasa } from './cortes.mjs';

const SOBRA = { hormigon: 5, plancha: 10, piso: 8 };

/** Medidas de la casa que usan varias partidas. */
export function medidas(m) {
  const L = largoCasa(m), F = fondoCasa(m), ext = m.muros.filter((w) => w.ext), tab = m.muros.filter((w) => !w.ext), e = ext[0].esp;
  const altoV = (v) => (v.dintel + (v.dintelA ?? v.dintel)) / 2 - (v.ante ?? 0), m2 = (v) => (v.a - v.de) * altoV(v);
  const largo = (w) => { const t = tramo(w); return t.fin - t.ini; };
  const cara = (w) => { const t = tramo(w), x = w.ext ? e / 2 : 0, n = 200, paso = (t.fin - t.ini - 2 * x) / n; let s = 0; for (let i = 0; i < n; i++) s += paso * (altoMuro(m, w, t.h ? t.fijo : t.ini + x + (i + 0.5) * paso) - (w.base ?? 0)); return s; };
  const neto = (ws) => ws.reduce((s, w) => s + cara(w) - w.vanos.reduce((a, v) => a + m2(v), 0), 0);
  const vent = ext.flatMap((w) => w.vanos.filter((v) => v.tipo === 'ventana').map((v) => ({ ...v, lado: w.ext }))).map((v, i) => ({ ...v, id: `V${i + 1}` }));
  const puertas = m.muros.flatMap((w) => w.vanos.filter((v) => v.tipo !== 'ventana').map((v) => ({ ...v, ext: !!w.ext }))).map((v, i) => ({ ...v, id: `P${i + 1}` }));
  const hojas = vent.map((v) => (v.hoja ? { dintel: v.dintel, ...v.hoja, v } : v.abre ? { ...v, v } : null)).filter(Boolean);
  const rec = Object.fromEntries(m.recintos.map((r) => [r.id, area(r.rects)])), util = Object.values(rec).reduce((a, b) => a + b), inclinado = m.cieloInclinado.reduce((s, i) => s + rec[i], 0);
  const vigas = (m.vigas?.tramos ?? []).reduce((s, [, a, b]) => s + b - a, 0), orilla = (r) => { const xs = r.rects.flatMap((q) => [q[0], q[2]]), ys = r.rects.flatMap((q) => [q[1], q[3]]); return 2 * (Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys)); };
  const mueble = (t) => m.muebles.filter((x) => x.tipo === t && !x.fuera), frente = (x) => (x.tipo === 'despensa' ? x.rect[2] - x.rect[0] : Math.max(x.rect[2] - x.rect[0], x.rect[3] - x.rect[1])); // el mueble del aseo es más hondo que ancho
  return {
    planta: (L + e) * (F + e), contorno: 2 * (L + F), techo: (L + e) * (F + e) * Math.hypot(1, m.alturas.pendiente), largoFuera: L + e, fondoFuera: F + e, alto: (m.alturas.techoAlto * 2 - m.alturas.pendiente * F) / 2,
    muros: neto(ext), murosLana: neto(ext.filter((w) => w.ext !== 'S')), tabiques: neto(tab), tabLargo: tab.reduce((s, w) => s + largo(w), 0),
    cargan: neto(tab.filter((w) => m.estructura?.metalcon?.muros[w.id])),
    rec, util, inclinado: inclinado * Math.hypot(1, m.alturas.pendiente), plano: util - inclinado, zocalo: m.recintos.reduce((s, r) => s + orilla(r), 0) - puertas.reduce((s, p) => s + (p.a - p.de) * (p.ext ? 1 : 2), 0),
    vent, puertas, hojas, m2, altoV, vidrio: vent.reduce((s, v) => s + m2(v), 0), abre: hojas.reduce((s, h) => s + m2(h), 0), bordeVanos: [...vent, ...puertas.filter((p) => p.ext)].reduce((s, v) => s + 2 * (v.a - v.de + altoV(v)), 0),
    vigas, vigasM3: m.vigas ? vigas * m.vigas.ancho * m.vigas.alto : 0, vigasN: m.vigas?.tramos.length ?? 0, focos: m.cieloRaso.focos.length, mueble, frente, techoF: techosCostado(m)[0], ext: Object.fromEntries(m.exterior.map((x) => [x.tipo, area([x.rect])])),
  };
}

/** Ventanas sin marco (V41): los paños de termopanel que lleva cada una, con su contorno, y los pies derechos que los separan. */
export function panos(k) {
  const l = []; let pies = 0;
  for (const v of k.vent) {
    const h = k.hojas.find((x) => x.v === v), alto = k.altoV(v), pon = (w, z) => { if (w > 0.01 && z > 0.01) l.push({ v, w, z }); };
    if (!h) { const n = v.hojas || 1; for (let i = 0; i < n; i++) pon((v.a - v.de) / n, alto); pies += (n - 1) * alto; continue; }
    pon(h.de - v.de, alto); pon(v.a - h.a, alto); pon(h.a - h.de, h.ante - v.ante);
    pies += (h.de - v.de > 0.01 ? alto : 0) + (v.a - h.a > 0.01 ? alto : 0) + (h.ante - v.ante > 0.01 ? h.a - h.de : 0);
  }
  return { fijos: l, contorno: l.reduce((s, p) => s + 2 * (p.w + p.z), 0), cerco: k.vent.reduce((s, v) => s + 2 * (v.a - v.de + k.altoV(v)), 0), pies, mayor: l.reduce((a, b) => (b.w * b.z > a.w * a.z ? b : a)) };
}

const LADO = { N: 'cerro', S: 'frente', O: 'costado de la suite', E: 'terraza' };

/** Metros y kilos del esqueleto de acero (V57), por perfil. */
export function esqueleto(m) {
  const e = m.estructura, P = e.perfiles, metros = {}, suma = (k, l) => (metros[k] = (metros[k] ?? 0) + l);
  for (const v of acero(m)) suma(v.perfil, v.largo);
  for (const q of e.pilares) suma(q[2], altoPilar(m, q) + 0.1); // de la viga de fundación al marco
  const cruces = {}; for (const { d, largo } of tirantes(m)) cruces[d] = (cruces[d] ?? 0) + 2 * largo; // metros por diámetro
  const kg = Object.entries(metros).reduce((s, [k, l]) => s + l * P[k].kg, 0) + Object.entries(cruces).reduce((s, [d, l]) => s + l * BARRA[d], 0), pintar = Object.entries(metros).reduce((s, [k, l]) => s + l * (k.startsWith('IPE') ? 0.92 : 2 * (P[k].ancho + P[k].alto)), 0);
  const c = e.cimiento, z = e.zapatas.en.map(([k]) => e.zapatas.tipos[k]);
  return { metros, cruces, placas: kg * 0.08, kg: kg * 1.08, pintar, vigas: c.tramos.reduce((s, [a, b, x, y]) => s + Math.hypot(x - a, y - b), 0), zapatas: z.length, m3: z.reduce((s, [a, b, h]) => s + a * b * h, 0), pisan: z.reduce((s, [a, b]) => s + a * b, 0) };
}

/** Metros por perfil y kilos del techo de los autos (`techoAutos.acero`, V58). */
export function esqueletoAutos(m) {
  const { vigas, pilares, apoyos } = aceroAutos(m), P = m.estructura.perfiles, metros = {};
  for (const q of [...vigas, ...pilares]) metros[q.perfil] = (metros[q.perfil] ?? 0) + (q.largo ?? q.z1 - q.z0);
  const fierro = Object.entries(metros).reduce((s, [k, l]) => s + l * P[k].kg, 0), placas = fierro * 0.08 + apoyos.length * APOYO;
  return { metros, placas, kg: fierro + placas, union: m.estructura.vigasAutos.reduce((s, [a, b, x, y]) => s + Math.hypot(x - a, y - b), 0) };
}

/** Siding bajo el nivel del piso (V60): el arranque tapa el canto de la losa en todo el contorno. */
export const faldonPiel = (m, k) => (m.piel ? -arranquePiel(m) * 2 * (k.largoFuera + k.fondoFuera) : 0);
/** La lista completa: partidas con sus renglones. `precio` es el id en precios/*.json; `de` dice de dónde sale la cantidad. */
export function lista(m) {
  const k = medidas(m), PLANO = 'plano', CALC = 'calculo', EST = 'estimado', P = [];
  let partida; const abre = (id, grupo, nombre, extra = {}) => P.push((partida = { id, grupo, nombre, renglones: [], ...extra }));
  /** precio, qué es, para qué, cantidad neta, % que se pierde al cortar, de dónde sale, y opciones ({ mo, un, fijo, piezas }: con `piezas`, los largos que se cortan, se cuentan las barras). */
  const r = (precio, que, para, q, sobra, de, o = {}) => partida.renglones.push({ precio, que, para, q, sobra, de, ...o });
  const mo = (precio, que, para, q, de, o) => r(precio, que, para, q, 0, de, { mo: true, ...o });
  const cimiento = k.contorno, central = 9.5, chicas = k.hojas.filter((h) => h.v.traslucido), proy = k.hojas.filter((h) => !h.v.traslucido && h.abre !== 'abatible'), abat = k.hojas.filter((h) => h.abre === 'abatible');
  const fijo = k.vent.map((v) => ({ v, q: k.m2(v) - k.hojas.filter((h) => h.v === v).reduce((s, h) => s + k.m2(h), 0) })).filter((f) => f.q > 0.01), grande = fijo.filter((f) => f.q > 1.2).reduce((s, f) => s + f.q, 0), chico = fijo.filter((f) => f.q <= 1.2).reduce((s, f) => s + f.q, 0), frente = k.vent.filter((v) => v.lado === 'S').reduce((s, v) => s + k.m2(v), 0);
  const anchoVentanas = k.vent.reduce((s, v) => s + v.a - v.de, 0); // para los botaguas (V53)
  const visitas = k.mueble('lavamanos').length; // el baño de visitas: solo WC y lavamanos
  const banos = k.rec['bano-suite'] + k.rec['bano-2'], humedo = banos + k.rec.logia + (k.rec.visitas ?? 0) + (k.rec['wc-visitas'] ?? 0), seco = k.util - humedo;

  // Lo que pidió agregar quien construye (24-dic): relleno compactado, emplantillado y despejar el terreno. Los 20 cm son un supuesto.
  const RELLENO = 0.2;
  // V53: el piso va más alto que el claro (`terreno.piso`). Donde el suelo queda más abajo, el sobrecimiento crece y adentro va relleno compactado.
  const alza = m.terreno?.piso ?? 0, falta = (y) => (alza ? Math.max(0, -altoTerreno(m, y)) : 0), bajo = (y0, y1) => { let q = 0; for (let y = y0 + 0.05; y < y1; y += 0.1) q += falta(y) * 0.1; return q; }, tz = m.exterior.find((x) => x.tipo === 'terraza').rect;
  const caraSobre = alza ? k.largoFuera * alza + 2 * bajo(0, fondoCasa(m) + 0.1) : 0, llenaCasa = k.largoFuera * bajo(0, fondoCasa(m) + 0.1), llenaTerraza = (tz[2] - tz[0]) * bajo(tz[1], tz[3]), postes = vigaApoyo(m) ? 0.3 : 0; // m³ de las dos bases bajo los postes de la viga de fierro
  const E = m.estructura && esqueleto(m);
  const Q = m.estructura?.metalcon; // V59: fierro en el living y Metalcon en el resto, con cimiento corrido bajo sus muros
  if (E) { // V57: zapatas y vigas de fundación en vez de cimiento corrido
    const c = m.estructura.cimiento, viga = c.ancho * c.alto, corrido = {}; if (Q) for (const [, , , lleva] of cimientoCorrido(m, Q.cimiento)) for (const [c, q] of lleva) corrido[c] = (corrido[c] ?? 0) + q;
    const mas = (c) => corrido[c] ?? 0, pernos = Q ? piezasMetalcon(m).flatMap((p) => p.lleva).reduce((s, [c, q]) => s + (c === 'anclaje' ? q : 0), 0) : Math.ceil(cimiento / 0.8) + 8, metrosQ = Q ? Q.cimiento.tramos.reduce((s, [a, b, x, y]) => s + Math.hypot(x - a, y - b), 0) : 0;
    abre('fundacion', 'casa', 'Fundación y radier', { incluye: `Bajo la casa (${Math.round(k.planta)} m²): ${E.zapatas} zapatas, ${Math.round(E.vigas)} m de vigas${Q ? `, ${Math.round(metrosQ)} m de cimiento corrido` : ''} y el radier. Falta la mano de obra del hormigón y emparejar el terreno.`, pie: Q ? 'Las zapatas van solo en el living; el resto lleva un cimiento corrido bajo cada muro que carga. El número, el tamaño y la hondura los define el estudio de suelo: si el suelo firme está hondo, esta partida sube.' : 'Las medidas son las que propuso quien construye. El número y la hondura de las zapatas los define el estudio de suelo: si el suelo firme está cerca, esta partida baja.' });
    r('relleno-estabilizado', 'Relleno estabilizado', 'Bajo la casa, compactado por capas: 20 cm en lugar de la tierra del bosque y lo que falta hacia el frente, donde el suelo queda más bajo. Lo confirma el estudio de suelo', k.planta * RELLENO + llenaCasa, 0, EST);
    r('emplantillado', 'Emplantillado', `Hormigón pobre de 5 cm bajo zapatas${Q ? ', cimientos' : ''} y vigas`, (E.pisan + E.vigas * c.ancho) * 0.05 + mas('emplantillado'), 0, CALC);
    r('hormigon-g25', 'Hormigón G25', `Zapatas, ${fmt(E.m3)} m³; vigas de 25 × 40 cm, ${fmt(E.vigas * viga)} m³;${Q ? ` cimiento corrido, ${fmt(mas('hormigon-g25'))} m³;` : ''} radier de 10 cm, ${fmt(k.planta * 0.1)} m³`, E.m3 + E.vigas * viga + k.planta * 0.1 + mas('hormigon-g25'), SOBRA.hormigon, CALC);
    r('fierro-10', 'Fierro estriado', `Vigas con cuatro barras de 12 mm y estribos de 8 cada 15 cm; unos 24 kilos por zapata${Q ? ' y de 3,5 a 5 por metro de cimiento' : ''}`, E.vigas * (4 * 0.888 + (1.2 * 0.395) / 0.15) + E.zapatas * 24 + mas('fierro-10'), 7, EST);
    r('alambre', 'Alambre negro', 'Amarras', 15 + mas('alambre'), 0, EST);
    r('malla-c188', 'Malla electrosoldada', 'Radier', k.planta, 10, CALC);
    r('ripio-10', 'Cama de ripio de 10 cm', 'Bajo el radier, puesta y compactada', k.planta, 0, CALC);
    r('eps-radier', 'Poliestireno de alta densidad, 5 cm', 'Aislación bajo el radier y en su borde: solo se puede poner ahora', k.planta + k.contorno * 0.3, 5, CALC);
    r('polietileno', 'Polietileno 0,2 mm', 'Barrera contra la humedad del suelo', k.planta, 15, CALC);
    r('moldaje', 'Terciado para moldaje', `Costados de las vigas${Q ? ' y del muro que va sobre el cimiento' : ''}, usado tres veces`, (E.vigas * c.alto * 2) / 3 + mas('moldaje'), 10, EST);
    r('anclaje', 'Pernos de anclaje', 'Cuatro por pilar, y uno cada 80 cm para los muros', pernos + m.estructura.pilares.length * 4, 5, CALC);
    mo('mo-radier', Q ? 'Hacer los cimientos, las vigas y el radier' : 'Hacer las vigas y el radier', 'Excavar, enfierrar, moldaje y hormigonar', k.planta, PLANO);
    mo('mo-zapata', 'Hacer las zapatas', 'Excavar hasta suelo firme, enfierrar y hormigonar', E.zapatas, PLANO);
  } else {
  abre('fundacion', 'casa', 'Fundación y radier', { incluye: `Bajo la casa (${Math.round(k.planta)} m²) y la terraza (${Math.round(k.ext.terraza)} m²). Falta la mano de obra del hormigón y emparejar el terreno.`, pie: 'El dibujo muestra una losa de 15 cm. Aquí va radier de 10 cm sobre cimiento, que cuesta menos. Lo confirma el calculista con el estudio de suelo.' });
  r('relleno-estabilizado', 'Relleno estabilizado', `Bajo la casa, compactado por capas: 20 cm en lugar de la tierra del bosque${alza ? ' y lo que falta hacia el frente, donde el suelo queda más bajo' : ''}. Lo confirma el estudio de suelo`, k.planta * RELLENO + llenaCasa, 0, EST);
  r('emplantillado', 'Emplantillado', 'Hormigón pobre de 5 cm bajo los cimientos', (cimiento + central) * 0.4 * 0.05, 0, EST);
  r('hormigon-g20', 'Hormigón G20', `Cimiento de 40 × 40 cm bajo los muros (${fmt(cimiento)} m) y bajo el tabique central`, cimiento * 0.16 + central * 0.09, SOBRA.hormigon, CALC);
  r('hormigon-g25', 'Hormigón G25', alza ? `Radier de 10 cm, sobrecimiento de 15 × 45 cm, ${Math.round(alza * 100)} cm más alto al frente, y las bases de los dos postes del living` : 'Radier de 10 cm y sobrecimiento de 15 × 45 cm', k.planta * 0.1 + cimiento * 0.0675 + caraSobre * 0.15 + postes, SOBRA.hormigon, CALC);
  r('fierro-10', 'Fierro estriado', 'Vigas de fundación: barras corridas y estribos en todo el cimiento, 5 kg por metro', cimiento * 5 + central * 3.5, 7, EST);
  r('alambre', 'Alambre negro', 'Amarras', 6, 0, EST);
  r('malla-acma', 'Malla electrosoldada', 'Radier', k.planta, 10, CALC);
  r('ripio-10', 'Cama de ripio de 10 cm', 'Bajo el radier, puesta y compactada', k.planta, 0, CALC);
  r('eps-radier', 'Poliestireno de alta densidad, 5 cm', 'Aislación bajo el radier y en su borde: solo se puede poner ahora', k.planta + k.contorno * 0.3, 5, CALC);
  r('polietileno', 'Polietileno 0,2 mm', 'Barrera contra la humedad del suelo', k.planta, 15, CALC);
  r('moldaje', 'Terciado para moldaje', 'Bordes y sobrecimiento, usado tres veces', (cimiento * 0.9 + caraSobre * 2) / 3, 10, EST);
  r('anclaje', 'Pernos de anclaje', 'Sujetan los muros al cimiento, uno cada 80 cm', Math.ceil(cimiento / 0.8) + 8, 5, CALC);
  mo('mo-radier', 'Hacer la fundación y el radier', 'Excavar, enfierrar, moldaje y hormigonar', k.planta, PLANO);
  }

  if (Q) {
    const piezas = piezasMetalcon(m), suma = (c, g) => piezas.filter((p) => !g || p.grupo === g).flatMap((p) => p.lleva).reduce((s, [k, q]) => s + (k === c ? q : 0), 0), palos = {}; for (const [c, l] of piezas.flatMap((p) => p.palos ?? [])) (palos[c] ??= []).push(l);
    const placa = piezas.filter((p) => p.grupo === 'tablero'), m2 = placa.reduce((s, p) => s + p.m2, 0), vigas = piezas.filter((p) => /^Viga/.test(p.nombre)).length, corta = (c, que, para) => r(c, que, para, suma(c), 0, CALC, { piezas: palos[c], corta: true });
    if (Q.sip) { // V60: los muros son de panel SIP y el Metalcon queda en el techo y los dinteles
      const muros = piezas.filter((p) => p.grupo === 'sip'), area = muros.reduce((s, p) => s + p.m2, 0);
      abre('metalcon', 'casa', 'Muros de panel SIP y techo de Metalcon', { incluye: `Todos los muros de afuera y ${Object.keys(Q.muros).length} de adentro en panel SIP, ${Math.round(area)} m², y el techo de los dormitorios, los baños y el pasillo en Metalcon con su tablero. Falta la mano de obra.`, pie: 'Comprar los paneles con plan de corte: sin él se bota cerca de 40 % en vez de 15 %. Pedir al fabricante el certificado de resistencia al fuego y el ensayo de carga y de corte del panel: sin ellos el calculista no puede contarlo contra el sismo. Los perfiles del techo, estructurales y con certificado.' });
      r('sip-114', 'Panel SIP de 114 mm', 'Muros de afuera', suma('sip-114'), 15, PLANO); r('sip-92', 'Panel SIP de 92 mm', `Los ${Object.keys(Q.muros).length} muros de adentro que cargan`, suma('sip-92'), 15, PLANO);
      r('pino-solera', 'Pino impregnado de 2 × 4"', 'Soleras, postes en las uniones y las puntas, y borde de los vanos de los muros de afuera', suma('pino-solera'), 8, CALC); r('pino-2x3', 'Pino seco de 2 × 3"', 'Lo mismo en los muros de adentro que cargan', suma('pino-2x3'), 8, CALC);
      r('clavo', 'Clavos', 'Las dos placas de cada panel a su madera, cada 15 cm', suma('clavo'), 10, CALC); r('espuma-pu', 'Espuma de poliuretano', 'Sello de las uniones, un tarro cada 10 m²', suma('espuma-pu'), 0, EST);
      r('ancla-muro', 'Anclaje de punta de muro', 'Dos por cada pedazo lleno de muro que resiste el sismo', suma('ancla-muro'), 0, PLANO);
      corta('c-150x085', 'Perfil C de 150 × 0,85 mm', `Las ${vigas} vigas de techo fuera del living`); corta('u-153x085', 'Canal U de 153 × 0,85 mm', 'Cierra las puntas de las vigas de techo'); corta('c-150x100', 'Perfil C de 150 × 1 mm', 'Dinteles de puertas, ventanas y pasos'); corta('u-92x085', 'Canal U de 92 × 0,85 mm', 'Arriba y abajo de los dinteles de afuera y de los pasos'); corta('u-62x085', 'Canal U de 62 × 0,85 mm', 'Arriba y abajo de los dinteles de adentro');
      r('osb-11', 'Placa OSB de 11,1 mm', `Sobre las vigas de techo, ${Math.round(m2)} m². Amarra los muros entre sí`, m2, 12, PLANO); r('tornillo-lenteja', 'Tornillos cabeza de lenteja', 'Unen los perfiles entre sí', suma('tornillo-lenteja'), 10, EST); r('tornillo-osb', 'Tornillos para la placa', 'Uno cada 15 cm en los bordes', suma('tornillo-osb'), 10, CALC);
      mo('mo-sip', 'Montar los paneles', 'Muros de afuera y de adentro que cargan, con sus dinteles', area, PLANO); mo('mo-osb', 'Poner la placa', 'Techo', m2, PLANO); mo('mo-ancla', 'Poner los anclajes', 'Con su perno al cimiento', suma('ancla-muro'), PLANO); mo('montaje-vigas', 'Montar las vigas de techo', 'Las de Metalcon', 1, EST, { fijo: 'vigas' });
    } else {
    abre('metalcon', 'casa', 'Muros y techo de Metalcon', { incluye: `Todos los muros de afuera, ${Object.keys(Q.muros).length} de adentro y el techo de los dormitorios, los baños y el pasillo, con su tablero contra el sismo. Falta la mano de obra.`, pie: 'Los perfiles se cuentan cortados de barras de 6 m. Pedirlos estructurales, con su certificado: el perfil para tabique se parece, es más delgado y no sirve. Las medidas y los tornillos los confirma el calculista.' });
    corta('c-90x085', 'Perfil C de 90 × 0,85 mm', `Pies de los muros de afuera, cada ${100 * Q.pies.cada} cm y cada ${100 * Q.pies.frente} al frente`); corta('u-92x085', 'Canal U de 92 × 0,85 mm', 'Arriba y abajo de los muros de afuera, y en los dinteles');
    corta('c-60x085', 'Perfil C de 60 × 0,85 mm', 'Pies de los muros de adentro que cargan'); corta('u-62x085', 'Canal U de 62 × 0,85 mm', 'Arriba y abajo de los muros de adentro que cargan');
    corta('c-150x085', 'Perfil C de 150 × 0,85 mm', `Las ${vigas} vigas de techo fuera del living`); corta('u-153x085', 'Canal U de 153 × 0,85 mm', 'Cierra las puntas de las vigas de techo'); corta('c-150x100', 'Perfil C de 150 × 1 mm', 'Dinteles de puertas, ventanas y pasos');
    r('osb-11', 'Placa OSB de 11,1 mm', `Atornillada a los muros, ${Math.round(m2 - placa.at(-1).m2)} m², y sobre las vigas de techo, ${Math.round(placa.at(-1).m2)} m². Evita que la casa se ladee`, m2, 12, PLANO);
    r('tornillo-lenteja', 'Tornillos cabeza de lenteja', 'Unen los perfiles entre sí', suma('tornillo-lenteja'), 10, EST); r('tornillo-osb', 'Tornillos para la placa', 'Uno cada 15 cm en los bordes, y cada 10 en el muro del pasillo', suma('tornillo-osb'), 10, CALC);
    r('ancla-muro', 'Anclaje de punta de muro', 'Dos por cada pedazo lleno de muro que resiste el sismo', suma('ancla-muro'), 0, PLANO); r('pino-solera', 'Pino impregnado de 2 × 4"', 'Borde de ventanas y puertas, donde se fijan el rodón y los marcos', k.bordeVanos, 8, CALC);
    mo('mo-metalcon', 'Armar los muros de Metalcon', 'Los de adentro, con su lana y su yeso-cartón', k.muros + k.cargan, PLANO); mo('mo-osb', 'Poner la placa', 'Muros y techo', m2, PLANO); mo('mo-ancla', 'Poner los anclajes', 'Con su perno al cimiento', suma('ancla-muro'), PLANO); mo('montaje-vigas', 'Montar las vigas de techo', 'Las de Metalcon', 1, EST, { fijo: 'vigas' });
    }
  }
  const uniones = Math.ceil(cimiento / 1.22) * k.alto * 2, paneles = k.muros + (E ? 0 : k.techo);
  if (!Q) {
  abre('sip', 'casa', 'Paneles SIP', { pie: 'Comprar con plan de corte: sin él se bota cerca de 40 % en vez de 15 %. Pedir el certificado de resistencia al fuego.' });
  r('sip-114', 'Panel SIP de 114 mm', 'Muros exteriores', k.muros, 15, PLANO);
  if (!E) r('sip-162-alt', 'Panel SIP de 160 mm', 'Techo de la casa, con madera protegida contra la humedad', k.techo, 8, PLANO);
  r('espuma-pu', 'Espuma de poliuretano', 'Sello de las uniones, un tarro cada 10 m²', paneles / 10, 0, EST);
  if (!E) r('tornillo-sip', 'Tornillos largos para panel', 'Techo a las vigas, 3,5 por m²', k.techo * 3.5, 5, EST);
  else r('pino-solera', 'Pino impregnado de 2 × 4"', 'Soleras, bordes de vanos y postes en la unión de los paneles', cimiento * 2 + k.bordeVanos + uniones, 8, CALC);
  mo('mo-sip', 'Montar los paneles', E ? 'Muros' : 'Muros y techo', paneles, PLANO);
  }

  if (E) {
    const id = { '200x100x4': 'tubo-200x100x4', '150x50x3': 'tubo-150x50x3', '100x100x4': 'tubo-100x100x4', '75x75x4': 'poste-viga', '150x100x5': 'tubo-150x100x5', '100x50x3': 'tubo-100x50x3', 'IPE 240': 'ipe-240' };
    const que = { '200x100x4': ['Marcos de 200 × 100 × 4 mm', 'Van sobre los muros, del cerro al frente, y sostienen las vigas de techo'], '150x50x3': ['Vigas de techo de 150 × 50 × 3 mm', Q ? 'Sobre el living comedor y la cocina' : `${m.estructura.costaneras.y.length} a lo largo de la casa`], '100x100x4': ['Pilares de 100 × 100 × 4 mm', 'En los muros de afuera'], '75x75x4': ['Pilares de 75 × 75 × 4 mm', 'En los tabiques, que miden 12 cm'], '150x100x5': ['Pilares de 150 × 100 × 5 mm', 'En el frente'], '100x50x3': ['Amarres de 100 × 50 × 3 mm', 'Unen los pilares a los lados del pasillo'], 'IPE 240': ['Viga principal y viga maestra, IPE 240', 'La principal cruza el living comedor del cerro al frente, en dos tramos; la maestra la recibe a la entrada de la cocina'] };
    abre('acero', 'casa', Q ? 'Vigas y pilares de fierro' : 'Estructura de acero', { incluye: `${Math.round(E.kg / 10) * 10} kilos: ${m.estructura.pilares.length} pilares y ${Q ? 'las vigas del living comedor y la cocina' : 'todas las vigas'}, escondidos en los muros y sobre los cielos. Falta la mano de obra de fabricar y montar.`, pie: Q ? 'Solo en el living comedor y la cocina. Las medidas parten de lo que propuso quien construye y de una revisión propia: las confirma el calculista, con las uniones y el sismo. Los pilares de los tabiques piden yeso cartón resistente al fuego.' : 'Las medidas son las que propuso quien construye, llevadas a esta planta. Los pilares van en el plano del panel, con lana por fuera, para no engrosar los muros. Las confirma el calculista, con las uniones y el sismo. Los pilares de los tabiques piden yeso cartón resistente al fuego.' });
    for (const [k, l] of Object.entries(E.metros).sort((a, b) => b[1] - a[1])) r(id[k], ...que[k], l, 0, PLANO, { piezas: piezasCasa(m)[k] });
    for (const [d, l] of Object.entries(E.cruces)) { const n = (techo) => tirantes(m).filter((q) => `${q.d}` === d && q.techo === techo).length, [w, t] = [n(false), n(true)]; r(`cruz-${d}`, `Cruces de fierro de ${d} mm`, `${w === 1 ? 'Un paño' : `${w} paños`} de muro sin ventanas${t ? ` y ${t} sobre el cielo` : ''}, contra el sismo`, l, 8, CALC); }
    r('placas-acero', 'Placas y uniones', 'Bases de los pilares y uniones entre vigas', E.placas, 0, EST);
    r('anticorrosivo-acero', 'Anticorrosivo', 'Galones, dos manos', Math.ceil((E.pintar * 2) / 30), 0, CALC);
    mo('mo-acero', 'Fabricar y montar el esqueleto', 'Cortar, soldar, apernar y pintar', E.kg, CALC);
  } else {
  const comun = m.recintos.find((q) => q.id === 'comun').rects.flatMap((q) => [q[0], q[2]]), cruza = Math.max(...comun) - Math.min(...comun) + 0.06, largas = m.vigas.tramos.filter((q) => q[2] - q[1] > 8).length;
  const fe = vigaApoyo(m), cruzan = fe ? m.vigas.tramos.filter(([x, a, b]) => x > fe.x[0] && x < fe.x[1] && a < fe.y && b > fe.y).length : 0, kgFe = fe ? fe.largo * 38.5 * 1.1 : 0, altoPoste = fe ? fe.z0 + m.alturas.losa : 0;
  abre('madera', 'casa', 'Vigas y madera', { pie: fe ? 'Las vigas largas del living se cortan y se apoyan en una viga de fierro escondida sobre el cielo, con sus postes dentro de los muros. Las medidas las confirma el calculista.' : `Las ${['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis'][largas]} vigas del living que cruzan toda la casa miden 8,80 m y no resisten sin un apoyo al medio. La viga de apoyo está sumada, pero la define el calculista.` });
  r('viga-laminada-m3', 'Vigas laminadas de 12 × 28 cm', `${k.vigasN} vigas ocultas, ${fmt(k.vigas)} m en total`, k.vigasM3, 5, PLANO);
  if (fe) {
    r('viga-apoyo', 'Viga de fierro de 26 cm de alto', `Cruza el living de muro a muro, ${fmt(fe.largo)} m, y sostiene ${cruzan} vigas. Se vende en barra de 12 m`, fe.largo, 0, PLANO);
    r('poste-viga', 'Postes de fierro de 7,5 × 7,5 cm', 'Dos, escondidos en el muro del dormitorio 3 y en el de la terraza', 2 * altoPoste, 0, PLANO);
    r('anticorrosivo-viga', 'Anticorrosivo', 'Dos manos en la viga y sus postes', 1, 0, EST);
  } else r('viga-laminada-m3', 'Viga de apoyo de 14 × 42 cm', `Cruza el living por el medio, ${fmt(cruza)} m`, cruza * 0.14 * 0.42, 5, EST);
  r('pino-2x8', 'Pino de 2 × 8"', 'Vigas ocultas sobre dormitorios 2 y 3, pasillo y piezas del cerro, cada 1,22 m', 6 * 4.5 * 2 + 11 * 4.5, 8, EST);
  r('pino-solera', 'Pino impregnado de 2 × 4"', 'Soleras, bordes de vanos y postes en la unión de los paneles', cimiento * 2 + k.bordeVanos + uniones, 8, CALC);
  r('pino-2x6', 'Pino de 2 × 6"', 'Uniones y bordes de los paneles del techo', (Math.ceil(k.largoFuera / 1.22) - 1) * (k.techo / k.largoFuera) + 2 * (k.largoFuera + k.techo / k.largoFuera), 8, CALC);
  r('conector', 'Conectores metálicos', fe ? 'Dos por viga, y dos más donde se cortan en la de fierro' : 'Dos por viga', (k.vigasN + 17 + cruzan) * 2, 0, EST);
  mo('montaje-vigas', 'Montar vigas y postes', 'Vigas del living, del dormitorio principal y de los cielos planos', 1, EST, { fijo: 'vigas' });
  if (fe) mo('mo-acero', 'Fabricar y montar la viga de fierro', 'Con sus postes, placas y pintura', kgFe + 2 * altoPoste * 8.6, PLANO);
  }

  const tabla = m.revestimiento === 'pizarra', enZinc = tabla ? k.techo : k.muros + k.techo; // V53: siding de fibrocemento en los muros; el techo sigue en zinc
  abre('piel', 'casa', tabla ? 'Siding pizarra y techo de zinc negro' : 'Revestimiento de zinc negro', { pie: `${Q ? 'La lana por fuera va en los cuatro lados: corta el frío que pasa por el acero de los muros.' : 'La lana va solo en el cerro y los dos costados, por fuego y ruido.'} Pedir acero prepintado negro: aguanta más el fuego que el zinc puro.${tabla ? ' Cada corte del siding se pinta: falta sumar un tarro chico de retoque.' : ''}` });
  r('membrana', 'Membrana que respira', 'Muros y techo', k.muros + k.techo, 12, PLANO);
  r('lana-rigida-50', 'Lana mineral rígida, 5 cm', Q ? 'Por fuera de la placa, en todos los muros' : 'Por fuera del panel, en el cerro y los costados', Q ? k.muros : k.murosLana, 5, PLANO);
  if (Q) r('lana-100', 'Lana de vidrio de 10 cm', 'Dentro de los muros de afuera, entre los pies', k.muros, 8, PLANO);
  r('pino-2x2', 'Listón de 2 × 2"', E ? 'Cámara de aire detrás del siding, cada 40 cm' : tabla ? 'Cámara de aire: cada 60 cm bajo el zinc y cada 40 detrás del siding' : 'Cámara de aire detrás del zinc, cada 60 cm', E ? k.muros * 2.75 : tabla ? k.techo * 1.9 + k.muros * 2.75 : (k.muros + k.techo) * 1.9, 8, CALC);
  if (E) {
    r('zinc-techo', 'Plancha PV-4 negra de 0,5 mm', Q ? 'Techo. Mide 9,3 m y la plancha 6: pedirla al largo bota menos' : 'Techo, atornillada a las vigas de acero. Mide 9,3 m y la plancha 6: pedirla al largo bota menos', enZinc, 40, PLANO);
    r('lana-120', 'Lana de vidrio de 12 cm', 'Techo. Corrida por debajo de las vigas, para que el acero no la corte', k.techo, 8, PLANO);
    r('polietileno', 'Polietileno 0,2 mm', 'Barrera de vapor bajo la lana del techo, para que no gotee', k.techo, 15, PLANO);
    mo('mo-lana-techo', 'Poner la lana y la barrera de vapor', 'Techo', k.techo, PLANO);
  } else r('zinc-negro', 'Plancha prepintada negra', `${tabla ? 'Techo' : 'Muros y techo. El techo'}${tabla ? ', que' : ''} mide 9,3 m y la plancha 6: pedirla al largo bota menos`, enZinc, 40, PLANO);
  if (tabla) {
    // V60: con `piel` las tablas salen del despiece (uniones y cortes dibujados) y se suma el faldón que tapa el canto de la losa.
    const faldon = faldonPiel(m, k), corte = m.piel ? m.muros.filter((w) => w.ext).map((w) => despiece(m, w)) : null, tablas = corte ? corte.reduce((s, d) => s + d.tablas, 0) : k.muros / (3.66 * SIDING);
    r('siding-pizarra', 'Siding de fibrocemento pizarra', corte ? `Muros por fuera, con ${Math.round(-arranquePiel(m) * 100)} cm bajo el piso para tapar el canto de la losa. El despiece da ${tablas} tablas de 3,66 m, cortadas a ${fmt(m.piel.largo)} m; cada pallet trae 150` : 'Muros por fuera. Cada pallet cubre unos 87 m²', k.muros + faldon, 10, PLANO);
    r('tornillo-siding', 'Tornillos para fibrocemento', 'Uno por tabla en cada listón', (k.muros + faldon) / (vistaDe(m) * 0.4), 10, CALC);
    r('sello-siding', 'Sello de uniones', 'Entre tabla y tabla, y contra ventanas y esquinas. Un tubo cada 8 m', (tablas * 0.19 + k.bordeVanos + 4 * k.alto) / 8, 10, CALC);
  }
  r('hojalateria', 'Forros, esquineros y remates negros', m.botaguas ? 'Bordes del techo, esquinas y los costados de las ventanas' : 'Bordes del techo, esquinas y contorno de ventanas', 2 * (k.largoFuera + k.fondoFuera) + 4 * k.alto + k.bordeVanos - (m.botaguas ? 2 * anchoVentanas : 0), 10, CALC);
  r('canaleta', 'Canaleta', 'Borde del techo hacia el cerro', k.largoFuera, 5, PLANO);
  const ll = m.lluvia, largoDe = (p) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0); // V44: canaletas, bajadas y dren salen del plano
  if (ll) { const [c] = ll.canaletas; r('malla-canaleta', 'Malla contra hojas', 'Sobre la canaleta: el bosque la tapa en un invierno', k.largoFuera, 5, PLANO); r('bajada-110', 'Bajadas de 110 mm', `${c.bajadas.length} en el muro del cerro`, c.bajadas.length * (c.z[0] + m.alturas.losa), 5, PLANO); }
  else r('bajada', 'Bajadas de agua', 'Tres bajadas', 3 * 2.9, 5, EST);
  r('malla-pavesas', 'Malla metálica fina', 'Tapa la cámara de aire contra chispas', (k.contorno * 2 + k.bordeVanos * 0.4) * 0.1, 10, EST);
  r('tornillo-madera', 'Tornillos y clavos', 'Zinc, listones y tabiques', 1, 0, EST, { fijo: 'tornillos' });
  mo('mo-zinc', E ? 'Poner membrana y plancha' : 'Poner membrana, listones y plancha', tabla ? 'Techo' : 'Muros y techo', enZinc, PLANO);
  if (tabla) mo('mo-siding', 'Poner membrana, listones y siding', 'Muros, con los cortes pintados y las uniones selladas', k.muros, PLANO);

  const luc = m.lucarnas ?? [];
  if (luc.length) {
    const [a, b, c, d] = luc[0].rect, n = luc.length;
    abre('lucarnas', 'casa', 'Lucarnas del pasillo', { pie: `Las hace un hojalatero, que garantice por escrito que no se llueven. Alternativa: una ventana de techo hecha, con su propio sello, pide más caída que la de esta casa (${Math.round(-m.alturas.pendiente * 100)} %) o una base que la incline.` });
    r('vidrio-lucarna', 'Termopanel para techo', `${n === 2 ? 'Dos' : n}, de ${fmt(c - a)} × ${fmt(d - b)} m más 5 cm por lado: por fuera templado, por dentro laminado, con control solar`, n * (c - a + 0.1) * (d - b + 0.1), 0, PLANO);
    r('base-lucarna', 'Base de madera, aislación y forro blanco', `Sube ${Math.round(luc[0].brocal * 100)} cm sobre el techo. Con sus sellos`, n, 0, EST);
    r('forro-lucarna', 'Zinc liso y forros', 'Con el desvío para el agua, hasta la cumbrera', n, 0, EST);
    mo('mo-lucarna', 'Hacer y sellar las lucarnas', 'Abrir el techo, armar la base, forrar y poner el vidrio', n, EST);
  }

  const lin = (v) => { const h = k.hojas.find((x) => x.v === v); return `${v.id} · ${v.recinto} (${LADO[v.lado]}): ${fmt(v.a - v.de)} × ${v.dintelA ? `${fmt(v.dintel - v.ante)} a ${fmt(v.dintelA - v.ante)}` : fmt(v.dintel - v.ante)} m, ${!h ? 'fija' : v.hoja ? `fija con hoja ${h.abre ?? 'proyectante'} de ${fmt(h.a - h.de)} × ${fmt(k.altoV(h))}` : v.abre}${v.traslucido ? ', vidrio satinado' : ''}${esAlta(v) ? ', alta' : ''}`; };
  if (m.interior?.ventanas === 'rodon') {
    const g = panos(k), bajas = k.vent.filter((v) => v.ante < 0.8).reduce((s, v) => s + k.m2(v), 0);
    const lista = (l) => { const n = l.map((h) => h.v.recinto[0].toLowerCase() + h.v.recinto.slice(1)); return `${n.slice(0, -1).join(', ')} y ${n.at(-1)}`; }, completas = !!m.interior.hojas; // V48: las que se abren se compran enteras, con su marco
    if (completas) {
      const enteras = k.vent.filter((v) => v.abre).reduce((s, v) => s + 2 * (v.a - v.de + k.altoV(v)), 0), proy = k.hojas.filter((h) => h.abre !== 'abatible'), m2 = (l) => l.reduce((s, h) => s + k.m2(h), 0), fijas = k.vidrio - k.abre;
      abre('ventanas', 'casa', 'Ventanas', { pie: `Los ${g.fijos.length} paños fijos son solo termopanel, sin marco, entre rodones de madera. Las ${k.hojas.length} ventanas que se abren llevan su propio marco, de PVC nogal o de madera. Cotizarlas con las medidas tomadas en obra.`, pedido: ['Paños fijos: solo el termopanel, cortado a medida y con el canto sellado, sin marco. Los que se abren: ventana completa con marco, de PVC folio nogal y, aparte, de madera. Precio con y sin colocación y con control solar en las del frente.', ...k.vent.map(lin)] });
      r('termopanel-m2', 'Termopanel solo, sin marco', `${g.fijos.length} paños fijos; el más grande, de ${fmt(g.mayor.w)} × ${fmt(g.mayor.z)} m`, fijas, 0, PLANO);
      r('ventana-proyectante', 'Ventanas con marco que abren hacia arriba', `${proy.length}, con su termopanel: ${lista(proy)}`, m2(proy), 0, PLANO);
      if (abat.length) r('ventana-abatible', 'Ventanas con marco que abren de lado', `${abat.length}, una por dormitorio, con su termopanel: sirven de salida de emergencia`, m2(abat), 0, PLANO);
      r('recargo-control-solar', 'Vidrio con control solar', 'Solo las ventanas del frente', frente, 0, PLANO);
      r('cerco-ventana', 'Pino cepillado de 2 × 6"', 'Forra los vanos con paños fijos y separa los paños', g.cerco - enteras + g.pies, 15, CALC);
      r('rodon-ventana', 'Rodón de madera de 20 mm', 'Por dentro y por fuera de cada paño fijo', 2 * g.contorno, 12, CALC);
      r('sello-ventana', 'Silicona neutra y calzos', 'Por las dos caras del vidrio fijo', 2 * g.contorno, 10, CALC);
      if (m.botaguas) { // Andrés, 27-dic
        r('cinta-vanos', 'Cinta de butilo para los vanos', 'Alrededor de ventanas y puertas de afuera, antes de ponerlas: primero abajo, después los lados y al final arriba. Protege el borde del muro', k.bordeVanos, 15, CALC);
        r('botaguas', 'Botaguas y cortagoteras negros', `Lata doblada. Abajo, inclinada hacia afuera, sale ${Math.round(m.botaguas.sale * 100)} cm del muro y termina en un doblez; arriba, metida detrás de la membrana`, 2 * anchoVentanas, 10, PLANO);
        r('espuma-ventana', 'Espuma de baja expansión', 'Entre la ventana y el muro, un tarro cada 15 m. La común se infla y dobla el marco', k.bordeVanos / 15, 0, EST);
      }
      r('barniz-ventana', 'Barniz para la madera de las ventanas', 'Galones; se repite cada pocos años', 2, 0, EST);
      mo('mo-termopanel', 'Forrar los vanos y colocar los vidrios fijos', m.botaguas ? 'Con cinta, botaguas, espuma, calzos, sello y rodones' : 'Con calzos, sello y rodones', fijas, PLANO);
      mo('inst-ventana', 'Instalar las ventanas que se abren', m.botaguas ? 'Con cinta, botaguas, espuma y sellos' : 'Con sellos', k.abre, PLANO);
    } else {
    abre('ventanas', 'casa', 'Ventanas', { pie: `Solo termopanel, sin marco ni PVC, entre rodones de madera. Cotizar el vidrio de las ${k.vent.length} juntas y con las medidas tomadas en obra. El precio del m² es el típico publicado, que va de $65.000 a $120.000. Solo las ${k.hojas.length} hojas que se abren llevan bastidor de madera.`, pedido: [`Solo el termopanel, cortado a medida y con el canto sellado, sin marco. Precio con y sin colocación y con control solar en las del frente${bajas > 0 ? '; templado en las que parten a menos de 80 cm del piso' : ''}.`, ...k.vent.map(lin)] });
    r('termopanel-m2', 'Termopanel solo, sin marco', `${g.fijos.length} paños fijos y ${k.hojas.length} hojas; el más grande, de ${fmt(g.mayor.w)} × ${fmt(g.mayor.z)} m`, k.vidrio, 0, PLANO);
    r('recargo-control-solar', 'Vidrio con control solar', 'Solo las ventanas del frente', frente, 0, PLANO);
    if (bajas > 0) r('recargo-templado', 'Vidrio templado', `Las que parten a menos de 80 cm del piso: ${[...new Set(k.vent.filter((v) => v.ante < 0.8).map((v) => v.recinto.split(',')[0]))].join(' y ')}`, bajas, 0, PLANO);
    r('cerco-ventana', 'Pino cepillado de 2 × 6"', 'Forra cada vano y separa los paños', g.cerco + g.pies, 15, CALC);
    r('rodon-ventana', 'Rodón de madera de 20 mm', 'Por dentro y por fuera de cada paño', 2 * g.contorno, 12, CALC);
    r('sello-ventana', 'Silicona neutra y calzos', 'Por las dos caras del vidrio', 2 * g.contorno, 10, CALC);
    r('bastidor-proyectante', 'Bastidores de madera que abren hacia arriba', 'Estudio, logia, cocina, living, comedor, los dos baños y un lado de la TV. Sin el vidrio, que está arriba', k.hojas.length - abat.length, 0, PLANO);
    r('bastidor-abatible', 'Bastidores de madera que abren de lado', 'Uno por dormitorio, sirven de salida de emergencia', abat.length, 0, PLANO);
    r('barniz-ventana', 'Barniz para la madera de las ventanas', 'Galones; se repite cada pocos años', 2, 0, EST);
    mo('mo-termopanel', 'Forrar los vanos y colocar los vidrios', 'Con calzos, sello y rodones', k.vidrio, PLANO);
    }
  } else {
  abre('ventanas', 'casa', 'Ventanas', { pie: `Cotizar las ${k.vent.length} juntas y por medida: el precio por m² es solo una guía. Marco de PVC negro con termopanel; control solar en las del frente.`, pedido: ['Marco de PVC negro (o folio negro) con termopanel. Precio con y sin instalación, y con control solar en las del frente.', ...k.vent.map(lin)] });
  r('vent-fija-m2', 'Paños fijos grandes', `${fijo.filter((f) => f.q > 1.2).length} paños de más de 1,2 m²`, grande, 0, PLANO);
  r('vent-fija-chica', 'Paños fijos chicos', 'Junto a las hojas que se abren y en el paso de la suite', chico, 0, PLANO);
  r('vent-proyectante', 'Hojas proyectantes', 'Estudio, logia, cocina, comedor, living y un lado de la TV', proy.length, 0, PLANO);
  r('vent-abatible', 'Hojas que abren de lado', 'Una por dormitorio, sirven de salida de emergencia', abat.length, 0, PLANO);
  r('vent-bano', 'Ventanas de baño, vidrio satinado', 'Los dos baños', chicas.length, 0, PLANO);
  r('recargo-control-solar', 'Vidrio con control solar', 'Solo las ventanas del frente', frente, 0, PLANO);
  mo('inst-ventana', 'Instalar las ventanas', 'Con sellos', k.vidrio, PLANO);
  }

  const ocultas = k.puertas.filter((p) => p.oculta), giran = k.puertas.filter((p) => !p.ext && !p.oculta && p.tipo !== 'corredera'), blancas = giran.filter((p) => p.blanca), conChapa = giran.filter((p) => !p.blanca), corren = k.puertas.filter((p) => p.tipo === 'corredera');
  abre('puertas', 'casa', 'Puertas', { pedido: k.puertas.map((p) => `${p.id} · ${p.recinto}: ${fmt(p.a - p.de)} × ${fmt(p.dintel)} m de vano, ${p.tipo === 'corredera' ? 'corredera' : 'gira'}${p.ext ? ', exterior' : ''}${p.oculta ? ', escondida: sin marco, a ras del muro y con su misma tabla' : ''}`) });
  r('puerta-entrada', 'Puerta de entrada', '1,12 × 2,20 m, a la terraza', 1, 0, PLANO);
  if (m.entrada) r('pino-muro-cara', 'Paño de madera junto a la puerta', `${fmt(m.entrada.pano[1] - m.entrada.pano[0])} × ${fmt(m.entrada.pano[2])} m, bajo techo, igual al muro de la terraza. La banca no está en la lista: falta precio`, (m.entrada.pano[1] - m.entrada.pano[0]) * m.entrada.pano[2], 10, PLANO);
  r('puerta-logia-alt', 'Puerta de seguridad de la logia', 'Vano de 0,90 × 2,20 m: queda atrás, lejos de la entrada', 1, 0, PLANO);
  r('cerradura-ext', 'Cerraduras de seguridad', 'Puertas exteriores', 2, 0, PLANO);
  if (blancas.length) r('puerta-interior', 'Puerta interior blanca y lisa, con marco', blancas.map((p) => p.recinto).join(', '), blancas.length, 0, PLANO);
  if (conChapa.length) r(m.interior ? 'puerta-enchapada' : 'puerta-interior', m.interior ? 'Puertas interiores lisas, con marco' : 'Puertas interiores con marco', conChapa.map((p) => p.recinto.toLowerCase()).join(', '), conChapa.length, 0, PLANO);
  if (giran.length) r('manilla', 'Manillas con bisagras', 'Puertas interiores que giran', giran.length, 0, PLANO);
  if (corren.length) r('puerta-corredera-alt', 'Puertas de corredera con riel', corren.map((p) => p.recinto.toLowerCase()).join(' y '), corren.length, 0, PLANO);
  if (ocultas.length) {
    const y = (l) => l.slice(0, -1).join(', ') + (l.length > 1 ? ' y ' : '') + l.at(-1), donde = y(ocultas.map((p) => p.recinto.toLowerCase()));
    r('puerta-oculta', 'Puertas escondidas en la pared', `${donde[0].toUpperCase()}${donde.slice(1)}: ${y(ocultas.map((p) => fmt(p.a - p.de)))} × ${fmt(ocultas[0].dintel)} m. La tabla de afuera está contada con las paredes`, ocultas.length, 0, PLANO);
    r('herraje-oculta', 'Bisagras, picaporte de rodillo y seguro', 'Un juego por puerta escondida', ocultas.length, 0, PLANO);
    r('pomo-haya', 'Pomos de madera natural', 'Puertas escondidas, por los dos lados', 2 * ocultas.length, 0, PLANO);
    mo('calzar-oculta', 'Calzar las puertas escondidas', 'Cortar la tabla en su lugar para que la línea siga', ocultas.length, PLANO, { fijo: 'puerta' });
  }
  mo('colocar-puerta', 'Poner las puertas', 'Marco, hoja y cerradura', k.puertas.length, PLANO, { fijo: 'puerta' });

  const rh = (2.26 + 3 + 3 + 2.1 + 3 + (k.rec['wc-visitas'] ? 6.1 : visitas ? 4.7 : 0)) * m.alturas.cielo;
  abre('tabiques', 'casa', 'Tabiques, cielos y yeso-cartón', { pie: 'Yeso-cartón contra fuego (RF) en muros exteriores y cielos: sobre 140 m² la estructura debe resistir 30 minutos.' });
  r(Q?.sip ? 'pino-tabique' : 'pino-2x3', 'Pino seco de 2 × 3"', Q ? 'Tabiques que no cargan, un pie cada 40 cm' : 'Tabiques, un pie cada 40 cm', (k.tabiques - k.cargan) * 3.5, 8, CALC);
  r('lana-50', 'Lana de vidrio o mineral, 5 cm', Q?.sip ? 'Dentro de los tabiques que no cargan, por el ruido' : 'Dentro de los tabiques, por el ruido', k.tabiques - (Q?.sip ? k.cargan : 0), 5, PLANO);
  const rf = Math.max(0, 2 * k.cargan - rh); // los muros de adentro que cargan van con yeso contra fuego, menos sus caras hacia los baños
  r('yeso-st10', 'Yeso-cartón corriente', Q ? 'Las dos caras de los tabiques que no cargan' : 'Las dos caras de los tabiques', k.tabiques * 2 - rh - rf, SOBRA.plancha, PLANO);
  r('yeso-rh', 'Yeso-cartón para humedad', 'Caras hacia los baños', rh, SOBRA.plancha, CALC);
  r('yeso-rf15', 'Yeso-cartón contra fuego, 15 mm', `Muros exteriores por dentro${Q ? ', muros de adentro que cargan' : ''} y todos los cielos`, k.muros + rf + k.inclinado + k.plano, SOBRA.plancha, PLANO);
  r('metalcon-cielo', 'Perfil para cielo', 'Cada 40 cm', (k.inclinado + k.plano) * 2.8, 8, CALC);
  r('cinta-pasta', 'Cinta y masilla', 'Todas las junturas', k.tabiques * 2 + k.muros + k.inclinado + k.plano, 0, PLANO);
  mo('mo-tabique', 'Armar los tabiques', 'Con lana y yeso-cartón por las dos caras', k.tabiques - k.cargan, PLANO);
  mo('mo-yeso-muro', 'Forrar muros y cielos', 'Muros exteriores por dentro y cielos', k.muros + k.inclinado + k.plano, PLANO);

  const ducha = k.mueble('ducha')[0].rect, tina = k.mueble('tina')[0].rect, meson = k.mueble('meson').slice(1).reduce((s, q) => s + k.frente(q), 0), dDucha = ducha[2] - ducha[0] + 2 * (ducha[3] - ducha[1]), dTina = tina[2] - tina[0] + 2 * (tina[3] - tina[1]), paredes = m.interior?.lisos ? tablas(m) : null, entero = m.interior?.banos === 'ceramica', ceramica = (entero ? paredes.liso : (dDucha + dTina) * 2.1) + meson * (m.interior?.salpicadero ?? 0.6) + 1.3, pisos = seco + humedo;
  const maderato = m.interior?.piso === 'maderato';
  abre('pisos', 'casa', 'Pisos, cerámicas y pintura', { pie: maderato ? 'El Maderato no es antideslizante: por eso baños y logia llevan otro. Está en oferta de outlet; conviene comprarlo todo junto y del mismo lote.' : 'Porcelanato por el perro, el barro y los 25 años. Pedir tránsito alto (PEI IV) y antideslizante en baños y logia.' });
  r(maderato ? 'piso-maderato' : 'porcelanato-madera-alt', maderato ? 'Piso de la casa' : 'Porcelanato símil madera', 'Toda la casa menos baños y logia', seco, SOBRA.piso, PLANO);
  r('porcelanato-bano', 'Porcelanato antideslizante', 'Baños y logia', humedo, SOBRA.piso, PLANO);
  r('ceramica-muro', 'Cerámica de muro', entero ? 'Los tres baños enteros, de piso a cielo, y el muro de la cocina' : 'Ducha y tina hasta 2,10 m, y muro de la cocina', ceramica, 10, CALC);
  r('adhesivo', 'Adhesivo', 'Pisos y cerámicas', pisos + ceramica, 5, PLANO, { pegado: seco }); // `pegado`: lo que se ahorra si el piso va flotante
  r('frague-cafe', 'Fragüe café', 'Piso de la casa: uno blanco marcaría cada tabla', seco, 5, PLANO, { pegado: seco });
  r('frague', 'Fragüe blanco', 'Cerámicas y los demás pisos', humedo + ceramica, 5, PLANO);
  r('impermeabilizante', 'Impermeabilizante', 'Muros de ducha y tina, y piso de los baños', (dDucha + dTina) * 2.1 + banos, 5, CALC);
  const gp = guardapolvos(m).reduce((s, q) => s + q.l, 0); // V53: contado tramo por tramo
  if (gp) r('guardapolvo-blanco', 'Guardapolvo', 'Toda la casa menos los baños, que llevan cerámica hasta el piso. Sigue por las puertas escondidas', gp, 8, PLANO);
  else r('guardapolvo', 'Guardapolvo', 'Orilla de todas las piezas', k.zocalo, 8, CALC);
  const banosLisos = paredes && !entero ? paredes.liso - (dDucha + dTina) * 2.1 : 0; // la pared de los baños, sin la cerámica
  const pintaMuro = paredes ? paredes.m2 + banosLisos : k.muros + k.tabiques * 2 - ceramica, cielos = k.inclinado + k.plano; // con tablas, solo se empastan el cielo y los baños
  r('pasta-muro', 'Pasta de muro', entero ? 'Cielos: las paredes van con tabla o cerámica' : paredes ? 'Cielos y paredes de los baños' : m.interior ? 'Cielos: las paredes van con tabla' : 'Muros y cielos', paredes ? cielos + banosLisos : m.interior ? cielos : pintaMuro + cielos, 5, PLANO);
  r('pintura-muro', m.interior ? 'Pintura blanca lavable' : 'Pintura lavable', entero ? 'Tablas de las paredes, dos manos' : paredes ? 'Tablas y paredes de los baños, dos manos' : m.interior ? 'Tablas de las paredes, dos manos' : 'Muros, dos manos', pintaMuro, 5, PLANO);
  r('pintura-cielo', 'Pintura de cielo', 'Dos manos', k.inclinado + k.plano, 5, PLANO);
  r('pintura-puertas', 'Esmalte para puertas', 'Galones', 2, 0, EST);
  mo('mo-porcelanato', 'Poner pisos y cerámicas', '', pisos + ceramica, PLANO);
  if (gp) mo('mo-guardapolvo', 'Poner los guardapolvos', '', gp, EST);
  mo('mo-pintura', 'Empastar y pintar', 'Muros y cielos', pintaMuro + k.inclinado + k.plano, PLANO);
  if (paredes) {
    abre('tablas', 'casa', 'Paredes de tabla blanca', { pie: 'Van sobre el yeso-cartón, que queda por el fuego y el ruido. Van en toda la casa menos los baños, la cerámica, el interior de los clósets y detrás de los muebles de cocina. Las puertas de los clósets están en su partida.' });
    r('tabla-interior', 'Tabla de pino para las paredes', `${fmt(paredes.m2)} m² de pared, sin los baños. Contadas fila por fila, más 10 % por nudos y cortes malos`, paredes.tablas, 10, CALC);
    r('fijacion-tabla', 'Clavos y adhesivo', '', paredes.m2, 0, EST);
    mo('mo-tabla', 'Poner las tablas', '', paredes.m2, PLANO);
  }

  abre('banos', 'casa', 'Baños');
  r('wc', 'WC de doble descarga', visitas ? 'Los dos baños y el de visitas' : 'Los dos baños', 2 + visitas, 0, PLANO);
  const dobles = k.mueble('vanitorio').filter((q) => k.frente(q) > 1.35).length; // desde la V48 la suite lleva un solo lavamanos
  if (dobles) r('vanitorio-doble', 'Vanitorio de 1,50 m, dos lavamanos', 'Suite', dobles, 0, PLANO); else r('vanitorio-suite', 'Vanitorio de 1,20 m, un lavamanos', 'Suite', 1, 0, PLANO);
  r('vanitorio-120', 'Vanitorio de 1,08 m', 'Baño 2', 1, 0, PLANO);
  if (visitas) r('lavamanos-muro', 'Lavamanos chico, colgado del muro', 'Baño de visitas', visitas, 0, PLANO);
  r('griferia-lavamanos', 'Grifería de lavamanos', '', 2 + dobles + visitas, 0, PLANO);
  r('tina-180', 'Tina de 1,80 m', 'Suite, sin hidromasaje', 1, 0, PLANO);
  r('griferia-tina', 'Grifería de tina con ducha teléfono', 'Suite', 1, 0, PLANO);
  r('receptaculo', 'Receptáculo de ducha', 'Baño 2, espacio de 2,02 × 0,90 m', 1, 0, PLANO);
  r('shower-door', 'Shower door', 'Baño 2', 1, 0, PLANO);
  r('griferia-ducha', 'Grifería de ducha', 'Baño 2', 1, 0, PLANO);
  r('espejo', 'Espejos', '', 2 + visitas, 0, EST);
  r('accesorios-bano', 'Juego de accesorios', '', 2 + visitas, 0, EST);
  r('extractor', 'Extractor con sensor', '', 2 + visitas, 0, PLANO);
  if (visitas && !k.rec['wc-visitas']) r('ducto-extractor', 'Ducto al techo para el extractor', 'Baño de visitas, que no tiene ventana', visitas, 0, EST);
  mo('mo-bano', 'Instalar los artefactos', 'Por baño', 2 + visitas, PLANO);

  const [mLogia, ...mCocina] = k.mueble('meson'), largo = mCocina.reduce((s, q) => s + k.frente(q), 0), isla = k.mueble('isla')[0].rect, bajos = largo + k.frente({ rect: isla });
  abre('cocina', 'casa', 'Cocina y logia', { pie: 'No incluye refrigerador, congelador, lavavajillas, lavadora ni secadora.' });
  const enLogia = k.mueble('aereo').filter((q) => q.espalda === 'S'), aereo = k.mueble('aereo').find((q) => q.espalda !== 'S');
  r('muebles-cocina', 'Muebles de cocina', `Mesón${mCocina.length > 1 ? ' en L' : ''} de ${fmt(largo)} m e isla de ${fmt(k.frente({ rect: isla }))} m${aereo ? `, con un aéreo de ${fmt(k.frente(aereo))} m: el precio por metro ya incluye muebles de arriba` : ''}`, bajos, 0, PLANO);
  r('cubierta-cuarzo', 'Cubierta de la cocina', 'Mesón e isla', largo * 0.65 + area([isla]), 5, PLANO);
  r('lavaplatos', 'Lavaplatos', '', 1, 0, PLANO);
  r('griferia-cocina', 'Grifería de cocina', '', 1, 0, PLANO);
  r('encimera', 'Encimera eléctrica', '', 1, 0, PLANO);
  r('horno', 'Horno eléctrico empotrado', '', 1, 0, EST);
  r('campana-cocina', 'Campana con salida afuera', '', 1, 0, EST);
  r('lavadero', 'Lavadero con mueble', 'Logia', 1, 0, EST);
  r('cubierta-postformada', 'Cubierta sencilla', `Mesón de la logia, ${fmt(k.frente(mLogia))} m`, k.frente(mLogia), 0, PLANO);

  if (enLogia.length) r('mueble-logia', 'Mueble sobre la lavadora y la secadora', `Colgado, ${fmt(k.frente(enLogia[0]))} m, para la ropa blanca`, k.frente(enLogia[0]), 0, PLANO);

  const closets = [...k.mueble('closet'), ...k.mueble('despensa')];
  abre('closets', 'casa', 'Clósets y recibidor', { pie: 'Con barra y repisas de tienda, sin puertas, cuesta bastante menos: sirve para llegar a vivir y hacerlos a medida después.' });
  const obra = closets.filter((c) => c.obra), suelto = obra.length ? closets.length - obra.length : 0; // el mueble alto del aseo, en la logia (V53)
  r('closet-medida', 'Clósets', `Vestidor${closets.some((c) => m.recintos.find((r) => r.id === 'estudio')?.rects.some(([a, b, x, y]) => c.rect[0] >= a && c.rect[1] >= b && c.rect[2] <= x && c.rect[3] <= y)) ? ', dormitorios y estudio' : ' y dormitorios'}: ${closets.length - suelto}${closets[0].obra ? ' en obra, entre tabiques, de piso a cielo y con puertas de tabla blanca' : ' muebles, instalados'}${suelto ? `, y un mueble alto para el aseo${k.mueble('despensa')[0].pellet ? ' y el pellet' : ''} en la logia` : ''}`, closets.reduce((s, c) => s + k.frente(c), 0), 0, PLANO);
  if (m.interior?.tirador === 'madera') r('tirador-closet', 'Tiradores redondos de madera', 'Uno por puerta de clóset, con el mismo tono de los pomos', closets.reduce((s, c) => s + Math.max(1, Math.round(k.frente(c) / 0.5)), 0), 0, PLANO);
  if (k.mueble('recibidor').length) r('recibidor', 'Percheros y recibidor', 'Entrada: dos tablas con colgadores y un mueble de 0,70 m, instalados', 1, 0, EST);

  // Desde la V42 los puntos salen del plano eléctrico, uno por uno.
  function electricidad() {
    const e = m.electrico, c = circuitos(m), de = (...t) => e.puntos.filter((p) => t.includes(p.tipo)), dentro = e.luces.filter((l) => l.circuito !== 19), focos = (l, t) => l.filter((q) => (q.tipo ?? 'foco') === t).reduce((s, q) => s + focosDe(m, q).length, 0);
    const cielo = focos(dentro, 'foco'), muro = focos(dentro, 'aplique'), tiras = focos(dentro, 'barra'), fuera = e.luces.filter((l) => l.circuito === 19).reduce((s, l) => s + focosDe(m, l).length, 0), luces = cielo + muro + tiras;
    const enchufes = de('enchufe'), cocina = enchufes.filter((p) => p.w >= 1000), lluvia = enchufes.filter((p) => p.ip), piso = enchufes.filter((p) => p.piso), paneles = de('panel').length, comunes = enchufes.length - cocina.length - lluvia.length - piso.length + paneles, red = de('red').length, fijas = de('fija').length, sensores = e.luces.filter((l) => Array.isArray(l.sensor)).length, puntos = luces + fuera + sensores + enchufes.length + fijas + paneles + red, dif = new Set(c.map((q) => q.dif)).size;
    abre('electricidad', 'casa', 'Electricidad', { pie: `Cantidades del plano eléctrico: ${c.length} circuitos, ${enchufes.length} enchufes y ${luces + fuera} luces. Los metros de cable y de tubo son estimados. El tablero de respaldo va con los paneles solares. La luz de la parcela es monofásica: el empalme está cotizado en 40 A y la casa pide más. Falta saber de cuántos amperes lo dan.` });
    if (e.foco) {   // desde la V47, lámparas elegidas en EGLO
      const sellados = dentro.filter((l) => !l.tipo && l.ip).reduce((s, l) => s + focosDe(m, l).length, 0), espejos = dentro.filter((l) => l.tipo === 'barra' && l.ip).length;
      r('foco-eglo', 'Focos embutidos', 'Cielos de toda la casa, menos los baños', cielo - sellados, 0, PLANO);
      r('foco-sellado-eglo', 'Focos sellados', 'Los tres baños', sellados, 0, PLANO);
      r('lectura-eglo', 'Luces de lectura', 'A los lados de las camas', muro, 0, PLANO);
      r('luz-mueble-eglo', 'Luz bajo el mueble aéreo', 'Mesón de la cocina', tiras - espejos, 0, PLANO);
      r('luz-espejo-eglo', 'Luz de los espejos', 'Baño de la suite y baño 2', espejos, 0, PLANO);
      r('luz-afuera-eglo', 'Luces de afuera', 'Repartidas en el cielo: garage, terraza y quincho. Una más en la puerta de la logia' + (m.banoAfuera ? ' y otra en el baño exterior' : ''), fuera, 0, PLANO);
      r('sensor-eglo', 'Sensor de movimiento', sensores > 1 ? 'Uno prende las luces del garage y otro, la del baño exterior' : 'Prende juntas las luces del garage', sensores, 0, PLANO);
    } else {
      r('foco-led', 'Focos LED embutidos', 'Cielos de toda la casa. En las duchas, uno sellado contra el agua', cielo, 0, PLANO);
      r('aplique-lectura', 'Luces de lectura', 'A los lados de las camas', muro, 0, PLANO);
      r('tira-led', 'Tiras de luz', 'Espejos de los baños y mueble aéreo de la cocina', tiras, 0, PLANO);
      r('lampara-exterior', 'Luces de exterior', 'Entrada, terraza, quincho, autos y logia', fuera, 0, PLANO);
    }
    r('enchufe', 'Enchufes dobles', paneles ? 'Dos son para los paneles calefactores' : '', comunes, 0, PLANO);
    r('enchufe-16', 'Enchufes dobles de 16 A', 'Cocina, logia y baños', cocina.length, 0, PLANO);
    r('enchufe-exterior', 'Enchufes con tapa contra la lluvia', 'Terraza, quincho, autos y frente', lluvia.length, 0, PLANO);
    r('enchufe-piso', 'Enchufe en el piso', 'Detrás del sofá', piso.length, 0, PLANO);
    r('interruptor', 'Interruptores', '', e.interruptores.length, 0, PLANO);
    r('toma-red', 'Puntos de red', 'Router, wifi del pasillo, dos TV y el escritorio de Alicia', red, 0, PLANO);
    r('cable-15', 'Cable de 1,5 mm²', 'Luces', luces * 12, 5, EST);
    r('cable-25', 'Cable de 2,5 mm²', 'Enchufes, luces de afuera y equipos', (enchufes.length + fuera + fijas + paneles + de('split').length) * 18, 5, EST);
    r('cable-4', 'Cable de 4 mm²', 'Horno', 48, 5, EST);
    r('cable-6', 'Cable de 6 mm²', 'Del medidor al tablero, 20 m supuestos en trifásico', 100, 5, EST);
    r('cable-10', 'Cable de 10 mm²', 'Encimera', 51, 5, EST);
    r('cable-red', 'Cable de red', '', red * 20, 5, EST);
    r('conduit', 'Tubo para cables', '', puntos * 5, 5, EST);
    r('caja-derivacion', 'Cajas', '', puntos + e.interruptores.length - cielo, 0, EST);
    r('tablero-36', 'Tablero general', 'Con espacio para crecer', 1, 0, PLANO);
    r('automatico', 'Automáticos', 'Uno por circuito y el general', c.length + 1, 0, PLANO);
    r('diferencial-40', 'Diferenciales de 40 A', 'Hasta tres circuitos en cada uno', dif, 0, PLANO);
    r('tierra', 'Puesta a tierra', '', 1, 0, EST);
    r('detector-humo', 'Detectores de humo', 'Dormitorios y pasillo', de('humo').length, 0, PLANO);
    mo('mo-punto-electrico', 'Instalar los puntos', 'Luces, enchufes, equipos y red', puntos, PLANO);
    mo('te1', 'Declaración TE1 ante la SEC', 'Obligatoria para conectar la luz', 1, EST);
  }
  if (m.electrico) electricidad();
  else {
    const luces = k.focos + 20 + visitas, fuera = 7, enchufes = 43 + visitas, puntos = luces + fuera + enchufes;
    abre('electricidad', 'casa', 'Electricidad', { pie: `El plano solo trae los ${k.focos} focos del living y el dormitorio principal. Lo demás es una estimación hasta tener el proyecto eléctrico.` });
    r('foco-led', 'Focos LED embutidos', `${k.focos} del plano y ${20 + visitas} estimados para el resto`, luces, 0, EST);
    r('lampara-exterior', 'Luces de exterior', 'Entrada, logia, terraza y autos', fuera, 0, EST);
    r('enchufe', 'Enchufes dobles', '', enchufes, 0, EST);
    r('interruptor', 'Interruptores', '', 20, 0, EST);
    r('cable-15', 'Cable de 1,5 mm²', 'Luces', (luces + fuera) * 12, 5, EST);
    r('cable-25', 'Cable de 2,5 mm²', 'Enchufes', enchufes * 18, 5, EST);
    r('cable-6', 'Cable de 6 mm²', 'Encimera, horno y alimentador', 150, 5, EST);
    r('conduit', 'Tubo para cables', '', puntos * 5, 5, EST);
    r('caja-derivacion', 'Cajas', '', 95, 0, EST);
    r('tablero', 'Tablero', '', 1, 0, EST);
    r('automatico', 'Automáticos', '', 14, 0, EST);
    r('diferencial', 'Diferenciales', '', 4, 0, EST);
    r('tierra', 'Puesta a tierra', '', 1, 0, EST);
    r('detector-humo', 'Detectores de humo', 'Dormitorios y pasillo', 4, 0, EST);
    mo('mo-punto-electrico', 'Instalar los puntos', 'Luces y enchufes', puntos, EST);
    mo('te1', 'Declaración TE1 ante la SEC', 'Obligatoria para conectar la luz', 1, EST);
  }

  abre('agua', 'casa', 'Agua y alcantarillado');
  r('ppr-20', 'Cañería de agua fría y caliente', 'Cocina, logia y baños están en línea contra el cerro', 90 + 8 * visitas, 8, EST);
  r('llave-paso', 'Llaves de paso', '', 10, 0, EST);
  r('pvc-110', 'Tubo sanitario de 110 mm', 'Colector detrás de la casa', 22 + 4 * visitas, 8, EST);
  r('pvc-50', 'Tubo sanitario de 50 mm', 'Lavamanos, ducha, tina, cocina y logia', 22 + 3 * visitas, 8, EST);
  r('camara', 'Cámaras de inspección', '', 3, 0, EST);
  r('desgrasadora', 'Cámara desgrasadora', 'Cocina', 1, 0, EST);
  mo('mo-gasfiter', 'Gasfitería completa', 'Dos baños, cocina y logia', 1, EST);
  if (visitas) mo('mo-gasfiter-visitas', 'Gasfitería del baño de visitas', 'Agua fría y caliente, y desagüe de WC y lavamanos', visitas, EST);

  const estufa = k.mueble('estufa').length, calefactores = m.electrico?.puntos.filter((p) => p.tipo === 'panel').length ?? 0;
  abre('clima', 'casa', m.gas ? 'Calefacción' : 'Calefacción y agua caliente', { pie: estufa ? `La estufa calienta el living, el comedor y la cocina${calefactores ? '. El dormitorio principal lleva aire y los otros dos, un panel eléctrico' : ', y un split cada dormitorio'}: con las puertas cerradas el calor no llega a las piezas. El living queda sin aire frío; si en verano hace falta, se suma un split. La instalación la firma alguien autorizado y la estufa lleva sello SEC.` : 'Un split por recinto, como propuso el experto en energía. Se pueden poner de a uno.' });
  if (estufa) {
    r('estufa-pellet', 'Estufa a pellet de 6 kW', 'Living, comedor y cocina', estufa, 0, PLANO);
    if (k.mueble('estufa')[0].ducto.muro) {
      r('kit-muro-pellet', 'Kit para salir por el muro', 'Ducto de 80 mm con registro, codo y gorro: sube por dentro', estufa, 0, PLANO);
      r('canon-pellet', 'Cañón extra de 1 m', 'Para que los gases salgan sobre las cabezas', estufa, 0, PLANO);
      r('paso-muro', 'Paso aislado por el muro', 'Donde el ducto cruza el muro', estufa, 0, EST);
      r('toma-aire', 'Toma de aire con rejilla', 'La pide el manual: 80 cm² libres', estufa, 0, PLANO);
    } else {
      r('ducto-pellet', 'Ducto de 80 mm', 'Sube derecho por dentro y sale por el techo', estufa, 0, PLANO);
      r('paso-techo', 'Paso aislado y bota de techo', 'Donde el ducto cruza el panel', estufa, 0, EST);
    }
    mo('inst-estufa', 'Instalar la estufa', '', estufa, PLANO);
  } else r('split-18', 'Split de 18.000 BTU', 'Living, comedor y cocina', 1, 0, EST);
  const equipos = m.electrico?.puntos.filter((p) => p.tipo === 'split') ?? [], doce = equipos.filter((p) => p.btu === 12000).length;
  if (doce) r('split-12', 'Split de 12.000 BTU', 'Dormitorio principal, con su paso y el vestidor', doce, 0, CALC);
  if (3 - doce - calefactores > 0) r('split-9', 'Split de 9.000 BTU', 'Un equipo por dormitorio', 3 - doce - calefactores, 0, EST);
  if (calefactores) r('panel-calefactor', 'Panel calefactor de 1.000 W', 'Dormitorio de Alicia y dormitorio 3, colgado del muro y con termostato', calefactores, 0, CALC);
  if (!m.gas) r('termo-bc', 'Agua caliente', 'Para toda la casa', 1, 0, EST);
  mo('inst-split', calefactores ? 'Instalar el split' : 'Instalar los splits', '', (estufa ? 3 : 4) - calefactores, EST);
  if (m.gas) {
    const tubo = m.gas.caneria, largo = tubo.slice(1).reduce((s, q, i) => s + Math.hypot(...q.map((v, j) => v - tubo[i][j])), 0);
    abre('gas', 'casa', 'Gas y agua caliente', { pie: 'Lo instala y lo declara (TC6) alguien autorizado por la SEC. El calefont va afuera, en un gabinete ventilado: hay que confirmar que el fabricante lo permita a la intemperie. Los balones llenos se compran aparte: cada uno cuesta entre $64.000 y $115.000.' });
    r('calefont', 'Calefont de 13 a 14 litros', 'Afuera, contra el muro del cerro. Con más litros la norma puede pedir más balones', 1, 0, PLANO);
    r('gabinete-calefont', 'Gabinete para el calefont', 'Metálico, para la intemperie', 1, 0, PLANO);
    r('helada-calefont', 'Protección contra heladas', 'Cañerías aisladas y llave para vaciar el calefont', 1, 0, EST);
    r('ducto-calefont', 'Ducto de salida', 'Sube del gabinete y bota hacia el cerro, a 2,35 m', 1, 0, EST);
    r('gabinete-gas', 'Gabinete para dos balones', 'Metálico, con ventilación, detrás de la cocina', 1, 0, PLANO);
    r('envase-gas', 'Balones de 45 kg vacíos', 'Uno en uso y otro de reserva', 2, 0, PLANO);
    r('regulador-gas', 'Regulador, flexibles y llaves', '', 1, 0, EST);
    r('cobre-gas', 'Cañería de cobre', 'Por fuera, de los balones al calefont', largo, 10, PLANO);
    mo('inst-calefont', 'Instalar el calefont', '', 1, EST);
    mo('inst-gas', 'Red de gas y declaración TC6', 'Incluye el radier del gabinete', 1, EST);
  }

  const T = k.techoF, atras = T.caida === 'y', tm2 = area([T.rect]), placa = T.placa ? area([T.placa]) : 0, abierto = T.abierto ? area([T.abierto]) : 0, autos = T.plancha ? area([T.plancha]) : k.ext.autos, [tl, tf] = [T.rect[2] - T.rect[0], T.rect[3] - T.rect[1]];
  const { extra } = aceroAfuera(T), A = T.acero && esqueletoAutos(m); // hacia el cerro y a 3,60 m al frente (V53): pilares más largos y dos vigas de todo el largo
  abre('techo-autos', 'afuera', 'Techo de la terraza y los autos', { pie: atras ? `Un solo techo para el quincho y los autos, que cae ${Math.round(-T.pendiente * 100)} % hacia el cerro, igual que el de la casa: el fabricante del policarbonato pide al menos 10 %. Sobre los autos va zinc: ahí los paneles solares ya tapan la luz. El fierro lo confirma el calculista.` : T.lamina ? 'Policarbonato acanalado solo sobre la terraza. El fabricante pide 10 % de caída y el techo tiene 5 %, porque con más no pasan los autos: por eso el traslape largo y el sello. Sobre los autos va zinc: ahí los paneles solares ya tapan la luz.' : 'Vidrio solo sobre la terraza. Sobre los autos va plancha: ahí los paneles solares ya tapan la luz.' });
  if (A) { // V58: pieza por pieza
    const que = { 'IPE 200': ['ipe-200', 'Vigas de orilla, IPE 200', 'Una adelante y otra atrás, de todo el largo'], '150x50x3': ['tubo-150x50x3', 'Vigas de 150 × 50 × 3 mm', 'De una orilla a la otra, cada 1,11 m o menos'], '200x100x4': ['tubo-200x100x4', 'Vigas de 200 × 100 × 4 mm', 'Dos, soldadas a los pilares'], '150x150x4': ['tubo-150x150x4', 'Pilares de 150 × 150 × 4 mm', `${T.pilares.length}, uno en cada zapata`], '40x40x2': ['tubo-40x40x2', 'Costaneras de 40 × 40 × 2 mm', 'Bajo el policarbonato cada 65 cm o menos y bajo la plancha cada 1,20 m'] };
    for (const [q, l] of Object.entries(A.metros)) r(que[q][0], que[q][1], que[q][2], l, 0, PLANO, { piezas: piezasAutos(m)[q] });
    r('placas-acero', 'Placas y uniones', 'Bases de los pilares, uniones entre vigas y los dos apoyos en la casa, que lo sujetan y lo dejan correr solo hacia ella', A.placas, 0, EST);
  } else r('acero-tubular', 'Acero para pilares y vigas', `${fmt(tm2)} m² de techo, cerca de 17 kg por m²`, tm2 * 17, 8, EST);
  if (extra && !A) r('acero-tubular', 'Acero por subir el techo', 'Pilares más largos y una viga de todo el largo adelante y otra atrás', extra, 8, EST);
  if (atras) { // V56: no estaban en la lista
    const n = T.pilares.length, Z = m.estructura?.techoAutos, m3 = Z ? n * Z[0] * Z[1] * Z[2] : n * 0.6 * 0.6 * 0.8;
    if (Z) { r('hormigon-g25', 'Zapatas de los pilares', `${n}, de 90 × 90 × 100 cm`, m3, SOBRA.hormigon, EST); r('fierro-10', 'Fierro estriado', 'Para las zapatas, unos 60 kilos por m³', m3 * 60, 7, EST); mo('mo-zapata', 'Hacer las zapatas de los pilares', '', n, EST);
      if (A) { for (const [q, v] of vigaFundacion(A.union, m.estructura.cimiento)) r(q, { 'hormigon-g25': 'Vigas que unen las zapatas', 'fierro-10': 'Fierro estriado', moldaje: 'Terciado para moldaje', emplantillado: 'Emplantillado' }[q], { 'hormigon-g25': `${Math.round(A.union)} m de 25 × 40 cm: sin ellas las zapatas giran en un sismo`, 'fierro-10': 'Vigas con cuatro barras de 12 mm y estribos de 8 cada 15 cm', moldaje: 'Costados de las vigas, usado tres veces', emplantillado: 'Hormigón pobre de 5 cm bajo las vigas' }[q], v, { 'hormigon-g25': SOBRA.hormigon, 'fierro-10': 7, moldaje: 10, emplantillado: 0 }[q], EST); mo('mo-viga-fundacion', 'Hacer las vigas que unen las zapatas', '', A.union, EST); }
    } else {
    r('hormigon-g20', 'Poyos de los pilares', `${n}, de 60 × 60 × 80 cm. Los define el calculista`, m3, SOBRA.hormigon, EST); r('fierro-10', 'Fierro estriado', 'Para los poyos, unos 60 kilos por m³', m3 * 60, 7, EST); mo('mo-poyo', 'Hacer los poyos de los pilares', '', n, EST); }
  }
  if (!A) r('costanera', 'Costaneras', 'Cerca de 5 kg por m²', tm2 * 5, 8, EST);
  r('anticorrosivo', 'Anticorrosivo negro', 'Galones, dos manos', 6, 0, EST);
  r('anticorrosivo-alt', 'Esmalte negro', 'Galones, dos manos encima', 3, 0, EST);
  const poli = T.lamina ? area(vidriosDe(T)) + area(franjasDe(T)) : 0;
  if (T.lamina) {
    // Plancha de 0,81 m: cada fila tapa 0,696 porque se monta onda y media sobre la otra. A lo largo, 20 cm de traslape al medio.
    const [p] = vidriosDe(T), [a, b, c, d] = atras ? [p[1], p[0], p[3], p[2]] : p, ancho = d - b, filas = Math.ceil((ancho - 0.81) / 0.696 - 1e-6) + 1, tornillos = costanerasDe(T).length * Math.ceil(ancho / 0.076 / 2);
    r('policarbonato-onda', 'Policarbonato acanalado', `Sobre la terraza: ${filas} filas de dos planchas, con 20 cm de traslape`, filas, 0, PLANO);
    r('zinc-terraza', 'Plancha acanalada negra', 'A los dos lados del fuego, donde el policarbonato se ablandaría', area(franjasDe(T)), 20, PLANO);
    r('tornillo-techo', 'Tornillos con golilla', 'En la cresta, onda por medio', tornillos, 5, CALC);
    r('tope-onda', 'Topes para la onda', 'Uno bajo cada tornillo', tornillos, 5, CALC);
    r('cinta-butilo', 'Cinta de butilo', 'Sella las uniones entre planchas y con el zinc de los autos', (filas - 1) * (c - a) + ancho + tf, 5, CALC);
  } else {
    r('vidrio-techo', 'Techo transparente', 'Sobre la terraza', tm2 - autos - placa - abierto, 5, PLANO);
    r('perfil-policarbonato', 'Perfil con goma para el vidrio', '', 45, 5, EST);
  }
  if (T.plancha) r('zinc-negro', 'Plancha prepintada negra', 'Sobre los autos, la misma de la casa', autos, 20, PLANO);
  else r('zinc-terraza', 'Plancha prepintada', m.quincho.ducto ? 'Bajo los paneles y junto al ducto del quincho' : placa ? 'Bajo los paneles y sobre el fuego del quincho' : 'Bajo los paneles', autos + placa, 20, PLANO);
  r('canaleta', 'Canaleta', atras ? 'Hacia el cerro, a continuación de la de la casa. La del borde del fuego es aparte' : 'Al final del techo', atras ? tl : tf, 5, PLANO);
  if (atras) r('malla-canaleta', 'Malla contra hojas', 'Sobre la canaleta', tl, 5, PLANO);
  if (ll) r('bajada-110', atras ? 'Bajadas de 110 mm' : 'Bajada de 110 mm', atras ? 'Dos, por atrás, junto a los pilares' : 'En la esquina del frente', ll.canaletas[1].bajadas.length * (ll.canaletas[1].z[0] + m.alturas.losa), 5, PLANO);
  mo('mo-acero', 'Fabricar y montar la estructura', '', A ? A.kg : tm2 * 22 + extra, EST);
  if (abierto) r('hojalateria', atras ? 'Forros y canaleta de metal del fuego' : 'Forro del paño abierto', atras ? 'El borde del paño abierto, la canaleta que ataja el agua antes del fuego y la unión con el techo de la casa' : 'Su borde, sobre el fuego del quincho', 2 * (T.abierto[2] - T.abierto[0] + T.abierto[3] - T.abierto[1]) + (atras ? T.abierto[2] - T.abierto[0] + tf : 0), 10, PLANO);
  mo('mo-plancha', 'Poner la plancha', T.lamina ? 'El zinc y el policarbonato' : '', autos + placa + poli, PLANO);

  const div = m.divisor, muroM2 = (div.rect[3] - div.rect[1]) * (div.alto - div.base) - (div.paso ? (div.paso.a - div.paso.de) * (div.paso.dintel - div.base) : 0);
  abre('terraza', 'afuera', div.fibro ? 'Piso de la terraza, muro y autos' : 'Piso de la terraza, muro de madera y autos');
  r('relleno-estabilizado', 'Relleno estabilizado', 'Bajo la terraza, compactado', k.ext.terraza * RELLENO + llenaTerraza, 0, EST);
  r('hormigon-g20', 'Hormigón G20', 'Base de 8 cm de la terraza', k.ext.terraza * 0.08, SOBRA.hormigon, CALC);
  r('malla-acma', 'Malla electrosoldada', 'Base de la terraza', k.ext.terraza, 10, PLANO);
  r('ripio-10', 'Cama de ripio de 10 cm', 'Puesta y compactada', k.ext.terraza, 0, CALC);
  r('pavimento-terraza', 'Piso de la terraza', `${fmt(k.ext.terraza)} m², antideslizante y que no se quema`, k.ext.terraza, SOBRA.piso, PLANO);
  r('adhesivo', 'Adhesivo', '', k.ext.terraza, 5, PLANO);
  r('frague', 'Fragüe', '', k.ext.terraza, 5, PLANO);
  if (div.fibro) { // V46: madera hacia la terraza, fibrocemento hacia los autos
    const kg = Math.round(((Math.ceil((div.rect[3] - div.rect[1]) / 0.6) + 1) * (div.alto - div.base) + 2 * (div.rect[3] - div.rect[1])) * 3);
    r('acero-tubular', 'Estructura del muro', 'Perfil tubular cada 60 cm, cerca de 3 kg por metro', kg, 8, EST);
    r('pino-muro-cara', 'Madera tratada, cara de la terraza', `${fmt(div.rect[3] - div.rect[1])} m de largo`, muroM2, 10, PLANO);
    r('fibrocemento-8', 'Fibrocemento de 8 mm, cara de los autos', 'Detrás del inversor y las baterías', muroM2, 10, PLANO);
    r('protector-madera', 'Protector contra humedad y fuego', 'Galones, una cara', 1, 0, EST);
    mo('mo-acero', 'Armar la estructura del muro', '', kg, EST);
  } else {
    r('pino-muro', 'Muro de madera tratada', `${fmt(div.rect[3] - div.rect[1])} m de largo, separa terraza y autos`, muroM2, 10, PLANO);
    r('protector-madera', 'Protector contra humedad y fuego', 'Galones, las dos caras', 2, 0, EST);
  }
  if (m.franja) {
    const firme = area([m.franja.rect]);
    r('grava-autos', 'Grava de los autos', '10 cm, puesta y compactada. Deja pasar el agua', (atras ? k.ext.autos : autos) - firme - (m.bodega ? (m.bodega.rect[2] - m.franja.rect[2]) * (m.bodega.rect[3] - m.bodega.rect[1]) : 0), 0, PLANO);
    r('hormigon-g20', 'Franja firme junto a los autos', 'Hormigón de 10 cm: para bajar del auto y llegar a la terraza en silla de ruedas', firme * 0.1, SOBRA.hormigon, PLANO);
    r('gravilla', 'Maicillo compactado', 'Entrada de los autos, 10 cm: queda firme para subir', k.ext.acceso * 0.1, 10, PLANO);
    mo('mo-losa', 'Hormigonar la franja firme', '', firme, PLANO);
  } else r('gravilla', 'Gravilla', 'Autos y entrada, 10 cm', (autos + k.ext.acceso) * 0.1, 10, PLANO);
  r('solerilla', 'Solerilla', 'Borde de los autos y la entrada', 28, 5, EST);
  if (k.mueble('bodega').length) r('bodega-pellet', 'Mueble para el pellet', 'De madera y cerrado, para unos 40 sacos', 1, 0, EST);
  mo('mo-losa', 'Hormigonar la base de la terraza', '', k.ext.terraza, PLANO);
  mo('mo-porcelanato', 'Poner el porcelanato', '', k.ext.terraza, PLANO);

  abre('quincho', 'afuera', 'Quincho');
  r('bloque-hormigon', 'Bloques de hormigón', m.quincho.campana ? 'Tres muros y el mesón' : 'Mesón de 3,40 m y tres muros bajos', m.quincho.campana ? 140 : 160, 5, EST);
  r('ladrillo-refractario', 'Ladrillo refractario', 'Fuego', 90, 5, EST);
  r('parrilla', 'Parrilla con brasero', '', 1, 0, PLANO);
  if (m.quincho.campana) r('campana-quincho', 'Campana de acero', '1,40 m de ancho', 1, 0, PLANO);
  if (m.quincho.ducto) r('ducto-quincho', 'Ducto de acero', `Sale por el techo hasta ${fmt(m.quincho.ducto.alto)} m`, m.quincho.ducto.alto - m.quincho.campana.a, 10, PLANO);
  if (m.quincho.ducto) r('gorro-quincho', 'Gorro y malla contra chispas', '', 1, 0, PLANO);
  if (abierto) r('tapa-fuego', 'Tapa de acero para el fuego', 'Queda bajo la lluvia', 1, 0, EST);
  mo('mo-quincho', 'Construir el quincho', '', 1, EST);

  if (m.banoAfuera) { // Andrés, 27-dic: baño muy chico del lado de los autos, con la entrada por el muro de madera
    const q = m.banoAfuera, [a, b, c, d] = q.rect, muros = 2 * (c - a) + (d - b - 2 * q.muro) + (c - a - q.muro), hueco = (q.puerta.a - q.puerta.de) * q.puerta.dintel + (q.celosia.a - q.celosia.de) * (q.celosia.z[1] - q.celosia.z[0]);
    const alza = (es) => piezasBano(m).filter((p) => p.es === es).reduce((s, { r0: [x0, y0, x1, y1], z0, z1 }) => s + Math.max(x1 - x0, y1 - y0) * (z1 - z0), 0), madera = alza('madera'), placa = muros * q.alto - hueco + alza('forro') + (c - a) * (d - q.tabique);
    abre('bano-afuera', 'afuera', 'Baño exterior', { pie: 'Del lado de los autos, bajo el mismo techo. Solo agua fría. El desagüe y el agua tienen que quedar bajo el piso antes de hormigonar. Su luz está en Electricidad.' });
    r('pino-solera', 'Pino impregnado de 2 × 4"', 'Estructura de los muros, un pie cada 40 cm', muros * q.alto * 3.5, 10, EST);
    r('fibrocemento-8', 'Fibrocemento de 8 mm', 'Muros por las dos caras y tapa', placa, 10, PLANO);
    r('pino-muro-cara', 'Madera tratada', 'El recodo de la entrada, igual al muro de la terraza', madera, 10, PLANO);
    r('puerta-bano-afuera', 'Puerta de 0,70 × 2,00 m', 'Con marco. Abre hacia el recodo', 1, 0, PLANO);
    r('manilla', 'Manilla con seguro y bisagras', '', 1, 0, PLANO);
    r('celosia-aluminio', 'Celosía de aluminio', `${fmt(q.celosia.a - q.celosia.de)} × ${fmt(q.celosia.z[1] - q.celosia.z[0])} m, arriba y hacia los autos: ventila sin extractor`, 1, 0, PLANO);
    r('wc', 'WC de doble descarga', 'Igual a los otros', 1, 0, PLANO);
    r('lavamanos-muro', 'Lavamanos chico, colgado del muro', 'De 36 × 22 cm o parecido: el precio es del de visitas, que es más grande', 1, 0, PLANO);
    r('griferia-lavamanos', 'Grifería de lavamanos', 'Solo agua fría', 1, 0, PLANO);
    r('espejo', 'Espejo', '', 1, 0, EST);
    r('accesorios-bano', 'Juego de accesorios', '', 1, 0, EST);
    r('pavimento-terraza', 'Piso', 'El mismo de la terraza', (c - a - q.muro) * (d - b - 2 * q.muro), SOBRA.piso, PLANO);
    r('pintura-puertas', 'Esmalte para los muros de adentro', 'Un galón', 1, 0, EST);
    r('ppr-20', 'Cañería de agua fría', m.estanque ? 'Desde la planza del estanque, que pasa por detrás' : 'Desde la cocina, por detrás de la terraza', m.estanque ? 4 : 10, 8, EST);
    r('llave-paso', 'Llave de paso', '', 1, 0, EST);
    r('pvc-110', 'Tubo sanitario de 110 mm', 'Hasta el colector de detrás de la casa, bajo el piso de la terraza', 9, 8, EST);
    r('camara', 'Cámara de inspección', '', 1, 0, EST);
    mo('mo-bano-afuera', 'Armar los muros, forrarlos y poner la puerta', '', muros * q.alto, EST);
    mo('mo-gasfiter-visitas', 'Agua y desagüe', '', 1, EST);
    mo('mo-bano', 'Instalar los artefactos', '', 1, PLANO);
  }

  if (m.bodega && m.closetSolar) { // V56: lo que pidió Franklin para partir (27-dic)
    const { rect: [a, b, c, d], muro: g, alto, celosia: v } = m.bodega, largo = 2 * (c - a - g) + (d - b - 2 * g), piso = (c - a - 2 * g) * (d - b - 2 * g), q = m.closetSolar, [e, f, h, i] = q.rect, hojas = puertasCloset(m)[0].vanos.length;
    abre('bodega', 'afuera', 'Bodega y clóset solar', { pie: 'Bajo el techo de los autos. La bodega sigue al baño exterior y sirve primero para guardar los materiales de la obra; el clóset encierra el inversor y las baterías, y ahí no se guarda nada más.' });
    r('pino-solera', 'Pino impregnado de 2 × 4"', 'Estructura de la bodega, un pie cada 40 cm', largo * alto * 3.5, 10, EST);
    r('fibrocemento-8', 'Fibrocemento de 8 mm', 'Por fuera de la bodega y su tapa; costado y tapa del clóset', largo * alto - (v.a - v.de) * (v.z[1] - v.z[0]) + (c - a) * (d - b) + (h - e) * (q.alto + i - f), 10, PLANO);
    r('puerta-bano-afuera', 'Puerta de 0,70 × 2,00 m', 'Bodega. Con marco, abre hacia adentro', 1, 0, PLANO);
    r('manilla', 'Manilla con seguro y bisagras', '', 1, 0, PLANO);
    r('celosia-aluminio', 'Celosía de aluminio', 'Ventila la bodega: el pellet no puede tomar humedad', 1, 0, PLANO);
    r('hormigon-g20', 'Piso de la bodega', 'Hormigón de 10 cm', piso * 0.1, SOBRA.hormigon, PLANO);
    r('acero-tubular', 'Marco del clóset solar', 'Perfil tubular, cerca de 3 kg por metro', (4 * q.alto + 2 * (i - f) + 2 * (h - e)) * 3, 8, EST);
    r('puerta-closet-solar', 'Puertas del clóset solar', 'Con llave y dos celosías cada una, para que no junte calor', hojas, 0, PLANO);
    mo('mo-bano-afuera', 'Armar la bodega y el clóset', '', largo * alto + (h - e + i - f) * q.alto, EST);
    mo('mo-losa', 'Hormigonar el piso de la bodega', '', piso, PLANO);
  }

  if (m.escalera) { // V53: gradas bajas al pasto (Franklin), macizas y casi a todo el ancho de la terraza
    const { rect: [a, b, c, d], peldanos: n } = m.escalera, alto = m.alturas.losa + m.terreno.piso - 0.02, gr = area([m.escalera.rect]);
    abre('gradas', 'afuera', 'Gradas al pasto', { pie: `Bajan ${fmt(alto)} m de la terraza al pasto, en ${fmt(c - a)} m de largo.` });
    r('hormigon-g20', 'Hormigón G20', `Macizas, ${fmt(c - a)} m de largo, con 10 cm enterrados`, gr * (alto / 2 + 0.1), SOBRA.hormigon, CALC);
    r('malla-acma', 'Malla electrosoldada', 'Contra las grietas', gr, 10, PLANO);
    mo('mo-losa', 'Hormigonar las gradas', '', gr, PLANO);
  }
  if (m.piscina) {
    const { rect: [a, b, c, d], hondo, muro, borde } = m.piscina, w = c - a, h = d - b, agua = w * h * (hondo - m.piscina.agua), caras = w * h + 2 * (w + h) * hondo, hormigon = (w + 2 * muro) * (h + 2 * muro) * 0.2 + 2 * (w + h + 2 * muro) * muro * hondo, orilla = (w + 2 * borde) * (h + 2 * borde) - w * h;
    abre('piscina', 'afuera', 'Piscina', { pie: `Es la piscina dibujada: ${fmt(w)} × ${fmt(h)} m y ${fmt(hondo)} m de hondo, unos ${Math.round(agua)} m³ de agua. No incluye cierre, cubierta ni calefacción. Una de fibra ya hecha puede costar menos.` });
    r('hormigon-piscina', 'Hormigón G25', 'Fondo y muros de 20 cm', hormigon, SOBRA.hormigon, CALC);
    r('fierro-piscina', 'Fierro estriado', 'Unos 80 kilos por m³ de hormigón. Lo define el calculista', hormigon * 80, 7, EST);
    r('moldaje-piscina', 'Terciado para moldaje', 'Una cara de los muros, usado dos veces', ((w + h) * 2 * hondo) / 2, 10, EST);
    r('piscina-impermeabilizante', 'Impermeabilizante', 'Fondo y muros', caras, 5, CALC);
    r('piscina-revestimiento', 'Terminación por dentro', 'Fondo y muros', caras, 8, CALC);
    r('borde-piscina', 'Borde de porcelanato', `${Math.round(borde * 100)} cm alrededor, el mismo de la terraza`, orilla, 10, PLANO);
    r('piscina-bomba', 'Bomba y filtro', '', 1, 0, EST);
    r('piscina-accesorios', 'Skimmer, retornos y cañerías', '', 1, 0, EST);
    mo('excavacion', 'Excavar la piscina', 'La tierra se queda en la parcela', (w + 1) * (h + 1) * (hondo + 0.3), CALC);
    mo('mo-piscina', 'Construir la piscina', 'Enfierrar, hormigonar, impermeabilizar, revestir y conectar la bomba', 1, EST);
  }
  if (m.pasto) {
    const m2 = areaPasto(m), g = m.grava && area([m.grava]), matas = m.plantas ? plantasDe(m).length : 0, agua = (l) => (Math.round((m2 * l) / 100) * 100).toLocaleString('es-CL');
    abre('jardin', 'afuera', 'Pasto y plantas', { pie: `En verano, ${Math.round(m2)} m² de pasto piden unos ${agua(5)} a ${agua(6)} litros de agua al día. Sembrarlo cuesta menos que ponerlo en rollo, pero demora unos dos meses en cerrar.` });
    r('tierra-pasto', 'Tierra preparada', 'Capa de 5 cm bajo el pasto', m2 * 0.05, 0, EST);
    r('pasto-rollo', 'Pasto', `Todo el claro frente a la casa, menos la entrada de los autos`, m2, 5, PLANO);
    r('riego-pasto', 'Riego automático', 'Programador, válvulas, aspersores y cañerías', 1, 0, EST);
    if (g) { r('geotextil', 'Malla contra la maleza', 'Bajo la grava', g, 10, PLANO); r('grava-frente', 'Grava', 'Franja junto a la casa, 7 cm', g * 0.07, 5, PLANO); }
    if (matas) r('planta-frente', 'Plantas', 'Una fila frente a la casa, cada 45 cm', matas, 5, PLANO);
    mo('mo-pasto', 'Emparejar, poner el pasto y el riego', 'Con la grava y las plantas', m2 + (g || 0), EST);
  }

  abre('solar', 'afuera', 'Paneles solares', { pie: `Partir con 10 paneles, que ocupan cerca de 27 m² de los ${fmt(autos)} m² del techo de los autos, y dos baterías. Si se corta la luz, los 10 kWh sostienen estufa, refrigerador, internet y luces cerca de dos días sin sol; no alcanzan para los splits. El inversor es el Growatt que eligió Franklin, autorizado por la SEC. Las baterías de la lista no están entre las que aprueba Growatt: falta elegirlas.` });
  r('panel-solar', 'Paneles de unos 600 W', m.gas ? 'Con el agua a gas y la estufa a pellet bastarían unos 5; los otros dejan margen para un auto eléctrico' : 'Cubren en el año la casa toda eléctrica', 10, 0, EST);
  r('inversor-hibrido', 'Inversor híbrido de 10 kW', 'Monofásico, como la luz de la parcela. Sigue funcionando con las baterías cuando se corta la luz', 1, 0, EST);
  r('bateria-5', 'Baterías de litio de 5 kWh', 'Dos para partir; se pueden sumar más', 2, 0, EST);
  r('estructura-solar', 'Estructura de aluminio', 'Por panel', 10, 0, EST);
  mo('inst-solar', 'Instalar y tramitar la conexión', 'Mano de obra, cables, protecciones y trámite TE4', 1, EST, { fijo: 'solar' });
  mo('mo-respaldo', 'Tablero de respaldo y conexión de las baterías', 'Estufa, refrigerador, internet, luces y bomba de agua', 1, EST);

  abre('terreno', 'parcela', 'Terreno, agua, fosa y luz', { pie: 'Lo más incierto de la lista: depende de la parcela. Si no hay red de agua, un pozo puede costar varios millones más.' });
  const tierra = Math.round(excavacion(m).volumen / 10) * 10; // desde la V50 la casa entra 9 m en el cerro
  mo('excavacion', 'Movimiento de tierra', `Cortar el cerro donde entra la casa (${tierra} m³ con la pendiente que se ve en las fotos, sin medir) y sacar 20 cm de tierra del bosque. No incluye sostener el corte. La tierra se queda en la parcela`, tierra + (k.planta + k.ext.terraza) * RELLENO, EST);
  if (alza) mo('excavacion', 'Entrada de los autos', 'Relleno compactado con la misma tierra de la excavación', m.exterior.filter((e) => ['autos', 'acceso'].includes(e.tipo)).reduce((q, e) => { const [a, b, c, d] = e.rect; for (let y = b + 0.05; y < d; y += 0.1) q += (c - a) * 0.1 * Math.max(0, falta(y) + desnivel(e, y)); return q; }, 0), EST);
  if (ll) {
    const [oeste, este] = ll.dren, y = oeste[0][1], ramal = ll.canaletas[0].bajadas.reduce((s, b) => s + Math.abs(y - b[1]), 0) + ll.canaletas[1].bajadas.reduce((s, b) => s + (b[1] < 1 ? Math.abs(y - b[1]) : Math.abs(este.at(-2)[0] - b[0])), 0);
    mo('drenaje', 'Dren detrás y por los costados de la casa, instalado', 'Recoge el agua que se filtra del cerro', largoDe(oeste) + largoDe(este), PLANO);
    r('pvc-110', 'Tubo cerrado de 110 mm', 'Lleva el agua de las bajadas a los pozos, en la misma zanja', largoDe(oeste) + largoDe(este) + ramal, 8, PLANO);
    mo('zanja-corona', 'Zanja sobre el talud', 'Desvía el agua que baja del cerro', largoDe(ll.corona), PLANO);
    mo('pozo-infiltracion', 'Pozos de infiltración', 'Con bolón, uno a cada lado', ll.pozos.length, PLANO);
  } else mo('drenaje', 'Dren detrás de la casa, instalado', 'Recoge el agua del cerro y del techo', 25, EST);
  if (m.estanque) { // V56 (Franklin y Andrés, 27-dic): en el cerro, sobre un radier; lo llena la planza de la parcelación
    const { radier: [lado, g], planza, rebalse } = m.estanque, m2 = lado * lado, baja = largoDe(planza), sobra = largoDe(rebalse);
    r('estanque-agua', 'Estanque de agua', 'En el cerro, detrás de los autos', 1, 0, PLANO);
    r('hormigon-g20', 'Radier del estanque', `${fmt(lado)} × ${fmt(lado)} m y ${Math.round(g * 100)} cm: lleno pesa cerca de 5,5 toneladas`, m2 * g, SOBRA.hormigon, EST); r('malla-acma', 'Malla electrosoldada', 'Radier del estanque', m2, 10, EST); r('ripio-10', 'Cama de ripio de 10 cm', 'Bajo el radier del estanque', m2, 0, EST);
    r('planza-32', 'Planza de 32 mm', `De la red de la parcelación al estanque y del estanque a la casa, que son unos ${Math.round(baja)} m`, 100, 0, EST);
    r('valvula-flotador', 'Válvula con flotador', 'Llena el estanque sola, sin electricidad', 1, 0, EST); r('llave-paso', 'Llave de paso', 'A la salida del estanque', 1, 0, EST);
    r('pvc-50', 'Tubo de 50 mm', 'Rebalse del estanque hasta el pozo', sobra, 5, EST);
    mo('mo-losa', 'Hacer el radier del estanque', 'Cuenta doble, por subir el material al cerro', m2 * 2, EST); mo('zanja-corona', 'Zanjas de la planza y del rebalse', 'Solo las que bajan del estanque', baja + sobra, EST);
  } else r('estanque-agua', 'Estanque de agua', '', 1, 0, EST);
  r('bomba-agua', 'Bomba con presión', m.estanque ? 'Puede sobrar: el estanque del cerro ya da presión. Depende de con cuánta llega la planza' : '', 1, 0, EST);
  mo('inst-fosa', 'Fosa séptica con drenes, instalada', '', 1, EST);
  mo('empalme', 'Empalme eléctrico', '', 1, EST);

  abre('estudios', 'parcela', 'Estudios, proyecto y permiso');
  mo('topografia', 'Levantamiento topográfico', 'Lo primero: con él se corrige el plano', 1, EST);
  mo('mecanica-suelo', 'Estudio de suelo', '', 1, EST);
  mo('calculo', 'Cálculo estructural', '', 1, EST);
  mo('arquitecto', 'Arquitecto y tramitación', '', 1, EST);
  mo('permiso', 'Derechos municipales', '', 1, EST);

  abre('faena', 'casa', 'Faena y dirección', { pie: 'Supone 8 meses y que tú compras los materiales. Con constructora esto va dentro de su precio, que es mayor.' });
  mo('bano-quimico', 'Baño químico', 'Meses', 8, EST);
  mo('flete', 'Fletes', 'Dos viajes con los paneles y cinco con el resto', 7, EST);
  mo('direccion', 'Profesional a cargo, por visitas', 'Meses', 8, EST, { fijo: 'direccion' });
  mo('herramientas', 'Andamios, herramientas y retiro de escombros', '', 1, EST, { fijo: 'herramientas' });
  return P;
}

export const leerModelo = (v = ultima()) => JSON.parse(readFileSync(new URL(`../../modelo/${v}.json`, import.meta.url)));
if (process.argv[1]?.endsWith('cantidades.mjs')) for (const p of lista(leerModelo(process.argv[2]))) {
  console.log(`\n${p.nombre}`);
  for (const x of p.renglones) console.log(`  ${x.mo ? '·' : ' '} ${x.que.padEnd(46)} ${fmt(x.q).padStart(9)}  +${x.sobra} %  ${x.de.padEnd(8)} ${x.precio}`);
}
