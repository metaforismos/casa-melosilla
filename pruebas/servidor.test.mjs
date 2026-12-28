// La página publicada: clave, notas en disco fijo y archivos.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url)), CLAVE = 'solo-para-pruebas', PORT = 4497, url = `http://127.0.0.1:${PORT}`;
const basico = { authorization: 'Basic ' + Buffer.from('casa:' + CLAVE).toString('base64') }, html = { accept: 'text/html' };
let disco, proceso, sesion;
async function levantar(extra) {
  const p = spawn(process.execPath, ['servidor.mjs'], { cwd: raiz, env: { PATH: process.env.PATH, PORT, HOST: '127.0.0.1', ...extra } });
  const fin = new Promise((r) => p.on('exit', r));
  return { p, fin, listo: new Promise((r) => { p.stdout.once('data', () => r(true)); fin.then(() => r(false)); }) };
}
before(async () => { disco = await mkdtemp(join(tmpdir(), 'casa-')); proceso = await levantar({ CLAVE, DATOS: disco }); assert.ok(await proceso.listo); });
after(async () => { proceso.p.kill('SIGTERM'); assert.equal(await proceso.fin, 0, 'se apaga limpio'); });

test('sin clave no se ve nada', async () => {
  for (const r of ['/', '/index.html', '/app.js', '/vendor/three.core.js', '/api/versiones', '/api/modelo/v59', '/api/notas', '/api/sello', '/no-existe']) {
    const x = await fetch(url + r), t = await x.text();
    assert.equal(x.status, 401, r);
    assert.deepEqual(JSON.parse(t), { error: 'Falta la clave' }, r);
  }
  const x = await fetch(url + '/', { headers: html }), t = await x.text();
  assert.equal(x.status, 401);
  assert.match(t, /name="clave"/);
  assert.doesNotMatch(t, /app\.js|V\d\d/);
  assert.equal((await fetch(url + '/api/notas', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status, 401);
  assert.equal((await fetch(url + '/', { headers: { cookie: 'casa=otra' } })).status, 401);
  assert.equal((await fetch(url + '/health')).status, 200);
});

test('con la clave se entra y la sesión queda guardada', async () => {
  const x = await fetch(url + '/entrar', { method: 'POST', body: new URLSearchParams({ clave: CLAVE }), redirect: 'manual' });
  assert.equal(x.status, 303);
  const galleta = x.headers.get('set-cookie');
  assert.match(galleta, /HttpOnly; SameSite=Lax/);
  assert.ok(!galleta.includes(CLAVE));
  const p = await fetch(url + '/', { headers: { ...html, cookie: galleta.split(';')[0] } });
  assert.equal(p.status, 200);
  assert.match(await p.text(), /app\.js/);
  sesion = galleta.split(';')[0];
  const { createHmac } = await import('node:crypto');
  for (const c of [createHmac('sha256', CLAVE).update('casa-melosilla'), createHmac('sha256', '').update(CLAVE)]) assert.equal((await fetch(url + '/', { headers: { cookie: 'casa=' + c.digest('hex') } })).status, 401, 'la sesión no se fabrica con la clave');
});

test('la portada pide el código con el sello de lo publicado, así un teléfono no mezcla dos versiones', async () => {
  const p = await (await fetch(url + '/', { headers: { ...html, cookie: sesion } })).text(), pedidos = [...p.matchAll(/(?:href|src)="([^"]+\.js)"/g)].map((m) => m[1]), propios = pedidos.filter((f) => !f.startsWith('vendor/'));
  assert.ok(propios.length >= 6 && propios.some((f) => f.endsWith('/app.js')) && propios.some((f) => f.endsWith('/tresd.js')));
  assert.equal(new Set(propios.map((f) => f.match(/^c\/([\w.-]+)\/[\w-]+\.js$/)?.[1])).size, 1, 'un solo sello'); assert.ok(propios[0].startsWith('c/'));
  for (const f of pedidos) assert.equal(await (await fetch(`${url}/${f}`, { headers: { cookie: sesion } })).text(), await readFile(join(raiz, 'publico', f.replace(/^c\/[^/]+\//, '')), 'utf8'), f);
  assert.equal((await fetch(`${url}/${propios[0]}`)).status, 401, 'con sello también pide la clave');
  // El código se llama entre sí por su nombre corto: así todo sale de la misma carpeta, también el cálculo de la luz.
  for (const f of (await readdir(join(raiz, 'publico'))).filter((x) => x.endsWith('.js'))) for (const [, de] of (await readFile(join(raiz, 'publico', f), 'utf8')).matchAll(/(?:from|import\(|new URL\()\s*'([^']+\.js)'/g)) assert.match(de, /^\.\/[\w-]+\.js$/, `${f} llama a ${de}`);
});

test('las notas parten del repositorio, se guardan en el disco fijo y no se pisan al reiniciar', async () => {
  const antes = JSON.parse(await readFile(join(raiz, 'datos', 'notas.json'), 'utf8'));
  assert.deepEqual(await (await fetch(url + '/api/notas', { headers: basico })).json(), antes);
  const crear = (b, r = '') => fetch(url + '/api/notas' + r, { method: 'POST', headers: { ...basico, 'content-type': 'application/json' }, body: JSON.stringify(b) }).then((x) => x.json());
  const n = await crear({ version: 'v59', x: 1, y: 2, texto: 'De prueba' });
  assert.equal(n.mensajes[0].de, 'Andrés');
  const m = await crear({ de: 'Claude', texto: 'Contestada', estado: 'resuelta' }, '/' + n.id);
  assert.deepEqual([m.estado, m.mensajes[1].de], ['resuelta', 'Claude']);
  proceso.p.kill('SIGTERM');
  assert.equal(await proceso.fin, 0);
  proceso = await levantar({ CLAVE, DATOS: disco });
  assert.ok(await proceso.listo);
  assert.equal((await (await fetch(url + '/api/notas', { headers: { cookie: sesion } })).json()).length, antes.length + 1, 'la sesión y las notas siguen tras reiniciar');
  assert.deepEqual(JSON.parse(await readFile(join(raiz, 'datos', 'notas.json'), 'utf8')), antes, 'las del repositorio no cambian');
});

test('lo elegido en materiales se guarda, se quita y no acepta cualquier cosa', async () => {
  const elegir = (datos) => fetch(url + '/api/elecciones', { method: 'POST', headers: { ...basico, 'content-type': 'application/json' }, body: JSON.stringify(datos) }), leer = () => fetch(url + '/api/elecciones', { headers: basico }).then((r) => r.json());
  assert.deepEqual(await leer(), {});
  assert.equal((await elegir({ clave: 'piso-maderato', opcion: 'piso-encino' })).status, 200);
  const [a, b] = [await leer(), await fetch(url + '/api/sello', { headers: basico }).then((r) => r.json())];
  assert.equal(a['piso-maderato'].opcion, 'piso-encino'); assert.equal(a['piso-maderato'].elegido, true); assert.ok(b.elegidos > 0, 'las otras pestañas se enteran');
  for (const malo of [{ clave: 'no-existe', opcion: 'x' }, { clave: 'piso-maderato', opcion: 'foco-eglo' }, { clave: '__proto__', opcion: null }, {}]) assert.equal((await elegir(malo)).status, 400, JSON.stringify(malo));
  assert.equal((await elegir({ clave: 'piso-maderato', opcion: null })).status, 200);
  assert.equal((await leer())['piso-maderato'].elegido, false);
});

test('la Gantt parte del repositorio, la mueve cualquiera, nadie pisa a nadie y queda copia de cómo estaba', async () => {
  const con = { ...basico, 'content-type': 'application/json' }, leer = async (r = '') => (await fetch(url + '/api/gantt' + r, { headers: basico })).json(), mover = (b) => fetch(url + '/api/gantt', { method: 'POST', headers: con, body: JSON.stringify(b) });
  const base = JSON.parse(await readFile(join(raiz, 'datos', 'gantt.json'), 'utf8')), { codigo, ...p } = await leer(); assert.ok(codigo); assert.deepEqual(p, base); assert.deepEqual(await leer('/antes'), []);
  p.tareas[0].dias = 9; p.inicio = '2027-03-01'; const r = await mover(p); assert.equal(r.status, 200); assert.equal((await r.json()).rev, 2);
  const tarde = await mover({ ...p, inicio: null }); assert.equal(tarde.status, 409, 'el que venía atrasado no pisa'); assert.match((await tarde.json()).error, /Alguien más/);
  assert.equal((await mover({ rev: 2, tareas: [] })).status, 400); assert.equal((await fetch(url + '/api/gantt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status, 401, 'con clave, sin entrar no se mueve');
  assert.equal((await mover({ ...p, rev: 2, semana: 6 })).status, 200);
  const hoy = await leer(), antes = await leer('/antes'); assert.equal(hoy.rev, 3); assert.equal(hoy.semana, 6); assert.equal(hoy.tareas[0].dias, 9); assert.equal(antes.length, 1, 'una copia por hora'); assert.deepEqual(antes[0].tareas, base.tareas);
  assert.equal(JSON.parse(await readFile(join(disco, 'gantt.json'), 'utf8')).rev, 3, 'queda en el disco fijo');
  const hoja = await (await fetch(url + '/gantt', { headers: { ...html, cookie: sesion } })).text(); assert.match(hoja, /src="c\/[\w.-]+\/gantt\.js"/);
});

test('los archivos van comprimidos y no se bajan dos veces', async () => {
  const a = await fetch(url + '/vendor/three.core.js', { headers: basico });
  assert.equal(a.headers.get('content-encoding'), 'gzip');
  assert.ok(Number(a.headers.get('content-length')) < 400000);
  assert.ok((await a.text()).length > 1e6);
  assert.equal((await fetch(url + '/vendor/three.core.js', { headers: { ...basico, 'if-none-match': a.headers.get('etag') } })).status, 304);
});

test('una dirección rara no bota el servidor ni deja salir de la carpeta', async () => {
  const { request } = await import('node:http');
  const crudo = (path) => new Promise((ok) => request({ port: PORT, host: '127.0.0.1', path, headers: basico }, (r) => { r.resume(); ok(r.statusCode); }).end());
  assert.equal(await crudo('/%'), 400);
  for (const p of ['/../servidor.mjs', '/..%2fservidor.mjs', '/%2e%2e/datos/notas.json', '/vendor']) assert.equal(await crudo(p), 404, p);
  assert.equal(await crudo('/health'), 200);
});

test('sin clave o sin disco fijo no se publica', async () => {
  for (const extra of [{ HOST: '0.0.0.0' }, { RAILWAY_ENVIRONMENT_NAME: 'production', HOST: '127.0.0.1', CLAVE }]) {
    const s = await levantar({ PORT: PORT + 1, ...extra });
    assert.equal(await s.listo, false);
    assert.equal(await s.fin, 1);
  }
});

test('abierta: se entra directo, se anota y hay un tope de notas', async () => {
  const s = await levantar({ PORT: PORT + 2, HOST: '0.0.0.0', ABIERTA: '1', CLAVE, DATOS: await mkdtemp(join(tmpdir(), 'casa-')) }), u = `http://127.0.0.1:${PORT + 2}`;
  assert.ok(await s.listo);
  const x = await fetch(u + '/', { headers: html });
  assert.equal(x.status, 200);
  assert.match(x.headers.get('x-robots-tag'), /noindex/);
  assert.match(await x.text(), /<h1><svg/);
  assert.equal((await fetch(u + '/api/modelo/v59')).status, 200);
  const vuelve = await fetch(u + '/entrar', { redirect: 'manual' });
  assert.deepEqual([vuelve.status, vuelve.headers.get('location')], [303, '/']);
  const anotar = () => fetch(u + '/api/notas', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ version: 'v59', x: 1, y: 1, texto: 'prueba' }) }).then((r) => r.status);
  for (let i = 0; i < 30; i++) assert.equal(await anotar(), 200);
  assert.equal(await anotar(), 429);
  s.p.kill('SIGTERM');
  assert.equal(await s.fin, 0);
});

test('diez claves malas y hay que esperar', async () => {
  const probar = (clave) => fetch(url + '/entrar', { method: 'POST', body: new URLSearchParams({ clave }), redirect: 'manual' }).then((x) => x.status);
  for (let i = 0; i < 10; i++) assert.equal(await probar('mala' + i), 401);
  assert.equal(await probar(CLAVE), 429);
});
