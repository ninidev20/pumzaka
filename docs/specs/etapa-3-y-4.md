# Etapas 3 y 4: servidor propio y todos contra todos en línea

**Regla de fondo.** El servidor manda. El navegador solo dice qué quiere hacer (caminar, mirar, disparar); dónde quedas, a quién le das y cuánta vida tienes lo decide el servidor.

## Cómo viaja
- 60 pasos por segundo en el servidor y 30 fotos por segundo hacia cada quien, en binario por WebSocket.
- **Tus pasos no esperan.** El navegador corre la misma función de movimiento y, cuando llega la foto, vuelve a empezar desde ahí con lo que el servidor todavía no ha visto.
- **Le das a lo que ves.** El servidor recuerda dónde estaba cada quien y revisa el tiro contra ese momento, hasta un tercio de segundo atrás. Con más retraso que eso ya no se compensa.
- El desvío de cada bala sale de la semilla, del jugador y de su cuenta de tiros, así el trazo que ves es el de verdad.

## Salas
- «Jugar» te mete a la sala abierta con más gente. Si no hay, abre una y la llenan los bots, que se levantan cuando llega gente. Salen marcados como «bot».
- «Con amigos» abre una sala que solo se encuentra con su enlace (`#sala=ABCDE`).
- Si se te cae la red, tu puesto se guarda 20 segundos. Quieto 90 segundos, sales.
- Entre partidas hay 10 segundos de podio.

## Para que nadie la pase mal
- No hay texto libre: ocho frases fijas, con freno.
- Filtro de apodos, callar y reportar. El reporte guarda apodos, sala y puntaje; nunca la dirección de red.

## Correrlo
```sh
bun run build && bun run servidor    # http://localhost:8787, página y servidor juntos
bun run carga 64 25                  # 64 jugadores simulados por 25 segundos
bun run humo:red                     # el juego compilado contra el servidor
```
Variables: `PUERTO`, `SALAS` (tope), `POR_IP`, `ORIGENES` (lista de páginas permitidas), `DETRAS_DE_PROXY=1`, `REPORTES` (archivo).

## Medido el 26 de diciembre de 2026, en la máquina de pruebas
| Qué | Meta | Medido |
|---|---|---|
| 64 jugadores en 8 partidas | menos de 60 % de CPU | 8,5 % de un núcleo, 65 MB |
| Bajada y subida por jugador | — | 8,2 KB/s y 0,8 KB/s |
| Tirones propios con 45 ms de ida y 15 de brinco | 0 | 0 en 25 segundos |
| Acierto a un blanco que corre, con 70 ms de ida | — | 24 de 24; sin compensar, 3 de 24 |

**Falta:** la máquina definitiva, la espera real desde Panamá, gente de verdad.
