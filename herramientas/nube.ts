// Prueba las salas y el lobby en el motor real de Cloudflare (workerd), en esta máquina, con jugadores simulados.
// bun run build:cf && bun herramientas/nube.ts [jugadores] [segundos] [modo]
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { Bot, NIVELES } from '../src/nucleo/bot';
import { Caminos } from '../src/nucleo/caminos';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS } from '../src/nucleo/mapas';
import { MODOS, type Modo } from '../src/nucleo/reglas';
import { conRumbo } from '../src/red/enchufe';
import { Linea, type Avisos, type Conectar, type Rumbo } from '../src/red/linea';

const cuantos = Number(process.argv[2] ?? 20), segundos = Number(process.argv[3] ?? 15), modo = (process.argv[4] ?? 'todos') as Modo, puerto = 8797, base = `localhost:${puerto}`, url = `ws://${base}/pumzaka/partida`;
const s = Bun.spawn(['bunx', 'vite', 'preview', '--mode', 'cloudflare', '--port', String(puerto), '--strictPort'], { stdout: 'ignore', stderr: 'inherit' });
/** workerd es nieto de vite: se busca bajando por el árbol. */
const hijos = (p: number): number[] => readdirSync('/proc').filter((d) => /^\d+$/.test(d)).map(Number).filter((q) => { try { return Number(readFileSync(`/proc/${q}/stat`, 'utf8').split(') ')[1].split(' ')[1]) === p; } catch { return false; } }).flatMap((q) => [q, ...hijos(q)]);
const apaga = () => { for (const p of hijos(s.pid)) try { process.kill(p); } catch { /* ya */ } s.kill(); };
process.on('exit', apaga);
for (let i = 0; ; i++) { try { if ((await fetch(`http://${base}/pumzaka/`)).ok) break; } catch { /* aún no abre */ } if (i > 80) throw new Error('No abrió'); await Bun.sleep(250); }
const paso = (t: string) => console.log('✓', t);

const cortes: (() => void)[] = [];
const conectar: Conectar = (o, r) => {
	const w = new WebSocket(conRumbo(url, r), { headers: { origin: `http://${base}` } } as never);
	w.binaryType = 'arraybuffer'; w.onopen = () => o.abre(); w.onmessage = (m) => o.llega(m.data as string | ArrayBuffer); w.onclose = () => o.cierra();
	cortes.push(() => w.close());
	return { enviar: (d) => { if (w.readyState === 1) w.send(d); }, cerrar: () => w.close() };
};
const hechos = new Map<string, Caminos>(), caminosDe = (id: string) => { let c = hechos.get(id); if (!c) hechos.set(id, (c = new Caminos(new Mundo(MAPAS[id]())))); return c; };
const l: { a: Linea; b: Bot; por: string }[] = [];
const entra = (r: Rumbo) => { const q = { b: new Bot(0, NIVELES.normal, l.length), por: '' } as (typeof l)[0], av: Avisos = { empieza() {}, termina() {}, estado(e, por) { if (e === 'cerrada') q.por = por ?? ''; }, frase() {}, gente() {}, corrige() {} }; q.a = new Linea(conectar, { nombre: 'J' + l.length, aspecto: l.length % 8, ...r }, (id) => caminosDe(id).mundo, av); l.push(q); return q; };
let antes = performance.now(), debe = 0;
setInterval(() => { const t = performance.now(); debe = Math.min(12, debe + (t - antes) * 0.06); antes = t; while (debe >= 1) { debe--; for (const { a, b } of l) if (a.p && a.yo && a.estado !== 'cerrada') { (b as { id: number }).id = a.yo.id; a.tic(a.estado === 'jugando' ? b.decidir(a.p, caminosDe(a.p.mundo.datos.id)) : null); } } }, 8);
const hasta = async (f: () => boolean, que: string, ms = 8000) => { for (const t = performance.now(); !f(); ) { if (performance.now() - t > ms) throw new Error('No pasó: ' + que + ' ' + JSON.stringify(l.map((q) => [q.a.estado, q.por]))); await Bun.sleep(30); } };
const jugando = (q: (typeof l)[0]) => q.a.estado === 'jugando' && !!q.a.yo;

