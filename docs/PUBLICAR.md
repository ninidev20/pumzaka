# Publicar en ninidev20.dev/pumzaka

Esto pone en la web la página **y las partidas en línea**: con gente al azar, por modo o «lo que sea», y con amigos por enlace. Las cuentas y las ligas no salen hasta montar el [servidor propio](servidor.md).

En la cuenta de Cloudflare de NiniDev20, **Workers & Pages → Create → Import a repository**, y elegir `ninidev20/pumzaka`:

| Campo | Valor |
|---|---|
| Nombre del Worker | `pumzaka` |
| Rama de producción | `main` |
| Build command | `bun run build:cf` |
| Deploy command | `bunx cf deploy` |

No lleva secretos. Desde ahí, cada fusión a `main` se publica sola. Al publicar se cortan las partidas abiertas: quien estaba jugando sigue contra bots en su aparato.

## Cómo va lo en línea

- `servidor/nube.ts` es la puerta: escoge la sala **antes** de abrir el WebSocket, por eso la dirección lleva `?modo=`, `?azar=1`, `?crear=1` o `?sala=`.
- **Sala** (Durable Object): una partida, con las mismas reglas del servidor propio (`casa.ts` y `sala.ts`). Nace cerca del primero que entra. Se cierra sola 21 segundos después de quedarse sin gente, o 60 si es con enlace.
- **Lobby** (Durable Object): uno por lado del mundo (América, Europa y África, Asia y Oceanía). Manda a cada quien a la sala con más gente donde quepa. No guarda nada: si se reinicia, los avisos de las salas lo vuelven a llenar.
- Si no se puede entrar en línea, quien le dio a «Jugar» juega contra bots.

Para probarlo en tu máquina con el motor real de Cloudflare: `bun run nube [jugadores] [segundos] [modo]`.

## Cuánto gasta

Cada jugador manda 30 mensajes por segundo y Cloudflare cuenta 20 mensajes como una petición: unas 5.400 por hora. Cada sala abierta gasta unos 461 GB-s por hora, tenga uno o veinticuatro jugadores. Con los [precios](https://developers.cloudflare.com/durable-objects/platform/pricing/) de diciembre de 2026:

| Plan | Incluye | Después |
|---|---|---|
| Free | unas 18 horas de jugador y 28 horas de sala **al día** | lo en línea falla hasta las 7 p. m. de Panamá; no cobra |
| Paid (5 USD al mes) | unas 185 horas de jugador y 868 horas de sala **al mes** | menos de un centavo por hora de sala o de jugador |

Son cuentas hechas con el papel, no con una factura.
