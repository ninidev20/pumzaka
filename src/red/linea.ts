// Tu lado de una partida en línea. El servidor manda; aquí se adelantan tus pasos y tus tiros para que
// respondan al instante, y cuando llega la foto del servidor se vuelve a empezar desde ella con lo que
// todavía no ha visto. A los demás se les ve un pelo atrás, siempre entre dos fotos, para que anden parejo.
import { giroCorto } from '../motor/mates';
import { ARMAS, CUERPO, DT, GRANADA, type TipoArma } from '../nucleo/datos';
import { artillero, carroDe, sentar } from '../nucleo/carros';
import type { Mundo } from '../nucleo/mapa';
import { MODOS, type Modo } from '../nucleo/reglas';
import { actuar, crearPartida, empujar, jugadorNuevo, QUIETO, volar, type Entrada, type Evento, type Jugador, type Partida } from '../nucleo/partida';
import type { ColaDe } from '../nucleo/ligas';
import type { Ganancia, Progreso } from '../nucleo/progreso';
import { gala, type Gala, type Pegado } from '../nucleo/galas';
import { ZOMBIS } from '../nucleo/zombis';
import { CADA, cadaDe, Escribe, escribirEntradas, Lee, leerFoto, redondear, resta16, TIPO, VERSION, type Ajeno, type Cambio, type DelNavegador, type DelServidor, type Foto, type Orden, type Quien } from './cable';

export interface Enchufe { enviar(d: string | Uint8Array<ArrayBuffer>): void; cerrar(): void }
export interface Oidos { abre(): void; llega(d: string | ArrayBuffer | Uint8Array): void; cierra(): void }
/** A dónde va, para quien tenga que escoger la sala antes de abrir el socket. */
export interface Rumbo { modo?: Modo; azar?: boolean; sala?: string; crear?: boolean }
export type Conectar = (o: Oidos, r: Rumbo) => Enchufe;
export interface Avisos {
	/** Empezó una partida (la primera o la siguiente). */
	empieza(): void;
	termina(): void;
	estado(e: Linea['estado'], por?: string, minutos?: number): void;
	frase(id: number, n: number): void;
	espray?(id: number, n: number, p: Pegado): void;
	gente(): void;
	/** Sigues en la fila de las ligas. */
	fila?(hay: number, van: number): void;
	/** Cómo quedaste en tu liga. */
	rango?(c: Cambio): void;
	/** El servidor sumó esta partida a tu cuenta. */
	gano?(g: Ganancia, p: Progreso): void;
	/** Tu cuerpo se corrigió: hay que mover igual lo que se dibuja entre tics. */
	corrige(dx: number, dy: number, dz: number): void;
}
/** Lo tuyo que ya se vio y sonó al adelantarlo: cuando el servidor lo repite, se ignora. */
const YA = new Set<Evento['tipo']>(['disparo', 'cohete', 'salto', 'barrida', 'trampolin', 'saca', 'recarga', 'vacio', 'baila', 'cae']);
const INTENTOS = 6;

export class Linea {
	estado: 'conectando' | 'buscando' | 'jugando' | 'fin' | 'volviendo' | 'cerrada' = 'conectando';
	p!: Partida;
	yo: Jugador | null = null;
	sala = '';
	privada = false;
	/** Partida de liga: no hay bots, no hay otra después, e irse cuesta. */
	liga: ColaDe | null = null;
	gente: Quien[] = [];
	/** Ida y vuelta, en milisegundos. */
	ping = 0;
	/** Segundos para la próxima partida. */
	otra = 0;
	/** Lo que falta por absorber de la última corrección. */
	readonly desvio = { x: 0, y: 0, z: 0 };
	readonly cuenta = { fotos: 0, correcciones: 0, peor: 0, llega: 0, sale: 0 };
	/** Momento de la partida que se está viendo, en tics del servidor. */
	visto = 0;
	private ficha = '';
	private enchufe: Enchufe | null = null;
	private fotos: Foto[] = [];
	private pend: Orden[] = [];
	/** Tiempo simulado de las órdenes aún sin confirmar, incluido el viaje por la red. */
	get sinConfirmarMs() { return Math.round(this.pend.length * 1000 / 60); }
	private porEnviar: Orden[] = [];
	private n = 0;
	private tics = 0;
	private reloj = NaN;
	private vaiven = 0;
	private espera: { t: number; e: Evento }[] = [];
	private ya: Evento[] = [];
	private impulsos = new Map<number, { n: number; vx: number; vy: number; vz: number; t: number }>();
	private reventados = new Set<number>();
	private muertos = new Map<number, number>();
	private sobra: Evento[] = [];
	private w = new Escribe(600);
	private intento = 0;

