// Un bot juega con las mismas manos que una persona: devuelve una Entrada y no toca el estado.
// Ve solo lo que tiene delante, tarda en reaccionar y su puntería tiembla según el nivel.
import { Azar } from './azar';
import { aLaMano, bando, carroDe, guardado, hasta, tipoDe, type Carro } from './carros';
import { ARMAS, GRANADA, type TipoArma } from './datos';
import { cargaDe, enCasa } from './objetivos';
import { dentro, segura } from './zonas';
import type { Caminos } from './caminos';
import { Volante } from './volante';
import { noCompra, puestoCerca, type Venta } from './zombis';
import { altoOjos, armaDe, enemigos, QUIETO, type Entrada, type Jugador, type Partida } from './partida';

export interface Nivel {
	/** Segundos en darse cuenta. */
	reaccion: number;
	/** Error de puntería en radianes. */
	tiembla: number;
	/** Qué tan rápido lleva la mira al blanco. */
	gira: number;
	/** Metros a los que ve. */
	vista: number;
	/** Descanso entre ráfagas. */
	pausa: number;
}
export const NIVELES: Record<'suave' | 'normal' | 'bravo', Nivel> = {
	suave: { reaccion: 0.62, tiembla: 0.085, gira: 4.2, vista: 34, pausa: 0.75 },
	normal: { reaccion: 0.4, tiembla: 0.052, gira: 6.5, vista: 48, pausa: 0.42 },
	bravo: { reaccion: 0.22, tiembla: 0.026, gira: 10, vista: 70, pausa: 0.2 }
};

export class Bot {
	private azar: Azar;
	private ruta: { n: number; modo: number }[] = [];
	private meta = -1;
	private atasco = 0;
	private antes = { x: 0, z: 0 };
	private blanco = 0;
	private visto = 0;
	private perdido = 0;
	private donde = { x: 0, y: 0, z: 0 };
	private errG = 0; private errA = 0;
	private lado = 1; private cambiaLado = 0;
	private rafaga = 0; private pausa = 0;
	private giro = 0; private alza = 0;
	private estabaVivo = false;
	private piensa: number;
	private salta = 0;
	private bailara = 0;
	private bombas = 0;
	/** En los modos con objetivo, unos atacan y otros cuidan. */
	private cuida: boolean;
	private volante: Volante;
	/** El carro que va a buscar, y hasta cuándo insiste. */
	private antoja = 0; private insiste = 0;

	constructor(readonly id: number, public nivel: Nivel, semilla: number) {
		this.azar = new Azar(semilla);
		this.piensa = id % 10;
		this.cuida = this.azar.n() < 0.35;
		this.volante = new Volante(this.azar);
	}

