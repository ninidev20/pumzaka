// Pumzaka en línea sobre Cloudflare: cada partida es un Durable Object y otro hace de lobby. Las reglas son
// las mismas del servidor propio (`casa.ts` y `sala.ts`); aquí solo cambia quién pone los sockets y el reloj.
import { DurableObject } from 'cloudflare:workers';
import { TICS } from '../src/nucleo/datos';
import { esModo, type Modo } from '../src/nucleo/reglas';
import type { DelServidor } from '../src/red/cable';
import { Casa, type Visita } from './casa';
import { Lobby as Cuentas, type Noticia } from './lobby';
import { Reloj } from './reloj';

interface Env { Sala: EspacioNube<object>; Lobby: EspacioNube<Lobby>; ASSETS: { fetch(r: Request): Promise<Response> } }
const CODIGO = /^[A-HJ-NP-Z2-9]{5}$/;
/** Más callado que esto es que se fue: el juego manda algo cada dos segundos. Y cada cuánto se le avisa al lobby. */
const MUDO = 20_000, AVISO = 15_000;
/** Un lobby por lado del mundo: así nadie de Panamá cae en una sala de España. */
const lado = (r: Request) => { const c = (r as { cf?: { continent?: string } }).cf?.continent; return c === 'EU' || c === 'AF' ? 'europa' : c === 'AS' || c === 'OC' ? 'asia' : 'america'; };

/** Contesta por el mismo socket, que es donde el juego espera la razón. */
function decirNo(por: Extract<DelServidor, { que: 'no' }>['por']) {
	const { 0: suyo, 1: mio } = new WebSocketPair();
	mio.accept(); mio.send(JSON.stringify({ que: 'no', por } satisfies DelServidor)); mio.close(1000);
	return new Response(null, { status: 101, webSocket: suyo } as ResponseInit);
}

export class Lobby extends DurableObject<Env> {
	private l = new Cuentas();
	asignar(modo: Modo, cualquiera: boolean) { return this.l.asignar(modo, cualquiera, Date.now()); }
	noticia(n: Noticia) { this.l.noticia(n, Date.now()); }
	quitar(codigo: string) { this.l.quitar(codigo); }
}

export class Sala extends DurableObject<Env> {
	private casa = new Casa({ salas: 1 }, undefined, (que, d) => console.log(JSON.stringify({ que, ...d })));
	private socios = new Map<EnchufeNube, { v: Visita; oido: number }>();
	private marcha: ReturnType<typeof setInterval> | null = null;
	private reloj = new Reloj(TICS);
	private lobby = '';
	private dicho = ''; private avisado = 0; private revisado = 0;

