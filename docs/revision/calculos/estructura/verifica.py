"""Comprobación de la sesión: la versión recortada del revisor (cruces 1 a 5 en Ø16, 6 y 7 en Ø20) corrida en el programa común, que él no usó."""
import sys, json, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lateral')); sys.path.insert(0,'.')
from comun import *
n=json.load(open('barras_nuevas.json'))
def arma(d15,d67,extra=True,rig="ninguno"):
    e=base()
    if extra: e['nudos'].update(n['nudos_nuevos'])
    for b in e['barras']:
        if b['tipo']=='cruz': b['perfil']= d67 if b.get('pieza') in('cruz 6','cruz 7') else d15
        if extra and b.get('pieza')=='cruz 6' and b['j']=='D_15.35_0': b['j']='T_15.35_0'
    M=Marco(e,extra=n['extra'] if extra else [],sin=n['sin'] if extra else [],diafragma=rig); M.sin_masa={k for k in n['nudos_nuevos'] if k[0]=='T'}
    return M
for nom,a in {'dibujada':('Ø16','Ø16',False),'dibujada, techo rígido':("Ø16","Ø16",False,"rigido"),'lateral':('Ø20','Ø20'),'revisor':('Ø16','Ø20')}.items():
    M=arma(*a); W=a_nudos(M,pesos(base()))
    for eje in 'xy':
        peor=(0,'');uso=(0,'');tir=0
        for s in(1,-1):
            for acc in(-1,0,1):
                M.limpiar(); sismo(M,W,eje,s,acc); r=M.resolver()
                k=0 if eje=='x' else 1
                for t in M.nudos:
                    if t[0]!='T' : continue
                    d=abs(r['u'][t][k])
                    peor=max(peor,(d/M.nudos[t][2]*1000,t))
                for i,v in r['barras'].items():
                    s_=M.secc[v['perfil']]
                    if s_['tipo']=='tensor': uso=max(uso,(v['N']/(FY*s_['A']/1.67)*100,i))
        print(nom,eje,'peor deriva ‰ %.2f %s'%peor,'| cruz %.0f %% %s'%uso)
