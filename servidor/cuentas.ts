// Cuentas: se entra con la llave del dispositivo (passkey), sin correo ni contraseña que guardar.
// De cada quien se sabe el apodo, lo que lleva puesto, su progreso y sus amigos. Nada más.
import { Database } from 'bun:sqlite';
import { generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse, type AuthenticationResponseJSON, type AuthenticatorTransport, type RegistrationResponseJSON } from '@simplewebauthn/server';
import { mochila, type TipoArma } from '../src/nucleo/datos';
import { esGente, gala, type Gala } from '../src/nucleo/galas';
import { diaDe, juntar, nivelDe, progresoDe, progresoNuevo, sumar, vestible, type Ganancia, type Progreso, type Resumen } from '../src/nucleo/progreso';
import type { Amigo, Amigos, Ficha, Ligas } from '../src/red/cuenta';
import { abierta, CASTIGOS, CIMA_CABEN, CIMA_CON, COLOCACION, marcaNueva, mover, rangoDe, renovar, temporada, type ColaDe, type Horario, type Marca, type Rango } from '../src/nucleo/ligas';
import type { Cambio } from '../src/red/cable';
import { apodo } from './filtro';
import { Malo } from './malo';
import type { Acta } from './sala';

/** De dónde viene la página: a ese dominio quedan amarradas las llaves. */
export interface Sitio { rp: string; origen: string }
export { Malo };

const MIN = 60_000, DIA = 86_400_000;
/** Lo que se le cree al día a lo jugado contra bots, que el servidor no puede ver. */
export const TOPE_SUELTO = 1500;
/** Lo más que se trae al crear la cuenta: alcanza de sobra para abrirlo todo jugando sin cuenta. */
const TOPE_INVITADO = 60_000;
const AMIGOS_MAX = 100, SESION = 180 * DIA;
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const letras = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => LETRAS[b & 31]).join('');
const ficha = () => Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');
const huella = (s: string) => new Bun.CryptoHasher('sha256').update(s).digest('hex');

interface Fila { id: string; codigo: string; nombre: string; aspecto: number; gala: string; armas: string; progreso: string; suelto_dia: number; suelto_xp: number; visible: number; creada: number; vista: number }
interface Llave { id: string; cuenta: string; publica: Uint8Array<ArrayBuffer>; usos: number; por: string; creada: number }

export class Cuentas {
	readonly db: Database;
	/** Retos de llave y códigos para otro aparato: viven minutos y en memoria. */
	private espera = new Map<string, { vence: number; que: 'crear' | 'entrar' | 'llave'; id: string; sitio: Sitio }>();
	private codigos = new Map<string, { vence: number; cuenta: string }>();
	/** Quién está conectado y en qué sala, si se puede entrar. Lo pone la casa. */
	donde: (cuenta: string) => { sala: string } | null = () => null;

