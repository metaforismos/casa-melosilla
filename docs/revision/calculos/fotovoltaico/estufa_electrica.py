# Qué cambia si la pieza de Alicia y el dormitorio 3 van con estufa eléctrica en vez de aire. Correr: python3 -I estufa_electrica.py <0 a 3>
# Entre paréntesis: % de luz propia jun-ago, kWh comprados al año, ahorro y cuenta neta en miles de pesos.
import sys,io,contextlib,os
sys.dont_write_bytecode=True
__file__=os.path.join(os.path.dirname(os.path.abspath(__file__)),'seis_baterias.py')
src=open(__file__).read()
casos=[('hoy: tres aires',{}),('Alicia eléctrica, 3 con aire',{'alicia':3}),('Alicia eléctrica, 3 sin calefacción',{'alicia':3,'dormitorio 3':0}),('Alicia eléctrica, 3 eléctrica todo el invierno',{'alicia':3,'dormitorio 3':3})]
nom,f=casos[int(sys.argv.pop(1))]
s=src.replace("'calor_dormitorios.json')))","'calor_dormitorios.json')))\nfor _p,_f in %r.items(): calor[_p]=[[x*_f for x in y] for y in calor[_p]]"%f)
g={'__file__':__file__,'__name__':'x'}
with contextlib.redirect_stdout(io.StringIO()): exec(s,g)
print(nom,'| calefacción kWh/año %.0f, julio %.1f al día'%(sum(g['aire'])/6,g['ai'][6]),{(n,b):(round(100*(1-sum(r['mi'][m] for m in (5,6,7))/sum(r['ma'][m] for m in (5,6,7)))),round(r['comp']),round(r['ahorro']/1000),round((r['cuenta1']-r['saldo'])/1000)) for (n,b,res),r in g['R'].items() if res==.30 and (n,b) in ((10,'2x5'),(16,'16'))})