	constructor(private conectar: Conectar, private saludo: { nombre: string; aspecto: number; gala?: Gala; armas?: TipoArma[]; modo?: Modo; azar?: boolean; sala?: string; crear?: boolean; sesion?: string; liga?: ColaDe }, private mundoDe: (mapa: string) => Mundo, private avisos: Avisos, private luego: (f: () => void, ms: number) => void = (f, ms) => void setTimeout(f, ms)) {
		this.marcar();
	}
	private marcar() {
		const e: Enchufe = (this.enchufe = this.conectar({
			abre: () => this.decir({ que: 'hola', v: VERSION, ...this.saludo, ...(this.ficha ? { ficha: this.ficha } : {}) }),
			llega: (d) => { if (this.enchufe === e || !this.enchufe) this.oir(d); },
			cierra: () => { if (this.enchufe === e) this.cayo(); }
		}, this.saludo));
	}
	private cayo() {
		if (this.estado === 'cerrada') return;
		this.enchufe = null;
		if (this.intento >= INTENTOS || !this.ficha) { this.cerrarse('red'); return; }
		this.poner('volviendo');
		this.luego(() => { if (this.estado === 'volviendo') this.marcar(); }, Math.min(4000, 300 * 2 ** this.intento++));
	}
	private cerrarse(por: string, minutos?: number) { this.estado = 'cerrada'; const e = this.enchufe; this.enchufe = null; e?.cerrar(); this.avisos.estado('cerrada', por, minutos); }
	private poner(e: Linea['estado']) { if (this.estado !== e) { this.estado = e; this.avisos.estado(e); } }
	private decir(m: DelNavegador) { this.enchufe?.enviar(JSON.stringify(m)); }
	frase(n: number) { this.decir({ que: 'frase', n }); }
	espray() { this.decir({ que: 'espray' }); }
	nace(n: number) { if (this.yo) this.yo.pide = n; this.decir({ que: 'nace', n }); }
	reportar(id: number, motivo: number) { this.decir({ que: 'reporta', id, motivo }); }
	salir() { if (this.estado === 'cerrada') return; this.decir({ que: 'chao' }); this.estado = 'cerrada'; const e = this.enchufe; this.enchufe = null; e?.cerrar(); }

	oir(d: string | ArrayBuffer | Uint8Array) {
		if (this.estado === 'cerrada') return;
		if (typeof d !== 'string') {
			const r = new Lee(d);
			this.cuenta.llega += r.queda;
			const t = r.u8();
			if (t === TIPO.foto) { if (this.p) this.foto(leerFoto(r, (id) => this.p.carros.find((c) => c.id === id))); }
			else if (t === TIPO.eco) { const ms = (Math.floor(performance.now()) - r.u32()) >>> 0; if (ms < 60000) this.ping = this.ping ? this.ping * 0.4 + ms * 0.6 : ms; }
			return;
		}
		const m = JSON.parse(d) as DelServidor;
		switch (m.que) {
			case 'entra': this.entrar(m); break;
			case 'gente': this.ponerGente(m.gente); break;
			case 'lugares': for (const [id, n] of m.l) { const j = this.p?.jugadores.find((q) => q.id === id); if (j) j.lugar = n; } break;
			case 'otra': this.otra = m.en; this.poner('fin'); break;
			case 'frase': this.avisos.frase(m.id, m.n); break;
			case 'espray': this.avisos.espray?.(m.id, m.n, m.p); break;
			case 'gano': this.avisos.gano?.(m.g, m.p); break;
			case 'fila': this.poner('buscando'); this.avisos.fila?.(m.hay, m.van); break;
			case 'rango': this.poner('fin'); this.avisos.rango?.(m.c); break;
			case 'no': this.cerrarse(m.por, m.minutos); break;
		}
	}

