# Revisión de expertos y plan por etapas

23-dic-2026, sobre la V23 (el arquitecto ya contó la puerta de la V24). Cinco expertos, agentes de IA: constructor civil, calefacción y energía, interiores, fotovoltaico y arquitecto. Informes completos y cálculos en `revision/`.
**Es una propuesta: falta que Andrés decida.** Nada de esto va en la página, que está abierta.

**Ojo: todo esto es sobre la casa en U (V23 a V25).** Desde la V27 la casa es un rectángulo de 171 m² (la U tenía 192), con otras piezas y otros muros. Los cálculos de `revision/calculos/` leen la V23 o la V24, que ya no están en `modelo/`: para repetirlos, sacarlas de git (`git show fd95b88:modelo/v23.json`).

## Qué sigue valiendo para el rectángulo (V30)

| Tema | Hoy |
|---|---|
| Permisos, compra de la parcela y plan regulador | **Vale.** DFL 2 tiene tope de 140 m²: la casa completa no califica |
| Resistencia al fuego de 30 minutos sobre 140 m² | **Vale** |
| Muro SIP con lana por fuera, aislar bajo el radier, splits sin piso radiante | **Vale** |
| Control solar en los vidrios al sol de la tarde | **Vale**; falta recalcular cuánto, con las ventanas de la V30 |
| Paneles: 9, o 13 con auto eléctrico | **Vale**; hay 15 dibujados |
| Zanja con dren entre el cerro y la casa | **Vale**: toda el agua del techo cae ahí |
| Girar el frente 15° hacia el norte | **Vale**; se decide con la parcela |
| Vigas largas del living | **Cambió:** son cinco de 8,80 m, ocultas, y necesitan un apoyo al medio o más altura. Lo define el calculista |
| Muros contra sismo en el frente del living | **Sigue abierto:** de 8,2 m, 6,6 son ventana |
| Distancia al cerro | **Sigue abierto:** el arquitecto pedía 3 m y hoy queda 1 m plano antes del talud |
| Hojas que se abren | **Resuelto:** 11, no 18 (`calculos/energia/aire_rectangulo.py`) |
| Tina, shower door, clóset de llegada y despensa | **Resuelto:** dibujados desde la V27 |
| Galería, patio, viga cruzada en y = 5,40, cortes en x = 4,20 y 18,40, entrada de la E1 | **Ya no aplica** |
| Costos y etapas | **Rehacer** |

## Qué cambia con la V25
Los informes no la conocían. Los costos de abajo no están recalculados.
1. **Entrada de la primera etapa:** era la puerta de vidrio al patio, que la V25 elimina. Si se construye por etapas, esa puerta se deja hasta terminar la E2 y después se cierra.
2. **Aire del living:** energía proponía fijas las ventanas del frente y abiertas las de la terraza. Ahora la de la terraza es fija, así que se abre una hoja en cada ventana del frente: se mantiene en 16 % del piso; sin eso baja a 10 %.
3. **Viga cruzada:** mide 42 cm y las otras 28, así que asomaría 14 cm bajo el cielo liso, o el cielo baja. Lo resuelve el calculista junto con el cielo.
4. **Sismo:** quedan 2,36 m de muro entero hacia la terraza. Podría sobrar uno de los dos marcos de acero.
5. **Costo:** 8,4 m² menos de vidrio, pero se suman el muro de madera, el cielo y los focos. Sin cotizar.
6. **Sol de la terraza:** el muro le quita cerca de una hora el 21 de junio (de 6,9 a 5,8 h) y nada a la mesa desde marzo.
7. **Salidas:** las dos puertas dan a la terraza, junto al quincho. Conviene una tercera al patio.

## Conclusión
1. **Los 60 millones alcanzan justo para una primera etapa de 77 m²**, si pagan solo la construcción y Andrés compra los materiales: dos dormitorios, un baño y cocina-comedor-estar de 26 m².
2. **No alcanzan si también pagan la parcela** (agua, fosa, luz, plataforma, proyectos y permiso): son $13 a 22 M más.
3. El precio es el punto débil: los valores del constructor están 24 % bajo el mercado. A precio de mercado la etapa costaría cerca de $75 M. No se parte sin tres cotizaciones.
4. La casa completa, con terraza, paneles y piscina, suma **$213 a 222 M**, sin terreno ni muebles a medida.

## Etapas (millones de hoy, con IVA)

| Etapa | Qué | m² acum. | Comprando Andrés | Con constructora |
|---|---|---|---|---|
| E0 | Estudios, permiso, plataforma, agua, fosa, luz | 0 | 13–22 | igual |
| **E1** | Dormitorios 2 y 3, baño 2, galería, y oficina + hall como cocina-estar (x 4,20–18,40; y 0–5,40) | 77 | **60** | 70–86 |
| E2 | Cocina, comedor, living, logia y puerta principal (x 18,40–25; y 0–10,20) | 144 | 55 | 64–79 |
| E3 | Suite con tina y ducha (x 0–4,20; y 0–11,40) | 192 | 43 | 50–62 |
| E4 | Terraza, techo único, autos, quincho y 10 paneles | 192 | 30 | 37 |
| E5 | Piscina | 192 | 9–18 | – |

- E3 y E4 se pueden invertir. Cada etapa debe poder ser la última.
- En la E1 se entra por la puerta de vidrio del patio. La lavadora va en el baño y la calefacción son dos splits.
- Los $60 M traen 12 % de imprevistos, radier sellado en vez de piso y marcos blancos atrás. Con todas las terminaciones, $64 M.
- Se probaron ocho primeras etapas. Las únicas bajo 60 con holgura (baño, oficina y cocina, $52 a 54 M) tienen un solo dormitorio de verdad.

