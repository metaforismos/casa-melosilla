# Sol directo en la terraza (x 25,1–31; y 0–10,3) con y sin muro en x = 31. x = norte, y = oriente, z = arriba.
import json
from math import *
m=json.load(open(__file__.rsplit('/',1)[0]+'/../../../modelo/v24.json')); T=m['techoAutos']; P=T['paneles']
H=lambda x:T['alto']-T['pendiente']*(x-T['rect'][0])
px0,py0=P['desde']; px1=px0+P['filas']*P['medida'][0]+(P['filas']-1)*P['junta']; py1=py0+P['columnas']*P['medida'][1]+(P['columnas']-1)*P['junta']
A=m['alturas']; pend=-A['pendiente']; casaH=lambda y:A['techoAlto']+pend*y
def sol(n,h,lat=radians(-33.32)):
    d=radians(23.45*sin(radians(360*(284+n)/365))); w=radians(15*(h-12)); s=sin(lat)*sin(d)+cos(lat)*cos(d)*cos(w)
    return cos(lat)*sin(d)-sin(lat)*cos(d)*cos(w), -cos(d)*sin(w), s   # norte(x), este(y), arriba
def luz(x,y,z,S,muro):
    sx,sy,sz=S
    if sz<=.05: return 0
    t=(H(x)-z)/(sz+T['pendiente']*sx) # cruce con el plano del techo
    X,Y=x+sx*t,y+sy*t
    if t>0 and px0<=X<=px1 and py0<=Y<=py1: return 0
    if muro and sx>0:
        t=(30.94-x)/sx
        if t>0:
            y1=y+sy*t; z1=z+sz*t
            if muro[0]<=y1<=muro[1] and z1<=muro[2]: return 0
    for a,b,c,d in ((0,0,25,5.4),(18.4,5.4,25,10.2)):
        for i in range(1,60):
            t=i*.25; X,Y,Z=x+sx*t,y+sy*t,z+sz*t
            if a<X<c and b<Y<d and Z<casaH(Y): return 0
    return 1
G=[(25.4+i*.6,.9+j*.6) for i in range(10) for j in range(16)]; M=[(27.1+i*.4,2.6+j*.3) for i in range(8) for j in range(4)]
top=H(30.94)-T['perfil'][1]-T['borde'][1]; print('alto bajo la viga del medio',round(top,2))
for n,q in((172,'21 jun'),(80,'21 mar'),(355,'21 dic')):
    for nom,mu in(('sin muro',None),('hasta la viga',(.12,4.35,top)),('de 1,80',(.12,4.35,1.8))):
        f=lambda L,z:sum(luz(x,y,z,sol(n,h/2),mu) for x,y in L for h in range(16,37))/len(L)/2
        print(q,f'{nom:14s} terraza {f(G,0):.1f} h  mesa {f(M,.75):.1f} h')
