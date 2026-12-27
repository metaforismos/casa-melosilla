// Servidor de Casa Melosilla: página estática, versiones del modelo y notas. Sin dependencias.
// En este computador no pide clave. Publicado exige un disco fijo para las notas y CLAVE, o ABIERTA=1 para que entre cualquiera con el link; sin eso no arranca.
import { createServer } from 'node:http';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { constants, copyFile, mkdir, readFile, writeFile, rename, readdir, stat } from 'node:fs/promises';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { limpiar } from './publico/plan.js';

const raiz = fileURLToPath(new URL('.', import.meta.url));
const publico = join(raiz, 'publico');
const modelos = join(raiz, 'modelo');
const publicado = !!process.env.RAILWAY_ENVIRONMENT_NAME;
const abierta = process.env.ABIERTA === '1';
const clave = abierta ? '' : (process.env.CLAVE ?? '').trim();
const discoFijo = process.env.DATOS || process.env.RAILWAY_VOLUME_MOUNT_PATH;
const archivoNotas = join(discoFijo || join(raiz, 'datos'), 'notas.json');
const archivoGantt = join(dirname(archivoNotas), 'gantt.json'), archivoGanttAntes = join(dirname(archivoNotas), 'gantt-antes.json');
const puerto = Number(process.env.PORT || 4400);
const anfitrion = process.env.HOST || (publicado ? '0.0.0.0' : '127.0.0.1');
if (!clave && !abierta && anfitrion !== '127.0.0.1') { console.error('Falta CLAVE (o ABIERTA=1): sin clave solo se abre en este computador'); process.exit(1); }
if (publicado && !discoFijo) { console.error('Falta el disco fijo: las notas se borrarían en cada deploy'); process.exit(1); }
// Disco nuevo: parte con las notas y la Gantt del repositorio. Si ya las tiene, no se tocan.
if (discoFijo) {
  await mkdir(discoFijo, { recursive: true });
  for (const [de, a] of [['notas.json', archivoNotas], ['gantt.json', archivoGantt]]) await copyFile(join(raiz, 'datos', de), a, constants.COPYFILE_EXCL).catch((e) => { if (e.code !== 'EEXIST') throw e; });
}

// Una vez publicada, las notas viven allá: la página local las lee y las escribe en la publicada, y deja aquí una copia.
const remota = clave || discoFijo ? null : await readFile(join(raiz, 'local', 'publicada.json'), 'utf8').then(JSON.parse, () => null);
async function enPublicada(ruta, datos) {
  const r = await fetch(remota.url + ruta, {
    method: datos ? 'POST' : 'GET', body: datos && JSON.stringify(datos), signal: AbortSignal.timeout(6000),
    headers: { 'content-type': 'application/json', authorization: 'Basic ' + Buffer.from('casa:' + remota.clave).toString('base64') },
  }).catch(() => { throw Object.assign(new Error('Sin conexión con la página publicada'), { estado: 502 }); });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'La página publicada no respondió'), { estado: r.status === 401 ? 502 : r.status });
  return j;
}

const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };

