// Una partida en línea. No sabe de sockets ni de reloj: recibe paquetes, avanza cuando le dicen y entrega
// lo que hay que mandar. Por eso se prueba entera sin red.
import type { Azar } from '../src/nucleo/azar';
import { Bot, NIVELES } from '../src/nucleo/bot';
import type { Caminos } from '../src/nucleo/caminos';
import { carroDe, type Carro, type ClaseCarro } from '../src/nucleo/carros';
import { mochila, NOMBRES, TICS, type TipoArma } from '../src/nucleo/datos';
import { MODOS, type Modo } from '../src/nucleo/reglas';
import { avanzar, crearPartida, meter, type Entrada, type Evento, type Jugador, type Partida } from '../src/nucleo/partida';
import { dondePintar, ESPRAY, esGente, G, gala, type Gala } from '../src/nucleo/galas';
import { cadaDe, Escribe, escribirComun, escribirFoto, FRASES, resta16, type Cambio, type DelServidor, type Orden, type Quien } from '../src/red/cable';
import { Cuaderno, type Ganancia, type Progreso, type Resumen } from '../src/nucleo/progreso';
import { Manada } from '../src/nucleo/manada';
import { SIN_UNO, TEMPRANO, type ColaDe } from '../src/nucleo/ligas';
import { apodo } from './filtro';
import { senales, Vigia, type Informe } from './vigia';

export type Mandar = (d: string | Uint8Array<ArrayBuffer>) => void;
export interface Persona {
	ficha: string; nombre: string; aspecto: number; gala: Gala; pinto: number; armas: TipoArma[]; mandar: Mandar | null;
	/** Su jugador en esta partida, y su equipo. */
	id: number; equipo: number;
	cola: Orden[];
	/** Cuántas entradas puede gastar: gana una por tic, así nadie corre más rápido que el reloj. */
	credito: number;
	llenando: boolean; hambre: number; ack: number;
	/** Tics desde que se le cayó la red, o -1. */
	caido: number;
	frases: number; reportes: Set<number>;
	/** Tics sin tocar nada. */
	quieto: number; ultima: string;
	/** Su cuenta, o vacío si juega sin ella. */
	cuenta: string; cuaderno: Cuaderno | null;
}
/** Cómo terminó una partida de liga, para sumarla. */
export interface Acta { cola: ColaDe; modo: Modo; sala: string; /** Quién se fue temprano y la partida no cuenta para los demás. */ anulada: boolean; /** 0, 1, o -1 si empataron. */ gana: number; gente: { cuenta: string; equipo: number; seFue: boolean; peso: number; informe: Informe | null; senales: string[] }[] }
/** Suma el acta y devuelve qué le cambió a cada cuenta. */
export type Sentar = (a: Acta) => Map<string, Cambio>;
export type Premiar = (cuenta: string, r: Resumen) => { g: Ganancia; p: Progreso } | null;
/** Tope de espera que se le perdona a la red al disparar: un tercio de segundo. */
const ATRAS = 20;
/** Lo que se le guarda el puesto a quien se le cae la red. */
export const GUARDA = 20 * TICS;
/** En las ligas se espera más: irse cuesta. */
const GUARDA_LIGA = 60 * TICS;
const QUIETO_MAX = 90 * TICS;
const DESCANSO = 10 * TICS;
/** Hasta cuándo se acepta gente en una partida de Último en pie. */
export const ENTRADA = 40 * TICS;
/** Los bots también escogen: siempre una para el medio y algo más. */
export const armasDeBot = (z: Azar): TipoArma[] => mochila([z.de(['metralleta', 'metralleta', 'rifle', 'escopeta'] as const), z.de(['sniper', 'bazuca', 'escopeta'] as const), 'pistola']);
interface Rodada { clase: ClaseCarro; x: number; y: number; z: number; giro: number }
interface Huella { x: number; y: number; z: number; alto: number }

export class Sala {
	p!: Partida;
	readonly personas = new Map<string, Persona>();
	private bots: Bot[] = [];
	private manada = new Manada();
	private huellas: Map<number, Huella>[] = [];
	private rodadas: Map<number, Rodada>[] = [];
	private pasado: { t: number; e: Evento }[] = [];
	private w = new Escribe(4096);
	private w2 = new Escribe(4096);
	private descansa = 0;
	private siguiente: number;
	private caminos: Caminos;
	/** Tics sin nadie conectado. */
	sola = 0;
	jugadas = 0;