	private entrar(m: Extract<DelServidor, { que: 'entra' }>) {
		this.ficha = m.ficha;
		this.sala = m.sala;
		this.liga = m.liga ?? null;
		this.saludo = { ...this.saludo, sala: m.sala, crear: false };
		this.privada = m.privada;
		this.intento = 0;
		const p = (this.p = crearPartida(this.mundoDe(m.mapa), MODOS[m.modo], m.semilla));
		p.previa = true;
		p.t = m.t;
		p.empujon = (c, vx, vy, vz) => { if (this.yo && Math.floor(c / 65536) === this.yo.id && !this.impulsos.has(c)) this.impulsos.set(c, { n: this.n, vx, vy, vz, t: this.tics }); };
		this.yo = null;
		this.fotos = []; this.pend = []; this.porEnviar = []; this.espera = []; this.ya = []; this.sobra = [];
		this.impulsos.clear(); this.reventados.clear(); this.muertos.clear();
		this.n = 0; this.reloj = NaN; this.vaiven = 0; this.ping = 0; this.visto = m.t;
		this.desvio.x = this.desvio.y = this.desvio.z = 0;
		this.ponerGente(m.gente);
		this.yo = p.jugadores.find((j) => j.id === m.id) ?? null;
		this.estado = 'jugando';
		this.avisos.estado('jugando');
		this.avisos.empieza();
	}
	private ponerGente(l: Quien[]) {
		this.gente = l;
		if (!this.p) return;
		this.p.jugadores = l.map((q) => {
			const j = this.p.jugadores.find((o) => o.id === q.id) ?? Object.assign(jugadorNuevo(q.id, q.nombre, q.bot, q.aspecto, q.equipo), { y: -50, zombi: q.zombi ? 1 : 0 });
			if (!q.zombi) j.nombre = q.nombre;
			j.equipo = q.equipo;
			j.gala = gala(q.gala);
			return j;
		});
		this.avisos.gente();
	}

