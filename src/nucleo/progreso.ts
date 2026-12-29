// Niveles, premios y retos. Lo usan igual el navegador (para quien juega sin cuenta) y el servidor (para quien
// tiene), así nadie ve un número y recibe otro. Nada de aquí toca la partida: solo la mira.
import type { TipoArma } from './datos';
import { pagada } from './tienda';
import { BAILES, BOCINAS, DE_PAGA, EFECTOS, ESPRAIS, G, GENTE, PINTAS, TIPOS, type Gala } from './galas';
import { tabla, type Partida } from './partida';
import type { Modo } from './reglas';

/** Lo que alguien hizo en una partida. */
export interface Resumen { modo: Modo; bajas: number; cabezas: number; lejos: number; con: Partial<Record<TipoArma | 'granada' | 'canon' | 'atropello' | 'feria' | 'pelota', number>>; capturas: number; oleadas: number; jefes: number; baila: number; segundos: number; termina: boolean; gana: boolean; puesto: number }
export const resumenVacio = (modo: Modo): Resumen => ({ modo, bajas: 0, cabezas: 0, lejos: 0, con: {}, capturas: 0, oleadas: 0, jefes: 0, baila: 0, segundos: 0, termina: false, gana: false, puesto: 0 });

/** Va anotando lo que hace un jugador. Hay que darle a leer los eventos de cada tic. */
export class Cuaderno {
	readonly r: Resumen;
	private desde: number;
	constructor(p: Partida, private id: number) { this.r = resumenVacio(p.reglas.id); this.desde = p.t; }
	lee(p: Partida) {
		const r = this.r;
		for (const e of p.eventos) switch (e.tipo) {
			case 'baja': {
				if (e.de !== this.id || e.a === this.id) break;
				r.bajas++; if (e.cabeza) r.cabezas++; if (e.lejos >= 28) r.lejos++;
				if (e.arma !== 'agua' && e.arma !== 'aguacero' && e.arma !== 'zarpa' && e.arma !== 'torreta' && e.arma !== 'trampa' && e.arma !== 'soplado') r.con[e.arma] = (r.con[e.arma] ?? 0) + 1;
				if (p.jugadores.find((j) => j.id === e.a)?.zombi === 4) r.jefes++;
				break;
			}
			case 'cosa': if (e.que === 'anota' && e.id === this.id) r.capturas++; break;
			case 'oleada': if (!e.empieza) r.oleadas++; break;
			case 'baila': if (e.id === this.id) r.baila++; break;
		}
	}
	cierra(p: Partida): Resumen {
		const yo = p.jugadores.find((j) => j.id === this.id), r = this.r;
		r.segundos = Math.round((p.t - this.desde) / 60);
		r.termina = p.fin;
		if (p.zonas.length && yo) r.capturas = yo.tomas;
		// En Último en pie tu partida acaba cuando caes: lo que cuenta es en qué lugar quedaste.
		if (p.ultimo && yo) { r.termina = p.fin || !yo.vivo; r.puesto = yo.vivo ? 1 : yo.lugar; r.gana = r.termina && r.puesto === 1; return r; }
		if (p.fin && yo && !p.horda) {
			if (yo.equipo >= 0) { r.gana = p.puntos[yo.equipo] > p.puntos[1 - yo.equipo]; r.puesto = r.gana ? 1 : 2; }
			else { r.puesto = tabla(p).findIndex((j) => j.id === this.id) + 1; r.gana = r.puesto === 1; }
		}
		return r;
	}
}