	/** `desde`: cuándo empieza la primera temporada de ligas. En cero, la de prueba sigue abierta. */
	constructor(ruta = ':memory:', private ahora: () => number = Date.now, private desde = 0) {
		this.db = new Database(ruta, { create: true, strict: true });
		this.db.exec(`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON; PRAGMA busy_timeout = 3000;
			CREATE TABLE IF NOT EXISTS cuentas (id TEXT PRIMARY KEY, codigo TEXT NOT NULL UNIQUE, nombre TEXT NOT NULL, aspecto INTEGER NOT NULL, gala TEXT NOT NULL, armas TEXT NOT NULL, progreso TEXT NOT NULL, suelto_dia INTEGER NOT NULL DEFAULT 0, suelto_xp INTEGER NOT NULL DEFAULT 0, visible INTEGER NOT NULL DEFAULT 1, creada INTEGER NOT NULL, vista INTEGER NOT NULL) STRICT;
			CREATE TABLE IF NOT EXISTS llaves (id TEXT PRIMARY KEY, cuenta TEXT NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, publica BLOB NOT NULL, usos INTEGER NOT NULL, por TEXT NOT NULL, creada INTEGER NOT NULL) STRICT;
			CREATE TABLE IF NOT EXISTS sesiones (huella TEXT PRIMARY KEY, cuenta TEXT NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, vista INTEGER NOT NULL) STRICT;
			CREATE TABLE IF NOT EXISTS lazos (de TEXT NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, a TEXT NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, que TEXT NOT NULL CHECK (que IN ('pide', 'amigo', 'bloquea')), PRIMARY KEY (de, a)) STRICT;
			CREATE TABLE IF NOT EXISTS ligas (cuenta TEXT NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, cola TEXT NOT NULL, temporada INTEGER NOT NULL, mu REAL NOT NULL, duda REAL NOT NULL, jugadas INTEGER NOT NULL, ganadas INTEGER NOT NULL, PRIMARY KEY (cuenta, cola, temporada)) STRICT;
			CREATE TABLE IF NOT EXISTS castigos (cuenta TEXT PRIMARY KEY REFERENCES cuentas(id) ON DELETE CASCADE, veces INTEGER NOT NULL, ultima INTEGER NOT NULL, hasta INTEGER NOT NULL) STRICT;
			CREATE TABLE IF NOT EXISTS revision (id INTEGER PRIMARY KEY, cuenta TEXT NOT NULL REFERENCES cuentas(id) ON DELETE CASCADE, cuando INTEGER NOT NULL, cola TEXT NOT NULL, modo TEXT NOT NULL, senales TEXT NOT NULL, informe TEXT NOT NULL, vista INTEGER NOT NULL DEFAULT 0) STRICT;
			CREATE TABLE IF NOT EXISTS compras (id TEXT PRIMARY KEY, cuenta TEXT REFERENCES cuentas(id) ON DELETE SET NULL, articulo TEXT NOT NULL, centavos INTEGER NOT NULL, estado TEXT NOT NULL CHECK (estado IN ('abierta', 'pagada', 'devolviendo', 'devuelta', 'revisar')), ref TEXT, creada INTEGER NOT NULL, pagada INTEGER, devuelta INTEGER) STRICT;
			CREATE INDEX IF NOT EXISTS compras_cuenta ON compras(cuenta); CREATE INDEX IF NOT EXISTS ligas_tabla ON ligas(temporada, cola, mu); CREATE INDEX IF NOT EXISTS revision_cuenta ON revision(cuenta); CREATE INDEX IF NOT EXISTS lazos_a ON lazos(a); CREATE INDEX IF NOT EXISTS llaves_cuenta ON llaves(cuenta); CREATE INDEX IF NOT EXISTS sesiones_cuenta ON sesiones(cuenta);`);
	}
	cerrar() { this.db.close(); }
	/** Bota lo vencido. Se llama de vez en cuando. */
	limpiar() {
		const t = this.ahora();
		for (const m of [this.espera, this.codigos]) for (const [k, v] of m) if (v.vence < t) m.delete(k);
		this.db.query('DELETE FROM sesiones WHERE vista < ?').run(t - SESION);
		this.db.query('DELETE FROM revision WHERE cuando < ?').run(t - 60 * DIA);
	}
	private fila(id: string): Fila { const f = this.db.query<Fila, [string]>('SELECT * FROM cuentas WHERE id = ?').get(id); if (!f) throw new Malo(401, 'Vuelve a entrar a tu cuenta.'); return f; }
	private esperar(que: 'crear' | 'entrar' | 'llave', reto: string, id: string, sitio: Sitio) {
		if (this.espera.size > 5000) this.limpiar();
		if (this.espera.size > 5000) throw new Malo(503, 'Hay mucha gente entrando. Prueba en un minuto.');
		this.espera.set(reto, { vence: this.ahora() + 5 * MIN, que, id, sitio });
	}
	/** Cada reto sirve una sola vez, para lo que se pidió y desde donde se pidió. */
	private gastar(que: 'crear' | 'entrar' | 'llave', reto: string, sitio: Sitio) {
		const e = this.espera.get(reto);
		this.espera.delete(reto);
		if (!e || e.vence < this.ahora() || e.que !== que || e.sitio.origen !== sitio.origen) throw new Malo(400, 'Se tardó mucho. Prueba otra vez.');
		return e;
	}
	private static retoDe(r: { response?: { clientDataJSON?: unknown } }): string { try { return String(JSON.parse(Buffer.from(String(r.response!.clientDataJSON), 'base64url').toString()).challenge); } catch { throw new Malo(400, 'Esa llave no sirvió.'); } }

