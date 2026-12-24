// Trazado de rayos inverso (Monte Carlo). Factor de luz diurna (FLD) con cielo cubierto CIE + caso con sol.
const R={muro:.75,cielo:.80,piso:.35,madera:.40,cama:.50,vidrioMarco:.15};
const TAU=.78*.80*.90;        // termopanel claro × marco × suciedad
const TAUi=.80*.85;           // vidrio interior (laminado o doble) × marco
let OBS=40, Ltree=.10;        // obstruccion frente/cerro en grados sobre el horizonte; luminancia del bosque / cenit
const PI=Math.PI, rnd=Math.random;
function escena(o){
  const B=[],P=[],Q=[];   // cajas opacas, paños de vidrio, planos de cielo
  const box=(x0,y0,z0,x1,y1,z1,r,e=0)=>B.push([x0,y0,z0,x1,y1,z1,r,e]);
  // muro con vanos: eje 'x' o 'y', c = centro, esp
  const muro=(eje,c,a,b,esp,z0,z1,v=[],r=R.muro)=>{ if((eje==='x'&&(c===4.48||c===3.16))||(eje==='y'&&(c===4.16||c===10.8)&&a<4.4)) z1=Math.min(z1,3.4);
    const cor=[a,b]; v.forEach(h=>{cor.push(Math.max(a,h[0]),Math.min(b,h[1]))}); cor.sort((p,q)=>p-q);
    for(let i=0;i<cor.length-1;i++){const s=cor[i],t=cor[i+1]; if(t-s<1e-6)continue; const m=(s+t)/2;
      const hs=v.filter(h=>h[0]<m&&h[1]>m).sort((p,q)=>p[2]-q[2]); let z=z0;
      const put=(za,zb)=>{ if(zb-za>1e-6) eje==='x'?box(s,c-esp/2,za,t,c+esp/2,zb,r):box(c-esp/2,s,za,c+esp/2,t,zb,r)};
      hs.forEach(h=>{put(z,h[2]);z=h[3]}); put(z,z1);}
    v.forEach(h=>{const [s,t,za,zb,tipo]=h;
      if(tipo==='v') P.push([eje==='x'?1:0,c,s,t,za,zb,TAU]);
      if(tipo==='i') P.push([eje==='x'?1:0,c,s,t,za,zb,TAUi]);
      if(tipo==='p') eje==='x'?box(s,c-.02,za,t,c+.02,zb,R.madera):box(c-.02,s,za,c+.02,t,zb,R.madera);});
  };
  const H=3.8;
  box(-.1,-.1,-.2,19.1,9.1,0,R.piso);
  // exteriores
  const hx=[]; if(o.alto) hx.push([4.62,7.02,2.60,3.34,'v'],[7.94,10.34,2.60,3.34,'v']);
  muro('x',9,-.1,19.1,.2,0,H,[[.65,3.55,.55,2.2,'v'],[.65,3.55,2.6,3.34,'v'],[4.62,7.02,.8,2.2,'v'],[7.94,10.34,.8,2.2,'v'],[11.3,13.5,.4,2.2,'v'],[13.8,16,.4,2.2,'v'],[16.3,18.5,.4,2.2,'v'],[11.3,18.5,2.6,3.34,'v'],...hx]);
  muro('x',0,-.1,19.1,.2,0,H,[[6.9,9.3,.8,2.2,'v'],[14.4,16.2,1.1,2.2,'v'],[11.3,12.5,1.1,2.2,'v']]);
  muro('y',0,-.1,9.1,.2,0,H,[[3.4,4.26,1.1,2.2,'v'],[4.77,5.47,.8,2.2,'v'],[7.97,8.67,.8,2.2,'v']]);
  muro('y',19,-.1,9.1,.2,0,H,[[6.28,8.48,.8,2.2,'v'],[6.28,8.48,2.6,3.19,'v']]);
  // tabiques
  const ab=o.abiertas?'n':'p';
  muro('y',4.16,0,9,.12,0,H,[[3.3,4.34,0,2.1,o.suiteVidrio?'i':(o.suiteAbierta?'n':'p')]]);
  muro('x',4.48,1.3,4.16,.12,0,H,[]);
  muro('x',3.16,4.16,10.8,.12,0,H,[[5.24,6.24,0,2.1,'p'],[8.6,9.5,0,2.1,o.estudioAb?'n':'p']]);
  muro('x',3.16,0,4.16,.12,0,H,[]);
  muro('x',3.16,10.8,12.72,.12,0,H,[]); muro('y',12.72,0,3.16,.12,0,H,[[1.0,2.04,0,2.1,'p']]);
  muro('y',9.76,0,3.16,.12,0,H,[]); muro('y',6.38,0,3.16,.12,0,H,[]);
  const t=o.tr||[]; // ventanas interiores [x0,x1,z0,z1]
  muro('x',4.48,4.16,10.8,.12,0,H,[[6.28,7.26,0,2.1,ab],[9.6,10.58,0,2.1,ab],...t.map(h=>[...h,'i'])]);
  muro('y',7.48,4.48,9,.12,0,H,[]); muro('y',10.8,4.48,9,.12,0,H,[]);
  const zp=o.pasInc?null:2.55;
  if(zp) muro('y',10.8,3.16,4.48,.12,2.55,H,[]);
  // muebles
  [[4.3,4.6,6.14,5.2,2.3],[7.62,4.6,9.46,5.2,2.3],[17.3,2.96,18.86,3.56,2.3],[18.24,.14,18.86,2.9,2.3]].forEach(c=>box(c[0],c[1],0,c[2],c[3],c[4],R.madera));
  [[4.26,6.1,6.26,7.5,.5],[7.58,6.1,9.58,7.5,.5],[14.9,5.2,18.1,6.1,.8],[2.1,5.82,4.1,7.62,.5]].forEach(c=>box(c[0],c[1],0,c[2],c[3],c[4],R.cama));
  // cielos [x0,x1,y0,y1,a,b,(claraboyas)]: z=a+b*y
  const inc=[2.41,.12], pl=[2.55,0];
  Q.push([10.8,19,0,9,...inc],[0,4.16,4.48,9,...inc],[0,4.16,0,4.48,...pl],[4.16,10.8,0,3.16,...pl],
    [4.16,10.8,4.48,9,...(o.dormInc?inc:pl)],[4.16,10.8,3.16,4.48,...(o.pasInc?inc:pl)]);
  // lucarna: vano en cielo del pasillo, pozo recto hasta 3.40
  const L=o.luc||[];
  L.forEach(([a,b,c,d])=>{const zb=(o.pasInc?2.7:2.55),e=.03; box(a-e,c-e,zb,a,d+e,3.4,.8);box(b,c-e,zb,b+e,d+e,3.4,.8);box(a,c-e,zb,b,c,3.4,.8);box(a,d,zb,b,d+e,3.4,.8)});
  L.forEach(l=>P.push([2,3.4,l[0],l[1],l[2],l[3],TAU]));
  return {B,P,Q,L,o,lamp:o.lamp||0};
}
function hit(S,o,d,tmax=1e9){ // -> [t,normal,refl,tau,emis]  t inf => sale
  let t=tmax,n=null,r=0,em=0;
  for(const b of S.B){ let a=1e-6,c=t,ax=-1;
    let ok=true; for(let k=0;k<3;k++){ if(Math.abs(d[k])<1e-12){ if(o[k]<b[k]||o[k]>b[k+3]){ok=false;break}continue}
      let p=(b[k]-o[k])/d[k],q=(b[k+3]-o[k])/d[k]; if(p>q){const w=p;p=q;q=w} if(p>a){a=p;ax=k} if(q<c)c=q; if(a>c){ok=false;break}}
    if(ok&&ax>=0&&a<t){t=a;n=[0,0,0];n[ax]=d[ax]>0?-1:1;r=b[6];em=b[7]}
  }
  for(const q of S.Q){ const den=d[2]-q[5]*d[1]; if(den<=0)continue; const s=(q[4]+q[5]*o[1]-o[2])/den; if(s<1e-6||s>=t)continue;
    const x=o[0]+s*d[0],y=o[1]+s*d[1]; if(x<q[0]||x>q[1]||y<q[2]||y>q[3])continue;
    if(S.L.some(l=>x>l[0]&&x<l[1]&&y>l[2]&&y<l[3]))continue;
    const m=Math.hypot(1,q[5]); t=s;n=[0,q[5]/m,-1/m];r=R.cielo; em=(S.lamp&&x>4.22&&x<10.74&&y>3.22&&y<4.42)?S.lamp:0;}
  let tau=1; for(const p of S.P){ const k=p[0]; if(Math.abs(d[k])<1e-9)continue; const s=(p[1]-o[k])/d[k]; if(s<1e-6||s>=t)continue;
    const u=k===2?o[0]+s*d[0]:o[1-k]+s*d[1-k],z=k===2?o[1]+s*d[1]:o[2]+s*d[2]; if(u>p[2]&&u<p[3]&&z>p[4]&&z<p[5]){const c=Math.abs(d[k]); tau*=p[6]*(1-Math.pow(1-c,5))}}
  return [t,n,r,tau,em];
}
const LEh=9/(7); // PI*L/Eh con L=Lz -> 9/7
function fuera(o,d,S){ // luminancia relativa: PI*L/Eh
  const alt=Math.asin(Math.max(-1,Math.min(1,d[2])))*180/PI;
  if(d[2]<=0) return .15*.5;               // suelo del claro: refl. 15 %, recibe la mitad de la luz
  return alt<OBS? LEh*Ltree : LEh*(1+2*d[2])/3;
}
function semi(n){ const u=rnd(),v=2*PI*rnd(),s=Math.sqrt(u),w=[s*Math.cos(v),s*Math.sin(v),Math.sqrt(1-u)];
  const a=Math.abs(n[0])>.9?[0,1,0]:[1,0,0]; let t=[n[1]*a[2]-n[2]*a[1],n[2]*a[0]-n[0]*a[2],n[0]*a[1]-n[1]*a[0]]; const m=Math.hypot(...t); t=t.map(q=>q/m);
  const b=[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]; return [0,1,2].map(i=>w[0]*t[i]+w[1]*b[i]+w[2]*n[i]); }
