# Parámetros de cálculo: casa de 1 piso, acero, Casablanca (leído 2026-12-27)

Certeza: **TO** = texto oficial leído · **FS** = fuente secundaria leída (copia de norma, tesis, catálogo) · **M** = memoria sin confirmar · **C** = cálculo o criterio propio. Las fuentes [n] van al final, con su fecha.

## Adoptar (resumen para los 3 agentes)

Zona 3, A0=0,40g · suelo E (envolvente) · I=1,0 · **R=3** en ambas direcciones · **C=0,312** · deriva 0,002h · D+sismo sin sobrecarga de techo · Lr=0,72 kPa (A≤20 m²) · S=0,25 kPa · viento q=0,54 kPa; horizontal global 0,85 kPa; succión de techo 0,70 (global), 0,70/1,00/1,50 (cubierta interior/borde/esquina) · σ adm 1,5 kg/cm² (supuesto) · cálculo estructural obligatorio (162 m² > 100).

**Vigencia (afecta el permiso).** NCh433:2026 (D. Ex. 28, D.O. 10-08-2026) rige **~10-02-2027** y deja sin efecto la NCh433:2010 [3]. NCh432:2025 (D.O. 18-08-2026) rige **~18-02-2027** y deroga la NCh432:1971 [4]. Hoy: NCh433 + D.S. 61 y, oficialmente, NCh432:1971. Si el permiso entra después de esas fechas, hay que revisar sismo y viento con las nuevas.

## 1. Sismo (NCh433 Of96 Mod2009 + D.S. 61)

