// Diferencia de A contra la V52 con la lista de materiales del repo (solo lectura). A = V52 + solo los cambios de techo de la V53p.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const R=fileURLToPath(new URL('../../../../',import.meta.url));
const { presupuesto, cargarPrecios } = await import(R+'docs/materiales/armar.mjs');
const { medidas } = await import(R+'docs/materiales/cantidades.mjs');
const leer=(v)=>JSON.parse(readFileSync(R+`modelo/${v}.json`));
const b=leer('v52'), p=leer('v53p');
const a=structuredClone(b);
a.alturas.salto=p.alturas.salto; a.cieloInclinado=p.cieloInclinado; a.vigas=p.vigas; a.cieloRaso=p.cieloRaso;
for (const w of a.muros){ const q=p.muros.find(x=>x.id===w.id); if(q.alto!==undefined) w.alto=q.alto; }
a.muros.splice(a.muros.findIndex(w=>w.id==='pasillo-frente'),0,structuredClone(p.muros.find(w=>w.id==='escalon')));
// V52r = V52 con los dos muros del pasillo hasta el techo (lo que falta dibujar), para B
const r=structuredClone(b); for(const w of r.muros) if(['pasillo-cerro','pasillo-frente','t-bano-suite'].includes(w.id)) w.alto='techo';
const pr=cargarPrecios(), tot=(m)=>presupuesto(m,pr);
const K={b:medidas(b),a:medidas(a),r:medidas(r)};
for (const k of ['muros','murosLana','tabiques','techo','inclinado','plano','vidrio','vigas','vigasM3','bordeVanos']) console.log(k.padEnd(12), ...['b','a','r'].map(x=>K[x][k].toFixed(2).padStart(9)), ' A-V52', (K.a[k]-K.b[k]).toFixed(2));
const B=tot(b),A=tot(a),RR=tot(r); 
const dif=(X,n)=>{let s=0,mo=0;console.log('\n== '+n);X.forEach((q,i)=>q.renglones.forEach((x,j)=>{const y=B[i].renglones.find(z=>z.precio===x.precio&&z.que===x.que&&z.para===x.para)??B[i].renglones.filter(z=>z.precio===x.precio)[q.renglones.filter(z=>z.precio===x.precio).indexOf(x)];const d=x.total-(y?.total??0);if(Math.abs(d)>1){s+=d;if(x.mo)mo+=d;console.log((x.precio).padEnd(24),(x.q-(y?.q??0)).toFixed(2).padStart(8),x.unidad.padEnd(5),String(x.precioUn).padStart(8),String(d).padStart(9),x.tipo,x.mo?'MO':'')}}));console.log('suma',s,'de eso mano de obra',mo);};
dif(A,'A'); dif(RR,'muros del pasillo hasta el techo');
// A con la alternativa más barata de cada material
const min=(X)=>X.flatMap(q=>q.renglones).reduce((s,x)=>s+(x.opciones?x.opciones[0].total:x.total),0), base=(X)=>X.flatMap(q=>q.renglones).reduce((s,x)=>s+x.total,0);
console.log('\nA-V52 base', base(A)-base(B), ' con lo más barato', min(A)-min(B));
const DIA=1300000/8, m2v=93000+(70400+35672)*1.19, imp=1.12, f=(x)=>'$'+(x/1e6).toFixed(2)+' M';
const forro=9810/3;
const exA=(dias,andamio)=>2*18.2*forro*1.5 + 18.2*(19010/4+2500) + 30000 + 150000 + 1.84*(m2v-93000) + dias*DIA + andamio;
const dA=base(A)-base(B), dAm=min(A)-min(B);
console.log('extras A (5 días, andamio 200 mil)', f(exA(5,200000)));
for (const [n,x] of [['bajo',(dAm+exA(3,100000))*imp],['medio',(dA+exA(5,200000))*imp],['alto',(dA+exA(8,400000))*imp*1.25]]) console.log('A',n,f(x));
const matB=(vidrio)=>vidrio + 60000 + 0.9*5.6*1.4*38790/6 + 60000*1 + 15000 + 40000; // brocal, forro liso a la cumbrera, pozo, bordes del panel, sellos (por lucarna)
const vidB=0.54*m2v+120000, kit=445990+329990;
for (const [n,x] of [['bajo',(2*matB(vidB)+4*DIA)*imp],['medio',(2*matB(vidB)+6*DIA)*imp],['alto',(2*matB(kit)+8*DIA)*imp*1.1]]) console.log('B',n,f(x));
console.log('B una sola, medio', f((matB(vidB)+3.5*DIA)*imp), ' muros del pasillo al techo', f((base(RR)-base(B))*imp), ' vidrio a medida c/u', Math.round(vidB), ' kit', kit);
const V=1484500*1.05; console.log('viga: lista V52', f(0.14*0.42*7.1*V), ' A 12x36x5,5', f(0.12*0.36*5.5*V), ' B 2 de 12x28x5,5', f(2*0.12*0.28*5.5*V));
console.log('días de cuadrilla A', ((A.flatMap(q=>q.renglones).filter(x=>x.mo).reduce((s,x)=>s+x.total,0)-B.flatMap(q=>q.renglones).filter(x=>x.mo).reduce((s,x)=>s+x.total,0))/DIA+5).toFixed(0),' B 6');
