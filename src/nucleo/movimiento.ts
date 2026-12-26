// Cómo se mueve un cuerpo. Es una función sola y sin azar porque en línea el navegador la repite para
// que tus pasos respondan al instante, y el servidor la corre con lo mismo y llega al mismo sitio.
import { altoRampa, type Mundo } from './mapa';
import { CUERPO, DT, MARCHA } from './datos';

export interface Cuerpo {
	x: number; y: number; z: number;
	vx: number; vy: number; vz: number;
	suelo: boolean;
	alto: number;
	/** Segundos que le quedan a la barrida, y descanso antes de la otra. */
	barre: number;
	descanso: number;
	/** Segundos desde que dejó el piso, para perdonar el salto tardío. */
	coyote: number;
	/** Segundos que se recuerda el salto pedido antes de caer. */
	pideSalto: number;
	teniaSalto: boolean;
	teniaAgacha: boolean;
	/** Con el paraguas abierto: se abre solo si mantienes saltar en una caída larga. */
	planea: boolean;
}
export interface Pasos {
	/** Lados y adelante, de -1 a 1. */
	mx: number; mz: number;
	giro: number;
	saltar: boolean;
	agachar: boolean;
}
export const cuerpoNuevo = (): Cuerpo => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, suelo: true, alto: CUERPO.alto, barre: 0, descanso: 0, coyote: 0, pideSalto: 0, teniaSalto: false, teniaAgacha: false, planea: false });

/** Lo que pasó en el paso, para sonar y dibujar. */
export const HECHO = { salto: false, caida: 0, barrida: false, trampolin: false };

export function mover(m: Mundo, c: Cuerpo, e: Pasos, paso: number, dt = DT) {
	HECHO.salto = HECHO.barrida = HECHO.trampolin = false;
	HECHO.caida = 0;
	let mx = e.mx, mz = e.mz;
	const l = Math.hypot(mx, mz);
	if (l > 1) { mx /= l; mz /= l; }
	const s = Math.sin(e.giro), k = Math.cos(e.giro);
	const dx = mx * k - mz * s, dz = -mx * s - mz * k;
	const rapidez = Math.hypot(c.vx, c.vz);

	c.descanso = Math.max(0, c.descanso - dt);
	c.pideSalto = e.saltar && !c.teniaSalto ? 0.12 : Math.max(0, c.pideSalto - dt);
	const pideBarrer = e.agachar && !c.teniaAgacha;
	c.teniaSalto = e.saltar;
	c.teniaAgacha = e.agachar;

	if (pideBarrer && c.suelo && c.descanso <= 0 && rapidez > MARCHA.corre * 0.6) {
		const v = Math.max(MARCHA.barre.v * paso, rapidez);
		c.vx = (c.vx / rapidez) * v;
		c.vz = (c.vz / rapidez) * v;
		c.barre = MARCHA.barre.dura;
		HECHO.barrida = true;
	}
	if (c.barre > 0) {
		c.barre = e.agachar ? c.barre - dt : 0;
		if (c.barre <= 0) { c.barre = 0; c.descanso = MARCHA.barre.descanso; }
	}

	// Alto: se agacha al momento y solo se para si cabe.
	if (e.agachar || c.barre > 0) c.alto = CUERPO.agachado;
	else if (c.alto < CUERPO.alto && !m.ocupado(c.x, c.y, c.z, CUERPO.radio, CUERPO.alto)) c.alto = CUERPO.alto;
	const bajo = c.alto < CUERPO.alto;

	if (c.suelo) {
		if (c.barre > 0) {
			const f = Math.max(0, 1 - MARCHA.barre.frena * dt);
			c.vx = c.vx * f + dx * 6 * dt;
			c.vz = c.vz * f + dz * 6 * dt;
		} else {
			const f = Math.max(0, 1 - MARCHA.frena * dt);
			c.vx *= f;
			c.vz *= f;
			acelerar(c, dx, dz, (bajo ? MARCHA.agacha : MARCHA.corre) * paso * Math.min(1, l), MARCHA.acelera * dt);
		}
	} else acelerar(c, dx, dz, (c.planea ? 10.5 : MARCHA.corre * paso) * Math.min(1, l), (c.planea ? 15 : MARCHA.aire) * dt);

	c.coyote = c.suelo ? 0 : c.coyote + dt;
	if (c.pideSalto > 0 && (c.suelo || (c.coyote < 0.1 && c.vy <= 0))) {
		c.vy = MARCHA.salto;
		c.suelo = false;
		c.coyote = 1;
		c.pideSalto = 0;
		c.barre = 0;
		HECHO.salto = true;
	}
	const pegado = c.suelo;
	c.vy = Math.max(-MARCHA.tope, c.vy - MARCHA.gravedad * dt);
	c.planea = !c.suelo && e.saltar && (c.planea || c.vy < -11);
	if (c.planea) { c.vy += (-5.4 - c.vy) * Math.min(1, dt * 9); if (rapidez > 11) { c.vx *= 1 - dt * 1.5; c.vz *= 1 - dt * 1.5; } }
	const caia = c.vy;

	eje(m, c, c.vx * dt, 0);
	eje(m, c, c.vz * dt, 1);

	// Vertical.
	const R = CUERPO.radio, antes = c.y;
	c.y += c.vy * dt;
	c.suelo = false;
	for (const b of m.cerca(c.x - R, c.z - R, c.x + R, c.z + R)) {
		if (c.x + R <= b.x0 || c.x - R >= b.x1 || c.z + R <= b.z0 || c.z - R >= b.z1) continue;
		const a = b.rampa ? altoRampa(b, c.x, c.z) : b.y1;
		if (c.y < a && antes >= a - (b.rampa ? CUERPO.escalon : 0.02) && c.vy <= 0) { c.y = a; c.vy = 0; c.suelo = true; }
		else if (c.vy > 0 && c.y + c.alto > b.y0 && antes + c.alto <= b.y0 + 0.02) { c.y = b.y0 - c.alto; c.vy = 0; }
	}
	// Bajar escalones y rampas sin despegarse.
	if (!c.suelo && pegado && c.vy <= 0) {
		let h = -Infinity;
		for (const b of m.cerca(c.x - R, c.z - R, c.x + R, c.z + R)) {
			if (c.x + R <= b.x0 || c.x - R >= b.x1 || c.z + R <= b.z0 || c.z - R >= b.z1) continue;
			const a = b.rampa ? altoRampa(b, c.x, c.z) : b.y1;
			if (a <= antes + 0.02 && a > h) h = a;
		}
		if (antes - h <= CUERPO.escalon) { c.y = h; c.vy = 0; c.suelo = true; }
	}
	if (c.suelo) c.planea = false;
	if (c.suelo && !pegado) HECHO.caida = -caia;
	for (const t of m.datos.trampolines) if (c.suelo && Math.abs(c.y - t.y) < 0.5 && Math.hypot(c.x - t.x, c.z - t.z) < t.r) {
		c.vx = t.vx; c.vy = t.vy; c.vz = t.vz;
		c.suelo = false;
		c.coyote = 1;
		HECHO.trampolin = true;
	}
}