	constructor(readonly codigo: string, readonly privada: boolean, readonly modo: Modo, public mapa: string, private caminosDe: (mapa: string) => Caminos, private mapas: string[], semilla: number, private anota: (que: string, datos: object) => void = () => {}, private premiar: Premiar = () => null, readonly liga: ColaDe | null = null, private suma: Sentar = () => new Map()) {
		this.siguiente = semilla;
		this.caminos = caminosDe(mapa);
		this.nueva();
	}
	get conectadas() { let n = 0; for (const q of this.personas.values()) if (q.mandar) n++; return n; }
	/** Cuánta gente cabe: ocho, o cuatro contra los zombis. */
	get plazas() { return MODOS[this.modo].plazas; }
	/** En Último en pie se entra mientras la gente viene cayendo; después hay que esperar otra. */
	get cabe() { return !this.liga && this.personas.size < this.plazas && !(this.p.ultimo && !this.p.fin && this.p.t > ENTRADA); }

	private nueva() {
		if (this.jugadas) { this.mapa = this.mapas[(this.mapas.indexOf(this.mapa) + 1) % this.mapas.length]; this.caminos = this.caminosDe(this.mapa); }
		const p = (this.p = crearPartida(this.caminos.mundo, MODOS[this.modo], (this.siguiente = (Math.imul(this.siguiente, 1103515245) + 12345) & 0x7fffffff)));
		this.bots = []; this.manada = new Manada(); this.huellas = []; this.rodadas = []; this.pasado = []; this.descansa = 0; this.jugadas++;
		p.donde = (_j, o, visto) => this.donde(o, visto);
		p.dondeCarro = (c, visto) => this.dondeCarro(c, visto);
		for (const q of this.personas.values()) { if (!q.mandar) { this.personas.delete(q.ficha); continue; } this.sentar(q); }
		this.rellenar();
		for (const q of this.personas.values()) this.saludar(q);
	}
	private sentar(q: Persona, equipo?: number) {
		const j = meter(this.p, q.nombre, false, q.aspecto, q.armas, this.p.reglas.equipos ? (equipo ?? this.lado()) : undefined);
		j.gala = q.gala;
		Object.assign(q, { id: j.id, equipo: j.equipo, pinto: 0, cola: [], credito: 0, llenando: true, hambre: 0, ack: 0, quieto: 0 });
		q.reportes.clear();
		q.cuaderno = q.cuenta ? new Cuaderno(this.p, j.id) : null;
		return j;
	}
	/** El equipo con menos gente de verdad: los bots se acomodan después. */
	private lado() { const n = (e: number) => this.p.jugadores.filter((j) => !j.bot && j.equipo === e).length; return n(0) <= n(1) ? 0 : 1; }
	/** Los bots ocupan los puestos libres y se levantan cuando llega gente. */
	private rellenar() {
		if (this.liga || this.p.horda || (this.p.ultimo && this.p.t > ENTRADA)) return;
		while (this.p.jugadores.length < this.plazas) {
			const z = this.p.azar, usados = this.p.jugadores.map((j) => j.nombre), libres = NOMBRES.filter((n) => !usados.includes(n)), asp = [0, 1, 2, 3, 4, 5, 6, 7].filter((a) => !this.p.jugadores.some((j) => j.aspecto === a));
			const j = meter(this.p, z.de(libres.length ? libres : NOMBRES), true, asp.length ? z.de(asp) : z.entero(8), armasDeBot(z));
			this.bots.push(new Bot(j.id, NIVELES[(['normal', 'suave', 'normal', 'bravo'] as const)[z.entero(4)]], this.siguiente ^ (j.id * 7919)));
		}
		while (this.p.jugadores.length > this.plazas && this.bots.length) {
			if (this.p.ultimo) {
				// Se va un bot de la pareja que quedó de tres; si nadie sobra, el que peor va.
				const l = this.bots.map((q) => this.p.jugadores.find((j) => j.id === q.id)!), con = (e: number) => this.p.jugadores.filter((j) => j.equipo === e).length, g = this.p.ultimo.grupo;
				this.quitar((l.find((j) => con(j.equipo) > g) ?? l.sort((a, b) => Number(a.vivo) - Number(b.vivo) || a.bajas - b.bajas)[0]).id);
				continue;
			}
			// Se va el que menos cambia la tabla, y del equipo que esté más lleno.
			const lleno = this.p.jugadores.filter((j) => j.equipo === 0).length > this.plazas / 2 ? 0 : 1, l = this.bots.map((q) => this.p.jugadores.find((j) => j.id === q.id)!), b = (l.some((j) => j.equipo === lleno) ? l.filter((j) => j.equipo === lleno) : l).sort((a, c) => a.bajas - c.bajas)[0];
			this.quitar(b.id);
		}
	}
	private quitar(id: number) { this.p.jugadores = this.p.jugadores.filter((j) => j.id !== id); this.bots = this.bots.filter((b) => b.id !== id); }
	private lista(): Quien[] { return this.p.jugadores.map((j) => ({ id: j.id, nombre: j.nombre, bot: j.bot, aspecto: j.aspecto, equipo: j.equipo, ...(j.zombi ? { zombi: true } : { gala: j.gala }) })); }
	private saludar(q: Persona) {
		this.json(q, { que: 'entra', id: q.id, ficha: q.ficha, sala: this.codigo, privada: this.privada, mapa: this.mapa, modo: this.modo, ...(this.liga ? { liga: this.liga } : {}), semilla: this.p.semilla, t: this.p.t, gente: this.lista() });
		if (this.p.fin && !this.liga) this.json(q, { que: 'otra', en: Math.ceil((DESCANSO - this.descansa) / TICS) });
	}
	private json(q: Persona, m: DelServidor) { q.mandar?.(JSON.stringify(m)); }
	private aTodos(m: DelServidor, menos?: Persona) { const s = JSON.stringify(m); for (const q of this.personas.values()) if (q !== menos) q.mandar?.(s); }

