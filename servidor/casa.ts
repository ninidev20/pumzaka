// Todas las salas de un servidor: a cuál entra cada quien, cuándo se abren y cuándo se cierran.
import { Caminos } from '../src/nucleo/caminos';
import { TICS } from '../src/nucleo/datos';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS, mapasDe } from '../src/nucleo/mapas';
import { Lee, leerEntradas, TIPO, VERSION, type DelNavegador, type DelServidor } from '../src/red/cable';
import { esModo, type Modo } from '../src/nucleo/reglas';
import { esCola, MODOS_LIGA, type ColaDe, type Marca } from '../src/nucleo/ligas';
import { Fila } from './cola';
import { Sala, type Mandar, type Persona, type Premiar, type Sentar } from './sala';

/** Lo que la casa necesita de las cuentas. Sin ellas se juega igual. */
export interface Registro { /** En qué anda alguien en las ligas: su marca y los minutos de castigo que le faltan. */ paraLiga?(id: string, cola: ColaDe): { marca: Marca; castigo: number; abierta: boolean }; sumarLiga?: Sentar; armas?(id: string): unknown; deSesion(s: unknown): string; ropa(id: string, aspecto: unknown, gala: unknown): { nombre: string; aspecto: number; gala: number[] }; premiar: Premiar }

const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export interface Topes { salas: number }

/** Una persona conectada, antes y después de sentarse. */
export class Visita {
	sala: Sala | null = null;
	persona: Persona | null = null;
	/** Mensajes que puede mandar: se gastan al hablar y vuelven con el tiempo. */
	aire = 120;
	constructor(private casa: Casa, readonly mandar: Mandar, readonly cerrar: () => void) {}
	/** Esperando partida de liga: en qué cola, con qué cuenta y qué trae puesto. */
	fila: { cola: ColaDe; cuenta: string; aspecto: unknown; gala: unknown; armas: unknown; desde: number } | null = null;
	no(por: Extract<DelServidor, { que: 'no' }>['por'], minutos?: number) { this.mandar(JSON.stringify({ que: 'no', por, ...(minutos ? { minutos } : {}) } satisfies DelServidor)); this.cerrar(); }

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
	/** Se sienta en una sala de liga que ya tiene su equipo escogido. */
	sentar(s: Sala, equipo: number) {
		const f = this.fila!, q = this.casa.registro!.ropa(f.cuenta, f.aspecto, f.gala);
		this.fila = null; this.sala = s;
		this.persona = s.entrar(this.casa.nuevaFicha(s), q.nombre, q.aspecto, f.armas, this.mandar, q.gala, f.cuenta, equipo);
		this.casa.visitas.set(this.persona, this);
	}
	private aviso(m: DelNavegador) {
		if (!m || typeof m !== 'object') throw new Error('mal');
		if (m.que === 'hola') {
			if (this.sala || this.fila) return;
			if (m.v !== VERSION) { this.no('version'); return; }
			const ya = typeof m.ficha === 'string' ? this.casa.fichas.get(m.ficha) : undefined;
			if (ya) {
				const q = ya.personas.get(m.ficha as string);
				if (q) { this.casa.echar(q); this.sala = ya; this.persona = q; ya.volver(q, this.mandar); this.casa.visitas.set(q, this); return; }
				this.casa.fichas.delete(m.ficha as string);
			}
			if (m.liga !== undefined) { if (esCola(m.liga)) this.casa.formar(this, m.liga, m); else this.no('mal'); return; }
			let s: Sala | null;
			const fija = this.casa.fija;
			const modo: Modo = esModo(m.modo) ? m.modo : 'todos';
			if (fija) {
				// Aquí vive una sola sala y la puerta ya escogió: lo que diga el saludo no la cambia.
				s = this.casa.salas.get(fija) ?? null;
				if (!s) { this.no(m.ficha ? 'reinicio' : 'no-existe'); return; }
				if (!s.cabe) { this.no('llena'); return; }
			} else if (m.crear) { s = this.casa.abrir(true, modo); if (!s) { this.no('lleno'); return; } }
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
		if (this.fila && m.que === 'chao') { this.casa.desformar(this); return; }
		if (!this.sala || !this.persona) return;
		if (m.que === 'frase') this.sala.frase(this.persona, m.n);
		else if (m.que === 'espray') this.sala.espray(this.persona);
		else if (m.que === 'nace') this.sala.nace(this.persona, m.n);
		else if (m.que === 'reporta') this.sala.reportar(this.persona, m.id, Number.isInteger(m.motivo) ? m.motivo : -1);
		else if (m.que === 'chao') { const s = this.sala, q = this.persona; this.sala = null; this.persona = null; s.salir(q); this.casa.fichas.delete(q.ficha); this.casa.visitas.delete(q); }
	}
	/** Se cerró el socket. */
	seFue() { if (this.fila) this.casa.desformar(this); if (this.sala && this.persona && this.casa.visitas.get(this.persona) === this) { this.sala.perder(this.persona); this.casa.visitas.delete(this.persona); } this.sala = null; this.persona = null; }
	soltar() { this.sala = null; this.persona = null; this.cerrar(); }
}

export class Casa {
	readonly salas = new Map<string, Sala>();
	readonly fichas = new Map<string, Sala>();
	readonly visitas = new Map<Persona, Visita>();
	/** Los mapas no cambian: los comparten todas las casas de un mismo proceso. */
	private static mundos = new Map<string, Caminos>();
	/** Si la casa es de una sola sala, su código. */
	fija = '';
	private tics = 0;
	constructor(private topes: Topes = { salas: 40 }, private azar: () => number = () => crypto.getRandomValues(new Uint32Array(1))[0], private anota: (que: string, datos: object) => void = () => {}, readonly registro: Registro | null = null) {}

