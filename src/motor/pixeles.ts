// Pixel art hecho con código: cada textura se pinta al abrir el juego y no se descarga nada.
import { Azar } from '../nucleo/azar';

export type RGB = readonly [number, number, number];
export const hex = (n: number): RGB => [(n >> 16) & 255, (n >> 8) & 255, n & 255];

/** Letras de 5 × 5, una fila por número en base 32. */
const LETRAS: Record<string, string> = {
	A: 'ehvhh', B: 'uhuhu', C: 'fgggf', D: 'uhhhu', E: 'vgugv', F: 'vgugg', G: 'fgjhf', H: 'hhvhh', I: 'e444e', J: '7222c', K: 'hioih', L: 'ggggv', M: 'hrlhh', N: 'hpljh', O: 'ehhhe', P: 'uhugg', Q: 'ehlid', R: 'uhuih', S: 'fge1u',
	T: 'v4444', U: 'hhhhe', V: 'hhha4', W: 'hhlrh', X: 'ha4ah', Y: 'ha444', Z: 'v248v', '0': 'ejlpe', '1': '4c44e', '2': 'u1egv', '3': 'u1e1u', '4': 'hhv11', '5': 'vgu1u', '6': 'eguhe', '7': 'v1244', '8': 'ehehe', '9': 'ehf1e', '-': '00e00', '!': '44404', '.': '00004', ' ': '00000'
};

export class Lienzo {
	readonly d: Uint8Array;
	constructor(readonly w: number, readonly h: number, base: RGB = [255, 255, 255], alfa = 255) {
		this.d = new Uint8Array(w * h * 4);
		for (let i = 0; i < w * h; i++) this.d.set([base[0], base[1], base[2], alfa], i * 4);
	}
	/** Y cuenta desde abajo, como en las texturas. */
	px(x: number, y: number, c: RGB, a = 255) {
		x = ((Math.floor(x) % this.w) + this.w) % this.w;
		y = Math.floor(y);
		if (y < 0 || y >= this.h) return;
		const i = (y * this.w + x) * 4;
		this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = a;
	}
	caja(x: number, y: number, w: number, h: number, c: RGB, a = 255) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c, a); }
	/** Aclara u oscurece lo que ya está. */
	luz(x: number, y: number, w: number, h: number, k: number) {
		for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
			if (j < 0 || j >= this.h) continue;
			const q = (j * this.w + ((i % this.w) + this.w) % this.w) * 4;
			for (let c = 0; c < 3; c++) this.d[q + c] = Math.max(0, Math.min(255, this.d[q + c] * k));
		}
	}
	texto(x: number, y: number, s: string, c: RGB, escala = 1, a = 255) {
		for (const l of s.toUpperCase()) {
			const f = LETRAS[l] ?? '00000';
			for (let r = 0; r < 5; r++) { const v = parseInt(f[r], 32); for (let b = 0; b < 5; b++) if (v & (16 >> b)) this.caja(x + b * escala, y + (4 - r) * escala, escala, escala, c, a); }
			x += 6 * escala;
		}
	}
	/** Dibujo por filas: cada letra es un color de la paleta y el espacio no pinta. */
	sello(x: number, y: number, filas: string[], paleta: Record<string, RGB>, a = 255) {
		filas.forEach((f, r) => [...f].forEach((l, i) => { if (paleta[l]) this.px(x + i, y + filas.length - 1 - r, paleta[l], a); }));
	}
}

const gris = (v: number): RGB => [v, v, v];
/** Ruido de manchas que se repite sin costura, en tres tonos. */
function manchas(l: Lienzo, z: Azar, n: number, tam: number, k: number) {
	for (let i = 0; i < n; i++) {
		const x = z.entero(l.w), y = z.entero(l.h), r = 1 + z.entero(tam);
		for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + z.entero(3) - 1) l.luz(x + i, (y + j + l.h) % l.h, 1, 1, k);
	}
}

