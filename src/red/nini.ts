// La cuenta NiniDev20: la misma para todos los juegos. Aquí solo se le pregunta quién es y se le deja guardado
// lo ganado. Sin ella el juego va igual, y lo ganado vive en el navegador.
export class Reparo extends Error { constructor(readonly codigo: number, m: string) { super(m); } }

const JUEGO = 'pumzaka';
/** Solo hay cuenta donde se publica el juego; en un archivo suelto o en un servidor propio no se busca. */
export const hayNini = () => !!(import.meta as { env?: Record<string, string> }).env?.BASE_URL?.startsWith('/' + JUEGO) || document.querySelector('meta[name="pumzaka:nini"]')?.getAttribute('content') === 'si';
/** A entrar en la cuenta, y de vuelta aquí. Con la sesión abierta, es la página de tu cuenta. */
export const ENTRAR = `/cuenta?volver=${JUEGO}`;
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
	/** `null` si nadie ha entrado. */
	yo: async () => (await pide<{ cuenta: { nombre: string } | null }>('yo')).cuenta,
	partida: () => pide<{ datos: unknown; version: number }>('partida?juego=' + JUEGO),
	/** La versión nueva, o 0 si otro aparato guardó antes y toca leer otra vez. */
	guardar: (datos: object, version: number) => pide<{ version: number }>('partida', { datos, version }).then((r) => r.version, (e) => { if (e instanceof Reparo && e.codigo === 409) return 0; throw e; })
};