	private foto(f: Foto) {
		const p = this.p, yo = this.yo;
		this.cuenta.fotos++;
		// Reloj: en qué tic va el servidor según nuestra propia cuenta, y qué tanto varía al llegar.
		const o = f.t - this.tics;
		if (!Number.isFinite(this.reloj) || Math.abs(o - this.reloj) > 30) { this.reloj = o; this.vaiven = 0; this.visto = f.t - 6; }
		else if (o - this.reloj > 5) {
			// Al vaciarse la cola llegan varias fotos juntas. Recuperar el reloj
			// sin tratar esa ráfaga como si la conexión siguiera inestable.
			this.reloj = o;
			this.vaiven = Math.min(this.vaiven, 1);
		}
		else { this.vaiven += (Math.abs(o - this.reloj) - this.vaiven) * 0.06; this.reloj += (o - this.reloj) * 0.08; }
		this.fotos.push(f);
		if (this.fotos.length > 40) this.fotos.shift();
		p.queda = f.queda;
		p.puntos = f.puntos;
		f.zonas.forEach((q, i) => { if (p.zonas[i]) Object.assign(p.zonas[i], q); });
		if (p.ultimo && f.ultimo) {
			const { hay, sueltos, ...q } = f.ultimo, u = p.ultimo;
			Object.assign(u, q);
			if (hay) { hay.forEach((h, i) => { if (u.botin[i]) u.botin[i].hay = h; }); u.botin.length = u.fijos; u.botin.push(...sueltos); }
		}
		if (p.horda) p.horda.oleada = f.puntos[0];
		if (p.horda && f.campo) { p.horda.descanso = f.campo.descanso; p.obras = f.campo.obras; }
		for (const a of f.ajenos) { const j = p.jugadores.find((q) => q.id === a.id); if (j) { j.bajas = a.bajas; j.muertes = a.muertes; } }
		for (const q of f.eventos) this.repartir(q);
		if (!yo || !f.propio) return;

		while (this.pend.length && resta16(this.pend[0].n, f.ack) <= 0) this.pend.shift();
		const ax = yo.x, ay = yo.y, az = yo.z, vivia = yo.vivo, ev = p.eventos, co = p.cohetes;
		const iba = yo.en;
		f.propio(yo);
		// El carro que manejas arranca de donde va en el servidor; si solo apuntas el cañón, nada más la torre.
		const mio = f.rueda && carroDe(p, yo);
		if (f.rueda && mio) {
			const q = f.rueda.piezas;
			mio.vuelve = 0;
			if (yo.puesto === 0) Object.assign(mio, q); else if (artillero(mio) === yo.puesto) { mio.torre = q.torre; mio.torreA = q.torreA; mio.enfria = q.enfria; }
			const g = f.carros.find((c) => c.id === mio.id)?.gente; if (g) mio.gente = [...g];
			mio.gente[yo.puesto] = yo.id;
		}
		p.eventos = this.sobra;
		p.cohetes = [];
		const guarda = p.empujon;
		p.empujon = undefined;
		for (const [id, i] of this.impulsos) { if (this.tics - i.t > 90) this.impulsos.delete(id); else if (yo.vivo && resta16(i.n, f.ack) <= 0) empujar(yo, i.vx, i.vy, i.vz); }
		for (const c of this.pend) {
			if (yo.vivo) actuar(p, yo, c.e);
			for (const i of this.impulsos.values()) if (yo.vivo && i.n === c.n) empujar(yo, i.vx, i.vy, i.vz);
		}
		if (mio && yo.puesto > 0) sentar(mio, yo);
		p.empujon = guarda;
		p.eventos = ev;
		p.cohetes = co;
		this.sobra.length = 0;
		if (!vivia || !yo.vivo || iba !== yo.en) { this.desvio.x = this.desvio.y = this.desvio.z = 0; return; }
		const dx = ax - yo.x, dy = ay - yo.y, dz = az - yo.z, d = Math.hypot(dx, dy, dz);
		if (d < 1e-4) return;
		if (d > 0.02) { this.cuenta.correcciones++; this.cuenta.peor = Math.max(this.cuenta.peor, d); }
		this.avisos.corrige(-dx, -dy, -dz);
		if (d > 4) { this.desvio.x = this.desvio.y = this.desvio.z = 0; return; }
		this.desvio.x += dx; this.desvio.y += dy; this.desvio.z += dz;
	}
	/** Lo que te toca a ti sale ya; lo demás, cuando la pantalla llegue a ese momento. */
	private repartir(q: { t: number; e: Evento }) {
		const e = q.e, yo = this.yo?.id ?? -1;
		if ('id' in e && e.tipo !== 'cohete' && e.id === yo && YA.has(e.tipo)) return;
		if (e.tipo === 'cohete' && e.de === yo) return;
		if (e.tipo === 'explosion' && e.de === yo) {
			this.impulsos.delete(e.cohete);
			this.p.cohetes = this.p.cohetes.filter((c) => c.id !== e.cohete);
			if (this.reventados.delete(e.cohete)) return;
			this.ya.push(e);
			return;
		}
		if ((e.tipo === 'golpe' || e.tipo === 'baja') && (e.de === yo || e.a === yo)) { if (e.tipo === 'baja' && e.a !== yo) this.muertos.set(e.a, q.t); this.ya.push(e); return; }
		if (e.tipo === 'carro' && (e.id === yo || (this.yo?.en && e.carro === this.yo.en))) { this.ya.push(e); return; }
		if ((e.tipo === 'aparece' || e.tipo === 'toma' || e.tipo === 'moja') && e.id === yo) { this.ya.push(e); return; }
		if (e.tipo === 'fin') { this.ya.push(e); return; }
		this.espera.push(q);
		// Con la pestaña escondida nadie los ve: no hace falta guardarlos todos.
		if (this.espera.length > 400) this.espera.splice(0, 200);
		if (this.ya.length > 60) this.ya.splice(0, 30);
	}

