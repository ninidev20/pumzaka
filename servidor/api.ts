// La puerta de las cuentas por HTTP. Recibe un Request y devuelve un Response: se prueba sin abrir puertos.
import { esModo } from '../src/nucleo/reglas';
import { resumenDe } from '../src/nucleo/progreso';
import type { Tienda } from './tienda';
import { Malo, type Cuentas, type Sitio } from './cuentas';

const GRANDE = 16 * 1024;
/** Cuánto puede pedir una misma dirección: un balde que se llena solo. */
class Balde {
	private l = new Map<string, { n: number; t: number }>();
	constructor(private cabe: number, private porSegundo: number, private ahora: () => number) {}
	saca(k: string) {
		const t = this.ahora(), q = this.l.get(k) ?? { n: this.cabe, t };
		q.n = Math.min(this.cabe, q.n + ((t - q.t) / 1000) * this.porSegundo); q.t = t;
		if (this.l.size > 20000) for (const [c, v] of this.l) if (v.n + ((t - v.t) / 1000) * this.porSegundo >= this.cabe) this.l.delete(c);
		this.l.set(k, q);
		if (q.n < 1) return false;
		q.n--; return true;
	}
}
export class Api {
	private todo: Balde; private delicado: Balde;
	/** Cuándo mandó cada cuenta su última partida contra bots. */
	private sueltas = new Map<string, number>();
	constructor(private c: Cuentas, private permite: string[], private ahora: () => number = Date.now, private tienda: Tienda | null = null) { this.todo = new Balde(60, 1.5, ahora); this.delicado = new Balde(12, 1 / 60, ahora); }

	/** De qué página viene. Solo se aceptan las de la lista, o la que entrega este mismo servidor. */
	private sitio(req: Request): Sitio | null {
		const o = req.headers.get('origin'), h = req.headers.get('host');
		if (!o) return null;
		let u: URL; try { u = new URL(o); } catch { return null; }
		const local = u.hostname === 'localhost';
		if (u.protocol !== 'https:' && !local) return null;
		return this.permite.includes(o) || (!this.permite.length && (u.host === h || local)) ? { origen: o, rp: u.hostname } : null;
	}
	async atender(req: Request, que: string, ip: string): Promise<Response> {
		const s = this.sitio(req), h: Record<string, string> = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', vary: 'origin', ...(s ? { 'access-control-allow-origin': s.origen } : {}) };
		if (!s) return Response.json({ error: 'Origen no permitido' }, { status: 403, headers: h });
		if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...h, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type, authorization', 'access-control-max-age': '86400' } });
		try {
			if (req.method !== 'POST') throw new Malo(405, 'Así no se pide.');
			if (!this.todo.saca(ip)) throw new Malo(429, 'Vas muy rápido. Espera un momento.');
			if (/^(crear|entrar|codigo\/usar)$/.test(que) && !this.delicado.saca(ip)) throw new Malo(429, 'Demasiados intentos. Espera unos minutos.');
			if (Number(req.headers.get('content-length') ?? 0) > GRANDE) throw new Malo(413, 'Eso pesa demasiado.');
			const t = await req.text();
			if (t.length > GRANDE) throw new Malo(413, 'Eso pesa demasiado.');
			let d: Record<string, unknown>;
			try { const q: unknown = JSON.parse(t || '{}'); if (!q || typeof q !== 'object' || Array.isArray(q)) throw 0; d = q as Record<string, unknown>; } catch { throw new Malo(400, 'No entendí eso.'); }
			return Response.json(await this.hacer(que, d, s, (req.headers.get('authorization') ?? '').replace(/^Bearer /, '')), { headers: h });
		} catch (e) {
			if (e instanceof Malo) return Response.json({ error: e.message }, { status: e.codigo, headers: h });
			console.error('Falló', que, e instanceof Error ? e.message : e);
			return Response.json({ error: 'Algo falló en el servidor. Prueba en un rato.' }, { status: 500, headers: h });
		}
	}
	private async hacer(que: string, d: Record<string, unknown>, s: Sitio, sesion: string): Promise<object> {
		const c = this.c;
		switch (que) {
			case 'crear/opciones': return c.pedirCrear(d.nombre, s);
			case 'crear': return c.crear(d.llave as never, d, s);
			case 'entrar/opciones': return c.pedirEntrar(s);
			case 'entrar': return c.entrar(d.llave as never, s);
			case 'codigo/usar': return c.usarCodigo(d.codigo);
		}
		const id = c.deSesion(sesion);
		if (!id && que === 'tienda' && this.tienda) return this.tienda.vista();
		if (!id) throw new Malo(401, 'Vuelve a entrar a tu cuenta.');
		switch (que) {
			case 'yo': return c.yo(id);
			case 'yo/cambiar': return c.cambiar(id, d);
			case 'suelta': {
				if (!esModo(d.modo)) throw new Malo(400, 'No entendí eso.');
				// Nadie juega más rápido que el reloj: entre una partida y la otra tiene que caber lo que dice que duró.
				const r = resumenDe(d.resumen, d.modo), t = this.ahora(), antes = this.sueltas.get(id) ?? 0;
				if ((t - antes) / 1000 < r.segundos * 0.8) throw new Malo(429, 'Esa partida llegó antes de tiempo.');
				if (this.sueltas.size > 20000) for (const [k, v] of this.sueltas) if (t - v > 7200e3) this.sueltas.delete(k);
				this.sueltas.set(id, t);
				return c.premiar(id, r, true);
			}
			case 'traer': return c.traer(id, d.progreso);
			case 'codigo': return c.darCodigo(id);
			case 'llave/opciones': return c.pedirLlave(id, s);
			case 'llave': return c.sumarLlave(id, d.llave as never, s);
			case 'amigos': return c.amigos(id);
			case 'amistad': return c.amistad(id, d.que, d.codigo);
			case 'ligas': return c.ligas(id);
			case 'tienda': case 'tienda/comprar': case 'tienda/compra': case 'tienda/devolver': {
				const t = this.tienda;
				if (!t) throw new Malo(404, 'La tienda está cerrada.');
				return que === 'tienda' ? t.vista(id) : que === 'tienda/comprar' ? t.comprar(id, d.articulo, d.centavos, s.origen) : que === 'tienda/compra' ? t.mirar(id, d.compra) : t.devolver(id, d.compra);
			}
			case 'datos': return c.datos(id);
			case 'salir': c.salir(sesion); return {};
			case 'salir/todo': c.salirDeTodo(id, sesion); return {};
			case 'borrar': if (d.seguro !== 'borrar') throw new Malo(400, 'Falta confirmar.'); c.borrar(id); return {};
		}
		throw new Malo(404, 'No hay nada aquí.');
	}
}
