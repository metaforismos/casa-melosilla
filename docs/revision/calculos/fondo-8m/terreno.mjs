// Solo lectura del proyecto: importa la geometría y recalcula corte del cerro para variantes.
import { readFileSync } from 'node:fs';
const P = new URL('../../../../', import.meta.url).pathname.replace(/\/$/, '');
const { altoTerreno, aLaObra } = await import(`${P}/publico/geometria.js`);
const { excavacion } = await import(`${P}/publico/dibujo.js`);
const base = JSON.parse(readFileSync(`${P}/modelo/v50.json`, 'utf8'));
const copia = (m) => JSON.parse(JSON.stringify(m));
const f = (x, d = 1) => x.toFixed(d).replace('.', ',');

// Variante: casa de `fondo` m con el frente fijo. El muro del fondo sigue en y = 0 del modelo y el cerro
// (inicio) se aleja lo que se angosta. Terraza y autos conservan su fondo (salen del mismo muro del fondo).
function variante(fondo, pend = 0.35, { autosFijos = false } = {}) {
  const m = copia(base), q = 9 - fondo;
  m.terreno.pendiente = pend; m.terreno.inicio = 9.6 - q;
  m.cuerpos[0].rect = [0, 0, 19, fondo];
  for (const e of m.exterior) {
    if (e.tipo === 'terraza') e.rect = [19.1, 0, 25, fondo + 0.1];
    if (e.tipo === 'autos') e.rect = autosFijos ? [25, -q, 31, 6 - q] : [25, 0, 31, 6];
    if (e.tipo === 'acceso') e.rect = [25, 6, 31, 11.2 - q];
  }
  return m;
}

// Volumen propio, con opciones: z0 = nivel de plataforma sobre el pie del cerro; muro = distancia a la obra de un muro
// vertical que reemplaza al talud (null = talud del modelo, 45° desde 1 m).
function corte(m, { z0 = 0, muro = null, paso = 0.25 } = {}) {
  let vol = 0, hondo = 0, rell = 0, atras = 0;
  const ini = m.terreno.inicio;
  for (let y = -14; y < Math.max(7, ini) + 3; y += paso) for (let x = -12; x < 48; x += paso) {
    const xc = x + paso / 2, yc = y + paso / 2, nat = altoTerreno(m, yc), d = aLaObra(m, xc, yc);
    let fin;
    if (muro !== null) fin = d <= muro ? z0 : nat; // plataforma hasta el muro; detrás, terreno natural
    else fin = Math.min(Math.max(nat, d <= 1 ? z0 : nat), z0 + Math.max(0, d - 1) * m.terreno.corte);
    if (muro === null && d > 1 && nat < z0) fin = nat; // fuera de la plataforma no se rellena
    const h = nat - fin;
    if (h > 0.05) { vol += h * paso * paso; hondo = Math.max(hondo, h); if (yc < 0 - 0.1) atras = Math.max(atras, -yc); }
    if (h < -0.05 && d <= 1) rell += -h * paso * paso;
  }
  return { vol, hondo, rell, atras };
}

console.log('== 1. Verificación contra el modelo (excavacion() del proyecto) ==');
for (const fondo of [9, 8, 7]) {
  const m = variante(fondo), e = excavacion(m), c = corte(m);
  console.log(`casa ${fondo} m, 35 %: proyecto ${Math.round(e.volumen)} m³, hondo ${f(e.hondo, 2)} | propio ${Math.round(c.vol)} m³, hondo ${f(c.hondo, 2)}`);
}

