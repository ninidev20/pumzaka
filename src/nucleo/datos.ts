// Los números del juego. Para cambiar cómo se siente un arma se empieza aquí.
export const TICS = 60;
export const DT = 1 / TICS;

export type TipoArma = 'metralleta' | 'sniper' | 'bazuca' | 'rifle' | 'escopeta' | 'pistola';
export const ARMAS_BASE: TipoArma[] = ['metralleta', 'sniper', 'bazuca'];

export interface Arma {
	nombre: string;
	/** Segundos entre tiros. */
	cadencia: number;
	/** Si se deja apretado sigue disparando. */
	seguido: boolean;
	dano: number;
	/** Multiplica en la cabeza. */
	cabeza: number;
	/** Desde y hasta dónde baja el daño, y en cuánto queda. */
	cae: [number, number, number];
	cargador: number;
	recarga: number;
	/** Cuánto tarda en salir al cambiar. */
	saca: number;
	/** Apertura del tiro en radianes: quieto, lo que suma cada tiro, el tope y lo que suma correr. */
	abre: { base: number; tiro: number; tope: number; corre: number; mira: number };
	/** Empujón a la cámara por tiro (radianes): hacia arriba y a los lados. */
	patada: { sube: number; lado: number };
	/** Balines por tiro; el daño es por cada uno. */
	balines?: number;
	/** Aumento al apuntar. */
	aumento: number;
	/** Rapidez al andar con ella. */
	paso: number;
	/** Solo proyectiles. */
	cohete?: { v: number; radio: number; empuje: number; propio: number };
}

export const ARMAS: Record<TipoArma, Arma> = {
	metralleta: {
		nombre: 'Metralleta', cadencia: 0.085, seguido: true, dano: 14, cabeza: 1.7, cae: [18, 45, 0.6], cargador: 32, recarga: 1.45, saca: 0.32,
		abre: { base: 0.006, tiro: 0.0035, tope: 0.034, corre: 0.008, mira: 0.45 }, patada: { sube: 0.0085, lado: 0.0042 }, aumento: 1.3, paso: 1
	},
	sniper: {
		nombre: 'Sniper', cadencia: 1.05, seguido: false, dano: 88, cabeza: 2, cae: [200, 201, 1], cargador: 5, recarga: 2.2, saca: 0.5,
		abre: { base: 0.05, tiro: 0, tope: 0.05, corre: 0.03, mira: 0.004 }, patada: { sube: 0.055, lado: 0.012 }, aumento: 3.4, paso: 0.92
	},
	bazuca: {
		nombre: 'Bazuca', cadencia: 0.85, seguido: true, dano: 105, cabeza: 1, cae: [200, 201, 1], cargador: 3, recarga: 2.3, saca: 0.5,
		abre: { base: 0.004, tiro: 0, tope: 0.004, corre: 0.004, mira: 0.5 }, patada: { sube: 0.04, lado: 0.01 }, aumento: 1.25, paso: 0.95,
		cohete: { v: 34, radio: 4.4, empuje: 15.5, propio: 0.38 }
	},
	rifle: {
		nombre: 'Rifle', cadencia: 0.15, seguido: true, dano: 27, cabeza: 1.8, cae: [34, 70, 0.7], cargador: 20, recarga: 1.8, saca: 0.38,
		abre: { base: 0.012, tiro: 0.0045, tope: 0.03, corre: 0.02, mira: 0.12 }, patada: { sube: 0.014, lado: 0.005 }, aumento: 1.8, paso: 0.96
	},
	escopeta: {
		nombre: 'Escopeta', cadencia: 0.72, seguido: false, dano: 12, cabeza: 1.25, cae: [7, 20, 0.2], cargador: 6, recarga: 2, saca: 0.4, balines: 9,
		abre: { base: 0.062, tiro: 0, tope: 0.062, corre: 0.012, mira: 0.72 }, patada: { sube: 0.05, lado: 0.014 }, aumento: 1.15, paso: 1.02
	},
	pistola: {
		nombre: 'Pistola', cadencia: 0.14, seguido: false, dano: 26, cabeza: 2, cae: [16, 40, 0.6], cargador: 12, recarga: 1.1, saca: 0.2,
		abre: { base: 0.009, tiro: 0.007, tope: 0.04, corre: 0.006, mira: 0.35 }, patada: { sube: 0.017, lado: 0.006 }, aumento: 1.25, paso: 1.06
	}
};
/** El cañón del tanque: segundos entre tiros con artillero y manejando solo, y hasta dónde sube y baja. */
/** Cohetes de feria del helicóptero y pelotas de pintura de la avioneta. */
export const FERIA = { dano: 62, radio: 3.5, empuje: 11, propio: 0, v: 48, cadencia: 0.62 };
export const PELOTA = { dano: 19, radio: 1.7, empuje: 1.5, propio: 0, v: 95, cadencia: 0.11 };
/** Fijar una nave con la bazuca: qué tan cerca de la cruz, hasta dónde, cuánto tarda y qué tanto dobla el cohete. */
export const FIJA = { abre: 0.13, lejos: 130, tarda: 0.65, dobla: 1.75 };
export const CANON = { dano: 150, radio: 5.2, empuje: 15, propio: 0.2, v: 62, cadencia: 1.7, solo: 2.7, sube: 0.5, baja: -0.16 };
export const GRANADA = { dano: 115, radio: 5, empuje: 13, propio: 0.6, v: 17, mecha: 1.9, cada: 0.7 };

/** Tres armas distintas, vengan de donde vengan: del menú, de lo guardado o de la red. */
export function mochila(l: unknown, con?: TipoArma): TipoArma[] {
	const r = Array.isArray(l) ? [...new Set(l)].filter((a): a is TipoArma => typeof a === 'string' && Object.hasOwn(ARMAS, a)).slice(0, 3) : [];
	for (const a of ARMAS_BASE) if (r.length < 3 && !r.includes(a)) r.push(a);
	// Hay modos donde nadie sale sin cierta arma.
	if (con && !r.includes(con)) r[1] = con;
	return r;
}

export const VIDA = 100;
/** Segundos sin recibir golpes para empezar a curarse, y vida por segundo. */
export const CURA = { espera: 3.6, ritmo: 28 };
/** Vida que devuelve eliminar a alguien. */
export const PREMIO_VIDA = 30;
export const REAPARECE = 2.2;
export const PROTEGIDO = 1.2;

export const CUERPO = { radio: 0.38, alto: 1.8, agachado: 1.15, ojos: 1.62, ojosBajo: 0.92, escalon: 0.58 };
export const MARCHA = {
	corre: 7.6, agacha: 3.4, mira: 0.62, acelera: 70, frena: 9.5, aire: 22, gravedad: 23, salto: 8.3,
	/** Barrida: rapidez al entrar, segundos que dura, lo que frena y descanso. */
	barre: { v: 12.2, dura: 0.75, frena: 1.5, descanso: 0.55 },
	tope: 34
};

export const NOMBRES = ['Bien Cuidao', 'Tía Yuya', 'El Buay', 'Mango Verde', 'Sancocho', 'Doña Plena', 'Patacón', 'Chicheme', 'Raspao', 'Bocadito', 'Tamborito', 'Mojadera', 'Hojaldre', 'Pixvae', 'Carimañola', 'Saril', 'Bollo Preñao', 'Chirriscazo', 'La Pollera', 'Guandú', 'Tuna Brava', 'Pelao Pelao', 'Mamallena', 'Bienmesabe', 'Culeco', 'Ñame Loco', 'Torrejita', 'Chocao'];
