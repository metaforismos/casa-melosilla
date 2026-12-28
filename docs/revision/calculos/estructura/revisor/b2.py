import io, contextlib
with contextlib.redirect_stdout(io.StringIO()): from a4 import *
EC = .5 * 4700 * math.sqrt(20) * 1e3 * .25 * .4**3 / 12
print(f'EI viga de fundación fisurada {EC:.0f} kN·m²; giro de un pie amarrado: 6EI/L (giran igual los dos) = {6*EC/5.88:.0f} y {6*EC/7:.0f} kN·m/rad')
Iv = tubo(100, 200, 4)[0]; F = .312 * 19.6
def u(b, t, ky, kx): I = tubo(b, b, t)[0]; y = marco(I, [2.73, 3.46], Iv, [5.88], F, ky); x = marco(I, [3.46, 3.46], 1943e-8, [7.0], F, kx); return 1e3 * y[0], 1e3 * x[0], max(map(abs, y[1])) * .886
print('Movimiento, mm. Centro = 0,50 F por pórtico (tope 0,002h: y 6,2, x 6,9); borde x 22,94 = 0,89 F (tope 0,003h: 9,3)')
for nm, b, t in (('150×4', 150, 4), ('150×6', 150, 6)):
    for z, ky, kx in (('pies perfectos', 1e9, 1e9), ('zapata 90 suelta, suelo 1,2', 771, 771), ('zapata 110 suelta, suelo 1,2', 1720, 1720), ('zapata 110 suelta, suelo 0,5', 717, 717), ('zapata 90 + vigas 25×40, suelo 0,5', 6 * EC / 5.88 + 321, 6 * EC / 7 + 321)):
        y, x, M = u(b, t, ky, kx); ok = .5 * y < 6.2 and .5 * x < 6.9 and .886 * y < 9.3; print(f"  {nm} {z:36s} centro y {.5*y:.1f} x {.5*x:.1f} · borde {.886*y:.1f} {'cumple' if ok else 'NO'}")
print('peso extra: 4×12,4 m... kg de 120×4 a 150×4', round(12.4 * (18 - 14.2) * 1.08), 'a 150×6', round(12.4 * (26.4 - 14.2) * 1.08)); lv = 2 * (5.88 - .9) + 2 * (7 - .9); print(f'vigas de amarre {lv:.1f} m × $39 mil = ${lv*.039:.2f} M; pesan {lv*2.5:.0f} kN → succión: 0,6×(19,4+{lv*2.5/4:.1f}) = {.6*(19.4+lv*2.5/4):.1f} contra 13,4')
