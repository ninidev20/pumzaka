// Todas las salas de un servidor: a cuál entra cada quien, cuándo se abren y cuándo se cierran.
import { Caminos } from '../src/nucleo/caminos';
import { TICS } from '../src/nucleo/datos';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS, mapasDe } from '../src/nucleo/mapas';
import { Lee, leerEntradas, TIPO, VERSION, type DelNavegador, type DelServidor } from '../src/red/cable';
import { esModo, type Modo } from '../src/nucleo/reglas';
import { Sala, type Mandar, type Persona, type Premiar } from './sala';

/** Lo que la casa necesita de las cuentas. Sin ellas se juega igual. */
export interface Registro { deSesion(s: unknown): string; ropa(id: string, aspecto: unknown, gala: unknown): { nombre: string; aspecto: number; gala: number[] }; premiar: Premiar }

const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export interface Topes { salas: number }

/** Una persona conectada, antes y después de sentarse. */
export class Visita {
	sala: Sala | null = null;
	persona: Persona | null = null;
	/** Mensajes que puede mandar: se gastan al hablar y vuelven con el tiempo. */
	aire = 120;
	constructor(private casa: Casa, readonly mandar: Mandar, readonly cerrar: () => void) {}
	private no(por: Extract<DelServidor, { que: 'no' }>['por']) { this.mandar(JSON.stringify({ que: 'no', por } satisfies DelServidor)); this.cerrar(); }

	llega(d: string | Uint8Array) {
		if (--this.aire < 0) { this.cerrar(); return; }
		try {
			if (typeof d === 'string') this.aviso(JSON.parse(d) as DelNavegador);
			else {
				const r = new Lee(d), t = r.u8();
				if (t === TIPO.eco && d.length === 5) this.mandar(new Uint8Array(d));
				else if (t === TIPO.entradas && this.sala && this.persona) { const l = leerEntradas(r); if (l) this.sala.recibir(this.persona, l); else this.no('mal'); }
			}
		} catch { this.no('mal'); }
	}
	private aviso(m: DelNavegador) {
		if (!m || typeof m !== 'object') throw new Error('mal');
		if (m.que === 'hola') {
			if (this.sala) return;
			if (m.v !== VERSION) { this.no('version'); return; }
			const ya = typeof m.ficha === 'string' ? this.casa.fichas.get(m.ficha) : undefined;
			if (ya) {
				const q = ya.personas.get(m.ficha as string);
				if (q) { this.casa.echar(q); this.sala = ya; this.persona = q; ya.volver(q, this.mandar); this.casa.visitas.set(q, this); return; }
				this.casa.fichas.delete(m.ficha as string);
			}
			let s: Sala | null;
			const modo: Modo = esModo(m.modo) ? m.modo : 'todos';
			if (m.crear) { s = this.casa.abrir(true, modo); if (!s) { this.no('lleno'); return; } }
			else if (typeof m.sala === 'string' && m.sala) {
				s = this.casa.salas.get(m.sala.toUpperCase()) ?? null;
				if (!s) { this.no('no-existe'); return; }
				if (!s.cabe) { this.no('llena'); return; }
			} else { s = this.casa.buscar(modo); if (!s) { this.no('lleno'); return; } }
			this.sala = s;
			const c = this.casa.registro?.deSesion(m.sesion) ?? '', q = c ? this.casa.registro!.ropa(c, m.aspecto, m.gala) : { nombre: m.nombre, aspecto: m.aspecto, gala: m.gala };
			this.persona = s.entrar(this.casa.nuevaFicha(s), q.nombre, q.aspecto, m.armas, this.mandar, q.gala, c);
			this.casa.visitas.set(this.persona, this);
			return;
		}
		if (!this.sala || !this.persona) return;
		if (m.que === 'frase') this.sala.frase(this.persona, m.n);
		else if (m.que === 'espray') this.sala.espray(this.persona);
		else if (m.que === 'nace') this.sala.nace(this.persona, m.n);
		else if (m.que === 'reporta') this.sala.reportar(this.persona, m.id, Number.isInteger(m.motivo) ? m.motivo : -1);
		else if (m.que === 'chao') { const s = this.sala, q = this.persona; this.sala = null; this.persona = null; s.salir(q); this.casa.fichas.delete(q.ficha); this.casa.visitas.delete(q); }
	}
	/** Se cerró el socket. */
	seFue() { if (this.sala && this.persona && this.casa.visitas.get(this.persona) === this) { this.sala.perder(this.persona); this.casa.visitas.delete(this.persona); } this.sala = null; this.persona = null; }
	soltar() { this.sala = null; this.persona = null; this.cerrar(); }
}

