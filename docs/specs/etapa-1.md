# Etapa 1: el primer disparo

**Problema.** Los shooters buenos piden bajar gigas. Queremos que alguien abra un enlace y dispare en menos de tres segundos.

**Qué se construyó**
- Todos contra todos de 8 (tú y 7 bots), a 25 bajas o 5 minutos.
- «El Patio»: patio de contenedores junto al Canal, con un diablo rojo, grúas, trampolín y agua.
- Metralleta, sniper y bazuca (con salto de cohete). Barrida, salto en pared bajito, trampolín.
- Bots con tres niveles. Fallan, se cansan de buscarte y no ven a través de paredes.
- Menú, ajustes, pausa, tabla y podio con baile.

**Topes**
| Qué | Tope | Medido |
|---|---|---|
| Primera carga | 500 KB | 105 KB con gzip |
| Del clic al primer tiro | 3 s | lo muestra la pausa; falta medirlo en aparatos reales |
| Un tic con 8 jugadores | 2 ms | 0,024 ms en Node |

**Está lista cuando** tres personas que no son del equipo piden echar otra.

**Fuera de alcance:** servidor, cuentas, más mapas y vehículos.
