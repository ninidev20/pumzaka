# Para quien programe aquí (persona o agente)

- Todo en español: código, textos, commits y PR. Tuteo de Panamá en lo que lee el jugador.
- Bun para todo. Svelte para la interfaz. El mundo 3D es motor propio en WebGL 2 con respaldo WebGL 1: no metas three.js.
- **El presupuesto de carga manda:** 500 KB comprimidos como tope duro (`herramientas/pesar.ts`), menos de 3 s hasta el primer tiro.
- `src/nucleo` no toca el navegador, la hora ni `Math.random`: la misma semilla y las mismas entradas dan la misma partida. Lo corre también el servidor.
- Los bots devuelven la misma `Entrada` que una persona. No les des datos que un jugador no tendría.
- Nada cosmético cambia la caja de golpe, el daño ni lo fácil que es ver a alguien.
- Cuentas y pagos, cuando lleguen, con herramientas abiertas y propias de NiniDev20.
- Nunca subas secretos. Ramas y PR; nunca `push --force`.
- Revisa la interfaz a 320, 360 y 390 px, y acostado a 780×360.
- Antes de decir que algo quedó: `bun run check`, `bun test pruebas`, `bun run build` y los cuatro `humo`, y mira las fotos.