	decidir(p: Partida, c: Caminos): Entrada {
		const j = p.jugadores.find((q) => q.id === this.id)!, e: Entrada = { ...QUIETO };
		if (!j.vivo) { this.estabaVivo = false; return e; }
		const dt = 1 / 60, z = this.azar;
		if (!this.estabaVivo) {
			this.estabaVivo = true;
			this.giro = j.giro; this.alza = 0; this.ruta = []; this.meta = -1; this.blanco = 0; this.bailara = 0;
			this.antoja = 0; this.insiste = p.carros.length && z.n() < 0.8 ? (p.zonas.length ? 24 : 16) : 0;
			this.antes = { x: j.x, z: j.z };
		}
		if (j.en && this.volante.decidir(p, c, j, e, this.nivel.tiembla)) { this.giro = e.giro; this.alza = e.alza; this.blanco = 0; return e; }
		const ojos = j.y + altoOjos(j);
		// Mirar alrededor se hace cada tantos tics y repartido: con muchos bots no se juntan en el mismo.
		if ((p.t + this.piensa) % 8 === 0) this.buscar(p, j, ojos);
		const o = this.blanco ? p.jugadores.find((q) => q.id === this.blanco && q.vivo) : undefined;
		if (this.blanco && !o) {
			// Lo eliminó: a veces lo celebra si no hay nadie más.
			if (p.caidos.some((k) => k.de === j.id && k.t < 0.1 && Math.hypot(k.x - j.x, k.z - j.z) < 9) && z.n() < 0.25) this.bailara = 1.8;
			this.blanco = 0;
		}
		let ve = false;
		if (o) {
			const k = this.enCarro(p, o), b = k ?? o;
			ve = p.mundo.ve(j.x, ojos, j.z, b.x, k ? k.y + 1.3 : o.y + o.alto * 0.7, b.z);
			if (ve) { this.visto += dt; this.perdido = 0; this.donde = { x: b.x, y: k ? k.y - 0.25 : o.y, z: b.z }; }
			else { this.perdido += dt; if (this.perdido > 2.5) this.blanco = 0; }
		}
		const d = o ? Math.hypot(o.x - j.x, o.y - j.y, o.z - j.z) : 99;

		// Adónde va.
		if (this.bailara > 0 && !o) {
			this.bailara -= dt;
			e.bailar = j.baile === 0 && j.suelo;
			e.giro = j.giro;
			e.alza = 0;
			return e;
		}
		if (!j.en) this.andar(p, c, j, e, o, ve, d);
		if (p.carros.length && !j.en) this.antojarse(p, j, e, dt);

		// Adónde mira.
		let g: number, a: number;
		if (o && (ve || this.perdido < 0.8)) {
			const w = ARMAS[j.armas[j.arma]], t = w.cohete ? d / w.cohete.v : 0;
			const px = this.donde.x + o.vx * t, py = this.donde.y + (w.cohete ? (o.suelo ? 0.25 : o.alto * 0.5) : o.alto * 0.68), pz = this.donde.z + o.vz * t;
			if ((p.t + this.piensa) % 14 === 0) {
				const m = this.nivel.tiembla * (1 + Math.min(1, Math.hypot(o.vx, o.vz) / 8)) * (this.visto < 1 ? 1.7 - this.visto * 0.7 : 1);
				this.errG = (z.n() + z.n() - 1) * m;
				this.errA = (z.n() + z.n() - 1) * m * 0.7;
			}
			g = Math.atan2(-(px - j.x), -(pz - j.z)) + this.errG;
			a = Math.atan2(py - ojos, Math.hypot(px - j.x, pz - j.z)) + this.errA;
		} else if (Math.hypot(j.vx, j.vz) > 1) { g = Math.atan2(-j.vx, -j.vz) + Math.sin(p.t * 0.013 + this.id) * 0.5; a = Math.sin(p.t * 0.02 + this.id * 2) * 0.07; }
		else { g = this.giro + 0.02; a = 0; }
		const dg = corto(g - this.giro), v = this.nivel.gira * dt;
		this.giro += Math.max(-v * 1.6, Math.min(v * 1.6, dg * Math.min(1, v * 2.4)));
		this.alza += Math.max(-v, Math.min(v, (a - this.alza) * Math.min(1, v * 2.4)));
		// Caminar se decidió en el mundo; aquí se pasa a lados y adelante según la mirada.
		const s = Math.sin(this.giro), k = Math.cos(this.giro), wx = e.mx, wz = e.mz;
		e.mx = wx * k - wz * s;
		e.mz = -wx * s - wz * k;
		e.giro = this.giro;
		e.alza = this.alza;

		// Armas.
		const w = armaDe(j), tipo = j.armas[j.arma];
		if (o && ve) {
			const quiere = this.escoger(j, d, !!this.enCarro(p, o));
			if (quiere !== tipo && j.enfria <= 0 && this.visto < 0.5) e.arma = j.armas.indexOf(quiere);
			e.apuntar = tipo === 'sniper' || (tipo !== 'bazuca' && tipo !== 'escopeta' && d > 14);
			const listo = this.visto > this.nivel.reaccion && Math.abs(corto(g - this.giro)) < 0.05 + 0.5 / d && (tipo !== 'sniper' || j.mira > 0.95);
			this.pausa -= dt;
			if (listo && this.pausa <= 0) {
				const otra = j.armas.findIndex((q) => q !== 'bazuca');
				if (tipo === 'bazuca' && d < 4 && otra >= 0) e.arma = otra;
				else e.disparar = w.seguido || p.t % 8 < 4;
				this.rafaga += dt;
				if (this.rafaga > (tipo === 'metralleta' || tipo === 'rifle' || tipo === 'pistola' ? 0.55 + this.azar.n() * 0.02 : 0.1)) { this.rafaga = 0; this.pausa = this.nivel.pausa * (0.6 + z.n() * 0.8); }
			}
		} else {
			this.rafaga = 0;
			if (j.balas[j.arma] < w.cargador * 0.5) e.recargar = true;
			else if (p.t % 90 === this.piensa) { const a = j.armas.indexOf(this.escoger(j, 13, false)); if (a !== j.arma) e.arma = a; }
			// Se le escondió: una granada por donde lo vio.
			if (o && this.perdido > 0.35 && this.perdido < 1.4 && j.granadas > 0 && j.enfria <= 0) {
				const l = Math.hypot(this.donde.x - j.x, this.donde.z - j.z);
				if (l > 7 && l < 21) {
					if (!this.bombas) this.bombas = z.n() < 0.35 ? 1 : 2;
					if (this.bombas === 1) { const g2 = Math.atan2(-(this.donde.x - j.x), -(this.donde.z - j.z)); this.giro = g2; e.giro = g2; e.alza = Math.min(0.7, 0.5 * Math.asin(Math.min(1, (l * 20) / GRANADA.v ** 2))) - 0.02; e.lanzar = true; this.bombas = 2; }
				}
			}
		}
		if (ve) this.bombas = 0;
		if (p.horda && p.t % 20 === this.piensa) { const s = puestoCerca(p, j); if (s && this.antojo(p, j) === s) e.usar = true; }
		return e;
	}

