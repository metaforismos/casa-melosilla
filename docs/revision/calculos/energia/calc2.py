exec(open('base_calc.py').read())
print('\n================ PARTE 2: caso recomendado ================')
# vidrio recomendado: bajo emisivo g 0,60 al norte y sur; control solar bajo emisivo g 0,38 al oriente y poniente
def mix(v,r=.38/.60): return [(o_,hz,a,f*(r if o_ in 'EO' else 1)) for o_,hz,a,f in v]
import copy
def con(z,v): c=copy.copy(z); c.vent=v; return c
Te0=Te[:]
def frio(dt):
    for i in range(N): Te[i]=Te0[i]-dt
casaR,e1R,e2R=con(casa,mix(W)),con(e1,mix(We1)),con(e2,mix(We2)); Uf2=Upiso(76.7,Pe2,.05/.038)
R=dict(Um=UMr,Ut=UTr,Uw=1.85,g=.60)
res={}
for dt in (0,1):
    frio(dt); print(f'clima ERA5 {-dt} °C')
    for z,uf in ((casaR,Uf1),(e1R,Uf1e),(e2R,Uf2)):
        _,Q=sim(z,Uf=uf,**R); m=mens(Q); res[(z.n,dt)]=m; print('  ',z.n,round(sum(m)),'kWh/año',round(sum(m)/z.Ap),'kWh/m2',[round(x) for x in m])
def dem2(z=casaR,**kw):
    a=dict(R,Uf=Uf1); a.update(kw); return sum(mens(sim(z,**a)[1]))
b=dem2(); print('sensibilidad casa completa (clima -1 °C), base',round(b))
sin1=con(casaR,mix([('O',35,25.17-8.42,1)]+W[1:]))
sin1.muro=casa.muro+8.42
for n,z,kw in [('sin lana en muros (SIP 114 solo)',casaR,dict(Um=UM['SIP 114 + YC'])),('radier sin aislar',casaR,dict(Uf=Uf0)),('DVH corriente en todo',casa,dict(Uw=2.55,g=.75)),
   ('DVH bajo emisivo en todo',casa,{}),('aluminio corriente + DVH (U 3,4)',casa,dict(Uw=3.4,g=.75)),('mínimo de norma, DVH corriente',casa,dict(Um=.8,Ut=.47,Uf=Uf0,Uw=2.8,g=.75)),
   ('fugas de aire 0,7 renov/h',casaR,dict(ach=.7)),('19/16 °C',casaR,dict(setd=19,setn=16)),('21/19 °C',casaR,dict(setd=21,setn=19)),('galería con 3 ventanas en vez de 5',sin1,{})]:
    x=dem2(z,**kw); print(f'   {n:42s}{x:7.0f}  ({x-b:+.0f} kWh útiles; {(x-b)/3.5*277:+,.0f} $/año con bomba de calor)')
print('PÉRDIDA A 0 °C, caso recomendado')
for z,uf in ((casaR,Uf1),(e1R,Uf1e),(e2R,Uf2)):
    r,t=pot(z,UMr,UTr,uf,1.85,.5); print('  ',z.n,{a:round(b_,2) for a,b_ in r.items()},round(t,1),'kW')
r,t=pot(casa,UMr,UTr,Uf1,2.55,.5); print('   casa con DVH corriente',round(t,1)); r,t=pot(casa,.8,.47,Uf0,2.8,.7); print('   mínimo norma',round(t,1))
frio(0)
# ---------- verano ----------
print('\nVERANO, sin aire acondicionado, clima ERA5: máx. medio enero / día peor de 5 años / horas al año sobre 26 °C')
liv=Z('Living-comedor-cocina',63.03,12.96+12.64+10+5.0,63.03*1.05,20,[('N',0,3.96,.6),('N',0,6.09,.9),('E',0,8.46+4.54,1),('S',0,4.86,1),('O',14,1.34,1)],2.46,63.03*3.3)
dor=Z('Dormitorio principal',17.36+6.3,9.33+18+20,23.7*1.05,14,[('N',0,1.68,1),('E',0,7.81,1),('S',0,.95,1)],0,17.36*3.8+6.3*2.55)
d2=Z('Dormitorio 2 o 3',12.34,3.3*3.1-3.36,12.34*1.05,3.3,[('E',0,3.36,.85)],0,12.34*2.55)
def pas(hz): # pasillo más dormitorios 2, 3, baño y oficina con puertas abiertas
    return Z('Galería + dormitorios',16.8+12.34*2+8.85+12.73,14*2.71-21.04+34.56,63.06*1.05,28,[('O',hz,21.04,1),('E',0,10.66,.85)],0,63.06*2.55)
