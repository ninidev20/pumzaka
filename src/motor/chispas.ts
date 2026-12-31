// Chispas, humo, trazos y marcas. Todo son cuadritos de una sola textura pintada con código.
import type { Azar } from '../nucleo/azar';
import { Lienzo, type RGB } from './pixeles';
import type { Quads } from './pintor';

/** Casillas de 16 × 16 en una lámina de 64. */
export const S = { punto: 0, humo: 1, fogonazo: 2, aro: 3, trazo: 4, hueco: 5, sombra: 6, quemado: 7, estrella: 8, brillo: 9, cuadro: 10 } as const;
export function cuadritos(): Lienzo {
	const l = new Lienzo(64, 64, [255, 255, 255], 0), B: RGB = [255, 255, 255];
	const en = (n: number, f: (x: number, y: number, r: number, a: number) => number, c: RGB = B) => { const ox = (n % 4) * 16, oy = Math.floor(n / 4) * 16; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const dx = x - 7.5, dy = y - 7.5, v = f(dx, dy, Math.hypot(dx, dy), Math.atan2(dy, dx)); if (v > 0) l.px(ox + x, oy + y, c, Math.min(255, v * 255)); } };
	en(S.punto, (_x, _y, r) => (r < 6.6 ? 1 : 0));
	en(S.humo, (x, y, r) => (r < 5.2 + Math.sin(x * 1.9 + y) + Math.cos(y * 1.7) ? 1 : 0));
	en(S.fogonazo, (_x, _y, r, a) => { const p = 3.2 + 4.6 * Math.pow(Math.abs(Math.cos(a * 2.5 + 0.4)), 5); return r < p ? 1 : r < p + 1 ? 0.4 : 0; });
	en(S.aro, (_x, _y, r) => (r > 5.6 && r < 7.6 ? 1 : 0));
	en(S.trazo, (_x, y) => (Math.abs(y) < 1 ? 1 : Math.abs(y) < 3 ? 0.35 : Math.abs(y) < 5 ? 0.1 : 0));
	en(S.hueco, (x, y, r) => (r < 2.6 ? 0.95 : r < 4 + Math.sin(x * 3 + y * 2) ? 0.45 : 0));
	en(S.sombra, (_x, _y, r) => (r < 4 ? 0.62 : r < 5.6 ? 0.42 : r < 7.4 ? 0.2 : 0));
	en(S.quemado, (x, y, r, a) => { const p = 5 + Math.sin(a * 5) * 1.4 + Math.cos(a * 3 + 1); return r < p - 2 ? 0.8 : r < p ? 0.5 : r < p + 1.4 && (x + y) % 2 ? 0.25 : 0; });
	en(S.estrella, (x, y) => (Math.abs(x) * Math.abs(y) < 2.6 && Math.abs(x) + Math.abs(y) < 8 ? 1 : 0));
	en(S.brillo, (_x, _y, r) => Math.max(0, 1 - r / 7.6) ** 2);
	en(S.cuadro, () => 1);
	return l;
}
const uvDe = (n: number): [number, number, number, number] => [((n % 4) * 16 + 0.02) / 64, (Math.floor(n / 4) * 16 + 0.02) / 64, ((n % 4) * 16 + 15.98) / 64, (Math.floor(n / 4) * 16 + 15.98) / 64];

interface Chispa { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; dura: number; s: number; crece: number; tam: number; r: number; g: number; b: number; a: number; suma: number; cae: number; freno: number; gira: number; w: number; piso: number }
interface Marca { x: number; y: number; z: number; nx: number; ny: number; nz: number; tam: number; s: number; t: number; dura: number; r: number; a: number }
interface Trazo { x: number; y: number; z: number; hx: number; hy: number; hz: number; t: number; dura: number; w: number; r: number; g: number; b: number }