	/** El arma que más conviene a esa distancia, de las que trae. */
	private escoger(j: Jugador, d: number, carro: boolean): TipoArma {
		const nota = (a: TipoArma) => carro && a === 'bazuca' ? (d > 4.5 ? 12 : 0.5) : a === 'pistola' ? 2 : a === 'sniper' ? (d > 26 ? 9 : 1) : a === 'bazuca' ? (d > 6.5 && d < 20 && this.id % 3 === 0 ? 8 : 0.5) : a === 'escopeta' ? (d < 8 ? 7 : d < 12 ? 3 : 0.8) : a === 'rifle' ? (d > 13 ? 6 : 4.6) : a === 'metralleta' ? (d < 24 ? 5 : 3.5) : 2;
		return j.armas.reduce((m, a) => (nota(a) > nota(m) ? a : m));
	}

	/** Si a alguien solo se le puede dar a través del carro. */
	private enCarro(p: Partida, o: Jugador) { return o.en && guardado(p, o) ? carroDe(p, o) : undefined; }
	/** A buscar un carro libre, y a quitarse si viene uno encima. */
	private antojarse(p: Partida, j: Jugador, e: Entrada, dt: number) {
		for (const c of p.carros) {
			if (c.vuelve > 0 || Math.hypot(c.vx, c.vz) < 7) continue;
			const dx = j.x - c.x, dz = j.z - c.z, d = Math.hypot(dx, dz), v = Math.hypot(c.vx, c.vz), va = (c.vx * dx + c.vz * dz) / (d * v || 1), b = bando(p, c);
			if (d > 13 || va < 0.86 || b === j.equipo || Math.abs(c.y - j.y) > 1.8) continue;
			// De lado y barriéndose, hacia donde ya le queda más cerca la salida.
			const s = Math.sign(-c.vz * dx + c.vx * dz) || this.lado;
			e.mx = (-c.vz / v) * s; e.mz = (c.vx / v) * s;
			if (d < 7) e.agachar = p.t % 40 < 30;
			return;
		}
		if (this.insiste <= 0) { if (p.t % 240 === this.piensa * 7 && this.azar.n() < 0.5) this.insiste = 12; return; }
		this.insiste -= dt;
		if (!this.antoja || p.t % 60 === this.piensa) {
			let m: Carro | undefined, n = p.zonas.length ? 62 : 34;
			for (const c of p.carros) {
				const b = bando(p, c), d = hasta(c, j.x, j.y, j.z) + (c.gente[0] ? 6 : 0) - (p.zonas.length && c.clase !== 'pickup' ? 24 : 0);
				if (c.vuelve > 0 || (b >= 0 && b !== j.equipo) || !c.gente.includes(0) || c.vida < tipoDe(c).vida * 0.4 || Math.hypot(c.vx, c.vz) > 6 || (c.gente[0] && d > 14)) continue;
				if (d < n) { n = d; m = c; }
			}
			this.antoja = m?.id ?? 0;
		}
		if (this.antoja && p.t % 12 === this.piensa && aLaMano(p, j)) { e.usar = true; this.insiste = 0; }
	}
	private buscar(p: Partida, j: Jugador, ojos: number) {
		let mejor = 0, nota = 0;
		for (const o of p.jugadores) {
			if (o === j || !o.vivo || !enemigos(j, o)) continue;
			const dx = o.x - j.x, dy = o.y - j.y, dz = o.z - j.z, d = Math.hypot(dx, dy, dz);
			if (d > this.nivel.vista) continue;
			const cara = (-Math.sin(this.giro) * dx - Math.cos(this.giro) * dz) / (Math.hypot(dx, dz) || 1);
			const leDio = j.ultimo === o.id && j.sano < 1.2;
			if (cara < 0.35 && !leDio && !(d < 5)) continue;
			const k = this.enCarro(p, o);
			if (!p.mundo.ve(j.x, ojos, j.z, o.x, k ? k.y + 1.3 : o.y + o.alto * 0.75, o.z)) continue;
			const n = 1 / (d + 4) + (o.id === this.blanco ? 0.04 : 0) + (leDio ? 0.08 : 0);
			if (n > nota) { nota = n; mejor = o.id; }
		}
		if (mejor && mejor !== this.blanco && (!this.blanco || this.perdido > 0.3 || nota > 0.12)) { this.blanco = mejor; this.visto = 0; this.perdido = 0; }
	}

