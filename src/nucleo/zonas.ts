// Territorios: cinco zonas que se ganan parándose adentro. En el piso o en un carro cuenta; volando, no.
import { CUERPO, DT } from './datos';
import { tipoDe } from './carros';
import type { Punto } from './mapa';
import type { Jugador, Partida } from './partida';

export interface Zona {
	x: number; y: number; z: number; r: number; nombre: string;
	/** 0 o 1; -1 si no es de nadie. */
	dueno: number;
	/** Cuánto va hacia cada lado: -1 es toda del primer equipo, 1 toda del segundo. */
	va: number;
	/** Gente de cada equipo adentro ahora mismo. */
	hay: [number, number];
}
/** Segundos que tarda una persona sola en voltear una zona neutral, y cuánta gente de más ayuda. */
export const TOMA = 8, AYUDAN = 3;
/** Puntos por segundo de cada zona propia. */
const PAGA = 1;

export function ponerZonas(p: Partida) {
	const l = (p.mundo.datos.lugares.zonas ?? []) as (Punto & { nombre: string; r: number })[];
	p.zonas = p.reglas.zonas ? l.map((q) => ({ x: q.x, y: q.y, z: q.z, r: q.r, nombre: q.nombre, dueno: -1, va: 0, hay: [0, 0] })) : [];
}
/** Quien va volando no toma zonas: por eso se puede ganar sin subirse a nada. */
export const enTierra = (p: Partida, j: Jugador) => { if (!j.en) return true; const c = p.carros.find((q) => q.id === j.en); return !!c && !tipoDe(c).vuela; };
export const dentro = (q: Zona, x: number, y: number, z: number) => Math.hypot(q.x - x, q.z - z) < q.r && y > q.y - 4 && y < q.y + 7;

export function zonas(p: Partida) {
	p.zonas.forEach((q, n) => {
		q.hay = [0, 0];
		for (const j of p.jugadores) if (j.vivo && j.equipo >= 0 && dentro(q, j.x, j.y, j.z) && enTierra(p, j)) q.hay[j.equipo]++;
		const d = Math.max(-AYUDAN, Math.min(AYUDAN, q.hay[1] - q.hay[0])), antes = q.va;
		// Una persona va a paso normal y cada una de más suma la mitad.
		if (d) q.va = Math.max(-1, Math.min(1, q.va + (Math.sign(d) * (1 + (Math.abs(d) - 1) * 0.5) * DT) / TOMA));
		else if (!q.hay[0] && !q.hay[1]) { const meta = q.dueno < 0 ? 0 : q.dueno ? 1 : -1; q.va += Math.max(-DT / 14, Math.min(DT / 14, meta - q.va)); }
		if (q.dueno >= 0 && Math.sign(antes) !== Math.sign(q.va || (q.dueno ? -1 : 1)) && (q.dueno ? q.va <= 0 : q.va >= 0)) { avisa(p, n, -1, q.dueno); q.dueno = -1; }
		const gana = q.va >= 1 ? 1 : q.va <= -1 ? 0 : -1;
		if (gana >= 0 && gana !== q.dueno) { q.dueno = gana; avisa(p, n, gana, gana); for (const j of p.jugadores) if (j.vivo && j.equipo === gana && dentro(q, j.x, j.y, j.z) && enTierra(p, j)) j.tomas++; }
		if (q.dueno >= 0 && p.t % 60 === 0) p.puntos[q.dueno] += PAGA;
	});
}
function avisa(p: Partida, n: number, equipo: number, de: number) { p.eventos.push({ tipo: 'zona', n, equipo, de }); }

/** Dónde sale alguien: en su base o en una zona suya que no le estén quitando. */
export function nacer(p: Partida, j: Jugador): Punto {
	const base = p.mundo.datos.aparecer.filter((s) => s.equipo === j.equipo), z = p.azar, mias = p.zonas.filter((q) => segura(q, j.equipo));
	let q: Zona | undefined;
	if (j.pide > 0) q = mias.find((o) => o === p.zonas[j.pide - 1]);
	else if (j.pide < 0 && mias.length && z.n() < 0.72) {
		// Sola escoge la que esté más cerca de algo por tomar.
		const falta = p.zonas.filter((o) => o.dueno !== j.equipo), lejos = (o: Zona) => Math.min(...falta.map((f) => Math.hypot(f.x - o.x, f.z - o.z)), 400) + z.n() * 40;
		q = mias.map((o) => ({ o, d: lejos(o) })).sort((a, b) => a.d - b.d)[0].o;
	}
	if (q) for (let k = 0; k < 14; k++) {
		const a = z.n() * Math.PI * 2, r = q.r * (0.75 + z.n() * 0.7), x = q.x + Math.cos(a) * r, w = q.z + Math.sin(a) * r, y = p.mundo.piso(x, q.y + 0.6, w);
		if (y < q.y - 3.2 || p.mundo.ocupado(x, y + 0.02, w, CUERPO.radio + 0.15, CUERPO.alto) || p.carros.some((c) => c.vuelve <= 0 && Math.hypot(c.x - x, c.z - w) < 3.5)) continue;
		return { x, y, z: w, giro: Math.atan2(x, w) };
	}
	return z.de(base.filter((s) => !p.jugadores.some((o) => o.vivo && Math.hypot(o.x - s.x, o.z - s.z) < 1.5)).length ? base.filter((s) => !p.jugadores.some((o) => o.vivo && Math.hypot(o.x - s.x, o.z - s.z) < 1.5)) : base);
}
export const segura = (q: Zona, equipo: number) => q.dueno === equipo && Math.abs(q.va) > 0.85 && !q.hay[1 - equipo];
