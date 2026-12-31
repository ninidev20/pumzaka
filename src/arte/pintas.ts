// Dibujos de relleno. Los de verdad llegan cuando se decida la licencia del arte; aquí queda su forma.
import { hex, Lienzo } from '../motor/pixeles';

export interface Pinta {
	/** Pintura, metal y acento: lo que no lleva dibujo. Vacío usa los colores de cada arma. */
	colores?: [number, number, number];
	/** Color del trazo de la bala y de las chispas de la explosión. */
	trazo: [number, number, number];
	/** Cuánto alumbran los tonos claros, de 0 a 1. */
	brilla?: number;
	pinta(): Lienzo;
}
const PARES = [[0xececec, 0xd0d0d0], [0xd8261c, 0xffe24a], [0xff4f8c, 0x35c4e8], [0xe89a2c, 0x2a2028], [0x1f5a3c, 0x8cc43a], [0x141c38, 0x35e0c0], [0x8a3a8c, 0xffb04a], [0xfff0d0, 0x35c4e8], [0xffd22e, 0x7a4a20], [0x1c1438, 0xff7ad0], [0x173d2c, 0xffb52e], [0x2a2028, 0xf2e8d0], [0x3a1a1c, 0xff6a1f], [0x0e5f7a, 0xff8fa0], [0x14122c, 0x5cff8a], [0x6f8f86, 0xe6f0ea], [0x1a1030, 0xff3fd0], [0xffa62e, 0xd8261c], [0xb8231c, 0xffd23a], [0x10243c, 0x6affc8], [0xfff0d0, 0xe8288c], [0x18a8d8, 0xffffff], [0xf4ecd8, 0xd8a020], [0x3a1f14, 0xffc21f], [0x7a28b8, 0x18c8a0], [0x18c8a0, 0xffc21f], [0x141030, 0xff7a1f]];
/** Franjas de dos colores, cada pintura con su inclinación. La primera se tiñe con el color del arma. */
const franjas = (n: number) => { const l = new Lienzo(128, 64, hex(PARES[n][0]), n ? 0 : 255); for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) if (((x + y * ((n % 3) + 1)) >> 3) % 4 === 0) l.px(x, y, hex(PARES[n][1]), n ? 0 : 255); return l; };
export const PINTADO: Pinta[] = PARES.map(([a, b], n) => ({ ...(n ? { colores: [a, 0x2a2e3c, b] as [number, number, number] } : {}), trazo: [1.6, 1.15, 0.5], pinta: () => franjas(n) }));

// Primera temporada. El 01 queda dentro de la franja visible del armario.
PINTADO[21] = {
	colores: [0x142143, 0x09132b, 0xffcd62], trazo: [1.6, 1.15, 0.5],
	pinta: () => {
		const l = new Lienzo(128, 64, hex(0x142143), 0), oro = hex(0xffcd62), luz = hex(0xffeda8);
		for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) {
			const d = Math.abs(y - 32), banda = (x + d + 16) % 32;
			if (banda < 13) l.px(x, y, hex(0x203867), 0);
			if (banda === 0 || banda === 3) l.px(x, y, oro, 0);
			if (d === 21 || d === 25) l.px(x, y, luz, 0);
			const rombo = Math.abs(x - 64) + d;
			if (rombo <= 27) l.px(x, y, rombo > 24 ? oro : hex(0x09132b), 0);
		}
		l.texto(53, 27, '01', luz, 2, 0);
		for (const x of [16, 112]) for (let i = -6; i <= 6; i++) {
			const h = Math.floor(6 / (1 + Math.abs(i)));
			l.caja(x + i, 32 - h, 1, 2 * h + 1, oro, 0);
		}
		return l;
	}
};

export const TELAS: (() => Lienzo)[] = [0, 1, 2, 3, 4].map((n) => () => { const l = new Lienzo(64, 64, [236, 236, 236], 255); for (let i = 0; i < 64; i += 16) { if (n & 1) l.luz(i, 0, 4, 64, 0.8); if (n & 2) l.luz(0, i, 64, 4, 0.8); if (n & 4) l.luz(i, i, 8, 8, 0.7); } return l; });

export const LADO = 32;
export function espray(n: number): Lienzo { const l = new Lienzo(LADO, LADO, [255, 255, 255], 0); l.caja(3, 3, 26, 26, [255, 255, 255]); l.caja(4, 4, 24, 24, hex(PARES[n + 1][0])); l.texto(n > 8 ? 5 : 11, 11, String(n + 1), hex(PARES[n + 1][1]), 2); return l; }
/** Todos en una sola textura de 4 × 4. */
export function lamina(): Lienzo { const l = new Lienzo(128, 128, [255, 255, 255], 0); for (let n = 0; n < 16; n++) { const e = espray(n); for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) { const i = (y * LADO + x) * 4; if (e.d[i + 3]) l.px((n % 4) * LADO + x, (n >> 2) * LADO + y, [e.d[i], e.d[i + 1], e.d[i + 2]], 255); } } return l; }
