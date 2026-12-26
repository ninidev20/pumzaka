// Llena un servidor de verdad (proceso aparte, WebSocket) con jugadores simulados y mide cuánto le cuesta.
// bun herramientas/carga.ts [jugadores] [segundos] [modo, o «liga»]
import { Bot, NIVELES } from '../src/nucleo/bot';
import { Caminos } from '../src/nucleo/caminos';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS } from '../src/nucleo/mapas';
import type { Modo } from '../src/nucleo/reglas';
import { Linea } from '../src/red/linea';
import { enchufar } from '../src/red/enchufe';
import { sembrar } from './ensayo-liga';

const cuantos = Number(process.argv[2] ?? 64), segundos = Number(process.argv[3] ?? 25), liga = process.argv[4] === 'liga', modo = (liga ? 'equipos' : (process.argv[4] ?? 'todos')) as Modo, puerto = 8799, archivo = liga ? `/tmp/carga-${process.pid}.db` : '', cuentas = liga ? await sembrar(archivo, cuantos) : [];
const s = Bun.spawn(['bun', 'servidor/index.ts'], { env: { ...process.env, PUERTO: String(puerto), POR_IP: '999', CUENTAS: archivo }, stdout: 'ignore', stderr: 'inherit' });
await Bun.sleep(900);
const hechos = new Map<string, Caminos>(), caminosDe = (id: string) => { let c = hechos.get(id); if (!c) hechos.set(id, (c = new Caminos(new Mundo(MAPAS[id]())))); return c; };
const nada = { empieza() {}, termina() {}, estado() {}, frase() {}, gente() {}, corrige() {} };
const l = Array.from({ length: cuantos }, (_, i) => ({ a: new Linea(enchufar(`ws://localhost:${puerto}/partida`), { nombre: 'Carga ' + i, aspecto: i % 8, modo, ...(liga ? { liga: 'mouse' as const, sesion: cuentas[i].sesion } : {}) }, (id) => caminosDe(id).mundo, nada), b: new Bot(0, NIVELES.normal, i) }));
const cpu = () => { const f = require('node:fs').readFileSync(`/proc/${s.pid}/stat`, 'utf8').split(' '); return (Number(f[13]) + Number(f[14])) / 100; };
let antes = performance.now(), debe = 0;
const r = setInterval(() => {
	const t = performance.now(); debe = Math.min(12, debe + (t - antes) * 0.06); antes = t;
	while (debe >= 1) { debe--; for (const { a, b } of l) if (a.p && a.yo) { (b as { id: number }).id = a.yo.id; a.tic(a.estado === 'jugando' ? b.decidir(a.p, caminosDe(a.p.mundo.datos.id)) : null); } }
}, 8);
await Bun.sleep(liga ? 9000 : 4000);
const c0 = cpu(), t0 = performance.now();
for (const { a } of l) a.cuenta.llega = a.cuenta.sale = 0;
await Bun.sleep(segundos * 1000);
const t = (performance.now() - t0) / 1000, uso = ((cpu() - c0) / t) * 100, salud = await (await fetch(`http://localhost:${puerto}/salud`)).json();
const m = (f: (a: Linea) => number) => l.reduce((x, q) => x + f(q.a), 0) / l.length, mem = require('node:fs').readFileSync(`/proc/${s.pid}/status`, 'utf8').match(/VmRSS:\s+(\d+)/)?.[1];
console.log(JSON.stringify({ jugadores: cuantos, salas: salud.salas, cpu: uso.toFixed(1) + ' % de un núcleo', memoriaMB: Math.round(mem / 1024), msPorTic: salud.msPorTic, peorTic: salud.peorTic, tarde: salud.tarde, bajaKBs: +(m((a) => a.cuenta.llega) / t / 1024).toFixed(1), subeKBs: +(m((a) => a.cuenta.sale) / t / 1024).toFixed(1), correcciones: m((a) => a.cuenta.correcciones).toFixed(1), jugando: l.filter((q) => q.a.estado !== 'cerrada').length }));
clearInterval(r);
s.kill();
process.exit(0);
