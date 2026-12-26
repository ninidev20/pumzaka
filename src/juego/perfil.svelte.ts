// Quién eres y qué has ganado: sin cuenta vive en este navegador; con cuenta, en el servidor.
import { alDia, diaDe, nivelDe, progresoDe, progresoNuevo, sumar, type Ganancia, type Progreso, type Resumen } from '../nucleo/progreso';
import { Fallo, Oficina, type Amigos, type Entrada, type Ficha, type Ligas, type Tienda } from '../red/cuenta';
import type { Ajustes } from './ajustes';

const PROGRESO = 'pumzaka.progreso', SESION = 'pumzaka.sesion';
const lee = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const guarda = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* sin permiso para guardar */ } };
const delNavegador = () => { try { return progresoDe(JSON.parse(lee(PROGRESO) ?? 'null')); } catch { return progresoNuevo(); } };

export class Perfil {
	/** Lo ganado en este navegador sin cuenta. */
	suelto = $state.raw<Progreso>(delNavegador());
	cuenta = $state.raw<Ficha | null>(null);
	amigos = $state.raw<Amigos | null>(null);
	ligas = $state.raw<Ligas | null>(null);
	/** Precios y recibos; `null` mientras no se sepa o si la tienda está cerrada. */
	tienda = $state.raw<Tienda | null>(null);
	/** Lo que dejó la última partida. */
	ganancia = $state.raw<Ganancia | null>(null);
	/** Con sesión guardada pero sin respuesta todavía. */
	buscando = $state(false);
	ocupado = $state(false);
	error = $state('');
	readonly progreso = $derived(alDia(this.cuenta?.progreso ?? this.suelto, diaDe(Date.now())));
	readonly nivel = $derived(nivelDe(this.progreso.xp));
	private oficina: Oficina | null;
	/** Cuando ya se sabe si la sesión guardada sirve. */
	lista: Promise<void> = Promise.resolve();
	private pendiente: ReturnType<typeof setTimeout> | null = null;

	/** `url` vacía: esta página no tiene cuentas. `viste` pone en el juego lo que trae la cuenta. */
	constructor(url: string, private ajustes: () => Ajustes, private viste: (a: Partial<Ajustes>) => void) {
		this.oficina = url ? new Oficina(url, lee(SESION) ?? '') : null;
		void this.verTienda();
		if (this.oficina?.sesion) {
			this.buscando = true;
			this.lista = this.oficina.yo().then((f) => this.pon(f), (e) => { if (e instanceof Fallo && e.codigo === 401) this.olvida(); }).finally(() => (this.buscando = false));
		}
	}
	get hayCuentas() { return !!this.oficina; }
	get sesion() { return this.oficina?.sesion || undefined; }
	private pon(f: Ficha) { this.cuenta = f; void this.verLigas(); this.viste({ nombre: f.nombre === 'Invitado' ? '' : f.nombre, aspecto: f.aspecto, gala: f.gala, armas: f.armas }); }
	private guardaSuelto(p: Progreso) { this.suelto = p; guarda(PROGRESO, p.xp || p.partidas ? JSON.stringify(p) : null); }
	private olvida() { if (this.oficina) this.oficina.sesion = ''; guarda(SESION, null); this.cuenta = null; this.amigos = null; this.ligas = null; this.viste({}); }

