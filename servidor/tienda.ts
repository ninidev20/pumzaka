// La tienda: abre la compra, espera el aviso firmado de quien cobra, entrega y devuelve. Nunca ve una tarjeta.
// Quién cobra se enchufa por fuera (`Cobro`): aquí solo hay uno de ensayo, que no mueve dinero.
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Database } from 'bun:sqlite';
import { articulo, DEVOLVER, nombreArticulo, pagada, precio, TOPE_MES, VITRINA } from '../src/nucleo/tienda';
import type { Recibo, Tienda as Vista } from '../src/red/cuenta';
import { Malo } from './malo';

/** Lo que dice quien cobra cuando algo pasa. */
export interface Aviso { que: 'pagada' | 'devuelta'; compra: string; /** Cómo la llama quien cobra. */ ref: string; centavos: number; moneda: string }
export interface Cobro {
	nombre: string; ensayo: boolean;
	/** Devuelve la página donde se paga. */
	abrir(c: { compra: string; nombre: string; centavos: number; vuelve: string; /** A dónde regresa quien se arrepiente. */ cancela: string }): Promise<string>;
	/** Devuelve el dinero completo. Si falla, revienta. */
	devolver(ref: string, centavos: number): Promise<void>;
	/** Lee un aviso y revisa su firma; `null` si no es de fiar. */
	leer(cabezas: Headers, cuerpo: string): Aviso | null;
}
type Estado = 'abierta' | 'pagada' | 'devolviendo' | 'devuelta' | 'revisar';
interface Compra { id: string; cuenta: string | null; articulo: string; centavos: number; estado: Estado; ref: string | null; creada: number; pagada: number | null; devuelta: number | null }
const DIA = 86_400_000;

export class Tienda {
	constructor(private db: Database, readonly cobro: Cobro, private ahora: () => number = Date.now, private anota: (que: string, datos: object) => void = () => {}) {
		// Un reinicio a media devolución la deja lista para volver a pedirse.
		db.query("UPDATE compras SET estado = 'pagada' WHERE estado = 'devolviendo'").run();
	}
	private una(id: unknown) { return this.db.query<Compra, [string]>('SELECT * FROM compras WHERE id = ?').get(String(id ?? '')); }
	private de(cuenta: string) { return this.db.query<Compra, [string]>("SELECT * FROM compras WHERE cuenta = ? AND estado <> 'abierta' ORDER BY pagada DESC").all(cuenta); }
	private devueltas(cuenta: string) { return this.db.query<{ n: number }, [string, number]>("SELECT COUNT(*) n FROM compras WHERE cuenta = ? AND estado = 'devuelta' AND devuelta > ?").get(cuenta, this.ahora() - DEVOLVER.cada * DIA)!.n; }
	private gastado(cuenta: string) { return this.db.query<{ n: number | null }, [string, number]>("SELECT SUM(centavos) n FROM compras WHERE cuenta = ? AND estado IN ('pagada', 'devolviendo') AND pagada > ?").get(cuenta, this.ahora() - 30 * DIA)!.n ?? 0; }
	private tiene(cuenta: string, art: string) { return !!this.db.query("SELECT 1 FROM compras WHERE cuenta = ? AND articulo = ? AND estado IN ('pagada', 'devolviendo')").get(cuenta, art); }
	/** Hasta cuándo se puede devolver, o 0 si ya no. */
	private hasta(c: Compra) { const h = (c.pagada ?? 0) + DEVOLVER.dias * DIA; return c.estado === 'pagada' && h > this.ahora() ? h : 0; }
	private recibo(c: Compra): Recibo { const a = articulo(c.articulo); return { compra: c.id, articulo: c.articulo, nombre: a ? nombreArticulo(a) : c.articulo, centavos: c.centavos, cuando: c.pagada ?? c.creada, estado: c.estado === 'devolviendo' ? 'pagada' : c.estado, devolverHasta: this.hasta(c) }; }

