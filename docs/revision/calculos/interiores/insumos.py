# E=easy.cl, S=sodimac.cl, precios leidos 23-dic-2026; X=estimado por mi; C=cronoshare/2x3
import math
c=math.ceil
CL=350000 # closet a medida por metro, CLP (rango publicado 280.000-450.000)
adh=lambda m2:c(m2*1.1/5)*13990+c(m2*1.1/15)*7450  # adhesivo SikaCeram 100 (5 m2/saco, X) + frague (15 m2/bolsa, X)
P={'dia1':{
'Baño 2 (completo)':[('Shower door 120x80 con receptáculo Joytek Style',204990,'E'),('Columna de ducha con monomando',79990,'E'),('WC one piece Lisboa',79990,'E'),('Vanitorio 120x47 dos lavamanos Christa',199990,'E'),('2 monomandos lavamanos',2*15990,'E'),('Espejo 100x80',29990,'E'),('Extractor con sensor de humedad',32990,'E'),('Porcelanato 60x60 piso, 9,7 m2',c(8.85*1.1/1.44)*18706,'E'),('Cerámica 30x60 muro ducha y lavamanos, 5,5 m2',c(5.5/1.62)*10990,'E'),('Membrana, adhesivo y fragüe',28990+adh(13.9),'E')],
'Baño suite (solo cañerías, puerta cerrada)':[],
'Cocina':[('Base lavaplatos 120',149990,'E'),('Base 80, 2 puertas',85990,'E'),('Cubierta postformada 240x62',164990,'S'),('Lavaplatos doble 78x43',76990,'E'),('Monomando extraíble',45990,'E'),('Cocina a gas 4 platos con horno, sin empotrar',189990,'E'),('Campana de pared 60',64990,'E'),('Mesón inox 180x80 con patas, hace de isla',219990,'E'),('Despensa 2 puertas',94990,'S'),('Cerámica salpicadero 2 m2 y pega',2*10990+13990,'E')],
'Logia':[('Receptáculo 80x80 para perro y botas',63990,'E'),('Monomando ducha + ducha teléfono',29990+7990,'E'),('Mueble con lavarropa 80x55',74990,'E'),('Monomando',14990,'E'),('Porcelanato 60x60 piso, 10,7 m2',c(9.77*1.1/1.44)*18706,'E'),('Cerámica muro 4 m2, pega y fragüe',3*10990+adh(13.8),'E'),('Repisas melamina, 2 planchas',2*48990,'E')],
'Clósets (barra y repisas, con cortina)':[('6 planchas melamina 18 mm (dorm. principal, niña y entrada)',6*48990,'E'),('3 barras de 3 m',3*7990,'E'),('Tornillos, soportes y cortinas',90000,'X')],
'Bodega afuera':[('Bodega metálica 213x191x195',349990,'S')],
'Piso y pintura':[('Sellador incoloro sobre radier afinado 149 m2, 2 manos',2*199990,'S'),('Látex antihongos 489 m2, 2 manos, 7 tinetas',7*37962,'S')]},
'final':{
'Baño 2 (se agrega)':[('Clóset de ropa blanca 1,40 m',1.4*CL,'C')],
'Baño suite':[('Tina Norglas Logic 170x70x42',259990,'E'),('Desagüe y rebalse',10990,'S'),('Base y faldón de fibrocemento',60000,'X'),('Monomando tina con ducha teléfono',45990,'E'),('Shower door 120x80 con receptáculo',204990,'E'),('Columna de ducha con monomando',79990,'E'),('WC one piece Helios',134990,'E'),('2 vanitorios de 80 Emilia',2*119990,'E'),('2 monomandos',2*15990,'E'),('2 espejos antiempañantes',2*39990,'E'),('Extractor con sensor',32990,'E'),('Barra de apoyo 60 cm',12990,'E'),('Porcelanato 60x60 piso, 10,8 m2',c(9.86*1.1/1.44)*18706,'E'),('Cerámica muro 13,4 m2',c(13.4/1.62)*10990,'E'),('Membrana, adhesivo y fragüe',2*28990+adh(22.1),'E'),('Torre de toallas 0,50 m',.5*CL,'C')],
'Cocina':[('Muebles a medida: 2,84 m + isla por dos lados + despensa, 8,3 m',8.3*CL,'C'),('Cubierta de cuarzo 3,9 m2, con cortes e instalación',3.9*130000/.6*1.3,'X'),('Encimera',299990,'E'),('Horno 80 l',389990,'E'),('Campana',229990,'E'),('Lavavajillas 14 cubiertos',299990,'E'),('Lavaplatos bajo cubierta',249990,'S')],
'Logia (se agrega)':[('Mesón y muebles a medida 1,80 m',1.8*CL,'C'),('Puertas y altura de la despensa 1,65 m',1.65*CL*.6,'X')],
'Clósets':[('Entrada 2,65 m',2.65*CL,'C'),('Vestidor en U 4,88 m + cajonera',(4.88+1.3*.6)*CL,'C'),('Dormitorios 2 y 3 y oficina 4,50 m',4.5*CL,'C')],
'Piso y pintura':[('Porcelanato símil madera 20x120, 149 m2 a 18.990',148.66*1.1*18990,'E'),('Adhesivo y fragüe',adh(148.66),'E'),('Guardapolvo PVC 135 m',c(134.9*1.05/2)*9490,'E'),('Esmalte al agua satinado muros 392 m2, 23 galones',23*33490,'E')]}}
f=lambda v:f'{round(v):,}'.replace(',','.')
for k,d in P.items():
    T=0; print('\n#####',k)
    for r,l in d.items():
        s=sum(x[1] for x in l); T+=s; print('\n*',r,'→',f(s))
        for n,v,q in l: print('   ',n,f(v),q)
    print('TOTAL',k,f(T))