def vn(n): return lambda h,te,ti,m:(n if (ti>22 and te<ti-1 and m in(10,11,12,1,2,3,4)) else 0)
def rep(z,n,**kw):
    a=dict(Um=UMr,Ut=UTr,Uf=Uf1,heat=True,ret=True,Uw=1.85,g=.60); a.update(kw); T_,_=sim(z,**a)
    dd=defaultdict(list)
    for t,x in zip(d['time'],T_): dd[t[:10]].append(x)
    j=[max(v) for k_,v in dd.items() if k_[5:7]=='01']; mx=max(max(v) for v in dd.values()); hh=sum(x>26 for x in T_)/5
    print(f'  {z.n:24s}{n:56s}{sum(j)/len(j):5.1f} /{mx:5.1f} /{hh:6.0f} h')
for z in (liv,dor,d2,pas(14),pas(35)):
    v=6 if z.n[0]!='D' else 6
    nm=z.n+(' s/árboles' if z.vent[0][1]==14 else ' bosque' if z.vent[0][1]==35 else ''); z.n=nm[:24]; zR=con(z,mix(z.vent))
    rep(z,'DVH corriente, cerrado',Uw=2.55,g=.75); rep(z,'DVH corriente, ventanas abiertas (6 renov/h)',Uw=2.55,g=.75,night=vn(6))
    rep(zR,'control solar oriente y poniente, cerrado'); rep(zR,'control solar + abiertas',night=vn(6))
    rep(zR,'control solar + abiertas + persiana exterior oriente',night=vn(6),sh=(('E',),.25))
    if z.vent[0][0]=='O': rep(zR,'control solar + abiertas + persiana ext. or. y pon.',night=vn(6),sh=(('E','O'),.25))
print('horas al año con aire exterior > 26 °C',round(sum(x>26 for x in Te)/5))
for n,vs in (('living',liv.vent),('dormitorio principal',dor.vent),('galería sin árboles',[('O',14,21.04,1)]),('galería con bosque',[('O',35,21.04,1)])):
    a1=sum(a*.75*.75*.9*f*kwhm2((o_,hz),1) for o_,hz,a,f in vs); a2=sum(a*.75*.60*.9*f*kwhm2((o_,hz),1) for o_,hz,a,f in mix(vs)); print(f'  sol que entra por día en enero, {n}: DVH corriente {a1:.0f} kWh; recomendado {a2:.0f} kWh')
