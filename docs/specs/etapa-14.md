# Etapa 14: ensayo general y apertura

**Regla de fondo.** Aquí no entra nada nuevo a la pelea: solo arreglar, balancear y estar listos para que llegue gente.

## Lo que ya está
- **Entrar es jugar.** Quien abre el juego por primera vez ya está adentro de una partida. Nadie lo toca y el reloj espera hasta que se mueva o mire. La segunda vez sale el menú.
- **Si el servidor cae, la partida sigue** en el mismo aparato, contra bots, con el mismo modo, mapa y marcador. Las ligas se anulan sin quitar puntos.
- **Inglés.** Sale solo según el idioma del aparato y se cambia en Ajustes. El diccionario está en `src/idiomas/en.json`; `bun run humo:ingles` recorre los diez modos y falla si queda español a la vista. Los nombres propios (mapas, ligas, bailes, pinturas) no se traducen.
- **Copias de seguridad** cada seis horas, revisadas al hacerse, por 14 días.
- **Avisos** si el servidor se cae, va lento o vuelve, desde otra máquina.
- **Mudanza ensayada** entre dos servidores en cada cambio (`pruebas/mudanza.test.ts`).
- **Tráiler** grabado del propio juego con `herramientas/trailer.mts`.

El paso a paso del servidor está en [servidor.md](../servidor.md).

## Balance
`bun run parejo` ahora dice la ventaja media por partida con su margen, porque diez partidas engañan. Con 60 a 120 partidas de bots por mapa, equipos, bandera y SWAT salen parejos. «Agarra la bola» en El Patio daba 16 puntos de ventaja al azul: desde ahora solo se sale del lado propio al empezar, y la ventaja bajó a 3,5 ± 3,4.

Con 64 jugadores simulados el servidor usa 7,4 % de un núcleo en todos contra todos y 9,7 % en territorios.

## Lo que falta para abrir
| Qué | Quién |
|---|---|
| Una máquina y un dominio (las llaves de las cuentas quedan amarradas al dominio) | Por decidir |
| Dos semanas con gente de verdad y sin caídas graves | La beta |
| Licencia del arte, nombres de las ligas, quién cobra, precios | Por decidir |
| El día de apertura | Por decidir |

Mientras no pasen las dos semanas con gente, esta etapa no está lista.
