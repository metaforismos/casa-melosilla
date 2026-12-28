from armado import *
MUROS = dict(n8=((5.3, 4.48), (8, 4.48), (5.3, 4.48), '75x75x4'), n9=((1.35, 4.48), (4.1, 4.48), (1.35, 4.48), '75x75x4'), n10=((9.2, 0), (9.2, 3.16), None, None),
             n11=((18, 4.97), (18, 5.94), (18, 4.97), '100x100x4'), n11b=((18, 2.06), (18, 3.16), (18, 2.06), '100x100x4'), n12=((12.7, 1.97), (12.7, 3.16), (12.7, 1.97), '75x75x4'),
             n13=((6.3, 0), (6.3, 3.16), None, None), n14=((1.8, 0), (1.8, 3.16), None, None))
def arma(techos, muros, dt='Ø16', dm='Ø16', dv=None, esp={}):
    c = Casa()
    for m in muros:
        if MUROS[m][2]: c.poste(*MUROS[m][2], MUROS[m][3])
    for t in techos: c.techo(t, *BAHIAS[t], esp.get(t, dt))
    for m in muros: c.muro(m, *MUROS[m][:2], esp.get(m, dm))
    for k in range(1, 8): c.cruz(k, esp.get(k, dv or 'Ø16'))
    c.n = len(techos) + len(muros); c.postes = sum(1 for m in muros if MUROS[m][2])
    return c
def costo(c): return (sum(c.kg.values()) + 10 * c.n) * 5500 + c.postes * 170000
def corto(c, t, **o):
    s = evalua(c, verbo=False, **o); p = s['peor']
    print(f"{t:60s} x {1000*p['x','cm'][0]:.2f}/{1000*p['x','max'][0]:.2f} {p['x','max'][1]:9s} y {1000*p['y','cm'][0]:.2f}/{1000*p['y','max'][0]:.2f} {p['y','max'][1]:9s} exc {1000*p['x','exc']:.2f}/{1000*p['y','exc']:.2f}  R {s['R'][0]:.2f} {s['R'][1]:14s} tirón {min(v[0] for v in s['up'].values()):.0f}  kg {s['kg']:.0f} ${costo(c)/1e6:.2f}M")
    return s
if __name__ == '__main__':
    todas = list(BAHIAS)
    b = ['n8', 'n9', 'n10']
    corto(arma(todas, b), 'Ø16')
    corto(arma(todas, b, dv='Ø20', dm='Ø20'), 'muros Ø20')
    corto(arma(todas, b, dv='Ø20', dm='Ø20', dt='Ø20'), 'todo Ø20')
    for x in ('n11', 'n11b', 'n12'):
        corto(arma(todas, b + [x]), 'Ø16 +' + x)
        corto(arma(todas, b + [x], dv='Ø20', dm='Ø20'), 'muros Ø20 +' + x)
        corto(arma(todas, b + [x], dv='Ø20', dm='Ø20', dt='Ø20'), 'todo Ø20 +' + x)
    corto(arma(todas, b + ['n11', 'n11b'], dv='Ø20', dm='Ø20'), 'muros Ø20 +n11+n11b')
    corto(arma(todas, b + ['n11', 'n12'], dv='Ø20', dm='Ø20'), 'muros Ø20 +n11+n12')
    corto(arma(todas, b + ['n13', 'n14', 'n11'], dv='Ø20', dm='Ø20'), 'muros Ø20 +n11+n13+n14')
    corto(arma(todas, ['n8', 'n10', 'n11'], dv='Ø20', dm='Ø20'), 'muros Ø20 sin n9')
    corto(arma(todas, ['n9', 'n10', 'n11'], dv='Ø20', dm='Ø20'), 'muros Ø20 sin n8')