# ---------- ventilación ----------
print('\nVENTILACIÓN')
g_=9.81
ser=lambda *a:1/math.sqrt(sum(1/x**2 for x in a)); wind=lambda A_,V,dc=.3:.6*A_*V*math.sqrt(dc); stack=lambda A_,H,dT:.6*A_*math.sqrt(2*g_*H*dT/295); uno=lambda A_,H,dT:.6*A_/3*math.sqrt(g_*H*dT/295)
vd=12.34*2.55; vl=208; vp=17.36*3.8
print(' D2/D3 puerta abierta, viento 1,7 m/s: %.0f renov/h'%(3600*wind(ser(1.68,2.06,4.2),1.7)/vd))
print(' D2/D3 puerta cerrada con rebaje de 2 cm, cruce: %.1f renov/h'%(3600*wind(ser(1.68,.0196,4.2),1.7)/vd))
print(' D2/D3 puerta cerrada, una hoja entera abierta, sin viento, 5 °C dif: %.0f renov/h; abierta 15 cm: %.0f'%(3600*uno(1.68,1.4,5)/vd,3600*uno(.21,1.4,5)/vd))
print(' D2/D3 banderola 0,90x0,30, viento 1,7: %.0f'%(3600*wind(ser(1.68,.27,4.2),1.7)/vd))
hoja=lambda w,h,a:a*w+a*h   # proyectante abierta a cm
A2=2*hoja(1.26,.9,.25); A1=hoja(1.26,.9,.25)
print(' Living de noche, baja sur 2,43 m2 + 2 altas (%.2f m2), 5 °C: %.1f renov/h; con 1 alta %.1f; todo bajo sin altas %.1f'%(A2,3600*stack(ser(2.43,A2),1.75,5)/vl,3600*stack(ser(2.43,A1),1.75,5)/vl,3600*uno(2.43,1.8,5)/vl))
print(' Living de día, correderas a la terraza + ventana sur, viento 1,7: %.0f'%(3600*wind(ser(1.98+2.42,2.43),1.7)/vl))
Ap_=2*hoja(.6,1.4,.25)*.8; print(' Dormitorio principal, proyectantes %.2f m2 + 1 alta %.2f, 5 °C: %.1f; hoja frente entera %.1f'%(Ap_,hoja(.97,1.04,.25),3600*stack(ser(Ap_,hoja(.97,1.04,.25)),1.6,5)/vp,3600*uno(.97*1.65,1.65,5)/vp))
print(' Oficina hoja entera %.0f'%(3600*uno(1.15*1.4,1.4,5)/(12.73*2.55)))
for n,a_,ap in (('D2 y D3',1.68,12.34),('Oficina',1.61,12.73),('Dorm. principal',.97*1.65+Ap_+hoja(.97,1.04,.25),17.36),('Living-comedor-cocina',1.98+2.42+2.43+A2+hoja(1.22,1.1,.25),63.03),('Galería',4.2,16.8),('Baño suite',hoja(1.05,.7,.25),9.86),('Baño 2',hoja(1.2,.6,.25),8.85),('Logia',.66,9.77)): print(f'  área que se abre {n}: {a_:.2f} m2 = {100*a_/ap:.0f} % del piso')
# ---------- norma ventanas ----------
print('\nNORMA VENTANAS zona C'); 
for n,v,m_,l in (('Poniente',25.17,67.75,(62,52,35)),('Oriente',13.01+10.66+7.80,25.96+47.68+17.13,(62,52,35)),('Norte',10.05+1.68,33.88+22.31,(83,75,40)),('Sur',4.86+1.63,17.50+38.69,(49,38,15))): print(f'  {n}: {v:.2f}/{m_:.2f} = {100*v/m_:.0f} %  máx {l[0]} % con U<=3,6; {l[1]} % con U<=4,4; {l[2]} % vidrio simple')
# ---------- energía y plata ----------
ELEC=38.243+127.506+26.732+82.793+.911
print(f'\nElectricidad Casablanca BT1A dic-2026: {ELEC:.1f} $/kWh con IVA (<=350 kWh/mes); +2,17 entre 500 y 1.000')
P={'bomba de calor split (3,5)':277/3.5,'pellet':4990/15/(4.9*.88),'gas licuado 45 kg $101.000':101000/45/(12.9*.85),'leña $65.000/m3 trozado':65000/(.7*450*4.0*.70),'resistencia eléctrica':277,'BC + piso radiante (4,0; +10 % pérdidas)':277*1.1/4}
print({a:round(b_) for a,b_ in P.items()},'$/kWh útil')
E1=res[('etapa 1 alt (cuerpo dormitorios)',1)]; E1b=res[('etapa 1 (cuerpo del living)',1)]; FC=res[('casa',1)]
print('útil etapa 1:',round(sum(E1b)),'a',round(sum(E1)),' final',round(sum(FC)))
for n,q in (('etapa 1',sum(E1)),('final',sum(FC))): print(n,{a:f'{q*b_:,.0f}' for a,b_ in P.items()})
Tm=[17.4,18,16.8,14.2,11.7,10.7,9.5,10.5,11.3,13.2,14.8,16.8]; Tav=sum(Tm)/12; dm=[31,28,31,30,31,30,31,31,30,31,30,31]
Tr=[Tav+.6*(Tm[(i-1)%12]-Tav) for i in range(12)]
acs=lambda lts,cop,tina,perd=1.0:[dm[i]*(lts*1.163*(45-Tr[i])/1000+tina*1.163*(40-Tr[i])/1000/7+perd)/cop for i in range(12)]
util1=acs(150,1,0,0); utilF=acs(150,1,2*170,0)
print('agua caliente útil/año: etapa 1 %.0f, final con 2 tinas/semana de 170 l %.0f'%(sum(util1),sum(utilF)))
el=lambda q,f=.9:[f*x/3.5+(1-f)*x for x in q]
fmt=lambda v:[round(x) for x in v]+[round(sum(v))]
tab={'E1 calefacción':el(E1),'E1 agua con termo bomba de calor':acs(150,3,0),'Final calefacción':el(FC),'Final agua':acs(150,3,2*170)}
for a,v in tab.items(): print(f'  {a:36s}',fmt(v),f'{sum(v)*277:,.0f} $')
gas=sum(util1)/(12.9*.85); print('calefont etapa 1: %.0f kg/año = $%s; termo eléctrico %.0f kWh = $%s'%(gas,f'{gas*101000/45:,.0f}',sum(acs(150,1,0)),f'{sum(acs(150,1,0))*277:,.0f}'))
json.dump({a:fmt(v) for a,v in tab.items()},open('kwh_mes.json','w'),ensure_ascii=False)