	private async opcionesDeLlave(que: 'crear' | 'llave', id: string, nombre: string, sitio: Sitio, ya: Llave[] = []) {
		const o = await generateRegistrationOptions({ rpName: 'Pumzaka', rpID: sitio.rp, userName: nombre, userDisplayName: nombre, userID: new TextEncoder().encode(id) as Uint8Array<ArrayBuffer>, attestationType: 'none', excludeCredentials: ya.map((l) => ({ id: l.id, transports: JSON.parse(l.por) as AuthenticatorTransport[] })), authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' } });
		this.esperar(que, o.challenge, id, sitio);
		return o;
	}
	private async guardarLlave(que: 'crear' | 'llave', r: RegistrationResponseJSON, sitio: Sitio) {
		const reto = Cuentas.retoDe(r), e = this.gastar(que, reto, sitio);
		const v = await verifyRegistrationResponse({ response: r, expectedChallenge: reto, expectedOrigin: sitio.origen, expectedRPID: sitio.rp, requireUserVerification: false }).catch(() => null);
		if (!v?.verified) throw new Malo(400, 'Esa llave no sirvió.');
		const c = v.registrationInfo.credential;
		return { id: e.id, guarda: () => this.db.query('INSERT INTO llaves (id, cuenta, publica, usos, por, creada) VALUES (?, ?, ?, ?, ?, ?)').run(c.id, e.id, c.publicKey, c.counter, JSON.stringify(c.transports ?? []), this.ahora()) };
	}
	pedirCrear(nombre: unknown, sitio: Sitio) { return this.opcionesDeLlave('crear', crypto.randomUUID(), apodo(nombre, []), sitio); }
	/** Crea la cuenta y le pasa todo lo ganado sin cuenta. */
	async crear(r: RegistrationResponseJSON, trae: { nombre?: unknown; aspecto?: unknown; gala?: unknown; armas?: unknown; progreso?: unknown }, sitio: Sitio) {
		const l = await this.guardarLlave('crear', r, sitio), t = this.ahora(), p = progresoDe(trae.progreso);
		p.xp = Math.min(p.xp, TOPE_INVITADO);
		const ropa = vestible(nivelDe(p.xp).nivel, esGente(trae.aspecto) ? trae.aspecto : 0, gala(trae.gala));
		this.db.transaction(() => {
			let codigo = letras(7);
			while (this.db.query('SELECT 1 FROM cuentas WHERE codigo = ?').get(codigo)) codigo = letras(7);
			this.db.query('INSERT INTO cuentas (id, codigo, nombre, aspecto, gala, armas, progreso, creada, vista) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(l.id, codigo, apodo(trae.nombre, []), ropa.aspecto, JSON.stringify(ropa.gala), JSON.stringify(mochila(trae.armas)), JSON.stringify(p), t, t);
			l.guarda();
		})();
		return { sesion: this.abrirSesion(l.id), yo: this.yo(l.id) };
	}
	async pedirEntrar(sitio: Sitio) { const o = await generateAuthenticationOptions({ rpID: sitio.rp, userVerification: 'preferred' }); this.esperar('entrar', o.challenge, '', sitio); return o; }
	async entrar(r: AuthenticationResponseJSON, sitio: Sitio) {
		const reto = Cuentas.retoDe(r);
		this.gastar('entrar', reto, sitio);
		const l = this.db.query<Llave, [string]>('SELECT * FROM llaves WHERE id = ?').get(String(r.id));
		if (!l) throw new Malo(404, 'Esa llave no tiene cuenta aquí. Puedes crear una.');
		const v = await verifyAuthenticationResponse({ response: r, expectedChallenge: reto, expectedOrigin: sitio.origen, expectedRPID: sitio.rp, requireUserVerification: false, credential: { id: l.id, publicKey: new Uint8Array(l.publica), counter: l.usos, transports: JSON.parse(l.por) } }).catch(() => null);
		if (!v?.verified) throw new Malo(400, 'Esa llave no sirvió.');
		this.db.query('UPDATE llaves SET usos = ? WHERE id = ?').run(v.authenticationInfo.newCounter, l.id);
		return { sesion: this.abrirSesion(l.cuenta), yo: this.yo(l.cuenta) };
	}
	pedirLlave(id: string, sitio: Sitio) { const ya = this.db.query<Llave, [string]>('SELECT * FROM llaves WHERE cuenta = ?').all(id); if (ya.length >= 10) throw new Malo(400, 'Ya tienes diez llaves.'); return this.opcionesDeLlave('llave', id, this.fila(id).nombre, sitio, ya); }
	async sumarLlave(id: string, r: RegistrationResponseJSON, sitio: Sitio) { const l = await this.guardarLlave('llave', r, sitio); if (l.id !== id) throw new Malo(400, 'Esa llave no sirvió.'); l.guarda(); return this.yo(id); }

	private abrirSesion(id: string) { const s = ficha(); this.db.query('INSERT INTO sesiones (huella, cuenta, vista) VALUES (?, ?, ?)').run(huella(s), id, this.ahora()); return s; }
	/** De quién es una sesión, o '' si no sirve. Solo se guarda su huella: quien robe la base no puede entrar. */
	deSesion(s: unknown): string {
		if (typeof s !== 'string' || s.length !== 43) return '';
		const h = huella(s), q = this.db.query<{ cuenta: string; vista: number }, [string]>('SELECT cuenta, vista FROM sesiones WHERE huella = ?').get(h), t = this.ahora();
		if (!q || q.vista < t - SESION) return '';
		if (t - q.vista > DIA) { this.db.query('UPDATE sesiones SET vista = ? WHERE huella = ?').run(t, h); this.db.query('UPDATE cuentas SET vista = ? WHERE id = ?').run(t, q.cuenta); }
		return q.cuenta;
	}
	salir(s: string) { this.db.query('DELETE FROM sesiones WHERE huella = ?').run(huella(s)); }
	/** Cierra la cuenta en todos los demás aparatos. */
	salirDeTodo(id: string, menos: string) { this.db.query('DELETE FROM sesiones WHERE cuenta = ? AND huella <> ?').run(id, huella(menos)); }

	/** Un código corto para entrar en otro aparato que no comparte tus llaves. Dura cinco minutos y sirve una vez. */
	darCodigo(id: string) { for (const [k, v] of this.codigos) if (v.cuenta === id) this.codigos.delete(k); const c = letras(8); this.codigos.set(c, { vence: this.ahora() + 5 * MIN, cuenta: id }); return { codigo: c, segundos: 300 }; }
	usarCodigo(c: unknown) {
		const k = String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''), q = this.codigos.get(k);
		this.codigos.delete(k);
		if (!q || q.vence < this.ahora()) throw new Malo(404, 'Ese código no sirve o ya venció.');
		return { sesion: this.abrirSesion(q.cuenta), yo: this.yo(q.cuenta) };
	}

	/** Lo que compró y no devolvió. */
	compradas(id: string) { return this.db.query<{ articulo: string }, [string]>("SELECT DISTINCT articulo FROM compras WHERE cuenta = ? AND estado IN ('pagada', 'devolviendo')").all(id).map((q) => q.articulo); }
	yo(id: string): Ficha {
		const f = this.fila(id), progreso = progresoDe(JSON.parse(f.progreso)), compradas = this.compradas(id);
		return { codigo: f.codigo, nombre: f.nombre, ...vestible(nivelDe(progreso.xp).nivel, f.aspecto, gala(JSON.parse(f.gala)), compradas), compradas, armas: JSON.parse(f.armas), progreso, visible: !!f.visible, llaves: this.db.query<{ n: number }, [string]>('SELECT COUNT(*) n FROM llaves WHERE cuenta = ?').get(id)!.n };
	}
	/** Con qué entra a una partida: lo que tiene puesto, si su nivel lo abre. */
	ropa(id: string, aspecto: unknown, g: unknown): { nombre: string; aspecto: number; gala: Gala } { const f = this.fila(id); return { nombre: f.nombre, ...vestible(nivelDe(progresoDe(JSON.parse(f.progreso)).xp).nivel, esGente(aspecto) ? aspecto : 0, gala(g), this.compradas(id)) }; }
	cambiar(id: string, d: { nombre?: unknown; aspecto?: unknown; gala?: unknown; armas?: unknown; visible?: unknown }): Ficha {
		const f = this.fila(id), y = this.yo(id), r = vestible(nivelDe(y.progreso.xp).nivel, esGente(d.aspecto) ? d.aspecto : y.aspecto, d.gala === undefined ? y.gala : gala(d.gala), y.compradas), armas: TipoArma[] = d.armas === undefined ? y.armas : mochila(d.armas);
		this.db.query('UPDATE cuentas SET nombre = ?, aspecto = ?, gala = ?, armas = ?, visible = ? WHERE id = ?').run(d.nombre === undefined ? f.nombre : apodo(d.nombre, []), r.aspecto, JSON.stringify(r.gala), JSON.stringify(armas), d.visible === undefined ? f.visible : d.visible ? 1 : 0, id);
		return this.yo(id);
	}
	/** Suma una partida. Las `sueltas` se jugaron contra bots en su aparato y tienen tope diario. */
	premiar(id: string, r: Resumen, suelta = false): { g: Ganancia; p: Progreso } {
		return this.db.transaction(() => {
			const f = this.fila(id), dia = diaDe(this.ahora()), ya = f.suelto_dia === dia ? f.suelto_xp : 0, q = sumar(progresoDe(JSON.parse(f.progreso)), r, dia, suelta ? TOPE_SUELTO - ya : Infinity);
			this.db.query('UPDATE cuentas SET progreso = ?, suelto_dia = ?, suelto_xp = ? WHERE id = ?').run(JSON.stringify(q.p), suelta ? dia : f.suelto_dia, suelta ? ya + q.g.xp : f.suelto_xp, id);
			return q;
		}).immediate();
	}
	/** Entró a su cuenta desde un aparato donde había jugado sin ella: lo de ahí se suma, con el mismo tope de un día. */
	traer(id: string, x: unknown): Ficha {
		this.db.transaction(() => {
			const f = this.fila(id), dia = diaDe(this.ahora()), ya = f.suelto_dia === dia ? f.suelto_xp : 0, b = progresoDe(x);
			b.xp = Math.min(b.xp, TOPE_SUELTO - ya);
			this.db.query('UPDATE cuentas SET progreso = ?, suelto_dia = ?, suelto_xp = ? WHERE id = ?').run(JSON.stringify(juntar(progresoDe(JSON.parse(f.progreso)), b.xp > 0 ? b : progresoNuevo())), dia, ya + b.xp, id);
		}).immediate();
		return this.yo(id);
	}

	amigos(id: string): Amigos {
		const de = (sql: string) => this.db.query<{ codigo: string; nombre: string; aspecto: number; progreso: string; id: string; visible: number }, [string]>(sql).all(id);
		const corto = (q: { codigo: string; nombre: string; aspecto: number; progreso: string }): Amigo => ({ codigo: q.codigo, nombre: q.nombre, aspecto: q.aspecto, nivel: nivelDe(progresoDe(JSON.parse(q.progreso)).xp).nivel });
		return {
			amigos: de("SELECT c.* FROM lazos l JOIN cuentas c ON c.id = l.a WHERE l.de = ? AND l.que = 'amigo' ORDER BY c.nombre").map((q) => { const d = q.visible ? this.donde(q.id) : null; return { ...corto(q), ...(d ? { conectado: true, sala: d.sala } : {}) }; }),
			piden: de("SELECT c.* FROM lazos l JOIN cuentas c ON c.id = l.de WHERE l.a = ? AND l.que = 'pide' AND NOT EXISTS (SELECT 1 FROM lazos b WHERE b.de = l.a AND b.a = l.de AND b.que = 'bloquea') ORDER BY c.nombre").map(corto),
			pedidos: de("SELECT c.* FROM lazos l JOIN cuentas c ON c.id = l.a WHERE l.de = ? AND l.que = 'pide' ORDER BY c.nombre").map(corto),
			bloqueados: de("SELECT c.* FROM lazos l JOIN cuentas c ON c.id = l.a WHERE l.de = ? AND l.que = 'bloquea' ORDER BY c.nombre").map(corto)
		};
	}
	private lazo(de: string, a: string) { return this.db.query<{ que: string }, [string, string]>('SELECT que FROM lazos WHERE de = ? AND a = ?').get(de, a)?.que ?? ''; }
	private cuantos(id: string) { return this.db.query<{ n: number }, [string]>("SELECT COUNT(*) n FROM lazos WHERE de = ? AND que <> 'bloquea'").get(id)!.n; }
	/** Pedir, aceptar, quitar o bloquear a alguien por su código. */
	amistad(id: string, que: unknown, codigo: unknown): Amigos {
		const o = this.db.query<{ id: string }, [string]>('SELECT id FROM cuentas WHERE codigo = ?').get(String(codigo ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''))?.id;
		if (!o) throw new Malo(404, 'No hay nadie con ese código.');
		if (o === id) throw new Malo(400, 'Ese código es el tuyo.');
		const pon = (de: string, a: string, q: string) => this.db.query('INSERT INTO lazos (de, a, que) VALUES (?, ?, ?) ON CONFLICT (de, a) DO UPDATE SET que = excluded.que').run(de, a, q), quita = (de: string, a: string) => this.db.query('DELETE FROM lazos WHERE de = ? AND a = ?').run(de, a);
		this.db.transaction(() => {
			const mio = this.lazo(id, o), suyo = this.lazo(o, id);
			if (que === 'quitar') { quita(id, o); if (suyo !== 'bloquea') quita(o, id); return; }
			if (que === 'bloquear') { pon(id, o, 'bloquea'); if (suyo !== 'bloquea') quita(o, id); return; }
			if (que !== 'pedir') throw new Malo(400, 'No entendí eso.');
			if (mio === 'amigo') return;
			if (this.cuantos(id) >= AMIGOS_MAX) throw new Malo(400, `Llegaste al tope de ${AMIGOS_MAX} amigos.`);
			// A quien te bloqueó no se le avisa, y a ti tampoco se te dice.
			if (suyo === 'bloquea') { pon(id, o, 'pide'); return; }
			if (suyo === 'pide') { pon(id, o, 'amigo'); pon(o, id, 'amigo'); } else pon(id, o, 'pide');
		})();
		return this.amigos(id);
	}

	// ── Ligas ─────────────────────────────────────────────────────────────────────────────────────
	private marca(id: string, cola: ColaDe): Marca {
		const n = temporada(this.ahora(), this.desde).n, q = this.db.query<Marca & { temporada: number }, [string, string]>('SELECT mu, duda, jugadas, ganadas, temporada FROM ligas WHERE cuenta = ? AND cola = ? ORDER BY temporada DESC LIMIT 1').get(id, cola);
		if (!q) return marcaNueva();
		const m = { mu: q.mu, duda: q.duda, jugadas: q.jugadas, ganadas: q.ganadas };
		return q.temporada === n ? m : renovar(m);
	}
	private anotar(id: string, cola: ColaDe, m: Marca) { this.db.query('INSERT INTO ligas (cuenta, cola, temporada, mu, duda, jugadas, ganadas) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (cuenta, cola, temporada) DO UPDATE SET mu = excluded.mu, duda = excluded.duda, jugadas = excluded.jugadas, ganadas = excluded.ganadas').run(id, cola, temporada(this.ahora(), this.desde).n, m.mu, m.duda, m.jugadas, m.ganadas); }
	private clasificados(cola: ColaDe) { return this.db.query<{ n: number }, [string, number, number]>('SELECT COUNT(*) n FROM ligas WHERE cola = ? AND temporada = ? AND jugadas >= ?').get(cola, temporada(this.ahora(), this.desde).n, COLOCACION)!.n; }
	private rango(id: string, cola: ColaDe, m = this.marca(id, cola)): Rango {
		if (m.jugadas < COLOCACION || this.clasificados(cola) < CIMA_CON) return rangoDe(m);
		const arriba = this.db.query<{ n: number }, [string, number, number, number, string]>('SELECT COUNT(*) n FROM ligas WHERE cola = ? AND temporada = ? AND jugadas >= ? AND mu > ? AND cuenta <> ?').get(cola, temporada(this.ahora(), this.desde).n, COLOCACION, m.mu, id)!.n;
		return rangoDe(m, arriba < CIMA_CABEN);
	}
	/** Minutos que le faltan a un castigo por irse. */
	private castigo(id: string) { const q = this.db.query<{ hasta: number }, [string]>('SELECT hasta FROM castigos WHERE cuenta = ?').get(id); return q ? Math.max(0, Math.ceil((q.hasta - this.ahora()) / MIN)) : 0; }
	private castigar(id: string) {
		const t = this.ahora(), q = this.db.query<{ veces: number; ultima: number }, [string]>('SELECT veces, ultima FROM castigos WHERE cuenta = ?').get(id), veces = Math.min(CASTIGOS.length, Math.max(0, (q?.veces ?? 0) - Math.floor((t - (q?.ultima ?? t)) / DIA)) + 1), m = CASTIGOS[veces - 1];
		this.db.query('INSERT INTO castigos (cuenta, veces, ultima, hasta) VALUES (?, ?, ?, ?) ON CONFLICT (cuenta) DO UPDATE SET veces = excluded.veces, ultima = excluded.ultima, hasta = excluded.hasta').run(id, veces, t, t + m * MIN);
		return m;
	}
	/** Horas en que abren las ligas; `null` es siempre. */
	horario: Horario | null = null;
	paraLiga(id: string, cola: ColaDe) { return { marca: this.marca(id, cola), castigo: this.castigo(id), abierta: abierta(this.horario, this.ahora()) }; }
	/** Suma una partida de liga, toda o nada. Lo sospechoso se guarda para que lo mire una persona. */
	sumarLiga(a: Acta): Map<string, Cambio> {
		return this.db.transaction(() => {
			const r = new Map<string, Cambio>(), gente = a.gente.filter((q) => this.db.query('SELECT 1 FROM cuentas WHERE id = ?').get(q.cuenta)), marcas = new Map(gente.map((q) => [q.cuenta, this.marca(q.cuenta, a.cola)])), del = (e: number) => gente.filter((q) => q.equipo === e).map((q) => marcas.get(q.cuenta)!);
			const antes = new Map(gente.map((q) => [q.cuenta, this.rango(q.cuenta, a.cola)]));
			for (const q of gente) {
				if (a.anulada && !q.seFue) continue;
				const otros = del(1 - q.equipo), s = q.seFue ? 0 : a.gana < 0 ? 0.5 : a.gana === q.equipo ? 1 : 0;
				if (otros.length) this.anotar(q.cuenta, a.cola, mover(marcas.get(q.cuenta)!, del(q.equipo), otros, s, q.peso));
			}
			for (const q of gente) {
				const c: Cambio = { antes: antes.get(q.cuenta)!, ahora: this.rango(q.cuenta, a.cola) };
				if (a.anulada && !q.seFue) c.anulada = true;
				if (q.seFue) c.castigo = this.castigar(q.cuenta);
				r.set(q.cuenta, c);
				if (q.informe && q.senales.length) this.db.query('INSERT INTO revision (cuenta, cuando, cola, modo, senales, informe) VALUES (?, ?, ?, ?, ?, ?)').run(q.cuenta, this.ahora(), a.cola, a.modo, JSON.stringify(q.senales), JSON.stringify(q.informe));
			}
			return r;
		}).immediate();
	}
	/** Tu lugar en las dos colas y los mejores de cada una. */
	ligas(id: string): Ligas {
		const t = temporada(this.ahora(), this.desde), una = (cola: ColaDe) => {
			const m = this.marca(id, cola), n = this.clasificados(cola), cima = n >= CIMA_CON;
			const l = this.db.query<Marca & { nombre: string; aspecto: number; cuenta: string }, [string, number, number]>('SELECT l.*, c.nombre, c.aspecto FROM ligas l JOIN cuentas c ON c.id = l.cuenta WHERE l.cola = ? AND l.temporada = ? AND l.jugadas >= ? ORDER BY l.mu DESC LIMIT 20').all(cola, t.n, COLOCACION);
			return { rango: this.rango(id, cola, m), jugadas: m.jugadas, ganadas: m.ganadas, clasificados: n, mejores: l.map((q) => ({ nombre: q.nombre, aspecto: q.aspecto, rango: rangoDe(q, cima), yo: q.cuenta === id })) };
		};
		return { temporada: t.n, hasta: t.hasta, castigo: this.castigo(id), horario: this.horario, abierta: abierta(this.horario, this.ahora()), dedos: una('dedos'), mouse: una('mouse') };
	}
	/** Casos para mirar: dos señales en una partida, o la misma en tres. */
	casos() {
		const l = this.db.query<{ id: number; cuenta: string; codigo: string; nombre: string; cuando: number; cola: string; modo: string; senales: string; informe: string }, []>('SELECT r.*, c.codigo, c.nombre FROM revision r JOIN cuentas c ON c.id = r.cuenta WHERE r.vista = 0 ORDER BY r.cuando').all(), por = new Map<string, typeof l>();
		for (const q of l) por.set(q.cuenta, [...(por.get(q.cuenta) ?? []), q]);
		return [...por.values()].filter((g) => { const s = g.map((q) => JSON.parse(q.senales) as string[]); return s.some((q) => q.length > 1) || s.flat().some((x, _i, t) => t.filter((y) => y === x).length > 2); }).map((g) => ({ codigo: g[0].codigo, nombre: g[0].nombre, partidas: g.map((q) => ({ id: q.id, cuando: new Date(q.cuando).toISOString(), cola: q.cola, modo: q.modo, senales: JSON.parse(q.senales) as string[], informe: JSON.parse(q.informe) as object })) }));
	}
	/** Ya se miraron: no vuelven a salir. */
	visto(codigo: string) { this.db.query('UPDATE revision SET vista = 1 WHERE cuenta = (SELECT id FROM cuentas WHERE codigo = ?)').run(codigo); }

	/** Todo lo que se sabe de alguien, para que se lo lleve. */
	datos(id: string) {
		const f = this.fila(id), { codigo, nombre, aspecto, creada, vista } = f, a = this.amigos(id), n = (l: Amigo[]) => l.map((q) => ({ nombre: q.nombre, codigo: q.codigo }));
		return { codigo, nombre, aspecto, gala: JSON.parse(f.gala), armas: JSON.parse(f.armas), progreso: JSON.parse(f.progreso), visible: !!f.visible, creada: new Date(creada).toISOString(), ultimaVisita: new Date(vista).toISOString(), llaves: this.db.query<Llave, [string]>('SELECT * FROM llaves WHERE cuenta = ?').all(id).map((l) => ({ id: l.id, creada: new Date(l.creada).toISOString() })), compras: this.db.query('SELECT id, articulo, centavos, estado, creada, pagada, devuelta FROM compras WHERE cuenta = ?').all(id), ligas: this.db.query('SELECT cola, temporada, mu, duda, jugadas, ganadas FROM ligas WHERE cuenta = ?').all(id), castigo: this.db.query('SELECT veces, ultima, hasta FROM castigos WHERE cuenta = ?').get(id), revision: this.db.query<{ cuando: number; senales: string; informe: string }, [string]>('SELECT cuando, senales, informe FROM revision WHERE cuenta = ?').all(id).map((q) => ({ cuando: new Date(q.cuando).toISOString(), senales: JSON.parse(q.senales), informe: JSON.parse(q.informe) })), amigos: n(a.amigos), pedidos: n(a.pedidos), bloqueados: n(a.bloqueados) };
	}
	/** Borra la cuenta y todo lo que cuelga de ella. No hay copia escondida ni vuelta atrás. De las compras queda el recibo sin dueño, porque es dinero. */
	borrar(id: string) {
		for (const [k, v] of this.codigos) if (v.cuenta === id) this.codigos.delete(k);
		this.db.query('DELETE FROM cuentas WHERE id = ?').run(id);
		this.db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
	}
	cuantas() { return this.db.query<{ n: number }, []>('SELECT COUNT(*) n FROM cuentas').get()!.n; }
}