/** Lo que deja una partida, con un tope para que ninguna valga por diez. */
export function xpDe(r: Resumen): number {
	const hizo = r.bajas + r.capturas + r.oleadas;
	if (!hizo && r.modo !== 'ultimo' && r.modo !== 'duos') return r.termina ? 20 : 0;
	const pelea = r.modo === 'zombis' ? r.bajas * 2 + r.cabezas + r.oleadas * 25 + r.jefes * 60 : r.bajas * 10 + r.cabezas * 3 + r.capturas * (r.modo === 'territorios' ? 18 : 40);
	const final = !r.termina ? 0 : 20 + (r.modo === 'zombis' ? 0 : r.gana ? 60 : r.modo === 'todos' && r.puesto <= 3 ? 30 : 0) + (r.modo === 'ultimo' ? Math.max(0, 24 - r.puesto) * 4 : r.modo === 'duos' ? Math.max(0, 12 - r.puesto) * 8 : 0);
	return Math.min(600, Math.round(pelea + final + Math.min(12, r.segundos / 60) * 10));
}

/** Lo que cuesta pasar del nivel `n` al siguiente. */
export const costo = (n: number) => Math.min(1200, 160 + n * 40);
export function nivelDe(xp: number): { nivel: number; lleva: number; pide: number } {
	let nivel = 1;
	while (xp >= costo(nivel) && nivel < 999) { xp -= costo(nivel); nivel++; }
	return { nivel, lleva: xp, pide: costo(nivel) };
}

export type Tipo = 'gente' | 'pinta' | 'baile' | 'efecto' | 'espray' | 'carro' | 'bocina';
/** Qué clase de cosa va en cada puesto de una gala. */
export const tipoDe = (i: number): Tipo => (i < TIPOS.length ? 'pinta' : i === G.baile ? 'baile' : i === G.efecto ? 'efecto' : i === G.espray ? 'espray' : i === G.carro ? 'carro' : 'bocina');
export interface Cosa { tipo: Tipo; n: number }
const c = (tipo: Tipo, n: number): Cosa => ({ tipo, n });
/** Con lo que arranca todo el mundo. */
const DE_SALIDA: Cosa[] = [c('gente', 0), c('gente', 1), c('gente', 2), c('gente', 3), c('pinta', 0), c('baile', 0), c('baile', 1), c('efecto', 0), c('espray', 0), c('espray', 5), c('carro', 0), c('carro', 1), c('carro', 2), c('bocina', 0), c('bocina', 1)];
/** Un premio por nivel, desde el 2. Se agrega al final: mover uno le quitaría algo a alguien. */
export const PREMIOS: Cosa[] = [
	c('pinta', 1), c('espray', 1), c('gente', 4), c('efecto', 1), c('pinta', 2), c('baile', 2), c('espray', 2), c('gente', 5), c('pinta', 3), c('espray', 7),
	c('gente', 6), c('efecto', 2), c('pinta', 4), c('baile', 3), c('gente', 7), c('espray', 3), c('pinta', 5), c('gente', 12), c('efecto', 3), c('espray', 6),
	c('pinta', 6), c('gente', 13), c('baile', 4), c('pinta', 7), c('espray', 4), c('gente', 14), c('pinta', 8), c('efecto', 4), c('gente', 15), c('pinta', 9),
	c('carro', 3), c('bocina', 2), c('carro', 4), c('carro', 5), c('bocina', 3), c('carro', 6), c('carro', 7), c('bocina', 4), c('carro', 8), c('carro', 9)
];
/** En qué nivel se abre algo: 1 si viene de salida, 0 si no se gana jugando. */
export function nivelPara(tipo: Tipo, n: number): number { if (DE_SALIDA.some((q) => q.tipo === tipo && q.n === n)) return 1; const i = PREMIOS.findIndex((q) => q.tipo === tipo && q.n === n); return i < 0 ? 0 : i + 2; }
export const abierta = (nivel: number, tipo: Tipo, n: number) => { const q = nivelPara(tipo, n); return q > 0 && nivel >= q; };
/** Cambia por lo de salida todo lo que ese nivel todavía no abre. */
export function vestible(nivel: number, aspecto: number, g: Gala, mias: readonly string[] = []): { aspecto: number; gala: Gala } {
	return { aspecto: abierta(nivel, 'gente', aspecto) ? aspecto : aspecto % 4, gala: g.map((v, i) => { const t = tipoDe(i); return ((t === 'pinta' || t === 'carro') && v >= DE_PAGA ? pagada(v, mias) : abierta(nivel, t, v)) ? v : 0; }) };
}
/** Todo lo que se gana jugando, para revisar que nada quede sin manera de ganarse. */
export const TODO: Cosa[] = [...GENTE.map((n) => c('gente', n)), ...PINTAS.slice(0, DE_PAGA).map((_, n) => c('pinta', n)), ...BAILES.map((_, n) => c('baile', n)), ...EFECTOS.map((_, n) => c('efecto', n)), ...ESPRAIS.map((_, n) => c('espray', n)), ...PINTAS.slice(0, DE_PAGA).map((_, n) => c('carro', n)), ...BOCINAS.map((_, n) => c('bocina', n))];

