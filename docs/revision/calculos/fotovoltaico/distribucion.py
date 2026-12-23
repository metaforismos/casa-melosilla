"""Cabida real de paneles, bateria y revisiones. Usa solar.py y el modelo v23 (solo lectura)."""
import json, math
import solar as s
M=json.load(open(__file__.rsplit('/',1)[0]+'/../../../../modelo/v23.json'))
L,A,J=s.PANEL['largo'],s.PANEL['ancho'],0.02
def ext(n,a): return n*a+(n-1)*J
def n(largo,a,borde): return int((largo-2*borde+J+1e-9)//(a+J))
sim={'autos':s.simula(5,0,3.0,2.45,'arboles'),'terraza':s.simula(5,0,3.6,2.75,'arboles'),
     'casa living':s.simula(12,-90,6.0,3.75,'arboles'),'casa centro':s.simula(12,-90,2.7,3.35,'arboles'),'casa suite':s.simula(12,-90,6,3.75,'arboles')}
def linea(nom,cant,z,f=1):
    k=sim[z]['anual']*s.PANEL['w']/1000*f; print(f'{nom:46} {cant:3} paneles {cant*s.PANEL["w"]/1000:5.2f} kW {cant*k:7.0f} kWh/año ({k:.0f} c/u)')
print('AUTOS 6x6')
for (l,a,w) in ((2.278,1.134,585),(2.382,1.134,620),(1.722,1.134,440)):
    fx,cy=n(6,l,.10),n(6,a,.10); print(f'  {l}x{a} {w} W: {fx}x{cy}={fx*cy}  ocupa {ext(fx,l):.2f}x{ext(cy,a):.2f}  pasillo libre {6-ext(fx,l)-.125:.2f} m  {fx*cy*w/1000:.2f} kW')
# maximo teorico sin pasillo: 2x5 + franja girada
resto=6-ext(2,L)-J; print('  sin pasillo, franja girada:',resto>=A, '+',n(6,L,0),'-> 12 paneles, margen total',round(resto-A,2))
linea('autos, 2x5 con pasillo',10,'autos'); linea('autos + 1 m de terraza, 3x5',15,'autos')
# coordenadas
y0=(6-ext(5,A))/2; x1=37-0.125; d10=x1-ext(2,L); d15=x1-ext(3,L)
print('  desde 10:',round(d10,3),round(y0,3),'hasta',round(d10+ext(2,L),3),round(y0+ext(5,A),3)); print('  desde 15:',round(d15,3),round(y0,3))
q=M['quincho']['ducto']; bx=q['en'][0]+q['lado']/2
print('  distancia horizontal ducto-panel: 10 ->',round(d10-bx,2),' 15 ->',round(d15-bx,2),'; fin mesa',27+3)
print('TERRAZA: y util', 6-1.2-.1-.1, 'filas de largo en y:',n(6-1.2,L,.10),'columnas:',n(5.9,A,.07),'con pasillo de 0,6:',n(5.9-.6,A,.07))
linea('terraza bajo vidrio, 2x4 con pasillo',8,'terraza',0.96)
print('CASA (borde 0,30; pasillo 0,60)')
liv=(n(6.6,A,.3), 3 if ext(2,L)+.6+L<=10.2-.6 else 2); cen=(n(12.2-.6,A,.3), n(5.4,L,.3)); sui=(n(4.2,A,.3), 3 if ext(2,L)+.6+L<=11.4-.6 else 2)
for nom,(c,f),z in (('living-comedor',liv,'casa living'),('centro',cen,'casa centro'),('suite',sui,'casa suite')): linea('casa '+nom+f' {f}x{c}',c*f,z)
print('casa total',liv[0]*liv[1]+cen[0]*cen[1]+sui[0]*sui[1])
print('PESO panel kg/m2',s.PANEL['kg']/(L*A),' vidrio-vidrio',33/(2.382*1.134), ' + rieles 2-3; total 10:',10*s.PANEL['kg']+45,' 15:',15*s.PANEL['kg']+70, ' vidrio 5+5 laminado', 25)
for V in (30,35,40): print(' viento V',V,'m/s q=',round(0.613*0.85*V*V/9.81),'kg/m2; succion neta con C=-1,2:',round(1.2*0.613*0.85*V*V/9.81))
print('arbol al norte: distancia libre =', [(H,round((H-2.3)/math.tan(math.radians(90-33.32-23.44)),1)) for H in (6,8,10,12)])
# bateria
def bat(caso,npan,kwhu,tar):
    pf=sim['autos']['perfil']; kw=npan*s.PANEL['w']/1000; mov=0
    for i in range(12):
        Lh=[sum(s.CASOS[caso]['u'][u][i]/s.DIAS[i]*s.PER[u][h] for u in s.CASOS[caso]['u']) for h in range(24)]
        for f,w in ((1.22,.5),(1.0,.3),(0.45,.2)):
            ex=sum(max(0,pf[i][h]*kw*f-Lh[h]) for h in range(24)); df=sum(max(0,Lh[h]-pf[i][h]*kw*f) for h in range(24))
            mov+=w*min(kwhu,ex,df/0.9)*s.DIAS[i]
    return mov, mov*(0.9*tar['compra']-tar['venta'])
for c in 'abc':
    for k,p in ((4.5,1.9e6),(9,2.8e6)):
        m,v=bat(c,10,k,s.TARIFA); m2,v2=bat(c,10,k,s.TARIFA27); print(f'bateria {k} kWh utiles caso {c}: mueve {m:.0f} kWh/año, ahorra {v/1e3:.0f}k (2027 {v2/1e3:.0f}k), se paga en {p/v:.1f} ({p/v2:.1f}) años')
print('\nMES A MES, 10 paneles'); pm=[x*5.85 for x in sim['autos']['mes']]
print('sol  ',[round(x) for x in pm],round(sum(pm)))
for c in 'abc': print(c,[round(x) for x in s.CASOS[c]['t']],round(sum(s.CASOS[c]['t'])))
print('por panel sin sombra',[round(x*.585) for x in s.simula(5,0,3,2.45,'sin')['mes']]); print('por panel con sombra',[round(x*.585) for x in sim['autos']['mes']])
for d in (-100,100):   # sensibilidad consumo
    for c in 'bc':
        u=dict(s.CASOS[c]['u']); u['base']=[x+d for x in u['base']]; s.CASOS['x']=dict(n='',u=u,t=s.suma(*u.values())); b=s.balance('x',sim['autos']['perfil'],5.85,s.TARIFA); b0=s.balance(c,sim['autos']['perfil'],5.85,s.TARIFA)
        print(c,d,'ahorro',round(b['ahorro']/1e3),'vs',round(b0['ahorro']/1e3),'cuenta',round(b['cuenta1']/1e3),'vs',round(b0['cuenta1']/1e3))