	vista(cuenta = ''): Vista { return { cobra: this.cobro.nombre, ensayo: this.cobro.ensayo, articulos: VITRINA.map((a) => ({ id: a.id, centavos: a.centavos })), recibos: cuenta ? this.de(cuenta).map((c) => this.recibo(c)) : [] }; }
	/** `visto` es el precio que la persona tenía en pantalla: si cambió, se le avisa antes de cobrar. */
	async comprar(cuenta: string, art: unknown, visto: unknown, origen: string) {
		const a = articulo(art);
		if (!a) throw new Malo(404, 'Eso no se vende aquí.');
		if (visto !== a.centavos) throw new Malo(409, `El precio cambió: ahora cuesta ${precio(a.centavos)}.`);
		if (this.tiene(cuenta, a.id)) throw new Malo(409, 'Esa ya es tuya.');
		if (this.gastado(cuenta) + a.centavos > TOPE_MES) throw new Malo(403, `Llegaste al tope de ${precio(TOPE_MES)} en 30 días. Es para que a nadie se le vaya la mano.`);
		const id = 'PZ-' + Buffer.from(crypto.getRandomValues(new Uint8Array(9))).toString('hex').toUpperCase();
		this.db.query("INSERT INTO compras (id, cuenta, articulo, centavos, estado, creada) VALUES (?, ?, ?, ?, 'abierta', ?)").run(id, cuenta, a.id, a.centavos, this.ahora());
		try { return { compra: id, url: await this.cobro.abrir({ compra: id, nombre: nombreArticulo(a), centavos: a.centavos, vuelve: `${origen}/?compra=${id}`, cancela: `${origen}/?compra=${id}&pago=no` }) }; } catch (e) {
			this.db.query("DELETE FROM compras WHERE id = ? AND estado = 'abierta'").run(id);
			console.error('No se pudo abrir el cobro', e instanceof Error ? e.message : e);
			throw new Malo(502, 'No pudimos abrir el pago. No se cobró nada.');
		}
	}
	/** Cómo va una compra, para quien vuelve de pagar. */
	mirar(cuenta: string, id: unknown): Recibo { const c = this.una(id); if (!c || c.cuenta !== cuenta) throw new Malo(404, 'No encontramos esa compra.'); return this.recibo(c); }
	/** Llega un aviso de quien cobra. Puede venir repetido, tarde o por algo que ya no se puede entregar. */
	async aviso(cabezas: Headers, cuerpo: string): Promise<boolean> {
		const v = this.cobro.leer(cabezas, cuerpo);
		if (!v) return false;
		const c = this.una(v.compra), t = this.ahora();
		if (!c) { this.anota('cobro sin compra', { ref: v.ref }); return true; }
		if (v.que === 'devuelta') { if (c.ref === v.ref && c.estado !== 'devuelta') this.db.query("UPDATE compras SET estado = 'devuelta', devuelta = ? WHERE id = ?").run(t, c.id); return true; }
		if (c.ref === v.ref) return true;
		if (v.centavos !== c.centavos || v.moneda !== 'USD') { this.db.query("UPDATE compras SET estado = 'revisar', ref = ? WHERE id = ? AND estado = 'abierta'").run(v.ref, c.id); this.anota('cobro con otro precio', { compra: c.id, esperado: c.centavos, llego: v.centavos, moneda: v.moneda }); return true; }
		// Pagó dos veces, o borró la cuenta mientras pagaba: el dinero regresa solo.
		if (c.estado !== 'abierta' || !c.cuenta || this.tiene(c.cuenta, c.articulo)) {
			await this.cobro.devolver(v.ref, v.centavos);
			if (c.estado === 'abierta') this.db.query("UPDATE compras SET estado = 'devuelta', ref = ?, pagada = ?, devuelta = ? WHERE id = ?").run(v.ref, t, t, c.id);
			return true;
		}
		this.db.query("UPDATE compras SET estado = 'pagada', ref = ?, pagada = ? WHERE id = ? AND estado = 'abierta'").run(v.ref, t, c.id);
		return true;
	}
	async devolver(cuenta: string, id: unknown): Promise<Vista> {
		const c = this.una(id);
		if (!c || c.cuenta !== cuenta) throw new Malo(404, 'No encontramos esa compra.');
		if (c.estado !== 'pagada') throw new Malo(409, 'Esa compra ya se devolvió.');
		if (!this.hasta(c)) throw new Malo(403, `Ya pasaron los ${DEVOLVER.dias} días para devolverla.`);
		if (this.devueltas(cuenta) >= DEVOLVER.veces) throw new Malo(403, `Ya devolviste ${DEVOLVER.veces} en ${DEVOLVER.cada} días. Escríbenos y lo vemos.`);
		// Se marca antes de pedir el dinero, para que dos toques no la devuelvan dos veces.
		if (!this.db.query("UPDATE compras SET estado = 'devolviendo' WHERE id = ? AND estado = 'pagada'").run(c.id).changes) throw new Malo(409, 'Esa compra ya se está devolviendo.');
		try { await this.cobro.devolver(c.ref!, c.centavos); } catch (e) {
			this.db.query("UPDATE compras SET estado = 'pagada' WHERE id = ? AND estado = 'devolviendo'").run(c.id);
			console.error('No se pudo devolver', c.id, e instanceof Error ? e.message : e);
			throw new Malo(502, 'No pudimos devolver el dinero ahora. La compra sigue igual: prueba en un rato.');
		}
		this.db.query("UPDATE compras SET estado = 'devuelta', devuelta = ? WHERE id = ?").run(this.ahora(), c.id);
		return this.vista(cuenta);
	}
	/** Compras a medias de hace más de tres días: nadie las va a pagar. */
	limpiar() { this.db.query("DELETE FROM compras WHERE estado = 'abierta' AND creada < ?").run(this.ahora() - 3 * DIA); }
}
export { pagada };

