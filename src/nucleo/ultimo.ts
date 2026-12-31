// Último en pie: caes con paraguas, buscas armas y el aguacero te va cerrando la isla. Queda una persona o una pareja.
// Lo que hay tirado sale de la semilla, así que navegador y servidor lo ponen igual sin mandarlo.
import { Azar } from './azar';
import { ARMAS, CUERPO, DT, type TipoArma } from './datos';
import type { Mundo, Punto } from './mapa';
import { matar, type Jugador, type Partida } from './partida';

export type Clase = 'arma' | 'vida' | 'escudo' | 'granadas';
export const CLASES: Clase[] = ['arma', 'vida', 'escudo', 'granadas'];
export interface Botin { id: number; x: number; y: number; z: number; que: Clase; arma: TipoArma; hay: boolean }
export interface Ultimo {
	/** Cuántos van juntos: 1 o 2. */
	grupo: number;
	fase: number;
	/** Está cerrando; y cuántos segundos le quedan a este momento. */
	cierra: boolean;
	falta: number;
	/** El círculo seco de ahora, de dónde viene y adónde va. */
	x: number; z: number; r: number;
	dx: number; dz: number; dr: number;
	mx: number; mz: number; mr: number;
	/** Grupos que siguen en pie, y cuántos eran. */
	vivos: number;
	eran: number;
	/** Los primeros `fijos` salieron de la semilla; los demás los soltó alguien. */
	botin: Botin[];
	fijos: number;
	/** Hacia dónde cruza la avioneta que los suelta. */
	rumbo: number;
	sueltos: number;
}
/** Espera, cierre, radio en que queda y daño por segundo afuera. En total, siete minutos y medio. */
export const FASES = [
	{ espera: 95, cierra: 50, r: 62, dano: 2 }, { espera: 55, cierra: 45, r: 36, dano: 4 }, { espera: 40, cierra: 40, r: 19, dano: 7 },
	{ espera: 30, cierra: 35, r: 8, dano: 11 }, { espera: 20, cierra: 40, r: 0, dano: 16 }
];
export const CIELO = 62, ESCUDO = 100, HASTA = 45;
/** Desde dónde se alcanza algo sin buscarlo, y desde dónde se puede cambiar con la tecla. */
const PISA = 1.25, ALCANCE = 1.8, TODO = 150;

export function ponerUltimo(p: Partida): Ultimo | null {
	if (!p.reglas.grupo) return null;
	const z = new Azar(p.semilla ^ 0x51edc0de), botin = regar(p.mundo, p.carros, z), u: Ultimo = { grupo: p.reglas.grupo, fase: 0, cierra: false, falta: FASES[0].espera, x: 0, z: 0, r: TODO, dx: 0, dz: 0, dr: TODO, mx: 0, mz: 0, mr: 0, vivos: 0, eran: 0, botin, fijos: botin.length, rumbo: z.n() * Math.PI * 2, sueltos: 0 };
	apuntar(p, u);
	return u;
}
/** Escoge el siguiente círculo: siempre cabe en el de ahora y su centro queda en tierra. */
function apuntar(p: Partida, u: Ultimo) {
	const z = new Azar(p.semilla ^ Math.imul(u.fase + 3, 0x9e3779b1)), [x0, z0, x1, z1] = p.mundo.datos.limites, r = FASES[u.fase].r;
	z.n();
	u.dx = u.x; u.dz = u.z; u.dr = u.r;
	for (let k = 0; k < 40; k++) {
		const a = z.n() * Math.PI * 2, d = Math.sqrt(z.n()) * Math.max(0, u.r - r), x = u.x + Math.cos(a) * d, w = u.z + Math.sin(a) * d;
		if (x < x0 + 22 || x > x1 - 22 || w < z0 + 16 || w > z1 - 16) continue;
		u.mx = x; u.mz = w; break;
	}
	u.mr = r;
}

