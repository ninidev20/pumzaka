// Cómo maneja un bot: busca a quién echarle el carro, dobla con tiempo y sale de reversa si se clava.
import type { Azar } from './azar';
import type { Caminos } from './caminos';
import { segura } from './zonas';
import { artillero, boca, carroDe, guardado, tipoDe, type Carro } from './carros';
import { CANON } from './datos';
import { enemigos, type Entrada, type Jugador, type Partida } from './partida';

const corto = (a: number) => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };

export class Volante {
	private ruta: { n: number }[] = [];
	private atasco = 0; private reversa = 0; private intentos = 0;
	private presa = 0; private mira = 0;
	private errG = 0; private errA = 0;
	private doblo = 1;
	/** Segundos que se quiere quedar en el carro. */
	private ganas = 0;
	private era = 0;

	constructor(private azar: Azar) {}

	/** Cambia la entrada si va en un carro. Devuelve true si no le toca usar su propia arma. */
	decidir(p: Partida, caminos: Caminos, j: Jugador, e: Entrada, tiembla: number): boolean {
		const c = carroDe(p, j);
		if (!c) { this.era = 0; return false; }
		if (this.era !== c.id) { this.era = c.id; this.ganas = 40 + this.azar.n() * 50; this.ruta = []; this.atasco = this.reversa = this.intentos = 0; this.presa = 0; }
		this.ganas -= 1 / 60;
		if (j.puesto > 0) {
			// De pasajero: si nadie maneja, se pasa al timón; si el carro se está muriendo, salta.
			if (!c.gente[0]) e.saltar = p.t % 20 < 3;
			if (c.vida < tipoDe(c).vida * 0.16 && p.t % 30 === 0) e.usar = true;
		}
		if ((p.t + j.id * 3) % 30 === 0) this.escoger(p, c, j);
		const o = this.presa ? p.jugadores.find((q) => q.id === this.presa && q.vivo) : undefined;
		if (j.puesto === 0 && tipoDe(c).vuela) { this.volar(p, c, j, e, o, tiembla); return true; }
		if (j.puesto === 0) this.manejar(p, caminos, c, j, e, o);
		if (artillero(c) === j.puesto) this.apuntar(p, c, e, o, tiembla);
		return !tipoDe(c).puestos[j.puesto].fuera;
	}

