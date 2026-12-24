// Mide cuántos cuadros por segundo da el 3D girando y caminando.
// Uso: node herramientas/fluidez.mjs v30            como el MacBook (1280 × 760, doble resolución)
//      node herramientas/fluidez.mjs v30 telefono   como un teléfono
// Con otras cosas corriendo en el computador el número baja: medir solo.
import { abrir, elegir, nitida } from './navegador.mjs';

const [version, como] = process.argv.slice(2), movil = como === 'telefono';
const { js, errores, cerrar } = await abrir(movil ? { ancho: 390, alto: 844, dpr: 3, movil } : { dpr: 2 });
try {
  await elegir(js, version); await nitida(js);
  const medir = (tecla) => js(`(async()=>{const manda=(t)=>document.body.dispatchEvent(new KeyboardEvent(t,{code:'${tecla}',bubbles:true})),l=[];manda('keydown');let a=performance.now();const i=a;await new Promise(r=>{const f=(q)=>{l.push(q-a);a=q;l.length<150&&performance.now()-i<4000?requestAnimationFrame(f):r()};requestAnimationFrame(f)});manda('keyup');l.shift();l.sort((x,y)=>x-y);return Math.round(1000/(l.reduce((x,y)=>x+y)/l.length))+' por segundo, el 5 % más lento tarda '+Math.round(l[Math.floor(l.length*.95)])+' ms'})()`);
  console.log('girando:', await medir('ArrowRight')); console.log('caminando:', await medir('ArrowUp'));
  console.log(errores.length ? [...new Set(errores)].join('\n') : 'sin errores');
} finally { await cerrar(); }
process.exit(0);
