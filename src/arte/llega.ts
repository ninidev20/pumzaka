// El arte definitivo no viaja con el código, que es abierto: llega después, cuando ya se está jugando, y reemplaza
// a los dibujos de relleno de `pintas.ts`. Si no llega, el juego va igual con el relleno.
// Un paquete son cuatro bytes con el largo de la ficha, la ficha en JSON y los píxeles de cada dibujo, uno por
// byte, según su propia lista de colores. Todo comprimido y en base64. Los arma `herramientas/empacar.ts`.
import { extra } from '../idiomas/idioma';
import { PERSONAJES } from '../juego/aspectos';
import { grabados, type Grabado } from '../motor/animar';
import { Lienzo } from '../motor/pixeles';
import { espray, lamina, LADO, PINTADO, TELAS, type Pinta } from './pintas';

export interface Dibujado { w: number; h: number; /** Colores en RGBA, como número. */ c: number[] }
export interface Paquete {
	pintas?: Record<number, Omit<Pinta, 'pinta'> & { i: Dibujado }>;
	telas?: Dibujado[];
	/** Los ocho espráis en una hoja de 4 × 2. */
	esprais?: Dibujado;
	gente?: { nombre: string; oficio: string; dice: string }[];
	bailes?: Record<number, Grabado>;
	/** Lo que el diccionario en inglés no trae. */
	en?: Record<string, string>;
}
let hoja: Lienzo | null = null;
export const laminaDe = () => hoja ?? lamina();
export function esprayDe(n: number): Lienzo {
	if (!hoja) return espray(n);
	const l = new Lienzo(LADO, LADO), x = (n % 4) * LADO, y = (n >> 2) * LADO;
	for (let j = 0; j < LADO; j++) l.d.set(hoja.d.subarray(((y + j) * hoja.w + x) * 4, ((y + j) * hoja.w + x + LADO) * 4), j * LADO * 4);
	return l;
}

async function abrir(t: string): Promise<{ q: Paquete; px: Uint8Array }> {
	const z = Uint8Array.from(atob(t), (c) => c.charCodeAt(0)), b = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()), n = new DataView(b.buffer).getUint32(0, true);
	return { q: JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))) as Paquete, px: b.subarray(4 + n) };
}
/** Pone el arte de un paquete donde iba el relleno. Devuelve si pudo: un navegador viejo se queda con el relleno. */
export async function ponerArte(t: string): Promise<boolean> {
	let q: Paquete, px: Uint8Array, k = 0;
	try { ({ q, px } = await abrir(t)); } catch { return false; }
	const lee = (i: Dibujado) => {
		const l = new Lienzo(i.w, i.h), v = new DataView(l.d.buffer);
		for (let n = 0; n < i.w * i.h; n++) v.setUint32(n * 4, i.c[px[k + n]] ?? 0xffffffff);
		k += i.w * i.h;
		return l;
	};
	// El orden es el mismo en que se empacó: los píxeles van seguidos.
	for (const [n, p] of Object.entries(q.pintas ?? {})) { const l = lee(p.i); PINTADO[+n] = { colores: p.colores, trazo: p.trazo, brilla: p.brilla, pinta: () => l }; }
	q.telas?.forEach((i, n) => { const l = lee(i); TELAS[n] = () => l; });
	if (q.esprais) hoja = lee(q.esprais);
	q.gente?.forEach((g, n) => Object.assign(PERSONAJES[n], g));
	Object.assign(grabados, q.bailes);
	Object.assign(extra, q.en);
	return true;
}