const leerNotas = async () => JSON.parse(await readFile(archivoNotas, 'utf8').catch((e) => { if (e.code === 'ENOENT') return '[]'; throw e; }));
async function guardarNotas(notas) {
  await writeFile(archivoNotas + '.tmp', JSON.stringify(notas, null, 2) + '\n');
  await rename(archivoNotas + '.tmp', archivoNotas);
}
// Lo elegido en la lista de materiales: { clave: { opcion, elegido, fecha } }.
const archivoElegidos = join(dirname(archivoNotas), 'elecciones.json');
const leerElegidos = async () => JSON.parse(await readFile(archivoElegidos, 'utf8').catch((e) => { if (e.code === 'ENOENT') return '{}'; throw e; }));
async function elegir({ clave, opcion }) {
  // Cada versión tiene su lista (la de prueba, aparte) y lo elegido vale para todas.
  const listas = await Promise.all((await readdir(publico)).filter((a) => /^materiales.*\.json$/.test(a)).map(async (a) => JSON.parse(await readFile(join(publico, a), 'utf8'))));
  const f = listas.flatMap((l) => l.partidas).flatMap((p) => p.filas).filter((x) => x.clave === clave);
  if (!f.length || (opcion !== null && !f.some((x) => x.opciones.some((o) => o.id === opcion)))) throw Object.assign(new Error('Ese material no está en la lista'), { estado: 400 });
  return enFila(async () => {
    const l = await leerElegidos(); l[clave] = opcion === null ? { opcion: clave, elegido: false } : { opcion, elegido: true, fecha: new Date().toISOString() };
    await writeFile(archivoElegidos + '.tmp', JSON.stringify(l, null, 1) + '\n'); await rename(archivoElegidos + '.tmp', archivoElegidos); return l;
  });
}
// La Gantt de la obra (publico/gantt.html): la mueve cualquiera con el link. `rev` evita que dos personas se pisen, y una vez por hora queda copia de cómo estaba antes, por si alguien la desarma.
const leerGantt = async () => JSON.parse(await readFile(archivoGantt, 'utf8')), leerGanttAntes = async () => JSON.parse(await readFile(archivoGanttAntes, 'utf8').catch((e) => { if (e.code === 'ENOENT') return '[]'; throw e; }));
async function moverGantt(b) {
  const plan = limpiar(b);
  return enFila(async () => {
    const antes = await leerGantt(), copias = await leerGanttAntes(), ahora = new Date(), guardar = async (f, v) => { await writeFile(f + '.tmp', JSON.stringify(v, null, 1) + '\n'); await rename(f + '.tmp', f); };
    if (b.rev !== antes.rev) throw Object.assign(new Error('Alguien más cambió la Gantt: esta es la última'), { estado: 409 });
    if (!copias.length || ahora - new Date(copias.at(-1).copia) > 3600e3) await guardar(archivoGanttAntes, [...copias, { copia: ahora.toISOString(), ...antes }].slice(-100));
    const nueva = { rev: antes.rev + 1, fecha: ahora.toISOString(), ...plan }; await guardar(archivoGantt, nueva); return nueva;
  });
}
// Las escrituras van en fila para que dos notas seguidas no se pisen.
let fila = Promise.resolve();
const enFila = (f) => (fila = fila.then(f, f));

/** Cambia cuando cambia el código de la página: así una pestaña abierta no dibuja un modelo nuevo con el código viejo. */
const codigo = async () => process.env.RAILWAY_DEPLOYMENT_ID ?? String(Math.max(...await Promise.all((await readdir(publico)).map((f) => stat(join(publico, f)).then((s) => s.mtimeMs)))));
const autor = (b) => (b.de === 'Claude' ? 'Claude' : 'Andrés');
let selloNotas = 0;

const versiones = async () => (await readdir(modelos)).filter((f) => /^v\d+[a-z]?\.json$/.test(f)).map((f) => f.slice(0, -5)).sort();

async function cuerpo(req) {
  if (!String(req.headers['content-type']).startsWith('application/json')) throw Object.assign(new Error('Se espera JSON'), { estado: 415 });
  let s = '';
  for await (const c of req) { s += c; if (s.length > 20000) throw Object.assign(new Error('Demasiado largo'), { estado: 413 }); }
  try { return JSON.parse(s); } catch { throw Object.assign(new Error('JSON inválido'), { estado: 400 }); }
}
const texto = (t) => {
  const s = String(t ?? '').trim();
  if (!s) throw Object.assign(new Error('Escribe algo antes de guardar'), { estado: 400 });
  return s.slice(0, 4000);
};