	entrar(ficha: string, nombre: unknown, aspecto: unknown, armas: unknown, mandar: Mandar, ropa?: unknown, cuenta = '', equipo?: number): Persona {
		const n = apodo(nombre, this.p.jugadores.filter((j) => !j.bot).map((j) => j.nombre)), a = esGente(aspecto) ? aspecto : 0;
		const q: Persona = { ficha, nombre: n, aspecto: a, gala: gala(ropa), pinto: 0, armas: mochila(armas), mandar, id: 0, equipo: -1, cola: [], credito: 0, llenando: true, hambre: 0, ack: 0, caido: -1, frases: 0, reportes: new Set(), quieto: 0, ultima: '', cuenta, cuaderno: null };
		this.personas.set(ficha, q);
		this.sentar(q, equipo);
		this.rellenar();
		this.sola = 0;
		this.saludar(q);
		this.aTodos({ que: 'gente', gente: this.lista() }, q);
		return q;
	}
	/** Se le cayó la red: el puesto se le guarda un rato. */
	perder(q: Persona) { q.mandar = null; q.caido = 0; q.cola = []; }
	volver(q: Persona, mandar: Mandar) { q.mandar = mandar; q.caido = -1; Object.assign(q, { cola: [], credito: 0, llenando: true, hambre: 0, ack: 0, quieto: 0 }); this.saludar(q); }
	salir(q: Persona) {
		if (!this.personas.delete(q.ficha)) return;
		if (this.liga && !this.p.fin && !this.cerrada) this.abandono(q);
		this.pagar(q);
		this.quitar(q.id);
		this.rellenar();
		this.aTodos({ que: 'gente', gente: this.lista() });
	}

	recibir(q: Persona, l: Orden[]) {
		for (const o of l) q.cola.push(o);
		if (q.cola.length > 40) q.cola.splice(0, q.cola.length - 40);
	}
	frase(q: Persona, n: number) {
		if (!Number.isInteger(n) || n < 0 || n >= FRASES.length || q.frases > 2 * TICS * 3) return;
		q.frases += 2 * TICS;
		this.aTodos({ que: 'frase', id: q.id, n });
	}
	/** El servidor mira la pared por su cuenta: nadie pinta donde no está. */
	espray(q: Persona) {
		const j = this.p.jugadores.find((o) => o.id === q.id);
		if (!j?.vivo || this.p.fin || (q.pinto && this.p.t - q.pinto < ESPRAY.cada * TICS)) return;
		const p = dondePintar(this.p.mundo, j);
		if (!p) return;
		q.pinto = this.p.t;
		this.aTodos({ que: 'espray', id: q.id, n: q.gala[G.espray], p });
	}
	/** Dónde quiere salir la próxima vez. */
	nace(q: Persona, n: unknown) { const j = this.p.jugadores.find((o) => o.id === q.id); if (j && Number.isInteger(n) && (n as number) >= -1 && (n as number) <= this.p.zonas.length) j.pide = n as number; }
	reportar(q: Persona, id: number, motivo: number) {
		const j = this.p.jugadores.find((o) => o.id === id);
		if (!j || j.zombi || j.id === q.id || q.reportes.has(id) || q.reportes.size > 7) return;
		q.reportes.add(id);
		this.anota('reporte', { sala: this.codigo, partida: this.jugadas, motivo, de: q.nombre, a: j.nombre, bot: j.bot, bajas: j.bajas, muertes: j.muertes, segundos: Math.round(this.p.t / TICS) });
		this.json(q, { que: 'gracias' });
	}