const NOTAS: [TipoArma, number][] = [['metralleta', 30], ['rifle', 26], ['escopeta', 20], ['sniper', 13], ['bazuca', 9]];
/** Riega armas y ayudas: más donde hay casas, contenedores y piedras, para que buscar tenga sentido. */
function regar(m: Mundo, carros: Punto[], z: Azar): Botin[] {
	const l: Botin[] = [], [x0, z0, x1, z1] = m.datos.limites, casas = m.datos.bloques.filter((b) => ['estuco', 'contenedor', 'lamina', 'teja', 'concreto', 'madera'].includes(b.mat) && b.y0 < 4 && b.x1 - b.x0 < 30);
	for (let k = 0; k < 1600 && l.length < 112; k++) {
		let x = z.entre(x0 + 14, x1 - 14), w = z.entre(z0 + 10, z1 - 10);
		if (z.n() < 0.42) { const b = z.de(casas); x = z.entre(b.x0 - 3, b.x1 + 3); w = z.entre(b.z0 - 3, b.z1 + 3); }
		// Entero y en metro impar: ahí mismo pasan los caminos de los bots.
		x = Math.floor(x / 2) * 2 + 1; w = Math.floor(w / 2) * 2 + 1;
		const y = m.piso(x, z.n() < 0.7 ? 1.2 : 7, w);
		if (x < x0 + 12 || x > x1 - 12 || w < z0 + 9 || w > z1 - 9 || y < -0.2 || y > 7 || m.ocupado(x, y + 0.03, w, CUERPO.radio + 0.05, CUERPO.alto)
			// Debajo de un carro estacionado no se ve ni se puede recoger.
			|| carros.some((c) => Math.hypot(c.x - x, c.z - w) < 3.2 && Math.abs(c.y - y) < 3) || l.some((q) => Math.hypot(q.x - x, q.z - w) < 5.5 && Math.abs(q.y - y) < 3)) continue;
		l.push({ id: l.length, x, y, z: w, ...cosa(z), hay: true });
	}
	return l;
}
function cosa(z: Azar): { que: Clase; arma: TipoArma } {
	const q = z.n();
	if (q > 0.62) return { que: q > 0.89 ? 'granadas' : q > 0.755 ? 'vida' : 'escudo', arma: 'pistola' };
	let n = z.n() * NOTAS.reduce((s, a) => s + a[1], 0);
	for (const [a, v] of NOTAS) if ((n -= v) <= 0) return { que: 'arma', arma: a };
	return { que: 'arma', arma: 'rifle' };
}

/** Dónde empieza cada quien: repartidos en el cielo de toda la isla, las parejas juntas. */
export function caer(p: Partida, j: Jugador): Punto {
	const u = p.ultimo!, n = p.reglas.plazas / u.grupo, i = (u.grupo > 1 ? j.equipo : j.id - 1) % n, r = Math.sqrt((i + 0.6) / n), a = u.rumbo + i * 2.399963, x = Math.cos(a) * r * 104, z = Math.sin(a) * r * 68;
	return { x: x + (j.id % 2 ? 2 : -2), y: CIELO + (i % 3) * 2, z, giro: Math.atan2(x, z) };
}
/** Pareja con un puesto libre; primero junto a otra persona de verdad. */
export function pareja(p: Partida, bot: boolean): number {
	const n = p.reglas.plazas / 2, hay = (e: number, b?: boolean) => p.jugadores.filter((j) => j.equipo === e && (b === undefined || j.bot === b)).length;
	const l = Array.from({ length: n }, (_, e) => e);
	if (!bot) { const q = l.find((e) => hay(e, false) === 1); if (q !== undefined) return q; const v = l.find((e) => hay(e, false) === 0 && p.jugadores.some((j) => j.equipo === e && j.vivo)); if (v !== undefined) return v; }
	return l.find((e) => hay(e) === 1) ?? l.find((e) => !hay(e)) ?? 0;
}
export const seco = (u: Ultimo, x: number, z: number, orilla = 0) => Math.hypot(x - u.x, z - u.z) < u.r - orilla;
const grupoDe = (j: Jugador) => (j.equipo >= 0 ? j.equipo : 1000 + j.id);

