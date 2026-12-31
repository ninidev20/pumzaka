# Pumzaka — roadmap de acabado, 31 de diciembre de 2026
Prioridad: transformar lo que ya se puede jugar en un producto memorable. No sumar mapas, modos ni monetización por costumbre.
Regla de NiniDev20: el juego básico funciona íntegramente desde el primer momento, aun sin assets opcionales. La mejora de presentación nunca concede ventajas ni modifica hitboxes, rutas o reglas. No interpretar "como Call of Duty" como promesa de fotorealismo: es una aspiración de calidad, no una meta obligatoria de la web ligera.

| Fase | Entrega | Criterio de salida |
|---|---|---|
| 1. Carga y escalado | Base WebGL1 intacta, cinco materiales opcionales del Patio, un recurso a la vez, medición y modo bajo real. | 500 KiB gzip de carga base como tope; cero peticiones opcionales antes de jugar, cero con calidad baja; degradación sin perder la partida; incremento de arranque medido. |
| 2. Dirección de arte del Patio | Antes de producir: tres referencias visuales y una aprobada. Un puerto industrial vivido, no bloques de colores sin identidad: grúas, marcas pintadas, desgaste localizado, letreros propios, cajas, entorno con profundidad y luz. Siluetas y colisiones iguales entre calidades. | Comparación misma cámara; materiales coherentes y decoraciones sin afectar visibilidad competitiva; 30 FPS sostenidos en portátil antigua, objetivo 60 en equipo capaz. |
| 3. Juego que se siente bien | Animaciones de correr, cambiar arma, recargar, morir y reacción de objetivos; impactos legibles, polvo, movimiento, sonido original, ritmo de oleadas y distintos enemigos. | Cinco minutos sin sensación de prototipo; acciones reconocibles incluso sin audio; sin efectos que oculten enemigos solo a los equipos viejos. |
| 4. UX e identidad | Primera partida, HUD, controles visibles, armario, resultados, pantallas de error y conexión. Tipografía y estilo propios en vez de plantilla genérica; tacto y teclado; sin exigir cuenta para probar. | Dos jugadores nuevos entran y disparan sin instrucciones externas; botones accesibles a 320–390 px y apaisado. |
| 5. Pruebas de rendimiento y de juego | PC vieja, equipo de Ricardo, teléfono real y prueba de 5 personas externas sin instrucciones; pérdida de red, FPS y recuperación. | 3 de 5 quieren repetir voluntariamente, registrar las causas del abandono; medir FPS, p95 de tiempo de cuadro, memoria, bytes, primer tiro y reconexión. |
| 6. Iteración y publicación | Resolver primero problemas observados; comparar grabaciones reales de antes/después; imágenes y vídeos de la versión efectivamente jugable. | Ricardo revisa la calidad y se aprueba publicar. Mantener el modo ligero y regresiones verdes. |

## Primer incremento, preparado localmente
- 5 mapas de textura WebP opacos: asfalto, concreto, lados y puertas de contenedor, madera.
- Base: 401,2 KiB gzip de página; esta revisión: 402,3 KiB. Hasta el primer render: 249,1 → 250,1 KiB; detalle 80,6 KiB adicional, después del inicio. No es preciso tener internet para mantener la versión base.
- Solo en Patio, alta o auto con GPU reconocida, sin datos ahorrados ni GPU software. Cinco ventanas fluidas (~5 segundos a >=55 FPS) activan la carga. Dos ventanas bajo 45 FPS vuelven a la base y no reintentan hasta elegir otra calidad. Solo una descarga o una subida de textura por vez.
- Render, texturas y calidad solamente: el núcleo y las compras no cambian. Las texturas de base jamás se sustituyen en memoria; se selecciona el nivel de detalle.
- Svelte check 0 errores/advertencias; 232 tests pasaron. Chromium software a 320,390 y 960 px: 0 peticiones de detalle al iniciar; primer cuadro 261–302 ms en entorno local, no representa internet ni el portátil de Ricardo. Ruta opcional inyectada en prueba: cinco peticiones, retorno a base y cero errores WebGL. Prueba de activación automática en GPU física aún pendiente.
- Esta mejora es material, no remodelación integral. No se ha publicado ni fusionado nada. Sobre el main 1d143f4.

## Para Klarihel
Aplicar el parche sobre la base indicada (o integrar manualmente si main avanzó), ejecutar bun run check, bun test, bun run build y las pruebas de navegador. Revisar presupuesto de cualquier futura carpeta opcional antes de incorporarla: no excluir archivos que formen parte de inicio. Las referencias de arte de la fase 2 se eligen antes de producir sus assets. No introducir otra tienda, mejora de combate ni motor nuevo dentro de este parche.