function acelerar(c: Cuerpo, dx: number, dz: number, tope: number, cuanto: number) {
	const va = c.vx * dx + c.vz * dz, d = Math.hypot(dx, dz);
	if (d < 0.01) return;
	const falta = tope - va / d;
	if (falta <= 0) return;
	const a = Math.min(cuanto, falta) / d;
	c.vx += dx * a;
	c.vz += dz * a;
}

function eje(m: Mundo, c: Cuerpo, d: number, cual: 0 | 1) {
	if (d === 0) return;
	const R = CUERPO.radio, era = cual === 0 ? c.x : c.z;
	if (cual === 0) c.x += d; else c.z += d;
	for (const b of [...m.cerca(c.x - R, c.z - R, c.x + R, c.z + R)]) {
		if (c.x + R <= b.x0 || c.x - R >= b.x1 || c.z + R <= b.z0 || c.z - R >= b.z1 || c.y + c.alto <= b.y0 + 0.001) continue;
		const a = b.rampa ? altoRampa(b, c.x, c.z) : b.y1;
		if (c.y >= a - 0.001) continue;
		if (b.rampa && a - c.y <= CUERPO.escalon) { c.y = a; continue; }
		if (a - c.y <= CUERPO.escalon && (c.suelo || c.vy <= 0) && !m.ocupado(c.x, a, c.z, R, c.alto)) { c.y = a; continue; }
		const b0 = (cual === 0 ? b.x0 : b.z0) - R - 0.0005, b1 = (cual === 0 ? b.x1 : b.z1) + R + 0.0005;
		let sale = d > 0 ? b0 : b1;
		// Si ya estaba metido en el bloque (lo apretaron contra una rampa), sale por el lado más cerca o se queda:
		// nunca aparece del otro lado de la pared.
		if (Math.abs(sale - era) > Math.abs(d) + 0.02) { sale = era - b0 < b1 - era ? b0 : b1; if (Math.abs(sale - era) > 0.45) sale = era; }
		if (cual === 0) { c.x = sale; c.vx = 0; } else { c.z = sale; c.vz = 0; }
	}
}
