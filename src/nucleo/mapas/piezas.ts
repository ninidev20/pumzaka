// Piezas para armar mapas sin contar esquinas.
import type { Bloque, Material } from '../mapa';

export const COLOR = { rojo: 0xd8412f, naranja: 0xf08a24, amarillo: 0xf2c230, verde: 0x2f9e6b, turquesa: 0x23a6a8, azul: 0x2c62b8, morado: 0x7a4bb0, rosa: 0xe8628c, blanco: 0xe9e4d8, gris: 0x9a9a98, crudo: 0xffffff, negro: 0x2a2a30 };

export class Piezas {
	bloques: Bloque[] = [];
	/** Caja por centro en el piso y tamaño. */
	caja(x: number, y: number, z: number, w: number, h: number, d: number, mat: Material, tinte = 0xffffff): Bloque {
		return this.de(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, mat, tinte);
	}
	de(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: Material, tinte = 0xffffff, rampa: Bloque['rampa'] = 0): Bloque {
		const b: Bloque = { x0, y0, z0, x1, y1, z1, mat, tinte, rampa };
		this.bloques.push(b);
		return b;
	}
	/** Lo que se arme adentro sale dos veces: tal cual y girado media vuelta. Así los dos equipos tienen lo mismo. */
	par(arma: () => void, tono: (t: number, b: Bloque) => number = (t) => t) {
		const n = this.bloques.length;
		arma();
		for (const b of this.bloques.slice(n)) this.bloques.push({ ...b, x0: -b.x1, x1: -b.x0, z0: -b.z1, z1: -b.z0, tinte: tono(b.tinte, b), rampa: ([0, 2, 1, 4, 3] as const)[b.rampa] });
	}
	/** Contenedor de 6 × 2,4 × 2,6 a lo largo de 'x' o de 'z'. */
	cont(x: number, z: number, dir: 'x' | 'z', nivel: number, tinte: number) {
		return this.caja(x, nivel * 2.6, z, dir === 'x' ? 6 : 2.4, 2.6, dir === 'x' ? 2.4 : 6, 'contenedor', tinte);
	}
	/** Contenedor abierto por las dos puntas: se pasa por dentro. */
	tunel(x: number, z: number, dir: 'x' | 'z', nivel: number, tinte: number) {
		const y = nivel * 2.6, g = 0.12, l = 3, a = 1.2;
		const p = (u0: number, y0: number, v0: number, u1: number, y1: number, v1: number, m: Material) =>
			dir === 'x' ? this.de(x + u0, y0, z + v0, x + u1, y1, z + v1, m, tinte) : this.de(x + v0, y0, z + u0, x + v1, y1, z + u1, m, tinte);
		p(-l, y, -a, l, y + 0.1, a, 'contenedor');
		p(-l, y + 0.1, -a, l, y + 2.6 - g, -a + g, 'contenedor');
		p(-l, y + 0.1, a - g, l, y + 2.6 - g, a, 'contenedor');
		p(-l, y + 2.6 - g, -a, l, y + 2.6, a, 'contenedor');
	}
	/** Pared con huecos: corre por 'x' o 'z' desde u0 hasta u1; cada hueco es [desde, hasta, abajo, arriba]. */
	pared(dir: 'x' | 'z', v: number, u0: number, u1: number, y0: number, y1: number, g: number, mat: Material, tinte: number, huecos: [number, number, number, number][] = []) {
		const p = (a: number, b: number, c: number, d: number) => { if (b - a > 0.01 && d - c > 0.01) dir === 'x' ? this.de(a, c, v - g / 2, b, d, v + g / 2, mat, tinte) : this.de(v - g / 2, c, a, v + g / 2, d, b, mat, tinte); };
		let u = u0;
		for (const [a, b, c, d] of [...huecos].sort((p, q) => p[0] - q[0])) { p(u, a, y0, y1); p(a, b, y0, c); p(a, b, d, y1); u = b; }
		p(u, u1, y0, y1);
	}
	/** Barrera de concreto a la altura del pecho agachado. */
	barrera(x: number, z: number, dir: 'x' | 'z', largo = 3) { return this.caja(x, 0, z, dir === 'x' ? largo : 0.5, 1, dir === 'x' ? 0.5 : largo, 'concreto', 0xf0e8dc); }
	cajon(x: number, y: number, z: number, l = 1.2, tinte = 0xffffff) { return this.caja(x, y, z, l, l, l, 'madera', tinte); }
}

/** Puntos para aparecer, dobles por media vuelta y mirando al centro. */
export const aparecerDoble = (l: [number, number, number][]) => [...l, ...l.map(([x, y, z]) => [-x, y, -z])].map(([x, y, z]) => ({ x, y, z, giro: Math.atan2(x, z) }));
/** Puestos de compra: cada renglón da uno aquí y otro al otro lado, con lo que vende cada uno. */
export const puestosDobles = (l: [number, number, number, string, string][]) => l.flatMap(([x, y, z, a, b]) => [{ x, y, z, vende: a }, { x: -x, y, z: -z, vende: b }]);
