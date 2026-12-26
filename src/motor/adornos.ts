// Lo que se ve y no choca en cada mapa: adornos cerca y paisaje lejos.
import type { DatosMapa } from '../nucleo/mapa';
import { PILAS } from '../nucleo/mapas/chatarra';
import { MATAS } from '../nucleo/mapas/isla';
import { ARBOLES } from '../nucleo/mapas/selva';
import { Forma } from './forma';
import { detalles, lejania } from './modelos';

function azar(s: number) { return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
/** Lo mismo aquí y al otro lado, girado media vuelta. */
const par = (f: Forma, g: () => void) => { g(); f.en(0, 0, 0, 0, Math.PI, 0, g); };
function resorte(f: Forma, x: number, z: number) { f.en(x, 0, z, 0, Math.PI / 4, 0, () => f.luce(0.8, () => f.torno([[0.86, 0.302], [0.9, 0.34], [0.8, 0.345], [0.62, 0.32], [0, 0.318]], [0xffffff, 0xff5c8c, 0x2fd0c8, 0xffe05a], 4))); }

function palma(f: Forma, x: number, y: number, z: number, z0: () => number, e = 1) {
	for (let k = 0; k < 9; k++) f.en(x, y, z, 0, (k / 9) * Math.PI * 2 + z0() * 0.4, 0, () => {
		let a = 0.55 - z0() * 0.3, px = 0, py = 0;
		for (let q = 0; q < 5; q++) { const l = 0.62 * e, mx = px + Math.cos(a) * l * 0.5, my = py + Math.sin(a) * l * 0.5; f.en(mx, my, 0, 0, 0, a, () => { for (const s of [-1, 1]) f.en(0, 0, s * 0.2 * e, s * 0.5, 0, 0, () => f.tabla(0, 0, 0, l * 1.08, 0.03, (0.46 - q * 0.05) * e, q % 2 ? 0x4f9a3f : 0x5fae48)); }); px += Math.cos(a) * l; py += Math.sin(a) * l; a -= 0.42; }
	});
	for (let k = 0; k < 4; k++) f.bola(x + Math.cos(k * 1.6) * 0.24 * e, y - 0.12, z + Math.sin(k * 1.6) * 0.24 * e, 0.14 * e, 0x7a5a34, 1, 1, 8);
}

function casco(m: DatosMapa): Forma {
	const f = new Forma(), z = azar(7), HIERRO = 0x2f4a48, TEJA = 0xc4623e;
	// Balcones en cada fachada y alero de teja.
	for (const b of m.bloques) if (b.mat === 'casa') {
		const ns = b.x1 - b.x0 > 0 && (Math.abs(b.z1 + 22) < 0.01 || Math.abs(b.z0 - 22) < 0.01), largo = ns ? b.x1 - b.x0 : b.z1 - b.z0, n = Math.max(1, Math.round(largo / 4)), u = largo / n;
		const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
		const g = ns ? (cz < 0 ? 0 : Math.PI) : cx < 0 ? Math.PI / 2 : -Math.PI / 2, ox = ns ? cx : cx < 0 ? -28 : 28, oz = ns ? (cz < 0 ? -22 : 22) : cz, h = b.y1;
		f.en(ox, 0, oz, 0, g, 0, () => {
			f.en(0, h + 0.05, 0.05, 0.5, 0, 0, () => f.caja(0, 0, 0, largo, 0.14, 1, TEJA, 0.03));
			for (let k = 0; k < n; k++) {
				const x = -largo / 2 + (k + 0.4844) * u, y = h * 0.493;
				if (Math.abs(x) > largo / 2 - 1) continue;
				f.caja(x, y, 0.34, u * 0.84, 0.12, 0.68, 0xf6ead2, 0.03);
				for (const s of [-1, 1]) f.caja(x + s * u * 0.34, y - 0.2, 0.2, 0.12, 0.3, 0.36, 0xe2cfb0, 0.03);
				f.tabla(x, y + 0.82, 0.64, u * 0.84, 0.06, 0.06, HIERRO);
				for (let q = 0; q <= 9; q++) f.tabla(x - u * 0.41 + (q / 9) * u * 0.82, y + 0.44, 0.64, 0.035, 0.76, 0.035, HIERRO);
				if (z() < 0.6) { const w = x + (z() - 0.5) * u * 0.5; for (let q = 0; q < 4; q++) f.bola(w + (z() - 0.5) * 0.8, y + 0.26 + z() * 0.2, 0.72, 0.16 + z() * 0.07, q % 3 ? 0x4f9a4a : [0xff5c8c, 0xffd23f, 0xff7a3c][k % 3], 1, 1, 6); }
			}
		});
	}
	par(f, () => {
		// Marcos y contraventanas de la casa de adentro.
		const verde = 0x2a6e62, marfil = 0xf8eed6;
		const hueco = (x: number, y0: number, y1: number, cz: number, s: number, w: number, hojas = true) => {
			for (const q of [-1, 1]) { f.caja(x + q * (w / 2 + 0.07), (y0 + y1) / 2, cz + s * 0.17, 0.14, y1 - y0 + 0.14, 0.06, marfil, 0.01); if (hojas) f.en(x + q * (w / 2 + 0.14), (y0 + y1) / 2, cz + s * 0.2, 0, q * s * 0.25, 0, () => { f.caja(q * w * 0.22, 0, 0, w * 0.44, y1 - y0, 0.05, verde, 0.01); for (let k = 0; k < 6; k++) f.tabla(q * w * 0.22, -((y1 - y0) / 2) + ((k + 0.5) / 6) * (y1 - y0), s * 0.03, w * 0.36, 0.04, 0.03, 0x3c8a7c); }); }
			f.caja(x, y1 + 0.09, cz + s * 0.19, w + 0.4, 0.16, 0.12, marfil, 0.02);
		};
		hueco(-16.5, 1.1, 2.3, -5, 1, 2.2); hueco(-11.5, 0, 2.4, -5, 1, 2.2, false); hueco(-17.6, 3.2, 5.4, -5, 1, 1.6); hueco(-12.6, 3.2, 5.4, -5, 1, 1.6);
		hueco(-16.4, 4.2, 5.3, -14, -1, 2); hueco(-10.6, 0, 2.4, -14, -1, 2, false);
		f.caja(-14.5, 3.1, -4.94, 11.2, 0.22, 0.1, marfil, 0.03);
		f.caja(-14.5, 3.1, -14.04, 11.2, 0.22, 0.1, marfil, 0.03);
		// Banderines de lado a lado de la plaza.
		const cinta = (a: number[], b: number[], n: number) => { for (let k = 0; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.9, w = a[2] + (b[2] - a[2]) * t; f.en(x, y, w, 0, -Math.atan2(b[2] - a[2], b[0] - a[0]), 0, () => { f.tabla(0, 0, 0, Math.hypot(b[0] - a[0], b[2] - a[2]) / n + 0.03, 0.03, 0.03, 0xf6ead2); if (k && k < n) f.en(0, -0.24, 0, Math.PI, 0, 0, () => f.tabla(0, 0, 0, 0.36, 0.44, 0.02, [0xff5c8c, 0xffd23f, 0x2fd0c8, 0xff7a3c, 0x7a4bb0][k % 5], 0.06)); }); } };
		cinta([-10.8, 5.7, -4.6], [-3.4, 4.6, -3.4], 14);
		cinta([-9, 5.8, -6], [16, 6.1, -22], 40);
		cinta([-20, 5.8, -9], [-28, 5.6, -9], 14);
		cinta([-8.6, 5.8, -4.8], [-28, 6, 13], 42);
		// Palmas, faroles y el agua de la fuente.
		palma(f, -22, 6, 12.6, z, 1.25); palma(f, 11.6, 6, -18.6, z, 1.25);
		f.luce(0.35, () => { f.en(17.6, 0.62, -4.2, 0, Math.PI / 4, 0, () => f.torno([[2.24, 0.16], [0, 0.17]], 0x6fd8e0, 4)); });
		f.en(17.6, 2.2, -4.2, 0, 0, 0, () => f.torno([[0.3, 0], [0.42, 0.1], [1.0, 0.26], [1.06, 0.36], [0.94, 0.36], [0.2, 0.24], [0.16, 0.6], [0.28, 0.72], [0, 0.9]], 0xf4ead8, 14));
		for (const [x, w] of [[-27.4, 1.4], [-8, -20.8], [21.2, -20.6]]) { f.caja(x, 1.7, w, 0.12, 3.4, 0.12, HIERRO, 0.03); f.caja(x, 0.16, w, 0.34, 0.32, 0.34, HIERRO, 0.06); f.luce(0.7, () => f.caja(x, 3.62, w, 0.3, 0.42, 0.3, 0xffe8b8, 0.04, [1.2, 1.2])); f.caja(x, 3.9, w, 0.5, 0.12, 0.5, HIERRO, 0.04, [0.4, 0.4]); }
		// Frutas del mercadito.
		for (const [cx, cz] of [[17.2, -11.7], [23.4, -13.3]]) for (let k = 0; k < 22; k++) f.bola(cx - 1.3 + (k % 11) * 0.26, 1.08, cz - 0.16 + Math.floor(k / 11) * 0.3, 0.12, [0xff8a2a, 0x7cc043, 0xffd23f, 0xe0473c][Math.floor((k % 11) / 3)], 1, 1, 7);
		resorte(f, 9.4, 1.4);
	});
	f.torno([[0.14, 4.98], [0.1, 5.4], [0.2, 5.55], [0, 5.9]], 0xf2c14a, 10);
	return f;
}
function cascoLejos(): Forma {
	const f = new Forma(), z = azar(29);
	// La catedral, asomada detrás de las casas.
	const torre = (x: number, y: number, h: number) => f.en(x, 0, y, 0, 0, 0, () => {
		f.caja(0, h / 2, 0, 6, h, 6, 0xf2e6cc, 0.2); f.caja(0, h - 7, 0, 6.6, 0.7, 6.6, 0xe0cfae, 0.1); f.caja(0, h, 0, 6.8, 0.8, 6.8, 0xe0cfae, 0.1);
		for (const [a, b] of [[0, 3.04], [0, -3.04], [3.04, 0], [-3.04, 0]]) f.caja(a, h - 3.4, b, a ? 0.1 : 2.2, 4, b ? 0.1 : 2.2, 0x4a4456, 0.02);
		f.en(0, h + 0.4, 0, 0, 0, 0, () => f.torno([[3, 0], [2.9, 1.2], [2.2, 2.6], [1.1, 3.6], [0.4, 4], [0.3, 5], [0, 5.2]], 0xe9e4da, 8)); f.caja(0, h + 6.4, 0, 0.2, 2, 0.2, 0xd8b04a, 0.02); f.caja(0, h + 6.7, 0, 1, 0.2, 0.2, 0xd8b04a, 0.02);
	});
	torre(-9, -40, 22); torre(9, -40, 22);
	f.caja(0, 8, -42, 13, 16, 6, 0xa89a86, 0.2); f.caja(0, 16.4, -42, 9, 3, 6, 0xa89a86, 0.2, [0.3, 1]);
	// Techos de más casas.
	const T = [0xf0a08c, 0x9fd6bc, 0x8fc2e0, 0xf6cf74, 0xf7ead0, 0xc9b0dc];
	for (let k = 0; k < 26; k++) { const x = -46 + (k % 13) * 7.6 + z() * 2, s = k < 13 ? -1 : 1, y = s * (34 + z() * 5), h = 7 + z() * 4; if (s < 0 && Math.abs(x) < 15) continue; f.caja(x, h / 2, y, 7, h, 7, T[k % 6], 0.05); f.caja(x, h + 0.9, y, 7.6, 1.8, 7.6, 0xc4623e, 0.05, [1, 0.1]); }
	// El cerro y la ciudad nueva al otro lado del agua.
	for (const [x, y, r, a] of [[-150, -190, 90, 0.5], [-60, -240, 70, 0.34], [190, 160, 80, 0.36], [120, 220, 60, 0.3]]) f.bola(x, -4, y, r, 0x4f8a5c, a, 1, 16);
	for (let k = 0; k < 90; k++) { const s = k % 2 ? 1 : -1, a = s * (Math.PI / 2 + (z() - 0.5) * 1.1), r = 260 + z() * 70, h = 16 + z() ** 2 * 86, w = 7 + z() * 9; f.caja(Math.sin(a) * r, h / 2 - 2, Math.cos(a) * r, w, h, w, [0xa8c4d8, 0xc2d4e0, 0x8fb2cc, 0xd8dfe4][k % 4], 0.4, z() < 0.3 ? [0.5, 0.5] : [1, 1]); }
	for (const [x, y, r] of [[-62, 5, 0.3], [-84, 16, 1.1], [66, -6, 0.5], [92, -14, 1.9]]) f.en(x, -1.5, y, 0, r, 0, () => { f.caja(0, 0.6, 0, 7, 1.4, 2.4, 0xf8f4ea, 0.3, [1.1, 1.2]); f.caja(0, 5, 0, 0.14, 8, 0.14, 0x8a6a4a, 0.02); f.caja(1.4, 4.8, 0, 2.6, 6.4, 0.08, 0xfffaf0, 0.02, [0.06, 1], 0); });
	return f;
}

function copa(f: Forma, x: number, y: number, w: number, r: number, z: () => number, n = 9) {
	const V = [0x2f6b34, 0x3c8040, 0x4c9446, 0x6aa84a];
	for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + z(), d = k ? r * (0.35 + z() * 0.5) : 0; f.bola(x + Math.cos(a) * d, y + (z() - 0.4) * r * 0.35 + (k ? 0 : r * 0.35), w + Math.sin(a) * d, r * (0.42 + z() * 0.22), V[Math.floor(z() * 4)], 0.55, 1, 8); }
}
function helecho(f: Forma, x: number, y: number, w: number, e: number, z: () => number, c = 0x4c9a44) {
	const n = 7;
	for (let k = 0; k < n; k++) f.en(x, y, w, 0, (k / n) * Math.PI * 2 + z(), 0, () => { let a = 1.15, px = 0, py = 0; for (let q = 0; q < 3; q++) { const l = 0.3 * e; f.en(px + Math.cos(a) * l * 0.5, py + Math.sin(a) * l * 0.5, 0, 0, 0, a, () => f.tabla(0, 0, 0, l * 1.1, 0.02, (0.2 - q * 0.045) * e, q === 2 ? 0x74b84e : c)); px += Math.cos(a) * l; py += Math.sin(a) * l; a -= 0.72; } });
}
function selva(_m: DatosMapa): Forma {
	const f = new Forma(), z = azar(17);
	par(f, () => {
		for (const [x, w, l] of ARBOLES) {
			copa(f, x, 10.4, w, 5.2, z, 11);
			for (let k = 0; k < 6; k++) f.en(x, 0, w, 0, (k / 6) * Math.PI * 2 + 0.4, 0, () => f.en(l * 0.62, 0.35, 0, 0, 0, -0.7, () => f.caja(0, 0, 0, 1.3, 0.4, 0.34, 0x8a6448, 0.1, [0.6, 0.5])));
			// Lianas.
			for (let k = 0; k < 5; k++) { const a = z() * 6.28, d = 1.4 + z() * 2.4, h = 2 + z() * 3.6; f.tabla(x + Math.cos(a) * d, 9.8 - h / 2, w + Math.sin(a) * d, 0.05, h, 0.05, 0x5a7a3a); for (let q = 0; q < 4; q++) f.bola(x + Math.cos(a) * d, 9.6 - (q / 4) * h, w + Math.sin(a) * d, 0.13, 0x5fa04a, 0.6, 1, 5); }
		}
		// Helechos y flores al pie de todo lo que estorba.
		for (const [x, w, e] of [[-24.6, 0.3, 1.2], [-14.6, 2.9, 1], [-13.9, -5.4, 1.1], [-6, 13.6, 1], [-9.2, 3.2, 0.9], [-29.2, -12, 1.5], [-29.2, 16, 1.4], [-29.3, 9.6, 1.3], [-6.2, -18.4, 1], [-11, -21.2, 1.4], [-21, -21.3, 1.4], [-8.8, -8.6, 0.9], [-15.2, 19.8, 1.2], [-25.6, -20.9, 1.3], [-26.6, -19, 1.2], [-13.6, -16.4, 1.1], [-13.4, -9.6, 1], [-26.6, 17.4, 1.2], [-16.4, 8.4, 1]]) helecho(f, x, 0, w, e, z);
		for (const [x, w] of [[-29.2, -8.6], [-15.4, -21.3], [-28.8, 18], [-8.6, -4.4], [-12.6, 14.4], [-24, -3.4]]) for (let k = 0; k < 4; k++) f.en(x + z() * 0.6, 0, w + z() * 0.6, 0, z() * 6, 0, () => { f.caja(0, 0.6, 0, 0.05, 1.2, 0.05, 0x5fa04a, 0.01); for (let q = 0; q < 4; q++) f.en(0, 0.86 + q * 0.17, 0, 0, 0, q % 2 ? 0.8 : -0.8, () => f.caja(0, 0.12, 0, 0.09, 0.3, 0.07, q === 3 ? 0xffc83a : 0xff4a3a, 0.02, [0.2, 0.4])); });
		// Hojas anchas sobre el agua y espuma en la cascada.
		for (const [x, w] of [[2.6, -9], [3.2, -8], [-2.2, 9.6], [1, 15.6], [3.4, 4.4]]) f.en(x, -0.68, w, 0, z() * 6, 0, () => f.torno([[0.42, 0], [0.4, 0.03], [0, 0.015]], 0x6cb04e, 9));
		f.luce(0.25, () => { for (let k = 0; k < 16; k++) f.bola(-4.6 + (k / 15) * 9.2, -0.62, -21.7 + z() * 0.5, 0.34 + z() * 0.22, 0xf0fff8, 0.7, 1, 8); });
		// Enredaderas por las paredes y las ruinas.
		for (let k = 0; k < 18; k++) { const w = -21 + k * 2.4, h = 1.2 + z() * 3; for (let q = 0; q < 4; q++) f.bola(-29.95, 6 - (q / 4) * h, w + (z() - 0.5) * 0.7, 0.3 + z() * 0.24, [0x3c8040, 0x56983f, 0x2f6b34][q % 3], 0.7, 1, 5); }
		for (const [x, w] of [[-24.6, -16], [-24.6, -13], [-20, -17.3], [-20, -10.1]]) for (let q = 0; q < 6; q++) f.bola(x + (z() - 0.5) * 0.5, 6.1 - q * 0.22, w + (z() - 0.5) * 1.6, 0.2 + z() * 0.12, q % 2 ? 0x56983f : 0x3c8040, 0.7, 1, 6);
		// Flecos del techo de penca.
		for (let k = 0; k < 26; k++) { for (const w of [8.2, 17.3]) f.tabla(-26.6 + k * 0.42, 5.1, w, 0.3, 0.34 + z() * 0.24, 0.05, k % 2 ? 0xb08a4a : 0xc89e58); if (k < 21) for (const x of [-26.8, -16.2]) f.tabla(x, 5.1, 8.5 + k * 0.42, 0.05, 0.34 + z() * 0.24, 0.3, k % 2 ? 0xb08a4a : 0xc89e58); }
		f.luce(0.9, () => { for (const [x, w] of [[-21.5, 9.6], [-21.5, 16]]) f.bola(x, 4.7, w, 0.13, 0xffd98a, 1, 1, 8); });
		resorte(f, -12.2, 0.4);
	});
	return f;
}
function selvaLejos(): Forma {
	const f = new Forma(), z = azar(53), V = [0x2c5f38, 0x356e3c, 0x427c42, 0x528a46];
	for (let k = 0; k < 84; k++) { const a = (k / 84) * Math.PI * 2, r = 40 + (k % 3) * 10 + z() * 5, x = Math.sin(a) * r * 1.15, y = Math.cos(a) * r * 0.9, h = 10 + (k % 3) * 4 + z() * 5; f.caja(x, h / 2, y, 1.2, h, 1.2, 0x6a5040, 0.05); for (let q = 0; q < 4; q++) f.bola(x + (z() - 0.5) * 6, h + (z() - 0.3) * 3, y + (z() - 0.5) * 6, 3 + z() * 2.4, V[Math.floor(z() * 4)], 0.62, 1, 8); }
	for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + 0.2, r = 190 + z() * 50; f.bola(Math.sin(a) * r, -20, Math.cos(a) * r, 60 + z() * 30, 0x4a7a5c, 0.9 + z() * 0.5, 1, 12); }
	f.caja(0, -3, 0, 700, 1, 700, 0x3c6a3a, 0.1);
	return f;
}