function camino(S,o,n,sol){ let w=1,L=0,dir=0,p=o;
  for(let k=0;k<25;k++){
    if(sol){ const c=n[0]*sol.d[0]+n[1]*sol.d[1]+n[2]*sol.d[2]; if(c>0){const h=hit(S,p,sol.d); if(h[0]>1e8){ L+=w*c*h[3]*sol.E; }}}
    const d=semi(n),h=hit(S,p,d); w*=h[3];
    if(h[0]>1e8){ const f=fuera(p,d,S); L+=w*f*(sol?sol.Ed:1); if(k===0)dir+=w*f; break}
    if(h[4]) L+=w*h[4]; 
    w*=h[2]; p=[0,1,2].map(i=>p[i]+h[0]*d[i]+1e-4*h[1][i]); n=h[1];
    if(k>4){const q=.8; if(rnd()>q)break; w/=q}
  } return [L,dir]; }
function zona(S,x0,x1,y0,y1,z,N,sol,nor=[0,0,1]){ let a=0,b=0,q=0; for(let i=0;i<N;i++){const r=camino(S,[x0+rnd()*(x1-x0),y0+rnd()*(y1-y0),z],nor,sol);a+=r[0];b+=r[1];q+=r[0]*r[0]} return [a/N,b/N,Math.sqrt(Math.max(0,q/N-(a/N)**2)/N)]; }
export {escena,zona,camino,hit,R}; export const set=(o,l)=>{OBS=o;Ltree=l};