assert.equal((await fetch(`http://${base}/pumzaka/partida`)).status, 426);
assert.equal((await fetch(`http://${base}/pumzaka/partida`, { headers: { upgrade: 'websocket', connection: 'Upgrade', 'sec-websocket-version': '13', 'sec-websocket-key': 'AAAAAAAAAAAAAAAAAAAAAA==', origin: 'https://otra.com' } })).status, 403);
paso('no entra quien viene de otra página');

const a = entra({ modo }), b = entra({ modo });
await hasta(() => jugando(a) && jugando(b), 'entran dos');
assert.equal(a.a.sala, b.a.sala);
await hasta(() => a.a.gente.some((g) => !g.bot && g.id === b.a.yo!.id), 'se ven');
paso(`dos desconocidos caen en la misma sala, ${a.a.sala}`);

const c = entra({ modo, crear: true });
await hasta(() => jugando(c), 'crea la suya');
assert.ok(c.a.privada && c.a.sala !== a.a.sala);
const d = entra({ sala: c.a.sala });
await hasta(() => jugando(d), 'entra por enlace');
assert.equal(d.a.sala, c.a.sala);
paso('una sala con enlace es aparte y se entra con su código');

const e = entra({ sala: 'ZZZZZ' });
await hasta(() => e.a.estado === 'cerrada', 'enlace viejo');
assert.equal(e.por, 'no-existe');
paso('un enlace viejo dice que esa partida ya no existe');

const otro: Modo = modo === 'todos' ? 'equipos' : 'todos', f = entra({ modo: otro, azar: true });
await hasta(() => jugando(f), 'lo que sea');
assert.equal(f.a.sala, a.a.sala);
paso('«lo que sea» lleva donde ya hay gente');

const id = a.a.yo!.id, sala = a.a.sala;
cortes[0]();
await hasta(() => a.a.estado === 'volviendo', 'se cae');
await hasta(() => jugando(a), 'vuelve');
assert.equal(a.a.sala, sala); assert.equal(a.a.yo!.id, id);
paso('a quien se le cae la red vuelve a su mismo puesto');

while (l.filter((q) => q.a.estado !== 'cerrada').length < cuantos) entra({ modo });
await hasta(() => l.every((q) => jugando(q) || q === e), 'entran todos', 20000);
const salas = new Map<string, number>(); for (const q of l) if (q !== e) salas.set(q.a.sala, (salas.get(q.a.sala) ?? 0) + 1);
assert.ok([...salas.values()].every((n) => n <= MODOS[modo].plazas), 'nadie sobra');
paso(`${cuantos} jugadores en ${salas.size} salas: ${[...salas.values()].join(', ')}`);

const pids = hijos(s.pid).filter((p) => readFileSync(`/proc/${p}/cmdline`, 'utf8').includes('workerd')), cpu = () => pids.reduce((n, p) => { const q = readFileSync(`/proc/${p}/stat`, 'utf8').split(') ')[1].split(' '); return n + (Number(q[11]) + Number(q[12])) / 100; }, 0);
await Bun.sleep(2000);
const vivos = l.filter((q) => q !== e), c0 = cpu(), t0 = performance.now(), foto0 = vivos.map((q) => q.a.cuenta.fotos);
for (const q of vivos) q.a.cuenta.sale = q.a.cuenta.llega = q.a.cuenta.correcciones = 0;
await Bun.sleep(segundos * 1000);
const t = (performance.now() - t0) / 1000, m = (g: (q: (typeof l)[0], i: number) => number) => vivos.reduce((n, q, i) => n + g(q, i), 0) / vivos.length / t;
console.log(JSON.stringify({ cpu: (((cpu() - c0) / t) * 100).toFixed(1) + ' % de un núcleo', fotosPorSegundo: +m((q, i) => q.a.cuenta.fotos - foto0[i]).toFixed(1), bajaKBs: +(m((q) => q.a.cuenta.llega) / 1024).toFixed(1), subeKBs: +(m((q) => q.a.cuenta.sale) / 1024).toFixed(1), correccionesPorMinuto: +(m((q) => q.a.cuenta.correcciones) * 60).toFixed(1), jugando: vivos.filter((q) => q.a.estado !== 'cerrada').length }));

for (const q of l) q.a.salir();
await Bun.sleep(24000);
const g = entra({ modo });
await hasta(() => jugando(g), 'sala nueva');
assert.ok(!salas.has(g.a.sala));
paso('las salas vacías se cierran y el lobby deja de mandar gente ahí');
g.a.salir(); apaga(); process.exit(0);