export class Casa {
	readonly salas = new Map<string, Sala>();
	readonly fichas = new Map<string, Sala>();
	readonly visitas = new Map<Persona, Visita>();
	private mundos = new Map<string, Caminos>();
	private tics = 0;
	constructor(private topes: Topes = { salas: 40 }, private azar: () => number = () => crypto.getRandomValues(new Uint32Array(1))[0], private anota: (que: string, datos: object) => void = () => {}, readonly registro: Registro | null = null) {}

	visita(mandar: Mandar, cerrar: () => void) { return new Visita(this, mandar, cerrar); }
	private caminos = (mapa: string) => { let c = this.mundos.get(mapa); if (!c) this.mundos.set(mapa, (c = new Caminos(new Mundo(MAPAS[mapa]())))); return c; };
	/** Deja listos los caminos de todos los mapas, para que abrir una sala no trabe a las demás. */
	calentar() { for (const id of Object.keys(MAPAS)) { const c = this.caminos(id); if (c.mundo.datos.lugares.carros) void c.carros; } }
	abrir(privada: boolean, modo: Modo = 'todos', mapa?: string): Sala | null {
		if (this.salas.size >= this.topes.salas) return null;
		let c = '';
		const l = mapasDe(modo);
		do { c = ''; for (let i = 0; i < 5; i++) c += LETRAS[this.azar() % LETRAS.length]; } while (this.salas.has(c));
		const s = new Sala(c, privada, modo, mapa ?? l[this.azar() % l.length], this.caminos, l, this.azar() & 0x7fffffff, this.anota, (c, r) => { try { return this.registro?.premiar(c, r) ?? null; } catch { return null; } });
		this.salas.set(c, s);
		return s;
	}
	/** La sala abierta con más gente y un puesto libre; si no hay, una nueva. */
	buscar(modo: Modo = 'todos'): Sala | null {
		let mejor: Sala | null = null;
		for (const s of this.salas.values()) if (!s.privada && s.modo === modo && s.cabe && (!mejor || s.personas.size > mejor.personas.size)) mejor = s;
		return mejor ?? this.abrir(false, modo);
	}
	nuevaFicha(s: Sala) { const f = [0, 0, 0, 0].map(() => this.azar().toString(36).padStart(7, '0')).join(''); this.fichas.set(f, s); return f; }
	/** La misma persona entró desde otra pestaña: la vieja se suelta. */
	echar(q: Persona) { const v = this.visitas.get(q); if (v) { this.visitas.delete(q); v.soltar(); } }

	tic() {
		for (const s of this.salas.values()) {
			s.tic();
			s.sola = s.conectadas ? 0 : s.sola + 1;
			// Una sala con enlace espera un rato a que lleguen; una pública sin gente se cierra enseguida.
			if (s.sola > (s.privada ? 60 : 21) * TICS) this.salas.delete(s.codigo);
		}
		if (++this.tics % 300 === 0) for (const [f, s] of this.fichas) if (!s.personas.has(f) || !this.salas.has(s.codigo)) this.fichas.delete(f);
		if (this.tics % 6 === 0) for (const v of this.visitas.values()) v.aire = Math.min(120, v.aire + 8);
	}
	/** En qué sala está una cuenta, si cabe alguien más. */
	donde(cuenta: string): { sala: string } | null { for (const s of this.salas.values()) for (const q of s.personas.values()) if (q.cuenta === cuenta && q.mandar) return { sala: s.cabe ? s.codigo : '' }; return null; }
	resumen() { let gente = 0; for (const s of this.salas.values()) gente += s.conectadas; return { salas: this.salas.size, gente }; }
}