	/** La puerta ya decidió que es aquí. Contesta 409 si no hay puesto, para que busque otra. */
	async fetch(r: Request): Promise<Response> {
		const h = r.headers, codigo = h.get('x-sala')!, modo = h.get('x-modo'), abre = h.get('x-abre');
		this.casa.fija = codigo;
		let s = this.casa.salas.get(codigo);
		if (abre) {
			// Una sala privada nueva no se monta sobre otra que ya tenga ese código.
			if (s && (abre === 'privada' || s.privada || s.modo !== modo)) return new Response(null, { status: 409 });
			if (!s && esModo(modo)) { s = this.casa.abrir(abre === 'privada', modo, undefined, null, codigo)!; this.lobby = s.privada ? '' : h.get('x-lobby')!; this.andar(); }
			const vienen = [...this.socios.values()].filter((q) => !q.v.persona).length;
			if (!s || !s.cabe || s.personas.size + vienen >= s.plazas) { this.avisar(true); return new Response(null, { status: 409 }); }
		}
		const { 0: suyo, 1: mio } = new WebSocketPair();
		mio.accept();
		mio.binaryType = 'arraybuffer';
		const v = this.casa.visita((d) => { try { mio.send(d); } catch { /* ya se había ido */ } }, () => this.soltar(mio)), socio = { v, oido: Date.now() };
		this.socios.set(mio, socio);
		// Quien abre y no saluda no se queda ocupando.
		setTimeout(() => { if (!v.persona) this.soltar(mio); }, MUDO);
		mio.addEventListener('message', (m) => {
			const d = m.data as string | ArrayBuffer;
			if (!this.socios.has(mio)) return;
			if ((typeof d === 'string' ? d.length : d.byteLength) > 2048) { this.soltar(mio); return; }
			socio.oido = Date.now();
			v.llega(typeof d === 'string' ? d : new Uint8Array(d));
		});
		mio.addEventListener('close', () => this.soltar(mio));
		mio.addEventListener('error', () => this.soltar(mio));
		return new Response(null, { status: 101, webSocket: suyo } as ResponseInit);
	}
	private soltar(w: EnchufeNube) {
		const q = this.socios.get(w);
		if (!q) return;
		this.socios.delete(w);
		q.v.seFue();
		try { w.close(1000); } catch { /* ya estaba cerrado */ }
	}
	private andar() {
		if (this.marcha) return;
		this.reloj.empezar(performance.now());
		this.marcha = setInterval(() => {
			for (let n = this.reloj.debe(performance.now()); n > 0; n--) this.casa.tic();
			const t = Date.now();
			if (t - this.revisado > 1000) { this.revisado = t; for (const [w, q] of [...this.socios]) if (t - q.oido > MUDO) this.soltar(w); this.avisar(); }
			if (!this.casa.salas.size) this.apagar();
		}, 1000 / TICS / 2);
	}
	/** Sin partida no hay reloj: Cloudflare puede dormir la sala y deja de contar. */
	private apagar() {
		if (this.marcha) clearInterval(this.marcha);
		this.marcha = null;
		for (const w of [...this.socios.keys()]) this.soltar(w);
		if (this.lobby) this.ctx.waitUntil(this.env.Lobby.getByName(this.lobby).quitar(this.casa.fija).catch(() => {}));
		this.lobby = this.dicho = '';
	}
	/** Le cuenta al lobby cuánta gente hay: al cambiar, y de vez en cuando para que no la dé por cerrada. */
	private avisar(ya = false) {
		const s = this.casa.salas.get(this.casa.fija), t = Date.now();
		if (!s || !this.lobby) return;
		const n: Noticia = { codigo: s.codigo, modo: s.modo, gente: s.personas.size, cabe: s.cabe }, d = JSON.stringify(n);
		if (!ya && d === this.dicho && t - this.avisado < AVISO) return;
		this.dicho = d; this.avisado = t;
		this.ctx.waitUntil(this.env.Lobby.getByName(this.lobby).noticia(n).catch(() => {}));
	}
}

/** La puerta: decide a qué sala va cada quien antes de abrir el socket. */
async function partida(r: Request, env: Env): Promise<Response> {
	const u = new URL(r.url), o = r.headers.get('origin');
	if (r.headers.get('upgrade')?.toLowerCase() !== 'websocket') return new Response('Aquí se entra por WebSocket', { status: 426 });
	let suyo = false; try { const q = new URL(o ?? ''); suyo = q.host === u.host || q.hostname === 'localhost'; } catch { /* sin origen no entra */ }
	if (!suyo) return new Response('Origen no permitido', { status: 403 });
	const q = u.searchParams, sala = (q.get('sala') ?? '').toUpperCase(), pide = q.get('modo'), modo: Modo = esModo(pide) ? pide : 'todos', region = lado(r);
	const ir = (codigo: string, m: Modo, abre: string) => { const h = new Headers(r.headers); h.set('x-sala', codigo); h.set('x-modo', m); h.set('x-abre', abre); h.set('x-lobby', region); return env.Sala.getByName(codigo).fetch(new Request(r, { headers: h })); };
	if (sala) return CODIGO.test(sala) ? ir(sala, modo, '') : decirNo('no-existe');
	const crear = q.get('crear') === '1', nuevos = new Cuentas(), lobby = env.Lobby.getByName(region);
	for (let i = 0; i < 4; i++) {
		const a = crear ? { codigo: nuevos.codigo(), modo } : await lobby.asignar(modo, q.get('azar') === '1'), s = await ir(a.codigo, a.modo, crear ? 'privada' : 'publica');
		if (s.status !== 409) return s;
	}
	return decirNo('lleno');
}

export default {
	async fetch(r: Request, env: Env): Promise<Response> {
		if (new URL(r.url).pathname !== '/pumzaka/partida') return env.ASSETS.fetch(r);
		try { return await partida(r, env); } catch (e) { console.error('No se pudo entrar en línea', e instanceof Error ? e.message : e); return new Response('No se pudo entrar', { status: 503 }); }
	}
};
