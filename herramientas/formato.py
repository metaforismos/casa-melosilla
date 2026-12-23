# Ordena un modelo: una línea por muro, vano, mueble y supuesto, para que los cambios se lean bien en git.
# Uso: python3 herramientas/formato.py modelo/vNN.json
import json, sys
from pathlib import Path
F=Path(sys.argv[1])
m=json.loads(F.read_text())
J=lambda v: json.dumps(v,ensure_ascii=False)
def una(o):
    if isinstance(o,dict): return '{ '+', '.join(f'{J(k)}: {una(x)}' for k,x in o.items())+' }'
    if isinstance(o,list): return '['+','.join(una(x) for x in o)+']'
    return J(o)
def muro(w):
    v=w.get('vanos') or []
    if not v: return '    '+una(w)
    return '    { '+', '.join(f'{J(k)}: {una(x)}' for k,x in w.items() if k!='vanos')+', "vanos": [\n'+',\n'.join('      '+una(x) for x in v)+'\n    ]}'
L=[]
for k,v in m.items():
    if isinstance(v,list) and v and isinstance(v[0],(dict,str)) and k!='cieloInclinado':
        L.append(f'  {J(k)}: [\n'+',\n'.join(muro(x) if k=='muros' else '    '+una(x) for x in v)+'\n  ]')
    else: L.append(f'  {J(k)}: {una(v)}')
t='{\n'+',\n'.join(L)+'\n}\n'
assert json.loads(t)==m; F.write_text(t); print(len(t.split('\n')),'líneas')