	// ── Ligas ─────────────────────────────────────────────────────────────────────────────────────
	private filas: Record<ColaDe, Fila<Visita>> = { dedos: new Fila(), mouse: new Fila() };
	/** Cuánta gente espera en cada cola. */
	esperan(c: ColaDe) { return this.filas[c].l.length; }
	private seg() { return this.tics / TICS; }
	formar(v: Visita, cola: ColaDe, m: { sesion?: unknown; aspecto?: unknown; gala?: unknown; armas?: unknown }) {
		const r = this.registro, c = r?.deSesion(m.sesion) ?? '';
		if (!c || !r?.paraLiga) { v.no('cuenta'); return; }
		// Recargó la página a media partida: vuelve a su puesto.
		for (const s of this.salas.values()) if (s.liga && !s.cerrada) for (const q of s.personas.values()) if (q.cuenta === c) { this.echar(q); v.sala = s; v.persona = q; s.volver(q, v.mandar); this.visitas.set(q, v); return; }
		const { marca, castigo, abierta } = r.paraLiga(c, cola);
		if (!abierta) { v.no('horario'); return; }
		if (castigo > 0) { v.no('castigo', castigo); return; }
		for (const f of Object.values(this.filas)) { const ya = f.l.find((q) => q.cuenta === c); if (ya) { f.sale(c); ya.quien.fila = null; ya.quien.no('acabo'); } }
		v.fila = { cola, cuenta: c, aspecto: m.aspecto, gala: m.gala, armas: m.armas, desde: this.seg() };
		this.filas[cola].entra({ cuenta: c, marca, desde: v.fila.desde, quien: v });
		this.contarFila(v);
	}
	/** Antes de apagar el servidor: suma lo que cada quien llevaba y avisa. */
	cerrar() {
		for (const v of [...this.visitas.values()]) { const s = v.sala, q = v.persona; if (!s || !q) continue; if (s.liga) s.apagar(); else s.salir(q); v.no('reinicio'); }
		for (const f of Object.values(this.filas)) for (const q of [...f.l]) q.quien.no('reinicio');
	}
	desformar(v: Visita) { if (v.fila) { this.filas[v.fila.cola].sale(v.fila.cuenta); v.fila = null; } }
	private contarFila(v: Visita) { if (v.fila) v.mandar(JSON.stringify({ que: 'fila', hay: this.filas[v.fila.cola].l.length, van: Math.round(this.seg() - v.fila.desde) } satisfies DelServidor)); }
	private emparejar() {
		for (const cola of ['dedos', 'mouse'] as const) {
			const f = this.filas[cola];
			if (this.salas.size < this.topes.salas) for (const [a, b] of f.paso(this.seg())) {
				const s = this.abrir(true, MODOS_LIGA[this.azar() % MODOS_LIGA.length], undefined, cola);
				// Sin sala libre vuelven a la fila con lo que ya habían esperado.
				if (!s) { for (const q of [...a, ...b]) f.entra(q); break; }
				a.forEach((q) => q.quien.sentar(s, 0)); b.forEach((q) => q.quien.sentar(s, 1));
			}
			for (const q of f.l) this.contarFila(q.quien);
		}
	}

	visita(mandar: Mandar, cerrar: () => void) { return new Visita(this, mandar, cerrar); }
	private caminos = (mapa: string) => { let c = Casa.mundos.get(mapa); if (!c) Casa.mundos.set(mapa, (c = new Caminos(new Mundo(MAPAS[mapa]())))); return c; };
	/** Deja listos los caminos de todos los mapas, para que abrir una sala no trabe a las demás. */
	calentar() { for (const id of Object.keys(MAPAS)) { const c = this.caminos(id); if (c.mundo.datos.lugares.carros) void c.carros; } }
	abrir(privada: boolean, modo: Modo = 'todos', mapa?: string, liga: ColaDe | null = null, codigo = ''): Sala | null {
		if (this.salas.size >= this.topes.salas) return null;
		let c = codigo;
		const l = mapasDe(modo);
		if (!c) do { c = ''; for (let i = 0; i < 5; i++) c += LETRAS[this.azar() % LETRAS.length]; } while (this.salas.has(c));
		const s = new Sala(c, privada, modo, mapa ?? l[this.azar() % l.length], this.caminos, l, this.azar() & 0x7fffffff, this.anota, (c, r) => { try { return this.registro?.premiar(c, r) ?? null; } catch { return null; } }, liga, (a) => { try { return this.registro?.sumarLiga?.(a) ?? new Map(); } catch (e) { this.anota('falla', { que: 'liga', por: String(e) }); return new Map(); } });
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
			if (s.sola > (s.liga ? (s.cerrada ? 1 : 90) : s.privada ? 60 : 21) * TICS) this.salas.delete(s.codigo);
		}
		if (this.tics % TICS === 0) this.emparejar();
		if (++this.tics % 300 === 0) for (const [f, s] of this.fichas) if (!s.personas.has(f) || !this.salas.has(s.codigo)) this.fichas.delete(f);
		if (this.tics % 6 === 0) for (const v of this.visitas.values()) v.aire = Math.min(120, v.aire + 8);
	}
	/** En qué sala está una cuenta, si cabe alguien más. */
	donde(cuenta: string): { sala: string } | null { for (const s of this.salas.values()) for (const q of s.personas.values()) if (q.cuenta === cuenta && q.mandar) return { sala: s.cabe ? s.codigo : '' }; return null; }
	resumen() { let gente = 0; for (const s of this.salas.values()) gente += s.conectadas; return { salas: this.salas.size, gente }; }
}
