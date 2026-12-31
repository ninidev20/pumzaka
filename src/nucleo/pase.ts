// El pase de batalla tal como lo manda la cuenta NiniDev20. Los días, los premios y lo recogido se cuentan allá:
// aquí solo se enseñan. Lo de abajo es la propuesta de Pumzaka, para el escaparate y las pruebas.
import type { Cosa } from './progreso';
import type { Monedero } from '../red/nini';
import { premioDe, VITRINA } from './tienda';

export type Premio = string | number;
export interface Pase {
	id: string; nombre: string; precio: number;
	/** Lo de cada día: primero el premio de quien tiene el pase y después, si hay, el de todo el mundo. */
	dias: [Premio, Premio?][];
	/** Qué día va: 0 si no ha empezado, y más que los días que hay si ya terminó. */
	hoy: number; desde: number; hasta: number; tiene: boolean; directo?: boolean;
	/** `p3` es el premio del pase del día 3 y `l3` el libre. `listos` es lo que se puede recoger ya. */
	recogidos: string[]; listos: string[];
}
/** Una casilla del calendario. */
export interface Casilla { k: string; dia: number; monedas: number; cosa: Cosa | null }
/** Las casillas de una fila, sin lo que esta versión del juego todavía no conozca. */
export function casillas(p: Pase, fila: 'p' | 'l'): Casilla[] {
	return p.dias.flatMap((d, i) => { const q = d[fila === 'p' ? 0 : 1]; if (q === undefined || q === null) return []; const cosa = typeof q === 'string' ? premioDe(q) : null; return cosa || typeof q === 'number' ? [{ k: fila + (i + 1), dia: i + 1, monedas: typeof q === 'number' ? q : 0, cosa }] : []; });
}
/** Si hay algo que enseñar: una temporada en curso o por venir, un pase permanente o premios comprados sin recoger. */
/** La cuenta indica duración ilimitada con hasta = 0. Nunca se anticipan premios. */
export const diaDelPase = (p: Pase) => p.hasta === 0 ? Math.min(p.hoy, p.dias.length) : p.hoy;
export const hayPase = (p: Pase | null | undefined): p is Pase => !!p && (diaDelPase(p) <= p.dias.length || p.listos.length > 0);

export const CARNAVAL: Pick<Pase, 'id' | 'nombre' | 'precio' | 'dias'> = {
	id: 'pase-1', nombre: 'Pumzaka', precio: 500,
	dias: [
		['pinta-21', 'espray-8'], ['espray-10'], ['gente-18'], ['bocina-6', 'gente-16'], ['efecto-6'],
		[50], ['pinta-22', 50], ['espray-11'], ['gente-19'], ['baile-6', 'bocina-5'],
		['espray-12'], ['pinta-23'], ['bocina-7', 'pinta-20'], ['gente-20'], [50],
		['efecto-7', 'espray-9'], ['espray-13'], ['pinta-24'], ['gente-21', 'efecto-5'], ['baile-7'],
		['espray-14'], ['bocina-8', 50], ['gente-22'], [50], ['pinta-25', 'gente-17'],
		['efecto-8'], ['espray-15'], ['gente-23', 'baile-5'], ['baile-8'], ['pinta-26']
	]
};
/** Lo que contestaría la cuenta el primer día, para enseñar el pase donde no hay cuenta. */
export const enMuestra = (): Monedero => ({ moneda: ['ninario', 'ninarios'], cobra: '', abierta: false, paquetes: [{ id: '500', monedas: 500, centavos: 499 }], cosas: VITRINA.map((a) => ({ id: a.id, precio: 500 })), pase: { ...CARNAVAL, hoy: 1, desde: 0, hasta: 0, tiene: false, recogidos: [], listos: [] }, cuenta: null });