	private andar(p: Partida, c: Caminos, j: Jugador, e: Entrada, o: Jugador | undefined, ve: boolean, d: number) {
		const z = this.azar, dt = 1 / 60;
		if (Math.hypot(j.x - this.antes.x, j.z - this.antes.z) > 0.6) { this.antes = { x: j.x, z: j.z }; this.atasco = 0; }
		else this.atasco += dt;
		if (this.ruta.length === 0 || this.atasco > 1.1) {
			if (this.atasco > 1.1) { this.atasco = 0; this.salta = 0.2; }
			const aqui = c.cercano(j.x, j.y, j.z);
			this.meta = this.elegir(p, c, j, o);
			this.ruta = c.ruta(aqui, this.meta);
			if (!this.ruta.length && aqui >= 0) this.ruta = [{ n: aqui, modo: 0 }];
		}
		let wx = 0, wz = 0;
		const s = this.ruta[0], ancho = c.paso > 1;
		if (s) {
			const n = c.nodos[s.n], dx = n.x - j.x, dz = n.z - j.z, l = Math.hypot(dx, dz);
			if (l < (s.modo === 1 ? 0.35 : ancho ? 0.9 : 0.6) && Math.abs(n.y - j.y) < 1) this.ruta.shift();
			else if (l > 7 && s.modo !== 3) this.ruta = [];
			else if (s.modo === 3 && !j.suelo) { /* va volando */ }
			else { wx = dx / (l || 1); wz = dz / (l || 1); }
			if (s.modo === 1 && j.suelo && l < 1.9) e.saltar = p.t % 6 < 3;
		}
		if (o && ve && !(p.cosas.length && cargaDe(p, j))) {
			this.cambiaLado -= dt;
			if (this.cambiaLado <= 0) { this.lado = z.n() < 0.5 ? -1 : 1; this.cambiaLado = 0.35 + z.n() * 0.9; if (z.n() < 0.16) this.salta = 0.1; }
			const dx = (o.x - j.x) / (d || 1), dz = (o.z - j.z) / (d || 1), sniper = j.armas[j.arma] === 'sniper';
			const tira = sniper ? 0 : d > 15 ? 0.7 : d < 6 ? -0.6 : 0.1;
			const lx = -dz * this.lado + dx * tira, lz = dx * this.lado + dz * tira;
			// Solo pelea de lado si ahí hay piso; si no, sigue su camino.
			const h = p.mundo.piso(j.x + lx * 1.2, j.y + 0.6, j.z + lz * 1.2);
			if (h > j.y - 1.2) { wx = lx; wz = lz; if (sniper && j.mira > 0.5) { wx *= 0.3; wz *= 0.3; } }
			else this.lado *= -1;
		} else if (j.suelo && this.ruta.length > 5 && z.n() < 0.006) e.agachar = true;
		if (j.barre > 0) e.agachar = true;
		if (this.salta > 0) { this.salta -= dt; e.saltar = true; }
		e.mx = wx;
		e.mz = wz;
	}

	/** Contra la horda: primero levantar, después comprar. */
	private compania(p: Partida, j: Jugador): { x: number; y: number; z: number } | null {
		const t = p.jugadores.find((q) => q !== j && !q.zombi && q.vivo && q.derribo > 0);
		if (t && (Math.hypot(t.x - j.x, t.z - j.z) < 16 || this.azar.n() < 0.6)) return t;
		const quiere = this.antojo(p, j);
		if (quiere) return quiere;
		const o = p.jugadores.find((q) => q !== j && !q.zombi && !q.bot && q.vivo);
		return o && Math.hypot(o.x - j.x, o.z - j.z) > 11 ? { x: o.x + this.azar.entre(-4, 4), y: o.y, z: o.z + this.azar.entre(-4, 4) } : null;
	}
	private antojo(p: Partida, j: Jugador) {
		const larga = j.armas.some((a) => a === 'rifle' || a === 'metralleta'), l: Venta[] = larga ? (j.vidaMax > 100 ? ['taller'] : ['botiquin', 'taller']) : ['metralleta', 'rifle', ...(j.armas.includes('escopeta') ? [] : ['escopeta' as const])];
		for (const v of l) if (!noCompra(j, v)) { const s = p.mundo.datos.lugares.puestos?.find((q) => q.vende === v); if (s) return s; }
		return null;
	}

