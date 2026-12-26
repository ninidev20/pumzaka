// Helicópteros y avionetas de juguete. Se vuela con la mirada: la nave va hacia donde ves, sin palancas ni
// caídas en picada. Igual que manejar, es una función sola que da siempre el mismo recorrido.
import { DT } from './datos';
import { altoRampa } from './mapa';
import { anuncia, tipoDe, type Carro } from './carros';
import type { Entrada, Jugador, Partida } from './partida';

/** Hasta dónde se sube, y cuánto se puede salir de la isla antes de que la nave dé la vuelta sola. */
export const TECHO = 46, AFUERA = 26;
const corto = (a: number) => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
const tope = (v: number, a: number) => Math.max(-a, Math.min(a, v));
const suave = (r: number, dt: number) => 1 - Math.exp(-r * dt);
type Mando = Pick<Entrada, 'mx' | 'mz' | 'giro' | 'alza' | 'saltar' | 'agachar'>;

/** Más allá de la orilla el mando se tuerce de vuelta a la isla. Devuelve el giro que toca, o null. */
function regresa(p: Partida, c: Carro): number | null {
	const [x0, z0, x1, z1] = p.mundo.datos.limites;
	if (c.x > x0 - AFUERA && c.x < x1 + AFUERA && c.z > z0 - AFUERA && c.z < z1 + AFUERA) return null;
	return Math.atan2(c.x, c.z);
}
export function pilotar(p: Partida, c: Carro, e: Mando, quien: Jugador | null, dt = DT) {
	const t = tipoDe(c);
	c.movido = p.t;
	c.choco = Math.max(0, c.choco - dt);
	if (t.vuela === 'heli') heli(p, c, e, quien, dt); else avion(p, c, e, quien, dt);
	c.x += c.vx * dt; c.z += c.vz * dt;
	const posada = contraMapa(p, c, quien);
	const piso = p.mundo.piso(c.x, c.y + 0.9, c.z), ny = c.y + c.vy * dt;
	if (ny <= piso) {
		const golpe = -c.vy;
		if (!c.suelo && golpe > 8.5) golpear(p, c, quien, golpe - 5, c.x, piso, c.z);
		c.y = piso; c.vy = 0; c.suelo = true;
	} else { c.y = ny; c.suelo = posada || ny - piso < 0.06; }
	if (c.y > TECHO) { c.y = TECHO; c.vy = Math.min(0, c.vy); }
}
function golpear(p: Partida, c: Carro, quien: Jugador | null, v: number, x: number, y: number, z: number) {
	if (p.previa || c.choco > 0) return;
	c.choco = 0.35;
	anuncia(p, 'choca', c, quien?.id ?? 0, Math.min(40, v * 1.4), x, y + 0.6, z);
	c.vida -= v * 13;
	if (c.vida <= 0) c.vida = 0;
}
/** Contra paredes y copas: sale por donde menos falte y rebota. Es de juguete: un toque no la revienta. */
function contraMapa(p: Partida, c: Carro, quien: Jugador | null): boolean {
	let posada = false;
	const t = tipoDe(c), s = Math.sin(c.giro), k = Math.cos(c.giro), R = t.radio;
	for (const f of t.discos) {
		let cx = c.x + s * f, cz = c.z + k * f;
		for (const b of p.mundo.cerca(cx - R, cz - R, cx + R, cz + R)) {
			if (b.mat === 'invisible') continue;
			const qx = Math.max(b.x0, Math.min(b.x1, cx)), qz = Math.max(b.z0, Math.min(b.z1, cz)), alto = b.rampa ? altoRampa(b, qx, qz) : b.y1;
			if (b.y0 >= c.y + t.alto || alto - c.y <= 0.5) continue;
			let nx = cx - qx, nz = cz - qz, d = Math.hypot(nx, nz);
			if (d >= R) continue;
			// Si viene de arriba y apenas entra en el techo, se posa en vez de salir de lado.
			if (alto - c.y < 1.1 && c.vy < 1) { c.y = alto; if (c.vy < -8.5) golpear(p, c, quien, -c.vy - 5, cx, alto, cz); c.vy = 0; posada = true; continue; }
			if (d < 1e-4) { const l = [cx - b.x0, b.x1 - cx, cz - b.z0, b.z1 - cz], i = l.indexOf(Math.min(...l)); nx = i === 0 ? -1 : i === 1 ? 1 : 0; nz = i === 2 ? -1 : i === 3 ? 1 : 0; d = -l[i]; } else { nx /= d; nz /= d; }
			c.x += nx * (R - d); cx += nx * (R - d); c.z += nz * (R - d); cz += nz * (R - d);
			const vn = c.vx * nx + c.vz * nz;
			if (vn < 0) { if (vn < -6) golpear(p, c, quien, -vn - 3, cx - nx * R, c.y + 1, cz - nz * R); c.vx -= nx * vn * 1.6; c.vz -= nz * vn * 1.6; if (t.vuela === 'avion') { c.giro = Math.atan2(-c.vx, -c.vz); c.vy = Math.max(c.vy, 3); } }
		}
	}
	return posada;
}

