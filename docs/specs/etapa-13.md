# Etapa 13: tienda

**Regla de fondo.** Se vende pintura, nunca ventaja. Nada de cajas, sorteos ni moneda inventada: precio en dólares, y lo que ves es lo que te llevas.

## Cómo se compra
1. **Vitrina.** Diez pinturas. Al tocar una te la pruebas en 3D, en cualquier arma o carro, aunque no tengas cuenta.
2. **Confirmar.** Una pantalla aparte dice qué es, cuánto cuesta, que es un solo pago y cómo se devuelve.
3. **Pagar.** En la página de quien cobra. Aquí nunca pasa una tarjeta.
4. **Al volver.** La entrega la decide el aviso firmado de quien cobra, no la página a la que regresas.
5. **Recibo y devolución.** En «Mis compras». Siete días para devolverla con un botón, sin dar explicaciones.

Una pintura sirve en todas las armas y todos los carros. Los bots no usan lo que se vende.

## Para que nadie salga perdiendo
| Si pasa esto | Se hace esto |
|---|---|
| El aviso llega dos veces | Se entrega una sola |
| Alguien paga dos veces lo mismo | El segundo pago se devuelve solo |
| Borra la cuenta mientras paga | El dinero se devuelve solo |
| El aviso trae otro precio o una firma mala | No se entrega, y queda anotado |
| Quien cobra está caído | La compra o la devolución queda como estaba, y se dice |
| Compra demasiado | Hay un tope de $50 en 30 días por cuenta |
| Devuelve a cada rato | Tres devoluciones solas en 90 días; después lo ve una persona |

Al borrar la cuenta se borra todo, menos los recibos, que quedan sin nombre porque son dinero.

## Quién cobra
Todavía nadie. `servidor/tienda.ts` define lo que debe saber hacer (`Cobro`: abrir la página de pago, devolver y leer un aviso firmado) y trae uno de ensayo que recorre todo el camino sin mover dinero:

`COBRO=ensayo CUENTAS=/tmp/ensayo.db bun run servidor`

Ese ensayo regala lo que se «compra»: no se usa con gente. Sin `COBRO`, la tienda no aparece.

## Por decidir antes de abrir
- Quién cobra. Tiene que aceptar juegos y compradores menores de edad, o la tienda pedirá mayoría de edad.
- Los precios. Los de ahora ($1.99 y $2.99) son de ensayo. Bajo dos dólares, la tarifa fija de cobrar se come buena parte.
- Las diez pinturas.
- Términos, privacidad y reglas para menores, con alguien que sepa de leyes.

**Falta:** una compra de verdad que entre, se entregue y se devuelva. Hasta entonces esta etapa no está lista.
