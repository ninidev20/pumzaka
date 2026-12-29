# Etapa 6: zombis

**Regla de fondo.** Un zombi es un `Jugador` más: choca, recibe tiros y viaja por la red igual que la gente. Son 18 puestos fijos que se reutilizan, así nadie entra ni sale de la lista a mitad de la partida.

## Cómo se juega
De 1 a 4 personas, en los tres mapas. Solo, puedes llevar hasta tres bots de compañeros. En línea no hay bots de relleno: la sala es de cuatro.

- Arrancas con pistola y dos granadas. Pegar da 10 puntos, tumbar 50, a la cabeza 50 más, acabar la oleada 150.
- Los **puestos** venden armas, granadas, Sancocho (aguantas la mitad más) y Taller (sube tu arma hasta tres niveles). Se compra con F, con X en el control o con el botón amarillo en el celular.
- Sin vida quedas **tumbado**: disparas sentado 28 segundos y un compañero te levanta parándose al lado. Si juegas solo, te levantas una vez por tu cuenta.
- Quien queda fuera vuelve al acabar la oleada, con sus armas y sus mejoras. Se pierde cuando no queda nadie de pie.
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

## Mejoras (29 de diciembre de 2026)
Quien lo probó pidió mejoras: «solamente llegan más y más enemigos», y quería ponerlas también en el campo. **El pedido es ese; cuáles son, cuánto cuestan y sus números son propuesta.** Todo vive en `src/nucleo/obras.ts`, `cartas.ts` y `zombis.ts`.

**En el campo.** Con B, el botón «Poner» o L3 se abre la bandeja; lo escogido queda 2,7 m adelante, donde se ve el círculo.
| | Puntos | Cuántas tiene cada quien | Qué hace |
|---|---|---|---|
| Barricada | 300 | 3 | Frena a los zombis; la gente y las balas pasan |
| Torreta | 900 | 1 | Dispara sola a 17 m. Pega según la oleada, así nunca sobra |
| Trampa | 500 | 2 | Da corriente a quien la pisa y lo aturde |

Se gastan y se arreglan solas si alguien se para al lado: rápido en el descanso, poquito peleando. La de más quita la más vieja.

**Una de tres.** Al acabar cada oleada salen tres mejoras de diez; cada una se acumula hasta tres veces y dura la partida. Quien no escoge se queda con la primera cuando llega la otra oleada. Las tres salen de la semilla, la persona y la oleada: servidor y navegador las sacan igual y no viajan.

**Taller.** Tres niveles por arma: 1500, 3000 y 5000 puntos; pega el doble, el triple y cuatro veces y media.

**Que se noten.** De cada puesto que te alcanza sube un hilo de luz por encima de las paredes. En el descanso (20 s) sale qué te conviene, a cuántos metros y por dónde.

**Oleadas distintas.** De la 3 en adelante, en rueda de cinco: estampida, soplados (revientan al caer y se llevan a los de al lado), Don Lunes, pesados y quincena (doble puntos). Se avisa cuál sigue.

**Medido** con `Bot` de quien empieza, 9 partidas por fila. Oleada a la que llega, antes y después:
| | Antes | Ahora |
|---|---|---|
| Solo, suave / normal / bravo | 8,8 / 4,8 / 3,3 | 12,4 / 7,4 / 4,9 |
| Con un compañero, normal | 8,6 | 14,3 |
| Cuatro, normal | sin medir | 19,3 |

Desde la 13 la vida sube más rápido y desde la 11 también pegan más, para que toda partida acabe. **Falta:** que lo juegue gente de verdad.