/** Los colores del Carnaval. */
const FIESTA = [[1, 0.3, 0.55], [1, 0.78, 0.16], [0.15, 0.8, 0.65], [0.55, 0.25, 0.85], [0.2, 0.7, 1]];

export class Chispas {
	private l: Chispa[] = [];
	private m: Marca[] = [];
	private tr: Trazo[] = [];
	/** Entre 0 y 1: en aparatos lentos salen menos. */
	cuanto = 1;
	constructor(private z: Azar) {}
	limpiar() { this.l = []; this.m = []; this.tr = []; }

	una(c: Partial<Chispa> & { x: number; y: number; z: number; dura: number; s: number; tam: number }) {
		if (this.l.length > 700) return;
		this.l.push({ vx: 0, vy: 0, vz: 0, t: 0, crece: 0, r: 1, g: 1, b: 1, a: 1, suma: 0, cae: 0, freno: 0, gira: this.z.n() * 6.28, w: 0, piso: -99, ...c });
	}
	private tantas(n: number) { return Math.max(1, Math.round(n * this.cuanto)); }
	private lado(v: number) { return this.z.entre(-v, v); }

	fogonazo(x: number, y: number, z: number, dx: number, dy: number, dz: number, k = 1) {
		this.una({ x: x + dx * 0.1, y: y + dy * 0.1, z: z + dz * 0.1, dura: 0.05, s: S.fogonazo, tam: 0.34 * k, r: 1.8, g: 1.3, b: 0.6, suma: 1 });
		this.una({ x, y, z, dura: 0.07, s: S.brillo, tam: 0.7 * k, r: 1, g: 0.6, b: 0.25, a: 0.7, suma: 1 });
		for (let i = this.tantas(3 * k); i > 0; i--) this.una({ x, y, z, vx: dx * this.z.entre(3, 9) + this.lado(1.4), vy: dy * 5 + this.lado(1.4) + 0.6, vz: dz * this.z.entre(3, 9) + this.lado(1.4), dura: this.z.entre(0.06, 0.16), s: S.cuadro, tam: 0.022, r: 2, g: 1.4, b: 0.5, suma: 1 });
		this.una({ x: x + dx * 0.2, y, z: z + dz * 0.2, vx: dx * 1.2, vy: 0.5, vz: dz * 1.2, dura: 0.4, s: S.humo, tam: 0.11 * k, crece: 0.6, r: 0.8, g: 0.76, b: 0.78, a: 0.22 });
	}
	trazo(x: number, y: number, z: number, hx: number, hy: number, hz: number, gordo: boolean, [r, g, b]: readonly number[] = [1.6, 1.15, 0.5]) {
		this.tr.push({ x, y, z, hx, hy, hz, t: 0, dura: gordo ? 0.32 : 0.075, w: gordo ? 0.05 : 0.022, r, g, b });
	}
	choque(x: number, y: number, z: number, nx: number, ny: number, nz: number, mat: string, gordo: boolean) {
		const metal = mat === 'contenedor' || mat === 'metal' || mat === 'bus' || mat === 'chapa' || mat === 'lamina' || mat === 'amarillo';
		const [r, g, b] = mat === 'madera' || mat === 'tronco' || mat === 'penca' ? [0.86, 0.62, 0.36] : mat === 'hoja' || mat === 'pasto' ? [0.3, 0.55, 0.2] : mat === 'rio' ? [0.7, 1.1, 1.2] : metal ? [2, 1.4, 0.5] : [0.72, 0.68, 0.7];
		for (let i = this.tantas(gordo ? 12 : 5); i > 0; i--) this.una({ x, y, z, vx: nx * this.z.entre(1, 4.5) + this.lado(2.4), vy: ny * this.z.entre(1, 4) + this.lado(2) + 1, vz: nz * this.z.entre(1, 4.5) + this.lado(2.4), dura: this.z.entre(0.14, metal ? 0.34 : 0.5), s: S.cuadro, tam: this.z.entre(0.018, 0.045), r, g, b, suma: metal ? 1 : 0, cae: 14, piso: y - 3 });
		this.una({ x: x + nx * 0.06, y: y + ny * 0.06, z: z + nz * 0.06, vx: nx * 0.8, vy: ny * 0.8 + 0.3, vz: nz * 0.8, dura: 0.3, s: S.humo, tam: gordo ? 0.18 : 0.08, crece: 0.55, r: 0.8, g: 0.76, b: 0.75, a: 0.36 });
		// En un carro no queda hueco: se iría rodando y la marca se quedaría en el aire.
		if (mat !== 'chapa') this.marca(x, y, z, nx, ny, nz, gordo ? 0.14 : 0.085, S.hueco, 9);
	}
	golpe(x: number, y: number, z: number, cabeza: boolean, r: number, g: number, b: number) {
		for (let i = this.tantas(cabeza ? 14 : 7); i > 0; i--) this.una({ x, y, z, vx: this.lado(3.4), vy: this.z.entre(0, 4), vz: this.lado(3.4), dura: this.z.entre(0.2, 0.5), s: S.cuadro, tam: this.z.entre(0.03, 0.07), r: i % 3 ? r : 1.4, g: i % 3 ? g : 1.2, b: i % 3 ? b : 0.6, cae: 13, piso: y - 2 });
		this.una({ x, y, z, dura: 0.1, s: S.estrella, tam: cabeza ? 0.42 : 0.24, crece: 2, r: 1.8, g: cabeza ? 1.2 : 1.7, b: cabeza ? 0.4 : 1.5, suma: 1 });
	}
	/** Al caer alguien salta en confeti de sus colores, o en el efecto que lleve quien lo tumbó. */
	pum(x: number, y: number, z: number, colores: number[][], efecto = 0) {
		const N = this.z, aro = (r: number, g: number, b: number) => { this.una({ x, y, z, dura: 0.24, s: S.aro, tam: 0.4, crece: 7, r, g, b, a: 0.8, suma: 1 }); this.una({ x, y, z, dura: 0.14, s: S.fogonazo, tam: 1.1, crece: 3, r: r + 0.3, g: g + 0.3, b: b + 0.3, suma: 1 }); };
		if (efecto === 1) {
			// Fuegos: tres palmeras de luz, una tras otra.
			aro(1.6, 1.2, 0.5);
			for (let k = 0; k < 3; k++) { const c = [[2, 0.7, 0.3], [0.4, 1.6, 2], [2, 1.7, 0.4]][k], ox = this.lado(0.5), oy = 0.6 + k * 0.7, oz = this.lado(0.5); for (let i = this.tantas(22); i > 0; i--) { const a = N.n() * 6.28, h = N.entre(-1, 1), q = Math.sqrt(1 - h * h) * 4.2; this.una({ x: x + ox, y: y + oy, z: z + oz, vx: Math.cos(a) * q, vy: h * 4.2 + 1.4, vz: Math.sin(a) * q, dura: N.entre(0.5, 1) + k * 0.12, s: i % 4 ? S.cuadro : S.estrella, tam: i % 4 ? 0.1 : 0.26, r: c[0], g: c[1], b: c[2], suma: 0.35, cae: 5, freno: 2.2 }); } }
			return;
		}
		if (efecto === 2) {
			aro(0.5, 1.3, 1.6);
			for (let i = this.tantas(26); i > 0; i--) { const c = [[0.8, 1.05, 1.15], [0.2, 0.8, 1], [1, 0.35, 0.6], [1, 1, 1.05]][i % 4]; this.una({ x: x + this.lado(0.3), y: y + N.entre(-0.7, 0.7), z: z + this.lado(0.3), vx: this.lado(3.4), vy: N.entre(0.5, 5), vz: this.lado(3.4), dura: N.entre(0.9, 1.8), s: S.cuadro, tam: N.entre(0.1, 0.22), r: c[0], g: c[1], b: c[2], suma: 0.15, cae: 15, freno: 0.5, w: this.lado(9), piso: y - 1 }); }
			for (let i = this.tantas(6); i > 0; i--) this.una({ x: x + this.lado(0.4), y: y + this.lado(0.5), z: z + this.lado(0.4), vy: 0.4, dura: 0.8, s: S.humo, tam: 0.3, crece: 0.6, r: 0.85, g: 0.97, b: 1.05, a: 0.4 });
			return;
		}
		if (efecto === 3) {
			for (let i = this.tantas(30); i > 0; i--) { const a = N.n() * 6.28, q = N.entre(0.1, 0.6); this.una({ x: x + Math.cos(a) * q, y: y + N.entre(-0.9, 0.8), z: z + Math.sin(a) * q, vx: Math.cos(a + 1.6) * 1.5, vy: N.entre(0.5, 2.1), vz: Math.sin(a + 1.6) * 1.5, dura: N.entre(0.9, 2), s: i % 3 ? S.brillo : S.punto, tam: i % 3 ? 0.2 : 0.07, r: 1.1, g: 1.7, b: 0.35, suma: 0.6, freno: 0.7 }); }
			this.una({ x, y, z, dura: 0.4, s: S.brillo, tam: 1.3, crece: 1.4, r: 0.6, g: 1, b: 0.2, a: 0.7, suma: 1 });
			return;
		}
		if (efecto === 4) {
			// Pixelazo: el cuerpo se deshace en cuadritos que suben como si lo borraran.
			for (let j = 0; j < 9; j++) for (let i = this.tantas(5); i > 0; i--) { const c = colores[j < 3 ? 1 : j < 7 ? 0 : 2]; this.una({ x: x + Math.round(this.lado(0.28) * 8) / 8, y: y - 0.95 + j * 0.2, z: z + Math.round(this.lado(0.2) * 8) / 8, vx: 0, vy: N.entre(0.2, 0.9) + j * 0.34, vz: 0, dura: 0.7 + N.n() * 0.7, s: S.cuadro, tam: 0.12, r: c[0] * 1.2, g: c[1] * 1.2, b: c[2] * 1.2, suma: 0.35, gira: 0 }); }
			aro(0.5, 1.5, 1.2);
			return;
		}
		if (efecto === 5) {
			// Serpentinas: cintas que salen dando vueltas y caen despacio.
			aro(1.6, 0.8, 1.2);
			for (let k = this.tantas(9); k > 0; k--) { const c = FIESTA[k % 5], a = N.n() * 6.28, q = N.entre(1.6, 3.6), sube = N.entre(4, 7), s = k % 2 ? 1 : -1; for (let i = 0; i < 9; i++) { const g = a + s * i * 0.16, f = 1 - i * 0.07; this.una({ x: x + Math.cos(g) * 0.1 * i, y: y + i * 0.05, z: z + Math.sin(g) * 0.1 * i, vx: Math.cos(g) * q * f, vy: sube * f, vz: Math.sin(g) * q * f, dura: 1.5 + i * 0.05, s: S.cuadro, tam: 0.085, r: c[0], g: c[1], b: c[2], suma: 0.1, cae: 7, freno: 1.5, w: s * 5, piso: y - 1 }); } }
			return;
		}
		if (efecto === 6) {
			// Culecazo: un baldazo que sube derecho y vuelve a caer.
			this.una({ x, y: y - 0.6, z, dura: 0.4, s: S.aro, tam: 0.5, crece: 5, r: 0.5, g: 1.3, b: 1.7, a: 0.8, suma: 1 });
			for (let i = this.tantas(48); i > 0; i--) { const a = N.n() * 6.28, q = N.entre(0.2, 2), c = [[0.35, 0.95, 1.5], [0.75, 1.3, 1.6], [1.2, 1.5, 1.6]][i % 3]; this.una({ x: x + Math.cos(a) * 0.2, y: y - 0.7, z: z + Math.sin(a) * 0.2, vx: Math.cos(a) * q, vy: N.entre(3, 8.5), vz: Math.sin(a) * q, dura: N.entre(0.8, 1.4), s: i % 4 ? S.punto : S.cuadro, tam: N.entre(0.06, 0.15), r: c[0], g: c[1], b: c[2], a: 0.9, suma: 0.25, cae: 15, piso: y - 1 }); }
			for (let i = this.tantas(7); i > 0; i--) this.una({ x: x + this.lado(0.5), y: y - 0.4, z: z + this.lado(0.5), vy: 1.2, dura: 0.7, s: S.humo, tam: 0.35, crece: 0.8, r: 0.8, g: 1.1, b: 1.25, a: 0.35 });
			return;
		}
		if (efecto === 7) {
			// Lentejuelas: se quedan flotando y brillan por turnos.
			this.una({ x, y, z, dura: 0.35, s: S.brillo, tam: 1.5, crece: 1, r: 1.6, g: 1.2, b: 0.5, a: 0.7, suma: 1 });
			for (let i = this.tantas(40); i > 0; i--) { const c = FIESTA[i % 5], a = N.n() * 6.28, q = N.entre(0.6, 2.6); this.una({ x, y: y + N.entre(-0.6, 0.7), z, vx: Math.cos(a) * q, vy: N.entre(0.2, 2.6), vz: Math.sin(a) * q, dura: N.entre(0.7, 1.9), s: i % 3 ? S.cuadro : S.estrella, tam: i % 3 ? 0.06 : 0.2, r: c[0] * 1.5, g: c[1] * 1.5, b: c[2] * 1.5, suma: 0.7, cae: 1.4, freno: 2.4, w: this.lado(8) }); }
			return;
		}
		if (efecto === 8) {
			// Espuma: burbujas que crecen, suben y se deshacen.
			for (let i = this.tantas(26); i > 0; i--) { const k = N.entre(0.85, 1.1); this.una({ x: x + this.lado(0.35), y: y + N.entre(-0.8, 0.5), z: z + this.lado(0.35), vx: this.lado(2.6), vy: N.entre(0.4, 3), vz: this.lado(2.6), dura: N.entre(0.7, 1.5), s: S.punto, tam: N.entre(0.12, 0.3), crece: 0.16, r: k, g: k * 1.02, b: k * 1.08, a: 0.92, cae: 2.4, freno: 2.6, piso: y - 1 }); }
			for (let i = this.tantas(12); i > 0; i--) this.una({ x: x + this.lado(0.4), y: y + this.lado(0.5), z: z + this.lado(0.4), vx: this.lado(1), vy: N.entre(0.8, 2), vz: this.lado(1), dura: N.entre(0.9, 1.7), s: S.aro, tam: N.entre(0.1, 0.2), r: 0.8, g: 1.3, b: 1.5, a: 0.8, suma: 0.4, freno: 1 });
			return;
		}
		for (let i = this.tantas(34); i > 0; i--) { const c = colores[i % colores.length]; this.una({ x: x + this.lado(0.3), y: y + this.z.entre(-0.5, 0.6), z: z + this.lado(0.3), vx: this.lado(5), vy: this.z.entre(1.5, 7.5), vz: this.lado(5), dura: this.z.entre(0.5, 1.2), s: S.cuadro, tam: this.z.entre(0.06, 0.14), r: c[0], g: c[1], b: c[2], cae: 14, freno: 1.4, w: this.lado(12), piso: y - 1 }); }
		this.una({ x, y, z, dura: 0.22, s: S.aro, tam: 0.4, crece: 7, r: 1.5, g: 1.3, b: 1.1, a: 0.8, suma: 1 });
		this.una({ x, y, z, dura: 0.14, s: S.fogonazo, tam: 1.1, crece: 3, r: 1.7, g: 1.4, b: 0.9, suma: 1 });
	}
	explosion(x: number, y: number, z: number, piso: number, tinte?: readonly number[]) {
		if (tinte) for (let i = this.tantas(14); i > 0; i--) this.una({ x, y, z, vx: this.lado(9), vy: this.z.entre(2, 9), vz: this.lado(9), dura: this.z.entre(0.4, 0.9), s: i % 3 ? S.cuadro : S.estrella, tam: i % 3 ? 0.09 : 0.2, r: tinte[0], g: tinte[1], b: tinte[2], suma: 0.9, cae: 9, freno: 1.4, w: this.lado(9) });
		this.una({ x, y, z, dura: 0.09, s: S.brillo, tam: 5.2, r: 2, g: 1.5, b: 0.9, suma: 1 });
		this.una({ x, y, z, dura: 0.12, s: S.fogonazo, tam: 3.1, crece: 8, r: 2, g: 1.6, b: 0.8, suma: 1 });
		this.una({ x, y, z, dura: 0.3, s: S.aro, tam: 1, crece: 17, r: 1.6, g: 1.1, b: 0.6, a: 0.8, suma: 1 });
		for (let i = this.tantas(16); i > 0; i--) { const vx = this.lado(6), vy = this.z.entre(-1, 6), vz = this.lado(6), k = this.z.n(); this.una({ x: x + vx * 0.05, y: y + vy * 0.05, z: z + vz * 0.05, vx, vy, vz, dura: this.z.entre(0.2, 0.42), s: S.humo, tam: this.z.entre(0.4, 0.95), crece: 1.6, r: 1.9, g: 0.7 + k * 0.8, b: 0.16 + k * 0.3, suma: 0.75, freno: 5 }); }
		for (let i = this.tantas(13); i > 0; i--) this.una({ x: x + this.lado(0.8), y: y + this.z.entre(0, 0.8), z: z + this.lado(0.8), vx: this.lado(2.6), vy: this.z.entre(0.8, 3.4), vz: this.lado(2.6), dura: this.z.entre(0.7, 1.5), s: S.humo, tam: this.z.entre(0.5, 1), crece: 0.9, r: 0.3, g: 0.25, b: 0.3, a: 0.62, freno: 2.2 });
		for (let i = this.tantas(18); i > 0; i--) this.una({ x, y, z, vx: this.lado(11), vy: this.z.entre(2, 12), vz: this.lado(11), dura: this.z.entre(0.4, 1), s: S.cuadro, tam: this.z.entre(0.04, 0.11), r: 2, g: this.z.entre(0.5, 1.5), b: 0.3, suma: 0.8, cae: 18, piso });
		if (piso > y - 2) this.marca(x, piso + 0.01, z, 0, 1, 0, 1.9, S.quemado, 12);
	}
	estela(x: number, y: number, z: number) {
		this.una({ x: x + this.lado(0.03), y: y + this.lado(0.03), z: z + this.lado(0.03), vy: 0.3, dura: 0.5, s: S.humo, tam: 0.13, crece: 0.9, r: 0.92, g: 0.88, b: 0.88, a: 0.5 });
		this.una({ x, y, z, dura: 0.09, s: S.brillo, tam: 0.45, r: 1.8, g: 0.9, b: 0.3, suma: 1 });
	}
	/** Pelota de pintura en vuelo: dura lo que un cuadro, porque se vuelve a pedir en el siguiente. */
	pelota(x: number, y: number, z: number, n: number) { const c = [[1.7, 0.5, 0.8], [0.3, 1.4, 1.7], [1.7, 1.3, 0.25], [0.6, 1.5, 0.4]][n % 4]; this.una({ x, y, z, dura: 0.03, s: S.brillo, tam: 0.42, r: c[0], g: c[1], b: c[2], suma: 1 }); }
	/** Donde pega una pelota: mancha de color y gotas. */
	salpica(x: number, y: number, z: number, n: number) { const c = [[1, 0.36, 0.55], [0.2, 0.77, 0.9], [1, 0.82, 0.24], [0.49, 0.75, 0.26]][n % 4]; for (let i = this.tantas(7); i > 0; i--) this.una({ x, y, z, vx: this.lado(4), vy: this.z.entre(0.5, 4), vz: this.lado(4), dura: this.z.entre(0.2, 0.45), s: S.cuadro, tam: 0.1, r: c[0], g: c[1], b: c[2] }); this.una({ x, y, z, dura: 0.12, s: S.brillo, tam: 0.8, r: c[0], g: c[1], b: c[2], a: 0.6, suma: 1 }); }
	polvo(x: number, y: number, z: number, n: number, fuerza = 1) {
		for (let i = this.tantas(n); i > 0; i--) this.una({ x: x + this.lado(0.25), y: y + 0.08, z: z + this.lado(0.25), vx: this.lado(1.8 * fuerza), vy: this.z.entre(0.2, 0.9), vz: this.lado(1.8 * fuerza), dura: this.z.entre(0.25, 0.5), s: S.humo, tam: 0.13 * fuerza, crece: 0.8, r: 0.86, g: 0.78, b: 0.74, a: 0.4, freno: 4 });
	}
	aparece(x: number, y: number, z: number, r: number, g: number, b: number) {
		for (let i = this.tantas(18); i > 0; i--) { const a = this.z.n() * 6.28; this.una({ x: x + Math.cos(a) * 0.5, y: y + this.z.n() * 0.4, z: z + Math.sin(a) * 0.5, vy: this.z.entre(1.5, 5), dura: this.z.entre(0.3, 0.7), s: S.cuadro, tam: 0.05, r: r * 1.6, g: g * 1.6, b: b * 1.6, suma: 0.8 }); }
	}
	marca(x: number, y: number, z: number, nx: number, ny: number, nz: number, tam: number, s: number, dura: number) {
		if (this.m.length > 90) this.m.shift();
		this.m.push({ x: x + nx * 0.012, y: y + ny * 0.012, z: z + nz * 0.012, nx, ny, nz, tam, s, t: 0, dura, r: this.z.n() * 6.28, a: 1 });
	}