export interface Reto { texto: string; meta: number; xp: number; cuenta: (r: Resumen) => number }
const RETOS: Reto[] = [
	{ texto: 'Tumba a 15 rivales', meta: 15, xp: 120, cuenta: (r) => (r.modo === 'zombis' ? 0 : r.bajas) },
	{ texto: 'Acierta 6 bajas a la cabeza', meta: 6, xp: 130, cuenta: (r) => (r.modo === 'zombis' ? 0 : r.cabezas) },
	{ texto: 'Termina 3 partidas', meta: 3, xp: 120, cuenta: (r) => (r.termina ? 1 : 0) },
	{ texto: 'Gana una partida', meta: 1, xp: 130, cuenta: (r) => (r.gana ? 1 : 0) },
	{ texto: 'Aguanta 5 oleadas de zombis', meta: 5, xp: 130, cuenta: (r) => r.oleadas },
	{ texto: 'Tumba a 60 zombis', meta: 60, xp: 130, cuenta: (r) => (r.modo === 'zombis' ? r.bajas : 0) },
	{ texto: 'Tumba a 6 con la bazuca o granadas', meta: 6, xp: 130, cuenta: (r) => (r.modo === 'zombis' ? 0 : (r.con.bazuca ?? 0) + (r.con.granada ?? 0)) },
	{ texto: 'Tumba a 5 con la sniper', meta: 5, xp: 130, cuenta: (r) => (r.modo === 'zombis' ? 0 : (r.con.sniper ?? 0)) },
	{ texto: 'Tumba a 8 con el rifle', meta: 8, xp: 120, cuenta: (r) => (r.modo === 'zombis' ? 0 : (r.con.rifle ?? 0)) },
	{ texto: 'Tumba a 5 con la escopeta', meta: 5, xp: 130, cuenta: (r) => (r.modo === 'zombis' ? 0 : (r.con.escopeta ?? 0)) },
	{ texto: 'Tumba a 3 desde bien lejos', meta: 3, xp: 130, cuenta: (r) => r.lejos },
	{ texto: 'Celebra bailando 2 veces', meta: 2, xp: 100, cuenta: (r) => r.baila },
	{ texto: 'Atropella a 4 en Choques', meta: 4, xp: 130, cuenta: (r) => r.con.atropello ?? 0 },
	{ texto: 'Tumba a 4 con el cañón del tanque', meta: 4, xp: 130, cuenta: (r) => r.con.canon ?? 0 }
];
/** Los retos cambian a medianoche de Panamá, para todo el mundo a la vez. */
export const diaDe = (ms: number) => Math.floor((ms - 5 * 3600e3) / 86400e3);
export function retosDe(dia: number): Reto[] {
	const l = [...RETOS.keys()], s: Reto[] = [];
	let h = Math.imul(dia ^ 0x5bd1e995, 2654435761) >>> 0;
	while (s.length < 3) { h = (Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9) >>> 0; s.push(RETOS[l.splice(h % l.length, 1)[0]]); }
	return s;
}

