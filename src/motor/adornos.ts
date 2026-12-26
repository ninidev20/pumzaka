// Lo que se ve y no choca en cada mapa: adornos cerca y paisaje lejos.
import type { DatosMapa } from '../nucleo/mapa';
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
				const x = -largo / 2 + (k + 0.4875) * u, y = h * 0.493;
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

export const ADORNOS: Record<string, { cerca: (m: DatosMapa) => Forma; lejos: () => Forma }> = { patio: { cerca: detalles, lejos: lejania }, casco: { cerca: casco, lejos: cascoLejos }, selva: { cerca: selva, lejos: selvaLejos } };
