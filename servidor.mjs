// Servidor de Casa Melosilla: página estática, versiones del modelo y notas. Sin dependencias.
import { createServer } from 'node:http';
import { readFile, writeFile, rename, readdir, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('.', import.meta.url));
const publico = join(raiz, 'publico');
const modelos = join(raiz, 'modelo');
const archivoNotas = join(raiz, 'datos', 'notas.json');
const puerto = Number(process.env.PORT || 4400);
const anfitrion = process.env.HOST || '127.0.0.1';

const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };

const leerNotas = async () => JSON.parse(await readFile(archivoNotas, 'utf8').catch((e) => { if (e.code === 'ENOENT') return '[]'; throw e; }));
async function guardarNotas(notas) {
  await writeFile(archivoNotas + '.tmp', JSON.stringify(notas, null, 2) + '\n');
  await rename(archivoNotas + '.tmp', archivoNotas);
}
// Las escrituras van en fila para que dos notas seguidas no se pisen.
let fila = Promise.resolve();
const enFila = (f) => (fila = fila.then(f, f));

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

async function api(req, ruta) {
  if (req.method === 'GET' && ruta === '/api/versiones') return versiones();
  if (req.method === 'GET' && ruta.startsWith('/api/modelo/')) {
    const id = ruta.slice(12);
    if (!(await versiones()).includes(id)) return null;
    return JSON.parse(await readFile(join(modelos, id + '.json'), 'utf8'));
  }
  // La página lo consulta seguido: cambia cuando Claude edita el modelo o contesta una nota.
  if (req.method === 'GET' && ruta === '/api/sello') {
    const marcas = await Promise.all([archivoNotas, ...(await versiones()).map((v) => join(modelos, v + '.json'))].map((f) => stat(f).then((s) => s.mtimeMs, () => 0)));
    return { notas: marcas[0], modelo: Math.max(...marcas.slice(1)), versiones: marcas.length - 1 };
  }
  if (req.method === 'GET' && ruta === '/api/notas') return leerNotas();
  if (req.method === 'POST' && ruta === '/api/notas') {
    const b = await cuerpo(req);
    const nueva = { version: String(b.version ?? '').slice(0, 10), vista: b.vista ?? { tipo: 'planta' }, x: Number(b.x), y: Number(b.y), estado: 'abierta', mensajes: [{ de: 'Andrés', texto: texto(b.texto), fecha: new Date().toISOString() }] };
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
    const mensaje = b.texto === undefined ? null : { de: 'Andrés', texto: texto(b.texto), fecha: new Date().toISOString() };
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

createServer(async (req, res) => {
  const ruta = decodeURIComponent(new URL(req.url, 'http://local').pathname);
  const json = (estado, v) => { res.writeHead(estado, { 'content-type': tipos['.json'], 'cache-control': 'no-store' }); res.end(JSON.stringify(v)); };
  try {
    if (ruta.startsWith('/api/')) {
      const r = await api(req, ruta);
      return r === null ? json(404, { error: 'No existe' }) : json(200, r);
    }
    const archivo = normalize(join(publico, ruta === '/' ? 'index.html' : ruta));
    if (!archivo.startsWith(publico + sep)) return json(404, { error: 'No existe' });
    const datos = await readFile(archivo);
    res.writeHead(200, { 'content-type': tipos[extname(archivo)] || 'application/octet-stream', 'cache-control': 'no-cache', 'x-robots-tag': 'noindex, nofollow' });
    res.end(datos);
  } catch (e) {
    if (e.code === 'ENOENT' || e.code === 'EISDIR') return json(404, { error: 'No existe' });
    if (!e.estado) console.error(e);
    json(e.estado || 500, { error: e.estado ? e.message : 'Error del servidor' });
  }
}).listen(puerto, anfitrion, () => console.log(`Casa Melosilla en http://localhost:${puerto}`));
