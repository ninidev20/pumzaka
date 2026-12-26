// Banderas y bola: quién las lleva, dónde caen y cuándo se anota.
import { CUERPO, DT } from './datos';
import type { Jugador, Partida } from './partida';

export interface Cosa {
	clase: 'bandera' | 'bola';
	/** De quién es la bandera; -1 en la bola. */
	equipo: number;
	x: number; y: number; z: number;
	/** Dónde nace. */
	bx: number; by: number; bz: number;
	vx: number; vy: number; vz: number;
	/** Quién la lleva, o 0. */
	lleva: number;
	/** Segundos tirada; 0 si está en su sitio o en manos de alguien. */
	tirada: number;
	/** Quién la acaba de soltar no la agarra enseguida. */
	solto: number;
}
/** Lo que espera en el piso antes de volver sola a su sitio. */
const VUELVE = { bandera: 20, bola: 12 };
const ALCANCE = 1.25;

export function ponerCosas(p: Partida) {
	const l = p.mundo.datos.lugares, nueva = (clase: Cosa['clase'], equipo: number, q: { x: number; y: number; z: number }): Cosa => ({ clase, equipo, x: q.x, y: q.y, z: q.z, bx: q.x, by: q.y, bz: q.z, vx: 0, vy: 0, vz: 0, lleva: 0, tirada: 0, solto: 0 });
	p.cosas = p.reglas.cosa === 'bandera' && l.bases ? l.bases.slice(0, 2).map((b, i) => nueva('bandera', i, b)) : p.reglas.cosa === 'bola' && l.bola ? [nueva('bola', -1, l.bola[0])] : [];
}
export const cargaDe = (p: Partida, j: Jugador) => p.cosas.find((c) => c.lleva === j.id);
export const enCasa = (c: Cosa) => !c.lleva && !c.tirada;

export function soltar(p: Partida, c: Cosa, hacia?: readonly [number, number, number]) {
	const j = p.jugadores.find((q) => q.id === c.lleva);
	c.solto = c.lleva;
	c.lleva = 0;
	c.tirada = DT;
	c.vx = hacia ? hacia[0] * 13 + (j?.vx ?? 0) * 0.5 : 0;
	c.vy = hacia ? hacia[1] * 13 : 2.5;
	c.vz = hacia ? hacia[2] * 13 + (j?.vz ?? 0) * 0.5 : 0;
	if (j) { c.x = j.x; c.y = j.y + (hacia ? 1.3 : 0.9); c.z = j.z; }
	p.eventos.push({ tipo: 'cosa', que: 'suelta', id: c.solto, equipo: c.equipo, cual: c.clase });
}
function volver(p: Partida, c: Cosa, id: number) {
	Object.assign(c, { x: c.bx, y: c.by, z: c.bz, vx: 0, vy: 0, vz: 0, lleva: 0, tirada: 0, solto: 0 });
	p.eventos.push({ tipo: 'cosa', que: 'vuelve', id, equipo: c.equipo, cual: c.clase });
}

export function objetivos(p: Partida) {
	for (const c of p.cosas) {
		const j = c.lleva ? p.jugadores.find((q) => q.id === c.lleva) : undefined;
		if (c.lleva && !j) { soltar(p, c); continue; }
		if (j) {
			c.x = j.x; c.y = j.y + 0.9; c.z = j.z;
			if (c.clase === 'bola') { if (p.t % 60 === 0) p.puntos[j.equipo]++; }
			else {
				// Se anota tocando la base propia, pero con la bandera propia en su sitio.
				const casa = p.cosas.find((o) => o.clase === 'bandera' && o.equipo === j.equipo);
				if (casa && enCasa(casa) && cerca(j, casa.bx, casa.by, casa.bz, 1.6)) {
					p.puntos[j.equipo]++;
					p.eventos.push({ tipo: 'cosa', que: 'anota', id: j.id, equipo: c.equipo, cual: c.clase });
					volver(p, c, 0);
				}
			}
			continue;
		}
		if (c.tirada) {
			c.tirada += DT;
			if (c.tirada > 0.8) c.solto = 0;
			caer(p, c);
			if (c.tirada > VUELVE[c.clase] || c.y < p.mundo.datos.fondo) { volver(p, c, 0); continue; }
		}
		for (const q of p.jugadores) {
			if (!q.vivo || q.id === c.solto || !cerca(q, c.x, c.y, c.z, ALCANCE)) continue;
			if (c.clase === 'bandera' && q.equipo === c.equipo) { if (c.tirada) { volver(p, c, q.id); break; } continue; }
			if (cargaDe(p, q)) continue;
			c.lleva = q.id;
			c.tirada = 0;
			q.baile = 0;
			p.eventos.push({ tipo: 'cosa', que: 'toma', id: q.id, equipo: c.equipo, cual: c.clase });
			break;
		}
	}
}
const cerca = (j: Jugador, x: number, y: number, z: number, r: number) => Math.hypot(j.x - x, j.z - z) < r && y > j.y - 0.8 && y < j.y + CUERPO.alto + 0.4;

function caer(p: Partida, c: Cosa) {
	const v = Math.hypot(c.vx, c.vz);
	if (v > 0.1) {
		const m = p.mundo.rayo(c.x, c.y + 0.25, c.z, c.vx / v, 0, c.vz / v, v * DT + 0.25, false);
		if (m) { const n = c.vx * m.nx + c.vz * m.nz; c.vx = (c.vx - 1.5 * n * m.nx) * 0.7; c.vz = (c.vz - 1.5 * n * m.nz) * 0.7; }
		else { c.x += c.vx * DT; c.z += c.vz * DT; }
	}
	c.vy -= 20 * DT;
	const h = p.mundo.piso(c.x, c.y + 0.3, c.z);
	c.y += c.vy * DT;
	if (c.y <= h) { c.y = h; c.vy = c.clase === 'bola' && c.vy < -3 ? -c.vy * 0.5 : 0; c.vx *= 0.9; c.vz *= 0.9; }
}
