// Por dónde caminan los zombis. Un solo campo de distancias para toda la horda: cada quien baja hacia la
// persona más cercana, y así veinte cuestan casi lo mismo que uno.
import type { Caminos } from './caminos';
import { QUIETO, type Entrada, type Jugador, type Partida } from './partida';
import { estorbo } from './obras';
import { enPie, gente, ZOMBIS } from './zombis';

interface Memoria { x: number; z: number; atasco: number; lejos: number; nodo: number; sigue: number; brinca: number }

export class Manada {
	private campo: Float32Array | null = null;
	private memoria = new Map<number, Memoria>();

	/** Lo que quiere hacer cada zombi en este tic. */
	decidir(p: Partida, c: Caminos, m: Map<number, Entrada | Entrada[]>) {
		const g = gente(p).filter(enPie);
		if (p.t % 20 === 1 || !this.campo) this.campo = g.length ? c.distancias(g.flatMap((j) => c.alrededor(j.x, j.y, j.z))) : null;
		const z = p.jugadores.filter((j) => j.zombi && j.vivo);
		for (const j of z) m.set(j.id, this.uno(p, c, j, z, g));
	}
	private uno(p: Partida, c: Caminos, j: Jugador, z: Jugador[], g: Jugador[]): Entrada {
		const e: Entrada = { ...QUIETO, giro: j.giro }, t = ZOMBIS[(j.zombi || 1) as 1];
		let q = this.memoria.get(j.id);
		if (!q || j.saca > 0) { q = { x: j.x, z: j.z, atasco: 0, lejos: 0, nodo: -1, sigue: -1, brinca: 0 }; this.memoria.set(j.id, q); }
		let o: Jugador | undefined, d = Infinity;
		for (const k of g) { const l = Math.hypot(k.x - j.x, (k.y - j.y) * 2, k.z - j.z); if (l < d) { d = l; o = k; } }
		if (!o || j.saca > 0) return e;
		let wx = 0, wz = 0;
		const dx = o.x - j.x, dz = o.z - j.z, h = Math.hypot(dx, dz) || 1, derecho = h < 12 && Math.abs(o.y - j.y) < 0.7 && (p.t + j.id) % 4 !== 0 ? q.sigue === -2 : h < 12 && Math.abs(o.y - j.y) < 0.7 && this.libre(p, j, o);
		if (derecho) { q.sigue = -2; wx = dx / h; wz = dz / h; if (h < t.alcance * 0.6) wx = wz = 0; }
		else {
			if (q.sigue < 0 || (p.t + j.id) % 10 === 0) { q.nodo = c.cercano(j.x, j.y, j.z); q.sigue = this.campo ? c.baja(this.campo, q.nodo) : -1; }
			if (q.sigue >= 0) {
				let n = c.nodos[q.sigue];
				if (Math.hypot(n.x - j.x, n.z - j.z) < 0.5 && Math.abs(n.y - j.y) < 1 && this.campo) { q.sigue = c.baja(this.campo, q.sigue); if (q.sigue >= 0) n = c.nodos[q.sigue]; }
				const nx = n.x - j.x, nz = n.z - j.z, l = Math.hypot(nx, nz) || 1;
				wx = nx / l; wz = nz / l;
				if (n.y - j.y > 0.6 && l < 1.9 && j.suelo) q.brinca = 0.25;
			}
		}
		// Una barricada o una torreta en el camino: a manotazos con ella.
		const tabla = p.obras.length && (wx || wz) ? estorbo(p, j, wx, wz) : undefined;
		// Que no caminen unos dentro de otros.
		for (const k of z) {
			if (k === j || Math.abs(k.y - j.y) > 1.5) continue;
			const ax = j.x - k.x, az = j.z - k.z, l = Math.hypot(ax, az), r = 0.52 * (j.talla + k.talla);
			if (l < r) { const f = (1 - l / r) * 1.5, s = l > 0.01 ? 1 / l : 0; wx += (s ? ax * s : Math.sin(j.id * 2.4)) * f; wz += (s ? az * s : Math.cos(j.id * 2.4)) * f; }
		}
		// Atascado: brinca, y si lleva mucho rato perdido se mete por otra puerta.
		if (Math.hypot(j.x - q.x, j.z - q.z) > 0.7) { q.x = j.x; q.z = j.z; q.atasco = 0; } else if (h > t.alcance && j.golpea <= 0) q.atasco += 1 / 60;
		if (tabla) q.atasco = 0;
		if (q.atasco > 0.8 && p.t % 45 === j.id % 45) q.brinca = 0.25;
		if (q.atasco > 7 && d > 6) { j.y = -99; q.atasco = 0; }
		if (q.brinca > 0) { q.brinca -= 1 / 60; e.saltar = true; }
		// En el aire no corrige: el trampolín ya sabe adónde lo manda.
		if (!j.suelo && Math.hypot(j.vx, j.vz) > 1) wx = wz = 0;
		const l = Math.hypot(wx, wz);
		if (l > 1) { wx /= l; wz /= l; }
		// Voltea sin girar de golpe.
		const meta = tabla ? Math.atan2(-(tabla.x - j.x), -(tabla.z - j.z)) : h < 4 ? Math.atan2(-dx, -dz) : l > 0.1 ? Math.atan2(-wx, -wz) : j.giro, dg = Math.atan2(Math.sin(meta - j.giro), Math.cos(meta - j.giro));
		e.giro = j.giro + Math.max(-0.13, Math.min(0.13, dg * 0.2));
		const s = Math.sin(e.giro), k = Math.cos(e.giro);
		e.mx = wx * k - wz * s;
		e.mz = -wx * s - wz * k;
		e.disparar = !!tabla || (h < t.alcance && Math.abs(o.y - j.y) < 1.4 * t.talla);
		e.lanzar = j.zombi === 4 && h < 6.5 && Math.abs(o.y - j.y) < 1;
		return e;
	}
	/** Si puede ir en línea recta sin caerse ni chocar. */
	private libre(p: Partida, j: Jugador, o: Jugador) {
		const dx = o.x - j.x, dz = o.z - j.z, l = Math.hypot(dx, dz) || 1, lx = (-dz / l) * 0.36, lz = (dx / l) * 0.36;
		if (!p.mundo.ve(j.x + lx, j.y + 0.65, j.z + lz, o.x + lx, o.y + 0.65, o.z + lz) || !p.mundo.ve(j.x - lx, j.y + 0.65, j.z - lz, o.x - lx, o.y + 0.65, o.z - lz)) return false;
		for (let k = 1; k < l; k++) if (j.y - p.mundo.piso(j.x + (dx / l) * k, j.y + 0.6, j.z + (dz / l) * k) > 0.9) return false;
		return true;
	}
}
