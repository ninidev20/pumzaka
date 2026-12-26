// El mapa son bloques rectos y rampas. Con lo mismo se choca, se disparan rayos, caminan los bots y se
// arma lo que se ve. X y Z son el piso, Y es hacia arriba, todo en metros.
export type Material = 'asfalto' | 'concreto' | 'contenedor' | 'puerta' | 'metal' | 'madera' | 'bus' | 'lamina' | 'techo' | 'amarillo' | 'agua' | 'liso' | 'invisible' | 'pasto' | 'arena' | 'ladrillo' | 'adoquin' | 'casa' | 'estuco' | 'teja' | 'tela' | 'piedra' | 'tronco' | 'rio' | 'hoja' | 'penca';

export interface Bloque {
	x0: number; y0: number; z0: number;
	x1: number; y1: number; z1: number;
	mat: Material;
	/** Tinte 0xRRGGBB sobre la textura. */
	tinte: number;
	/** 0 recto; rampa que sube hacia 1:+x, 2:-x, 3:+z, 4:-z. */
	rampa: 0 | 1 | 2 | 3 | 4;
	/** Largo del dibujo de la textura: 0 repite por metro, 1 la estira a la cara completa. */
	entera?: boolean;
}
export interface Punto { x: number; y: number; z: number; giro?: number; equipo?: number; /** Lo que vende, si es un puesto. */ vende?: string }
export interface Trampolin { x: number; y: number; z: number; r: number; vx: number; vy: number; vz: number }
export interface DatosMapa {
	id: string;
	nombre: string;
	/** Límites por donde se puede andar: [x0, z0, x1, z1]. */
	limites: [number, number, number, number];
	/** Debajo de esta altura se muere (el agua). */
	fondo: number;
	bloques: Bloque[];
	aparecer: Punto[];
	trampolines: Trampolin[];
	/** Puntos con nombre para los modos: banderas, bola, zonas, puertas de zombies. */
	lugares: Record<string, Punto[]>;
	/** Hacia dónde está el sol. */
	sol: [number, number, number];
	/** Mapas grandes: detalle de la luz por metro y metros de la red por donde caminan los bots. */
	luz?: number;
	paso?: number;
}

/** Lo que tocó un rayo. Se reutiliza el mismo objeto: copiar lo que haga falta. */
export interface Toque { d: number; nx: number; ny: number; nz: number; b: Bloque | null }

export const altoRampa = (b: Bloque, x: number, z: number): number => {
	const t = b.rampa === 1 ? (x - b.x0) / (b.x1 - b.x0) : b.rampa === 2 ? (b.x1 - x) / (b.x1 - b.x0) : b.rampa === 3 ? (z - b.z0) / (b.z1 - b.z0) : (b.z1 - z) / (b.z1 - b.z0);
	return b.y0 + (b.y1 - b.y0) * Math.max(0, Math.min(1, t));
};

const CELDA = 4;

export class Mundo {
	readonly bloques: Bloque[];
	private celdas: number[][] = [];
	private marca: Int32Array;
	private vuelta = 0;
	private cx0: number;
	private cz0: number;
	private nx: number;
	private nz: number;
	private toque: Toque = { d: 0, nx: 0, ny: 0, nz: 0, b: null };
	private lista: Bloque[] = [];

	constructor(readonly datos: DatosMapa) {
		this.bloques = datos.bloques;
		let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
		for (const b of this.bloques) { x0 = Math.min(x0, b.x0); z0 = Math.min(z0, b.z0); x1 = Math.max(x1, b.x1); z1 = Math.max(z1, b.z1); }
		this.cx0 = Math.floor(x0 / CELDA) - 1;
		this.cz0 = Math.floor(z0 / CELDA) - 1;
		this.nx = Math.ceil(x1 / CELDA) + 1 - this.cx0;
		this.nz = Math.ceil(z1 / CELDA) + 1 - this.cz0;
		this.celdas = Array.from({ length: this.nx * this.nz }, () => []);
		this.bloques.forEach((b, i) => {
			for (let z = Math.floor(b.z0 / CELDA); z <= Math.floor(b.z1 / CELDA); z++)
				for (let x = Math.floor(b.x0 / CELDA); x <= Math.floor(b.x1 / CELDA); x++) this.celdas[(z - this.cz0) * this.nx + x - this.cx0].push(i);
		});
		this.marca = new Int32Array(this.bloques.length);
	}

	/** Bloques cuyas celdas tocan esta caja en el piso. La lista se reutiliza. */
	cerca(x0: number, z0: number, x1: number, z1: number): Bloque[] {
		const l = this.lista;
		l.length = 0;
		const v = ++this.vuelta;
		const cx1 = Math.min(this.nx - 1, Math.floor(x1 / CELDA) - this.cx0), cz1 = Math.min(this.nz - 1, Math.floor(z1 / CELDA) - this.cz0);
		for (let z = Math.max(0, Math.floor(z0 / CELDA) - this.cz0); z <= cz1; z++)
			for (let x = Math.max(0, Math.floor(x0 / CELDA) - this.cx0); x <= cx1; x++)
				for (const i of this.celdas[z * this.nx + x]) if (this.marca[i] !== v) { this.marca[i] = v; l.push(this.bloques[i]); }
		return l;
	}

