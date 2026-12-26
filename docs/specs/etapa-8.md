# Etapa 8: cuentas y casillero

**Regla de fondo.** Se juega sin cuenta. La cuenta solo guarda lo ganado y te deja tener amigos, y de cada persona se sabe lo mínimo.

## Niveles y retos
- Cada partida deja experiencia: por pelear, por ganar y por el tiempo jugado, hasta 600. Estar parado no paga.
- Cada nivel abre una cosa del armario, hasta el 31. Lo cerrado se puede probar en el armario, pero no llevar a la partida.
- Hay tres retos al día, iguales para todo el mundo, que cambian a medianoche de Panamá.
- `src/nucleo/progreso.ts` hace la cuenta igual en el navegador y en el servidor. Los premios son una lista a la que solo se agrega al final.

## Entrar
- Con la llave del aparato (huella, cara o PIN). No se pide correo ni contraseña. Lo revisa [SimpleWebAuthn](https://simplewebauthn.dev).
- Para otro aparato que no comparte tus llaves hay un código de ocho letras: dura cinco minutos y sirve una vez.
- Las llaves quedan amarradas al dominio de la página. **Cambiar de dominio después deja a todos afuera**, así que hay que escogerlo antes de abrir.
- Quien pierde su única llave y no tiene otro aparato adentro pierde la cuenta. Por eso se pide agregar una segunda. Entrar con Google o Discord taparía ese hueco y está por decidirse.

## A quién se le cree
| Qué | Quién lo cuenta |
|---|---|
| Partida en línea con cuenta | El servidor |
| Partida contra bots con cuenta | El navegador, con tope de 1500 al día y sin ir más rápido que el reloj |
| Sin cuenta | El navegador. Al crear la cuenta pasa una sola vez, con tope |

Alcanza porque lo que se abre es gratis y las ligas no usan el nivel. **Lo que se venda en la etapa 13 no puede salir de aquí:** tiene que vivir solo en el servidor.

## Amigos
Se agregan por código, sin buscador de nombres. Pueden ver cuándo juegas y entrar a tu sala, y eso se apaga con un botón. A quien bloqueas no se le avisa.

## Datos
- Se guarda: apodo, lo que llevas puesto, progreso, amigos, la parte pública de tus llaves y la huella de tus sesiones.
- Se pueden bajar en un archivo y borrar al instante, sin copia escondida. Las copias de seguridad de la etapa 14 tienen que respetar esto.

## Encenderlas
`CUENTAS=/ruta/cuentas.db bun servidor/index.ts`. Sin esa variable se juega igual y no aparece nada de cuentas. `ORIGENES` lleva las páginas permitidas, separadas por comas.

**Falta:** probarlo con un celular y una computadora de verdad, y decidir si también se entra con Google y Discord.
