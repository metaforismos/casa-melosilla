// Plano eléctrico (V42): cuentas sobre `m.electrico`, sin pantalla. Las usan el dibujo, la lista de materiales y las pruebas.

/** Potencia de un punto de luz que no trae la suya, en watts. */
const LUZ = 12;

/** Los focos de un grupo de luces: los propios o, si nombra una zona, los del cielo raso que caen en ella. */
export const focosDe = (m, l) => l.focos ?? m.cieloRaso.focos.filter(([x, y]) => x > l.zona[0] && x <= l.zona[2] && y > l.zona[1] && y <= l.zona[3]);

/** Desde dónde se prende cada grupo. */
export const mandosDe = (m, l) => m.electrico.interruptores.filter((i) => i.manda.includes(l.id));

/** Un circuito con lo que tiene conectado: puntos, luces, watts y qué parte de su capacidad ocupa. */
export function circuitos(m) {
  const e = m.electrico;
  return e.circuitos.map((c) => {
    const puntos = e.puntos.filter((p) => p.circuito === c.id), grupos = e.luces.filter((l) => l.circuito === c.id), luces = grupos.reduce((s, l) => s + focosDe(m, l).length, 0);
    const w = puntos.reduce((s, p) => s + p.w, 0) + luces * LUZ + (c.porUbicar ?? 0);
    return { ...c, puntos, grupos, luces, w, uso: w / (c.amp * e.tension) };
  });
}

/** Potencia que se pide a la calle, en kW. RIC 03: luces y enchufes, los primeros 3 kW enteros y el resto al 35 %; los motores y el agua caliente, enteros. */
export function demanda(m) {
  const l = circuitos(m), suma = (q) => q.reduce((s, c) => s + c.w, 0) / 1000, comun = suma(l.filter((c) => !c.fuerza)), fuerza = suma(l.filter((c) => c.fuerza));
  return { instalada: comun + fuerza, pedida: Math.min(3, comun) + 0.35 * Math.max(0, comun - 3) + fuerza, respaldo: suma(l.filter((c) => c.respaldo)) };
}

export const NOMBRES = { enchufe: 'Enchufe', fija: 'Conexión fija', interruptor: 'Interruptor', foco: 'Luz en el cielo', aplique: 'Luz en el muro', barra: 'Tira de luz', extractor: 'Extractor', split: 'Aire acondicionado', panel: 'Panel calefactor', humo: 'Detector de humo', red: 'Red', tablero: 'Tablero', solar: 'Inversor y baterías', ducto: 'Tubo vacío', sensor: 'Sensor de movimiento' };

const alto = (z) => (z ? `a ${z.toFixed(2).replace('.', ',')} m del piso` : 'en el piso');
/** Todo lo que se dibuja, cada cosa con su lugar, su circuito y una frase que la explica. */
export function piezas(m) {
  const e = m.electrico, luz = new Map(e.luces.map((l) => [l.id, l])), de = (c) => (c ? `. Circuito ${c}` : '');
  return [
    ...e.luces.flatMap((l) => focosDe(m, l).map((en) => ({ clase: l.tipo ?? 'foco', en, espalda: l.espalda, circuitos: [l.circuito], grupo: l.id, dice: `Luz: ${l.nombre}${de(l.circuito)}` }))),
    ...e.luces.filter((l) => Array.isArray(l.sensor)).map((l) => ({ clase: 'sensor', en: l.sensor, circuitos: [l.circuito], grupo: l.id, dice: `Sensor de movimiento. ${l.nombre}${de(l.circuito)}` })),
    ...e.puntos.map((p) => ({ clase: p.tipo, en: p.en, espalda: p.espalda, piso: p.piso, circuitos: p.circuito ? [p.circuito] : [], dice: `${['extractor', 'split', 'panel', 'humo', 'red'].includes(p.tipo) ? p.para : `${NOMBRES[p.tipo]} ${alto(p.alto)}: ${p.para}`}${de(p.circuito)}` })),
    ...e.interruptores.map((i) => ({ clase: 'interruptor', en: i.en, espalda: i.espalda, circuitos: [...new Set(i.manda.map((g) => luz.get(g).circuito))], manda: i.manda, dice: `Interruptor ${alto(i.alto)}. ${i.donde}: ${i.manda.map((g) => luz.get(g).nombre.toLowerCase().replace('alicia', 'Alicia')).join(' · ')}` })),
    ...e.equipos.map((q) => ({ clase: q.tipo, rect: q.rect, en: [(q.rect[0] + q.rect[2]) / 2, (q.rect[1] + q.rect[3]) / 2], circuitos: [], dice: q.para })),
  ];
}
