import {escena,zona,set} from './pasillo.mjs';
const TC=(a,b)=>[[4.62,7.02,a,b],[7.94,10.34,a,b]], TI=(a,b)=>[[4.28,7.36,a,b],[7.60,10.68,a,b]];
export const casos={
 'V31, puertas cerradas':{},
 'V31, puertas D2-D3 abiertas':{abiertas:1},
 'Solo pasillo inclinado':{pasInc:1},
 'Idea, pasillo plano: franja 2,40x0,20':{alto:1,dormInc:1,tr:TC(2.30,2.50)},
 'Idea, pasillo inclinado: 2,40x0,45':{alto:1,dormInc:1,pasInc:1,tr:TC(2.35,2.80)},
 'Idea maxima: 3,08x0,52 de muro a muro':{alto:1,dormInc:1,pasInc:1,tr:TI(2.30,2.82)},
 'Ventana interior 2,40x0,45 sin vidrio alto':{dormInc:1,pasInc:1,tr:TC(2.35,2.80)},
 'Vidrio alto sin ventana interior':{alto:1,dormInc:1},
 'Lucarna 1 de 0,60x0,60':{luc:[[7.2,7.8,3.52,4.12]]},
 'Lucarnas 2 de 0,60x0,60':{luc:[[5.4,6.0,3.52,4.12],[8.3,8.9,3.52,4.12]]},
 'Puerta de la suite con vidrio':{suiteVidrio:1},
 'Puerta del estudio abierta':{estudioAb:1},
};
if(process.argv[1].endsWith("casos.mjs")){ }
const [,,i=0,modo='fld',obs='40',lt='.1']=process.argv; set(+obs,+lt);
const [k,o]=Object.entries(casos)[+i]; const f=x=>(x*100).toFixed(2).padStart(6);
if(modo==='fld'){ const S=escena(o),N=70000;
 const p=zona(S,4.22,10.86,3.22,4.42,.01,N),a=zona(S,4.22,6.5,3.22,4.42,.01,N);
 const v=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]].map(n=>zona(S,4.4,8.5,3.4,4.2,1.5,N/5,null,n)[0]).reduce((x,y)=>x+y)/4;
 const d=zona(S,4.3,7.3,5.3,8.8,.85,N/5),e=zona(S,4.3,7.3,5.3,6.6,.85,N/5);
 console.log(k.padEnd(44),'piso',f(p[0]),'±'+(p[2]*100).toFixed(3),'| mitad fondo',f(a[0]),'| ojos (vertical media)',f(v),'| directo',f(p[1]),'| D2',f(d[0]),'su fondo',f(e[0]));}
if(modo==='sol'){ // x+ = norte, y+ = oriente. Equinoccio/solsticios, hora solar
 const S=escena(o),N=25000,la=-33*Math.PI/180; let s=k.padEnd(44);
 for(const [nom,dec,h] of [['jun 10',23.45,10],['sep 10',0,10],['dic 10',-23.45,10],['sep 15',0,15]]){ // dec en convencion norte
  const de=dec*Math.PI/180,H=(h-12)*15*Math.PI/180;
  const N_=Math.sin(de)*Math.cos(la)-Math.cos(de)*Math.sin(la)*Math.cos(H),E_=-Math.cos(de)*Math.sin(H),U=Math.sin(la)*Math.sin(de)+Math.cos(la)*Math.cos(de)*Math.cos(H);
  const alt=Math.asin(U)*180/Math.PI, En=105000*Math.exp(-.21/U), sol={d:[N_,E_,U],E:alt>+obs?En:0,Ed:12000};
  const r=zona(S,4.22,10.86,3.22,4.42,.01,N,sol); s+=` | ${nom} alt ${alt.toFixed(0)}: ${r[0].toFixed(0)} lx ±${r[2].toFixed(0)}`;}
 console.log(s);}
if(modo==='noche'){ const S=escena({...o,lamp:1}),N=60000,sol={d:[0,0,1],E:0,Ed:0};
 const p=zona(S,4.22,10.86,3.22,4.42,.01,N,sol)[0],a=zona(S,4.3,4.8,6.2,7.4,.6,N,sol)[0],c=zona(S,4.3,7.4,5.3,8.8,.85,N,sol)[0];
 console.log(k.padEnd(44),'con 100 lx en el piso del pasillo: almohada',(100*a/p).toFixed(2),'lx, pieza',(100*c/p).toFixed(2),'lx');}