export function ultimo(p: Partida) {
	const u = p.ultimo!, F = FASES[u.fase];
	u.falta -= DT;
	if (u.cierra) { const k = 1 - Math.max(0, u.falta / F.cierra); u.x = u.dx + (u.mx - u.dx) * k; u.z = u.dz + (u.mz - u.dz) * k; u.r = u.dr + (u.mr - u.dr) * k; }
	if (u.falta <= 0) {
		if (!u.cierra) { u.cierra = true; u.falta = F.cierra; p.eventos.push({ tipo: 'aguacero', fase: u.fase, cierra: true }); }
		else if (u.fase < FASES.length - 1) { u.x = u.mx; u.z = u.mz; u.r = u.mr; u.fase++; u.cierra = false; u.falta = FASES[u.fase].espera; apuntar(p, u); p.eventos.push({ tipo: 'aguacero', fase: u.fase, cierra: false }); }
		else { u.r = 0; u.falta = 0; }
	}
	for (const j of p.jugadores) {
		if (!j.vivo) continue;
		if (j.suelo || j.en) j.aire = false;
		if (p.t % 60 === j.id % 60 && !seco(u, j.x, j.z)) {
			// El agua se cuela por debajo del escudo.
			j.vida -= F.dano; p.eventos.push({ tipo: 'moja', id: j.id });
			if (j.vida <= 0) { matar(p, j, j.sano < 8 && j.ultimo ? j.ultimo : j.id, 'aguacero', false); continue; }
		}
		if (!j.aire && !j.en) recoger(p, u, j);
	}
	const l = new Set<number>();
	for (const j of p.jugadores) if (j.vivo) l.add(grupoDe(j));
	u.vivos = l.size;
	if (u.vivos === 1 && u.eran > 1) { const g = [...l][0]; for (const j of p.jugadores) if (grupoDe(j) === g) j.lugar = 1; }
	u.eran = Math.max(u.eran, u.vivos);
}
/** Al caer alguien: su lugar en la tabla, y lo que llevaba queda en el piso. */
export function quedaFuera(p: Partida, a: Jugador) {
	const u = p.ultimo!, l = new Set<number>();
	for (const j of p.jugadores) if (j.vivo) l.add(grupoDe(j));
	a.vuelve = 9999;
	const suya = l.has(grupoDe(a)), lugar = l.size + (suya ? 0 : 1);
	a.lugar = lugar;
	// La pareja queda en el lugar de quien aguantó más.
	if (!suya && a.equipo >= 0) for (const j of p.jugadores) if (j.equipo === a.equipo) j.lugar = lugar;
	if (a.y < -1) return;
	const mejor = a.armas.filter((q) => q !== 'pistola').sort((x, y) => valor(y) - valor(x));
	mejor.slice(0, 2).forEach((q, i) => suelta(p, u, a, 'arma', q, i));
	suelta(p, u, a, a.escudo > 0 || a.id % 2 ? 'escudo' : 'vida', 'pistola', 2);
}
/** Qué tan buena es un arma si no se sabe para qué. */
export const valor = (a: TipoArma) => ({ rifle: 6, metralleta: 5, escopeta: 4, sniper: 4.5, bazuca: 3, pistola: 1 })[a];
function suelta(p: Partida, u: Ultimo, a: Jugador, que: Clase, arma: TipoArma, i: number) {
	const g = a.id + i * 2.1;
	let x = a.x + Math.cos(g) * 1.1, z = a.z + Math.sin(g) * 1.1;
	if (p.mundo.ocupado(x, a.y + 0.05, z, 0.3, 1)) { x = a.x; z = a.z; }
	const y = Math.max(0, p.mundo.piso(x, a.y + 0.5, z)), o: Botin = { id: u.fijos + (u.sueltos++ % 200), x, y, z, que, arma, hay: true };
	u.botin.push(o);
	// Que no se amontone: se va lo más viejo que soltó alguien.
	if (u.botin.length > u.fijos + 40) u.botin.splice(u.fijos, 1);
}
export const sirve = (j: Jugador, q: Botin) => (q.que === 'arma' ? !j.armas.includes(q.arma) : q.que === 'vida' ? j.vida < j.vidaMax : q.que === 'escudo' ? j.escudo < ESCUDO : j.granadas < 4);
function recoger(p: Partida, u: Ultimo, j: Jugador) {
	for (const q of u.botin) {
		if (!q.hay || Math.abs(q.x - j.x) > PISA || Math.abs(q.z - j.z) > PISA || Math.abs(q.y - j.y) > 1.6 || !sirve(j, q) || Math.hypot(q.x - j.x, q.z - j.z) > PISA) continue;
		if (q.que === 'arma' && j.armas.length >= 3) continue;
		dar(p, j, q);
	}
}
function dar(p: Partida, j: Jugador, q: Botin) {
	q.hay = false;
	if (q.que === 'arma') { j.armas = [...j.armas, q.arma]; j.balas = [...j.balas, ARMAS[q.arma].cargador]; if (j.armas[j.arma] === 'pistola') sacar(j, j.armas.length - 1); }
	else if (q.que === 'vida') j.vida = Math.min(j.vidaMax, j.vida + 50);
	else if (q.que === 'escudo') j.escudo = Math.min(ESCUDO, j.escudo + 50);
	else j.granadas = Math.min(6, j.granadas + 2);
	p.eventos.push({ tipo: 'toma', id: j.id, n: q.id, que: q.que, arma: q.arma });
}
function sacar(j: Jugador, n: number) { j.arma = n; j.recarga = 0; j.mira = 0; j.calor = 0; j.enfria = 0; j.saca = ARMAS[j.armas[n]].saca; }
/** El arma del piso por la que se puede cambiar la que llevas en la mano. */
export function cambio(p: Partida, j: Jugador): Botin | null {
	if (!p.ultimo || !j.vivo || j.en || j.aire || j.armas.length < 3) return null;
	let r: Botin | null = null, d = ALCANCE;
	for (const q of p.ultimo.botin) { if (!q.hay || q.que !== 'arma' || j.armas.includes(q.arma) || Math.abs(q.y - j.y) > 1.6) continue; const l = Math.hypot(q.x - j.x, q.z - j.z); if (l < d) { d = l; r = q; } }
	return r;
}
export function cambiar(p: Partida, j: Jugador): boolean {
	const q = cambio(p, j), u = p.ultimo;
	if (!q || !u) return false;
	const deja = j.armas[j.arma], n = j.arma;
	q.hay = false;
	j.armas = j.armas.map((a, i) => (i === n ? q.arma : a)); j.balas = j.balas.map((b, i) => (i === n ? ARMAS[q.arma].cargador : b));
	sacar(j, n);
	p.eventos.push({ tipo: 'toma', id: j.id, n: q.id, que: 'arma', arma: q.arma });
	if (deja !== 'pistola') suelta(p, u, j, 'arma', deja, 0);
	return true;
}
