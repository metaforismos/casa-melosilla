"""Solo lectura: saca del modelo v50.json las medidas en el sentido del fondo (eje y)
y calcula qué queda en cada recinto al quitar 1 m de fondo repartido entre bandas.
Uso: python3 -I medidas.py /ruta/v50.json
"""
import json
import sys

m = json.load(open(sys.argv[1]))
R = {r["id"]: r for r in m["recintos"]}
MU = m["muebles"]


def mueble(tipo, dentro):
    """muebles de un tipo cuyo centro cae dentro del rect [x0,y0,x1,y1]"""
    out = []
    for q in MU:
        if q["tipo"] != tipo:
            continue
        x0, y0, x1, y1 = q["rect"]
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        if dentro[0] <= cx <= dentro[2] and dentro[1] <= cy <= dentro[3]:
            out.append(q)
    return out


def dim(q):
    x0, y0, x1, y1 = q["rect"]
    return round(x1 - x0, 3), round(y1 - y0, 3)


def r(x):
    return round(x, 2)


print("== Bandas V50 (interior) ==")
cerro = R["bano-2"]["rects"][0]
pas = R["pasillo"]["rects"][0]
fr = R["dorm-2"]["rects"][0]
print("cerro", r(cerro[3] - cerro[1]), "pasillo", r(pas[3] - pas[1]), "frente", r(fr[3] - fr[1]))
com = R["comun"]["rects"]
area = sum((a[2] - a[0]) * (a[3] - a[1]) for a in com)
print("comun rects", com, "area", r(area))

print("\n== Medidas reales de muebles (ancho x, fondo y) ==")
for rid in ["bano-suite", "vestidor", "bano-2", "estudio", "logia", "visitas", "dorm-1", "dorm-2", "dorm-3", "comun"]:
    print("--", R[rid]["nombre"])
    for rect in R[rid]["rects"]:
        for q in MU:
            x0, y0, x1, y1 = q["rect"]
            cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
            if rect[0] - 0.05 <= cx <= rect[2] + 0.05 and rect[1] - 0.05 <= cy <= rect[3] + 0.05:
                print("   %-12s x %.2f × y %.2f   y:[%.2f–%.2f] x:[%.2f–%.2f] %s" % (
                    q["tipo"], x1 - x0, y1 - y0, y0, y1, x0, x1, q.get("nombre", "")))

# ---------- apilados en y (de cerro a frente) ----------
bs = R["bano-suite"]["rects"][0]
tina = mueble("tina", bs)[0]["rect"]
wc = mueble("wc", bs)[0]["rect"]
van = mueble("vanitorio", bs)[0]["rect"]
print("\n== Baño suite, muro del costado ==")
print("tina fondo", r(tina[3] - tina[1]), "| eje WC a tina", r((wc[1] + wc[3]) / 2 - tina[3]),
      "| eje WC a vanitorio", r(van[1] - (wc[1] + wc[3]) / 2), "| vanitorio", r(van[3] - van[1]),
      "| resto al muro", r(bs[3] - van[3]), "| arranque", r(tina[1] - bs[1]))
fijo_bs = (tina[1] - bs[1]) + (tina[3] - tina[1]) + ((wc[1] + wc[3]) / 2 - tina[3]) + (van[1] - (wc[1] + wc[3]) / 2) + (bs[3] - van[3])

b2 = R["bano-2"]["rects"][0]
du = mueble("ducha", b2)[0]["rect"]
wc2 = mueble("wc", b2)[0]["rect"]
van2 = mueble("vanitorio", b2)[0]["rect"]
print("== Baño 2 ==")
print("ducha fondo", r(du[3] - du[1]), "| eje WC a ducha", r((wc2[1] + wc2[3]) / 2 - du[3]),
      "| eje WC a vanitorio", r(van2[1] - (wc2[1] + wc2[3]) / 2), "| vanitorio", r(van2[3] - van2[1]),
      "| resto", r(b2[3] - van2[3]))
