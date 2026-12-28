# Cotización de la estructura

**La estructura cambió ese mismo día (V59: fierro en el living y techo de los autos, Metalcon en el resto).** La lista de corte de abajo ya es la de la V59: la casa pide la mitad del fierro (2.400 kg contra 4.770) y el techo de los autos, lo mismo. Los proveedores siguen sirviendo; los montos de «Resultado» y «A quién comprarle» son de la V58, y ya no se necesitan paneles SIP. Falta sumar a quien monte Metalcon (en la lista, $24.000 el m² estimado) y las cruces son de 16, 22 y 25 mm.

Búsqueda del 28-dic-2026 (pedido de Andrés: «varios proveedores y precios mas convenientes»), para la V58. La hicieron tres agentes investigadores y se comprobó cada precio en la tienda. Todo con IVA. **No se compra nada sin los planos firmados por el calculista.**

## Resultado
1. La obra baja de $220,0 M a **$218,7 M** ($244,9 M con imprevistos).
2. Los precios nuevos ahorran $2,2 M. Se descuentan dos correcciones a la lista, que suben $0,8 M: las barras se cuentan cortando las piezas (un pilar de 3,04 m gasta una barra de 6 m) y el hormigón es HN30, que es el G25 del plano (el HN25 de antes equivale a un G20).
3. Lo que más pesa no tiene precio publicado: **el montaje, $25,5 M**. Son $3.800 por kilo × 6.710 kg, del MINVU. No se baja sin tres cotizaciones.

## A quién comprarle
| Qué | Dónde | Cuánto | Ojo |
|---|---|---|---|
| Todo el acero: tubos, vigas IPE, plancha y barras de las cruces | **Kupfer** (Viña, El Salto) | $9.810.000 + $152.000 de envío a Casablanca, según su carro | No descargan el camión. Pocas IPE: 5 de 240 y 3 de 200 en todo Chile. De la barra de 25 mm muestra 3 y se necesitan 5 |
| Fierro de 10 mm, poliestireno, y de paso moldaje, polietileno y espuma | **AguaClima** (Curacaví) | $2.372.000 el fierro, $825.000 el poliestireno | Falta el precio del envío. Poliestireno: tenía 16 packs de 33 |
| Malla C-188 | **Prodalam** | $634.000 + $31.000 de envío | Oferta; normal, $675.000 |
| Paneles SIP | **Megapanel** (Algarrobo) | $2.678.000; en oferta, $2.422.000 | Falta el envío |

Más barato en algunas piezas, pero repartido: Cáceres Hermanos en el tubo de 150 × 50 (−$213.000) y Proexi en tres pilares (−$122.000). Los dos están en Santiago y hay que sumar otro flete. De los tubos grandes, Proexi no tenía cantidad suficiente (29 de 40, 9 de 13 y 1 de 6). Están como opciones en la lista.

## A quién pedirle precio
1. **Montaje del acero** (fabricar, pintar y montar). Pedir dos precios en la misma cotización: con el acero incluido y sin él. Con el acero incluido conviene bajo unos **$5.300 por kilo**, con IVA. Si el que monta factura en vez de dar boleta, la lista sube $4,8 M.
   - Primero: **Galpoven** (Melipilla, ventas@galpoven.cl, +56 9 3719 1729), **Equipo Neotec** (Curacaví, contacto@equiponeotec.cl, +56 9 5443 2091), **Quebrado** (Quilpué, +56 9 9909 7113).
   - Después: Luis Medina (Maipú, +56 9 9680 1956), WYG (+56 9 9331 1397), CLG (+56 9 9327 1587), LR Montajes (+56 9 5512 4647).
2. **Hormigón premezclado**, 53 m³ de G25 en casa y autos. Nadie publica precio puesto en Casablanca; el de la lista ($151.000 el m³) es de Santiago. Transex (Concón, +56 9 7332 1884), Cbb (Concón, +56 9 9532 8579), Polpaico (Placilla, 600 620 6200).
3. **Envío a Casablanca:** AguaClima (+56 9 3443 9026) y Megapanel (+56 9 7588 3000).

## Lista de corte
Es lo que pide un proveedor para cotizar. Se vuelve a sacar con `node docs/materiales/cortes.mjs`.

| Perfil | Piezas (metros) | Barras de 6 m |
|---|---|---|
| 150 × 50 × 3 | 6 de 7,30 (soldadas) · 3 de 5,40 · 9 de 6,04 · 2 de 4,73 · 1 de 2,98 | 23 |
| 200 × 100 × 4 | 1 de 9,00 (soldada) · 2 de 6,04 · 1 de 4,52 · 1 de 3,16 · 1 de 1,80 | 6 |
| 100 × 100 × 4 | 1 de 3,37 · 1 de 3,26 · 1 de 3,04 · 1 de 2,91 · 1 de 2,86 · 3 de 2,66 | 5 |
| 75 × 75 × 4 | 1 de 3,20 · 2 de 3,04 | 3 |
| 150 × 100 × 5 | 3 de 3,74 | 3 |
| 150 × 150 × 4 | 2 de 3,71 · 2 de 3,01 | 4 |
| 40 × 40 × 2 | 5 de 7,06 (soldadas) · 8 de 4,80 · 1 de 0,95 · 1 de 0,87 | 13 |
| 100 × 50 × 3 | 1 de 1,32 | 1 |
| IPE 240 | 1 de 9,00 (soldada) · 1 de 5,30 | 3 |
| IPE 200 | 2 de 11,86 | 2 de 12 m |
| Barra lisa | cruces de 16, 19 y 25 mm | 24, 5 y 5 |
| Plancha A36 de 10 mm | placas, 504 kg | 1 de 2,44 × 3,00 m |

## Lo que confirma el calculista
1. Dónde se sueldan las piezas de más de 6 m. En 75 × 75 y 100 × 100 sobra casi media barra: unos centímetros menos de pilar bajarían la cuenta.
2. Hormigón HN30 en la fundación y barras lisas de 15,9 mm (5/8") donde dice 16.
3. Si exige certificado de calidad del tubo. Kupfer dice ASTM A36 y Prodalam A500; hay vigas IPE con norma chilena NCh203, más caras.

Los precios y sus links: `precios/cotizacion-estructura.json`, `estructura.json`, `v53.json`, `v57.json` y `v58.json`. Vencen rápido: releerlos antes de comprar.
