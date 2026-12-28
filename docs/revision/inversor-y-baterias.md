# Sistema solar: inversor, paneles y baterías (25-dic-2026)

Pedido de Andrés: «Cotiza sistema fotovoltaico y pidele opinion a agentes expertos». Franklin propuso comprarlo ya, «para evitar aumento de precio», con inversor de 10 a 15 kW, 16 paneles, 4 baterías («20kw o mas») y todo preinstalado, incluida la conexión para el auto.

Lo hicieron tres agentes de IA (precios, tamaño, norma) y la sesión comprobó los precios principales, volvió a correr el cálculo y leyó las citas que deciden. No reemplaza a un instalador autorizado por la SEC. **Nada de esto está en el plano ni en la lista de materiales.**

**Actualización (27-dic): la luz es monofásica** (Andrés). Vale la columna de 8 kW. Se instala al principio de la obra, así que ya no aplica el argumento de tenerlo guardado (`../etapa-inicial.md`).

## El Growatt de 16 kW, descartado (27-dic-2026)
1. **Existe:** [SPM 16000TL-HU](https://en.growatt.com/products/spm-16000-20000tl-hu), híbrido monofásico, batería de 48 V ([ficha](https://en.growatt.com/upload/file/SPM%2016000~20000TL-HU_Datasheet_EN_202609.pdf)).
2. **No está autorizado por la SEC** ([buscador](https://wlhttp.sec.cl/productManager/search), leído el 27-dic). De Growatt hay diez híbridos autorizados: SPH 10000TL-HU, SPM 5000 y 6000TL-HU y siete MIN TL-XH2. Sin autorización no se inscribe (TE4) ni se vende lo que sobra.
3. **El tamaño no lo prohíbe:** el límite de 10 kW en monofásico cuenta los paneles si suman menos que el inversor, y aquí son 6,15 kW (10) o 9,84 (16). Hay uno monofásico de 16 kW autorizado: Deye SUN-16K-SG01LP1-EU-AM3-P (Res. 40746, 23-jul-2026). No encontré su precio en Chile. Corrige la frase de más abajo «los autorizados son todos trifásicos».
4. **Pero no se aprovecha:** el empalme monofásico da 13 kW como máximo y dos baterías de 5 kWh no entregan 16 kW.
5. **Si quiere Growatt:** SPH 10000TL-HU, 10 kW, monofásico y autorizado, $1.960.191 con IVA en Natura Energy; $235.881 más que el GoodWe de 8 kW.
6. **Puede que hable de la batería:** la Growatt HOPE 16.0LM-A1 es de 16 kWh ($2.211.531, Natura Energy). Pedirle el modelo exacto. Falta confirmar si está autorizada y si es compatible con el inversor.

## Decidido: Growatt SPH 10000TL-HU (Franklin, 27-dic-2026)
Franklin: «Es el de 10000 monofasico». Reemplaza en la lista y en el plano al GoodWe de 8 kW.
1. **Ficha** ([mayo-2025](https://en.growatt.com/upload/file/SPH_10000TL-HU_Datasheet_EN_202505.pdf)): 44 × 88,3 × 25,4 cm, 48,8 kg, IP65, batería de 40 a 60 V, hasta 15 kW de paneles, 3 entradas, respaldo de 10 kW, hasta 60 dB, garantía de 5 años (10 opcional).
2. **SEC:** figura autorizado (buscador, 27-dic). **Precio:** $1.960.191 con IVA en [Natura Energy](https://www.naturaenergy.cl/product/inversor-hibrido-growatt-10kw-sph-10000tl-hu-afci), en oferta (normal, $2.177.990; confirmar stock); $2.147.990 en [SolarBess](https://www.solarbess.cl/product/inversor-hibrido-growatt-10kw-sph-10000tl-hu-afci-sec).
3. **Cabe en el clóset** con lo que pide el manual (jul-2026, p. 10): 30 cm a las baterías, 50 al otro lado, 30 arriba y abajo. **No cumple los 50 cm al frente con las puertas cerradas** (quedan 15): el instalador dice si bastan las celosías o si las puertas del inversor van enteras de celosía. Cuelga de perfiles de acero, no del fibrocemento.
4. **Baterías, por definir.** Las de la lista (Pylontech Fidus) no están entre las que [aprueba Growatt](https://community.growatt.com/upload/file/Growatt_Approved_LV_Battery_List.pdf) (21-dic-2026). Sí están: todas las Growatt HOPE, Pylontech UF5000, UP5000, US5000 y Pelio-L, y Dyness series DL y Power. Las HOPE 5.0L-B1 son solo para interior, según su manual, y el clóset está afuera. La que calza con las dos cosas es la Dyness PowerBrick Plus de 16 kWh, IP65, $2.637.990 en [SolarBess](https://www.solarbess.cl/product/bateria-de-litio-314ah-16-076kwh-dyness-powerbrick-plus-ip65): confirmar que «serie Power» la incluye. Habría que dibujarla.
5. Con 10 paneles (6,15 kW) o con 16 (9,84) sigue bajo los 10 kW que se permiten en monofásico.

## Seis baterías (Franklin, 27-dic-2026)
Franklin: «2 baterías para los consumos pasivos, una batería para aire ali 2 baterías para ustedes. Inversión inicial 6 baterías»; la red «la usamos de respaldo»; «la prioridad es eficiencia energetica y autonomia». Andrés respondió «bien» a la red de respaldo. **Las baterías siguen sin decidir.** Cálculo de Claude (`calculos/fotovoltaico/seis_baterias.py`), con los aires de los tres dormitorios y baterías de 5 kWh.

1. **En invierno falta sol, no baterías.** En junio 10 paneles dan 11,5 kWh al día y la casa gasta 19. Con 10 paneles, seis baterías rinden igual que cuatro.
2. **Lo que da autonomía son los 6 paneles que faltan:**

| | Luz propia al año | Luz propia jun-ago | Lo básico sin sol ni red |
|---|---|---|---|
| 10 paneles y 2 de 5 (lista) | 78 % | 55 % | 34 h |
| 10 paneles y 6 de 5 | 86 % | 63 % | 103 h |
| **16 paneles y una de 16** | **92 %** | **79 %** | **54 h** |
| 16 paneles y 6 de 5 | 97 % | 91 % | 103 h |

3. **Plata:** cuatro baterías más cuestan $3,8 a $4,4 M y ahorran $85 mil al año con 10 paneles, $154 mil con 16. Los 6 paneles cuestan $2 M y ahorran $490 mil al año, si la distribuidora paga lo que sobra ($145 mil si no).
4. **Los tres aires gastan 6 kWh al día en julio,** 1,7 de ellos entre las 22 y las 6. No hace falta una batería por pieza: todas alimentan un solo sistema. **Desde el 27-dic Alicia y el dormitorio 3 van con panel eléctrico:** la luz propia de junio a agosto baja unos 4 puntos con 10 paneles solares y 6 con 16; la conclusión es la misma.
5. **Norma:** seis suman 30 kWh y sobre 20 la SEC pide un lugar cerrado solo para eso, con ventilación, luz de emergencia, extintor, alarma y evaluación de peligros (RGR 06/2024, 7.10). El clóset de la V56 está dibujado para dos.
6. **Red de respaldo:** es como trabaja un inversor híbrido, sol primero, después batería y al final red. El empalme no se achica: en invierno tiene que poder con la casa.
7. Para que el aire siga en un corte, el circuito 18 tiene que pasar al tablero de respaldo; hoy no está.
8. **Preguntar a Franklin** por qué seis, si su cuenta suma cinco, y qué modelo: de 5 kWh se supuso aquí.

Se guarda 30 % para cortes. Supuestos: hábitos de `dimension.py`, 20 °C de día y 18 de noche, calor promedio por hora (los días más fríos piden más), COP 3,0, tarifa de sep-2026.

## Recomendación
1. **No comprar equipos todavía.** Pedirle a Franklin que consiga el precio por escrito, sin pagar.
2. **El empalme decide el inversor:** 8 kW si llega monofásica, 10 kW si llega trifásica. 15 kW, en ningún caso.
3. **Una batería de 16 kWh** en vez de dos o cuatro de 5. Sirve para los dos inversores.
4. **Partir con 10 paneles** sobre los autos y dejar tubos y espacio para 16. Los 6 que faltan van en la franja del frente del techo de la casa: sobre los autos no caben (43 m² contra 36).

## Los tres sistemas

| | Lista actual | Recomendado | Franklin, 10 kW | Franklin, 15 kW |
|---|---|---|---|---|
| Paneles | 10 | 10 | 16 | 16 |
| Batería | 2 × 5 kWh | 1 × 16 kWh | 4 × 5 kWh | 4 × 5 kWh |
| Costo instalado | $10,1 M | $10,5 M (mono, 8 kW) · $10,8 M (tri, 10 kW) | $14,6 M | $15,2 M |
| Ahorro al año | $1,43 M | $1,45 M | $1,91 M | $1,90 M |
| Horas con lo básico, sin sol | 36 | 55 | 68 | 64 |

1. Precios publicados el 25-dic, con IVA. Instalación y tablero de respaldo, $4,3 M, son los de la lista; colocar cada panel sobre los 10 ($150.000) y el cable más grueso son supuestos. No incluye el cargador del auto (cerca de $1,1 a 1,3 M instalado) ni el empalme.
2. El ahorro usa la tarifa simple de sep-2026. Con la baja estimada para enero queda en $1,25, $1,28 y $1,63 M. Con empalme de más de 10 kW la casa pasa a otra tarifa (TRBT3, con cobro por potencia) y hay que recalcularlo.
3. Con 16 paneles el sistema recomendado cuesta $12,4 M (8 kW) y ahorra lo mismo que el de Franklin: los 6 paneles se pagan en 4 a 6 años si la distribuidora paga el saldo.
4. **Referencia de mercado:** Rayssa publica 9,9 kW, 16 paneles y 15 kWh instalado en $8,75 M con IVA (lo leyó el agente; la sesión no pudo volver a abrir la página). Por partes, algo así suma $13,5 M: hay espacio para negociar.

## En qué acierta Franklin y en qué no
1. **6 kW queda corto: sí.** El de 8 cuesta lo mismo ($1.724.310 contra $1.737.400).
2. **16 paneles: sí, después.** Son lo que más suma.
3. **10 kW: sí, si hay trifásica.** El GoodWe trifásico de 48 V cuesta $1.977.990.
4. **15 kW: no.** Los paneles nunca pasan de 9,4 kW, los autorizados son todos trifásicos y en un corte dan 5 kW por fase.
5. **Cuatro baterías en el muro: no.** Suman 20,48 kWh y sobre 20 la SEC pide un lugar cerrado (RGR 06/2024, 7.10). Tres de 5 o una de 16 sí se pueden.
6. **Comprar ya por el alza: no.** Solo hay evidencia en las baterías: China quita el 1-ene-2027 el último 6 % de devolución de IVA, unos $140.000 en la de 16 kWh. Para que convenga guardarlo 18 meses tendría que subir cerca de 20 %.

## Por qué esperar
1. La garantía de GoodWe corre desde la instalación o desde 6 meses después de fabricado, lo primero que ocurra. La de Pylontech dice lo mismo en su documento europeo.
2. La batería se guarda 6 meses como máximo sin recargarla.
3. La parcela no está elegida y no se sabe si llega monofásica o trifásica.

## Empalme
| Empalme | Inversor (GoodWe, 48 V) | ¿Pagan lo que sobra? |
|---|---|---|
| Monofásico 40 A, 8 kW | GW8000-ES-C10; en monofásico el sistema debe ser menor a 10 kW | Sí |
| Trifásico 32 A, 19 kW | GW10K-ET-L-G10 | Sí, hasta 20 kW |
| Trifásico 40 A o más | GW10K-ET-L-G10 | Solo si el sistema no deja saldo |

1. La casa pide 17,9 kW según el plano: apunta a trifásico de 32 A, o a poner límite de potencia a la encimera. Con cargador de auto pide 21,6 a 25,3 kW; un cargador con control de carga podría evitar pasar de 32 A (que lo calcule el instalador).
2. Un inversor monofásico de 6 u 8 kW no va en un empalme trifásico: el desbalance máximo es 5 kVA por fase.
3. Los dos modelos figuran autorizados en el buscador de la SEC (resoluciones 32700 y 36471 de 2025).

## Dejar hecho en la obra
Tubos del muro al tablero, a los dos techos y al auto; tubo de datos; tablero general con espacio; tablero de respaldo aparte; tierra única; base en el piso para la batería (122 kg) y perfiles de acero para el inversor. Nada colgado del fibrocemento.

## Preguntas para Franklin
1. ¿Llega monofásica o trifásica a las parcelas, y a qué distancia queda el poste?
2. ¿Qué modelo exacto de inversor y batería propones, y son compatibles según GoodWe?
3. ¿Tu proveedor sostiene el precio por escrito, sin abono y con entrega cuando la pidamos?
4. ¿Desde qué día corre la garantía?
5. ¿Quién firma el TE1 y el TE4? Con baterías se pide licencia A o B.

## Supuestos y vacíos
- Red trifásica, distancia y transformador → impacto: alto, elige el inversor → preguntar a la distribuidora por parcela
- «Potencia conectada» = la nominal del empalme → impacto: alto, decide si pagan el saldo → preguntar a la distribuidora
- La tienda declara la batería compatible con GoodWe serie ES; falta la lista de GoodWe para los modelos ES-C10 y ET-L → impacto: alto → carta del vendedor
- Los picos de la casa salen de hábitos supuestos → impacto: medio → proyecto eléctrico
- Costo de instalación igual en los tres → impacto: medio → precio de Franklin

## Fuentes
Precios: [8 kW](https://www.solares.cl/tienda/inversores-hibridos-monofasicos/inversor-hibrido-monofasico-8kw-goodwe-gw8000-es-c10) · [10 kW trifásico](https://www.prodalam.cl/inversor-hibrido-10kw-et-lv-trifasico-48v/p) · [15 kW trifásico](https://www.prodalam.cl/inversor-hibrido-15kw-et-lv-trifasico-48v/p) · [batería de 16 kWh](https://dmu.cl/bateria-litio-16kwh-fidus-l16-pro-pylontech) · [Rayssa](https://www.rayssa.cl/products/kit-solar-on-grid-hibrido-9360wp).
Norma: [RGR 06/2024](https://www.sec.cl/sitio-web/wp-content/uploads/2025/07/RGR_N_06-2024_v4_REX_33038.pdf) · [DS 57, art. 60](https://www.diariooficial.interior.gob.cl/publicaciones/2020/09/24/42763/01/1819801.pdf) · [RIC 01](https://www.sec.cl/sitio-web/wp-content/uploads/2021/01/RIC-N01-Empalmes.pdf) · [garantía GoodWe](https://en.goodwe.com/Skippower/downloadFileF?id=23&mid=1803).
Informes completos y cálculo en `calculos/fotovoltaico/`: `2026-12-25-precios.md`, `2026-12-25-tamano.md`, `2026-12-25-norma.md` y `dimension.py` (24 segundos, `python3 -I`). **Donde el de tamaño dice que el GoodWe de 15 kW es de alto voltaje o usa $3,2 M, está corregido aquí:** hay uno de 48 V a $2.319.490.
