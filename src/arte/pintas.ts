// Dibujos de relleno. Los de verdad llegan cuando se decida la licencia del arte; aquí queda su forma.
import { coleccion, componer, type Soporte } from './colecciones';
import { hex, Lienzo } from '../motor/pixeles';

export interface Pinta {
	/** Pintura, metal y acento: lo que no lleva dibujo. Vacío usa los colores de cada arma. */
	colores?: [number, number, number];
	/** Color del trazo de la bala y de las chispas de la explosión. */
	trazo: [number, number, number];
	/** Cuánto alumbran los tonos claros, de 0 a 1. */
	brilla?: number;
	pinta(): Lienzo;
	variante?: (soporte: Soporte) => Lienzo;
}
const PARES = [[0xececec, 0xd0d0d0], [0xd8261c, 0xffe24a], [0xff4f8c, 0x35c4e8], [0xe89a2c, 0x2a2028], [0x1f5a3c, 0x8cc43a], [0x141c38, 0x35e0c0], [0x8a3a8c, 0xffb04a], [0xfff0d0, 0x35c4e8], [0xffd22e, 0x7a4a20], [0x1c1438, 0xff7ad0], [0x173d2c, 0xffb52e], [0x2a2028, 0xf2e8d0], [0x3a1a1c, 0xff6a1f], [0x0e5f7a, 0xff8fa0], [0x14122c, 0x5cff8a], [0x6f8f86, 0xe6f0ea], [0x1a1030, 0xff3fd0], [0xffa62e, 0xd8261c], [0xb8231c, 0xffd23a], [0x10243c, 0x6affc8], [0xfff0d0, 0xe8288c], [0x18a8d8, 0xffffff], [0xf4ecd8, 0xd8a020], [0x3a1f14, 0xffc21f], [0x7a28b8, 0x18c8a0], [0x18c8a0, 0xffc21f], [0x141030, 0xff7a1f]];
/** Franjas de dos colores, cada pintura con su inclinación. La primera se tiñe con el color del arma. */
const franjas = (n: number) => { const l = new Lienzo(128, 64, hex(PARES[n][0]), n ? 0 : 255); for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) if (((x + y * ((n % 3) + 1)) >> 3) % 4 === 0) l.px(x, y, hex(PARES[n][1]), n ? 0 : 255); return l; };
export const PINTADO: Pinta[] = PARES.map(([a, b], n) => ({ ...(n ? { colores: [a, 0x2a2e3c, b] as [number, number, number] } : {}), trazo: [1.6, 1.15, 0.5], pinta: () => n ? coleccion(n,a,b) : franjas(n), variante: (soporte) => n ? coleccion(n,a,b,soporte) : franjas(n) }));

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

// Última noche. Una aurora de neón detrás de las torres, con una estrella de ocho puntas.
PINTADO[26] = {
	colores: [0x251045, 0x131432, 0x44ffef], trazo: [0.4, 1.9, 1.7], brilla: 0.8,
	pinta: () => {
		const l = new Lienzo(128, 64, hex(0x180d3c), 0);
		for (let x = 0; x < 128; x++) for (let y = 0; y < 64; y++) {
			const a = Math.abs((x % 64) - 32), b = Math.abs(y - 32);
			const onda = Math.abs(y - 34 - 12 * Math.sin(x / 10));
			let c = onda < 2 ? 0x48ffef : onda < 6 ? 0x4974ff : onda < 11 ? 0x9339ed : 0x26134a;
			if (b > 24 || y < 9 + Math.floor(x / 6) * 7 % 16) c = x % 6 === 1 && y % 5 < 2 ? 0xff65c8 : 0x100c30;
			if ((x * 71 + y * 43) % 233 === 0) c = 0xffffff;
			if (Math.min(a + 3*b, b + 3*a, 3*Math.abs(a-b)+a+b+6) < 23) c = a+b < 7 ? 0xffffff : 0xffcc57;
			l.px(x, y, hex(c), 0);
		}
		return l;
	}
};

// Se guarda por objeto Pinta: cuando la cuenta entrega arte definitivo, su objeto nuevo invalida
// naturalmente esta caché. Nunca se confunde una textura del carro con la de un arma.
const porSoporte = new WeakMap<Pinta, Map<Soporte, Lienzo>>();
export function pinturaPara(n: number, soporte: Soporte): Lienzo {
	const p = PINTADO[n];
	let m = porSoporte.get(p);
	if (!m) porSoporte.set(p, m = new Map());
	let l = m.get(soporte);
	if (!l) { l = p.variante?.(soporte) ?? componer(p.pinta(), soporte, p.colores?.[0] ?? PARES[n][0], p.colores?.[2] ?? PARES[n][1], n); m.set(soporte, l); }
	return l;
}

export const TELAS: (() => Lienzo)[] = [0, 1, 2, 3, 4].map((n) => () => { const l = new Lienzo(64, 64, [236, 236, 236], 255); for (let i = 0; i < 64; i += 16) { if (n & 1) l.luz(i, 0, 4, 64, 0.8); if (n & 2) l.luz(0, i, 64, 4, 0.8); if (n & 4) l.luz(i, i, 8, 8, 0.7); } return l; });

export const LADO = 32;
// Emblemas de los premios. Cada bit es un bloque de tres píxeles.
const SELLOS = [
	[0,16,273,443,511,254,254,0,254], // corona
	[1,3,7,511,511,7,99,99,62], // trompeta
	[56,124,254,254,254,124,56,16,56], // globo
	[0,257,511,511,341,443,238,68,0], // máscara
	[258,132,72,511,341,427,341,511,0], // tambor
	[0,0,248,508,511,511,511,132,0], // cisterna
	[0,0,57,125,511,125,57,0,0], // sardina
	[16,84,56,471,56,84,16,0,68] // fiesta
];
export function espray(n: number): Lienzo {
	const sello = SELLOS[n-8];
	if (sello) {
		const l = new Lienzo(32,32,hex(0),0);
		for (const borde of [2,0]) sello.forEach((fila,y) => {
			for (let x=0; x<9; x++) if (fila & (256 >> x))
				l.caja(2+x*3-borde,26-y*3-borde,3+2*borde,3+2*borde,hex(borde ? 0x211631 : y < 5 ? [0xffeb72,0x5affef,0xff85cd][n%3] : [0xff9738,0x3695ff,0xea3289][n%3]));
		});
		return l;
	}
	const l = new Lienzo(LADO, LADO, [255, 255, 255], 0); l.caja(3, 3, 26, 26, [255, 255, 255]); l.caja(4, 4, 24, 24, hex(PARES[n + 1][0])); l.texto(n > 8 ? 5 : 11, 11, String(n + 1), hex(PARES[n + 1][1]), 2); return l; }
/** Todos en una sola textura de 4 × 4. */
export function lamina(): Lienzo { const l = new Lienzo(128, 128, [255, 255, 255], 0); for (let n = 0; n < 16; n++) { const e = espray(n); for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) { const i = (y * LADO + x) * 4; if (e.d[i + 3]) l.px((n % 4) * LADO + x, (n >> 2) * LADO + y, [e.d[i], e.d[i + 1], e.d[i + 2]], 255); } } return l; }
