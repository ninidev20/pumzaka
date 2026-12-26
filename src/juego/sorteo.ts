import { MODOS, type Modo } from '../nucleo/reglas';
import type { TipoArma } from '../nucleo/datos';

const TODOS = Object.keys(MODOS) as Modo[];
const revuelve = <T>(l: readonly T[], azar: () => number) => { const r = [...l]; for (let i = r.length - 1; i > 0; i--) { const k = Math.floor(azar() * (i + 1)); [r[i], r[k]] = [r[k], r[i]]; } return r; };

/** Saca modos de una bolsa: ninguno se repite hasta que salieron todos, ni sale dos veces seguidas al rellenarla. */
export class Sorteo {
	private bolsa: Modo[] = [];
	private ultimo: Modo | '' = '';
	constructor(private azar: () => number = Math.random) {}
	modo(): Modo {
		if (!this.bolsa.length) { this.bolsa = revuelve(TODOS, this.azar); if (this.bolsa.at(-1) === this.ultimo) this.bolsa.unshift(this.bolsa.pop()!); }
		return (this.ultimo = this.bolsa.pop()!);
	}
	/** Tres armas distintas; la primera siempre sirve de cerca y de lejos. */
	armas(): TipoArma[] {
		const primera = revuelve(['metralleta', 'rifle', 'escopeta'] as const, this.azar)[0];
		return [primera, ...revuelve((['metralleta', 'rifle', 'escopeta', 'sniper', 'bazuca', 'pistola'] as const).filter((a) => a !== primera), this.azar).slice(0, 2)];
	}
	mapa(l: string[]) { return l[Math.floor(this.azar() * l.length)]; }
}
