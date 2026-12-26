# Etapa 5: equipos, tres mapas y más armas

**Regla de fondo.** Un solo sistema de reglas (`src/nucleo/reglas.ts`): cada modo es una ficha con su meta, su reloj y lo que cambia. Los bots, el servidor y la pantalla leen la misma ficha.

## Modos
| Modo | Se gana | Cambia |
|---|---|---|
| Todos contra todos | 25 bajas | — |
| Por equipos, 4 contra 4 | 50 bajas del equipo | Sin daño entre compañeros |
| Captura la bandera | 3 capturas | Con la bandera corres menos; si se cae, vuelve sola |
| Agarra la bola | 100 segundos con ella | Con la bola no disparas; se pasa o se lanza |
| SWAT | 40 bajas del equipo | Solo rifle y pistola; a la cabeza es baja |

## Armas
Metralleta, rifle, escopeta, pistola, sniper y bazuca. Se llevan tres, más dos granadas.

## Mapas
- **El Patio:** contenedores a la orilla del Canal, al atardecer.
- **Casco Viejo:** plaza con glorieta, casas de balcón de dos pisos y un muro viejo, a pleno sol.
- **La Quebrada:** río hundido, puente de piedra, ruina y rancho en alto, con neblina.

Casco Viejo y La Quebrada son iguales de media vuelta (`Piezas.par`), así que lo que tiene un equipo lo tiene el otro. Cada mapa trae su aire (`src/motor/cielo.ts`), su luz horneada y sus adornos (`src/motor/adornos.ts`).

## Medido el 26 de diciembre de 2026
`bun run parejo` juega diez partidas de bots por modo y mapa y suma los puntos de cada lado. Encontró que en El Patio un equipo hacía casi el triple de puntos con la bola; se movieron las bases y la bola, y ahora ningún mapa pasa de 1,4 a 1. En la etapa 6 la bandera de El Patio se volvió a inclinar (los bots dejaron de intentar saltos imposibles) y se movió una base: 131 a 124 capturas en 60 partidas.

Primera carga con los tres mapas: 179 KB con gzip (tope: 500 KB).

**Falta:** gente de verdad en cada modo.