## Qué dijo cada uno
1. **Constructor:** las vigas de 10 m del living no resisten; una viga cruzada lo arregla. Panel de 1,22: con plan de corte se pierde 13 %, sin plan 40 %.
2. **Energía:** panel SIP 114 con yeso contra fuego; la lana mineral sirve por fuego y ruido más que por frío, así que va por fuera y solo atrás y a los costados. Aislar bajo el radier solo se puede al principio. Se abren 18 hojas de 48. Splits, sin piso radiante. En verano el living llega a 34 °C cerrado y baja a 26 °C con control solar y ventanas abiertas.
3. **Interiores:** en la suite caben tina de 1,70 y ducha; en el baño 2, shower door de 1,20 × 0,80. El guardado no alcanza: faltan 4,5 m³ adentro y 6 afuera. Caben en el hall, la cocina y una bodega junto a los autos.
4. **Fotovoltaico:** 9 paneles, 13 con auto eléctrico. El techo de los autos alcanza: caben 10 de 585 W, y 15 si tapan un metro de la terraza. No hace falta otro techo.
5. **Arquitecto:** lo que sigue.

## Problemas de fondo
1. El terreno no es plano: hasta 4 m de desnivel bajo la casa según el plano de venta. Medir antes de cerrar el diseño.
2. Incendio: el bosque queda pegado a la galería. Tres metros sin nada que arda y bosque raleado hasta 30 m.
3. Faltan muros contra sismo en el frente del living y en el muro de la terraza: dos marcos de acero, unos $1,7 M (ya sumados). Lo define el calculista.
4. Toda el agua del techo cae hacia el cerro: zanja con dren atrás. Relacionado con la nota 6.
5. Poco sol en invierno. Girar el frente 15° hacia el norte da cerca de 50 % más, gratis (comprobado con un segundo cálculo).

## Cambios propuestos al plano (sin dibujar)
Obligatorios:
1. Galería: que ninguna ventana cruce x = 4,20, donde se corta la E1. Propuesta: tres de 2,44 m en vez de cinco (menos fuego y $1,2 M menos, pero se ve menos bosque: decide Andrés).
2. Viga cruzada en y = 5,40, de x 18,40 a 25, con 2,94 m libres. No toca los vidrios altos.
3. Marcos de acero en el muro de la terraza y en el frente del living.
4. Ventanas de baño más angostas: suite x 0,36–1,60; baño 2 x 11,42–12,24.
5. Cerro a 3 m del muro de atrás y no a 1,50.

Recomendables: correr 52 cm la ventana del living al patio (muro para la TV), clóset en el hall, vestidor en U y una vista de la E1.

## Permisos y terreno
1. No pide cambio de uso de suelo para la vivienda propia (LGUC, art. 55). Permiso por la casa completa y recepción por partes (OGUC 5.2.6); sin recepción no se puede habitar (LGUC, art. 145). Caduca si la obra para tres años (OGUC 1.4.17).
2. **El plan regulador del área rural está en consulta hasta el 7-ene-2027.** Una alternativa ponía a Melosilla como zona rural residencial; falta confirmar en cuál quedó.
3. Piscina a más de 1,5 m del vecino y paneles solares: sin permiso (OGUC 5.1.2).
4. DFL 2 tiene tope de 140 m²: la E1 califica, con la E2 se pierde. Sobre 140 m² la estructura debe resistir 30 minutos al fuego: hacerla así desde la E1.

Antes de firmar la compra: (1) ver un permiso y una recepción de otra casa del mismo loteo; si no hay, no firmar; (2) zona en el plan nuevo; (3) reglamento de la comunidad y si acepta etapas; (4) títulos, rol y certificado del SAG; (5) origen y litros de agua; (6) empalme de 40 A, levantamiento y suelo; (7) bosque nativo, acceso de bomberos y seguro.

## Decisiones de Andrés
1. ¿Los 60 pagan solo la construcción, o también la parcela? Recomendado: separarla.
2. ¿Partir por los dormitorios y vivir un tiempo sin living? Recomendado: sí.
3. ¿Compra y dirige él con un profesional por semana, o constructora? Recomendado: él; con constructora la E1 no cabe.
4. ¿Todo eléctrico y sin piso radiante? Recomendado: sí. Se define antes del radier.

## Supuestos y vacíos
- Precios sin cotizar → alto → tres cotizaciones de la E1.
- Desnivel, agua, luz y suelo de la parcela → alto → levantamiento y visita.
- Permisos en ese loteo y zona del plan → alto → Dirección de Obras y SEREMI.
- Vigas, marcos y machones → alto → ingeniero calculista.
- Sol sin contar cerro ni árboles → medio → medir en el terreno.

**Rehacer el resto:** `docs/revision/calculos/` (cada script se corre desde su carpeta): `energia/` calor y aire, `fotovoltaico/` paneles, `interiores/` guardado y pasos, `sol_giro.py` giro de la casa y `sol_muro.py` sombra del muro. El clima es de Open-Meteo (ERA5), NASA POWER y Global Solar Atlas, guardado en `datos/`. `interiores/precios.py` y `ficha.py` leen precios de tiendas en internet.

**Rehacer los costos:** `cd docs/revision/costos/arquitecto && python3 etapas.py` y `python3 plan.py` (usan los precios de `../constructor/cubicacion.py`).
