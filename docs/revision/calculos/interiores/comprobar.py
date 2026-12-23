# Comprobación independiente: lo que propone interiores contra los muros, puertas y ventanas del modelo
import json
m=json.load(open(__file__.rsplit('/',1)[0]+'/../../../../modelo/v23.json'))
rec={r['id']:r['rects'] for r in m['recintos']}
def dentro(q,rs,t=.011): return any(q[0]>=a-t and q[1]>=b-t and q[2]<=c+t and q[3]<=d+t for a,b,c,d in rs)
def choca(p,q,t=.005): return p[0]<q[2]-t and q[0]<p[2]-t and p[1]<q[3]-t and q[1]<p[3]-t
def hueco(p,q): return max(max(p[0]-q[2],q[0]-p[2],0),max(p[1]-q[3],q[1]-p[3],0))
prop={
 'bano-suite':{'tina':[.10,.10,.90,1.92],'ducha':[1.74,.10,2.54,1.30],'wc':[1.86,1.75,2.54,2.15],'vanitorios':[.10,2.0,.58,3.6],'torre':[.10,3.64,.50,4.12]},
 'bano-2':{'ducha':[12.34,4.10,13.14,5.30],'vanitorio':[10.86,1.52,11.33,2.72],'wc':[10.86,3.02,11.54,3.42],'ropa blanca':[10.86,3.90,11.36,5.30]},
 'comun':{'clóset entrada':[16.66,1.50,17.26,4.15],'despensa':[21.49,2.24,21.94,3.54]},
 'vestidor':{'fondo':[.10,4.26,2.54,4.84],'frente':[.10,6.26,2.54,6.84],'cajonera':[.10,4.90,.55,6.20]},
 'logia':{'ducha perro':[22.20,.10,23.0,.90],'mesón':[23.05,.10,24.85,.70],'torre':[24.10,.84,24.79,1.51],'cama perro':[22.10,2.22,22.85,2.95]}}
quedan={'comun':('refrigerador','meson','isla','mesa','sofa'),'logia':('congelador','despensa')}
for r,ps in prop.items():
    otros=[(q['tipo'],q['rect']) for q in m['muebles'] if q['tipo'] in quedan.get(r,()) and dentro(q['rect'],rec[r],.3)]
    for k,p in ps.items():
        if not dentro(p,rec[r]): print(r,k,'SE SALE del recinto',p,rec[r])
        for k2,p2 in list(ps.items())+otros:
            if k2!=k and choca(p,p2): print(r,k,'choca con',k2)
    print(r,'revisado; huecos mínimos:',{k:round(min([hueco(p,p2) for k2,p2 in list(ps.items())+otros if k2!=k and hueco(p,p2)>.12] or [9]),2) for k,p in ps.items()})
print('--- puertas y ventanas cercanas')
for w in m['muros']:
    for v in w['vanos']:
        if any(s in v.get('recinto','')+w['id'] for s in ('Baño','t-bano','entrada','Entrada','cocina-logia','Living','Vestidor')) and v.get('ante',0)<2.5: print(w['id'],w['de'],{k:v[k] for k in v if k in('tipo','de','a','ante','dintel','recinto','gira','bisagra','hacia','abre')})
print('paso clóset–isla',round(18.36-17.26,2),'; pasillo hall al fondo (galería) libre desde y 1,30:',1.50-1.30)
print('puerta de entrada vs clóset: puerta en patio y=5.4, hoja 1.12 → llega a y',5.3-1.12,'; clóset termina en 4.15')