/* ---------- Clave ---------- */
const huella = (t) => createHash('sha256').update(String(t)).digest();
// La sesión depende también de un secreto al azar que vive en el disco fijo: con la clave sola no se puede fabricar, así que nadie se salta el límite de intentos.
const archivoSecreto = join(discoFijo || raiz, 'secreto');
if (discoFijo) await writeFile(archivoSecreto, randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 }).catch((e) => { if (e.code !== 'EEXIST') throw e; });
const secreto = discoFijo ? await readFile(archivoSecreto, 'utf8') : randomBytes(32).toString('hex');
const sesion = createHmac('sha256', secreto).update(clave).digest('hex');
const fallas = new Map(); // intentos fallidos por dirección: 10 y espera 15 minutos
const quien = (req) => (publicado && String(req.headers['x-forwarded-for'] ?? '').split(',').pop().trim()) || req.socket.remoteAddress;
function probar(req, intento) {
  const ip = quien(req), f = fallas.get(ip), ahora = Date.now();
  if (f && f.n >= 10 && ahora < f.hasta) throw Object.assign(new Error('Demasiados intentos. Prueba de nuevo en 15 minutos'), { estado: 429 });
  if (timingSafeEqual(huella(intento), huella(clave))) { fallas.delete(ip); return true; }
  if (fallas.size > 5000) fallas.clear();
  fallas.set(ip, { n: f && ahora < f.hasta ? f.n + 1 : 1, hasta: ahora + 15 * 60e3 });
  return false;
}
// Sin clave cualquiera puede escribir: 30 notas por dirección cada 15 minutos. Marcar materiales es un toque y mover la Gantt, muchos: tienen su propio tope.
const TOPES = { notas: 30, elecciones: 200, gantt: 600 };
const escrituras = new Map();
function frenar(req, que) {
  const TOPE = TOPES[que], ip = `${que} ${quien(req)}`, ahora = Date.now(), e = escrituras.get(ip), n = e && ahora < e.hasta ? e : { n: 0, hasta: ahora + 15 * 60e3 };
  if (++n.n > TOPE) throw Object.assign(new Error('Demasiados cambios seguidos. Prueba de nuevo en 15 minutos'), { estado: 429 });
  if (escrituras.size > 5000) escrituras.clear();
  escrituras.set(ip, n);
}
function autorizado(req) {
  if (!clave) return true;
  const c = String(req.headers.cookie ?? '').split(/;\s*/).find((x) => x.startsWith('casa='));
  if (c && timingSafeEqual(huella(c.slice(5)), huella(sesion))) return true;
  const b = String(req.headers.authorization ?? '');
  return b.startsWith('Basic ') && probar(req, Buffer.from(b.slice(6), 'base64').toString().split(':').slice(1).join(':'));
}
const entrada = (error = '') => `<!doctype html><html lang="es-CL"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Casa Melosilla</title>
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:24px;font:16px/1.5 -apple-system,"Helvetica Neue",Arial,sans-serif;color:#17302b;background:#fff}
form{width:min(300px,100%)}svg{width:76px;display:block}h1{font-size:22px;font-weight:640;letter-spacing:-.012em;margin:18px 0 22px}label{display:block;color:#566b65;margin-bottom:6px}
input,button{width:100%;font:inherit;padding:11px 13px;border-radius:8px}input{border:1px solid #b9c7c1;color:inherit}button{margin-top:12px;border:0;background:#153731;color:#fff;font-weight:600;cursor:pointer}
:focus-visible{outline:2px solid #177589;outline-offset:2px}p{color:#ad4a29;margin:12px 0 0}</style></head>
<body><form method="post" action="/entrar"><svg viewBox="0 0 25 13" aria-hidden="true"><path d="M1 1h23v10h-7V6H5v7H1z" fill="#153731"/></svg><h1>Casa Melosilla</h1>
<label for="clave">Clave</label><input id="clave" name="clave" type="password" autocomplete="current-password" autocapitalize="none" autofocus required><button>Entrar</button>${error && `<p role="alert">${error}</p>`}</form></body></html>`;

/* ---------- Archivos: comprimidos y con sello, para que en el teléfono no se bajen de nuevo ---------- */
const comprimir = promisify(gzip), guardados = new Map();
async function estatico(archivo) {
  const { mtimeMs } = await stat(archivo), g = guardados.get(archivo);
  if (g?.mtimeMs === mtimeMs) return g;
  const crudo = await readFile(archivo), n = { mtimeMs, crudo, chico: extname(archivo) === '.woff2' ? null : await comprimir(crudo), etag: `"${huella(crudo).toString('hex').slice(0, 20)}"` };
  guardados.set(archivo, n);
  return n;
}

