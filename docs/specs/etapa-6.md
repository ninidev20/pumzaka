# Etapa 6: zombis

**Regla de fondo.** Un zombi es un `Jugador` más: choca, recibe tiros y viaja por la red igual que la gente. Son 18 puestos fijos que se reutilizan, así nadie entra ni sale de la lista a mitad de la partida.

## Cómo se juega
De 1 a 4 personas, en los tres mapas. Solo, puedes llevar hasta tres bots de compañeros. En línea no hay bots de relleno: la sala es de cuatro.

- Arrancas con pistola y dos granadas. Pegar da 10 puntos, tumbar 50, a la cabeza 50 más, acabar la oleada 150.
- Los **puestos** venden armas, granadas, Sancocho (aguantas la mitad más) y Taller (tu arma pega el doble). Se compra con F, con X en el control o con el botón amarillo en el celular.
- Sin vida quedas **tumbado**: disparas sentado 28 segundos y un compañero te levanta parándose al lado. Si juegas solo, te levantas una vez por tu cuenta.
- Quien queda fuera vuelve al acabar la oleada. Se pierde cuando no queda nadie de pie.
- Los puntos son de la partida: no se compran, no se guardan y no tienen que ver con la tienda.

## Quiénes salen
| | Desde | Qué hace |
|---|---|---|
| Trasnochado | 1 | Camina y da manotazos |
| Desvelado | 2 | Corre, aguanta poco |
| Pesado | 4 | Lento, aguanta mucho y pega duro |
| Don Lunes | cada 5 | El jefe: un despertador furioso con corbata. Su pisotón se esquiva saltando |

Son gente con sueño y en pijama: sin sangre ni miembros sueltos. Los nombres son una propuesta.

## Cómo piensan
`src/nucleo/manada.ts` calcula un solo mapa de distancias desde toda la gente en pie y cada zombi baja por él. Cuesta unos 0,04 ms por tic con la horda completa. Todo sitio donde alguien pueda pararse tiene que ser alcanzable: por eso hay topes invisibles sobre los techos que no llevan a ningún lado.

## Medido el 26 de diciembre de 2026
- Bots en los tres mapas: solos llegan a la oleada 4 a 6 (3 a 5 minutos); de a cuatro, a la 7 a 10 (6 a 10 minutos).
- En línea con cuatro simulados y 40 ms de ida: los zombis se ven a menos de 2,5 m de donde el servidor los tiene, siempre.
- Primera carga: 189 KB con gzip (tope: 500 KB).

**Falta:** cuatro personas de verdad, y ver cuántos cuadros por segundo da un celular con 18 zombis encima.