const PINTAR = {
	asfalto() {
		const l = new Lienzo(64, 64, [104, 100, 108]), z = new Azar(3);
		for (let i = 0; i < 900; i++) l.luz(z.entero(64), z.entero(64), 1, 1, z.entre(0.86, 1.13));
		manchas(l, z, 9, 6, 0.95);
		manchas(l, z, 7, 5, 1.05);
		for (let g = 0; g < 2; g++) { let x = z.entero(64), y = z.entero(64); for (let i = 0; i < 26; i++) { l.luz(x & 63, y & 63, 1, 1, 0.72); x += z.entero(3) - 1 + (g ? 1 : 0); y += g ? z.entero(2) : 1; } }
		return l;
	},
	concreto() {
		const l = new Lienzo(48 + 16, 64, gris(222)), z = new Azar(8);
		for (let i = 0; i < 700; i++) l.luz(z.entero(64), z.entero(64), 1, 1, z.entre(0.94, 1.05));
		manchas(l, z, 10, 5, 0.96);
		for (const y of [0, 32]) { l.luz(0, y, 64, 1, 0.72); l.luz(0, y + 1, 64, 1, 1.1); }
		for (const [x, y] of [[0, 0], [32, 32]]) { l.luz(x, y, 1, 32, 0.76); l.luz(x + 1, y, 1, 32, 1.08); }
		for (let i = 0; i < 9; i++) { const x = z.entero(64), y = z.entero(50), h = 4 + z.entero(12); l.luz(x, y, 1, h, 0.88); }
		return l;
	},
	contLado() {
		const l = new Lienzo(128, 64, gris(226)), z = new Azar(21);
		// Costillas: luz a la izquierda, sombra a la derecha.
		for (let x = 4; x < 124; x++) { const k = (x - 4) % 6; l.luz(x, 5, 1, 53, [1.08, 1.02, 0.94, 0.78, 0.7, 0.9][k]); }
		l.caja(0, 0, 128, 5, gris(178)); l.luz(0, 4, 128, 1, 1.22); l.luz(0, 0, 128, 1, 0.7);
		l.caja(0, 58, 128, 6, gris(212)); l.luz(0, 58, 128, 1, 0.66); l.luz(0, 63, 128, 1, 1.18);
		for (const x of [0, 124]) { l.caja(x, 0, 4, 64, gris(204)); l.luz(x + 3, 0, 1, 64, 0.75); l.luz(x, 0, 1, 64, 1.15); l.caja(x, 0, 4, 4, gris(96)); l.caja(x, 60, 4, 4, gris(110)); l.px(x + 1, 1, gris(30)); l.px(x + 2, 1, gris(30)); l.px(x + 1, 62, gris(30)); l.px(x + 2, 62, gris(30)); }
		for (let i = 0; i < 26; i++) {
			const x = 4 + z.entero(120), y = 4 + z.entero(30), h = 2 + z.entero(9);
			for (let j = 0; j < h; j++) if (z.n() < 0.8) { const q = (Math.max(0, y - j) * 128 + x) * 4; l.d[q] = l.d[q] * 0.9; l.d[q + 1] = l.d[q + 1] * 0.74; l.d[q + 2] = l.d[q + 2] * 0.62; }
		}
		return l;
	},
	contPunta() {
		const l = new Lienzo(64, 64, gris(220));
		for (const x of [4, 33]) { l.luz(x, 5, 27, 54, 0.95); l.luz(x, 5, 1, 54, 0.7); l.luz(x + 26, 5, 1, 54, 0.7); l.luz(x + 1, 5, 1, 54, 1.12); for (const y of [18, 34, 48]) { l.luz(x, y, 27, 1, 0.82); l.luz(x, y + 1, 27, 1, 1.08); } }
		for (const x of [10, 24, 39, 53]) { l.caja(x, 3, 2, 58, [168, 168, 172]); l.luz(x + 1, 3, 1, 58, 0.62); for (const y of [10, 52]) l.caja(x - 1, y, 4, 2, [120, 120, 126]); l.caja(x - 1, 27, 5, 3, [92, 92, 100]); }
		l.caja(0, 0, 64, 4, gris(170)); l.caja(0, 60, 64, 4, gris(205)); l.luz(0, 60, 64, 1, 0.66); l.luz(0, 3, 64, 1, 1.2);
		for (const x of [0, 60]) { l.caja(x, 0, 4, 64, gris(196)); l.luz(x + 3, 0, 1, 64, 0.76); for (const y of [0, 60]) { l.caja(x, y, 4, 4, gris(100)); l.caja(x + 1, y + 1, 2, 2, gris(32)); } }
		return l;
	},
	contTecho() {
		const l = new Lienzo(128, 64, gris(214)), z = new Azar(4);
		for (let x = 0; x < 128; x++) l.luz(x, 2, 1, 60, [1.06, 1.02, 0.96, 0.86, 0.84, 0.94, 1][x % 7]);
		manchas(l, z, 16, 5, 0.94);
		for (let i = 0; i < 9; i++) { const x = z.entero(122), y = z.entero(58); l.caja(x, y, 2 + z.entero(5), 1 + z.entero(3), [150, 106, 78], 120); }
		for (const [x, y, w, h] of [[0, 0, 128, 2], [0, 62, 128, 2], [0, 0, 2, 64], [126, 0, 2, 64]]) l.luz(x, y, w, h, 0.72);
		return l;
	},
	metal() {
		const l = new Lienzo(32, 32, gris(206));
		for (let y = 0; y < 32; y += 8) for (let x = 0; x < 32; x += 8) { const q = ((x + y) / 8) % 2; for (let i = 0; i < 4; i++) { l.luz(x + 2 + (q ? i : 3 - i), y + 2 + i, 1, 1, 1.18); l.luz(x + 3 + (q ? i : 3 - i), y + 1 + i, 1, 1, 0.74); } }
		l.luz(0, 0, 32, 1, 0.8); l.luz(0, 0, 1, 32, 0.8);
		return l;
	},
	madera() {
		const l = new Lienzo(32, 32, [214, 164, 104]), z = new Azar(9);
		for (let y = 0; y < 32; y += 6) { const k = z.entre(0.88, 1.08); l.luz(0, y, 32, 5, k); l.luz(0, y + 5, 32, 1, 0.55); l.luz(0, y + 4, 32, 1, 1.1); for (let i = 0; i < 5; i++) l.luz(z.entero(30), y + 1 + z.entero(3), 3 + z.entero(7), 1, 0.88); }
		for (let i = 0; i < 32; i++) for (let k = -1; k < 3; k++) if (i > 3 && i < 28) l.px(i, i + k, k === -1 ? [120, 82, 48] : k === 2 ? [240, 196, 132] : [204, 152, 94]);
		for (const [x, y, w, h] of [[0, 0, 32, 4], [0, 28, 32, 4], [0, 0, 4, 32], [28, 0, 4, 32]]) l.caja(x, y, w, h, [196, 144, 86]);
		l.luz(0, 0, 32, 1, 0.6); l.luz(0, 3, 32, 1, 1.16); l.luz(0, 28, 32, 1, 0.66); l.luz(0, 31, 32, 1, 1.15); l.luz(3, 4, 1, 24, 0.7); l.luz(28, 4, 1, 24, 1.12); l.luz(31, 0, 1, 32, 0.7);
		for (const x of [1, 29]) for (const y of [1, 29]) l.caja(x, y, 2, 2, [92, 70, 58]);
		return l;
	},
	lamina() {
		const l = new Lienzo(32, 32, gris(226)), z = new Azar(5);
		for (let x = 0; x < 32; x++) l.luz(x, 0, 1, 32, [1.1, 1.04, 0.94, 0.8, 0.84, 0.98, 1.06, 1.1][x % 8]);
		l.luz(0, 0, 32, 1, 0.66); l.luz(0, 1, 32, 1, 1.08);
		for (let i = 0; i < 6; i++) { const x = z.entero(32), y = 1 + z.entero(20); l.luz(x, y, 1, 3 + z.entero(6), 0.86); }
		return l;
	},
	ladrillo() {
		const l = new Lienzo(32, 32, [186, 178, 168]), z = new Azar(6);
		for (let y = 0; y < 32; y += 4) for (let x = 0; x < 32; x += 8) { const k = z.entre(0.86, 1.1), o = (y / 4) % 2 ? 4 : 0; l.caja(x + o, y, 7, 3, [206 * k, 118 * k, 88 * k]); l.luz(x + o, y + 2, 7, 1, 1.12); }
		return l;
	},
	pasto() {
		const l = new Lienzo(64, 64, [84, 134, 60]), z = new Azar(12);
		for (let i = 0; i < 1500; i++) l.luz(z.entero(64), z.entero(64), 1, 1 + z.entero(2), z.entre(0.82, 1.2));
		manchas(l, z, 14, 6, 0.93);
		return l;
	},
	arena() {
		const l = new Lienzo(64, 64, [232, 204, 150]), z = new Azar(13);
		for (let i = 0; i < 1000; i++) l.luz(z.entero(64), z.entero(64), 1, 1, z.entre(0.93, 1.05));
		for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x++) l.luz(x, (y + Math.round(Math.sin((x / 64) * Math.PI * 4) * 1.5) + 64) % 64, 1, 1, 0.94);
		return l;
	},
	// Ladrillo de calle, puesto en espiga y gastado por el centro.
	adoquin() {
		const l = new Lienzo(64, 64, [112, 92, 88]), z = new Azar(41);
		for (let y = 0; y < 64; y += 4) for (let x = 0; x < 64; x += 8) { const k = z.entre(0.84, 1.12), o = (y / 4) % 2 ? 4 : 0, r = z.n() < 0.22 ? [178, 150, 134] : [186, 122, 98]; l.caja(x + o, y, 7, 3, [r[0] * k, r[1] * k, r[2] * k]); l.luz(x + o, y + 2, 7, 1, 1.1); l.luz(x + o, y, 7, 1, 0.9); }
		manchas(l, z, 9, 6, 0.93);
		return l;
	},
	estuco() {
		const l = new Lienzo(64, 64, gris(232)), z = new Azar(42);
		for (let i = 0; i < 420; i++) l.luz(z.entero(64), z.entero(64), 1, 1, z.entre(0.96, 1.04));
		manchas(l, z, 9, 5, 0.965);
		for (let i = 0; i < 3; i++) { const x = z.entero(64), y = z.entero(64), n = 5 + z.entero(6); for (let q = 0; q < n; q++) l.luz(x + (q >> 1), (y + q) % 64, 1, 1, 0.82); }
		return l;
	},
	// Fachada de casa vieja: puerta y ventana abajo, dos puertas al balcón arriba. La pared toma el color del bloque; lo demás no.
	casa() {
		const l = new Lienzo(64, 128, gris(234)), z = new Azar(43), bl: RGB = [250, 240, 220], so: RGB = [196, 178, 160], ve: RGB = [38, 104, 92], os: RGB = [30, 34, 48], ma: RGB = [126, 74, 46];
		for (let i = 0; i < 560; i++) l.luz(z.entero(64), z.entero(128), 1, 1, z.entre(0.96, 1.04));
		manchas(l, z, 9, 5, 0.96);
		const hoja = (x: number, y: number, w: number, h: number, c: RGB) => { l.caja(x, y, w, h, c, 0); for (let q = 1; q < h - 1; q += 2) l.luz(x + 1, y + q, w - 2, 1, 0.76); l.luz(x + w - 1, y, 1, h, 0.66); l.luz(x, y, 1, h, 1.25); };
		const marco = (x: number, y: number, w: number, h: number) => { l.caja(x - 2, y, w + 4, h + 3, bl, 0); l.caja(x + w + 2, y, 1, h + 3, so, 0); l.caja(x - 3, y + h + 3, w + 7, 2, bl, 0); l.caja(x - 3, y + h + 2, w + 7, 1, so, 0); l.caja(x, y, w, h, os, 0); };
		l.caja(0, 0, 64, 7, [150, 128, 116], 0); l.caja(0, 6, 64, 1, [196, 174, 156], 0);
		marco(6, 7, 18, 36); hoja(6, 7, 9, 36, ma); hoja(15, 7, 9, 36, ma); l.caja(13, 22, 1, 3, [240, 200, 90], 0); l.caja(16, 22, 1, 3, [240, 200, 90], 0);
		marco(38, 18, 18, 23); hoja(38, 18, 6, 23, ve); hoja(50, 18, 6, 23, ve); for (let q = 0; q < 6; q++) l.caja(45 + (q >> 1), 21 + q * 2, 1, 2, [120, 150, 180], 0); l.caja(35, 15, 25, 3, bl, 0); l.caja(35, 14, 25, 1, so, 0);
		l.caja(0, 58, 64, 4, bl, 0); l.caja(0, 57, 64, 1, so, 0); l.caja(0, 61, 64, 1, [255, 252, 240], 0);
		for (const x of [6, 38]) { marco(x, 64, 18, 38); hoja(x, 64, 7, 38, ve); hoja(x + 11, 64, 7, 38, ve); for (let q = 0; q < 34; q++) if (q % 8 !== 7) l.px(x + 8 + (q % 3 ? 0 : 1), 66 + q, [92, 112, 150], 0); }
		l.caja(0, 120, 64, 8, bl, 0); l.caja(0, 119, 64, 1, so, 0); for (let x = 1; x < 64; x += 4) l.caja(x, 121, 2, 3, so, 0); l.caja(0, 127, 64, 1, so, 0);
		return l;
	},
	teja() {
		const l = new Lienzo(32, 32, [206, 104, 66]), z = new Azar(44);
		for (let y = 0; y < 32; y += 8) for (let x = 0; x < 32; x += 8) { const k = z.entre(0.86, 1.12); for (let q = 0; q < 8; q++) l.luz(x + q, y, 1, 8, k * [0.62, 0.86, 1.06, 1.2, 1.16, 1.02, 0.86, 0.66][q]); l.luz(x, y, 8, 1, 0.6); l.luz(x + 2, y + 1, 4, 1, 1.18); }
		return l;
	},
	tela() {
		const l = new Lienzo(32, 32, gris(238));
		for (let x = 0; x < 32; x++) if (x % 8 > 3) l.caja(x, 0, 1, 32, [252, 244, 226], 0);
		for (let y = 0; y < 32; y += 16) l.luz(0, y, 32, 1, 0.86);
		return l;
	},
	piedra() {
		const l = new Lienzo(64, 64, [92, 96, 84]), z = new Azar(45);
		for (let y = 0; y < 64; y += 16) for (let x = 0; x < 64; x += 21) { const k = z.entre(0.86, 1.1), o = (y / 16) % 2 ? 10 : 0, w = x === 42 ? 21 : 20; l.caja(x + o, y + 1, w, 14, [184 * k, 180 * k, 160 * k]); l.luz(x + o, y + 14, w, 1, 1.12); l.luz(x + o, y + 1, w, 1, 0.82); l.luz(x + o + w - 1, y + 1, 1, 14, 0.86); }
		for (let i = 0; i < 900; i++) l.luz(z.entero(64), z.entero(64), 1, 1, z.entre(0.9, 1.08));
		// Musgo en las juntas.
		for (let i = 0; i < 26; i++) { const x = z.entero(64), y = z.entero(4) * 16, n = 2 + z.entero(6); for (let q = 0; q < n; q++) for (let k = 0; k < 1 + z.entero(4); k++) l.px(x + q, y - 1 - k + 64 & 63, k ? [98, 132, 62] : [124, 160, 74]); }
		return l;
	},
	tronco() {
		const l = new Lienzo(32, 32, [140, 102, 72]), z = new Azar(46);
		for (let x = 0; x < 32; x++) { const k = [1.12, 1, 0.8, 0.62, 0.9, 1.06, 0.94, 0.72][(x + (x >> 3)) % 8]; for (let y = 0; y < 32; y++) l.luz(x + (y % 16 > 9 ? 1 : 0), y, 1, 1, k); }
		for (let i = 0; i < 26; i++) l.luz(z.entero(32), z.entero(32), 1, 2 + z.entero(4), z.entre(0.78, 1.16));
		for (let i = 0; i < 9; i++) l.caja(z.entero(32), z.entero(30), 2, 1, [104, 134, 66]);
		return l;
	},
	rio() {
		const l = new Lienzo(64, 64, [52, 132, 128]), z = new Azar(47);
		manchas(l, z, 12, 7, 0.9);
		for (let i = 0; i < 46; i++) { const x = z.entero(64), y = z.entero(64), n = 3 + z.entero(8); l.caja(x, y, n, 1, i % 5 ? [92, 172, 160] : [196, 236, 222]); if (y > 0) l.luz(x + 1, y - 1, n, 1, 0.84); }
		return l;
	},
	hoja() {
		const l = new Lienzo(64, 64, [38, 74, 40]), z = new Azar(48);
		for (let i = 0; i < 230; i++) { const x = z.entero(64), y = z.entero(64), k = 0.55 + (i / 230) * 0.6, c: RGB = z.n() < 0.18 ? [150 * k, 176 * k, 62 * k] : [70 * k, 142 * k, 62 * k]; for (const [a, b] of [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2], [2, 2]]) l.px(x + a, (y + b) & 63, c); l.px(x + 1, (y + 2) & 63, [c[0] * 1.25, c[1] * 1.2, c[2] * 1.1]); }
		return l;
	},
	penca() {
		const l = new Lienzo(32, 32, [196, 160, 96]), z = new Azar(49);
		for (let y = 0; y < 32; y += 8) { l.luz(0, y, 32, 2, 0.6); l.luz(0, y + 7, 32, 1, 1.14); }
		for (let i = 0; i < 90; i++) l.luz(z.entero(32), z.entero(4) * 8 + 1, 1, 3 + z.entero(5), z.entre(0.7, 1.22));
		return l;
	},
	liso() {
		const l = new Lienzo(16, 16, gris(224)), z = new Azar(2);
		for (let i = 0; i < 40; i++) l.luz(z.entero(16), z.entero(16), 1, 1, z.entre(0.95, 1.05));
		return l;
	},
	// El diablo rojo: cada bus de estos era un cuadro rodante. Este es el nuestro.
	busLado() {
		const R: RGB = [206, 40, 34], l = new Lienzo(256, 64, R), z = new Azar(31);
		const am: RGB = [255, 204, 46], na: RGB = [255, 128, 30], tu: RGB = [38, 190, 190], az: RGB = [32, 46, 110], bl: RGB = [255, 246, 226], ro: RGB = [255, 92, 140], ne: RGB = [26, 22, 34];
		l.luz(0, 0, 256, 8, 0.72);
		// Llamas que nacen adelante (la trompa queda a la derecha).
		for (let x = 0; x < 256; x++) {
			const u = 1 - x / 256, on = Math.sin(x * 0.21) * 4 + Math.sin(x * 0.093 + 1) * 5 + Math.sin(x * 0.47) * 1.6, h = Math.max(0, 25 - u * 26 + on);
			for (let y = 0; y < h; y++) l.px(x, 8 + y, y < h * 0.45 ? am : y < h * 0.78 ? na : [232, 70, 30]);
		}
		// Franjas y rombos.
		l.caja(0, 33, 256, 2, am); l.caja(0, 35, 256, 1, az); l.caja(0, 57, 256, 7, az); l.caja(0, 57, 256, 1, am); l.caja(0, 63, 256, 1, [70, 90, 180]);
		for (let x = 4; x < 256; x += 12) { l.sello(x, 58, ['  a  ', ' aba ', '  a  '], { a: am, b: ro }); }
		// Ventanas con gente adentro no: vidrio con reflejo del atardecer.
		for (let i = 0; i < 8; i++) {
			const x = 6 + i * 31;
			l.caja(x, 37, 27, 19, ne); l.caja(x + 1, 38, 25, 17, [58, 74, 118]);
			for (let y = 0; y < 17; y++) l.caja(x + 1, 38 + y, 25, 1, [58 + y * 7, 74 + y * 5, 118 + y * 2]);
			for (let k = 0; k < 9; k++) { l.px(x + 5 + k, 42 + k, [220, 190, 180]); l.px(x + 6 + k, 42 + k, [220, 190, 180]); }
			l.caja(x, 46, 27, 1, ne);
			// Cortinita con flecos.
			for (let k = 0; k < 25; k++) l.caja(x + 1 + k, 53 - (k % 4 === 1 ? 1 : 0), 1, 3, k % 8 < 4 ? ro : am);
		}
		l.texto(16, 15, 'PUMZAKA', ne, 3); l.texto(15, 16, 'PUMZAKA', bl, 3);
		// Estrella y sol pintados a mano.
		l.sello(166, 12, ['     a     ', '    aba    ', '    aba    ', 'aaaabbbaaaa', ' abbbbbbba ', '  abbbbba  ', '  abbabba  ', ' abba abba ', ' aa     aa '], { a: ne, b: bl });
		for (let i = 0; i < 24; i++) { const x = z.entero(256), y = 9 + z.entero(20); l.px(x, y, bl); }
		l.caja(0, 6, 256, 2, tu); l.caja(0, 8, 256, 1, ne);
		// Huecos de las ruedas.
		for (const cx of [44, 206]) for (let y = 0; y < 17; y++) for (let x = -19; x <= 19; x++) { const r = Math.hypot(x, y * 1.15); if (r < 19) l.px(cx + x, y, r > 17 ? am : ne); }
		return l;
	},
	busFrente() {
		const l = new Lienzo(64, 64, [206, 40, 34]), am: RGB = [255, 204, 46], ne: RGB = [26, 22, 34], cr: RGB = [214, 220, 230];
		l.caja(12, 14, 40, 34, ne); for (let y = 16; y < 46; y += 4) { l.caja(14, y, 36, 2, cr); l.luz(14, y, 36, 1, 0.7); }
		for (const x of [2, 52]) { l.caja(x, 26, 10, 14, am); l.caja(x + 1, 28, 8, 10, [255, 250, 214]); }
		l.caja(0, 0, 64, 10, cr); l.luz(0, 0, 64, 4, 0.7); l.caja(18, 2, 28, 7, am); l.texto(21, 3, 'NINI', ne);
		l.caja(0, 54, 64, 3, am);
		return l;
	},
	busCola() {
		const l = new Lienzo(64, 64, [32, 46, 110]), am: RGB = [255, 204, 46], ro: RGB = [255, 92, 140], tu: RGB = [38, 190, 190], ne: RGB = [26, 22, 34], bl: RGB = [255, 246, 226];
		l.caja(4, 6, 56, 52, [206, 40, 34]);
		for (let a = 0; a < 64; a++) for (let r = 11; r < 24; r++) if (a % 8 < 4) l.px(32 + Math.cos(a / 10.186) * r, 34 + Math.sin(a / 10.186) * r, am);
		for (let y = -11; y <= 11; y++) for (let x = -11; x <= 11; x++) if (x * x + y * y < 118) l.px(32 + x, 34 + y, x * x + y * y > 88 ? ne : am);
		l.caja(26, 36, 3, 4, ne); l.caja(36, 36, 3, 4, ne); l.caja(27, 29, 11, 2, ne); l.px(26, 31, ne); l.px(38, 31, ne);
		l.texto(12, 9, 'PUM ZAKA'.slice(0, 7), bl); l.caja(0, 0, 64, 5, tu); for (const x of [2, 54]) l.caja(x, 14, 8, 6, ro);
		return l;
	},
	busVidrio() {
		const l = new Lienzo(64, 64, [206, 40, 34]), am: RGB = [255, 204, 46], ne: RGB = [26, 22, 34], az: RGB = [32, 46, 110];
		l.caja(0, 56, 64, 8, az); l.caja(0, 55, 64, 1, am); l.texto(9, 57, 'CANAL', [255, 250, 200], 1); l.texto(42, 57, '507', am, 1);
		for (const x of [4, 34]) { l.caja(x, 31, 26, 22, ne); for (let y = 0; y < 20; y++) l.caja(x + 1, 32 + y, 24, 1, [64 + y * 7, 84 + y * 5, 130 + y * 2]); for (let k = 0; k < 11; k++) l.caja(x + 5 + k, 36 + k, 2, 1, [236, 206, 190]); }
		for (let k = 0; k < 56; k++) l.caja(4 + k, 50 - (k % 6 < 3 ? 1 : 0), 1, 3, k % 12 < 6 ? [255, 92, 140] : am);
		return l;
	},
	busTrompa() {
		const l = new Lienzo(64, 64, [206, 40, 34]), am: RGB = [255, 204, 46], na: RGB = [255, 128, 30], ne: RGB = [26, 22, 34];
		for (let x = 0; x < 64; x++) { const h = 26 + Math.sin(x * 0.4) * 7 + Math.sin(x * 0.17) * 6; l.caja(x, 0, 1, Math.max(0, h), na); l.caja(x, 0, 1, Math.max(0, h - 10), am); }
		for (let k = 0; k < 4; k++) l.caja(14 + k * 10, 40, 5, 12, ne);
		l.caja(0, 58, 64, 3, am); l.luz(0, 0, 64, 3, 0.7);
		return l;
	},
	busTecho() {
		const l = new Lienzo(128, 32, [232, 226, 214]), z = new Azar(17);
		for (let x = 0; x < 128; x += 16) { l.luz(x, 0, 1, 32, 0.78); l.luz(x + 1, 0, 1, 32, 1.06); }
		l.caja(0, 0, 128, 3, [206, 40, 34]); l.caja(0, 29, 128, 3, [206, 40, 34]); l.caja(0, 3, 128, 1, [255, 204, 46]); l.caja(0, 28, 128, 1, [255, 204, 46]);
		for (const x of [30, 86]) { l.caja(x, 11, 14, 10, [168, 164, 158]); l.luz(x, 11, 14, 1, 0.7); l.luz(x, 20, 14, 1, 1.15); }
		manchas(l, z, 8, 3, 0.94);
		return l;
	}
} as const;

