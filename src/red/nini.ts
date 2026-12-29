// La cuenta NiniDev20: la misma para todos los juegos. Dice quién entró, guarda lo ganado, y de ella salen el saldo,
// lo comprado y el arte que no viaja con el código. Sin ella el juego va igual, solo que sin tienda.
import type { Pase } from '../nucleo/pase';

export interface Tengo { saldo: number; cosas: { id: string; precio: number; cuando: number; /** Hasta cuándo se puede devolver; 0 si ya no. */ devolverHasta: number }[]; pagos: { monedas: number; quitadas: number; centavos: number; cuando: number }[] }
export interface Monedero { moneda: [string, string]; /** Quién cobra. */ cobra: string; abierta: boolean; paquetes: { id: string; monedas: number; centavos: number }[]; cosas: { id: string; precio: number }[]; /** La temporada del pase, si hay. */ pase?: Pase | null; cuenta: Tengo | null }
export class Reparo extends Error { constructor(readonly codigo: number, m: string) { super(m); } }

const JUEGO = 'pumzaka';
/** Solo hay cuenta donde se publica el juego; en un archivo suelto o en un servidor propio no se busca. */
export const hayNini = () => !!(import.meta as { env?: Record<string, string> }).env?.BASE_URL?.startsWith('/' + JUEGO) || document.querySelector('meta[name="pumzaka:nini"]')?.getAttribute('content') === 'si';
/** A entrar en la cuenta, y de vuelta aquí. Con la sesión abierta, es la página de tu cuenta. */
export const ENTRAR = `/cuenta?volver=${JUEGO}`;
/** Lo mismo, pero de vuelta a la tienda. */
export const ENTRAR_A_COMPRAR = ENTRAR + '&tienda';
/** Los demás juegos de la plataforma. */
export const RECREO = '/recreo/';

async function pide<T>(que: string, d?: object): Promise<T> {
	let r: Response;
	try { r = await fetch('/cuenta/api/' + que, { ...(d ? { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ juego: JUEGO, ...d }) } : {}), signal: AbortSignal.timeout(12000) }); } catch { throw new Reparo(0, 'No hay conexión. Prueba en un momento.'); }
	const q = (await r.json().catch(() => null)) as (T & { error?: string }) | null;
	if (!r.ok || !q) throw new Reparo(r.status, q?.error ?? 'Algo falló. Prueba en un momento.');
	return q;
}
export const nini = {
	monedero: () => pide<Monedero>('monedero?juego=' + JUEGO),
	/** El arte que ve todo el mundo, y el de lo que compraste. */
	arte: () => pide<Record<string, string>>('arte?juego=' + JUEGO),
	arteMio: () => pide<Record<string, string>>('arte-mio?juego=' + JUEGO),
	pagar: (paquete: string) => pide<{ url: string }>('pagar', { paquete }),
	canjear: (cosa: string, precio: number) => pide<Monedero>('canjear', { cosa, precio }),
	/** Todo lo que el pase tenga listo hoy. */
	recoger: () => pide<Monedero>('recoger', {}),
	devolver: (cosa: string) => pide<Monedero>('devolver', { cosa }),
	/** `null` si nadie ha entrado. */
	yo: async () => (await pide<{ cuenta: { nombre: string } | null }>('yo')).cuenta,
	partida: () => pide<{ datos: unknown; version: number }>('partida?juego=' + JUEGO),
	/** La versión nueva, o 0 si otro aparato guardó antes y toca leer otra vez. */
	guardar: (datos: object, version: number) => pide<{ version: number }>('partida', { datos, version }).then((r) => r.version, (e) => { if (e instanceof Reparo && e.codigo === 409) return 0; throw e; })
};
