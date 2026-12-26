# Etapa 9: carros y tanques

**Regla de fondo.** Un carro es parte de la partida, como la bandera: se mueve en `src/nucleo/carros.ts` con las mismas entradas que ya mandaba cada quien. El servidor decide y el navegador adelanta solo el carro que manejas.

## Cómo se juega
**Choques**, cinco contra cinco en La Chatarrera. Gana quien llegue a 40 bajas. Cada lado tiene pickups y un tanque; si uno revienta, sale otro en su sitio a los catorce segundos.

| | Vida | Velocidad | Gente | Para qué |
|---|---|---|---|---|
| Pickup | 440 | 61 km/h, 85 con turbo | Uno maneja, dos disparan desde la paila | Atropellar, saltar y llevar gente |
| Tanque | 900 | 31 km/h | Uno maneja, otro dispara | Reventar carros |

- Te subes y te bajas con F, con X en el control o con el botón amarillo en el celular. Primero se ocupa el timón.
- El pickup tiene turbo, freno de mano para derrapar y bocina. El tanque apunta la torre con la mirada: el círculo muestra adónde va a dar de verdad.
- Quien maneja se ve en tercera persona. En la paila sigues en primera, porque ahí se apunta.
- Atropellar hace daño según la rapidez. A los tuyos solo los empuja.

## A pie también se gana
Todos salen con bazuca. Cuatro cohetes revientan un pickup y seis un tanque. La gente de la paila va descubierta, los cuartos y las tarimas no dejan entrar carros, y el tanque no puede apuntar hacia abajo de cerca.

## Lo estético
El casillero suma la hoja Carro: diez pinturas (las mismas de las armas) y cinco bocinas. El carro se pinta con lo de quien lo maneja. No cambia ni la vida, ni la velocidad, ni el tamaño.

## Medido el 26 de diciembre de 2026
- Diez partidas de bots: 364 a 371 bajas entre los dos lados, unos 203 segundos cada una.
- Manejando con 0, 45 y 90 ms de ida: ninguna corrección del carro propio y ningún salto mayor de 11 cm.
- Servidor lleno con 64 jugadores simulados en siete salas de choques: 13,2 % de un núcleo y 90 MB (tope: 60 %).
- Primera carga: 264 KB con gzip (tope: 500 KB).

**Falta:** que alguien maneje y diga si es divertido sin enemigos cerca, y ver los cuadros por segundo en un celular.
