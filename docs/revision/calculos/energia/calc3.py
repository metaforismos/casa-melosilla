import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): exec(open('calc2.py').read())
r=.38/.60
frio(1)
H={'todo bajo emisivo claro':W,
 'control solar solo galería (poniente)':[(o_,h_,a,f*(r if o_=='O' else 1)) for o_,h_,a,f in W],
 'control solar galería + vidrios altos oriente':[('O',35,25.17,r),*W[1:3],('E',0,8.46+4.79,1),('E',0,7.56,r),*W[4:]],
 'control solar todo oriente y poniente':mix(W)}
for n,v in H.items(): x=dem2(con(casa,v)); print(f'{n:50s}{x:6.0f} kWh útiles  {x/3.5*277:,.0f} $')
frio(0)
def V(z,n,vent,**kw): rep(con(z,vent),n,night=vn(6),**kw)
print('verano con ventanas abiertas: máx medio enero / peor / h>26')
V(liv,'bajo emisivo claro',liv.vent); V(liv,'solo altos con control solar',[*liv.vent[:2],('E',0,8.46,1),('E',0,4.54,r),*liv.vent[3:]]); V(liv,'todo oriente control solar',mix(liv.vent)); V(liv,'claro + persiana ext. abajo, altos control solar',[*liv.vent[:2],('E',0,8.46,.25),('E',0,4.54,r),*liv.vent[3:]])
V(dor,'bajo emisivo claro',dor.vent); V(dor,'solo alto con control solar',[dor.vent[0],('E',0,4.79,1),('E',0,3.02,r),dor.vent[2]]); V(dor,'todo oriente control solar',mix(dor.vent))
V(d2,'bajo emisivo claro',d2.vent); V(d2,'control solar',mix(d2.vent))
for z in (pas(14),pas(35)): V(z,'galería '+('sin árboles' if z.vent[0][1]==14 else 'con bosque')+': claro',z.vent); V(z,'  solo poniente control solar',[(o_,h_,a,f*(r if o_=='O' else 1)) for o_,h_,a,f in z.vent])
# frío que pediría aire acondicionado: no se calcula
