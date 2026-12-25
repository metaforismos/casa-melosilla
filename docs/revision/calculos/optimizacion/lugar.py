"""Cuánto cuesta sostener el corte de la V51 según cuánto se corra la casa hacia el frente. Usa las fórmulas y los precios de
../fondo-8m/costos.py (tabla MINVU, sin cotizar, ±30 %) con el largo de la V51. Los altos salen de terreno.mjs. Uso: python3 lugar.py"""
import contextlib, importlib.util, io, pathlib
s = importlib.util.spec_from_file_location('costos', pathlib.Path(__file__).parent.parent / 'fondo-8m' / 'costos.py')
c = importlib.util.module_from_spec(s)
with contextlib.redirect_stdout(io.StringIO()):
    s.loader.exec_module(c)
c.LARGO = 32.2  # 1 m menos que la V50
for corre, alto in ((0, 3.22), (1, 2.87), (2, 2.52), (3, 2.17), (6, 1.12)):
    r = c.costo(alto, 8.4 - corre)  # cada retorno se acorta lo mismo que se corre la casa
    print(f'{corre} m hacia el frente, alto {alto:.2f} m: hormigón ${r["ha"]/1e6:.1f} M · gaviones ${r["gv"]/1e6:.1f} M')