/** Cada página pide su código en una carpeta con el sello de lo publicado (`c/<sello>/tresd.js`), y todo lo que ese código importa sale
 *  de ahí. Un iPhone reusó archivos del 3D de una versión anterior sin preguntar si habían cambiado y la página no abrió (24-dic).
 *  `vendor/` va sin sello porque no cambia: si se actualiza three.js, cambiarle el nombre. */
const SELLADO = /^\/c\/[\w.-]+\//;
async function portada(archivo) {
  const crudo = Buffer.from((await readFile(archivo, 'utf8')).replace(/(href|src)="([\w-]+\.js)"/g, `$1="c/${await codigo()}/$2"`));
  return { crudo, chico: await comprimir(crudo), etag: `"${huella(crudo).toString('hex').slice(0, 20)}"` };
}

async function api(req, ruta) {
  if (req.method === 'GET' && ruta === '/api/versiones') return versiones();
  if (req.method === 'GET' && ruta.startsWith('/api/modelo/')) {
    const id = ruta.slice(12);
    if (!(await versiones()).includes(id)) return null;
    return JSON.parse(await readFile(join(modelos, id + '.json'), 'utf8'));
  }
  // La página lo consulta seguido: cambia cuando Claude edita el modelo, contesta una nota o publica.
  if (req.method === 'GET' && ruta === '/api/sello') {
    const marcas = await Promise.all([archivoNotas, ...(await versiones()).map((v) => join(modelos, v + '.json'))].map((f) => stat(f).then((s) => s.mtimeMs, () => 0)));
    let elegidos = await stat(archivoElegidos).then((s) => s.mtimeMs, () => 0);
    if (remota) await enPublicada('/api/sello').then((s) => { selloNotas = s.notas; elegidos = s.elegidos ?? elegidos; }, () => {});
    return { elegidos, notas: remota ? selloNotas : marcas[0], modelo: Math.max(...marcas.slice(1)), versiones: marcas.length - 1, codigo: await codigo() };
  }
  if (remota && ruta.startsWith('/api/notas')) {
    if (req.method === 'POST') return enPublicada(ruta, await cuerpo(req));
    if (ruta !== '/api/notas') return null;
    return enPublicada(ruta).then((n) => enFila(async () => { if (JSON.stringify(n) !== JSON.stringify(await leerNotas())) await guardarNotas(n); return n; }), () => leerNotas());
  }
  if (ruta === '/api/elecciones') {
    const datos = req.method === 'POST' ? await cuerpo(req) : undefined;
    // Si la publicada es anterior a esto, lo elegido queda en datos/elecciones.json: subirlo al publicar.
    if (remota) return enPublicada(ruta, datos).catch((e) => { if (e.estado !== 404) throw e; return datos ? elegir(datos) : leerElegidos(); });
    return datos ? elegir(datos) : leerElegidos();
  }
  if (ruta === '/api/gantt') {
    const datos = req.method === 'POST' ? await cuerpo(req) : undefined;
    const p = remota ? await enPublicada(ruta, datos).catch((e) => { if (e.estado !== 404 || datos) throw e; return leerGantt(); }) : datos ? await moverGantt(datos) : await leerGantt();
    return { ...p, codigo: await codigo() };
  }
  if (req.method === 'GET' && ruta === '/api/gantt/antes') return remota ? enPublicada(ruta) : leerGanttAntes();
  if (req.method === 'GET' && ruta === '/api/notas') return leerNotas();
  if (req.method === 'POST' && ruta === '/api/notas') {
    const b = await cuerpo(req);
    const nueva = { version: String(b.version ?? '').slice(0, 10), vista: b.vista ?? { tipo: 'planta' }, x: Number(b.x), y: Number(b.y), estado: 'abierta', mensajes: [{ de: autor(b), texto: texto(b.texto), fecha: new Date().toISOString() }] };
    if (!Number.isFinite(nueva.x) || !Number.isFinite(nueva.y)) throw Object.assign(new Error('Falta el punto en el plano'), { estado: 400 });
    return enFila(async () => {
      const notas = await leerNotas();
      const n = { id: Math.max(0, ...notas.map((x) => x.id)) + 1, ...nueva };
      await guardarNotas([...notas, n]);
      return n;
    });
  }
  const m = ruta.match(/^\/api\/notas\/(\d+)$/);
  if (req.method === 'POST' && m) {
    const b = await cuerpo(req);
    const mensaje = b.texto === undefined ? null : { de: autor(b), texto: texto(b.texto), fecha: new Date().toISOString() };
    return enFila(async () => {
      const notas = await leerNotas();
      const n = notas.find((x) => x.id === Number(m[1]));
      if (!n) return null;
      if (mensaje) n.mensajes.push(mensaje);
      if (b.estado === 'abierta' || b.estado === 'resuelta') n.estado = b.estado;
      await guardarNotas(notas);
      return n;
    });
  }
  return null;
}