	/** Suma una partida jugada en este aparato. */
	async partida(r: Resumen) {
		if (this.oficina?.sesion) {
			try { const q = await this.oficina.suelta(r.modo, $state.snapshot(r) as Resumen); this.gano(q.g, q.p); return; } catch (e) { if (!(e instanceof Fallo) || e.codigo !== 0) return; /* sin red: se guarda aquí y se suma al volver */ }
		}
		const q = sumar(this.suelto, r, diaDe(Date.now()));
		this.guardaSuelto(q.p);
		if (q.g.xp) this.ganancia = q.g;
	}
	gano(g: Ganancia, p: Progreso) { if (this.cuenta) this.cuenta = { ...this.cuenta, progreso: p }; if (g.xp) this.ganancia = g; }
	/** Lo que hizo el servidor mientras no mirábamos. */
	async refresca() { if (!this.cuenta || !this.oficina) return; try { this.cuenta = { ...this.cuenta, progreso: (await this.oficina.yo()).progreso }; } catch { /* se verá la próxima vez */ } }
	/** Cambiaste algo en los ajustes: la cuenta lo guarda un momento después. */
	avisa() {
		if (!this.cuenta || !this.oficina) return;
		if (this.pendiente) clearTimeout(this.pendiente);
		this.pendiente = setTimeout(() => { this.pendiente = null; const a = $state.snapshot(this.ajustes()) as Ajustes; this.oficina?.cambiar({ nombre: a.nombre, aspecto: a.aspecto, gala: a.gala, armas: a.armas }).catch(() => {}); }, 900);
	}
	/** Corre algo que habla con el servidor, muestra el error si falla y no deja apretar dos veces. */
	private async haz<T>(f: (o: Oficina) => Promise<T>): Promise<T | null> {
		if (this.ocupado || !this.oficina) return null;
		this.ocupado = true; this.error = '';
		try { return await f(this.oficina); } catch (e) {
			const n = (e as Error).name;
			// Cerró la ventana de la llave: no es un error que haya que explicarle.
			this.error = n === 'NotAllowedError' || n === 'AbortError' ? '' : n === 'InvalidStateError' ? 'Ese aparato ya tiene una llave de esta cuenta.' : e instanceof Fallo ? e.message : 'Este navegador no pudo usar una llave. Prueba con otro o usa un código.';
			if (e instanceof Fallo && e.codigo === 401) this.olvida();
			return null;
		} finally { this.ocupado = false; }
	}
	private async adentro(e: Entrada | null) {
		if (!e || !this.oficina) return false;
		this.oficina.sesion = e.sesion; guarda(SESION, e.sesion);
		this.pon(e.yo);
		return true;
	}
	async crear() {
		const a = $state.snapshot(this.ajustes()) as Ajustes, bien = await this.adentro(await this.haz((o) => o.crear({ nombre: a.nombre, aspecto: a.aspecto, gala: a.gala, armas: a.armas, progreso: this.suelto })));
		if (bien) this.guardaSuelto(progresoNuevo());
		return bien;
	}
	private async traer() { if (!this.suelto.xp) return; const f = await this.haz((o) => o.traer(this.suelto)); if (f) { this.cuenta = f; this.guardaSuelto(progresoNuevo()); } }
	async entrar() { const bien = await this.adentro(await this.haz((o) => o.entrar())); if (bien) await this.traer(); return bien; }
	async usarCodigo(c: string) { const bien = await this.adentro(await this.haz((o) => o.usarCodigo(c))); if (bien) await this.traer(); return bien; }
	darCodigo() { return this.haz((o) => o.codigo()); }
	async otraLlave() { const f = await this.haz((o) => o.otraLlave()); if (f) this.cuenta = f; return !!f; }
	async verse(visible: boolean) { const f = await this.haz((o) => o.cambiar({ visible })); if (f) this.cuenta = f; }
	async verLigas() { if (!this.cuenta || !this.oficina) return; try { this.ligas = await this.oficina.ligas(); this.error = ''; } catch { this.error = 'No pudimos traer tu liga. Cierra y vuelve a abrir.'; } }
	async verTienda() { if (!this.oficina) return; try { this.tienda = await this.oficina.tienda(); } catch { /* cerrada */ } }
	/** Abre la compra y devuelve la página donde se paga. */
	async comprar(articulo: string, centavos: number) { return (await this.haz((o) => o.comprar(articulo, centavos)))?.url ?? ''; }
	/** Vuelve de pagar: el aviso de quien cobra puede tardar unos segundos. */
	async volvio(compra: string, veces = 12) {
		for (let i = 0; i < veces && this.oficina?.sesion; i++) {
			try { const r = await this.oficina.compra(compra); if (r.estado !== 'abierta' || i === veces - 1) { await this.ponerFicha(); return r; } } catch (e) { if (!(e instanceof Fallo) || e.codigo) return null; }
			await new Promise((r) => setTimeout(r, i < 3 ? 700 : 2000));
		}
		return null;
	}
	private async ponerFicha() { if (this.oficina) try { this.cuenta = await this.oficina.yo(); } catch { /* se verá al recargar */ } }
	async devolver(compra: string) { const t = await this.haz((o) => o.devolver(compra)); if (t) { this.tienda = t; await this.ponerFicha(); } return !!t; }
	async verAmigos() { if (!this.cuenta || !this.oficina) return; try { this.amigos = await this.oficina.amigos(); } catch { /* se intenta otra vez */ } }
	async amistad(que: 'pedir' | 'quitar' | 'bloquear', codigo: string) { const l = await this.haz((o) => o.amistad(que, codigo)); if (l) this.amigos = l; return !!l; }
	datos() { return this.haz((o) => o.datos()); }
	async salir() { await this.haz((o) => o.salir()); this.olvida(); }
	async salirDeTodo() { return !!(await this.haz((o) => o.salirDeTodo())); }
	async borrar() { const b = await this.haz((o) => o.borrar()); if (b) this.olvida(); return !!b; }
	/** Bota lo ganado en este navegador. */
	borrarSuelto() { this.guardaSuelto(progresoNuevo()); this.ganancia = null; this.viste({}); }
}