| Parámetro | Valor | Art./tabla | Fuente | Cert. |
|---|---|---|---|---|
| Zona de Casablanca | 3 | NCh433 T.4.1 | [1] | FS |
| A0 | 0,40g | T.6.2 | [1] | FS |
| I (vivienda, categoría II) | 1,0 | T.6.1 | [1] | FS |
| Corte basal | Q0 = C·I·P | 6.2.3 | [1] | FS |
| C | 2,75·S·A0/(g·R) · (T'/T*)^n | ec. 6-2 | [1] | FS |
| C mínimo | A0·S/(6g) (E: 0,087) | 6.2.3.1.1 | [1] | FS |
| C máximo | R=2: 0,90·S·A0/g · R=3: 0,60 · R=4: 0,55 · R=5,5: 0,40 · R=6 y 7: 0,35 | T.6.4 | [1] | FS |
| 1 piso con diafragma **rígido** arriba | se puede usar 0,8·C | 6.2.7 | [1] | FS |
| Peso sísmico P | permanentes + ≥25 % sobrecarga de uso; **sobrecarga de techo puede ser 0** | 5.5.1, 6.2.3.3 | [1] | FS |
| Deriva en el centro de masas | ≤0,002h (h=2,95 m: 5,9 mm; 4,03 m: 8,1 mm) | 5.9.2 | [1] | FS |
| Deriva en cualquier punto | ≤ la del CM + 0,001h | 5.9.3 | [1] | FS |
| Sin diafragma rígido | cadenas: desplazamiento transversal ≤0,002h; cada plano toma su carga tributaria | 5.9.4, 5.5.3.2 | [1] | FS |
| Torsión accidental (estático) | Mt = F · (±0,10·b·Zk/H): e=±0,9 m (b=9) y ±1,8 m (b=18) | 6.2.8 | [1] | FS |
| R distinto según dirección | se usa **el menor en ambas** | 5.7.3 | [1] | FS |
| Redundancia / reparto entre ejes | no hallé requisito explícito en NCh433. Criterio: ≥2 planos arriostrados por dirección | — | — | C |

**Suelos (D.S. 61, art. 12.3)** [1][2]. FS (tabla refundida; el D.S. 61 en LeyChile la remite a imagen).

| Suelo | S | T0 (s) | T' (s) | n | p | Criterio resumido (NCh433 T.4.2) | Cmáx R=3 |
|---|---|---|---|---|---|---|---|
| A | 0,90 | 0,15 | 0,20 | 1,00 | 2,0 | roca, Vs30≥900 m/s | 0,216 |
| B | 1,00 | 0,30 | 0,35 | 1,33 | 1,5 | roca blanda o muy denso, ≥500 | 0,240 |
| C | 1,05 | 0,40 | 0,45 | 1,40 | 1,6 | denso o firme, ≥350 | 0,252 |
| D | 1,20 | 0,75 | 0,85 | 1,80 | 1,0 | medianamente denso, ≥180 | 0,288 |
| E | 1,30 | 1,20 | 1,35 | 1,80 | 1,0 | mediano, <180 | **0,312** |
| F | estudio especial | | | | | licuable, colapsable, orgánico, **topografía con amplificación** | — |

**Sin estudio:** no hay regla para clasificar una vivienda sin antecedentes. El D.S. 61 permite omitir Vs30 y usar suelo E con C máximo solo para categorías III y IV de <500 m² y ≤2 pisos, y exige estudio NCh1508 [2] (TO). Usar E aquí es analogía conservadora (C): cuesta 8 % más que D.

| Sistema (acero) | R | R0 | Fuente / cert. |
|---|---|---|---|
| Arriostrado concéntrico **corriente** (OCBF) | **3** | 5 | T.5.1 [1], FS |
| Arriostrado concéntrico especial (SCBF, detallado AISC 341) | 5,5 | 8 | ídem |
| Excéntrico (EBF) | 6 | 10 | ídem |
| Marco de momento corriente / intermedio / especial | 4 / 5 / 7 | 5 / 6 / 11 | ídem |
| Muros de paneles livianos de acero o SIP, columnas en voladizo, otro no clasificado | **2** (Cmáx 0,468 en E) | — | T.5.1, última fila, FS; aplicación C |
| Entramado de madera (referencia) | 5,5 | 7 | T.5.1, FS |

Los R de acero suponen detallamiento AISC (Anexo B) [1]. Con tubos y diagonales livianas, usar R=3, no 5,5.

**NCh433:2026, qué cambia para esta casa:** integra el D.S. 61, detalla más la clasificación de sitio y exige estudios sobre fallas activas [5] (FS). Sube la deriva a 0,0025 y R a 6,5 en entramado de madera [6] (una fuente). No leí el texto: R y C para acero **sin confirmar**.

## 2. Combinaciones (NCh3171)

Vigente: la versión nueva oficializada en D.O. 17-10-2024, que reemplaza a la de 2010 seis meses después [7] (TO); se la conoce como NCh3171:2017. No leí su texto.

| ASD | Cert. | LRFD | Cert. |
|---|---|---|---|
| D | FS [8] | 1,4D | M |
| D + L | FS | 1,2D + 1,6L + 0,5(Lr o S o R) | M |
| D + (Lr o S o R) | FS | 1,2D + 1,6(Lr o S o R) + (L o 0,8W) | M |
| D + 0,75L + 0,75(Lr o S) | FS | 1,2D + 1,6W + L + 0,5(Lr o S o R) | M |
| D + W ; D + E | FS | 1,2D + 1,4E + L + 0,2S | M |
| D + 0,75W + 0,75L + 0,75(Lr o S) | FS | 0,9D + 1,6W | M |
| D + 0,75E + 0,75L (+0,75S) | FS (S: M) | 0,9D + 1,4E | M |
| 0,6D + W ; 0,6D + E | FS | | |

E = sismo NCh433 (nivel de tensiones admisibles). W = viento de nivel de servicio (NCh432:2010). Con NCh432:2025 verificar factores (ASCE 7-22 cambió la escala en EE.UU., pero la chilena mantiene retorno de 50 años [9]).

## 3. Sobrecarga de techo (NCh1537 Of2009) [10]

| Parámetro | Valor | Art. | Cert. |
|---|---|---|---|
| Base | qk=1,0 kPa en proyección horizontal | 6.2 | FS |
| Reducida | qk,red = Cθ·CA·qk ≥ 0,3 kPa | 7.2 | FS |
| Pendiente | Cθ = 1 − 2,33·tgθ = **0,72** (12 %) | 7.2 | FS |
| Área A (m²) | CA=1 si A≤20; 1−0,008A si 20<A<50; 0,6 si A≥50 | 7.2 | FS |
| Resultado | A≤20: **0,72** · A=30: 0,55 · A≥50: 0,43 kPa | T.1 | C |
| Costaneras | además 1 kN puntual, no simultánea con Lr | 6.3 | FS |

## 4. Viento (método NCh432:2010, base ASCE 7-05)

| Parámetro | Valor | Fuente / cert. |
|---|---|---|
| V básica | **35 m/s** (27° a 35° S, tabla 6 de 2010). NCh432:2025 zona III-A (<1.000 m): 34 m/s | [11] por extracto de buscador; 2025 [9]. FS |
| Exposición | **C**. El bosque permitiría B solo si la rugosidad se mantiene en todas las direcciones a la distancia que pide la norma; un claro no lo asegura | C |
| Kz (h≤4,6 m, C) | 0,85 (B en envolvente: 0,70) | M |
| Kzt / Kd / I | 1,0 (pie de cerro, no ladera alta ni cima) / 0,85 / 1,0 | M |
| GCpi (cerrado) | ±0,18 | M |
| qz | 0,613·Kz·Kzt·Kd·V²·I = 0,613×0,85×1,0×0,85×35²×1,0 = **542 Pa = 0,54 kPa** | C |
| Zona de borde a | 0,9 m | M |

Techo de **una agua** (12 % en 9 m = 1,08 m = 4,03 − 2,95), θ=6,8°.

**Sistema principal, edificio bajo** (envolvente, GCpf interpolado a 6,8°; M):

| Superficie | Interior | Extremo | Presión neta (C) |
|---|---|---|---|
| Muro barlovento / sotavento | +0,42 / −0,31 | +0,63 / −0,46 | horizontal total 0,72×0,54 = **0,39**; extremo 1,09×0,54 = **0,59 kPa** |
| Muro barlovento individual (+GCpi) | 0,60 | 0,81 | 0,33 / 0,44 kPa |
| Techo, levantamiento (GCpf −0,69 / −1,07, +0,18) | 0,87 | 1,25 | **0,47 / 0,68 kPa** |

**Componentes y revestimientos** (área ≤1 m²; GCp de memoria, p = 0,54·(|GCp|+0,18)):

| Elemento | GCp | p (kPa) |
|---|---|---|
| Muro zona 4 / 5 (succión) | −1,1 / −1,4 | 0,69 / 0,86 |
| Muro, presión | +1,0 | 0,64 |
| Techo 1 agua, zona 1 / 2 / 2' | −1,1 / −1,3 / −1,6 | 0,69 / 0,80 / 0,97 |
| Techo, esquinas 3 / 3' | −1,8 / −2,6 | 1,07 / **1,51** |

**Contraste NCh432:1971** (vigente hasta feb-2027; M): campo abierto a 4 m q≈0,70 kPa; muros 1,2q ≈ 0,84 kPa. **Adoptar:** horizontal global 0,85 kPa (cubre 1971 y 2010); succión global de techo 0,70 kPa; fijaciones de cubierta 0,70 / 1,00 / 1,50 kPa. Aleros y corredores abiertos: sumar la presión por debajo (no calculado).

## 5. Nieve (NCh431:2010) [12]

| Parámetro | Valor | Art./tabla | Cert. |
|---|---|---|---|
| pg, 32°–34° S, 0–300 y 300–600 m | **0,25 kN/m²** (nota: en el litoral no se considera) | T.1 | FS (copia escaneada) |
| Techo plano | pf = 0,7·Ce·Ct·I·pg; mínimo I·pg si pg≤1,0 | 5.1, 5.2 | FS |
| Ce / Ct / I / Cs | 1,2 (protegido por coníferas, terreno B) / 1,0 / 1,0 / 1,0 | T.2–4, 6 | FS; Cs C |
| **S de diseño** | **0,25 kPa** horizontal (rige el mínimo). Menor que Lr: no controla | — | C |

Lluvia sobre nieve no aplica: θ (6,8°) > W/12,5 (0,7°) (cap. 12, FS).

## 6. Acero (NCh427/1:2016, diseño; base AISC 360)

| Calidad | Fy / Fu (MPa) | Uso | Cert. |
|---|---|---|---|
| ASTM A36 | 250 / 400 | tubos Cintac hasta 100×100 y 150×50 [13] | calidad FS; valores M |
| ASTM A500 Gr. B (cuadrado/rectangular) | 317 / 400 | tubos grandes (150×100, 200×100) [13] | calidad FS; valores M |
| A42-27ES | 270 / 420 | habitual en catálogos antiguos [14] | FS (extracto) |
| A270ES | 270 / 410 | equivalente local | M |

Para tubos ERW, AISC 360 usa espesor de diseño 0,93·t (M): las propiedades de abajo son **nominales**.

**Existencia en Cintac, catálogo junio 2026** [13] (kg/m: TO del fabricante). A, I, S, Z, r: **calculados** con radio exterior 2t; el peso calculado coincide con el catálogo (±0,2 %). x = eje fuerte.

| Perfil (mm) | Acero catálogo | kg/m | A cm² | Ix cm⁴ | Sx cm³ | Zx cm³ | rx cm | Iy cm⁴ | Sy cm³ | Zy cm³ | ry cm |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 100×100×4 | A36 | 11,73 | 14,95 | 226 | 45,3 | 53,3 | 3,89 | 226 | 45,3 | 53,3 | 3,89 |
| 75×75×4 | A36 | 8,59 | 10,95 | 90,2 | 24,1 | 28,8 | 2,87 | 90,2 | 24,1 | 28,8 | 2,87 |
| 150×100×5 | A500 B | 18,3 | 23,36 | 719 | 95,9 | 117 | 5,55 | 384 | 76,8 | 88,3 | 4,05 |
| 200×100×4 | A500 B | 18,0 | 22,95 | 1200 | 120 | 148 | 7,23 | 411 | 82,2 | 91,7 | 4,23 |
| 150×50×3 | A36 | 8,96 | 11,41 | 299 | 39,8 | 51,4 | 5,12 | 52,6 | 21,1 | 23,5 | 2,15 |
| 100×50×3 | A36 | 6,60 | 8,41 | 107 | 21,3 | 26,7 | 3,56 | 36,1 | 14,4 | 16,4 | 2,07 |

**IPE 240** (M, salvo peso y área [15] FS): 30,7 kg/m · A 39,1 cm² · Ix 3892 · Sx 324 · Zx 367 cm³ · rx 9,97 · Iy 284 · Sy 47,3 · Zy 73,9 · ry 2,69. Calidad y stock **sin confirmar** (no hallé distribuidor): calcular con Fy=250 y cotizar A270ES/A36 con certificado.

## 7. Fundaciones

| Parámetro | Valor | Art. | Cert. |
|---|---|---|---|
| Profundidad mínima | 0,60 m, penetrando ≥0,20 m en terreno no removido | OGUC 5.7.5 | TO [16] |
| Espesor mínimo de cimiento de hormigón | 0,20 m y ≥ muro | 5.7.6 | TO |
| Apoyos aislados | σ adm −20 %, salvo justificación | 5.7.10 | TO |
| Con viento o sismo | σ adm +20 %, sin achicar lo que pide la carga estática | 5.7.10 | TO |
| Cadena longitudinal HA si σ<2 kg/cm² | ≥2,8 cm² (1 piso) | 5.7.11 | TO |
| Cálculo estructural | obligatorio; exentas <100 m² (entre otras). Memoria declara tipo de suelo NCh433 | 5.1.7 | TO |
| Mecánica de suelos | el proyecto suele incluirlo "cuando corresponda"; no hallé exigencia general para 1 vivienda. NCh1508 (2014) es la norma del estudio | 1.2.14 | TO / M |

**σ admisibles OGUC 5.7.10** (kg/cm², cimientos continuos; TO, imagen leída [16]): roca dura 20–25 · roca blanda 8–10 · tosca o arenisca arcillosa 5–8 · grava conglomerada dura 5–7 · grava suelta 3–4 · arena gruesa 1,5–2 · arcilla compacta o con arena seca 1–1,5 · arena fina 0,5–1 · arcilla húmeda hasta 0,5 · fango 0.

**Suelo de la zona:** no hallé una fuente seria con σ adm para maicillo o aluviales de Casablanca. **Supuesto de cálculo: 1,5 kg/cm² (147 kPa) continuo; 1,2 kg/cm² en zapata aislada.** El maicillo firme suele dar más (M); una arcilla húmeda daría 0,5 y cambiaría el diseño. Confirmar con calicata.

| Hormigón armado (NCh430:2008 = ACI 318-05 con cambios; D.S. 60 remite a 318-08) | Valor | Cert. |
|---|---|---|
| Recubrimiento contra terreno | 75 mm (una guía chilena usa 70) | M |
| Expuesto a suelo o intemperie, moldeado | 40 mm (barra ≤16); 50 mm (≥19) | M |
| Armadura mínima de zapata (A630-420H) | 0,0018·b·h en cada dirección; s ≤ 450 mm | M |
| Armadura mínima de viga a flexión | As = max(0,25·√f'c/fy; 1,4/fy)·bw·d | M |
| Materiales sugeridos | G25 (f'c≈20 MPa o más), A630-420H (fy 420 MPa) | M |

## 8. Paneles SIP

- Pueden ser estructurales como sistema no tradicional: se respaldan con ensayos (NCh806:2022 [17], FS) e informe del fabricante, más memoria del profesional. La ruta exacta ante la DOM es inferencia.
- No hallé un panel SIP inscrito en un listado MINVU como solución estructural. Hay al menos una vivienda rural con SIP en fichas DITEC 2025 [18] (FS), que no es aprobación general.
- **No hallé R publicado para SIP.** Usar R=2, o no contar el SIP como sistema sísmico y tomar todo con el acero arriostrado (R=3); en ese caso, el SIP se ancla y su peso entra en P.

## Fuentes (todas leídas 2026-12-27; "ext." = solo extracto del buscador)

1. NCh433 Of96 Mod2009 + D.S. 61 refundido, 2011 (>12 meses): https://ingenieria-civil.github.io/chile/normas/00-NCh-433-Of-1996-Mod-2009-DS-61-2011-refundido.pdf
2. D.S. 61 V. y U., 2011 (>12 meses): https://www.bcn.cl/leychile/navegar?idNorma=1034101
3. D.O. 10-08-2026, D. Ex. 28: https://www.diariooficial.interior.gob.cl/publicaciones/2026/08/10/44521/01/2850138.pdf
4. D.O. 18-08-2026: https://www.diariooficial.interior.gob.cl/publicaciones/2026/08/18/44527/01/2852017.pdf
5. NCh433:2026, resumen (ext., sin fecha): https://portalinnova.cl/nch4332026-actualiza-el-diseno-sismico-de-edificios-sin-cambiar-de-forma-radical-la-practica-estructural-vigente/
6. CIM UC (sin fecha): https://madera.uc.cl/noticias/nch433-2026-que-cambia-en-el-diseno-sismico-y-que-implica-para-la-construccion-en-madera
7. D.O. 17-10-2024 (>12 meses): https://www.diariooficial.interior.gob.cl/publicaciones/2024/10/17/43975/01/2555768.pdf
8. Tesis UCSC, combinaciones ASD NCh3171 (sin fecha): https://tesis.ucsc.cl/bitstreams/92bad449-1ab0-409d-afa4-d4ae8dcbb10b/download
9. PTJ, NCh432:2025 (sin fecha): https://ptj.cl/blogs/zona-de-conocimientos/nueva-norma-nch432-2025-de-cargas-de-viento-que-cambia-y-como-te-afecta
10. NCh1537 Of2009, copia (>12 meses): https://ingsoluciones.cl/wp-content/uploads/2025/08/norma-nch1537-cargas-permanentes-y-sobrecargas-de-uso-en-edificios.pdf
11. NCh432:2010, versión de comité (ext., 2010, >12 meses): https://studylib.net/doc/25988466/nch00432-2010-044-viento-2010
12. NCh431:2010, copia (>12 meses): https://kupdf.net/download/nch-431-2010-cargas-de-nievepdf_59b7433108bbc5c950ffdea5_pdf
13. Cintac, tubulares, junio 2026: https://cintac.cl/wp-content/uploads/2026/08/Cintac/tubulares%20cintac.pdf
14. Cintac, Manual TuBest 2020 (ext., >12 meses): https://www.cintac.cl/wp-content/uploads/2020/09/Manual_TuBest-2020.pdf
15. Catálogo de perfiles (ext., sin fecha): https://es.scribd.com/doc/101123639/Catalogo-Aceros-Hoschschild
16. OGUC, texto LeyChile (actualizado; tabla en imagen de 1992): https://www.bcn.cl/leychile/navegar?idNorma=8201 · https://nuevo.leychile.cl/Navegar/imagen/7/60295.jpg
17. NCh806 en decreto (ext.): https://www.bcn.cl/leychile/navegar?idNorma=1215678
18. Ficha DITEC vivienda rural, 2025 (ext., >12 meses): https://www.minvu.gob.cl/wp-content/uploads/2025/10/6-Ficha-Vivienda-Rural-Nandu-2025.pdf

### Supuestos y vacíos
- Tipo de suelo desconocido; se adoptó E y σ adm 1,5 kg/cm² → impacto: alto, tamaño de zapatas y C → cómo se cierra: calicata y estudio NCh1508.
- "A los pies del cerro": se supuso sin amplificación topográfica (no F), sin ladera inestable ni quebrada, y Kzt=1,0 → impacto: alto, puede invalidar C y la ubicación → cómo se cierra: visita del mecánico de suelos con topografía.
- Fecha de ingreso del permiso desconocida → impacto: alto, desde febrero 2027 rigen NCh433:2026 y NCh432:2025, no leídas → cómo se cierra: preguntar a Andrés; comprar ambas al INN.
- Coeficientes de viento (GCpf, GCp, Kz, Kd) y NCh432:1971 son de memoria → impacto: medio, fijaciones de cubierta y arriostramientos → cómo se cierra: revisar contra la norma del INN o ASCE 7.
- Combinaciones LRFD y texto de NCh3171 vigente sin leer → impacto: medio → cómo se cierra: INN; calcular en ASD, que tiene fuente.
- Recubrimientos y armaduras mínimas de memoria → impacto: medio, detalle de fundaciones → cómo se cierra: NCh430 / ACI 318.
- Fy/Fu de A36 y A500, y propiedades del IPE 240, de memoria; propiedades de tubos calculadas → impacto: medio → cómo se cierra: certificado de calidad y tabla del proveedor.
- Altitud supuesta 250–400 m y lugar no litoral → impacto: bajo (pg igual en 0–600 m) → cómo se cierra: topografía.
- Uso de "bosque" como coníferas en Ce → impacto: bajo (rige el mínimo de nieve) → cómo se cierra: no requiere.
- Riesgo de incendio forestal y resistencia al fuego del acero: fuera del encargo, no investigado → impacto: medio, ubicación y revestimientos → cómo se cierra: encargo aparte.

### Reglas propuestas
- En Chile, el texto de la OGUC y de los D.S. se lee completo por `https://nuevo.leychile.cl/servicios/Navegar/get_norma_json?idNorma=<id>&idVersion=&idLey=&tipoVersion=&cve=&agrupa_partes=1&r=1` (con Referer bcn.cl); las tablas vienen como imagen en `Navegar/imagen/...`. WebFetch y el XML de LeyChile no sirven.
- Antes de citar una NCh, buscar su decreto en el Diario Oficial: en 2026 NCh433 y NCh432 cambiaron con vigencia diferida a febrero de 2027.