	/** Un tic de los nuestros. Deja en `p.eventos` lo que hay que mostrar y sonar. */
	tic(e: Entrada | null) {
		const p = this.p, yo = this.yo;
		p.eventos = [];
		this.tics++;
		const k = Math.exp(-DT * 13);
		this.desvio.x *= k; this.desvio.y *= k; this.desvio.z *= k;
		if (this.tics % 60 === 1) { this.w.vaciar(); this.w.u8(TIPO.eco); this.w.u32(Math.floor(performance.now()) >>> 0); this.mandar(this.w.sacar()); }
		if (this.estado !== 'jugando' && this.estado !== 'volviendo' && (this.estado !== 'fin' || p.fin)) return;
		p.t++;
		p.queda = Math.max(0, p.queda - DT);

		// Hasta dónde se mira: un poco detrás del servidor, más si la red llega a brincos.
		if (Number.isFinite(this.reloj)) {
			const meta = this.tics + this.reloj - Math.min(15, cadaDe(this.p.reglas.plazas) + 1.5 + this.vaiven * 3), f = meta - this.visto;
			if (Math.abs(f) > 25) this.espera = this.espera.filter((q) => q.t > meta - 20);
			this.visto = Math.abs(f) > 25 ? meta : f > 6 ? meta - 2 : this.visto + 1 + Math.max(-0.12, Math.min(0.3, (f - 1) * 0.1));
		}

		if (yo && this.estado === 'jugando') {
			const q = redondear(e ?? { ...QUIETO, giro: yo.giro, alza: yo.alza }), o: Orden = { n: (this.n = (this.n + 1) & 65535), visto: Math.round(this.visto * 4) & 65535, e: q };
			this.pend.push(o);
			this.porEnviar.push(o);
			if (this.pend.length > 240) this.pend.shift();
			if (this.porEnviar.length >= CADA || (q.disparar && !this.pend[this.pend.length - 2]?.e.disparar)) { this.w.vaciar(); escribirEntradas(this.w, this.porEnviar); this.mandar(this.w.sacar()); this.porEnviar = []; }
			if (yo.vivo) actuar(p, yo, q);
			else yo.vuelve = Math.max(0, yo.vuelve - DT);
		}
		for (const c of p.caidos) c.t += DT;
		p.caidos = p.caidos.filter((c) => c.t < 6);
		const antes = p.eventos.length;
		volar(p);
		// Solo tu cohete revienta por adelantado; los ajenos esperan a lo que diga el servidor.
		p.eventos = p.eventos.filter((q, i) => { if (i < antes || q.tipo !== 'explosion') return true; if (q.de !== yo?.id) return false; this.reventados.add(q.cohete); return true; });

		p.eventos.push(...this.ya);
		this.ya = [];
		if (this.espera.length) {
			const listos = this.espera.filter((q) => q.t <= this.visto);
			if (listos.length) { this.espera = this.espera.filter((q) => q.t > this.visto); for (const q of listos) p.eventos.push(q.e); }
		}
		this.interpolar();
		for (const q of p.eventos) {
			if (q.tipo === 'cohete' && q.de !== yo?.id) p.cohetes.push({ id: q.id, de: q.de, x: q.x, y: q.y, z: q.z, vx: q.vx, vy: q.vy, vz: q.vz, vida: q.que === 'granada' ? GRANADA.mecha : 4, que: q.que, sigue: q.sigue }); else if (q.tipo === 'cohete' && q.sigue) { const c = p.cohetes.find((o) => o.id === q.id); if (c) c.sigue = q.sigue; }
			if (q.tipo === 'explosion') p.cohetes = p.cohetes.filter((c) => c.id !== q.cohete);
			if (q.tipo === 'baja' && q.arma !== 'agua') { const a = p.jugadores.find((j) => j.id === q.a); if (a) p.caidos.push({ id: a.id, x: a.x, y: Math.max(a.y - 6, p.mundo.piso(a.x, a.y + 0.1, a.z)), z: a.z, de: q.de, t: 0 }); }
			if (q.tipo === 'toma') { const b = p.ultimo?.botin.find((o) => o.id === q.n); if (b) b.hay = false; }
			if (q.tipo === 'fin') { p.fin = true; this.avisos.termina(); }
		}
	}
	private mandar(d: Uint8Array<ArrayBuffer>) { this.cuenta.sale += d.length; this.enchufe?.enviar(d); }

