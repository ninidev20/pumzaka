// Quién es quién: cabeza y colores. Ninguno cambia el tamaño ni la silueta que recibe los tiros.
export interface Aspecto { cabeza: number; colores: [number, number, number, number, number, number, number] }
// chaqueta, pantalón, acento, piel, botas y guantes, cabeza, lentes
export const ASPECTOS: Aspecto[] = [
	{ cabeza: 0, colores: [0x2456c8, 0x2b3350, 0xff7a1f, 0xb9764a, 0x4a3328, 0xffd02e, 0x66e0ff] },
	{ cabeza: 1, colores: [0xc23a34, 0x3a3340, 0xffc93c, 0x8a5636, 0x2f2a33, 0x4d5562, 0x5cf2c4] },
	{ cabeza: 2, colores: [0x18988c, 0x5a4436, 0xf2558a, 0xd49a6a, 0x5b3322, 0x2f6f52, 0x3a2f58] },
	{ cabeza: 3, colores: [0x8a4ad0, 0x274a5a, 0x35e0c0, 0x9a6240, 0x3a2c48, 0xff5470, 0xffe066] },
	{ cabeza: 0, colores: [0xe0662a, 0x33422f, 0x36c2e8, 0xe2b088, 0x3a3634, 0xf4f0e4, 0x66e0ff] },
	{ cabeza: 1, colores: [0x2f9e5b, 0x2c3442, 0xffe14a, 0xc68a5e, 0x40302a, 0xd8453a, 0xffa53c] },
	{ cabeza: 2, colores: [0xe8b32c, 0x31405c, 0xd6382f, 0x7d4a30, 0x2e2428, 0x8b2f3c, 0x203040] },
	{ cabeza: 3, colores: [0xe9507e, 0x3b3a4c, 0xffd23f, 0xdca47c, 0x5a3a2c, 0x2fb5c8, 0xffe066] }
];
export function paletaDe(c: readonly number[]): Float32Array {
	const r = new Float32Array(24);
	r.fill(1);
	// 1.42 compensa que los tonos de paleta se guardan más oscuros para poder aclararlos.
	c.forEach((h, i) => r.set([(((h >> 16) & 255) / 255) * 1.416, (((h >> 8) & 255) / 255) * 1.416, ((h & 255) / 255) * 1.416], (i + 1) * 3));
	return r;
}
