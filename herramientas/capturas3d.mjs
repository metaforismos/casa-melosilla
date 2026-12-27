// Mira el 3D sin abrir el navegador: guarda una imagen por parada y avisa si la página dio errores.
// Uso: node herramientas/capturas3d.mjs v48 <carpeta> 'Dormitorio 2,El claro'   (o '*' para todas las paradas; también 'Sin techo')
//      node herramientas/capturas3d.mjs todas                                    carga cada versión y cuenta los errores
//      Opcional al final: ancho alto, o «telefono»; y URL=https://casa-melosilla.up.railway.app para mirar la publicada.
// Necesita el servidor local arriba (preview_start casa-melosilla).
import { mkdirSync, writeFileSync } from 'node:fs';
import { abrir, elegir, nitida } from './navegador.mjs';

const [version, carpeta, paradas = '*', ancho, alto] = process.argv.slice(2), movil = ancho === 'telefono';
const { cdp, js, errores, cerrar } = await abrir({ url: process.env.URL, ...(movil ? { ancho: 390, alto: 844, movil } : ancho && { ancho: +ancho, alto: +alto }) });
try {
  if (version === 'todas') {
    for (const v of JSON.parse(await js(`JSON.stringify([...document.querySelector('#version').options].map(o=>o.value))`))) {
      const antes = errores.length; await elegir(js, v); await nitida(js);
      console.log(v, await js(`document.querySelectorAll('#opciones button, #utiles button').length`), 'botones,', errores.length - antes, 'errores');
    }
  } else {
    mkdirSync(carpeta, { recursive: true }); await elegir(js, version);
    const nombres = JSON.parse(await js(`JSON.stringify([...document.querySelectorAll('#opciones button, #utiles button')].map(b=>b.textContent))`));
    for (const p of paradas === '*' ? nombres : paradas.split(',')) {
      if (!nombres.includes(p)) { console.log(`NO EXISTE la parada «${p}». Hay: ${nombres.join(', ')}`); continue; }
      await js(`[...document.querySelectorAll('#opciones button, #utiles button')].find(b=>b.textContent==='${p}').click()`); await nitida(js);
      const c = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 88 }), archivo = `${carpeta}/${version}-${p.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '').replace(/ +/g, '-')}.jpg`;
      writeFileSync(archivo, Buffer.from(c.data, 'base64')); console.log(archivo);
    }
  }
  console.log(errores.length ? [...new Set(errores)].slice(0, 6).join('\n') : 'sin errores');
} finally { await cerrar(); }
process.exit(errores.length ? 1 : 0);
