/** Cuántos tics tocan según el reloj de la máquina, aunque los avisos lleguen a brincos. */
export class Reloj {
	private antes = 0; private falta = 0;
	/** Tics que se perdonaron. */
	tarde = 0;
	constructor(private tics: number) {}
	empezar(ahora: number) { this.antes = ahora; this.falta = 0; }
	debe(ahora: number) {
		this.falta += ((ahora - this.antes) / 1000) * this.tics;
		this.antes = ahora;
		// Si la máquina se trabó, se perdona lo atrasado: es mejor un salto que una avalancha.
		if (this.falta > 15) { this.tarde += Math.floor(this.falta - 1); this.falta = 1; }
		const n = Math.floor(this.falta);
		this.falta -= n;
		return n;
	}
}
