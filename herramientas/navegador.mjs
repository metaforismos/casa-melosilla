// Chrome sin ventana, manejado por CDP: lo usan capturas3d.mjs y fluidez.mjs. No toca las pestañas de nadie.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

// En el Mac, el Chrome de siempre con su tarjeta; en otra máquina, CHROME=<ruta> y se dibuja por software.
export const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const GPU = process.env.CHROME ? ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--use-angle=metal', '--enable-gpu'];

export const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

/** Abre la página y entrega `cdp(método, parámetros)`, `js(código)`, `errores` y `cerrar()`. */
export async function abrir({ url = 'http://localhost:4400/', ancho = 1280, alto = 760, dpr, movil = false } = {}) {
  const perfil = mkdtempSync(`${tmpdir()}/melosilla-`), puerto = 9300 + Math.floor(Math.random() * 600);
  const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${puerto}`, `--user-data-dir=${perfil}`, '--no-first-run', ...GPU, 'about:blank'], { stdio: 'ignore' });
  const cerrar = async () => { chrome.kill(); await dormir(400); rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); };
  for (const s of ['SIGALRM', 'SIGTERM', 'SIGINT']) process.once(s, () => { chrome.kill(); process.exit(1); }); // si cortan el script, Chrome no queda abierto
  try {
    let pagina;
    for (let i = 0; i < 60 && !pagina; i++) { await dormir(250); pagina = await fetch(`http://127.0.0.1:${puerto}/json`).then((r) => r.json()).then((l) => l.find((x) => x.type === 'page')).catch(() => null); }
    const ws = new WebSocket(pagina.webSocketDebuggerUrl), espera = new Map(), errores = []; let id = 0;
    await new Promise((r) => (ws.onopen = r));
    ws.onmessage = ({ data }) => {
      const d = JSON.parse(data), p = d.params;
      if (d.id) { espera.get(d.id)(d.result ?? d.error); espera.delete(d.id); }
      else if (d.method === 'Runtime.exceptionThrown') errores.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text);
      else if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(p.type)) errores.push(p.args.map((a) => a.value ?? a.description).join(' ').slice(0, 900));
    };
    const cdp = (method, params = {}) => new Promise((r) => { espera.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const js = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); return r.result?.value ?? r.exceptionDetails?.exception?.description; };
    await cdp('Runtime.enable'); await cdp('Page.enable');
    await cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: dpr ?? (movil ? 2 : 1), mobile: movil });
    if (movil) await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
    await cdp('Page.navigate', { url }); await dormir(1500);
    await js(`(async()=>{for(let i=0;i<120&&document.querySelector('#tresd');i++){if(document.querySelector('#tresd canvas')&&document.querySelector('#aviso').hidden)return;await new Promise(r=>setTimeout(r,250))}})()`);
    return { cdp, js, errores, cerrar };
  } catch (e) { await cerrar(); throw e; }
}

/** Cambia la versión que se ve y espera a que se arme. */
export const elegir = (js, version, ms = 2500) => js(`(async()=>{const s=document.querySelector('#version');if(s.value!=='${version}'){s.value='${version}';s.dispatchEvent(new Event('change'));await new Promise(r=>setTimeout(r,${ms}))}})()`);
/** Espera a que el 3D quede nítido (luz.js lo marca). */
export const nitida = (js) => js(`(async()=>{await new Promise(r=>setTimeout(r,900));for(let i=0;i<60&&document.querySelector('#tresd').dataset.nitida!=='1';i++)await new Promise(r=>setTimeout(r,150))})()`);