	/** Los carros, entre las mismas dos fotos, y cada quien en su puesto. El que manejas ya va adelantado. */
	private rodar(a: Foto, b: Foto, k: number) {
		const p = this.p, yo = this.yo;
		if (!p.carros.length) return;
		for (const j of p.jugadores) if (j !== yo) { j.en = 0; j.puesto = 0; }
		for (const q of a.carros) {
			const c = p.carros.find((o) => o.id === q.id), s = b.carros.find((o) => o.id === q.id) ?? q, mio = !!yo?.vivo && yo.en === q.id;
			if (!c) continue;
			if (!(mio && yo!.puesto === 0)) {
				const brinca = q.vuelve !== s.vuelve || Math.hypot(s.x - q.x, s.y - q.y, s.z - q.z) > 5, h = k > 0.5 ? s : q, r = brinca ? (k >= 1 ? 1 : 0) : k, g = Math.min(1, r), da = (u: number, v: number) => u + giroCorto(v - u) * g;
				c.vuelve = (brinca && k < 1 ? q : h).vuelve;
				c.x = q.x + (s.x - q.x) * r; c.y = q.y + (s.y - q.y) * r; c.z = q.z + (s.z - q.z) * r; c.vx = h.vx; c.vz = h.vz;
				c.giro = da(q.giro, s.giro); c.cabeceo = q.cabeceo + (s.cabeceo - q.cabeceo) * g; c.ladea = q.ladea + (s.ladea - q.ladea) * g;
				if (!mio || artillero(c) !== yo!.puesto) { c.torre = da(q.torre, s.torre); c.torreA = q.torreA + (s.torreA - q.torreA) * g; }
				c.soplando = h.soplando; c.derrapa = h.derrapa; c.suelo = h.suelo;
			} else if (c.gente[1]) { c.torre = q.torre + giroCorto(s.torre - q.torre) * Math.min(1, k); c.torreA = s.torreA; }
			c.vida = s.vida; c.pinta = s.pinta; c.bocina = s.bocina;
			c.gente = mio ? s.gente.map((id, i) => (i === yo!.puesto ? yo!.id : id === yo!.id ? 0 : id)) : s.gente.map((id) => (id === yo?.id ? 0 : id));
			if (c.vuelve <= 0) c.gente.forEach((id, i) => { const j = id ? p.jugadores.find((o) => o.id === id) : undefined; if (j && j.vivo) { if (j !== yo) { j.en = c.id; j.puesto = i; sentar(c, j); } else if (i > 0) sentar(c, j); } });
		}
	}
	/** Pone a los demás donde estaban en el momento `visto`. */
	private interpolar() {
		const l = this.fotos, t = this.visto;
		if (!l.length) return;
		while (l.length > 2 && l[1].t <= t) l.shift();
		const a = l[0], b = l.length > 1 ? l[1] : a, k = b.t > a.t ? Math.max(0, Math.min(1.5, (t - a.t) / (b.t - a.t))) : 0;
		// Banderas y bola: si alguien las lleva, van con quien se ve en pantalla.
		a.cosas.forEach((q, i) => {
			const c = this.p.cosas[i], s = b.cosas[i] ?? q;
			if (!c) return;
			c.lleva = s.lleva; c.tirada = s.tirada;
			const j = c.lleva ? this.p.jugadores.find((o) => o.id === c.lleva) : undefined, r = Math.min(1, k);
			if (j) { c.x = j.x; c.y = j.y + 0.9; c.z = j.z; } else { c.x = q.x + (s.x - q.x) * r; c.y = q.y + (s.y - q.y) * r; c.z = q.z + (s.z - q.z) * r; }
		});
		if (this.p.horda) for (const j of this.p.jugadores) if (j.zombi && j.vivo && !a.ajenos.some((q) => q.id === j.id)) j.vivo = false;
		for (const q of a.ajenos) {
			if (q.id === this.yo?.id) continue;
			const j = this.p.jugadores.find((o) => o.id === q.id);
			if (!j) continue;
			const s = b.ajenos.find((o) => o.id === q.id) ?? q, brinca = Math.hypot(s.x - q.x, s.y - q.y, s.z - q.z) > 4 || s.vivo !== q.vivo, h: Ajeno = k > 0.5 ? s : q, r = brinca ? (k >= 1 ? 1 : 0) : k;
			j.x = q.x + (s.x - q.x) * r; j.y = q.y + (s.y - q.y) * r; j.z = q.z + (s.z - q.z) * r;
			j.vx = h.vx; j.vz = h.vz;
			j.giro = q.giro + giroCorto(s.giro - q.giro) * Math.min(1, k); j.alza = q.alza + (s.alza - q.alza) * Math.min(1, k);
			j.vivo = (brinca && k < 1 ? q : h).vivo;
			const m = this.muertos.get(j.id);
			if (m !== undefined) { if (t >= m + cadaDe(this.p.reglas.plazas)) this.muertos.delete(j.id); else j.vivo = false; }
			if (h.zombi && h.zombi !== j.zombi) { const t = ZOMBIS[h.zombi as 1]; j.zombi = h.zombi; j.talla = t.talla; j.aspecto = t.aspecto; j.nombre = t.nombre; }
			if (this.p.horda) { j.derribo = h.tumbado ? 1 : 0; j.ayuda = h.ayuda; j.vidaMax = 1; j.vida = h.sangre; }
			j.suelo = h.suelo; j.alto = h.bajo ? CUERPO.agachado : CUERPO.alto; j.barre = h.barre ? 0.3 : 0; j.protegido = h.protegido ? 1 : 0; j.celebra = h.celebra; j.planea = h.planea;
			j.arma = Math.max(0, j.armas.indexOf(h.arma));
			if (j.armas[j.arma] !== h.arma) { j.armas = [h.arma]; j.balas = [ARMAS[h.arma].cargador]; j.arma = 0; }
			j.balas[j.arma] = ARMAS[h.arma].cargador;
			j.recarga = h.recarga >= 0 ? (1 - h.recarga) * ARMAS[h.arma].recarga : 0;
			// El baile va corrido de este lado: por la red solo llega si sigue bailando.
			j.baile = h.baile > 0 ? (j.baile > 0 ? j.baile + DT : h.baile) : 0;
		}
		this.rodar(a, b, k);
	}
}
