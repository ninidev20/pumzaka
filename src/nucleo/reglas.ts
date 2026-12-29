// Los modos. Todos corren con las mismas reglas de movimiento y disparo; aquí solo cambia qué se busca.
import type { ClaseCarro } from './carros';
import type { TipoArma } from './datos';

export type Modo = 'todos' | 'equipos' | 'bandera' | 'bola' | 'swat' | 'zombis' | 'choques' | 'territorios' | 'ultimo' | 'duos';
export interface Reglas {
	id: Modo;
	nombre: string;
	/** Qué hay que hacer, en una línea. */
	lema: string;
	equipos: boolean;
	meta: number;
	segundos: number;
	/** De qué se lleva la cuenta. */
	cuenta: 'bajas' | 'capturas' | 'puntos' | 'oleadas' | 'zonas' | 'vivos';
	cosa?: 'bandera' | 'bola';
	/** Un tiro en la cabeza elimina, con lo que sea. */
	cabezaMata?: boolean;
	/** Armas fijas, en vez de las que escogió cada quien. */
	armas?: TipoArma[];
	/** Arma que nadie deja en casa. */
	con?: TipoArma;
	/** Hay pickups y tanques en el mapa. */
	carros?: boolean;
	/** Cinco zonas que dan puntos mientras son tuyas. */
	zonas?: boolean;
	/** Último en pie: cuántos van juntos. */
	grupo?: number;
	/** Solo estas clases de carro, aunque el mapa tenga más. */
	solo?: ClaseCarro[];
	granadas: number;
	/** Gente contra una horda, en el mismo equipo. */
	zombis?: boolean;
	/** Qué tan brava viene la horda. */
	horda?: Fuerza;
	/** Cuánta gente cabe. */
	plazas: number;
	reaparece: number;
}
/** Multiplica la vida de los zombis, lo que pegan, su paso y cuántos salen. */
export interface Fuerza { vida: number; dano: number; paso: number; cuantos: number }
export const HORDAS: Record<'suave' | 'normal' | 'bravo', Fuerza> = {
	suave: { vida: 0.55, dano: 0.45, paso: 0.78, cuantos: 0.65 },
	normal: { vida: 0.75, dano: 0.65, paso: 0.88, cuantos: 0.8 },
	bravo: { vida: 1.1, dano: 1, paso: 1, cuantos: 1 }
};
export const MODOS: Record<Modo, Reglas> = {
	todos: { id: 'todos', nombre: 'Todos contra todos', lema: 'Cada quien por su lado. Gana quien llegue a 25.', equipos: false, meta: 25, segundos: 300, cuenta: 'bajas', granadas: 1, reaparece: 2.2, plazas: 8 },
	equipos: { id: 'equipos', nombre: 'Por equipos', lema: 'Cuatro contra cuatro. Gana el equipo que llegue a 50.', equipos: true, meta: 50, segundos: 360, cuenta: 'bajas', granadas: 1, reaparece: 3, plazas: 8 },
	bandera: { id: 'bandera', nombre: 'Captura la bandera', lema: 'Róbate la de ellos y llévala a tu base. A tres.', equipos: true, meta: 3, segundos: 480, cuenta: 'capturas', cosa: 'bandera', granadas: 2, reaparece: 4, plazas: 8 },
	bola: { id: 'bola', nombre: 'Agarra la bola', lema: 'Un punto por segundo con la bola en la mano. Dispara para pasarla.', equipos: true, meta: 100, segundos: 420, cuenta: 'puntos', cosa: 'bola', granadas: 1, reaparece: 3, plazas: 8 },
	swat: { id: 'swat', nombre: 'SWAT', lema: 'Rifle y pistola. Un tiro en la cabeza y afuera.', equipos: true, meta: 40, segundos: 360, cuenta: 'bajas', cabezaMata: true, armas: ['rifle', 'pistola'], granadas: 0, reaparece: 3, plazas: 8 },
	choques: { id: 'choques', nombre: 'Choques', lema: 'Súbete a un carro y atropella, o revienta los de ellos. A 40.', equipos: true, meta: 40, segundos: 420, cuenta: 'bajas', con: 'bazuca', carros: true, granadas: 2, reaparece: 3, plazas: 10 },
	territorios: { id: 'territorios', nombre: 'Territorios', lema: 'Toma zonas y aguántalas. Cada una da un punto por segundo.', equipos: true, meta: 900, segundos: 780, cuenta: 'zonas', con: 'bazuca', carros: true, zonas: true, granadas: 2, reaparece: 4, plazas: 24 },
	ultimo: { id: 'ultimo', nombre: 'Último en pie', lema: 'Cae, busca un arma y no te mojes. Queda uno.', equipos: false, meta: Infinity, segundos: 500, cuenta: 'vivos', armas: ['pistola'], carros: true, solo: ['pickup'], grupo: 1, granadas: 0, reaparece: 9999, plazas: 24 },
	duos: { id: 'duos', nombre: 'Último en pie, en pareja', lema: 'Doce parejas y un aguacero. Cuiden el lomo.', equipos: false, meta: Infinity, segundos: 500, cuenta: 'vivos', armas: ['pistola'], carros: true, solo: ['pickup'], grupo: 2, granadas: 0, reaparece: 9999, plazas: 24 },
	zombis: { id: 'zombis', nombre: 'Zombis', lema: 'Aguanta oleadas, compra armas y pon torretas y barricadas.', equipos: true, meta: Infinity, segundos: 5400, cuenta: 'oleadas', armas: ['pistola'], granadas: 2, reaparece: 9999, plazas: 4, zombis: true, horda: HORDAS.normal }
};
/** Zombis contra bots, según el nivel escogido. En línea siempre es el normal. */
export const zombisDe = (nivel: keyof typeof HORDAS): Reglas => ({ ...MODOS.zombis, horda: HORDAS[nivel] });
export const esModo = (m: unknown): m is Modo => typeof m === 'string' && Object.hasOwn(MODOS, m);
export const TODOS = MODOS.todos;
