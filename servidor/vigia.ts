// Revisión de puntería. No castiga a nadie: mide lo que una mano casi nunca hace y, si se junta mucho, deja
// el caso para que lo mire una persona. Solo guarda cuentas, nunca la partida.
import { altoOjos, enemigos, type Entrada, type Jugador, type Partida } from '../src/nucleo/partida';

export interface Informe { tiros: number; golpes: number; cabezas: number; /** Tiros tras un giro brusco que terminan clavados. */ tirones: number; tirosCon: number; /** Tics con la cruz clavada en alguien que se mueve. */ pegado: number; cerca: number; /** Tics desde que ve a alguien hasta que le da. */ reaccion: number }
interface Ojo { giro: number; alza: number; error: number; g: number[]; e: number[]; ve: Map<number, number>; de: Map<number, number>; r: number[]; i: Informe }
const corto = (a: number) => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
const grado = Math.PI / 180;

export class Vigia {
	private l = new Map<number, Ojo>();
	private ojo(id: number) { let o = this.l.get(id); if (!o) this.l.set(id, (o = { giro: 0, alza: 0, error: 9, g: [], e: [], ve: new Map(), de: new Map(), r: [], i: { tiros: 0, golpes: 0, cabezas: 0, tirones: 0, tirosCon: 0, pegado: 0, cerca: 0, reaccion: 0 } })); return o; }
	/** Tras cada tic, por cada persona. `visto` es el momento que tenía en pantalla. */
	mira(p: Partida, j: Jugador, e: Entrada | undefined) {
		const o = this.ojo(j.id);
		if (!j.vivo) { o.ve.clear(); o.de.clear(); o.g = []; o.e = []; return; }
		const oy = j.y + altoOjos(j), giro = Math.abs(corto(j.giro - o.giro)) + Math.abs(j.alza - o.alza);
		let error = 9, movil = 0;
		for (const q of p.jugadores) {
			if (q === j || !q.vivo || !enemigos(j, q)) continue;
			const v = (e?.visto !== undefined && p.donde?.(j, q, e.visto)) || q, dx = v.x - j.x, dz = v.z - j.z, h = Math.hypot(dx, dz);
			if (h > 60 || h < 1.5) continue;
			const G = Math.atan2(-dx, -dz), lado = Math.abs(corto(G - j.giro));
			// Lo mejor de la cabeza y del pecho: a cualquiera de los dos se puede clavar un programa.
			const d = Math.min(...[0.52, 0.72, 0.92].map((k) => Math.hypot(lado * Math.cos(j.alza), Math.atan2(v.y + q.alto * k - oy, h) - j.alza)));
			const seVe = d < 40 * grado && p.mundo.ve(j.x, oy, j.z, v.x, v.y + q.alto * 0.7, v.z);
			if (!seVe) { o.ve.delete(q.id); o.de.delete(q.id); continue; }
			if (!o.ve.has(q.id)) o.ve.set(q.id, p.t);
			const antes = o.de.get(q.id);
			o.de.set(q.id, G);
			if (d < error) { error = d; movil = antes === undefined ? 0 : Math.abs(corto(G - antes)) * 60; }
		}
		if (error < 6 * grado && movil > 5 * grado) { o.i.cerca++; if (error < 0.35 * grado) o.i.pegado++; }
		o.g.push(giro); o.e.push(error); if (o.g.length > 7) { o.g.shift(); o.e.shift(); }
		for (const q of p.eventos) {
			if (q.tipo === 'disparo' && q.id === j.id && !q.eco) { o.i.tiros++; if (error < 8 * grado) { o.i.tirosCon++; if (o.g.reduce((a, b) => a + b, 0) > 11 * grado && Math.max(...o.e) > 9 * grado && error < 0.6 * grado) o.i.tirones++; } }
			else if (q.tipo === 'golpe' && q.de === j.id && q.a !== j.id) { o.i.golpes++; if (q.cabeza) o.i.cabezas++; const t = o.ve.get(q.a); if (t !== undefined && t > 0) { o.r.push(p.t - t); o.ve.set(q.a, -1); } }
		}
		o.giro = j.giro; o.alza = j.alza; o.error = error;
	}
	/** Lo medido de alguien, y se olvida. */
	informe(id: number): Informe | null { const o = this.l.get(id); if (!o) return null; const r = o.r.filter((v) => v >= 0).sort((a, b) => a - b); this.l.delete(id); return { ...o.i, reaccion: r.length >= 6 ? r[r.length >> 1] : 0 }; }
}
/** Qué se sale de lo humano. Con dos señales o más, el caso queda para revisar. */
export function senales(i: Informe): string[] {
	const r: string[] = [];
	if (i.tiros < 40) return r;
	if (i.golpes / i.tiros > 0.72) r.push('acierta casi todo');
	if (i.golpes >= 20 && i.cabezas / i.golpes > 0.6) r.push('casi todo a la cabeza');
	if (i.cerca >= 200 && i.pegado / i.cerca > 0.25) r.push('la cruz va pegada a la gente');
	if (i.tirosCon >= 25 && i.tirones / i.tirosCon > 0.22) r.push('gira de golpe y cae clavado');
	if (i.reaccion && i.reaccion < 5) r.push('reacciona antes que nadie');
	return r;
}
