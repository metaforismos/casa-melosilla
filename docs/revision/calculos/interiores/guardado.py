from medir import F
# (nombre, frente, fondo, alto, barra?, repisas) alto: 2,30 closets y 2,10 despensa segun geometria.js; cocina bajo cubierta 0,72 util
def ropero(fr): return round(fr*2/3,2),round(fr/3*5+fr,2)   # 2/3 colgado con 1 barra; 1/3 con 5 repisas; maletero en todo el frente
hoy=[('Vestidor',2.22,.58,2.3,'r'),('Closet dormitorio 2',1.84,.56,2.3,'r'),('Closet dormitorio 3',1.84,.56,2.3,'r'),('Closet oficina',.82,.56,2.3,'r'),('Despensa logia',1.65,.41,2.1,5),('Bajo meson cocina (sin horno ni lavavajillas)',1.50,.60,.72,2),('Isla',2.20,.95,.72,4),('Vanitorio suite',1.60,.45,.60,1),('Vanitorio bano 2',1.08,.48,.60,1)]
def tabla(L):
    V=B=S=FR=0
    for n,f,d,h,k in L:
        b,s=ropero(f) if k=='r' else (0,round(f*k,2)); v=f*d*h; V+=v;B+=b;S+=s;FR+=f if k=='r' else 0
        print(f'| {n} | {F(f)} | {F(d)} | {F(h)} | {F(v)} | {F(b)} | {F(s)} |')
    print('| TOTAL | | | |',F(V),'|',F(B),'|',F(S),'| frente de ropero',F(FR)); return V,B,S,FR
print('HOY'); a=tabla(hoy)
print('interior sin cocina ni banos:',F(sum(f*d*h for n,f,d,h,k in hoy[:5])))
need=[('Ropa de la pareja, 1,50 m de frente cada uno',3.0*.58*2.3,'in'),('Ropa de la nina, 1,20 m',1.2*.56*2.3,'in'),('Ropa de cama, toallas y temporada',1.6,'in'),('Abrigos, botas y mochilas, 1,30 m',1.3*.6*2.4,'in'),('Aspiradora, escobas, tabla y limpieza, 0,70 m',.7*.6*2.4,'in'),('Despensa de comida y bebidas',1.5,'in'),('Vajilla, ollas y aparatos',1.8,'in'),('Juguetes, juegos y manualidades',1.0,'in'),('Libros, papeles y oficina',1.0,'in'),('Maletas, Navidad y camping',1.5,'in'),('Perro: saco, correas, toallas',.25,'in'),('Banos: remedios y papel',.5,'in'),('Herramientas y jardin',2.0,'ex'),('3 bicicletas colgadas',3*1.7*.45*1.05,'ex'),('Pellet, 1 tonelada (650 kg/m3)',1/.65,'ex')]
for n,v,k in need: print('-',n,F(v),k)
I=sum(v for n,v,k in need if k=='in'); E=sum(v for n,v,k in need if k=='ex'); print('necesita interior',F(I),'exterior',F(E),'| falta interior',F(I-a[0]),'exterior',F(E))
print('servicio (temporada+entrada+aseo+maletas): necesita',F(1.6+1.3*.6*2.4+.7*.6*2.4+1.5),'hoy dibujado 0')
# criterio ingles NDSS 2015: 3,0 m2 de guardado empotrado en 4 dormitorios; closet que exceda 0,72 (doble) / 0,36 (simple) suma
nd=1.65*.41+max(0,2.22*.58-.72)+2*max(0,1.84*.56-.72)+max(0,.82*.56-.36); print('NDSS: tiene',F(nd),'de 3,00 m2 =',round(100*nd/3),'%')
new=[('Entrada',2.65,.60,2.4,'r'),('Vestidor en U: suma neta',4.88-2.22,.58,2.4,'r'),('Cajonera bajo la ventana',1.30,.45,1.0,4),('Despensa de cocina',1.30,.45,2.4,6),('Ropa blanca bano 2',1.40,.50,2.4,6),('Armario exterior',2.30,.70,2.1,4),('Entretecho junto a la tapa',3.0,1.6,.57,0)]
print('PROPUESTO'); b=tabla(new); inn=b[0]-2.3*.7*2.1; print('interior nuevo',F(inn),'-> total interior',F(a[0]+inn),'vs necesita',F(I),'| exterior',F(2.3*.7*2.1),'vs',F(E),'falta afuera',F(E-2.3*.7*2.1))
nn=nd+2.65*.6+(4.88-2.22)*.58+1.3*.45+1.4*.5; print('NDSS con propuesta',F(nn))
print('bodega jardin 2,13x1,91x1,95 =',F(2.13*1.91*1.95),' 2,01x1,21x1,90 =',F(2.01*1.21*1.9))