export interface Progreso { v: 1; xp: number; partidas: number; bajas: number; ganadas: number; dia: number; retos: [number, number, number] }
export const progresoNuevo = (): Progreso => ({ v: 1, xp: 0, partidas: 0, bajas: 0, ganadas: 0, dia: 0, retos: [0, 0, 0] });
const TOPE = 1e7;
const entero = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(TOPE, Math.max(0, Math.floor(x))) : 0);
/** Convierte lo que venga guardado o por la red en un progreso sano. */
export function progresoDe(x: unknown): Progreso {
	const q = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>, r = Array.isArray(q.retos) ? q.retos : [];
	return { v: 1, xp: entero(q.xp), partidas: entero(q.partidas), bajas: entero(q.bajas), ganadas: entero(q.ganadas), dia: entero(q.dia), retos: [entero(r[0]), entero(r[1]), entero(r[2])] };
}
/** Pone los retos de hoy si los guardados son de otro día. */
export const alDia = (p: Progreso, dia: number): Progreso => (p.dia === dia ? p : { ...p, dia, retos: [0, 0, 0] });

export interface Ganancia { xp: number; retos: string[]; antes: number; nivel: number; premios: Cosa[] }
/** Suma una partida. No cambia lo que recibe: devuelve el progreso nuevo y qué se ganó. */
export function sumar(p0: Progreso, r: Resumen, dia: number, tope = Infinity): { p: Progreso; g: Ganancia } {
	const p = { ...alDia(p0, dia) }, l = retosDe(dia), hechos: string[] = [];
	let xp = xpDe(r);
	p.retos = p.retos.map((n, i) => { const q = Math.min(l[i].meta, n + Math.max(0, Math.floor(l[i].cuenta(r)))); if (n < l[i].meta && q >= l[i].meta) { hechos.push(l[i].texto); xp += l[i].xp; } return q; }) as Progreso['retos'];
	xp = Math.min(xp, Math.max(0, tope));
	const antes = nivelDe(p.xp).nivel;
	p.xp = Math.min(TOPE, p.xp + xp);
	p.bajas += r.modo === 'zombis' ? 0 : r.bajas;
	if (r.termina) p.partidas++;
	if (r.gana) p.ganadas++;
	const nivel = nivelDe(p.xp).nivel;
	return { p, g: { xp, retos: hechos, antes, nivel, premios: PREMIOS.slice(Math.max(0, antes - 1), Math.max(0, nivel - 1)) } };
}
/** Pasa lo ganado sin cuenta a la cuenta: se suma todo y de los retos queda el que iba más adelante. */
export function juntar(a: Progreso, b: Progreso): Progreso {
	const dia = Math.max(a.dia, b.dia), x = alDia(a, dia), y = alDia(b, dia);
	return { v: 1, xp: Math.min(TOPE, a.xp + b.xp), partidas: a.partidas + b.partidas, bajas: a.bajas + b.bajas, ganadas: a.ganadas + b.ganadas, dia, retos: [0, 1, 2].map((i) => Math.max(x.retos[i], y.retos[i])) as Progreso['retos'] };
}
/** Un resumen que llega de afuera, recortado a lo que cabe en una partida de verdad. */
export function resumenDe(x: unknown, modo: Modo): Resumen {
	const q = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>, n = (k: string, m: number) => Math.min(m, entero(q[k])), z = modo === 'zombis', con = (q.con && typeof q.con === 'object' ? q.con : {}) as Record<string, unknown>, bajas = n('bajas', z ? 1500 : 60);
	return { modo, bajas, cabezas: Math.min(bajas, n('cabezas', 1500)), lejos: Math.min(bajas, n('lejos', 60)), con: Object.fromEntries([...TIPOS, 'granada', 'canon', 'atropello', 'feria', 'pelota'].map((t) => [t, Math.min(bajas, entero(con[t]))])), capturas: n('capturas', modo === 'territorios' ? 25 : 5), oleadas: z ? n('oleadas', 40) : 0, jefes: z ? n('jefes', 8) : 0, baila: n('baila', 20), segundos: n('segundos', 5400), termina: q.termina === true, gana: q.gana === true && q.termina === true && !z, puesto: Math.max(1, n('puesto', 8)) };
}