/** Llanta vieja tirada: en el piso, o parada si se le da `rx`. */
function llanta(f: Forma, x: number, y: number, z: number, rx = 0, ry = 0, r = 0.42, lados = 9) { f.en(x, y, z, rx, ry, 0, () => f.torno([[r * 0.55, 0.02], [r * 0.9, 0], [r, 0.07], [r, 0.2], [r * 0.9, 0.27], [r * 0.55, 0.25], [r * 0.55, 0.02]], 0x2b2831, lados)); }
function chatarra(_m: DatosMapa): Forma {
	const f = new Forma(), z = azar(29), CROMO = 0xc9ccd6, VIDRIO = 0x3a4a5a, NEG = 0x24212a;
	par(f, () => {
		// Los bloques de color se vuelven carros aplastados: ventanas, parrilla, faroles y llantas chatas.
		for (const [x0, w0, ax, n] of PILAS) for (let q = 0; q < n; q++) f.en(x0 + (q % 2 ? 0.12 : 0), q * 0.95, w0 + (q % 2 ? 0.1 : 0), 0, (ax ? Math.PI / 2 : 0) + (q % 2 ? Math.PI : 0), 0, () => {
			for (const s of [-1, 1]) {
				f.tabla(s * 1.0, 0.7, 0.1, 0.05, 0.24, 1.9, VIDRIO); f.tabla(s * 1.01, 0.7, 0.1, 0.06, 0.28, 0.08, NEG); f.tabla(s * 1.01, 0.42, -0.35, 0.05, 0.05, 0.22, CROMO);
				for (const c of [-1.45, 1.45]) f.en(s * 0.99, 0.26, c, 0, 0, s * (0.2 + z() * 0.3), () => { f.caja(0, 0, 0, 0.16, 0.44, 0.62, 0x2b2831, 0.08); f.tabla(s * 0.07, 0, 0, 0.05, 0.2, 0.28, CROMO); });
				f.luce(0.25, () => f.caja(s * 0.68, 0.55, -2.21, 0.3, 0.2, 0.06, 0xfff0c0, 0.04)); f.caja(s * 0.7, 0.55, 2.21, 0.3, 0.16, 0.05, 0xc83a2c, 0.02);
			}
			f.tabla(0, 0.52, -2.21, 0.86, 0.22, 0.05, NEG); for (let k = 0; k < 5; k++) f.tabla(-0.32 + k * 0.16, 0.52, -2.245, 0.04, 0.18, 0.02, CROMO);
			for (const c of [-1, 1]) f.en(0, 0.2, c * 2.24, 0, 0, (z() - 0.5) * 0.12, () => f.tabla(0, 0, 0, 1.9, 0.14, 0.12, CROMO));
			f.tabla(0, 0.72, 2.21, 1.4, 0.2, 0.04, VIDRIO); f.tabla(0, 0.76, -2.21, 1.5, 0.16, 0.04, VIDRIO);
			if (q === n - 1) { f.en(0.2, 0.97, -1.2, (z() - 0.5) * 0.2, (z() - 0.5) * 0.4, 0, () => f.tabla(0, 0, 0, 1.5, 0.05, 1.3, CROMO)); if (z() < 0.7) llanta(f, -0.3, 0.98, 0.9, 0, 0); }
		});
		// La fila que se salta desde la lanzadera, también son carros.
		for (const x of [-25.5, -22.7]) for (const s of [-1, 1]) { f.caja(x + s * 1.1, 0.86, 14.2, 0.05, 0.24, 2, VIDRIO, 0.02); for (const c of [-1.4, 1.4]) f.caja(x + s * 1.08, 0.3, 14.2 + c, 0.18, 0.5, 0.66, 0x2b2831, 0.08); f.luce(0.25, () => f.caja(x + s * 0.7, 0.62, 11.95 + (x > -24 ? 0.24 : 0), 0.3, 0.2, 0.06, 0xfff0c0, 0.04)); }
		// Muros de llantas en las esquinas y rumas sueltas.
		for (let k = 0; k < 7; k++) for (let q = 0; q < 3 + (k % 2); q++) llanta(f, -49.3 + k * 0.86, q * 0.27, -29.4 + (q % 2) * 0.06, 0, k, 0.44);
		for (let k = 0; k < 6; k++) for (let q = 0; q < 3 + (k % 2); q++) llanta(f, -49.4, q * 0.27, 28.9 - k * 0.86, 0, k, 0.44);
		for (const [x, w, n] of [[-34.9, -8.1, 3], [-9.6, -12.9, 2], [-21.4, 21.2, 2], [-5.4, 13.2, 3], [-1.2, 16.2, 2], [-30.6, 26.9, 3], [-15, -28.8, 4]]) for (let q = 0; q < n; q++) llanta(f, x + (z() - 0.5) * 0.12, q * 0.27, w + (z() - 0.5) * 0.12);
		for (const [x, w, g] of [[-35.3, 6.1, 0.3], [-19.8, -8.6, 1.4], [-11.9, 11.7, 0.8]]) llanta(f, x, 0.4, w, 1.35, g);
		// Tambores, letrero y banderines de la base.
		const tambor = (x: number, w: number, c: number) => f.en(x, 0, w, 0, 0, 0, () => f.torno([[0, 0], [0.3, 0], [0.3, 0.28], [0.32, 0.3], [0.3, 0.32], [0.3, 0.58], [0.32, 0.6], [0.3, 0.62], [0.3, 0.88], [0.27, 0.9], [0, 0.88]], c, 12));
		tambor(-35.4, -3.2, 0x2f8fb0); tambor(-35.2, -2.5, 0xd8412f); tambor(-46, -8.4, 0xf2b632); tambor(-17.3, -28.9, 0x2f8fb0); tambor(-8.2, -10.3, 0xf2b632);
		for (let k = 0; k < 8; k++) f.en(-35.52, 3.05, -6.4 + k * 1.83, 0, Math.PI / 2, 0, () => f.torno([[0.02, -0.02], [0.4, 0.0]], 0xffffff, 3));
		for (let k = 0; k <= 26; k++) { const t = k / 26, y = 4.6 - Math.sin(t * Math.PI) * 1.4; f.caja(-35.4 + t * 28.8, y + 1, -6.6 - t * 14, 0.42, 0.34, 0.03, [0xff5a44, 0xffd23f, 0x35c4e8, 0xffffff][k % 4], 0.01); }
		// Grúa con imán: el mástil sale de la torre y la bola cuelga sobre la arena.
		const GR = 0xf2a52c;
		for (const [x, w] of [[8.6, -24.2], [10.8, -24.2], [8.6, -22.4], [10.8, -22.4]]) f.caja(x, 8.4, w, 0.2, 8.4, 0.2, GR, 0.03);
		for (let k = 0; k < 5; k++) for (const w of [-24.2, -22.4]) f.en(9.7, 5.2 + k * 1.6, w, 0, 0, k % 2 ? 0.62 : -0.62, () => f.caja(0, 0, 0, 2.7, 0.12, 0.12, GR, 0.02));
		f.caja(9.7, 13, -23.3, 3, 0.9, 2.6, 0xe9e4d8, 0.1); f.caja(9.7, 13.1, -21.96, 1.8, 0.5, 0.06, 0x4f7a94, 0.02);
		f.caja(9.7, 14, -15.5, 0.5, 0.6, 21, GR, 0.05); f.caja(9.7, 14, -27.5, 1.4, 1.4, 2, 0x4a4754, 0.1);
		for (const s of [-0.12, 0.12]) f.tabla(9.7 + s, 11.7, -8, 0.04, 4.2, 0.04, NEG);
		f.en(9.7, 9, -8, 0, 0, 0, () => f.torno([[0, 0], [0.95, 0], [1, 0.12], [0.9, 0.5], [0.3, 0.72], [0, 0.72]], 0x3b3944, 16)); f.en(9.9, 8.35, -8.1, 0.2, 0.7, 0.15, () => { f.caja(0, 0, 0, 1.7, 0.6, 3.6, 0xd8412f, 0.08); f.caja(0, 0.3, 0.2, 1.4, 0.2, 1.6, VIDRIO, 0.04); });
		// Postes con reflectores.
		for (const [x, w] of [[-49.4, 0], [-20, -29.4], [-18, 29.4]]) { f.caja(x, 4.4, w, 0.22, 8.8, 0.22, 0x4a4754, 0.04); f.caja(x, 8.8, w, 1.8, 0.5, 0.4, 0x4a4754, 0.05); f.luce(1, () => { for (const s of [-0.5, 0.5]) f.bola(x + s, 8.8, w + (w < 0 ? 0.2 : w > 0 ? -0.2 : 0), 0.2, 0xfff0c0, 1, 1, 8); }); }
		resorte(f, -47.4, 23.6);
	});
	return f;
}
function chatarraLejos(): Forma {
	const f = new Forma(), z = azar(83), TN = [0xb8553f, 0xc98a3c, 0x4b7f8a, 0x57679a, 0xa85a78, 0x6a8a54, 0x9a9488];
	f.caja(0, -1.6, 0, 700, 1, 700, 0x9a7a54, 0.1);
	// Lomas de chatarra alrededor, y detrás los cerros.
	for (let k = 0; k < 54; k++) { const a = (k / 54) * Math.PI * 2, r = 74 + (k % 3) * 13 + z() * 8, x = Math.sin(a) * r * 1.12, w = Math.cos(a) * r * 0.86, n = 3 + Math.floor(z() * 4); for (let q = 0; q < n; q++) f.en(x + (z() - 0.5) * 3, 0.6 + q * 1.7, w + (z() - 0.5) * 3, (z() - 0.5) * 0.2, z() * 3, (z() - 0.5) * 0.2, () => f.caja(0, 0, 0, 5.6 - q * 0.4, 1.7, 3 - q * 0.2, TN[Math.floor(z() * 7)], 0.25, [0.9, 0.85])); }
	for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2 + 0.15, r = 200 + z() * 60; f.bola(Math.sin(a) * r, -16, Math.cos(a) * r, 46 + z() * 34, [0x6d8a5a, 0x7f9460, 0x5e7f5c][k % 3], 0.7 + z() * 0.5, 1, 12); }
	// Dos grúas y un tanque de agua.
	for (const [x, w, g] of [[-80, -62, 0.6], [86, 40, 2.4]]) f.en(x, 0, w, 0, g, 0, () => { f.caja(0, 14, 0, 1.6, 28, 1.6, 0xe2633a, 0.1); f.caja(0, 28, 10, 1.4, 1.6, 34, 0xf2c14a, 0.1); f.caja(0, 28, -8, 2.6, 2.6, 3, 0x4a4754, 0.2); f.caja(0, 21, 24, 0.14, 13, 0.14, 0x24212a, 0.02); });
	f.en(62, 0, -74, 0, 0, 0, () => { for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) f.caja(a, 9, b, 0.6, 18, 0.6, 0x7a7684, 0.05); f.torno([[0, 17], [5, 17], [5.2, 18], [5.2, 24], [0, 28]], 0xd9e2e6, 16); f.torno([[5.25, 19.5], [5.25, 21.5]], 0xff5a44, 16); });
	return f;
}

