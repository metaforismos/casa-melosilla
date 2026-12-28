# Calefacción de la suite (27-dic-2026)

Franklin, por WhatsApp: la pieza tiene 40 m² y pide un aire de 24.000 BTU, dos baterías solo para eso (8 horas) y cerca de $4 millones; «igual puede ser más eficiente ese que el pellet». Va a dejar enchufes para aire en la pieza de Alicia y en la de visitas. Andrés: el pellet es solo para el living; en la suite cree que irá una estufa eléctrica, o un aire en el futuro. **Decidido (Andrés, 27-dic: «Sí, déjalo»): el aire de la suite es de 12.000 BTU**, ya en el plano y en la lista de la V57, en el mismo lugar. Suma $80.000.

Cálculo de Claude con las medidas de la V57 y el clima de Casablanca de 2021 a 2025 menos 1 °C (`calculos/energia/suite_v57.py`). Margen de ±30 %.

## Conclusión
1. **Un aire de 12.000 BTU, no de 24.000.** La suite mide 34 m² (dormitorio 17, paso 5, vestidor 5, baño 6,5). Con -3 °C afuera y 20 adentro pierde 1,9 kW (6.500 BTU/h); con el doble de aire colado, 2,4 kW (8.000).
2. **Sin baterías solo para el aire.** Con red, la noche la pone la red; cuántas convienen para tener autonomía está en `inversor-y-baterias.md`, «Seis baterías». En 8 horas gasta cerca de 1,2 kWh en julio y 3 en la peor noche; con 20 °C toda la noche, 2 y 4. Un equipo de 24.000 a fondo las 8 horas gastaría unos 19 kWh: puede ser de ahí que salen las dos baterías (no lo dijo).
3. **Aire antes que estufa eléctrica.** La estufa gasta el triple por el mismo calor.
4. **El plano ya trae un aire en el dormitorio principal** (circuito 18, igual que Alicia y el 3). Franklin nombró solo los otros dos: que deje listo también este.

## Comparación, suite completa
| | Comprar e instalar | Luz o pellet al año | Pide al empalme en la hora peor |
|---|---|---|---|
| Aire de 12.000 BTU | $470 mil en oferta, $700 mil normal | $160 mil | 0,6 a 0,7 kW |
| Estufa eléctrica | Lo que cueste la estufa | $480 mil | 1,8 kW |
| Pellet | $1,07 M | $135 mil | Casi nada |

1. Calentando solo el dormitorio: $87 mil el aire y $261 mil la estufa eléctrica.
2. 20 °C de 7 a 23 h y 18 de noche, todo el año. Luz a $276/kWh; pellet a $4.990 el saco. El aire rinde 3,0 en promedio (supuesto) y 2,6 en la peor noche.
3. **¿Más eficiente que el pellet?** Gasta menos energía, pero en plata empatan: $79 a $92 por kWh de calor el aire y $78 el pellet. En la pieza gana el aire porque no pide ducto ni sacos.
4. El empalme monofásico llega a 13 kW y la casa pide 18,3: una estufa eléctrica lo aprieta más.
5. En un corte el aire no funciona, porque el circuito 18 va sin respaldo.

## Precios (27-dic-2026)
1. Sodimac, 12.000 BTU: [Electrolux](https://www.sodimac.cl/sodimac-cl/articulo/127278456/aire-acondicionado-split-inverter-12000-btu) $319.990 (normal $549.990). El de 9.000 de la lista cuesta $299.990 (normal $469.990).
2. Sodimac, 24.000 BTU: [Midea Comfee](https://www.sodimac.cl/sodimac-cl/articulo/152207495/aire-acondicionado-split-inverter-comfee-24000-btuh) $599.990, [EcoMaster](https://www.sodimac.cl/sodimac-cl/articulo/156890899/aire-acondicionado-split-inverter-ecomaster-24000-btu) $749.990. El rango de Franklin ($600 a $900 mil) está bien.
3. Instalación, $149.990 (Sodimac; confirmar que llegan a Casablanca).

## Por qué 12.000 y no 9.000
Con frío un aire entrega menos: el [Bosch de 12.000](https://www.bosch-homecomfort.com/us/media/country_pool/documents/engineering-submittal-sheets/ductless-minisplits/12k_single_zone_regular_wall_ess_en_01.2026.pdf) baja 22 % entre 7 °C y -3 °C. Con esa baja, uno de 9.000 ([2,67 kW en la ficha de Midea](https://www.midea.com/ar/aire-acondicionado-residencial/splits/aire-acondicionado-split-inverter-r-32.msnic-09h-gn81f)) daría 2,1 kW: alcanza para el dormitorio y queda justo para la suite, que no tiene puerta entre dormitorio, paso y vestidor. Uno de 12.000 daría 2,8.

## Dejar listo antes de cerrar los muros, en las tres piezas
1. Cable del circuito 18, cañería de cobre y desagüe con caída. El enchufe solo no basta: después habría que abrir la pared.
2. **Falta el lugar de las máquinas de afuera**, a 1 m o más de los balones de gas. El aire del dormitorio principal está dibujado en un muro interior: moverlo a un muro que dé afuera acorta la cañería.

## Supuestos y vacíos
- Aire colado supuesto en 0,6 renovaciones por hora → impacto: medio → se cierra con las terminaciones y los sellos.
- La baja con frío y el rendimiento son de un Bosch vendido en Estados Unidos → impacto: medio → pedir la ficha del equipo que se compre.
- Techo con 12 cm de lana bajo vigas de acero, U 0,35 supuesto → impacto: bajo.
