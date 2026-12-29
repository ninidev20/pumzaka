// Lo ganado, repartido por navegadores. Cada navegador anota lo suyo en su libreta y nunca toca las demás; la
// cuenta las guarda todas y el total es la suma. Así, juntar dos veces no duplica nada y nadie pisa a nadie.
import { mochila, type TipoArma } from '../nucleo/datos';
import { esGente, gala, type Gala } from '../nucleo/galas';
import { juntar, progresoDe, progresoNuevo, type Progreso } from '../nucleo/progreso';

/** Lo que llevas puesto y desde cuándo: entre dos aparatos vale lo último que escogiste. */
export interface Puesto { nombre: string; aspecto: number; gala: Gala; armas: TipoArma[]; cuando: number }
export interface Libreta {
	id: string;
	/** De qué cuenta es, por el número que trae lo guardado en ella; vacío si nadie la ha reclamado. */
	de: string;
	/** Lo ganado aquí. */
	mio: Progreso;
	/** Lo ganado en otros aparatos, según lo último que se supo. */
	otros: Progreso;
	/** Cuándo escogiste lo que llevas puesto; 0 si no se sabe. */
	cuando: number;
}
/** Lo que se guarda en la cuenta. */
export interface Nube { v: 1; id: string; partes: Record<string, Progreso>; puesto: Puesto | null; [mas: string]: unknown }

const objeto = (x: unknown) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}) as Record<string, unknown>;
export const numeroNuevo = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => (b % 36).toString(36)).join('');
const numero = (x: unknown) => (typeof x === 'string' && /^[a-z0-9]{4,20}$/.test(x) ? x : '');
export const libretaNueva = (): Libreta => ({ id: numeroNuevo(), de: '', mio: progresoNuevo(), otros: progresoNuevo(), cuando: 0 });
const fecha = (x: unknown, ahora: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(ahora, Math.max(0, x)) : 0);
export function libretaDe(x: unknown, ahora = Date.now()): Libreta {
	const q = objeto(x);
	return { id: numero(q.id) || numeroNuevo(), de: numero(q.de), mio: progresoDe(q.mio), otros: progresoDe(q.otros), cuando: fecha(q.cuando, ahora) };
}
export function puestoDe(x: unknown, ahora = Date.now()): Puesto | null {
	const q = objeto(x);
	if (typeof q.nombre !== 'string') return null;
	return { nombre: q.nombre.slice(0, 14), aspecto: esGente(q.aspecto as number) ? (q.aspecto as number) : 0, gala: gala(q.gala), armas: mochila(q.armas), cuando: fecha(q.cuando, ahora) };
}
/** Lo que no conoce se queda como está: puede ser de una versión más nueva del juego. */
export function nubeDe(x: unknown, ahora = Date.now()): Nube {
	const q = objeto(x);
	return { ...q, v: 1, id: numero(q.id) || numeroNuevo(), partes: Object.fromEntries(Object.entries(objeto(q.partes)).filter(([k]) => numero(k)).map(([k, p]) => [k, progresoDe(p)])), puesto: puestoDe(q.puesto, ahora) };
}
/** De una misma libreta, lo que vaya más adelante: solo crece. */
export function mayor(a: Progreso, b: Progreso): Progreso {
	const j = juntar(a, b);
	return { ...j, xp: Math.max(a.xp, b.xp), partidas: Math.max(a.partidas, b.partidas), bajas: Math.max(a.bajas, b.bajas), ganadas: Math.max(a.ganadas, b.ganadas) };
}
export const total = (l: Libreta) => juntar(l.mio, l.otros);
/** Lo que se ganó sobre el total se anota en la libreta de aquí. */
export function anotar(l: Libreta, antes: Progreso, ahora: Progreso): Libreta {
	return { ...l, mio: { v: 1, xp: l.mio.xp + ahora.xp - antes.xp, partidas: l.mio.partidas + ahora.partidas - antes.partidas, bajas: l.mio.bajas + ahora.bajas - antes.bajas, ganadas: l.mio.ganadas + ahora.ganadas - antes.ganadas, dia: ahora.dia, retos: ahora.retos } };
}
const algo = (p: Progreso) => p.xp > 0 || p.partidas > 0 || p.bajas > 0 || p.retos.some((r) => r > 0);
/** Junta la libreta con la cuenta. La primera vez que se juntan manda lo que la cuenta traía puesto. `cambia`: hay algo nuevo que guardar allá. `viste`: lo de allá es más reciente. */
export function unir(n: Nube, l: Libreta, puesto: Omit<Puesto, 'cuando'>, ahora = Date.now()): { nube: Nube; libreta: Libreta; cambia: boolean; viste: Puesto | null } {
	const antes = n.partes[l.id], mio = antes ? mayor(antes, l.mio) : l.mio, deAlla = !!n.puesto && (l.de !== n.id || n.puesto.cuando >= l.cuando);
	const nube: Nube = { ...n, partes: algo(mio) ? { ...n.partes, [l.id]: mio } : n.partes, puesto: deAlla ? n.puesto : { ...puesto, cuando: l.cuando || ahora } };
	const otros = Object.entries(nube.partes).filter(([k]) => k !== l.id).reduce((s, [, p]) => juntar(s, p), progresoNuevo());
	return { nube, libreta: { ...l, de: n.id, mio, otros, cuando: nube.puesto!.cuando }, cambia: !deAlla || (algo(mio) && JSON.stringify(antes) !== JSON.stringify(mio)), viste: deAlla ? n.puesto : null };
}