fijo_b2 = (du[1] - b2[1]) + (du[3] - du[1]) + ((wc2[1] + wc2[3]) / 2 - du[3]) + (van2[1] - (wc2[1] + wc2[3]) / 2) + (b2[3] - van2[3])

es = R["estudio"]["rects"][0]
esc = mueble("escritorio", es)[0]["rect"]
div = mueble("divan", es)[0]["rect"]
print("== Estudio ==")
print("escritorio fondo", r(esc[3] - esc[1]), "| libre", r(div[1] - esc[3]), "| cama", r(div[3] - div[1]))

lg = R["logia"]["rects"]
mes = [q for q in MU if q["tipo"] == "meson" and q.get("pellet")][0]["rect"]
vis = R["visitas"]["rects"][0]
lav = mueble("lavadora", [9.8, 2, 11.2, 3.2])[0]["rect"]
print("== Logia ==")
print("mesón fondo", r(mes[3] - mes[1]), "| paso frente al mesón", r(lg[0][3] - mes[3]),
      "| tabique", r(vis[1] - lg[0][3]), "| visitas fondo", r(vis[3] - vis[1]),
      "| lavadora fondo", r(lav[3] - lav[1]), "| libre frente a lavadora", r(lav[1] - lg[0][1]))
pl = [w for w in m["muros"] if w["id"] == "t-logia-cocina"][0]["vanos"][0]
print("puerta cocina-logia vano", r(pl["a"] - pl["de"]), "y", pl["de"], pl["a"],
      "| a mesón", r(pl["de"] - mes[3]), "| a tabique visitas", r(lg[0][3] - pl["a"]))

d1 = R["dorm-1"]["rects"][0]
cama = mueble("cama", d1)[0]["rect"]
vels = sorted(mueble("velador", d1), key=lambda q: q["rect"][1])
print("== Dormitorio principal ==")
print("velador-muro", r(vels[0]["rect"][1] - d1[1]), "| velador", r(vels[0]["rect"][3] - vels[0]["rect"][1]),
      "| cama (y)", r(cama[3] - cama[1]), "| velador-muro", r(d1[3] - vels[1]["rect"][3]))
conj = vels[1]["rect"][3] - vels[0]["rect"][1]
print("conjunto cama + veladores", r(conj), "| lado libre de cama", r(cama[1] - d1[1]))
cost = [w for w in m["muros"] if w["id"] == "costado"][0]["vanos"]
v1, v2 = cost[1], cost[2]
tv = mueble("tv", d1)[0]["rect"]
print("ventanas costado", v1["de"], v1["a"], v2["de"], v2["a"], "| entre ellas", r(v2["de"] - v1["a"]),
      "| margen a esquinas", r(v1["de"] - d1[1]), r(d1[3] - v2["a"]), "| TV", r(tv[3] - tv[1]))

d2 = R["dorm-2"]["rects"][0]
clo = mueble("closet", d2)[0]["rect"]
cam2 = mueble("cama", d2)[0]["rect"]
alf = mueble("alfombra", d2)[0]["rect"]
jug = mueble("juguetero", d2)[0]["rect"]
escA = mueble("escritorio", d2)[0]["rect"]
print("== Alicia ==")
print("clóset", r(clo[3] - clo[1]), "| paso", r(cam2[1] - clo[3]), "| cama", r(cam2[3] - cam2[1]),
      "| a ventana", r(d2[3] - cam2[3]), "| alfombra", r(alf[3] - alf[1]),
      "| juguetero", r(jug[3] - jug[1]), "| escritorio", r(escA[3] - escA[1]))
d3 = R["dorm-3"]["rects"][0]
clo3 = mueble("closet", d3)[0]["rect"]
cam3 = mueble("cama", d3)[0]["rect"]
print("== Dorm 3 ==")
print("clóset", r(clo3[3] - clo3[1]), "| paso", r(cam3[1] - clo3[3]), "| cama", r(cam3[3] - cam3[1]),
      "| a ventana", r(d3[3] - cam3[3]), "| a los pies", r(d3[2] - cam3[2]))

