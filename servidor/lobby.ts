// El lobby: a qué sala mandar a quien quiere jugar con gente. No sabe de sockets ni de Cloudflare.
// Solo lleva la cuenta de lo que cada sala le avisa; si se reinicia, los avisos lo vuelven a llenar.
import { MODOS, type Modo } from '../src/nucleo/reglas';

export const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** Lo que se le guarda el puesto a quien va en camino, y cuánto se le cree a una sala callada. */
export const CAMINO = 5000, CALLADA = 45_000;
export interface Noticia { codigo: string; modo: Modo; gente: number; /** Si aceptaría a alguien más. */ cabe: boolean }
interface Puesto { modo: Modo; gente: number; cabe: boolean; vista: number; vienen: number[] }

export class Lobby {
	readonly salas = new Map<string, Puesto>();
	constructor(private azar: () => number = () => crypto.getRandomValues(new Uint32Array(1))[0]) {}
	codigo() { let c = ''; do { c = ''; for (let i = 0; i < 5; i++) c += LETRAS[this.azar() % LETRAS.length]; } while (this.salas.has(c)); return c; }
	/** La sala con más gente y un puesto libre, o una nueva. Con `cualquiera` vale otro modo si ahí ya hay gente. */
	asignar(modo: Modo, cualquiera: boolean, ahora: number): { codigo: string; modo: Modo } {
		let mejor = '', van = -1;
		for (const [c, s] of this.salas) {
			if (ahora - s.vista > CALLADA) { this.salas.delete(c); continue; }
			s.vienen = s.vienen.filter((t) => ahora - t < CAMINO);
			const n = s.gente + s.vienen.length;
			if (!s.cabe || n >= MODOS[s.modo].plazas || (s.modo !== modo && !(cualquiera && n > 0))) continue;
			if (n > van || (n === van && s.modo === modo && this.salas.get(mejor)!.modo !== modo)) { mejor = c; van = n; }
		}
		if (!mejor) { mejor = this.codigo(); this.salas.set(mejor, { modo, gente: 0, cabe: true, vista: ahora, vienen: [] }); }
		const s = this.salas.get(mejor)!;
		s.vienen.push(ahora);
		return { codigo: mejor, modo: s.modo };
	}
	noticia(n: Noticia, ahora: number) {
		const s = this.salas.get(n.codigo), llegaron = Math.max(0, n.gente - (s?.gente ?? 0));
		this.salas.set(n.codigo, { modo: n.modo, gente: n.gente, cabe: n.cabe, vista: ahora, vienen: s?.vienen.slice(llegaron) ?? [] });
	}
	/** Se cerró, o no quiso a quien se le mandó. */
	quitar(codigo: string) { this.salas.delete(codigo); }
}