console.log('\n== 2. Alto del cerro natural (m sobre la plataforma) ==');
// Lectura «~4 m en el muro del fondo de la casa de 9 m»: misma forma del modelo (3 m de transición), pendiente que da 4,0 m en y = 0.
const pAlta = 4.0 / (9.6 - 1.5);
console.log(`pendiente equivalente a la lectura de 4 m: ${f(pAlta * 100, 0)} %`);
for (const [nombre, p] of [['35 % (modelo)', 0.35], [`lectura ~4 m (${f(pAlta * 100, 0)} %)`, pAlta]]) for (const fondo of [9, 8, 7]) {
  const m = variante(fondo, p), eje = altoTerreno(m, 0), cara = altoTerreno(m, -0.1), a1 = altoTerreno(m, -1.1), a15 = altoTerreno(m, -1.6);
  const talud = a1 / (1 - p * 1), corrida = talud; // talud 1:1 desde 1 m
  const t15 = a1 / (1 - p * 1.5); // talud 1,5H:1V
  const e = corte(m);
  console.log(`${nombre} · casa ${fondo} m: eje ${f(eje, 2)} · cara exterior ${f(cara, 2)} · a 1 m ${f(a1, 2)} · a 1,5 m ${f(a15, 2)} | talud 1:1: ${f(talud, 1)} m de alto y ${f(corrida + 1, 1)} m de bosque detrás del muro | talud 1,5:1: ${t15 > 0 ? f(t15, 1) + ' m de alto, ' + f(t15 * 1.5 + 1, 1) + ' m atrás' : 'no cierra'} | excavación ${Math.round(e.vol)} m³, hondo ${f(e.hondo, 2)}, llega ${f(e.atras, 1)} m atrás`);
}

console.log('\n== 3. Alternativas (casa de 9 m salvo que diga) ==');
const filas = [];
for (const [nombre, p] of [['35 %', 0.35], ['~4 m', pAlta]]) {
  const m9 = variante(9, p), m8 = variante(8, p);
  const r = (t, m, o) => { const c = corte(m, o); filas.push(`${nombre} · ${t}: corte ${Math.round(c.vol)} m³, hondo ${f(c.hondo, 2)}, relleno ${Math.round(c.rell)} m³, llega ${f(c.atras, 1)} m atrás`); };
  r('9 m, talud 45° (hoy)', m9, {});
  r('8 m, talud 45°', m8, {});
  r('9 m, muro vertical a 1 m', m9, { muro: 1 });
  r('8 m, muro vertical a 1 m', m8, { muro: 1 });
  r('9 m, muro del fondo contiene (0,1 m)', m9, { muro: 0.1 });
  r('9 m, piso +0,5 m, talud', m9, { z0: 0.5 });
  r('9 m, piso +1,0 m, talud', m9, { z0: 1.0 });
  r('9 m, piso +1,0 m, muro a 1 m', m9, { z0: 1.0, muro: 1 });
  r('8 m, piso +1,0 m, muro a 1 m', m8, { z0: 1.0, muro: 1 });
  r('9 m, piso +1,4 m (corte = relleno aprox), muro a 1 m', m9, { z0: 1.4, muro: 1 });
  // Terraza y autos alineados al frente (y de 3 a 9) en vez de al fondo.
  const mA = copia(m9); for (const e of mA.exterior) { if (e.tipo === 'autos') e.rect = [25, 3.1, 31, 9.1]; if (e.tipo === 'acceso') e.rect = [25, 9.1, 31, 11.2]; }
  r('9 m, autos alineados al frente (y 3,1–9,1), talud', mA, {});
  const mT = copia(mA); for (const e of mT.exterior) if (e.tipo === 'terraza') e.rect = [19.1, 3.1, 25, 9.1];
  r('9 m, terraza y autos al frente (y 3,1–9,1), talud', mT, {});
}
console.log(filas.join('\n'));

console.log('\n== 4. Alto a sostener a lo largo del corte (muro a 1 m de la obra), casa 9 y 8, y con piso +1 ==');
for (const [nombre, p] of [['35 %', 0.35], ['~4 m', pAlta]]) for (const fondo of [9, 8]) for (const z0 of [0, 0.5, 1]) {
  const m = variante(fondo, p), H = altoTerreno(m, -1.1) - z0, Hcasa = altoTerreno(m, -0.1) - z0;
  // retornos: el muro baja siguiendo el cerro hasta 0. Largo del retorno = hasta donde nat = z0.
  let yr = -1.1; while (altoTerreno(m, yr) > z0 + 0.3) yr += 0.05;
  console.log(`${nombre} · casa ${fondo} m · piso +${f(z0)}: muro a 1 m sostiene ${f(H, 2)} m (si contiene el muro de la casa, ${f(Hcasa, 2)}); cada retorno mide ${f(yr + 1.1, 1)} m hasta bajar a 0,3 m`);
}