	/** Zona a la que va, y el lado por el que le da vueltas. */
	private zona = -1; private ronda = 1; private sale = 0;
	/** La que más conviene: por tomar, cerca, y que no le toque a medio equipo. */
	private escogerZona(p: Partida, c: Carro, j: Jugador) {
		let m = -1, nota = -Infinity;
		p.zonas.forEach((q, i) => { const n = (segura(q, j.equipo) ? -90 : 0) - Math.hypot(q.x - c.x, q.z - c.z) + this.azar.n() * 70 - q.hay[j.equipo] * 14; if (n > nota) { nota = n; m = i; } });
		this.zona = m;
	}
	/** Bots pilotos: suben, buscan a quién darle, tiran cuando lo tienen de frente y no se estrellan contra la antena. */
	private volar(p: Partida, c: Carro, j: Jugador, e: Entrada, o: Jugador | undefined, tiembla: number) {
		const t = tipoDe(c), h = t.vuela === 'heli', dt = 1 / 60;
		if (this.zona < 0 || p.t % 600 === 0) { this.escogerZona(p, c, j); this.ronda = this.azar.n() < 0.5 ? -1 : 1; }
		if (c.vida < t.vida * 0.22 && c.y > 6 && p.t % 30 === 0) { e.usar = true; return; }
		if ((this.ganas <= 0 && h && c.y < 16) || this.ganas < -25) { if (p.t % 30 === 0) e.usar = true; }
		const q = p.zonas[this.zona], X = o ? o.x : (q?.x ?? 0), Y = o ? o.y + 1 : (q?.y ?? 0) + 4, Z = o ? o.z : (q?.z ?? 0), dx = X - c.x, dz = Z - c.z, d = Math.hypot(dx, dz) || 1;
		if (p.t % 24 === 0) { this.errG = (this.azar.n() + this.azar.n() - 1) * tiembla * 1.3; this.errA = (this.azar.n() + this.azar.n() - 1) * tiembla * 0.8; }
		// Un rayo hacia adelante: si algo tapa, sube.
		const [ax, ay, az] = [-Math.sin(c.giro), 0, -Math.cos(c.giro)], v = Math.hypot(c.vx, c.vz), tapa = !!p.mundo.rayo(c.x, c.y + 0.6, c.z, ax, ay, az, h ? 7 + v * 1.1 : 34);
		const ve = !!o && p.mundo.ve(c.x, c.y + 1, c.z, o.x, o.y + 1.2, o.z), piso = p.mundo.piso(c.x, c.y, c.z);
		this.mira = ve ? this.mira + dt : 0;
		if (h) {
			const quiere = 13 + (c.id % 3) * 2.5, alto = c.y - Math.max(0, piso === -Infinity ? 0 : piso);
			const g = Math.atan2(-(dx + (o ? o.vx * d / 48 : 0)), -(dz + (o ? o.vz * d / 48 : 0)));
			e.giro = g + this.errG; e.alza = Math.atan2(Y - c.y - 1.2, d) + this.errA;
			e.saltar = tapa || alto < quiere - 1.5; e.agachar = !e.saltar && alto > quiere + 2.5;
			e.mz = tapa && alto < 9 ? -0.4 : d > 30 ? 1 : d < 17 ? -0.7 : 0.15; e.mx = d < 45 ? this.ronda * 0.8 : 0;
			if (p.t % 200 === j.id % 200) this.ronda *= -1;
			e.disparar = ve && this.mira > 0.55 && d < 62 && Math.abs(corto(g - c.giro)) < 0.3 && p.t % 150 < 95;
			return;
		}
		e.mz = 1;
		if (c.suelo) { e.giro = c.giro; e.alza = 0.12; e.mx = 0; this.sale = 2.4; if (v < 1 && (this.atasco += dt) > 5) { this.atasco = 0; e.usar = true; } return; }
		this.atasco = 0; this.sale -= dt;
		// Pasa por encima, se aleja y da la vuelta para la otra pasada.
		if (this.sale > 0) { e.giro = c.giro; e.alza = 0.42; return; }
		if (d < 20) { this.sale = 1.5 + this.azar.n(); e.giro = c.giro; e.alza = 0.4; return; }
		const g = Math.atan2(-(dx + (o ? o.vx * d / 95 : 0)), -(dz + (o ? o.vz * d / 95 : 0))), da = Math.abs(corto(g - c.giro));
		e.giro = g + this.errG;
		const crucero = Math.max(-0.4, Math.min(0.4, (19 + (c.id % 4) * 2 - c.y) * 0.05));
		e.alza = o && da < 0.35 && d < 85 ? Math.atan2(Y - c.y - 1, d) + this.errA : crucero;
		if (tapa || c.y < 6.5) e.alza = 0.6;
		e.disparar = ve && da < 0.12 && d < 85 && d > 16;
	}

	private escoger(p: Partida, c: Carro, j: Jugador) {
		let mejor = 0, nota = -Infinity;
		for (const o of p.jugadores) {
			if (!o.vivo || !enemigos(j, o)) continue;
			const d = Math.hypot(o.x - c.x, o.z - c.z), ve = d < (tipoDe(c).vuela ? 90 : 60) && p.mundo.ve(c.x, c.y + 1.9, c.z, o.x, o.y + 1.1, o.z), alto = Math.abs(o.y - c.y) > 1.6;
			const n = -d + (ve ? 26 : 0) + (o.id === this.presa ? 8 : 0) - (alto && c.clase === 'pickup' ? 70 : 0) + (o.en && c.clase === 'tanque' ? 10 : 0) - (c.clase === 'tanque' && o.y - c.y > 9 ? 60 : 0);
			// En el mapa grande nadie cruza la isla detrás de uno solo.
			if (p.zonas.length && d > (tipoDe(c).vuela ? 95 : 48)) continue;
			if (n > nota) { nota = n; mejor = o.id; }
		}
		this.presa = mejor;
	}