	private zona = -1;
	/** Va a la zona que más conviene y se queda adentro hasta voltearla; algunos se quedan cuidando. */
	private territorio(p: Partida, j: Jugador): { x: number; y: number; z: number } | null {
		const z = this.azar, aqui = p.zonas.findIndex((q) => dentro(q, j.x, j.y, j.z));
		if (aqui >= 0 && (!segura(p.zonas[aqui], j.equipo) || (this.cuida && z.n() < 0.8))) this.zona = aqui;
		else if (this.zona < 0 || segura(p.zonas[this.zona], j.equipo) || z.n() < 0.08) {
			let nota = -Infinity;
			p.zonas.forEach((q, i) => {
				const n = (segura(q, j.equipo) ? -110 : q.dueno === j.equipo ? 18 : 0) - Math.hypot(q.x - j.x, q.z - j.z) - q.hay[j.equipo] * 9 + z.n() * 45;
				if (n > nota) { nota = n; this.zona = i; }
			});
		}
		const q = p.zonas[this.zona], a = z.n() * Math.PI * 2, r = q.r * (0.25 + z.n() * 0.55);
		return { x: q.x + Math.cos(a) * r, y: q.y, z: q.z + Math.sin(a) * r };
	}
	/** Adónde ir por el objetivo del modo, o null para pelear por ahí. */
	private mision(p: Partida, j: Jugador): { x: number; y: number; z: number } | null {
		if (p.zonas.length) return this.territorio(p, j);
		const z = this.azar, mia = cargaDe(p, j), cerca = (q: { x: number; y: number; z: number }, r: number) => ({ x: q.x + z.entre(-r, r), y: q.y, z: q.z + z.entre(-r, r) });
		if (p.reglas.cosa === 'bola') {
			const b = p.cosas[0], d = p.jugadores.find((q) => q.id === b.lleva);
			if (mia) { const s = z.de(p.mundo.datos.aparecer); return s; }
			if (d && d.equipo === j.equipo) return z.n() < 0.7 ? cerca(d, 6) : null;
			return b;
		}
		const propia = p.cosas.find((q) => q.equipo === j.equipo), ajena = p.cosas.find((q) => q.equipo !== j.equipo);
		if (!propia || !ajena) return null;
		if (mia) return enCasa(propia) || z.n() < 0.5 ? { x: propia.bx, y: propia.by, z: propia.bz } : propia;
		if (!enCasa(propia) && (this.cuida || z.n() < 0.4)) return propia;
		if (this.cuida) return z.n() < 0.6 ? cerca({ x: propia.bx, y: propia.by, z: propia.bz }, 9) : null;
		if (ajena.lleva) { const a = p.jugadores.find((q) => q.id === ajena.lleva); if (a) return cerca(a, 4); }
		return z.n() < 0.85 ? ajena : null;
	}

	/** A la bulla: donde suena o donde lo vio por última vez; si no, a cualquier parte. */
	private elegir(p: Partida, c: Caminos, j: Jugador, o?: Jugador): number {
		const z = this.azar, va = p.cosas.length || (p.zonas.length && !(this.antoja && this.insiste > 0)) ? this.mision(p, j) : this.antoja && this.insiste > 0 ? (p.carros.find((q) => q.id === this.antoja) ?? null) : p.horda ? this.compania(p, j) : null;
		if (va) return c.cercano(va.x, va.y, va.z);
		if (o || this.perdido > 0) if (Math.hypot(this.donde.x - j.x, this.donde.z - j.z) > 3) return c.cercano(this.donde.x, this.donde.y, this.donde.z);
		const vivos = p.jugadores.filter((q) => q !== j && q.vivo && enemigos(j, q));
		if (vivos.length && z.n() < 0.55) { const q = z.de(vivos); return c.cercano(q.x + z.entre(-6, 6), q.y, q.z + z.entre(-6, 6)); }
		return z.entero(c.nodos.length);
	}
}
const corto = (a: number) => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
