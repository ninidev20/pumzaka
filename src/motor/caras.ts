// De bloques a caras: qué se ve, con qué textura y en qué parte del mapa de luz. Lo usan igual quien
// hornea la luz (antes de publicar) y quien dibuja (en el navegador), así que tiene que dar siempre lo mismo.
import { altoRampa, type Bloque, type Mundo } from '../nucleo/mapa';

export type Textura = 'asfalto' | 'concreto' | 'contLado' | 'contPunta' | 'contTecho' | 'metal' | 'madera' | 'busLado' | 'busFrente' | 'busCola' | 'busTecho' | 'busVidrio' | 'busTrompa' | 'lamina' | 'liso' | 'pasto' | 'arena' | 'ladrillo' | 'adoquin' | 'casa' | 'estuco' | 'teja' | 'tela' | 'piedra' | 'tronco' | 'rio' | 'hoja' | 'penca';
export interface Cara {
	b: Bloque;
	/** Esquinas: abajo-izquierda, abajo-derecha, arriba-derecha, arriba-izquierda, vista de frente. */
	p: [number, number, number][];
	n: [number, number, number];
	/** Medidas en metros. */
	U: number; V: number;
	tex: Textura;
	uv: [number, number][];
	/** Lugar en el mapa de luz, en píxeles, sin el borde. */
	lx: number; ly: number; lw: number; lh: number;
}
export const ANCHO_LUZ = 512;
/** Metros que cubre una repetición de cada textura. */
const TALLA: Partial<Record<Textura, number>> = { asfalto: 4, concreto: 2, metal: 2, madera: 1.3, lamina: 2, liso: 4, pasto: 4, arena: 4, ladrillo: 2, adoquin: 3, estuco: 4, teja: 2, tela: 2, piedra: 3, tronco: 2, rio: 4, hoja: 3, penca: 2 };