	private manejar(p: Partida, caminos: Caminos, c: Carro, j: Jugador, e: Entrada, o?: Jugador) {
		const t = tipoDe(c), v = Math.hypot(c.vx, c.vz), g = caminos.carros, dt = 1 / 60;
		if (c.vida < t.vida * 0.16 || (this.ganas <= 0 && v < 5) || this.intentos > 5) { if (p.t % 30 === 0) e.usar = true; }
		// En territorios lleva a su gente hasta la zona; el pickup la deja y el tanque se queda.
		if (p.zonas.length && (this.zona < 0 || p.t % 300 === j.id % 300)) this.escogerZona(p, c, j);
		const zo = p.zonas[this.zona], enZona = !!zo && Math.hypot(zo.x - c.x, zo.z - c.z) < zo.r - 1;
		if (enZona && c.clase === 'pickup' && !o && v < 7 && p.t % 30 === 0) e.usar = true;
		if (this.reversa > 0) { this.reversa -= dt; e.mz = -1; e.mx = this.doblo; return; }
		let tx = c.x, tz = c.z, directo = false;
		const d = o ? Math.hypot(o.x - c.x, o.z - c.z) : 99;
		if (o && Math.abs(o.y - c.y) < 1.4 && d < 34 && this.libre(p, c, o.x, o.z)) {
			const s = Math.min(1, d / Math.max(8, v)); tx = o.x + o.vx * s; tz = o.z + o.vz * s; directo = true; this.ruta = [];
		} else {
			if (!this.ruta.length) {
				const n = g.nodos[this.azar.entero(g.nodos.length)], q = zo ? (o && Math.hypot(o.x - c.x, o.z - c.z) < 30 ? o : { x: zo.x + (this.azar.n() - 0.5) * zo.r, y: zo.y, z: zo.z + (this.azar.n() - 0.5) * zo.r }) : o && this.azar.n() < 0.7 ? o : n;
				this.ruta = g.ruta(g.cercano(c.x, c.y, c.z), g.cercano(q.x, zo ? q.y : Math.min(q.y, 1), q.z), 1.3);
			}
			// Mira unos metros adelante en la ruta: más lejos mientras más rápido va.
			while (this.ruta.length > 1) { const n = g.nodos[this.ruta[0].n]; if (Math.hypot(n.x - c.x, n.z - c.z) < 3.2 + v * 0.28) this.ruta.shift(); else break; }
			const s = this.ruta[0] && g.nodos[this.ruta[0].n];
			if (s) { tx = s.x; tz = s.z; if (Math.hypot(tx - c.x, tz - c.z) < 3.4) this.ruta = []; else if (Math.hypot(tx - c.x, tz - c.z) > 16) this.ruta = []; }
		}
		const dg = corto(Math.atan2(-(tx - c.x), -(tz - c.z)) - c.giro), a = Math.abs(dg);
		e.mx = Math.max(-1, Math.min(1, -dg * 2.4));
		e.mz = c.clase === 'tanque' ? (a > 1 ? 0 : 1) : a > 1.3 ? 0.45 : a > 0.6 ? 0.7 : 1;
		if (c.clase === 'pickup') { e.saltar = a > 1.2 && v > 10; e.agachar = directo && a < 0.16 && d > 7 && c.turbo > 0.3; }
		// El tanque pelea de lejos: se planta cuando ya lo tiene a tiro.
		if (c.clase === 'tanque' && o && directo && d < 22 && d > 9) e.mz = 0;
		if (enZona && !(o && directo && c.clase === 'pickup')) e.mz = 0;
		if (v < 1.2 && e.mz !== 0) this.atasco += dt; else { this.atasco = 0; if (v > 6) this.intentos = 0; }
		if (this.atasco > 0.7) { this.atasco = 0; this.intentos++; this.reversa = 0.7 + this.azar.n() * 0.7; this.doblo = dg > 0 ? 1 : -1; this.ruta = []; }
	}
	/** Ancho libre en línea recta: tres rayos bajitos. */
	private libre(p: Partida, c: Carro, x: number, z: number) {
		const dx = x - c.x, dz = z - c.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
		for (const w of [-0.9, 0, 0.9]) if (!p.mundo.ve(c.x + nx * w, c.y + 0.75, c.z + nz * w, x + nx * w * 0.4, c.y + 0.75, z + nz * w * 0.4)) return false;
		return true;
	}

	private apuntar(p: Partida, c: Carro, e: Entrada, o: Jugador | undefined, tiembla: number) {
		e.giro = c.giro; e.alza = 0; e.disparar = false;
		if (!o) { this.mira = 0; return; }
		const [bx, by, bz] = boca(c), d = Math.hypot(o.x - bx, o.z - bz) || 1, t = d / CANON.v, mete = guardado(p, o), py = o.y + (mete ? 0.7 : 0.4);
		if (p.t % 24 === 0) { this.errG = (this.azar.n() + this.azar.n() - 1) * tiembla * 0.8; this.errA = (this.azar.n() + this.azar.n() - 1) * tiembla * 0.4; }
		e.giro = Math.atan2(-(o.x + o.vx * t - bx), -(o.z + o.vz * t - bz)) + this.errG;
		e.alza = Math.atan2(py - by, d) + this.errA;
		const ve = p.mundo.ve(bx, by, bz, o.x, o.y + 1.1, o.z);
		this.mira = ve ? this.mira + 1 / 60 : 0;
		e.disparar = this.mira > 0.5 && d > 5 && Math.abs(corto(e.giro - c.torre)) < 0.05 + 0.8 / d;
	}
}
