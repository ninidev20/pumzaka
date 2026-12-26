// Las ligas: cuánto vale cada quien, en qué división cae y cuánto cambia al jugar. Solo cuentas, sin red ni reloj.
// Es Glicko (nivel y duda) llevado a equipos: se compara el promedio de los cuatro contra el de los otros cuatro.

/** De abajo hacia arriba. Se cambian aquí y en ningún otro lado. */
export const LIGAS = ['Pelao', 'Buay', 'Priti', 'Fiera', 'Leyenda'] as const;
export const CIMA = 'Pumzaka';
const PARTES = ['III', 'II', 'I'];
/** Quien juega con el dedo no compite contra quien juega con mouse o control. */
export type ColaDe = 'dedos' | 'mouse';
export const COLAS: Record<ColaDe, string> = { dedos: 'Celular', mouse: 'Mouse y control' };
export const esCola = (q: unknown): q is ColaDe => q === 'dedos' || q === 'mouse';
export const MODOS_LIGA = ['equipos', 'bandera', 'swat'] as const;

export const NUEVO = { mu: 1500, duda: 260 }, COLOCACION = 5;
/** La cima se enciende con esta cantidad de clasificados, y caben estos. */
export const CIMA_CON = 500, CIMA_CABEN = 50;
const PISO = 1050, PASO = 75, DUDA_MIN = 75;

export interface Marca { mu: number; duda: number; jugadas: number; ganadas: number }
export const marcaNueva = (): Marca => ({ ...NUEVO, jugadas: 0, ganadas: 0 });
export interface Rango { /** Faltan partidas de colocación: todavía no tiene división. */ falta: number; liga: number; parte: number; /** De 0 a 99 dentro de la división. */ puntos: number; cima: boolean }
export function rangoDe(m: Marca, cima = false): Rango {
	const falta = Math.max(0, COLOCACION - m.jugadas), v = Math.max(0, (m.mu - PISO) / PASO), n = Math.min(LIGAS.length * 3 - 1, Math.floor(v));
	return { falta, liga: Math.floor(n / 3), parte: n % 3, puntos: Math.max(0, Math.min(99, Math.floor((v - n) * 100))), cima: cima && !falta };
}
export const nombreRango = (r: Rango) => (r.falta ? 'Sin clasificar' : r.cima ? CIMA : `${LIGAS[r.liga]} ${PARTES[r.parte]}`);
/** Puntos desde el fondo hasta aquí, para decir cuántos ganaste o perdiste. */
export const altura = (r: Rango) => (r.liga * 3 + r.parte) * 100 + r.puntos;

const Q = Math.LN10 / 400, g = (d: number) => 1 / Math.sqrt(1 + (3 * Q * Q * d * d) / (Math.PI * Math.PI));
const prom = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
/** Qué tan probable es que gane el primer equipo, de 0 a 1. */
export function espera(a: Marca[], b: Marca[]): number { const d = Math.sqrt(prom([...a, ...b].map((q) => q.duda ** 2))); return 1 / (1 + 10 ** ((-g(d) * (prom(a.map((q) => q.mu)) - prom(b.map((q) => q.mu)))) / 400)); }
/** Cómo queda alguien tras una partida. `s` es 1 si ganó, 0 si perdió y 0,5 si empataron; `peso`, cuánto cuenta. */
export function mover(m: Marca, mios: Marca[], otros: Marca[], s: number, peso = 1): Marca {
	const G = g(Math.sqrt(prom(otros.map((q) => q.duda ** 2)))), E = 1 / (1 + 10 ** ((-G * (prom(mios.map((q) => q.mu)) - prom(otros.map((q) => q.mu)))) / 400));
	// Una partida de cuatro dice menos de cada quien que un duelo: por eso la duda baja más despacio.
	const D = 2.5 / (Q * Q * G * G * E * (1 - E)), junto = 1 / (1 / m.duda ** 2 + 1 / D);
	return { mu: Math.max(600, m.mu + Q * junto * G * (s - E) * peso), duda: Math.max(DUDA_MIN, Math.sqrt(m.duda ** 2 + (junto - m.duda ** 2) * peso)), jugadas: m.jugadas + 1, ganadas: m.ganadas + (s === 1 ? 1 : 0) };
}

// ── Temporadas ────────────────────────────────────────────────────────────────────────────────────
export const DURA = 8 * 7 * 86_400_000;
/** La temporada cero es de prueba y no se acaba: la primera de verdad empieza el día que se escoja. */
export function temporada(ahora: number, desde = 0): { n: number; hasta: number } { if (!desde || ahora < desde) return { n: 0, hasta: desde }; const n = Math.floor((ahora - desde) / DURA); return { n: n + 1, hasta: desde + (n + 1) * DURA }; }
export const nombreTemporada = (n: number) => (n ? `Temporada ${n}` : 'Temporada de prueba');
/** Al cambiar de temporada todos se acercan al medio y se vuelven a colocar. */
export const renovar = (m: Marca): Marca => ({ mu: NUEVO.mu + (m.mu - NUEVO.mu) * 0.6, duda: Math.max(170, m.duda), jugadas: 0, ganadas: 0 });

// ── Abandonar ─────────────────────────────────────────────────────────────────────────────────────
/** Minutos sin poder buscar partida, según cuántas veces te has ido. Baja un escalón por cada día sin irte. */
export const CASTIGOS = [5, 15, 60, 240, 1440];
/** Si alguien se va antes de esto, la partida no cuenta para los demás. */
export const TEMPRANO = 60;
/** Lo que pierde quien se quedó con uno menos. */
export const SIN_UNO = 0.5;

// ── Horario ───────────────────────────────────────────────────────────────────────────────────────
/** Con poca gente las ligas abren a unas horas fijas, en hora de Panamá, para que todos coincidan. */
export interface Horario { de: number; a: number }
export function horarioDe(s: string): Horario | null { const m = /^(\d{1,2})-(\d{1,2})$/.exec(s.trim()), de = Number(m?.[1]), a = Number(m?.[2]); return m && de < 24 && a <= 24 && de !== a ? { de, a } : null; }
export function abierta(h: Horario | null, ahora: number) { if (!h) return true; const q = ((ahora / 3600e3 - 5) % 24 + 24) % 24; return h.de < h.a ? q >= h.de && q < h.a : q >= h.de || q < h.a; }
const hora = (n: number) => `${n % 12 || 12} ${n % 24 < 12 ? 'a. m.' : 'p. m.'}`;
export const nombreHorario = (h: Horario) => `de ${hora(h.de)} a ${hora(h.a)}, hora de Panamá`;
