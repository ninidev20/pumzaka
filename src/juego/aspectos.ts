// Quién es quién: cabeza, colores y tela. Ninguno cambia el tamaño ni la silueta que recibe los tiros.
/** Los cuatro personajes. El orden es el de las cabezas. */
export const PERSONAJES = [
	{ nombre: 'Casco', oficio: 'De la obra', dice: 'Aquí va su frase, que ocupa más o menos una línea y media.' },
	{ nombre: 'Careta', oficio: 'De soldar', dice: 'Aquí va su frase, que ocupa más o menos una línea y media.' },
	{ nombre: 'Sombrero', oficio: 'Del campo', dice: 'Aquí va su frase, que ocupa más o menos una línea y media.' },
	{ nombre: 'Gorra', oficio: 'De la calle', dice: 'Aquí va su frase, que ocupa más o menos una línea y media.' }
];
export interface Aspecto { /** Qué tela de `TELAS` lleva la chaqueta. */ tela?: number; cabeza: number; colores: [number, number, number, number, number, number, number] }
// chaqueta, pantalón, acento, piel, botas y guantes, cabeza, lentes
export const ASPECTOS: Aspecto[] = [
	{ tela: 0, cabeza: 0, colores: [0x2456c8, 0x2b3350, 0xff7a1f, 0xb9764a, 0x4a3328, 0xffd02e, 0x66e0ff] },
	{ tela: 0, cabeza: 1, colores: [0xc23a34, 0x3a3340, 0xffc93c, 0x8a5636, 0x2f2a33, 0x4d5562, 0x5cf2c4] },
	{ tela: 2, cabeza: 2, colores: [0x18988c, 0x5a4436, 0xf2558a, 0xd49a6a, 0x5b3322, 0x2f6f52, 0x3a2f58] },
	{ tela: 3, cabeza: 3, colores: [0x8a4ad0, 0x274a5a, 0x35e0c0, 0x9a6240, 0x3a2c48, 0xff5470, 0xffe066] },
	{ tela: 1, cabeza: 0, colores: [0xe0662a, 0x33422f, 0x36c2e8, 0xe2b088, 0x3a3634, 0xf4f0e4, 0x66e0ff] },
	{ tela: 4, cabeza: 1, colores: [0x2f9e5b, 0x2c3442, 0xffe14a, 0xc68a5e, 0x40302a, 0xd8453a, 0xffa53c] },
	{ tela: 1, cabeza: 2, colores: [0xe8b32c, 0x31405c, 0xd6382f, 0x7d4a30, 0x2e2428, 0x8b2f3c, 0x203040] },
	{ tela: 2, cabeza: 3, colores: [0xe9507e, 0x3b3a4c, 0xffd23f, 0xdca47c, 0x5a3a2c, 0x2fb5c8, 0xffe066] },
	// Los de la horda: en pijama y sin dormir desde hace días.
	{ cabeza: 4, colores: [0x7d8fb8, 0x6a7aa4, 0x8e9fc6, 0x8fae7c, 0x5c6a58, 0x9a5c74, 0xffe066] },
	{ cabeza: 4, colores: [0xc27a4c, 0x8a5a44, 0xd8925c, 0xa8b878, 0x5a4a44, 0x3f7a74, 0xff6a4a] },
	{ cabeza: 4, colores: [0x6f5c8c, 0x584a72, 0x8270a2, 0x7c9a78, 0x4a4456, 0xb8a04c, 0xffb04a] },
	{ cabeza: 5, colores: [0x33384a, 0x2a2e3e, 0x3d4358, 0x8fae7c, 0x1f2028, 0xd8322a, 0xffe066] },
	// Tercera muda de cada quien.
	{ tela: 3, cabeza: 0, colores: [0x2a2e3c, 0x5a3a78, 0x2fe0c0, 0x8a5636, 0x241f2c, 0xff5c8c, 0xfff07a] },
	{ tela: 3, cabeza: 1, colores: [0x274c9c, 0xd8c8a0, 0xff5470, 0xb9764a, 0x6a2f28, 0xf2b81c, 0xff5af0] },
	{ tela: 4, cabeza: 2, colores: [0x5c8a3a, 0x4a3a2c, 0xffd23f, 0xb07a50, 0x2f2620, 0x4a2f7c, 0xd8322a] },
	{ tela: 1, cabeza: 3, colores: [0x1f9ab4, 0x7c2f4c, 0xfff0d0, 0x7d4a30, 0x2a2838, 0x8cc43a, 0xffb04a] },
	// Cuarta y quinta muda: las del Carnaval, que da el pase.
	{ tela: 2, cabeza: 0, colores: [0xffc21f, 0x6a1f8c, 0x18c8a0, 0xb9764a, 0xf4ecd8, 0x18c8a0, 0xff5ab0] },
	{ tela: 4, cabeza: 1, colores: [0x7a28b8, 0x1c2a5c, 0xffc21f, 0x8a5636, 0xe03a6a, 0xffc21f, 0x5cf2ff] },
	{ tela: 3, cabeza: 2, colores: [0xf4ecd8, 0x1f3a7a, 0xd8262c, 0xd49a6a, 0x3a2418, 0xf4ecd8, 0x2a2030] },
	{ tela: 1, cabeza: 3, colores: [0x18a8d8, 0xffe14a, 0xff4f8c, 0x9a6240, 0xffffff, 0xff4f8c, 0xaef2ff] },
	{ tela: 4, cabeza: 0, colores: [0xe8288c, 0x241a3c, 0xffd23f, 0xe2b088, 0x3cc8f0, 0xffffff, 0xffd23f] },
	{ tela: 2, cabeza: 1, colores: [0x262232, 0x34303e, 0xc79b58, 0xc68a5e, 0x221c2b, 0x6a2a54, 0xfff07a] },
	{ tela: 1, cabeza: 2, colores: [0x192a53, 0x1a2037, 0xc73c6f, 0x7d4a30, 0x202331, 0xd7ad5c, 0xff4f8c] },
	{ tela: 3, cabeza: 3, colores: [0xff7a1f, 0x5a1f7a, 0x5cf2c4, 0xdca47c, 0x2a1838, 0x7a28b8, 0xffe14a] },
	// El soplado: verde de tanto aire.
	{ cabeza: 4, colores: [0x7fae3c, 0x5c7a34, 0xc8d84a, 0xa8c850, 0x4a5a34, 0x3a5a2c, 0xfff07a] }
];
export function paletaDe(c: readonly number[]): Float32Array {
	const r = new Float32Array(24);
	r.fill(1);
	// 1.42 compensa que los tonos de paleta se guardan más oscuros para poder aclararlos.
	c.forEach((h, i) => r.set([(((h >> 16) & 255) / 255) * 1.416, (((h >> 8) & 255) / 255) * 1.416, ((h & 255) / 255) * 1.416], (i + 1) * 3));
	return r;
}

/** Las mudas del pase son atuendos, no números de color. */
export const TRAJES: Record<number,string> = {16:'Capataz de comparsa',17:'Operario culequero',18:'Tamborilero',19:'Mensajera neón',20:'Maestro de fuegos',21:'Elegante de murga',22:'Rey de la noche',23:'Piloto de desfile'};
export const nombreTraje=(n:number)=>TRAJES[n] ?? `Muda ${n<4?1:n<8?2:3}`;
