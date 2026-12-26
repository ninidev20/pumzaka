// Lo que cada quien lleva puesto y que no cambia nada de la pelea: pinturas de armas, baile, efecto y espray.
// El servidor revisa los números y los reparte; ni las reglas ni los bots los leen.
import { ARMAS, CUERPO, type TipoArma } from './datos';
import type { Mundo } from './mapa';

export const TIPOS = Object.keys(ARMAS) as TipoArma[];
export const PINTAS = ['De fábrica', 'Diablo rojo', 'Raspao', 'Jaguar', 'Selva', 'Circuito', 'Atardecer', 'Historieta', 'Plátano maduro', 'Noche de estrellas', 'Tucán', 'Casete', 'Volcán', 'Arrecife', 'Arcade', 'Neblina de Boquete', 'Neón', 'Mango con sal', 'Dragón de papel', 'Aurora'] as const;
/** Desde esta pintura en adelante se compran: jugando no se ganan. */
export const DE_PAGA = 10;
export const BAILES = ['El Meneo', 'La Culebra', 'La Lancha', 'El Sueñito', 'La Licuadora'] as const;
export const EFECTOS = ['Confeti', 'Fuegos', 'Hielo raspao', 'Luciérnagas', 'Pixelazo'] as const;
export const ESPRAIS = ['Pumzaka', 'Rana dorada', 'Raspao', 'Don Lunes', 'Diablo rojo', 'Buen juego', 'Sancocho', 'Te vi'] as const;

export const BOCINAS = ['Pito', 'Corneta de bus', 'Tamborera', 'Pajarito', 'Desafinada'] as const;

/** Una pintura por arma, en el orden de `TIPOS`, y luego baile, efecto, espray, pintura del carro y bocina.
 * Lo nuevo va al final: las cuentas guardan estos números en orden. */
export type Gala = number[];
const TOPES = [...TIPOS.map(() => PINTAS.length), BAILES.length, EFECTOS.length, ESPRAIS.length, PINTAS.length, BOCINAS.length];
export const G = { baile: TIPOS.length, efecto: TIPOS.length + 1, espray: TIPOS.length + 2, carro: TIPOS.length + 3, bocina: TIPOS.length + 4 } as const;
export const SENCILLA: Gala = TOPES.map(() => 0);
/** Convierte lo que venga de afuera en una gala que existe. */
export function gala(x: unknown): Gala { const l = Array.isArray(x) ? x : []; return TOPES.map((t, i) => (Number.isInteger(l[i]) && l[i] >= 0 && l[i] < t ? l[i] : 0)); }
/** Los bots también se arreglan, siempre igual para el mismo puesto. */
export function galaDeBot(id: number): Gala { return TOPES.map((t, i) => { const h = Math.imul(id * 31 + i * 7 + 5, 2654435761) >>> 0; return i < TIPOS.length && h % 5 < 2 ? 0 : (h >>> 8) % (t === PINTAS.length ? DE_PAGA : t); }); }
export const pintaDe = (g: Gala, t: TipoArma) => g[TIPOS.indexOf(t)] ?? 0;

/** La gente: cuatro personajes con tres mudas cada uno. Los números 8 a 11 son de la horda. */
export const GENTE = [0, 1, 2, 3, 4, 5, 6, 7, 12, 13, 14, 15];
export const esGente = (a: unknown): a is number => GENTE.includes(a as number);
/** Las mudas de un personaje. */
export const mudas = (quien: number) => [quien, quien + 4, quien + 12];

/** Dónde queda un espray: en la pared o el piso que se tiene enfrente, si cabe entero. */
export interface Pegado { x: number; y: number; z: number; nx: number; ny: number; nz: number; gira: number }
export const ESPRAY = { lejos: 4, medio: 0.55, cada: 3 };
export function dondePintar(m: Mundo, j: { x: number; y: number; z: number; alto: number; giro: number; alza: number }): Pegado | null {
	const ca = Math.cos(j.alza), d = [-Math.sin(j.giro) * ca, Math.sin(j.alza), -Math.cos(j.giro) * ca], o = [j.x, j.y + j.alto - (CUERPO.alto - CUERPO.ojos), j.z], t = m.rayo(o[0], o[1], o[2], d[0], d[1], d[2], ESPRAY.lejos);
	if (!t || !t.b || t.b.mat === 'agua' || t.b.mat === 'rio') return null;
	const n = [t.nx, t.ny, t.nz], p = o.map((v, i) => v + d[i] * t.d), piso = Math.abs(n[1]) > 0.7, gira = piso ? j.giro : 0;
	// Los cuatro bordes tienen que apoyar en la misma superficie.
	const ux = piso ? 1 : -n[2], uz = piso ? 0 : n[0], l = Math.hypot(ux, uz) || 1, s = ESPRAY.medio * 0.8;
	for (const [a, b] of [[-s, -s], [s, -s], [s, s], [-s, s]]) { const q = [p[0] + (ux / l) * a, p[1] + (piso ? 0 : b), p[2] + (uz / l) * a + (piso ? b : 0)], r = m.rayo(q[0] + n[0] * 0.12, q[1] + n[1] * 0.12, q[2] + n[2] * 0.12, -n[0], -n[1], -n[2], 0.3); if (!r || Math.abs(r.d - 0.12) > 0.05) return null; }
	return { x: p[0], y: p[1], z: p[2], nx: n[0], ny: n[1], nz: n[2], gira };
}