/** Un pedazo de los adornos de un mapa grande: se arma cuando alguien se acerca. */
export interface Pedazo { x: number; z: number; r: number; arma: () => Forma }
const LADO = 40;
/** La isla se viste por cuadros de cuarenta metros. Todo sale de los mismos bloques, así que nada queda flotando. */
function islaPedazos(m: DatosMapa): Pedazo[] {
	const l: Pedazo[] = [];
	for (let i = 0; i < 6; i++) for (let k = 0; k < 5; k++) {
		const x0 = -120 + i * LADO, z0 = -100 + k * LADO;
		l.push({ x: x0 + LADO / 2, z: z0 + LADO / 2, r: LADO * 0.75, arma: () => islaPedazo(m, (x, z) => x >= x0 && x < x0 + LADO && z >= z0 && z < z0 + LADO, i * 31 + k * 7 + 3) });
	}
	return l;
}
function islaPedazo(m: DatosMapa, aqui: (x: number, z: number) => boolean, semilla: number): Forma {
	const f = new Forma(), z = azar(semilla * 7919), V = [0x3f8a3c, 0x4f9c42, 0x68ad4c, 0x7fbd58], marfil = 0xf8eed6;
	for (const [x, w] of MATAS.arbol) if (aqui(x, w)) {
		const r = 2.5 + z() * 0.9;
		for (let k = 0; k < 6; k++) { const a = (k / 5) * Math.PI * 2 + z(), d = k ? r * (0.4 + z() * 0.25) : 0; f.bola(x + Math.cos(a) * d, 6.2 + (k ? (z() - 0.4) * 1.1 : 1), w + Math.sin(a) * d, r * (0.5 + z() * 0.16), V[Math.floor(z() * 4)], 0.72, 1, 7); }
		for (let k = 0; k < 4; k++) f.en(x, 0, w, 0, (k / 4) * Math.PI * 2 + 0.4, 0, () => f.en(0.55, 0.16, 0, 0, 0, -0.6, () => f.tabla(0, 0, 0, 0.7, 0.24, 0.22, 0x8a6448, 0.7)));
	}
	for (const [x, w] of MATAS.palma) if (aqui(x, w)) palma(f, x, 4.7, w, z, 1.05);
	for (const b of m.bloques) {
		const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, w = b.x1 - b.x0, d = b.z1 - b.z0;
		if (!aqui(cx, cz)) continue;
		// Matas y flores al pie de las piedras y en el pasto.
		if (b.mat === 'piedra' && b.y0 === 0 && !b.rampa && w < 4) for (let k = 0; k < 3; k++) { const a = z() * 6.28, x = cx + Math.cos(a) * (w / 2 + 0.25), y = cz + Math.sin(a) * (d / 2 + 0.25); for (let q = 0; q < 4; q++) f.en(x, 0, y, 0, z() * 6.28, 0.35 + z() * 0.3, () => f.tabla(0, 0.22, 0, 0.09, 0.46, 0.03, V[q % 4], 0.3)); if (z() < 0.5) f.bola(x, 0.46, y, 0.09, [0xff5c8c, 0xffd23f, 0xffffff, 0xff8a3c][Math.floor(z() * 4)], 0.7, 1, 6); }
		// Techos de teja con cumbrera, y antenas en las azoteas.
		if (b.mat === 'teja' && b.y0 > 3.4) { f.caja(cx, b.y1 + 0.05, cz, w > d ? w : 0.4, 0.2, w > d ? 0.4 : d, 0xb04a30, 0.05); f.tabla(cx + w * 0.3, b.y1 + 0.7, cz, 0.04, 1.4, 0.04, 0x5a5862); f.tabla(cx + w * 0.3, b.y1 + 1.2, cz, 0.7, 0.03, 0.03, 0x5a5862); f.tabla(cx + w * 0.3, b.y1 + 1, cz, 0.5, 0.03, 0.03, 0x5a5862); }
		// Marcos de puertas y ventanas: el dintel de cada hueco dice dónde va.
		if (b.mat === 'estuco' && b.y1 === 3.2 && b.y0 > 1 && Math.max(w, d) < 2.6) {
			const ns = w > d, an = ns ? w : d, puerta = b.y0 > 2.35, y0 = puerta ? 0 : 1.1;
			for (const s of [-1, 1]) f.en(cx + (ns ? 0 : s * 0.17), 0, cz + (ns ? s * 0.17 : 0), 0, ns ? 0 : Math.PI / 2, 0, () => { f.tabla(0, b.y0 + 0.07, 0, an + 0.36, 0.16, 0.08, marfil); for (const q of [-1, 1]) f.tabla(q * (an / 2 + 0.08), (y0 + b.y0) / 2, 0, 0.15, b.y0 - y0, 0.07, marfil); if (!puerta) { f.tabla(0, y0 - 0.05, 0, an + 0.4, 0.1, 0.16, marfil); if (z() < 0.6) for (let q = 0; q < 4; q++) f.bola((q - 1.5) * an * 0.24, y0 + 0.12, 0.06 * s, 0.12, q % 2 ? 0x4f9c42 : [0xff5c8c, 0xffd23f, 0xff8a3c][Math.floor(z() * 3)], 1, 1, 5); } });
		}
		// Hangares: costillas y franja.
		if (b.mat === 'lamina' && b.y0 === 0) for (let k = 0; k <= 4; k++) f.tabla(b.x0 + 0.2 + (k / 4) * (w - 0.4), 2.4, cz + (cz > 0 ? 1 : -1) * 0.2, 0.18, 4.8, 0.14, 0xe9e4d8);
		if (b.mat === 'madera' && b.y0 === -0.3) for (let k = 0; k < 6; k++) for (const s of [b.x0, b.x1]) f.en(s, -0.6, b.z0 + 0.6 + (k / 5) * (d - 1.2), 0, 0, 0, () => f.torno([[0.16, 0], [0.16, 1.1], [0, 1.16]], 0x6a4a34, 6));
	}
	// Matorral suelto en el pasto.
	for (let k = 0; k < 16; k++) { const x = -96 + z() * 192, w = -72 + z() * 144; if (!aqui(x, w) || m.bloques.some((b) => b.y1 > 0.02 && b.mat !== 'invisible' && x > b.x0 - 0.4 && x < b.x1 + 0.4 && w > b.z0 - 0.4 && w < b.z1 + 0.4)) continue; for (let q = 0; q < 5; q++) f.en(x, 0, w, 0, z() * 6.28, 0.3 + z() * 0.4, () => f.tabla(0, 0.26, 0, 0.1, 0.54, 0.03, V[q % 4], 0.3)); }
	// Pista: rayas, luces y la manga del viento; plataforma, torre y lancha.
	const lado = (g: (s: number) => void) => { g(1); g(-1); };
	lado((s) => {
		for (let k = 0; k < 12; k++) if (aqui(s * -106.5, s * (-44 + k * 8))) { f.tabla(s * -106.5, 0.056, s * (-44 + k * 8), 0.34, 0.012, 3.6, 0xfff4de); f.luce(0.9, () => { for (const q of [-5.8, 5.8]) f.bola(s * -106.5 + q, 0.12, s * (-44 + k * 8), 0.11, k > 9 ? 0xff6a3a : 0xffe89a, 1, 1, 6); }); }
		if (aqui(s * -113, s * 20)) { f.tabla(s * -113, 2, s * 20, 0.1, 4.6, 0.1, 0xe9e4d8); for (let k = 0; k < 4; k++) f.en(s * -113, 4 - k * 0.06, s * (20 + (0.4 + k * 0.5)), 0, 0, 0, () => f.tubo(0, 0, 0, 0.5, 0.3 - k * 0.05, k % 2 ? 0xffffff : 0xff6a3a, 8, 0.26 - k * 0.05)); }
		if (aqui(s * -93, s * -17)) { f.en(s * -93, 0.356, s * -17, 0, 0, 0, () => f.torno([[3.6, 0], [3.2, 0.012], [0, 0.01]], [0xffd23f, 0xe9e4d8], 24)); for (const q of [-1, 1]) f.tabla(s * -93 + q * 0.9, 0.37, s * -17, 0.5, 0.012, 3, 0x2c62b8); f.tabla(s * -93, 0.37, s * -17, 1.4, 0.012, 0.5, 0x2c62b8); }
		if (aqui(s * -81, s * -27)) { f.luce(0.5, () => { for (const [a, b, w, d] of [[-81, -31.05, 7, 0.06], [-81, -22.95, 7, 0.06], [-85.05, -27, 0.06, 7], [-76.95, -27, 0.06, 7]]) f.tabla(s * a, 7.9, s * b, w, 1.2, d, 0x9fe4f0); }); f.tabla(s * -81, 10.6, s * -27, 0.12, 3.2, 0.12, 0xe9e4d8); f.luce(1, () => f.bola(s * -81, 12.3, s * -27, 0.2, 0xff4632, 1, 1, 8)); }
		// Lancha junto al muelle.
		if (aqui(s * -18, s * -86)) f.en(s * -19, -1.2, s * -87, 0, s > 0 ? 0.3 : 0.3 + Math.PI, 0, () => { f.caja(0, 0.5, 0, 2.4, 1, 6.4, 0xf8f4ea, 0.3, [1.1, 1.12]); f.caja(0, 0.96, 0, 2.5, 0.12, 6.6, 0xd8412f, 0.05, [1.05, 1.05]); f.caja(0, 1.5, -0.6, 1.6, 1.1, 2, 0x9fd6bc, 0.12); f.caja(0, 2.1, -0.6, 1.9, 0.12, 2.3, 0xf8f4ea, 0.04); });
	});
	// La antena del mirador.
	if (aqui(0.1, 0.1)) {
		for (let k = 0; k < 7; k++) for (const g of [0, 1, 2, 3]) f.en(0, 6.6 + k * 2.2, 0, 0, (g * Math.PI) / 2, 0, () => f.en(0, 0, 1.5, 0, 0, k % 2 ? 0.6 : -0.6, () => f.tabla(0, 0, 0, 3.5, 0.1, 0.1, k % 2 ? 0xffffff : 0xd8412f)));
		f.torno([[0.16, 21.7], [0.05, 27]], 0xe9e4d8, 6); f.luce(1, () => { f.bola(0, 27, 0, 0.26, 0xff4632, 1, 1, 8); for (const [a, b] of [[1.6, 1.6], [-1.6, -1.6]]) f.bola(a, 21.9, b, 0.16, 0xffe89a, 1, 1, 6); });
		for (const [g, y, c] of [[0.6, 17, 0xffd23f], [2.8, 14, 0x35c4e8], [4.6, 18.6, 0xff5c8c]]) f.en(0, y, 0, 0, g, 0, () => f.en(0, 0, 2.1, Math.PI / 2 + 0.2, 0, 0, () => f.torno([[0.1, -0.3], [0.7, -0.05], [1.05, 0.3], [0.98, 0.3], [0.6, 0.05], [0, -0.1]], c, 12)));
	}
	return f;
}
function islaLejos(): Forma {
	const f = new Forma(), z = azar(97), V = [0x4f9a5a, 0x5fa85c, 0x3f8a58];
	// Islotes con palmas y, más allá, cerros azules y la ciudad.
	for (const [x, w, r] of [[-190, -120, 22], [-60, -170, 14], [90, -165, 18], [200, -60, 26], [210, 90, 16], [60, 175, 20], [-80, 180, 24], [-205, 70, 18]]) {
		f.bola(x, -3, w, r, 0xf0dfba, 0.22, 0.8, 14); f.bola(x + r * 0.1, -2, w, r * 0.72, V[Math.floor(z() * 3)], 0.42, 0.8, 12);
		for (let k = 0; k < 4; k++) { const a = z() * 6.28, d = r * 0.5; f.en(x + Math.cos(a) * d, 0, w + Math.sin(a) * d * 0.8, 0.1, 0, 0.1, () => { f.tabla(0, 4.5, 0, 0.6, 9, 0.6, 0x8a6a4a, 0.7); for (let q = 0; q < 6; q++) f.en(0, 9, 0, 0, (q / 6) * 6.28, -0.35, () => f.tabla(1.9, 0, 0, 3.8, 0.1, 0.9, V[q % 3], 1)); }); }
	}
	for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2 + 0.3, r = 420 + z() * 60; f.bola(Math.sin(a) * r, -30, Math.cos(a) * r, 70 + z() * 60, 0x6f9ab0, 0.6 + z() * 0.4, 1, 12); }
	for (let k = 0; k < 60; k++) { const a = 2.2 + z() * 1.1, r = 330 + z() * 40, h = 14 + z() ** 2 * 70, w = 8 + z() * 9; f.caja(Math.sin(a) * r, h / 2 - 3, Math.cos(a) * r, w, h, w, [0xa8c4d8, 0xc2d4e0, 0x8fb2cc, 0xd8dfe6][k % 4], 0.3); }
	for (const [x, w, g] of [[-150, 30, 0.4], [140, -110, 1.9], [30, -130, 2.6], [-20, 140, 0.9]]) f.en(x, -1.6, w, 0, g, 0, () => { f.caja(0, 0.6, 0, 7, 1.4, 2.4, 0xf8f4ea, 0.3, [1.1, 1.2]); f.tabla(0, 5, 0, 0.14, 8, 0.14, 0x8a6a4a); f.caja(1.4, 4.8, 0, 2.6, 6.4, 0.08, [0xff5c8c, 0xffd23f, 0x35c4e8][Math.floor(z() * 3)], 0.02, [0.15, 1], 0); });
	return f;
}

export const ADORNOS: Record<string, { cerca: (m: DatosMapa) => Forma; lejos: () => Forma; pedazos?: (m: DatosMapa) => Pedazo[] }> = { patio: { cerca: detalles, lejos: lejania }, casco: { cerca: casco, lejos: cascoLejos }, selva: { cerca: selva, lejos: selvaLejos }, chatarra: { cerca: chatarra, lejos: chatarraLejos }, isla: { cerca: () => new Forma(), lejos: islaLejos, pedazos: islaPedazos } };
