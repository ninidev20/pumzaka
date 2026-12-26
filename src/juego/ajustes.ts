import { ARMAS_BASE, mochila, type TipoArma } from '../nucleo/datos';
import { esGente, gala, SENCILLA, type Gala } from '../nucleo/galas';
import { esModo, type Modo } from '../nucleo/reglas';

// Lo que cada quien escoge. Se guarda en su navegador y si algo viene dañado se usa lo normal.
export interface Ajustes {
	nombre: string;
	aspecto: number;
	dificultad: 'suave' | 'normal' | 'bravo';
	sensibilidad: number;
	/** Rapidez de la mirada al apuntar, sobre la normal. */
	apuntando: number;
	tactil: number;
	campo: number;
	volumen: number;
	musica: number;
	invertir: boolean;
	/** En pantalla táctil dispara solo cuando la cruz está sobre alguien. */
	solo: boolean;
	calidad: 'auto' | 'alta' | 'media' | 'baja';
	/** Menos sacudidas y destellos. */
	calma: boolean;
	/** Color de los enemigos, para quien confunde el rojo. */
	enemigo: 'rojo' | 'amarillo' | 'celeste';
	verNumeros: boolean;
	/** Vacío usa el del aparato. */
	idioma: '' | 'es' | 'en';
	armas: TipoArma[];
	modo: Modo;
	/** «Lo que sea»: cada partida trae otro modo, otro mapa y otras armas. */
	azar: boolean;
	/** Mapa contra bots; vacío es uno distinto cada vez. */
	mapa: string;
	/** Bots que te acompañan contra los zombis. */
	compas: number;
	/** Pinturas de armas, baile, efecto y espray. */
	gala: Gala;
}
export const NORMAL: Ajustes = { nombre: '', idioma: '', aspecto: 0, dificultad: 'normal', sensibilidad: 1, apuntando: 0.8, tactil: 1, campo: 95, volumen: 0.7, musica: 0.5, invertir: false, solo: true, calidad: 'auto', calma: false, enemigo: 'rojo', verNumeros: true, armas: ARMAS_BASE, modo: 'todos', azar: false, mapa: 'patio', compas: 1, gala: SENCILLA };
const CLAVE = 'pumzaka.ajustes';

export function leer(crudo: string | null): Ajustes {
	const r = { ...NORMAL } as Record<string, unknown>;
	try {
		const g = JSON.parse(crudo ?? '{}') as Record<string, unknown>;
		for (const [k, v] of Object.entries(NORMAL)) if (typeof g?.[k] === typeof v && (typeof v !== 'number' || Number.isFinite(g[k]))) r[k] = g[k];
	} catch { /* lo normal */ }
	const a = r as unknown as Ajustes, topa = (v: number, x: number, y: number) => Math.min(y, Math.max(x, v));
	a.sensibilidad = topa(a.sensibilidad, 0.1, 5); a.apuntando = topa(a.apuntando, 0.2, 1.5); a.tactil = topa(a.tactil, 0.2, 4); a.campo = topa(a.campo, 70, 120);
	a.volumen = topa(a.volumen, 0, 1); a.musica = topa(a.musica, 0, 1); a.aspecto = esGente(a.aspecto) ? a.aspecto : 0; a.gala = gala(a.gala); a.compas = Math.floor(topa(a.compas, 0, 3)); a.nombre = a.nombre.slice(0, 14);
	a.armas = mochila(a.armas); if (!esModo(a.modo)) a.modo = 'todos';
	if (!['suave', 'normal', 'bravo'].includes(a.dificultad)) a.dificultad = 'normal';
	if (!['auto', 'alta', 'media', 'baja'].includes(a.calidad)) a.calidad = 'auto';
	if (!['', 'es', 'en'].includes(a.idioma)) a.idioma = '';
	if (!['rojo', 'amarillo', 'celeste'].includes(a.enemigo)) a.enemigo = 'rojo';
	return a;
}
export function cargarAjustes(): Ajustes { try { return leer(localStorage.getItem(CLAVE)); } catch { return leer(null); } }
export function guardarAjustes(a: Ajustes) { try { localStorage.setItem(CLAVE, JSON.stringify(a)); } catch { /* sin permiso para guardar */ } }
