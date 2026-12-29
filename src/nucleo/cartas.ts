// Las mejoras de la partida de zombis: al acabar cada oleada escoges una de tres. Se acumulan hasta tres
// veces, duran lo que dure la partida y viajan en un solo número: dos bits por carta.
import { Azar } from './azar';
import { CURA, VIDA } from './datos';
import type { Jugador, Partida } from './partida';

export const CARTAS = [
	{ nombre: 'Mano dura', que: 'Tus tiros pegan 20 % más' },
	{ nombre: 'Pies ligeros', que: 'Corres 7 % más rápido' },
	{ nombre: 'Cuero duro', que: 'Aguantas 25 puntos más de vida' },
	{ nombre: 'Dedos rápidos', que: 'Recargas 20 % más rápido' },
	{ nombre: 'Bolsa honda', que: 'Una granada más en cada oleada' },
	{ nombre: 'Rebusca', que: 'Ganas 25 % más puntos' },
	{ nombre: 'Segundo aire', que: 'Te levantas por tu cuenta una vez más' },
	{ nombre: 'Maestro de obra', que: 'Lo que pones aguanta y pega 35 % más' },
	{ nombre: 'Buena sangre', que: 'Te curas antes y más rápido' },
	{ nombre: 'Hambre vieja', que: 'Cada zombi que tumbas te da vida' }
] as const;
export const TOPE = 3;
export const C = { mano: 0, pies: 1, cuero: 2, dedos: 3, bolsa: 4, rebusca: 5, aire: 6, obra: 7, sangre: 8, hambre: 9 } as const;
/** Cuántas veces la tomó. */
export const carta = (j: Jugador, n: number) => (j.cartas >>> (n * 2)) & 3;

/** Las tres que le tocan, siempre las mismas para esa persona en esa oleada: servidor y navegador las sacan igual. */
export function mano(p: Partida, j: Jugador): number[] {
	if (!j.escoge) return [];
	const l = CARTAS.map((_, i) => i).filter((i) => carta(j, i) < TOPE), z = new Azar(p.semilla ^ Math.imul(j.id + 1, 0x9e3779b1) ^ Math.imul(j.escoge, 0x85ebca6b));
	z.n();
	const r: number[] = [];
	while (r.length < 3 && l.length) r.push(l.splice(z.entero(l.length), 1)[0]);
	return r;
}
export function escoger(p: Partida, j: Jugador, cual: number) {
	const n = mano(p, j)[cual];
	if (n === undefined) return;
	j.escoge = 0;
	j.cartas = (j.cartas + (1 << (n * 2))) >>> 0;
	if (n === C.cuero) { j.vidaMax += 25; j.vida = Math.min(j.vidaMax, j.vida + 25); }
	if (n === C.aire) j.seguros++;
	if (n === C.bolsa) j.granadas++;
	p.eventos.push({ tipo: 'compra', id: j.id });
}

export const vidaBase = (j: Jugador) => VIDA + carta(j, C.cuero) * 25;
export const pega = (j: Jugador) => 1 + carta(j, C.mano) * 0.2;
export const corre = (j: Jugador) => 1 + carta(j, C.pies) * 0.07;
export const cura = (j: Jugador) => { const n = carta(j, C.sangre); return { espera: CURA.espera - n * 0.8, ritmo: CURA.ritmo * (1 + n * 0.35) }; };
export const maestria = (j: Jugador | undefined) => 1 + (j ? carta(j, C.obra) : 0) * 0.35;
