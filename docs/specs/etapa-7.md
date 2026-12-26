# Etapa 7: arte y skins

**Regla de fondo.** Nada de lo que se lleva puesto cambia la pelea. La ropa no toca el tamaño, la silueta ni el color del equipo, y hay una prueba que juega la misma partida vestida y sencilla y exige el mismo resultado.

## Qué se puede llevar
| | Cuántos | Dónde se ve |
|---|---|---|
| Personajes | 4, con tres mudas cada uno | Todos te ven así |
| Pinturas | 10, y cada arma lleva la suya | En tu mano, en la de los demás y en el trazo de la bala |
| Bailes | 5 | Al bailar y al celebrar una baja |
| Efectos | 5 | Cuando tumbas a alguien |
| Espráis | 8 | En la pared o el piso, uno por persona, cada tres segundos |

Por ahora todo está abierto para todos. Cómo se gana cada cosa es de la etapa 8.

## Cómo está hecho
- **La lista** vive en `src/nucleo/galas.ts`: una `Gala` son nueve números. El servidor revisa que existan y los reparte; ni las reglas ni los bots los leen.
- **Los dibujos** viven en `src/arte/pintas.ts`, hechos con código: no se descarga ninguna imagen. Cada pintura mide 128 × 64 y usa 16 colores.
- **Sobre el arma** el dibujo se proyecta por los lados, así una misma pintura sirve para las seis armas y todos los píxeles miden lo mismo. De lejos se suaviza.
- **Los espráis en línea** los coloca el servidor: mira la pared por su cuenta, así nadie pinta donde no está.
- **El armario** (`src/interfaz/Armario.svelte`) enseña el arma, el baile o el efecto en 3D mientras lo cambias.

## Medido el 26 de diciembre de 2026
- Primera carga: 202 KB con gzip (tope: 500 KB).

**Falta:** decidir cómo se licencia el arte. Mientras tanto, `src/arte/` trae dibujos de relleno. Y falta que alguien reconozca el juego por una captura.
