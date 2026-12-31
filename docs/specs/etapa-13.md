# Etapa 13: tienda

**Regla de fondo.** Se vende pintura, nunca ventaja. Nada de cajas ni sorteos: ves lo que te llevas y cuánto es en dólares.

Se paga con **ninarios**, la moneda de la cuenta NiniDev20: el mismo saldo sirve en todos sus juegos con tienda. El saldo, las compras y los precios viven en [ninidev20.dev](https://github.com/ninidev20/ninidev20.dev); este repositorio solo pone las pantallas. **La venta está apagada.**

## Cómo se compra
1. **Vitrina.** Diez pinturas. Al tocar una te la pruebas en 3D, en cualquier arma o carro, aunque no tengas cuenta.
2. **Entrar.** Comprar pide la cuenta NiniDev20. Entras y vuelves a la tienda.
3. **Monedas.** Cinco paquetes a precio fijo, en la página de quien cobra. Aquí nunca pasa una tarjeta. Las monedas las abona un aviso firmado, no la página a la que regresas.
4. **Confirmar.** Una pantalla aparte dice cuánto es en monedas y en dólares, cuánto te queda y cómo se devuelve.
5. **Mis compras.** Siete días para devolver una pintura con un botón y recuperar tus monedas. Comprar monedas es una compra final, salvo cuando la ley exija devolver el dinero; si algo falla, se escribe a hola@ninidev20.dev.

Una pintura sirve en todas las armas y todos los carros. Los bots no usan lo que se vende.

## El pase
Treinta días, un premio fijo cada uno, y diez más que son libres para todo el mundo. La primera temporada se llama Carnaval y cuesta 500 ninarios. **También está apagado:** sin fecha de inicio en la cuenta NiniDev20, el botón ni sale.

1. **Se ve entero antes de pagar.** Las cuarenta casillas están a la vista y cada premio se prueba en 3D.
2. **No entrar no castiga.** Lo de cada día se acumula, y quien lo compra tarde recibe también lo de los días que ya pasaron. Al terminar, su dueño todavía recoge lo suyo.
3. **Los días los cuenta la cuenta**, no el reloj del aparato.
4. **Se devuelve** en 7 días si no se ha recogido un premio pagado, y se avisa antes de recoger el primero.
5. **No se renueva solo**, no se venden niveles para adelantarlo y ningún premio cambia la pelea.

Trae siete pinturas, ocho mudas, ocho espráis, cuatro bailes, cuatro efectos, cuatro bocinas y 250 ninarios entre las dos filas: menos de lo que cuesta, para que no se pague solo el siguiente. Una casilla se llama por lo que es (`espray-8` es el espray 8 de `galas.ts`), así que esos números no se cambian nunca. Una temporada nueva agrega lo suyo al final de cada lista.

## Las piezas
- `src/interfaz/Pase.svelte` es la pantalla del pase y `src/nucleo/pase.ts` lee lo que manda la cuenta. El calendario que vale es el de ninidev20.dev; el de aquí es para la vitrina y las pruebas.
- `src/red/nini.ts` habla con la cuenta. Solo busca cuenta donde el juego está publicado, en `/pumzaka`; en un archivo suelto o en un servidor propio no hay tienda.
- `src/interfaz/Tienda.svelte` son las pantallas y `src/nucleo/tienda.ts` dice qué pintura es cada cosa.
- `src/arte/llega.ts` recibe el arte definitivo después de arrancar y reemplaza al relleno: así el dibujo no está en el código abierto ni frena la primera carga. Lo empaca `herramientas/empacar.ts`.
- `bun pruebas/cuenta-falsa.ts` abre el juego en `localhost:8126/pumzaka/` con una cuenta y un cobro de mentira. `localhost:8126/dia?n=7` pone el pase en el día 7.

## Qué se puede falsificar
Todo lo que corre en el navegador se puede cambiar: alguien puede ponerse cualquier pintura en su propia pantalla. No puede inventarse monedas ni compras, porque esas se cuentan en la cuenta y no aquí. **Nada que dé monedas puede salir de lo que diga el juego.**

En las partidas en línea nadie más ve lo comprado todavía: el servidor propio tendrá que preguntarle a la cuenta NiniDev20 qué tiene cada quien. Mientras no lo haga, lo de la tienda se quita al entrar.

## Por decidir antes de abrir
- Que quien cobre confirme que acepta monedas y pase en un juego que también juegan menores.
- El precio de las pinturas: 250 y 500 ninarios son una propuesta. Los paquetes ya están decididos: 250 por 2.99, 500 por 4.99, 1000 por 8.99, 2500 por 19.99 y 5500 por 39.99 USD.
- Cuándo empieza la primera temporada.
- La licencia del arte.
- Términos y reglas para menores, con alguien que sepa de leyes.

**Falta:** una compra de verdad que entre, se entregue y se devuelva. Hasta entonces esta etapa no está lista.
