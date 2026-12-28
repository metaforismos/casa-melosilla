"""Qué pasa si se corta o se afloja una cruz de muro cualquiera."""
from solucion import *
print('=== 2. Falta una cruz de muro cualquiera (se corta o se afloja)')
for k in [f'cruz {i}' for i in range(1, 8)] + NUEVAS:
    c = solucion(); c.sin.append(k); corto(c, 'sin ' + k)

