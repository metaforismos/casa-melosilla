#!/bin/zsh
# Vuelve a correr todo y deja las salidas en sal_*.txt
cd "${0:A:h}"; PY=/opt/homebrew/bin/python3.13
$PY zapatas.py > sal_zapatas.txt   # primero: deja presiones.json para vigas.py
for s in prueba_parrilla vigas esquemas autos radier talud muro sensibilidad; do $PY $s.py > sal_$s.txt & done; wait
