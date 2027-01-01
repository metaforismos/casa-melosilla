// Las vistas para comparar versiones (`CRITICA` en tresd.js): una imagen por vista, solo el 3D, sin botones encima.
// Uso: node herramientas/critica.mjs v60 <carpeta> ['1,2,6' o '*'] [todo|casa|maqueta] [manana|mediodia|atardecer|noche] [ancho alto]
//      Con varias versiones separadas por coma («v59,v60») saca las mismas vistas de cada una, con la misma cámara, luz y modo.
// Necesita el servidor local arriba. Fuera del Mac: CHROME=<ruta de Chrome>.
import { mkdirSync, writeFileSync } from 'node:fs';
import { abrir, elegir, nitida, dormir } from './navegador.mjs';

const [versiones, carpeta, cuales = '*', modo = 'todo', momento = '', ancho = 1600, alto = 900] = process.argv.slice(2);
const MODO = { todo: 'Con todo', casa: 'Solo la casa', maqueta: 'Maqueta' }, MOMENTO = { manana: 'Mañana', mediodia: 'Mediodía', atardecer: 'Atardecer', noche: 'Noche' };
const { cdp, js, errores, cerrar } = await abrir({ url: process.env.URL, ancho: +ancho, alto: +alto });
const boton = (donde, texto) => js(`(()=>{const b=[...document.querySelectorAll('${donde} button')].find(b=>b.textContent.trim()===${JSON.stringify(texto)});if(b)b.click();return !!b})()`);
try {
  mkdirSync(carpeta, { recursive: true });
  await cdp('Runtime.evaluate', { expression: `document.head.insertAdjacentHTML('beforeend','<style>#mapa,#utiles,#gesto,#como,#luz,#centrar,#recorrido,#aviso{visibility:hidden!important}</style>')` });
  for (const version of versiones.split(',')) {
    await elegir(js, version, 4000);
    // El modo: el botón dice el que está puesto y cada toque pasa al siguiente.
    for (let i = 0; i < 3 && !(await js(`[...document.querySelectorAll('#utiles button')].some(b=>b.textContent===${JSON.stringify(MODO[modo])})`)); i++) await js(`[...document.querySelectorAll('#utiles button')].find(b=>${JSON.stringify(Object.values(MODO))}.includes(b.textContent)).click()`);
    if (momento) {
      if (await js(`document.querySelector('#luz').hidden`)) { await boton('#utiles', 'Luz del día'); await dormir(1500); }
      // El panel se arma después de cargar el cálculo: insistir hasta que el botón quede marcado.
      const puesto = `(()=>{const b=[...document.querySelectorAll('#luz-momento button')].find(b=>b.textContent.trim()===${JSON.stringify(MOMENTO[momento])});return !!b&&(b.classList.contains('activo')||b.getAttribute('aria-pressed')==='true')})()`;
      for (let i = 0; i < 40 && !(await js(puesto)); i++) { await boton('#luz-momento', MOMENTO[momento]); await dormir(500); }
      if (!(await js(puesto))) throw new Error('No quedó puesto el momento ' + momento);
      console.log('luz:', await js(`document.querySelector('#luz-hora').textContent`));
    }
    const nombres = JSON.parse(await js(`JSON.stringify([...document.querySelectorAll('#opciones button')].map(b=>b.textContent).filter(t=>/^\\d+\\. /.test(t)))`));
    for (const nombre of nombres.filter((t) => cuales === '*' || cuales.split(',').includes(t.split('.')[0]))) {
      await boton('#opciones', nombre); await dormir(300);
      if (momento) await js(`(async()=>{for(let i=0;i<240&&document.querySelector('#tresd').dataset.espera;i++)await new Promise(r=>setTimeout(r,250))})()`); // el reparto de la luz
      await nitida(js);
      const caja = JSON.parse(await js(`JSON.stringify(document.querySelector('#tresd canvas').getBoundingClientRect())`));
      const c = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 90, clip: { x: caja.x, y: caja.y, width: caja.width, height: caja.height, scale: 1 } });
      const archivo = `${carpeta}/${version}-${String(nombre.split('.')[0]).padStart(2, '0')}-${modo}${momento ? '-' + momento : ''}.jpg`;
      writeFileSync(archivo, Buffer.from(c.data, 'base64')); console.log(archivo);
    }
  }
  console.log(errores.length ? [...new Set(errores)].slice(0, 6).join('\n') : 'sin errores');
} finally { await cerrar(); }
process.exit(errores.length ? 1 : 0);