export type NombreTextura = keyof typeof PINTAR;
export const PINTADAS = Object.keys(PINTAR) as NombreTextura[];
export const pintar = (n: NombreTextura): Lienzo => PINTAR[n]();

/** Letreros y manchas que se pegan sobre las caras. */
export function calcomanias(): { l: Lienzo; donde: Record<string, [number, number, number, number]> } {
	const l = new Lienzo(128, 128, [255, 255, 255], 0), bl: RGB = [255, 250, 238], donde: Record<string, [number, number, number, number]> = {};
	const pon = (n: string, x: number, y: number, w: number, h: number) => { donde[n] = [x, y, w, h]; };
	l.texto(1, 1, 'PUMZAKA', bl, 2); pon('pumzaka', 0, 0, 86, 13);
	l.texto(1, 15, 'NINI LINES', bl); pon('nini', 0, 14, 62, 8);
	l.texto(65, 15, 'KLARI 20', bl); pon('klari', 64, 14, 50, 8);
	l.texto(1, 24, 'CANAL-507', bl); pon('canal', 0, 23, 56, 8);
	l.texto(59, 24, 'NDV 202 1', bl); pon('serie', 58, 23, 56, 8);
	// Logo: una explosión con cara.
	l.sello(90, 0, ['   a    a   ', ' a  a  a  a ', '  aaaaaaaa  ', 'a aabaabaa a', ' aaabaabaaa ', '  aaaaaaaa  ', 'a abaaaaba a', ' aaabbbbaaa ', '  aaaaaaaa  ', ' a  a  a  a ', '   a    a   '], { a: bl }, 255);
	pon('logo', 90, 0, 12, 11);
	// Franja de peligro, flecha y número.
	for (let y = 0; y < 8; y++) for (let x = 0; x < 64; x++) l.px(x, 34 + y, (x + y) % 16 < 8 ? [250, 200, 50] : [34, 32, 40]);
	pon('peligro', 0, 34, 64, 8);
	for (let k = 0; k < 3; k++) for (let i = 0; i < 7; i++) for (const s of [-1, 1]) l.caja(74 + s * i - (s < 0 ? 0 : 1), 36 + k * 7 + 7 - i, 2, 3, bl);
	pon('flechas', 66, 34, 16, 26);
	l.caja(86, 34, 16, 26, [240, 196, 60]); pon('raya', 86, 34, 16, 26);
	return { l, donde };
}
