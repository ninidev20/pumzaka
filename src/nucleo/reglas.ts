// Los modos. Todos corren con las mismas reglas de movimiento y disparo; aquí solo cambia qué se busca.
import type { TipoArma } from './datos';

export type Modo = 'todos' | 'equipos' | 'bandera' | 'bola' | 'swat';
export interface Reglas {
	id: Modo;
	nombre: string;
	/** Qué hay que hacer, en una línea. */
	lema: string;
	equipos: boolean;
	meta: number;
	segundos: number;
	/** De qué se lleva la cuenta. */
	cuenta: 'bajas' | 'capturas' | 'puntos';
	cosa?: 'bandera' | 'bola';
	/** Un tiro en la cabeza elimina, con lo que sea. */
	cabezaMata?: boolean;
	/** Armas fijas, en vez de las que escogió cada quien. */
	armas?: TipoArma[];
	granadas: number;
	reaparece: number;
}
export const MODOS: Record<Modo, Reglas> = {
	todos: { id: 'todos', nombre: 'Todos contra todos', lema: 'Cada quien por su lado. Gana quien llegue a 25.', equipos: false, meta: 25, segundos: 300, cuenta: 'bajas', granadas: 1, reaparece: 2.2 },
	equipos: { id: 'equipos', nombre: 'Por equipos', lema: 'Cuatro contra cuatro. Gana el equipo que llegue a 50.', equipos: true, meta: 50, segundos: 360, cuenta: 'bajas', granadas: 1, reaparece: 3 },
	bandera: { id: 'bandera', nombre: 'Captura la bandera', lema: 'Róbate la de ellos y llévala a tu base. A tres.', equipos: true, meta: 3, segundos: 480, cuenta: 'capturas', cosa: 'bandera', granadas: 2, reaparece: 4 },
	bola: { id: 'bola', nombre: 'Agarra la bola', lema: 'Un punto por segundo con la bola en la mano. Dispara para pasarla.', equipos: true, meta: 100, segundos: 420, cuenta: 'puntos', cosa: 'bola', granadas: 1, reaparece: 3 },
	swat: { id: 'swat', nombre: 'SWAT', lema: 'Rifle y pistola. Un tiro en la cabeza y afuera.', equipos: true, meta: 40, segundos: 360, cuenta: 'bajas', cabezaMata: true, armas: ['rifle', 'pistola'], granadas: 0, reaparece: 3 }
};
export const esModo = (m: unknown): m is Modo => typeof m === 'string' && Object.hasOwn(MODOS, m);
export const TODOS = MODOS.todos;