	/** Dónde estaba alguien en el momento que se veía en pantalla, con un tope para que nadie abuse. */
	private donde(o: Jugador, visto: number): Huella | null {
		const t = Math.max(this.p.t - ATRAS, Math.min(this.p.t - 1, this.p.t + resta16(visto, (this.p.t * 4) & 65535) / 4)), a = Math.floor(t), k = t - a;
		const x = this.huellas[a % 32]?.get(o.id), y = this.huellas[(a + 1) % 32]?.get(o.id);
		if (!x) return null;
		if (!y || a + 1 >= this.p.t || k < 0.01 || Math.hypot(x.x - y.x, x.z - y.z) > 3) return x;
		return { x: x.x + (y.x - x.x) * k, y: x.y + (y.y - x.y) * k, z: x.z + (y.z - x.z) * k, alto: k < 0.5 ? x.alto : y.alto };
	}

	private dondeCarro(c: Carro, visto: number): Rodada | null {
		const t = Math.max(this.p.t - ATRAS, Math.min(this.p.t - 1, this.p.t + resta16(visto, (this.p.t * 4) & 65535) / 4)), a = Math.floor(t), k = t - a;
		const x = this.rodadas[a % 32]?.get(c.id), y = this.rodadas[(a + 1) % 32]?.get(c.id);
		if (!x || !y || a + 1 >= this.p.t || Math.hypot(x.x - y.x, x.z - y.z) > 3) return x ?? null;
		return { ...x, x: x.x + (y.x - x.x) * k, y: x.y + (y.y - x.y) * k, z: x.z + (y.z - x.z) * k, giro: k < 0.5 ? x.giro : y.giro };
	}

	/** Las entradas que tocan en este tic. Se guardan un par de reserva para que un brinco de la red no se note. */
	private tomar(q: Persona): Entrada[] {
		q.credito = Math.min(ATRAS, q.credito + 1);
		if (q.llenando) { if (q.cola.length < 2 && ++q.hambre < 6) return []; if (!q.cola.length) return []; q.llenando = false; q.hambre = 0; }
		if (!q.cola.length) { q.llenando = true; return []; }
		const l: Entrada[] = [];
		let n = q.cola.length > 5 ? (q.cola.length > 12 ? 4 : 2) : 1;
		while (n-- && q.credito >= 1 && q.cola.length) { const o = q.cola.shift()!; q.credito--; q.ack = o.n; o.e.visto = o.visto; l.push(o.e); }
		return l;
	}

	// ── Ligas ─────────────────────────────────────────────────────────────────────────────────────
	private vigia = new Vigia();
	private idos: { cuenta: string; equipo: number; t: number; informe: Informe | null }[] = [];
	/** La partida de liga ya se sumó: no se suma dos veces. */
	cerrada = false;
	private abandono(q: Persona) {
		this.idos.push({ cuenta: q.cuenta, equipo: q.equipo, t: this.p.t, informe: this.vigia.informe(q.id) });
		if (this.p.t < TEMPRANO * TICS) this.levantar(true);
	}
	/** Suma la partida de liga y le dice a cada quien cómo quedó. */
	private levantar(anulada = false, por: 'anulada' | 'reinicio' = 'anulada') {
		if (!this.liga || this.cerrada) return;
		this.cerrada = true;
		const [a, b] = this.p.puntos, gana = a === b ? -1 : a > b ? 0 : 1, falta = [0, 1].map((e) => this.idos.some((q) => q.equipo === e));
		const gente = [...this.personas.values()].map((q) => ({ cuenta: q.cuenta, equipo: q.equipo, seFue: false, peso: falta[q.equipo] && gana !== q.equipo ? SIN_UNO : 1, informe: this.vigia.informe(q.id) })), idos = this.idos.map((q) => ({ cuenta: q.cuenta, equipo: q.equipo, seFue: true, peso: 1, informe: q.informe }));
		const r = this.suma({ cola: this.liga, modo: this.modo, sala: this.codigo, anulada, gana, gente: [...gente, ...idos].map((q) => ({ ...q, senales: q.informe ? senales(q.informe) : [] })) });
		for (const q of this.personas.values()) { const c = r.get(q.cuenta); if (c) this.json(q, { que: 'rango', c }); if (anulada) this.json(q, { que: 'no', por }); }
	}
	/** El servidor se va a reiniciar: nadie pierde puntos por eso. */
	apagar() { this.levantar(true, 'reinicio'); }