# comun
mc = [q for q in MU if q["tipo"] == "meson" and q["rect"][2] - q["rect"][0] > 5][0]["rect"]
isla = [q for q in MU if q["tipo"] == "isla"][0]["rect"]
mesa = [q for q in MU if q["tipo"] == "mesa" and not q.get("fuera")][0]["rect"]
sillas = [q["rect"] for q in MU if q["tipo"] == "silla" and not q.get("fuera") and 15 < q["rect"][0] < 18.9 and q["rect"][1] > 4]
sn = min(sillas, key=lambda s: s[1])
ss = max(sillas, key=lambda s: s[3])
sofa = [q["rect"] for q in MU if q["tipo"] == "sofa"]
sy0, sy1 = min(s[1] for s in sofa), max(s[3] for s in sofa)
sx0, sx1 = min(s[0] for s in sofa), max(s[2] for s in sofa)
est = [q for q in MU if q["tipo"] == "estufa"][0]["rect"]
ref = [q for q in MU if q["tipo"] == "refrigerador"][0]["rect"]
ala = [q for q in MU if q["tipo"] == "meson" and q["rect"][0] > 18][0]["rect"]
aut = [w for w in m["muros"] if w["id"] == "autos"][0]["vanos"]
Y1 = com[1][3]
print("\n== Eje cocina–comedor (de cerro a frente) ==")
print("mesón", r(mc[3] - mc[1]), "| paso cocina", r(isla[1] - mc[3]), "| isla", r(isla[3] - isla[1]),
      "| cruce isla–silla", r(sn[1] - isla[3]), "| silla", r(sn[3] - sn[1]), "| mesa largo(y)", r(mesa[3] - mesa[1]),
      "ancho(x)", r(mesa[2] - mesa[0]), "| silla", r(ss[3] - ss[1]), "| tras la silla", r(Y1 - ss[3]))
print("conjunto mesa + 2 cabeceras", r(ss[3] - sn[1]))
print("P1+P2+L hoy", r((isla[1] - mc[3]) + (sn[1] - isla[3]) + (mesa[3] - mesa[1])))
print("sillas E x máx", max(s[2] for s in sillas), "| muro autos interior", com[1][2])
print("== Living ==")
print("pasillo sur", pas[3], "| sofá y", sy0, sy1, "largo", r(sy1 - sy0), "x", sx0, sx1, r(sx1 - sx0),
      "| a muro frente", r(Y1 - sy1), "| estufa", dim({"rect": est}), "a muro", r(Y1 - est[3]))
print("== Muro de la terraza (autos), de cerro a frente ==")
print("ala mesón", r(ala[3] - ala[1]), "| refrigerador (y)", r(ref[3] - ref[1]),
      "| muro recibidor y=3.02 | puerta", aut[1]["de"], aut[1]["a"], "| paño", r(aut[2]["de"] - aut[1]["a"]),
      "| ventana", aut[2]["de"], aut[2]["a"], "| resto", r(9 - 0.1 - aut[2]["a"]))