	/** Rayo contra el mapa; la dirección va normalizada. Devuelve null si no toca nada hasta `max`. */
	rayo(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, balas = true): Toque | null {
		const t = this.toque;
		t.d = max;
		t.b = null;
		const v = ++this.vuelta;
		let cx = Math.floor(ox / CELDA) - this.cx0, cz = Math.floor(oz / CELDA) - this.cz0;
		const px = dx > 0 ? 1 : -1, pz = dz > 0 ? 1 : -1;
		const ax = dx === 0 ? Infinity : Math.abs(CELDA / dx), az = dz === 0 ? Infinity : Math.abs(CELDA / dz);
		let tx = dx === 0 ? Infinity : ((cx + this.cx0 + (dx > 0 ? 1 : 0)) * CELDA - ox) / dx;
		let tz = dz === 0 ? Infinity : ((cz + this.cz0 + (dz > 0 ? 1 : 0)) * CELDA - oz) / dz;
		let entra = 0;
		for (let paso = 0; paso < 400; paso++) {
			if (cx >= 0 && cz >= 0 && cx < this.nx && cz < this.nz) {
				for (const i of this.celdas[cz * this.nx + cx]) {
					if (this.marca[i] === v) continue;
					this.marca[i] = v;
					const b = this.bloques[i];
					if (balas && b.mat === 'invisible') continue;
					contra(b, ox, oy, oz, dx, dy, dz, t);
				}
			} else if ((cx < 0 && px < 0) || (cz < 0 && pz < 0) || (cx >= this.nx && px > 0) || (cz >= this.nz && pz > 0)) break;
			if (tx < tz) { entra = tx; tx += ax; cx += px; } else { entra = tz; tz += az; cz += pz; }
			if (entra > t.d) break;
		}
		return t.b ? t : null;
	}

	/** Si desde un punto se ve el otro. */
	ve(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
		const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz);
		return d < 0.01 || !this.rayo(ax, ay, az, dx / d, dy / d, dz / d, d - 0.01);
	}

	/** Altura del piso debajo de un punto, o -Infinity. */
	piso(x: number, y: number, z: number): number {
		let h = -Infinity;
		for (const b of this.cerca(x, z, x, z)) {
			if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) continue;
			const a = b.rampa ? altoRampa(b, x, z) : b.y1;
			if (a <= y + 0.05 && a > h) h = a;
		}
		return h;
	}

	/** Si una caja parada en (x, y, z) choca con algo. */
	ocupado(x: number, y: number, z: number, radio: number, alto: number): boolean {
		for (const b of this.cerca(x - radio, z - radio, x + radio, z + radio)) {
			if (x + radio <= b.x0 || x - radio >= b.x1 || z + radio <= b.z0 || z - radio >= b.z1 || y + alto <= b.y0) continue;
			const a = b.rampa ? altoRampa(b, x, z) : b.y1;
			if (y < a - 0.001) return true;
		}
		return false;
	}
}

function contra(b: Bloque, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, t: Toque) {
	let a = 0, z = t.d, eje = -1, signo = 0;
	for (let k = 0; k < 3; k++) {
		const o = k === 0 ? ox : k === 1 ? oy : oz, d = k === 0 ? dx : k === 1 ? dy : dz;
		const lo = k === 0 ? b.x0 : k === 1 ? b.y0 : b.z0, hi = k === 0 ? b.x1 : k === 1 ? b.y1 : b.z1;
		if (d === 0) { if (o < lo || o > hi) return; continue; }
		let n = (lo - o) / d, f = (hi - o) / d, s = -1;
		if (n > f) { const q = n; n = f; f = q; s = 1; }
		if (n > a) { a = n; eje = k; signo = s; }
		if (f < z) z = f;
		if (a > z) return;
	}
	let nx = eje === 0 ? signo : 0, ny = eje === 1 ? signo : 0, nz = eje === 2 ? signo : 0;
	if (b.rampa) {
		// El plano inclinado recorta la caja: queda la cuña.
		const lx = b.x1 - b.x0, ly = b.y1 - b.y0, lz = b.z1 - b.z0;
		let px = 0, pz = 0, py = 0;
		if (b.rampa < 3) { px = b.rampa === 1 ? -ly : ly; py = lx; } else { pz = b.rampa === 3 ? -ly : ly; py = lz; }
		const m = Math.hypot(px, py, pz);
		px /= m; py /= m; pz /= m;
		const qx = b.rampa === 2 ? b.x1 : b.x0, qz = b.rampa === 4 ? b.z1 : b.z0;
		const dist = (ox - qx) * px + (oy - b.y0) * py + (oz - qz) * pz, v = dx * px + dy * py + dz * pz;
		if (v === 0) { if (dist > 0) return; }
		else {
			const c = -dist / v;
			if (v < 0) { if (c > a) { a = c; nx = px; ny = py; nz = pz; eje = 3; } }
			else if (c < z) z = c;
			if (a > z) return;
		}
	}
	if (eje < 0 || a >= t.d) return;
	t.d = a; t.nx = nx; t.ny = ny; t.nz = nz; t.b = b;
}