	tic() {
		const p = this.p;
		if (this.liga && this.cerrada) {
			// Una sola partida: se mira el final un rato y la sala se cierra.
			if (++this.descansa === 45 * TICS) for (const q of this.personas.values()) this.json(q, { que: 'no', por: 'acabo' });
			for (const q of this.personas.values()) q.cola = [];
			return;
		}
		if (p.fin) {
			if (++this.descansa >= DESCANSO) this.nueva();
			else if (this.descansa % 60 === 0) this.aTodos({ que: 'otra', en: Math.ceil((DESCANSO - this.descansa) / TICS) });
			for (const q of this.personas.values()) { q.cola = []; if (q.caido >= 0) q.caido++; }
			return;
		}
		const m = new Map<number, Entrada | Entrada[]>();
		for (const b of this.bots) m.set(b.id, b.decidir(p, this.caminos));
		if (p.horda) this.manada.decidir(p, this.caminos, m);
		for (const q of this.personas.values()) {
			if (q.frases > 0) q.frases--;
			if (!q.mandar) { if (++q.caido > (this.liga ? GUARDA_LIGA : GUARDA)) { this.salir(q); continue; } }
			const l = this.tomar(q);
			// Quien ya quedó fuera de un Último en pie puede mirar sin que lo saquen por quieto.
			if (q.mandar && !(p.ultimo && p.jugadores.some((j) => j.id === q.id && j.lugar))) {
				const u = l[l.length - 1], s = u ? `${u.mx},${u.mz},${u.giro},${u.disparar}` : q.ultima;
				if (s === q.ultima) { if (++q.quieto > QUIETO_MAX) { this.json(q, { que: 'no', por: 'quieto' }); this.salir(q); continue; } } else { q.quieto = 0; q.ultima = s; }
			}
			// A quien se le cayó la red, su cuerpo se queda parado y sigue contando el tiempo.
			if (q.mandar) m.set(q.id, l);
		}
		// Si un equipo entero se fue, gana el otro sin esperar el reloj.
		if (this.liga) { if (this.cerrada) return; for (const e of [0, 1]) if (![...this.personas.values()].some((q) => q.equipo === e)) { p.puntos[1 - e] = Math.max(p.puntos[1 - e], p.puntos[e] + 1); p.queda = 0; } }
		avanzar(p, m);
		if (this.liga) for (const q of this.personas.values()) { const j = p.jugadores.find((o) => o.id === q.id), l = m.get(q.id); if (j) this.vigia.mira(p, j, Array.isArray(l) ? l[l.length - 1] : l); }
		const h = new Map<number, Huella>();
		for (const j of p.jugadores) if (j.vivo) h.set(j.id, { x: j.x, y: j.y, z: j.z, alto: j.alto });
		this.huellas[p.t % 32] = h;
		if (p.carros.length) this.rodadas[p.t % 32] = new Map(p.carros.filter((c) => c.vuelve <= 0).map((c) => [c.id, { clase: c.clase, x: c.x, y: c.y, z: c.z, giro: c.giro }]));
		for (const e of p.eventos) this.pasado.push({ t: p.t, e });
		for (const q of this.personas.values()) q.cuaderno?.lee(p);
		if (p.fin && p.ultimo) this.aTodos({ que: 'lugares', l: p.jugadores.map((j) => [j.id, j.lugar]) });
		if (p.t % cadaDe(this.plazas) === 0 || p.fin) this.repartir();
		if (p.fin) { if (this.liga) this.levantar(); else this.aTodos({ que: 'otra', en: DESCANSO / TICS }); for (const q of this.personas.values()) this.pagar(q); }
	}
	/** Lo que hizo va a su cuenta, una sola vez por partida. */
	private pagar(q: Persona) {
		const c = q.cuaderno;
		q.cuaderno = null;
		if (!c || !q.cuenta) return;
		const l = this.premiar(q.cuenta, c.cierra(this.p));
		if (l) this.json(q, { que: 'gano', ...l });
	}
	private repartir() {
		const p = this.p;
		if (this.conectadas) {
			const comun = escribirComun(this.w, p, this.pasado);
			for (const q of this.personas.values()) if (q.mandar) { const j = p.jugadores.find((o) => o.id === q.id) ?? null; q.mandar(escribirFoto(this.w2, p.t, p.queda, p.fin, q.ack, j, comun, j ? carroDe(p, j) : undefined)); }
		}
		this.pasado = [];
	}
}