/** Mira para girar, palanca para avanzar y de lado, saltar sube y agacharse baja. Suelto, se queda quieto en el aire. */
function heli(p: Partida, c: Carro, e: Mando, quien: Jugador | null, dt: number) {
	const t = tipoDe(c), vuelve = regresa(p, c);
	c.turbo += ((quien ? 1 : 0) - c.turbo) * suave(1.6, dt);
	const lista = c.turbo > 0.55, g = quien ? (vuelve ?? e.giro) : c.giro;
	const quiere = lista ? tope(corto(g - c.giro) * 4, t.gira) : 0;
	c.gv += (quiere - c.gv) * suave(6, dt);
	c.giro = corto(c.giro + c.gv * dt);
	const s = Math.sin(c.giro), k = Math.cos(c.giro);
	let mz = quien && !(c.suelo && !e.saltar) ? (vuelve === null ? e.mz : 1) : 0, mx = quien && !c.suelo ? e.mx : 0;
	const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
	const vf = mz * (mz > 0 ? t.v : t.atras), vl = mx * t.v * 0.62, q = suave(c.suelo ? 6 : l > 0.1 ? 1.5 : 1.1, dt), ax = c.vx, az = c.vz;
	c.vx += (-s * vf + k * vl - c.vx) * q; c.vz += (-k * vf - s * vl - c.vz) * q;
	const vy = !quien ? -5 : !lista ? (c.suelo ? 0 : -3) : e.saltar ? 7.5 : e.agachar ? -7 : 0;
	c.vy += (vy - c.vy) * suave(quien ? 3.4 : 1.2, dt);
	// Se inclina hacia donde acelera: baja la trompa para avanzar.
	const f = -((c.vx - ax) * s + (c.vz - az) * k) / dt, r = ((c.vx - ax) * k - (c.vz - az) * s) / dt, va = -c.vx * s - c.vz * k, vd = c.vx * k - c.vz * s;
	c.cabeceo += (tope(-f * 0.012 - va * 0.013, 0.36) * (c.suelo ? 0 : 1) - c.cabeceo) * suave(4, dt);
	c.ladea += (tope(r * 0.014 + vd * 0.016 - c.gv * 0.06, 0.4) * (c.suelo ? 0 : 1) - c.ladea) * suave(4, dt);
}

/** La avioneta sigue la cruz: siempre va hacia adelante, dobla hacia donde miras y la palanca es el motor. */
function avion(p: Partida, c: Carro, e: Mando, quien: Jugador | null, dt: number) {
	const t = tipoDe(c), vuelve = regresa(p, c);
	let v = Math.hypot(c.vx, c.vy, c.vz);
	const s0 = Math.sin(c.giro), k0 = Math.cos(c.giro), adelante = -c.vx * s0 - c.vz * k0;
	if (c.suelo) {
		// En la pista: acelera, frena y dobla como carro. Con rapidez y la mirada arriba, despega.
		const meta = quien ? (e.mz > 0 ? t.v * 1.05 : e.mz < 0 ? -3 : Math.max(0, adelante - 2)) : 0, r = (e.mz > 0 && quien ? t.acelera : 9) * dt;
		v = adelante + tope(meta - adelante, r);
		c.gv += (-e.mx * 1.3 * Math.min(1, Math.abs(v) / 3) * Math.sign(v || 1) * (quien ? 1 : 0) - c.gv) * suave(8, dt);
		c.giro = corto(c.giro + c.gv * dt);
		const s = Math.sin(c.giro), k = Math.cos(c.giro);
		c.vx = -s * v; c.vz = -k * v;
		c.vy = quien && v > 12.5 && e.alza > -0.03 ? Math.max(c.vy, 3.4) : 0;
		c.turbo = Math.max(0, Math.min(1, v / t.v));
		c.cabeceo += ((c.vy > 0 ? 0.2 : 0) - c.cabeceo) * suave(5, dt); c.ladea += (0 - c.ladea) * suave(6, dt);
		return;
	}
	const motor = quien ? (e.mz > 0.2 ? 1 : e.mz < -0.2 ? 0.52 : 0.78) : 0.45;
	c.turbo += (motor - c.turbo) * suave(1.4, dt);
	const g = quien ? (vuelve ?? e.giro) : c.giro, dg = corto(g - c.giro);
	c.gv += (tope(dg * 2.6, t.gira) - c.gv) * suave(4, dt);
	c.giro = corto(c.giro + c.gv * dt);
	// La trompa busca la altura de la mirada; sin velocidad no sube.
	const lenta = v < 9.5, a = quien ? (vuelve !== null ? 0.05 : Math.max(-0.95, Math.min(0.75, e.alza))) : -0.22, quiereA = lenta ? Math.min(a, -0.25) : c.y > TECHO - 5 ? Math.min(a, 0) : a;
	// Recién despegada o rozando el piso, sube sola mientras no mires hacia abajo.
	const meta = quien && !lenta && e.alza > -0.12 && c.y - p.mundo.piso(c.x, c.y + 0.5, c.z) < 7 ? Math.max(quiereA, 0.24) : quiereA;
	c.cabeceo += tope((meta - c.cabeceo) * 3, 1.15) * dt;
	v += (t.v * c.turbo * 1.15 - v) * suave(0.9, dt) - Math.sin(c.cabeceo) * 7 * dt;
	v = Math.max(6, Math.min(t.v * 1.5, v));
	const h = Math.cos(c.cabeceo), q = suave(5, dt);
	c.vx += (-Math.sin(c.giro) * h * v - c.vx) * q; c.vz += (-Math.cos(c.giro) * h * v - c.vz) * q; c.vy += (Math.sin(c.cabeceo) * v - c.vy) * q;
	c.ladea += (tope(-c.gv * 0.62, 1.05) - c.ladea) * suave(5, dt);
}