# ---------- escenarios ----------
print("\n================ ESCENARIOS (quitar 1 m) ================")
C0 = cerro[3] - cerro[1]
F0 = fr[3] - fr[1]
for nombre, dc, df in [("todo dormitorios", 0.0, 1.0), ("todo cerro", 1.0, 0.0), ("0,30 cerro / 0,70 frente", 0.3, 0.7),
                       ("0,40 / 0,60", 0.4, 0.6), ("0,50 / 0,50", 0.5, 0.5)]:
    C, F = C0 - dc, F0 - df
    print("\n### %s  → cerro %.2f · pasillo 1,20 · frente %.2f" % (nombre, C, F))
    # baños: vanitorio absorbe
    v_bs = (van[3] - van[1]) - dc
    v_b2 = (van2[3] - van2[1]) - dc
    print(" baño suite 2,26 × %.2f = %.1f m² | vanitorio %.2f (hoy %.2f); con ejes WC a 0,40/0,40: %.2f" % (
        C, 2.26 * C, v_bs, van[3] - van[1], v_bs + 0.06))
    print(" baño 2 2,10 × %.2f = %.1f m² | vanitorio %.2f (hoy %.2f); con 0,40/0,40: %.2f" % (
        C, 2.10 * C, v_b2, van2[3] - van2[1], v_b2 + 0.06))
    print(" vestidor: clóset %.2f (hoy 3,00)" % (3.0 - dc))
    print(" estudio 3,26 × %.2f = %.1f m² | libre cama–escritorio %.2f" % (C, 3.26 * C, (div[1] - esc[3]) - dc))
    paso = (lg[0][3] - mes[3]) - dc
    print(" logia: paso frente al mesón %.2f | puerta cocina máx %.2f (holguras de hoy) | frente lavadora %.2f" % (
        paso, paso - (pl["de"] - mes[3]) - (lg[0][3] - pl["a"]), (lav[1] - lg[0][1]) - dc))
    # dormitorios
    lado = (F - conj) / 2
    print(" dorm principal 4,00 × %.2f = %.1f m² | velador–muro %.2f | lado de cama %.2f" % (
        F, 4.0 * F, lado, lado + 0.52))
    for mg in (0.23, 0.10):
        print("   entre ventanas del costado (margen %.2f): %.2f  (TV 1,66 → sobra %.2f por lado)" % (
            mg, F - 1.40 - 2 * mg, (F - 1.40 - 2 * mg - 1.66) / 2))
    print(" Alicia 3,76 × %.2f = %.1f m² | cama–ventana %.2f (paso clóset 1,00) | muro poniente: escritorio 1,40 + juguetero %.2f" % (
        F, 3.76 * F, F - 0.66 - 1.00 - 1.05, F - 0.98 - 0.30 - 1.40))
    print(" dorm 3 2,64 × %.2f = %.1f m² | cama–ventana %.2f" % (F, 2.64 * F, F - 0.66 - 1.00 - 1.05))
    # comun
    a = (com[0][2] - com[0][0]) * (C + 0.12) + (com[1][2] - com[1][0]) * (1.20 + 0.12 + F)
    print(" común %.1f m² (hoy %.1f) | living: al sur del pasillo %.2f → sofá 2,45 + %.2f a repartir (hoy 2,03)" % (
        a, area, F + 0.12, F + 0.12 - 2.45))
    # puerta de entrada sigue al pasillo
    f_puerta = (Y1 - aut[1]["a"]) - df  # distancia muro frente → jamba sur de la puerta
    print(" puerta de entrada: jamba sur a %.2f del muro del frente (hoy %.2f) | paño puerta–ventana %.2f (hoy 1,36)" % (
        f_puerta, Y1 - aut[1]["a"], (aut[2]["de"] - aut[1]["a"]) - df))

print("\n== Eje cocina–comedor con 7,80: P1 + P2 + L = %.2f (hoy %.2f) ==" % (
    (isla[1] - mc[3]) + (sn[1] - isla[3]) + (mesa[3] - mesa[1]) - 1, (isla[1] - mc[3]) + (sn[1] - isla[3]) + (mesa[3] - mesa[1])))
for P1, P2 in [(1.14, 1.20), (1.04, 1.20), (1.14, 1.50)]:
    print("  cocina %.2f, cruce %.2f → mesa con 2 cabeceras %.2f | sin cabecera del hall %.2f" % (
        P1, P2, 4.34 - P1 - P2, 4.34 + 0.48 - P1 - P2))
print("  mesa girada (2,40 en x, 1,05 en y, 4+4): fila = 0,63 + 0,56 + 1,05 + 0,56 = 2,80 desde el frente → cruce isla–sillas %.2f" % (
    7.80 + 0.10 - 2.80 - isla[3]))

# alturas
al = m["alturas"]
for fondo in (9, 8):
    yf = fondo - 0.1
    cielo = al["techoAlto"] + 0.12 * yf - al["espesorTecho"] - m["cieloRaso"]["bajo"]
    print("fondo %d: techo al frente %.2f | cielo inclinado en el muro del frente %.3f | vidrio alto hasta 3,34 → muro sobre el vidrio %.3f" % (
        fondo, al["techoAlto"] + 0.12 * fondo, cielo, cielo - 3.34))
