// Dibuja la planta, las fachadas y los cortes de una versión en dos imágenes, para mirarlas sin abrir la página.
// Uso: node herramientas/laminas.mjs v48 <carpeta de salida>
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { CHROME } from './navegador.mjs';
import { fachada, corte, planta, terreno, electrico, agua, estructura } from '../publico/dibujo.js';

const [version, carpeta] = process.argv.slice(2), sal = resolve(carpeta);
const m = JSON.parse(readFileSync(new URL(`../modelo/${version}.json`, import.meta.url)));
const pagina = (laminas, columnas, alto) => `<!doctype html><meta charset=utf-8><base href="${new URL('../publico/', import.meta.url)}"><link rel=stylesheet href=estilo.css>
<style>body{display:grid;gap:6px 20px;padding:10px;height:auto;align-content:start;grid-template-columns:${columnas}}svg{width:100%;height:${alto}px;--letra:.3px}b{font-size:14px}</style>
${laminas.map(([n, d]) => `<div><b>${n}</b><svg viewBox="${d.caja.join(' ')}">${d.svg}</svg></div>`).join('')}`;
const vistas = [...m.fachadas.map((f) => [`${f.id} ${f.nombre}`, fachada(m, f)]), ...m.cortes.map((c) => [`${c.id} ${c.nombre}`, corte(m, c)])];
const hojas = { planta: [pagina([['', planta(m)]], '1fr', 1180), 1250], ...(m.estructura && { estructura: [pagina([['Fundaciones', estructura(m, 'fundacion')], ['Estructura', estructura(m, 'acero')], ...(m.estructuraMadera ? [['Fundaciones en madera', estructura(m, 'fundacion', 'madera')], ['Estructura en madera', estructura(m, 'acero', 'madera')]] : [])], '1fr', 800), m.estructuraMadera ? 3480 : 1780] }), ...(m.electrico && { electrico: [pagina([['Plano eléctrico', electrico(m)], ['Luces e interruptores', electrico(m, { capa: 'luces' })]], '1fr', 610).replaceAll('<svg ', '<svg class=cerca '), 1300] }), ...(m.lluvia && { agua: [pagina([['', agua(m)]], '1fr', 860), 900] }), ...(m.claro && { terreno: [pagina([['', terreno(m)]], '1fr', 1180), 1250] }), vistas: [pagina(vistas, '1fr 1fr', 270), 30 + 305 * Math.ceil(vistas.length / 2)] };

await Promise.all(Object.entries(hojas).map(async ([nombre, [html, alto]]) => {
  const base = `${sal}/${version}-${nombre}`, antes = Date.now();
  writeFileSync(`${base}.html`, html);
  rmSync(`${base}.png`, { force: true }); // si queda la imagen anterior, se da por lista antes de dibujar la nueva
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', ...(process.env.CHROME ? ['--no-sandbox'] : []), `--user-data-dir=${sal}/.chrome-${nombre}`, `--window-size=1700,${alto}`, `--screenshot=${base}.png`, `file://${base}.html`], { stdio: 'ignore' });
  while (Date.now() - antes < 30000 && !existsSync(`${base}.png`)) await new Promise((r) => setTimeout(r, 500)); // Chrome no siempre se cierra solo
  await new Promise((r) => setTimeout(r, 1000));
  chrome.kill();
  console.log(existsSync(`${base}.png`) ? `${base}.png` : `NO SALIÓ ${base}.png`);
}));
