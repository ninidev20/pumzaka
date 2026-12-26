// La fila de las ligas: junta a ocho parecidos y reparte dos equipos parejos. Entre más esperas, más abre la mano.
import { espera, type Marca } from '../src/nucleo/ligas';

export interface EnFila<T> { cuenta: string; marca: Marca; /** Segundo en que llegó. */ desde: number; quien: T }
/** Cuánta diferencia de nivel acepta alguien según lo que ha esperado. */
export const mano = (s: number) => Math.min(900, 140 + s * 7);

export class Fila<T> {
	readonly l: EnFila<T>[] = [];
	entra(q: EnFila<T>) { this.sale(q.cuenta); this.l.push(q); }
	sale(cuenta: string) { const i = this.l.findIndex((q) => q.cuenta === cuenta); if (i >= 0) this.l.splice(i, 1); return i >= 0; }
	/** Arma las partidas que se puedan. Empieza por quien más ha esperado. */
	paso(ahora: number): [EnFila<T>[], EnFila<T>[]][] {
		const r: [EnFila<T>[], EnFila<T>[]][] = [];
		for (let otra = true; otra && this.l.length >= 8; ) {
			otra = false;
			const o = [...this.l].sort((a, b) => a.marca.mu - b.marca.mu);
			for (const q of [...this.l].sort((a, b) => a.desde - b.desde)) {
				const i = o.indexOf(q);
				let mejor: EnFila<T>[] | null = null, ancho = Infinity;
				for (let k = Math.max(0, i - 7); k <= Math.min(i, o.length - 8); k++) { const g = o.slice(k, k + 8), w = g[7].marca.mu - g[0].marca.mu; if (w < ancho) { ancho = w; mejor = g; } }
				if (!mejor || ancho > mejor.reduce((s, p) => s + mano(ahora - p.desde), 0) / 8 || ancho > mano(ahora - q.desde) * 1.5) continue;
				r.push(repartir(mejor));
				for (const p of mejor) this.sale(p.cuenta);
				otra = true;
				break;
			}
		}
		return r;
	}
}
/** De las 35 maneras de partir a ocho en dos, la más pareja. */
export function repartir<T>(g: EnFila<T>[]): [EnFila<T>[], EnFila<T>[]] {
	let mejor: [EnFila<T>[], EnFila<T>[]] = [g.slice(0, 4), g.slice(4)], nota = Infinity;
	for (let m = 0; m < 128; m++) {
		const a = g.filter((_, i) => i === 7 || (m >> i) & 1);
		if (a.length !== 4) continue;
		const b = g.filter((q) => !a.includes(q)), n = Math.abs(espera(a.map((q) => q.marca), b.map((q) => q.marca)) - 0.5);
		if (n < nota) { nota = n; mejor = [a, b]; }
	}
	return mejor;
}
