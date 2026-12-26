// Ensaya las ligas sin gente: abre el servidor con cuentas de mentira que buscan rival y juegan solas.
// PUERTO=8124 CUENTAS=/tmp/ensayo.db POR_IP=99 bun herramientas/ensayo-liga.ts [jugadores] [mouse|dedos]
// Mientras corre se le puede escribir: `acaba` (termina las partidas de liga), `mouse`, `dedos` o `nadie` (qué cola buscan).
import { Azar } from '../src/nucleo/azar';
import { Bot, NIVELES } from '../src/nucleo/bot';
import { Caminos } from '../src/nucleo/caminos';
import { esCola, type ColaDe } from '../src/nucleo/ligas';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS } from '../src/nucleo/mapas';
import { enchufar } from '../src/red/enchufe';
import { Linea } from '../src/red/linea';
import { Cuentas } from '../servidor/cuentas';
import { Llavero } from './llavero';

const NOMBRES = ['Chombo', 'La Yari', 'Micho', 'Ñaque', 'Lichi', 'Tito K', 'Doña Fe', 'Rulo'];
/** Crea cuentas de prueba, con unas cuantas partidas ya jugadas, y devuelve sus sesiones. */
export async function sembrar(archivo: string, n: number, partidas = 9) {
	const c = new Cuentas(archivo), sitio = { origen: 'https://ensayo.prueba', rp: 'ensayo.prueba' }, l: { id: string; sesion: string }[] = [];
	for (let i = 0; i < n; i++) { const nombre = NOMBRES[i % 8] + (i > 7 ? ' ' + (i >> 3) : ''), r = await c.crear(new Llavero(sitio.origen).crear((await c.pedirCrear(nombre, sitio)) as never) as never, { nombre, aspecto: i % 4 }, sitio); l.push({ id: c.deSesion(r.sesion), sesion: r.sesion }); }
	// Cada partida tiene su revancha: así quedan de varios niveles sin que cueste emparejarlos.
	const azar = new Azar(4), grupos = new Map<string, typeof l>();
	for (let k = 0; k < partidas; k++) for (const cola of ['mouse', 'dedos'] as const) for (let i = 0; i + 8 <= n; i += 8) { const m = grupos.get(cola + i) ?? l.slice(i, i + 8); grupos.set(cola + i, m); if (k % 2) m.push(...m.splice(0, 4)); else for (let j = 7; j > 0; j--) { const o = azar.entero(j + 1); [m[j], m[o]] = [m[o], m[j]]; } c.sumarLiga({ cola, modo: 'equipos', sala: 'ENSAY', anulada: false, gana: 0, gente: m.map((q, j) => ({ cuenta: q.id, equipo: j < 4 ? 0 : 1, seFue: false, peso: 1, informe: null, senales: [] })) }); }
	return l;
}

if (import.meta.main) {
	const n = Number(process.argv[2] ?? 7), puerto = process.env.PUERTO ?? '8787';
	let cola: ColaDe | null = esCola(process.argv[3]) ? process.argv[3] : 'mouse';
	if (!process.env.CUENTAS) throw new Error('Falta CUENTAS, el archivo donde guardar las cuentas de mentira');
	const cuentas = await sembrar(process.env.CUENTAS, Math.max(8, n + 1)), gente = cuentas.slice(0, n), { casa } = await import('../servidor/index');
	// Una cuenta queda libre para que la use quien prueba: se pone en el navegador y ya tiene liga.
	console.log('SESION ' + cuentas[n].sesion);
	const hechos = new Map<string, Caminos>(), de = (id: string) => { let c = hechos.get(id); if (!c) hechos.set(id, (c = new Caminos(new Mundo(MAPAS[id]())))); return c; };
	const l = gente.map((q, i) => ({ q, a: null as Linea | null, vuelve: 0, b: new Bot(0, NIVELES[i & 1 ? 'normal' : 'suave'], i) }));
	setInterval(() => {
		for (const o of l) {
			if (o.a && (o.a.estado === 'cerrada' || (!cola && o.a.estado === 'buscando'))) { o.a.salir(); o.a = null; o.vuelve = performance.now() + 2000; }
			if (!o.a && cola && performance.now() > o.vuelve) o.a = new Linea(enchufar(`ws://localhost:${puerto}/partida`), { nombre: '', aspecto: 0, liga: cola, sesion: o.q.sesion }, (id) => de(id).mundo, { empieza() {}, termina() {}, estado() {}, frase() {}, gente() {}, corrige() {} });
			if (o.a?.p && o.a.yo) { (o.b as { id: number }).id = o.a.yo.id; o.a.tic(o.a.estado === 'jugando' ? o.b.decidir(o.a.p, de(o.a.p.mundo.datos.id)) : null); }
		}
	}, 1000 / 60);
	process.stdin.setEncoding('utf8').on('data', (d: string) => { for (const t of d.split('\n').map((x) => x.trim()).filter(Boolean)) if (t === 'acaba') { for (const s of casa.salas.values()) if (s.liga && !s.p.fin) s.p.queda = Math.min(s.p.queda, 0.2); } else cola = esCola(t) ? t : null; });
}
