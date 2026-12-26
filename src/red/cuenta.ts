// Lo que el navegador y el servidor se dicen de las cuentas, y quien lo pide desde el navegador.
import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import type { Horario, Rango } from '../nucleo/ligas';
import type { TipoArma } from '../nucleo/datos';
import type { Gala } from '../nucleo/galas';
import type { Ganancia, Progreso, Resumen } from '../nucleo/progreso';

export interface Ficha { codigo: string; nombre: string; aspecto: number; gala: Gala; armas: TipoArma[]; progreso: Progreso; visible: boolean; llaves: number; /** Artículos de la tienda que son suyos. */ compradas: string[] }
export interface Recibo { compra: string; articulo: string; nombre: string; centavos: number; cuando: number; estado: 'abierta' | 'pagada' | 'devuelta' | 'revisar'; /** Hasta cuándo se puede devolver; 0 si ya no. */ devolverHasta: number }
export interface Tienda { /** Quién cobra. */ cobra: string; /** De mentira: no se cobra nada. */ ensayo: boolean; articulos: { id: string; centavos: number }[]; recibos: Recibo[] }
export interface Amigo { codigo: string; nombre: string; aspecto: number; nivel: number; conectado?: boolean; sala?: string }
export interface Amigos { amigos: Amigo[]; piden: Amigo[]; pedidos: Amigo[]; bloqueados: Amigo[] }
export interface EnLiga { rango: Rango; jugadas: number; ganadas: number; clasificados: number; mejores: { nombre: string; aspecto: number; rango: Rango; yo: boolean }[] }
export interface Ligas { temporada: number; hasta: number; /** Minutos sin poder buscar. */ castigo: number; /** Horas en que se puede buscar; `null` es siempre. */ horario: Horario | null; abierta: boolean; dedos: EnLiga; mouse: EnLiga }
export interface Entrada { sesion: string; yo: Ficha }
export class Fallo extends Error { constructor(readonly codigo: number, m: string) { super(m); } }

/** La dirección de las cuentas sale de la del servidor de partidas. */
export const casaDe = (ws: string) => ws.replace(/^ws/, 'http').replace(/\/partida$/, '/api/');
export class Oficina {
	constructor(private url: string, public sesion = '') {}
	private async pide<T>(que: string, d: object = {}): Promise<T> {
		let r: Response;
		try { r = await fetch(this.url + que, { method: 'POST', headers: { 'content-type': 'application/json', ...(this.sesion ? { authorization: 'Bearer ' + this.sesion } : {}) }, body: JSON.stringify(d), signal: AbortSignal.timeout(12000) }); } catch { throw new Fallo(0, 'No hay conexión con el servidor.'); }
		const q = (await r.json().catch(() => ({}))) as { error?: string };
		if (!r.ok) throw new Fallo(r.status, q.error ?? 'Algo falló en el servidor. Prueba en un rato.');
		return q as T;
	}
	async crear(trae: { nombre: string; aspecto: number; gala: Gala; armas: TipoArma[]; progreso: Progreso }): Promise<Entrada> {
		const o = await this.pide<never>('crear/opciones', { nombre: trae.nombre });
		return this.pide('crear', { ...trae, llave: await startRegistration({ optionsJSON: o }) });
	}
	async entrar(): Promise<Entrada> { const o = await this.pide<never>('entrar/opciones'); return this.pide('entrar', { llave: await startAuthentication({ optionsJSON: o }) }); }
	async otraLlave(): Promise<Ficha> { const o = await this.pide<never>('llave/opciones'); return this.pide('llave', { llave: await startRegistration({ optionsJSON: o }) }); }
	yo() { return this.pide<Ficha>('yo'); }
	cambiar(d: Partial<Pick<Ficha, 'nombre' | 'aspecto' | 'gala' | 'armas' | 'visible'>>) { return this.pide<Ficha>('yo/cambiar', d); }
	suelta(modo: string, resumen: Resumen) { return this.pide<{ g: Ganancia; p: Progreso }>('suelta', { modo, resumen }); }
	traer(progreso: Progreso) { return this.pide<Ficha>('traer', { progreso }); }
	codigo() { return this.pide<{ codigo: string; segundos: number }>('codigo'); }
	usarCodigo(codigo: string) { return this.pide<Entrada>('codigo/usar', { codigo }); }
	amigos() { return this.pide<Amigos>('amigos'); }
	amistad(que: 'pedir' | 'quitar' | 'bloquear', codigo: string) { return this.pide<Amigos>('amistad', { que, codigo }); }
	ligas() { return this.pide<Ligas>('ligas'); }
	tienda() { return this.pide<Tienda>('tienda'); }
	comprar(articulo: string, centavos: number) { return this.pide<{ compra: string; url: string }>('tienda/comprar', { articulo, centavos }); }
	compra(compra: string) { return this.pide<Recibo>('tienda/compra', { compra }); }
	devolver(compra: string) { return this.pide<Tienda>('tienda/devolver', { compra }); }
	datos() { return this.pide<object>('datos'); }
	salir() { return this.pide<object>('salir'); }
	salirDeTodo() { return this.pide<object>('salir/todo'); }
	borrar() { return this.pide<object>('borrar', { seguro: 'borrar' }); }
}