	pasar(dt: number) {
		for (const c of this.l) {
			c.t += dt;
			const f = Math.max(0, 1 - c.freno * dt);
			c.vx *= f; c.vy = c.vy * f - c.cae * dt; c.vz *= f;
			c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
			if (c.y < c.piso + 0.02) { c.y = c.piso + 0.02; c.vy *= -0.35; c.vx *= 0.6; c.vz *= 0.6; }
			c.tam += c.crece * dt;
			c.gira += c.w * dt;
		}
		for (const m of this.m) m.t += dt;
		for (const t of this.tr) t.t += dt;
		this.l = this.l.filter((c) => c.t < c.dura);
		this.m = this.m.filter((c) => c.t < c.dura);
		this.tr = this.tr.filter((c) => c.t < c.dura);
	}

	/** Arma los quads mirando a la cámara. `der` y `arr` son sus ejes. */
	armar(q: Quads, planas: Quads, der: number[], arr: number[], ojo: { x: number; y: number; z: number }) {
		for (const m of this.m) {
			if (planas.lleno) break;
			const a = m.a * Math.min(1, (m.dura - m.t) / 1.5);
			plano(planas, m.x, m.y, m.z, m.nx, m.ny, m.nz, m.tam, m.r, m.s, 0.06, 0.05, 0.07, a);
		}
		for (const t of this.tr) {
			if (q.lleno) break;
			const k = t.t / t.dura, gordo = t.w > 0.03;
			// La bala corre por el trazo; el del sniper se queda y se apaga.
			let x = t.x, y = t.y, z = t.z, hx = t.hx, hy = t.hy, hz = t.hz;
			if (!gordo) { const L = Math.hypot(hx - x, hy - y, hz - z), a = Math.min(1, k * 1.25), b = Math.max(0, a - 7 / (L + 0.1)); [x, y, z, hx, hy, hz] = [x + (hx - x) * b, y + (hy - y) * b, z + (hz - z) * b, x + (hx - x) * a, y + (hy - y) * a, z + (hz - z) * a]; }
			const dx = hx - x, dy = hy - y, dz = hz - z, ex = x - ojo.x, ey = y - ojo.y, ez = z - ojo.z;
			let sx = dy * ez - dz * ey, sy = dz * ex - dx * ez, sz = dx * ey - dy * ex;
			const l = Math.hypot(sx, sy, sz) || 1, w = t.w * (gordo ? 1 + k * 1.5 : 1), [u0, v0, u1, v1] = uvDe(S.trazo), a = gordo ? (1 - k) ** 2 : 0.9;
			sx *= w / l; sy *= w / l; sz *= w / l;
			q.pon(x - sx, y - sy, z - sz, u0, v0, t.r, t.g, t.b, a * (gordo ? 1 : 0.2), 1); q.pon(hx - sx, hy - sy, hz - sz, u1, v0, t.r, t.g, t.b, a, 1);
			q.pon(hx + sx, hy + sy, hz + sz, u1, v1, t.r, t.g, t.b, a, 1); q.pon(x + sx, y + sy, z + sz, u0, v1, t.r, t.g, t.b, a * (gordo ? 1 : 0.2), 1);
		}
		for (const c of this.l) {
			if (q.lleno) break;
			const k = c.t / c.dura, cerca = c.s === S.humo ? Math.min(1, Math.max(0, (Math.hypot(c.x - ojo.x, c.y - ojo.y, c.z - ojo.z) - 0.7) / 2)) : 1, a = c.a * cerca * (k < 0.7 ? 1 : (1 - k) / 0.3), g = c.s === S.cuadro || c.s === S.fogonazo || c.s === S.estrella || c.s === S.humo ? c.gira : 0, h = c.tam * 0.5 * (c.s === S.cuadro ? 1 - k * 0.5 : 1), co = Math.cos(g) * h, se = Math.sin(g) * h;
			const [u0, v0, u1, v1] = uvDe(c.s);
			const e = (sx: number, sy: number, u: number, v: number) => { const p = sx * co - sy * se, w = sx * se + sy * co; q.pon(c.x + der[0] * p + arr[0] * w, c.y + der[1] * p + arr[1] * w, c.z + der[2] * p + arr[2] * w, u, v, c.r, c.g, c.b, a, c.suma); };
			e(-1, -1, u0, v0); e(1, -1, u1, v0); e(1, 1, u1, v1); e(-1, 1, u0, v1);
		}
	}
}
/** Un cuadro acostado sobre una superficie. */
export function plano(q: Quads, x: number, y: number, z: number, nx: number, ny: number, nz: number, tam: number, gira: number, s: number, r: number, g: number, b: number, a: number, casilla?: readonly [number, number, number, number]) {
	const ax = Math.abs(ny) < 0.9 ? 0 : 1, ay = ax ? 0 : 1;
	let tx = ay * nz, ty = -ax * nz, tz = ax * ny - ay * nx;
	const l = Math.hypot(tx, ty, tz);
	tx /= l; ty /= l; tz /= l;
	const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx, c = Math.cos(gira) * tam, e = Math.sin(gira) * tam, [u0, v0, u1, v1] = casilla ?? uvDe(s);
	const p = (i: number, j: number, u: number, v: number) => { const m = i * c - j * e, n = i * e + j * c; q.pon(x + tx * m + bx * n, y + ty * m + by * n, z + tz * m + bz * n, u, v, r, g, b, a, 0); };
	p(-1, -1, u0, v0); p(1, -1, u1, v0); p(1, 1, u1, v1); p(-1, 1, u0, v1);
}