export function caras(m: Mundo, densidad = m.datos.luz ?? 1): { caras: Cara[]; alto: number } {
	const [X0, Z0, X1, Z1] = m.datos.limites, r: Cara[] = [];
	const tapado = (b: Bloque, x: number, y: number, z: number) => {
		for (const o of m.cerca(x, z, x, z)) if (o !== b && o.mat !== 'invisible' && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 && y > o.y0 && y < (o.rampa ? altoRampa(o, x, z) : o.y1)) return true;
		return false;
	};
	for (const b of m.bloques) {
		if (b.mat === 'invisible') continue;
		const { x0, y0, z0, x1, y1, z1, rampa: q } = b;
		// Alturas de las cuatro esquinas de arriba.
		const h00 = q ? altoRampa(b, x0, z0) : y1, h10 = q ? altoRampa(b, x1, z0) : y1, h11 = q ? altoRampa(b, x1, z1) : y1, h01 = q ? altoRampa(b, x0, z1) : y1;
		const lados: [Cara['p'], Cara['n']][] = [
			[[[x0, h01, z1], [x1, h11, z1], [x1, h10, z0], [x0, h00, z0]], [0, 1, 0]],
			[[[x0, y0, z1], [x1, y0, z1], [x1, h11, z1], [x0, h01, z1]], [0, 0, 1]],
			[[[x1, y0, z0], [x0, y0, z0], [x0, h00, z0], [x1, h10, z0]], [0, 0, -1]],
			[[[x1, y0, z1], [x1, y0, z0], [x1, h10, z0], [x1, h11, z1]], [1, 0, 0]],
			[[[x0, y0, z0], [x0, y0, z1], [x0, h01, z1], [x0, h00, z0]], [-1, 0, 0]],
			[[[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]]
		];
		lados.forEach(([p, n], i) => {
			const alto = Math.max(p[3][1] - p[0][1], p[2][1] - p[1][1]);
			if (i > 0 && i < 5 && alto < 0.01) return;
			if (i === 5 && y0 <= 0) return;
			if (i === 0 && q) {
				const nx = q === 1 ? -(y1 - y0) / (x1 - x0) : q === 2 ? (y1 - y0) / (x1 - x0) : 0, nz = q === 3 ? -(y1 - y0) / (z1 - z0) : q === 4 ? (y1 - y0) / (z1 - z0) : 0, l = Math.hypot(nx, 1, nz);
				n = [nx / l, 1 / l, nz / l];
			}
			// Lo que da hacia afuera del mapa no se ve nunca.
			const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
			if ((n[0] < -0.9 && cx < X0) || (n[0] > 0.9 && cx > X1) || (n[2] < -0.9 && cz < Z0)) return;
			let libre = false;
			for (let a = 0; a < 5 && !libre; a++) for (let c = 0; c < 5 && !libre; c++) {
				const s = 0.02 + a * 0.24, t = 0.02 + c * 0.24, w = mezcla(p, s, t);
				if (!tapado(b, w[0] + n[0] * 0.03, w[1] + n[1] * 0.03, w[2] + n[2] * 0.03)) libre = true;
			}
			if (!libre) return;
			const U = dist(p[0], p[1]), V = i === 0 || i === 5 ? dist(p[1], p[2]) : alto;
			const tex = textura(b, i, U, V), talla = TALLA[tex];
			let uv: Cara['uv'];
			if (tex === 'casa') { const v = Math.max(1, Math.round(U / 4)); uv = [[0, 0], [v, 0], [v, 1], [0, 1]]; }
			else if (!talla) uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
			else if (tex === 'madera' && U < 1.5 && V < 1.5) uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
			else {
				const f = (w: [number, number, number]): [number, number] => i === 0 || i === 5 ? [w[0] / talla, -w[2] / talla] : i < 3 ? [w[0] / talla, w[1] / talla] : [w[2] / talla, w[1] / talla];
				uv = p.map(f) as Cara['uv'];
			}
			const D = (i === 0 ? 4 : i === 5 ? 1.5 : 3) * densidad;
			r.push({ b, p, n, U, V, tex, uv, lx: 0, ly: 0, lw: Math.max(2, Math.min(ANCHO_LUZ - 2, Math.ceil(U * D) + 1)), lh: Math.max(2, Math.min(500, Math.ceil(V * D) + 1)) });
		});
	}
	// Repisas: de la más alta a la más baja.
	const orden = r.map((_, i) => i).sort((a, b) => r[b].lh - r[a].lh || r[b].lw - r[a].lw || a - b);
	const filas: { y: number; h: number; x: number }[] = [];
	let y = 0;
	for (const i of orden) {
		const c = r[i], w = c.lw + 2, h = c.lh + 2;
		let f = filas.find((q) => q.x + w <= ANCHO_LUZ && q.h >= h);
		if (!f) { f = { y, h, x: 0 }; filas.push(f); y += h; }
		c.lx = f.x + 1;
		c.ly = f.y + 1;
		f.x += w;
	}
	return { caras: r, alto: Math.ceil(y / 4) * 4 };
}

function textura(b: Bloque, i: number, U: number, V: number): Textura {
	switch (b.mat) {
		case 'contenedor': return i === 0 || i === 5 ? 'contTecho' : V < 1 ? 'liso' : U > 3 ? 'contLado' : U > 1 ? 'contPunta' : 'liso';
		case 'bus': return i === 0 ? 'busTecho' : i === 5 ? 'liso' : U > 3 ? 'busLado' : b.x0 > 4 ? (i === 3 ? 'busFrente' : 'busTrompa') : i === 3 ? 'busVidrio' : 'busCola';
		case 'casa': return i === 0 || i === 5 ? 'teja' : V > 4 && U > 2 ? 'casa' : 'estuco';
		case 'amarillo': return 'liso';
		case 'techo': return 'contTecho';
		case 'puerta': return 'contPunta';
		case 'agua': case 'invisible': return 'liso';
		default: return b.mat;
	}
}
const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Punto de la cara en (s, t), de 0 a 1. */
export function mezcla(p: Cara['p'], s: number, t: number): [number, number, number] {
	const r: [number, number, number] = [0, 0, 0];
	for (let k = 0; k < 3; k++) r[k] = (p[0][k] * (1 - s) + p[1][k] * s) * (1 - t) + (p[3][k] * (1 - s) + p[2][k] * s) * t;
	return r;
}