const servidor = createServer(async (req, res) => {
  res.setHeader('x-robots-tag', 'noindex, nofollow');
  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('referrer-policy', 'same-origin');
  res.setHeader('x-frame-options', 'SAMEORIGIN');
  const json = (estado, v) => { res.writeHead(estado, { 'content-type': tipos['.json'], 'cache-control': 'no-store' }); res.end(JSON.stringify(v)); };
  const pedirClave = (estado, error) => { res.writeHead(estado, { 'content-type': tipos['.html'], 'cache-control': 'no-store' }); res.end(entrada(error)); };
  let ruta;
  try { ruta = decodeURIComponent(new URL(req.url, 'http://local').pathname); } catch { return json(400, { error: 'Dirección inválida' }); }
  try {
    if (ruta === '/health') return json(200, { ok: true });
    if (ruta === '/entrar') {
      if (!clave || req.method !== 'POST') { res.writeHead(303, { location: '/' }); return res.end(); }
      let s = '';
      for await (const c of req) { s += c; if (s.length > 2000) return pedirClave(413, 'Clave incorrecta'); }
      let pasa;
      try { pasa = probar(req, (new URLSearchParams(s).get('clave') ?? '').trim()); } catch (e) { return pedirClave(e.estado ?? 500, e.message); }
      if (!pasa) return pedirClave(401, 'Clave incorrecta');
      res.writeHead(303, { location: '/', 'cache-control': 'no-store', 'set-cookie': `casa=${sesion}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${180 * 86400}${publicado ? '; Secure' : ''}` });
      return res.end();
    }
    if (!autorizado(req)) return String(req.headers.accept).includes('text/html') ? pedirClave(401) : json(401, { error: 'Falta la clave' });
    if (ruta.startsWith('/api/')) {
      if (abierta && req.method === 'POST') frenar(req, { '/api/elecciones': 'elecciones', '/api/gantt': 'gantt' }[ruta] ?? 'notas');
      const r = await api(req, ruta);
      return r === null ? json(404, { error: 'No existe' }) : json(200, r);
    }
    const archivo = normalize(join(publico, { '/': 'index.html', '/gantt': 'gantt.html' }[ruta] ?? ruta.replace(SELLADO, '/')));
    if (!archivo.startsWith(publico + sep)) return json(404, { error: 'No existe' });
    const { crudo, chico, etag } = await (extname(archivo) === '.html' ? portada : estatico)(archivo);
    const cabeceras = { 'content-type': tipos[extname(archivo)] || 'application/octet-stream', 'cache-control': 'private, no-cache', etag, vary: 'accept-encoding' };
    if (String(req.headers['if-none-match']).includes(etag)) { res.writeHead(304, cabeceras); return res.end(); }
    const va = chico && /\bgzip\b/.test(req.headers['accept-encoding']) ? chico : crudo;
    res.writeHead(200, { ...cabeceras, 'content-length': va.length, ...(va === chico && { 'content-encoding': 'gzip' }) });
    res.end(req.method === 'HEAD' ? undefined : va);
  } catch (e) {
    if (e.code === 'ENOENT' || e.code === 'EISDIR') return json(404, { error: 'No existe' });
    if (!e.estado) console.error(e);
    json(e.estado || 500, { error: e.estado ? e.message : 'Error del servidor' });
  }
}).listen(puerto, anfitrion, () => console.log(`Casa Melosilla en http://localhost:${puerto}${remota ? `, con las notas de ${remota.url}` : ''}`));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { servidor.close(() => process.exit(0)); servidor.closeAllConnections(); });
