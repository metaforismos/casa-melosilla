"""Comprobaciones a mano (fórmula cerrada) contra el programa."""
from solucion import *
print('1. Paño con cruz 6, solo: 2,65 m de ancho, 2,76 de alto, Ø16, 20 kN arriba')
c = Casa(); e = c.e; A = np.pi * .016**2 / 4
n = {'B_a': (0, 0, 0), 'B_b': (2.65, 0, 0), 'T_a': (0, 0, 2.76), 'T_b': (2.65, 0, 2.76)}
e['nudos'] = {k: dict(x=v[0], y=v[1], z=v[2]) for k, v in n.items()}
e['barras'] = [dict(id='pa', tipo='pilar', perfil='100x100x4', i='B_a', j='T_a', articulada=True), dict(id='pb', tipo='pilar', perfil='100x100x4', i='B_b', j='T_b', articulada=True), dict(id='v', tipo='amarre', perfil='150x50x3', i='T_a', j='T_b'), dict(id='d1', tipo='cruz', perfil='Ø16', i='B_a', j='T_b'), dict(id='d2', tipo='cruz', perfil='Ø16', i='B_b', j='T_a')]
M = Marco(e); M.fuerza('T_b', fx=20); r = M.resolver(); L = np.hypot(2.65, 2.76); cos = 2.65 / L
d_diag = 20 / cos * L / (E * A) / cos; d_pil = 20 * 2.76 / 2.65 * 2.76 / (E * e['secciones']['100x100x4']['A']) * 2.76 / 2.65
print(f"   tirón de la barra: a mano 20/cos = {20/cos:.1f} kN · programa {r['barras']['d1']['N']:.1f}")
print(f"   desplazamiento: a mano barra {1000*d_diag:.2f} + pilar {1000*d_pil:.2f} = {1000*(d_diag+d_pil):.2f} mm · programa {1000*r['u']['T_b'][0]:.2f}")
print(f"   tirón en el pie: a mano 20·2,76/2,65 = {20*2.76/2.65:.1f} kN · programa {-r['reac']['B_a'][2]:.1f}")
print('2. Corte basal: C·P =', round(C_E * sum(w for *_, w in pesos(base())), 1), 'kN · suma de reacciones en 3_solucion: 51,6')
print('3. Lo dibujado en x con techo rígido: reparto entre las dos cruces por equilibrio y rigidez')
k6, k7 = [E * A / L * (b / L)**2 for b, L in ((2.65, np.hypot(2.65, 2.76)), (1.9, np.hypot(1.9, 3.139)))]
print(f'   k cruz 6 = {k6:.0f}, k cruz 7 = {k7:.0f} kN/m → sin giro: {51.6*k6/(k6+k7):.0f} y {51.6*k7/(k6+k7):.0f} kN de corte; en la barra {51.6*k6/(k6+k7)*3.826/2.65:.0f} y {51.6*k7/(k6+k7)*3.669/1.9:.0f} kN (admisible {T_adm("Ø16"):.0f}) · programa 44 y 40, porque los marcos y las cruces en y toman algo; sin giro se corre {1000*51.6/(k6+k7):.1f} mm')
print('4. Frente solo, seis pilares 150×100×5 de pie articulado y viga infinitamente rígida:', end=' ')
s = base()['secciones']['150x100x5']; k = 6 * 3 * E * s['Iz'] / 3.84**3; H = C_E * 40; print(f'k = 6·3EI/h³ = {k:.0f} kN/m; con la mitad del paño del frente (≈ {H:.0f} kN) se corre {1000*H/k:.0f} mm; límite {2*3.84:.1f}')
print(f"5. Pilar del frente con viento afuera del plano: w = 0,85 × 4,0 = 3,4 kN/m, M = wL²/8 = {3.4*3.84**2/8:.1f} kN·m de {FY*s['Zy']/1.67:.1f} ({100*3.4*3.84**2/8/(FY*s['Zy']/1.67):.0f} %), flecha {1000*5*3.4*3.84**4/(384*E*s['Iy']):.0f} mm = L/{3.84/(5*3.4*3.84**4/(384*E*s['Iy'])):.0f}")
print('6. Admisible de una barra roscada: 0,75·400·A/2 →', {k: round(T_adm(k), 1) for k in ('Ø16', 'Ø20', 'Ø25')}, 'kN')