/** Hace todo el camino de un cobro (página, aviso firmado, devolución) sin mover un centavo. */
export class CobroEnsayo implements Cobro {
	nombre = 'Ensayo'; ensayo = true;
	readonly devueltos: string[] = [];
	falla = false;
	constructor(private base: () => string, private secreto = Buffer.from(crypto.getRandomValues(new Uint8Array(24))).toString('hex')) {}
	firma(t: string) { return createHmac('sha256', this.secreto).update(t).digest('hex'); }
	private igual(a: string, b: string) { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); }
	async abrir(c: { compra: string; nombre: string; centavos: number; vuelve: string; cancela: string }) { if (this.falla) throw new Error('caído'); const d = Buffer.from(JSON.stringify(c)).toString('base64url'); return `${this.base()}/cobro/ensayo?d=${d}&f=${this.firma(d)}`; }
	async devolver(ref: string) { if (this.falla) throw new Error('caído'); this.devueltos.push(ref); }
	leer(cabezas: Headers, cuerpo: string): Aviso | null { if (!this.igual(cabezas.get('x-firma') ?? '', this.firma(cuerpo))) return null; try { return JSON.parse(cuerpo) as Aviso; } catch { return null; } }
	/** El aviso que mandaría quien cobra. */
	avisar(que: Aviso['que'], compra: string, centavos: number, ref = 'ens_' + compra): { cabezas: Headers; cuerpo: string } { const cuerpo = JSON.stringify({ que, compra, ref, centavos, moneda: 'USD' } satisfies Aviso); return { cabezas: new Headers({ 'x-firma': this.firma(cuerpo) }), cuerpo }; }
	/** La página de pago de mentira: enseña qué se compra y dos botones. */
	async pagina(req: Request, t: Tienda): Promise<Response> {
		const u = new URL(req.url), d = u.searchParams.get('d') ?? '';
		if (!this.igual(u.searchParams.get('f') ?? '', this.firma(d))) return new Response('No hay nada aquí', { status: 404 });
		const c = JSON.parse(Buffer.from(d, 'base64url').toString()) as { compra: string; nombre: string; centavos: number; vuelve: string; cancela: string };
		if (req.method === 'POST') { const paga = (await req.formData()).get('que') === 'paga'; if (paga) { const a = this.avisar('pagada', c.compra, c.centavos); await t.aviso(a.cabezas, a.cuerpo); } return new Response(null, { status: 303, headers: { location: paga ? c.vuelve : c.cancela } }); }
		return new Response(`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Ensayo de pago</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:14px;padding:24px;background:#fff8e6;color:#1a1622;font:18px/1.4 system-ui;text-align:center}form{display:grid;gap:10px}button{font:inherit;font-weight:700;min-height:50px;border:3px solid #1a1622;border-radius:10px;background:#fff}button[value=paga]{background:#22c6bd}</style><h1>Ensayo de pago</h1><p>Aquí no se cobra nada ni se pide tarjeta.<br>Compra ${c.compra}: ${c.nombre}, ${precio(c.centavos)}</p><form method="post"><button name="que" value="paga">Hacer como que pagué</button><button name="que" value="no">Cancelar</button></form>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY' } });
	}
}
