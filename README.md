# Pumzaka

Shooter frenético, gratis y en el navegador: abres el enlace y ya estás disparando. Es de la comunidad
[NiniDev20](https://github.com/ninidev20). Licencia AGPL-3.0-or-later.

- **Carga al instante.** Con 215 KB ya estás jugando. Todo el juego (cinco mapas, armas, carros, naves, personajes, sonido y música) pesa 365 KB, con el inglés incluido, comprimido.
- **Primera persona.** La tercera persona sale en el menú, al bailar, al celebrar y al manejar.
- **Solo se paga lo estético.** Nada que se compre cambia el daño, la vida, la velocidad ni lo que se ve del rival.

## Correrlo

```sh
bun install
bun run dev       # jugar en local
bun run build     # deja todo en dist/index.html y falla si pasa de 500 KB
bun run check     # tipos y Svelte
bun test pruebas  # reglas, mapa y bots
CUENTAS=cuentas.db bun run servidor  # servidor propio, con cuentas y ligas
bun herramientas/revisar.ts cuentas.db  # casos de puntería para que los mire una persona
bun run humo      # juega el juego compilado sin navegador (necesita xvfb y, una vez, bun run humo:prepara)
bun run humo:isla # lo mismo, volando y tomando zonas; también hay humo:ropero, humo:ultimo, humo:red, humo:estreno y humo:ingles
bun run parejo    # diez partidas de bots por modo y mapa: ¿es justo para los dos lados?
bun run hornear   # vuelve a calcular la luz del mapa: hazlo si cambias el mapa o el cielo
```

## Montarlo

- Con partidas en línea, con la cuenta NiniDev20 y sin ligas, en ninidev20.dev sobre Cloudflare: [docs/PUBLICAR.md](docs/PUBLICAR.md).
- Con cuentas y ligas, en un servidor propio: [docs/servidor.md](docs/servidor.md), para instalar, actualizar, copias de seguridad, avisos y mudanza.

## Por dónde anda

Ver [docs/ROADMAP.md](docs/ROADMAP.md). Las palabras del proyecto están en [GLOSSARY.md](GLOSSARY.md).
