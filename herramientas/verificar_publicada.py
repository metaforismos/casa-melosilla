# Comprueba que lo publicado es igual a lo de esta carpeta. Espera hasta 4 minutos a que termine el despliegue.
# Uso: python3 herramientas/verificar_publicada.py
import json, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
R = Path(__file__).resolve().parent.parent
U = 'https://casa-melosilla.up.railway.app'
archivos = sorted(p.name for p in (R / 'publico').iterdir() if p.suffix in ('.js', '.css'))
modelos = sorted(p.stem for p in (R / 'modelo').glob('v*.json'))

def trae(ruta):
    try: return urllib.request.urlopen(U + ruta, timeout=15).read()
    except Exception: return b''

def distintos():
    with ThreadPoolExecutor(8) as e:
        a = [f for f, b in zip(archivos, e.map(lambda f: trae('/' + f), archivos)) if b != (R / 'publico' / f).read_bytes()]
        m = [v for v, b in zip(modelos, e.map(lambda v: trae('/api/modelo/' + v), modelos)) if not b or json.loads(b) != json.loads((R / f'modelo/{v}.json').read_text())]
    return a + m

inicio = time.time()
while (d := distintos()) and time.time() - inicio < 240: time.sleep(5)
print('igual a lo local' if not d else f'DISTINTO: {d}', f'({time.time() - inicio:.0f} s)', '·', len(archivos), 'archivos,', len(modelos), 'versiones,', len(json.loads(trae('/api/notas') or b'[]')), 'notas')
