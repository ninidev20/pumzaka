# Etapa 12: ligas

**Regla de fondo.** Cuatro contra cuatro, con cuenta y solo entre personas. Aquí no entra ningún bot, y nada de lo que se compra cambia un punto.

## Cómo se juega
- Dos ligas aparte: **Celular** (dedos) y **Mouse y control**. En la de celular el juego deja de escuchar teclado, mouse y control.
- Tocan tres modos al azar: equipos, bandera y SWAT.
- La fila junta a ocho de nivel parecido. Mientras más esperas, más lejos busca, hasta que entra cualquiera (unos dos minutos). Con los ocho arma los dos equipos más parejos de los 35 posibles.

## Cómo sube y baja el nivel
| Qué | Cómo |
|---|---|
| Colocación | Cinco partidas antes de tener liga |
| Ligas | Pelao, Buay, Priti, Fiera y Leyenda, con tres divisiones de 100 puntos cada una |
| La cima | Pumzaka, para los 50 mejores. Se enciende con 500 clasificados |
| Temporadas | Ocho semanas. Al empezar otra todos se acercan al medio y se vuelven a colocar |

Por debajo hay un nivel y una duda por persona (Glicko, llevado a equipos). Ganarle a un equipo mejor sube más. Al principio la duda es grande y cada partida mueve mucho.

La temporada cero es de prueba y no se acaba. La primera de verdad empieza cuando se pone `TEMPORADA_DESDE` en el servidor. Si hay poca gente, `LIGAS_HORARIO=19-22` abre las ligas solo a esas horas, en hora de Panamá, para que todos coincidan.

## Irse
- Pierdes la partida y esperas 5 minutos, luego 15, 60, 4 horas y un día. Baja un escalón por cada día sin irte.
- Si alguien se va en el primer minuto, la partida no cuenta para los demás.
- Si se va después, su equipo sigue y pierde la mitad de los puntos.
- Recargar la página o perder la señal no es irse: hay un minuto para volver al mismo puesto.
- El botón de salir avisa antes.

## Revisión de puntería
El servidor mide cinco cosas que una mano casi nunca hace: acertar demasiado, solo a la cabeza, quedarse pegado a alguien que se mueve, clavar giros bruscos y reaccionar antes de lo humano. Con dos señales en una partida, o la misma en tres, el caso sale en `bun herramientas/revisar.ts cuentas.db`. Nunca castiga sola: decide una persona. Guarda números, no la partida, y se borran a los 60 días.

**Lo que no agarra.** Un programa que apunte suave se parece mucho a alguien bueno. Y decir que se juega con los dedos se puede fingir desde un navegador modificado. Las dos cosas se ven con reportes y revisión, no con esto solo.

## Ensayarlo sin gente
`PUERTO=8124 CUENTAS=/tmp/ensayo.db POR_IP=99 bun herramientas/ensayo-liga.ts 7 mouse` abre el servidor con siete cuentas de mentira buscando rival. Entra tú y se arma la partida.

## Medido el 26 de diciembre de 2026
- Temporada simulada de 160 personas y 50 partidas cada una: los 15 mejores terminan en Leyenda, los del medio en Priti, los 15 peores en Pelao, y los cinco que perdían a propósito en Pelao III.
- Con 240 personas la espera media fue de 7 segundos.
- Servidor con 64 jugadores simulados en ocho partidas de liga: 11,4 % de un núcleo y 143 MB.

**Falta:** personas de verdad. Con ellas se ajustan la espera, los puntos y los umbrales de la revisión. Los nombres de las ligas son una propuesta y se cambian en un solo sitio (`src/nucleo/ligas.ts`).
