// Pickups y tanques. El manejo es una función sola, igual que caminar: el navegador la repite para que el
// timón responda al instante y el servidor llega al mismo sitio. Divertido antes que realista: no se voltean.
import { CANON, CUERPO, DT, FERIA, PELOTA } from './datos';
import { G } from './galas';
import { altoRampa, type Mundo, type Punto } from './mapa';
import { pilotar } from './vuelo';
import { danar, despachar, empujar, enemigos, matar, rumbo, type Causa, type Entrada, type Jugador, type Partida } from './partida';

export type ClaseCarro = 'pickup' | 'tanque' | 'heli' | 'avion';
export interface TipoCarro {
	nombre: string;
	vida: number;
	/** Metros por segundo hacia adelante y en reversa. */
	v: number; atras: number;
	acelera: number;
	/** Radianes por segundo con el timón a fondo. */
	gira: number;
	/** Qué tan rápido deja de irse de lado. */
	agarre: number;
	masa: number;
	alto: number;
	/** Medio ancho y medio largo. */
	medio: [number, number];
	/** Para chocar es una fila de discos: dónde va cada uno a lo largo, y su radio. */
	discos: number[]; radio: number;
	/** Media trocha y media distancia entre ejes. */
	eje: [number, number];
	/** Para las balas son cajas: x0 y0 z0 x1 y1 z1, vistas desde el carro. */
	cajas: number[][];
	/** El primero maneja. Quien va por fuera se ve y le pueden dar. */
	puestos: { x: number; y: number; z: number; fuera: boolean }[];
	/** Cuánto le duelen las balas, las explosiones y los choques. */
	balas: number; fuego: number;
	/** Daño al atropellar por cada metro por segundo que pase de `roce`. */
	atropella: number; roce: number;
	/** Las que vuelan. */
	vuela?: 'heli' | 'avion';
}
export const CARROS: Record<ClaseCarro, TipoCarro> = {
	pickup: {
		nombre: 'Pickup', vida: 440, v: 17, atras: 8, acelera: 13, gira: 2.35, agarre: 6.2, masa: 1, alto: 1.85, medio: [1, 2.3], discos: [-1.3, 0, 1.3], radio: 1, eje: [0.85, 1.42],
		cajas: [[-1, 0.3, -2.3, 1, 1.15, 2.3], [-0.88, 1.15, -0.95, 0.88, 1.85, 0.5]],
		puestos: [{ x: -0.42, y: 0.35, z: -0.05, fuera: false }, { x: -0.3, y: 0.72, z: 1, fuera: true }, { x: 0.35, y: 0.72, z: 1.75, fuera: true }], balas: 0.4, fuego: 1.25, atropella: 11, roce: 5.5
	},
	tanque: {
		nombre: 'Tanque', vida: 900, v: 8.6, atras: 5.5, acelera: 9, gira: 1.55, agarre: 16, masa: 6, alto: 2.35, medio: [1.5, 2.45], discos: [-1, 0, 1], radio: 1.48, eje: [1.2, 1.7],
		cajas: [[-1.5, 0.15, -2.45, 1.5, 1.4, 2.45], [-0.95, 1.4, -1.1, 0.95, 2.3, 1.25]],
		puestos: [{ x: 0, y: 0.6, z: 0.2, fuera: false }, { x: 0.2, y: 0.8, z: 0.5, fuera: false }], balas: 0.04, fuego: 1.45, atropella: 17, roce: 2.5
	},
	heli: {
		nombre: 'Helicóptero', vida: 330, v: 17, atras: 11, acelera: 9, gira: 2.1, agarre: 1, masa: 0.8, alto: 2.4, medio: [1, 2], discos: [-1, 0.6, 2.4], radio: 1.15, eje: [0.9, 1.1],
		cajas: [[-1, 0.35, -2.2, 1, 1.35, 1.3], [-0.95, 1.35, -1.9, 0.95, 2.35, 1.1], [-0.25, 1.2, 1.1, 0.25, 1.8, 4]],
		puestos: [{ x: 0, y: 0.62, z: -1.05, fuera: false }, { x: -0.86, y: 0.62, z: 0.25, fuera: true }, { x: 0.86, y: 0.62, z: 0.25, fuera: true }], balas: 0.5, fuego: 1.6, atropella: 6, roce: 7, vuela: 'heli'
	},
	avion: {
		nombre: 'Avioneta', vida: 230, v: 23, atras: 3, acelera: 7.5, gira: 1.25, agarre: 1, masa: 0.6, alto: 2.1, medio: [0.75, 2.2], discos: [-1.4, 0.2, 1.8], radio: 0.95, eje: [0.95, 1.2],
		cajas: [[-0.6, 0.45, -2.4, 0.6, 1.5, 2.7], [-3.1, 1.95, -1.5, 3.1, 2.15, -0.2], [-3.1, 0.6, -1.5, 3.1, 0.75, -0.2]],
		puestos: [{ x: 0, y: 0.72, z: 0.15, fuera: false }, { x: 0, y: 0.95, z: 1.15, fuera: true }], balas: 0.62, fuego: 1.9, atropella: 6, roce: 9, vuela: 'avion'
	}
};
export interface Carro {
	id: number; clase: ClaseCarro;
	x: number; y: number; z: number;
	vx: number; vy: number; vz: number;
	giro: number; gv: number;
	/** Trompa hacia arriba y costado hacia abajo, en radianes: salen del piso que pisan las llantas. */
	cabeceo: number; ladea: number;
	suelo: boolean;
	vida: number;
	/** Quién va en cada puesto; 0 es libre. */
	gente: number[];
	/** Hacia dónde apunta el cañón, en el mundo. */
	torre: number; torreA: number;
	enfria: number;
	/** Turbo que queda, de 0 a 1, y si se está usando. */
	turbo: number; soplando: boolean;
	/** Con el freno de mano. */
	derrapa: boolean;
	/** Segundos para volver a salir, si lo reventaron. */
	vuelve: number;
	/** Segundos abandonado lejos de su sitio. */
	solo: number;
	/** Quién le dio de último y hace cuánto. */
	ultimo: number; sano: number;
	/** Descanso de la bocina y del daño por choque. */
	toca: number; choco: number;
	pinta: number; bocina: number;
	nace: Punto;
	/** En qué tic se movió: si nadie lo maneja, rueda solo. */
	movido: number;
}
export const APARECE_CARRO = 14;
/** Desde qué tan cerca se puede uno subir. */
const ALCANCE = 1.7;
const ESCALON = 0.55, GRAVEDAD = 22;
/** Lo que viaja entero para quien maneja o apunta: con esto su navegador sigue desde donde va el servidor. */
export const PIEZAS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'giro', 'gv', 'cabeceo', 'ladea', 'torre', 'torreA', 'enfria', 'turbo'] as const;

export const tipoDe = (c: Carro) => CARROS[c.clase];
const listo = (c: Carro): Omit<Carro, 'id' | 'clase' | 'nace'> => ({
	x: c.nace.x, y: c.nace.y, z: c.nace.z, vx: 0, vy: 0, vz: 0, giro: c.nace.giro ?? 0, gv: 0, cabeceo: 0, ladea: 0, suelo: true, vida: tipoDe(c).vida, gente: tipoDe(c).puestos.map(() => 0), torre: c.nace.giro ?? 0, torreA: 0, enfria: 0,
	turbo: 1, soplando: false, derrapa: false, vuelve: 0, solo: 0, ultimo: 0, sano: 99, toca: 0, choco: 0, pinta: 0, bocina: 0, movido: -1
});
export function ponerCarros(p: Partida) {
	p.carros = p.reglas.carros ? (p.mundo.datos.lugares.carros ?? []).filter((q) => !p.reglas.solo || (p.reglas.solo.includes(q.vende as ClaseCarro) && Math.abs(q.x) < 60)).map((nace, i) => { const c = { id: i + 1, clase: nace.vende as ClaseCarro, nace } as Carro; return Object.assign(c, listo(c)); }) : [];
}
export const carroDe = (p: Partida, j: Jugador) => (j.en ? p.carros.find((c) => c.id === j.en) : undefined);
/** Va metido adentro: ni se ve ni le entran las balas. */
export const guardado = (p: Partida, j: Jugador) => { if (!j.en) return false; const c = carroDe(p, j); return !!c && !tipoDe(c).puestos[j.puesto].fuera; };
/** De qué equipo es quien va arriba, o -1 si está vacío. */
export const bando = (p: Partida, c: Carro) => { for (const id of c.gente) if (id) { const j = p.jugadores.find((q) => q.id === id); if (j) return j.equipo; } return -1; };
export const artillero = (c: Carro) => (c.clase === 'tanque' ? (c.gente[1] ? 1 : 0) : tipoDe(c).vuela ? 0 : -1);

/** Pasa un punto del mundo a como se ve desde el carro. */
const local = (c: Pick<Carro, 'x' | 'z' | 'giro'>, x: number, z: number): [number, number] => { const s = Math.sin(c.giro), k = Math.cos(c.giro), dx = x - c.x, dz = z - c.z; return [dx * k - dz * s, dx * s + dz * k]; };
const mundial = (c: Pick<Carro, 'x' | 'z' | 'giro'>, x: number, z: number): [number, number] => { const s = Math.sin(c.giro), k = Math.cos(c.giro); return [c.x + x * k + z * s, c.z - x * s + z * k]; };
/** Lo que falta para tocar la carrocería. */
export function hasta(c: Carro, x: number, y: number, z: number): number {
	const [a, b] = local(c, x, z), t = tipoDe(c), h = y - c.y;
	return Math.hypot(Math.max(0, Math.abs(a) - t.medio[0]), Math.max(0, -h, h - t.alto), Math.max(0, Math.abs(b) - t.medio[1]));
}
export const CHAPA = { d: 0, nx: 0, ny: 0, nz: 0 };
/** Rayo contra la carrocería. El resultado se reutiliza. */
export function contraCarro(c: { clase: ClaseCarro; x: number; y: number; z: number; giro: number }, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number): typeof CHAPA | null {
	const s = Math.sin(c.giro), k = Math.cos(c.giro), a = ox - c.x, b = oz - c.z, o = [a * k - b * s, oy - c.y, a * s + b * k], d = [dx * k - dz * s, dy, dx * s + dz * k];
	let mejor = max, eje = -1, signo = 0;
	for (const q of CARROS[c.clase].cajas) {
		let n = 0, f = mejor, e = -1, g = 0, no = false;
		for (let i = 0; i < 3; i++) {
			if (Math.abs(d[i]) < 1e-9) { if (o[i] < q[i] || o[i] > q[i + 3]) { no = true; break; } continue; }
			let u = (q[i] - o[i]) / d[i], v = (q[i + 3] - o[i]) / d[i], w = -1;
			if (u > v) { [u, v] = [v, u]; w = 1; }
			if (u > n) { n = u; e = i; g = w; }
			if (v < f) f = v;
			if (n > f) { no = true; break; }
		}
		if (!no && e >= 0 && n < mejor) { mejor = n; eje = e; signo = g; }
	}
	if (eje < 0) return null;
	const nx = eje === 0 ? signo : 0, nz = eje === 2 ? signo : 0;
	CHAPA.d = mejor; CHAPA.nx = nx * k + nz * s; CHAPA.ny = eje === 1 ? signo : 0; CHAPA.nz = -nx * s + nz * k;
	return CHAPA;
}

// ── Manejar ───────────────────────────────────────────────────────────────────────────────────────
/** Un paso de manejo. Las mismas entradas dan siempre el mismo recorrido. */
export function manejar(p: Partida, c: Carro, e: Pick<Entrada, 'mx' | 'mz' | 'saltar' | 'agachar' | 'disparar' | 'giro' | 'alza'>, quien: Jugador | null, dt = DT) {
	if (tipoDe(c).vuela) { pilotar(p, c, e, quien, dt); return; }
	const t = tipoDe(c), m = p.mundo, gas = Math.max(-1, Math.min(1, e.mz)), timon = Math.max(-1, Math.min(1, e.mx)), pickup = c.clase === 'pickup';
	c.movido = p.t;
	let s = Math.sin(c.giro), k = Math.cos(c.giro), vf = -c.vx * s - c.vz * k;
	c.derrapa = pickup && e.saltar && c.suelo;
	c.soplando = pickup && !!quien && gas > 0 && (e.agachar || e.disparar) && c.turbo > (c.soplando ? 0 : 0.12);
	c.turbo = Math.max(0, Math.min(1, c.turbo + (c.soplando ? -dt / 2.4 : dt / 7)));
	if (c.suelo) {
		// El timón: despacio gira poquito, a media marcha es donde más, y a fondo se pone más firme.
		const anda = c.derrapa ? Math.hypot(c.vx, c.vz) : Math.abs(vf), a = anda / t.v, q = pickup ? Math.min(1, anda / 4.5) * (1 - 0.42 * Math.min(1, a)) * Math.sign(vf || 1) : vf < -0.6 ? -1 : 1;
		const quiere = -timon * t.gira * q * (c.derrapa ? 1.5 : 1);
		c.gv += (quiere - c.gv) * (1 - Math.exp(-dt * 11));
	} else c.gv *= Math.exp(-dt * 0.8);
	c.giro += c.gv * dt;
	if (c.giro > Math.PI) c.giro -= Math.PI * 2; else if (c.giro < -Math.PI) c.giro += Math.PI * 2;
	s = Math.sin(c.giro); k = Math.cos(c.giro);
	vf = -c.vx * s - c.vz * k;
	let vl = c.vx * k - c.vz * s;
	if (c.suelo) {
		const tope = (gas >= 0 ? t.v * gas : t.atras * gas) * (c.soplando ? 1.38 : 1), frenando = gas !== 0 && Math.sign(gas) !== Math.sign(vf) && Math.abs(vf) > 0.5;
		const r = (c.derrapa ? 7 : gas === 0 ? (quien ? 5 : 9) : frenando ? 27 : Math.abs(vf) > Math.abs(tope) ? 6 : t.acelera * (c.soplando ? 1.7 : 1)) * dt, meta = c.derrapa ? Math.min(vf, 0) : tope;
		vf += Math.max(-r, Math.min(r, meta - vf));
		vl *= Math.exp(-t.agarre * (c.derrapa ? 0.24 : 1) * dt);
	}
	c.vx = -s * vf + k * vl;
	c.vz = -k * vf - s * vl;
	c.x += c.vx * dt;
	c.z += c.vz * dt;
	c.choco = Math.max(0, c.choco - dt);

	// Contra el mapa: cada disco sale de los bloques que no alcanza a subir.
	for (const f of t.discos) {
		let cx = c.x + s * f, cz = c.z + k * f;
		const R = t.radio;
		for (const b of m.cerca(cx - R, cz - R, cx + R, cz + R)) {
			const qx = Math.max(b.x0, Math.min(b.x1, cx)), qz = Math.max(b.z0, Math.min(b.z1, cz));
			// La altura de la carrocería justo ahí, contando lo empinado que va: así pasa de la rampa a la mesa.
			const base = c.y - Math.sin(c.cabeceo) * ((qx - c.x) * s + (qz - c.z) * k);
			if (b.y0 >= base + t.alto || (b.rampa ? altoRampa(b, qx, qz) : b.y1) - base <= ESCALON) continue;
			let nx = cx - qx, nz = cz - qz, d = Math.hypot(nx, nz);
			if (d >= R) continue;
			if (d < 1e-4) {
				const l = [cx - b.x0, b.x1 - cx, cz - b.z0, b.z1 - cz], i = l.indexOf(Math.min(...l));
				nx = i === 0 ? -1 : i === 1 ? 1 : 0; nz = i === 2 ? -1 : i === 3 ? 1 : 0; d = -l[i];
			} else { nx /= d; nz /= d; }
			c.x += nx * (R - d); cx += nx * (R - d);
			c.z += nz * (R - d); cz += nz * (R - d);
			const vn = c.vx * nx + c.vz * nz;
			if (vn < 0) {
				c.vx -= nx * vn * 1.18; c.vz -= nz * vn * 1.18;
				// Pegar con una punta le endereza el paso: raspa la pared en vez de quedarse clavado.
				c.gv += Math.max(-1.6, Math.min(1.6, (s * f * nz - k * f * nx) * vn * 0.16));
				if (vn < -7 && c.choco <= 0 && !p.previa) { c.choco = 0.4; anuncia(p, 'choca', c, quien?.id ?? 0, -vn, cx - nx * R, c.y + 0.7, cz - nz * R); if (vn < -11) c.vida = Math.max(1, c.vida + (vn + 11) * 5 / t.masa); }
			}
		}
	}
	for (const o of p.carros) if (o !== c && o.vuelve <= 0) contraOtro(p, c, o);

	// Altura: la que piden las cuatro llantas.
	const L = t.eje[1], W = t.eje[0], h = (a: number, b: number) => { const x = c.x + a * k + b * s, z = c.z - a * s + b * k; return m.piso(x, c.y + 0.8, z); };
	const di = h(-W, -L), dd = h(W, -L), ti = h(-W, L), td = h(W, L), del = Math.max(di, dd), tra = Math.max(ti, td), antes = c.y;
	const piso = del === -Infinity ? tra : tra === -Infinity ? del : Math.abs(del - tra) > 1.5 ? Math.max(del, tra) : (del + tra) / 2;
	c.vy -= GRAVEDAD * dt;
	const ny = c.y + c.vy * dt, venia = c.suelo;
	if (ny <= piso || (venia && c.vy < 1.6 && ny - piso < 0.2)) {
		if (!venia && c.vy < -7 && !p.previa) anuncia(p, 'choca', c, quien?.id ?? 0, -c.vy, c.x, c.y, c.z);
		const sube = Math.max(-9, Math.min(9, (piso - antes) / dt));
		c.vy = venia ? c.vy + GRAVEDAD * dt + (sube - c.vy) * 0.28 : 0;
		c.y = piso; c.suelo = true;
	} else { c.y = ny; c.suelo = false; }
	const q = 1 - Math.exp(-dt * (c.suelo ? 24 : 1.2)), alza = c.suelo ? (Math.abs(del - tra) > 1.5 || del === -Infinity || tra === -Infinity ? 0 : Math.atan2(del - tra, L * 2)) : Math.max(-0.4, Math.min(0.4, c.vy * 0.03));
	const lado = c.suelo && Math.abs(di - dd) < 1.2 && Math.abs(ti - td) < 1.2 ? Math.atan2((di + ti - dd - td) / 2, W * 2) : 0;
	c.cabeceo += (alza - c.cabeceo) * q;
	c.ladea += (lado - c.ladea) * q;
}
/** Dos carros que se tocan: se separan y se reparten el golpe según lo que pesan. */
function contraOtro(p: Partida, c: Carro, o: Carro) {
	const t = tipoDe(c), u = tipoDe(o);
	if (Math.hypot(c.x - o.x, c.z - o.z) > t.medio[1] + u.medio[1] + 1 || Math.abs(c.y - o.y) > 1.6) return;
	const s = Math.sin(c.giro), k = Math.cos(c.giro), s2 = Math.sin(o.giro), k2 = Math.cos(o.giro);
	let hondo = 0, nx = 0, nz = 0, px = 0, pz = 0, f0 = 0;
	for (const f of t.discos) for (const g of u.discos) {
		const ax = c.x + s * f, az = c.z + k * f, dx = ax - (o.x + s2 * g), dz = az - (o.z + k2 * g), d = Math.hypot(dx, dz) || 0.01, q = t.radio + u.radio - d;
		if (q > hondo) { hondo = q; nx = dx / d; nz = dz / d; px = ax - nx * t.radio; pz = az - nz * t.radio; f0 = f; }
	}
	if (hondo <= 0) return;
	const parte = u.masa / (t.masa + u.masa);
	c.x += nx * hondo * (p.previa ? parte : Math.max(0.5, parte)); c.z += nz * hondo * (p.previa ? parte : Math.max(0.5, parte));
	const vn = (c.vx - o.vx) * nx + (c.vz - o.vz) * nz;
	if (vn >= 0) return;
	const i = -vn * 1.3;
	c.vx += nx * i * parte; c.vz += nz * i * parte;
	c.gv += Math.max(-1.4, Math.min(1.4, (s * f0 * nz - k * f0 * nx) * vn * 0.12 * parte));
	if (p.previa) return;
	o.vx -= nx * i * (1 - parte); o.vz -= nz * i * (1 - parte);
	if (vn > -4.5 || (c.choco > 0 && o.choco > 0)) return;
	c.choco = o.choco = 0.45;
	const jc = c.gente[0] ? p.jugadores.find((j) => j.id === c.gente[0]) : undefined, jo = o.gente[0] ? p.jugadores.find((j) => j.id === o.gente[0]) : undefined;
	anuncia(p, 'choca', c, jc?.id ?? 0, -vn, px, c.y + 0.8, pz);
	// Quien pega con la trompa sale mejor parado que quien recibe por el costado.
	const punta = (q: Carro, x: number, z: number) => (-Math.sin(q.giro) * x - Math.cos(q.giro) * z > 0.8 ? 0.4 : 1), golpe = (-vn - 3.5) * 9;
	danarCarro(p, o, jc, golpe * (1 - parte) * 2 * punta(o, nx, nz), 'atropello', px, c.y + 0.8, pz);
	danarCarro(p, c, jo, golpe * parte * 2 * punta(c, -nx, -nz), 'atropello', px, c.y + 0.8, pz);
}

// ── Subir, bajar y lo que se hace arriba ──────────────────────────────────────────────────────────
export function sentar(c: Carro, j: Jugador) {
	const q = tipoDe(c).puestos[j.puesto] ?? tipoDe(c).puestos[0], [x, z] = mundial(c, q.x, q.z);
	j.x = x; j.z = z; j.y = c.y + q.y - Math.sin(c.cabeceo) * q.z;
	j.vx = c.vx; j.vy = 0; j.vz = c.vz;
	j.suelo = true; j.alto = CUERPO.alto; j.barre = 0; j.coyote = 0;
}
/** El carro que se puede tomar desde aquí y en qué puesto. */
export function aLaMano(p: Partida, j: Jugador): { c: Carro; puesto: number } | null {
	if (!p.carros.length || j.en || !j.vivo) return null;
	let r: { c: Carro; puesto: number } | null = null, d = ALCANCE;
	for (const c of p.carros) {
		if (c.vuelve > 0) continue;
		const q = hasta(c, j.x, j.y + 0.9, j.z), puesto = c.gente.indexOf(0);
		if (q >= d || puesto < 0 || Math.hypot(c.vx, c.vz) > 9) continue;
		const b = bando(p, c);
		if (b >= 0 && b !== j.equipo) continue;
		d = q; r = { c, puesto };
	}
	return r;
}
export function subir(p: Partida, j: Jugador): boolean {
	const q = aLaMano(p, j);
	if (!q) return false;
	q.c.gente[q.puesto] = j.id;
	Object.assign(j, { en: q.c.id, puesto: q.puesto, recarga: 0, mira: 0, baile: 0, celebra: false, teniaGatillo: true, teniaSalto: true, teniaAgacha: true });
	if (q.puesto === 0) { q.c.pinta = j.gala[G.carro]; q.c.bocina = j.gala[G.bocina]; }
	q.c.solo = 0;
	sentar(q.c, j);
	anuncia(p, 'sube', q.c, j.id, 0);
	return true;
}
export function bajar(p: Partida, j: Jugador) {
	const c = carroDe(p, j);
	const puesto = j.puesto;
	j.en = 0; j.puesto = 0;
	if (!c) return;
	c.gente = c.gente.map((id) => (id === j.id ? 0 : id));
	const t = tipoDe(c), a = t.medio[0] + 0.55, b = t.medio[1] + 0.55, m = p.mundo, lado = t.puestos[puesto].x <= 0 ? -1 : 1;
	let pone = !c.suelo && !!t.vuela;
	// En el aire se salta de lado: con saltar apretado se abre el paraguas.
	if (pone) { [j.x, j.z] = mundial(c, lado * (a + 0.2), 0.6); j.y = c.y + 0.3; if (m.ocupado(j.x, j.y, j.z, CUERPO.radio, CUERPO.alto)) { j.x = c.x; j.z = c.z; j.y = c.y + t.alto; } }
	else 	for (const [x, z] of [[lado * a, 0], [-lado * a, 0], [lado * a, 1.4], [-lado * a, 1.4], [0, b], [0, -b]]) {
		const [wx, wz] = mundial(c, x, z), h = m.piso(wx, c.y + 1, wz);
		if (h < c.y - 1.6 || m.ocupado(wx, Math.max(h, c.y) + 0.02, wz, CUERPO.radio, CUERPO.alto) || !m.ve(c.x, c.y + 1.2, c.z, wx, Math.max(h, c.y) + 1.2, wz) || p.carros.some((o) => o !== c && o.vuelve <= 0 && hasta(o, wx, h + 0.9, wz) < 0.45)) continue;
		j.x = wx; j.z = wz; j.y = Math.max(h, c.y - 0.1); pone = true;
		break;
	}
	if (!pone) j.y = c.y + t.alto;
	j.vx = c.vx * 0.6; j.vz = c.vz * 0.6; j.vy = 0; j.suelo = false; j.coyote = 1; j.alto = CUERPO.alto;
	j.teniaGatillo = true;
	anuncia(p, 'baja', c, j.id, 0);
}
/** Quien va en un carro. Devuelve true si además dispara con su propia arma. */
export function aBordo(p: Partida, j: Jugador, e: Entrada): boolean {
	const c = carroDe(p, j);
	if (!c || c.vuelve > 0) { if (!p.previa) { j.en = 0; j.puesto = 0; } return false; }
	// Bajarse y cambiar de puesto lo decide el servidor: si el navegador se adelanta y se equivoca, marea.
	if (!p.previa) {
		if (e.usar && !j.teniaUsar) { j.teniaUsar = true; bajar(p, j); return false; }
		if (j.puesto > 0 && !c.gente[0] && e.saltar && !j.teniaSalto) { c.gente[j.puesto] = 0; c.gente[0] = j.id; j.puesto = 0; c.pinta = j.gala[G.carro]; c.bocina = j.gala[G.bocina]; anuncia(p, 'sube', c, j.id, 0); }
		if (e.bailar && j.puesto === 0 && c.toca <= 0) { c.toca = 1.1; anuncia(p, 'bocina', c, j.id, c.bocina); }
	}
	j.teniaUsar = e.usar; j.teniaSalto = e.saltar; j.teniaAgacha = e.agachar;
	if (j.puesto === 0) manejar(p, c, e, j);
	if (artillero(c) === j.puesto) (tipoDe(c).vuela ? tirarNave : apuntarTorre)(p, c, j, e);
	sentar(c, j);
	return tipoDe(c).puestos[j.puesto].fuera;
}
const corto = (a: number) => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
/** Punta del cañón. */
export function boca(c: Carro): [number, number, number] { const [dx, dy, dz] = rumbo(c.torre, c.torreA); return [c.x + dx * 2.9, c.y + 1.85 + dy * 2.9, c.z + dz * 2.9]; }
function apuntarTorre(p: Partida, c: Carro, j: Jugador, e: Entrada) {
	const r = 3.1 * DT;
	c.torre = corto(c.torre + Math.max(-r, Math.min(r, corto(e.giro - c.torre))));
	c.torreA += Math.max(-r * 0.6, Math.min(r * 0.6, Math.max(CANON.baja, Math.min(CANON.sube, e.alza)) - c.torreA));
	c.enfria = Math.max(0, c.enfria - DT);
	if (e.disparar && c.enfria <= 0) {
		// Manejando y disparando a la vez se carga más lento: conviene ir con alguien.
		c.enfria = c.gente[0] && c.gente[1] ? CANON.cadencia : CANON.solo;
		j.tiros++;
		j.protegido = 0;
		const [dx, dy, dz] = rumbo(c.torre, c.torreA), [x, y, z] = boca(c), libre = p.mundo.ve(c.x, c.y + 1.85, c.z, x, y, z), q = libre ? 1 : 0.2;
		despachar(p, j, { x: c.x + (x - c.x) * q, y: c.y + 1.85 + (y - c.y - 1.85) * q, z: c.z + (z - c.z) * q, vx: dx * CANON.v, vy: dy * CANON.v, vz: dz * CANON.v, vida: 3, que: 'canon', sigue: 0 });
		c.vx -= dx * 1.4; c.vz -= dz * 1.4;
	}
}

/** De dónde sale lo que tira una nave, alternando lados. */
export function alas(c: Carro, lado: number): [number, number, number] { const [x, z] = mundial(c, lado * (c.clase === 'heli' ? 1.15 : 0.9), c.clase === 'heli' ? -1.6 : -2.2); return [x, c.y + (c.clase === 'heli' ? 0.7 : 1.1) + Math.sin(c.cabeceo) * 2, z]; }
/** El piloto tira hacia donde mira, pero nunca muy lejos de la trompa. */
function tirarNave(p: Partida, c: Carro, j: Jugador, e: Entrada) {
	const h = c.clase === 'heli', w = h ? FERIA : PELOTA, abre = h ? 0.5 : 0.3;
	c.enfria = Math.max(0, c.enfria - DT);
	c.torre = corto(c.giro + Math.max(-abre, Math.min(abre, corto(e.giro - c.giro)))); c.torreA = h ? Math.max(-1.2, Math.min(0.5, e.alza)) : Math.max(c.cabeceo - 0.35, Math.min(c.cabeceo + 0.3, e.alza));
	if (!e.disparar || c.enfria > 0 || c.suelo) return;
	c.enfria = w.cadencia; j.tiros++; j.protegido = 0;
	const [dx, dy, dz] = rumbo(c.torre, c.torreA), [x, y, z] = alas(c, j.tiros % 2 ? 1 : -1), v = w.v;
	// Va a dar donde apunta la cruz, no paralelo al ala; y lleva encima parte de la rapidez de la nave.
	const m = p.mundo.rayo(c.x, c.y + 1.2, c.z, dx, dy, dz, 90), d = Math.max(14, m ? m.d : 90), tx = c.x + dx * d - x, ty = c.y + 1.2 + dy * d - y, tz = c.z + dz * d - z, l = Math.hypot(tx, ty, tz);
	despachar(p, j, { x, y, z, vx: (tx / l) * v, vy: (ty / l) * v, vz: (tz / l) * v, vida: h ? 2.6 : 1.1, que: h ? 'feria' : 'pelota', sigue: 0 });
}

// ── A pie, cerca de un carro ──────────────────────────────────────────────────────────────────────
/** Los carros no se atraviesan: empujan a quien toquen, y encima se puede ir parado. */
export function apartar(p: Partida, j: Jugador) {
	const R = CUERPO.radio;
	for (const c of p.carros) {
		if (c.vuelve > 0) continue;
		const t = tipoDe(c);
		if (Math.abs(c.x - j.x) > 4 || Math.abs(c.z - j.z) > 4 || j.y > c.y + t.alto || j.y + j.alto < c.y) continue;
		const [a, b] = local(c, j.x, j.z), qx = t.medio[0] + R - Math.abs(a), qz = t.medio[1] + R - Math.abs(b);
		if (qx <= 0 || qz <= 0) continue;
		// Encima: sobre el techo o sobre el capó.
		const caja = t.cajas[1], techo = c.y + (b > caja[2] - R && b < caja[5] + R && Math.abs(a) < caja[3] + R ? caja[4] : t.cajas[0][4]);
		if (j.y > techo - 0.5 && j.vy <= 0.5) { if (j.y <= techo + 0.02) { j.y = techo; j.vy = 0; j.suelo = true; j.x += c.vx * DT; j.z += c.vz * DT; } continue; }
		if (arrolla(p, c, j)) continue;
		const lx = qx < qz ? a + Math.sign(a || 1) * qx : a, lz = qx < qz ? b : b + Math.sign(b || 1) * qz, [x, z] = mundial(c, lx, lz), ax = j.x, az = j.z;
		if (!p.mundo.ocupado(x, j.y + 0.02, z, R - 0.02, j.alto)) { j.x = x; j.z = z; }
		// Empujado por el carro, agarra su paso hacia afuera.
		const nx = x - ax, nz = z - az, l = Math.hypot(nx, nz) || 1, vn = ((c.vx - j.vx) * nx + (c.vz - j.vz) * nz) / l;
		if (vn > 0) { j.vx += (nx / l) * vn; j.vz += (nz / l) * vn; }
	}
}
/** Si el carro se le echa encima a alguien: le duele según la rapidez y sale volando. No corre en el adelanto del navegador. */
function arrolla(p: Partida, c: Carro, j: Jugador): boolean {
	const t = tipoDe(c);
	if (p.previa || Math.hypot(c.vx, c.vz) < t.roce || j.y > c.y + t.cajas[0][4] - 0.2) return false;
	// Cuenta lo que el carro avanza hacia la persona, no lo que la persona corre contra él.
	const dx = j.x - c.x, dz = j.z - c.z, l = Math.hypot(dx, dz) || 1, echa = (c.vx * dx + c.vz * dz) / l, va = echa - Math.max(0, (j.vx * dx + j.vz * dz) / l);
	if (va < t.roce) return false;
	const de = c.gente[0] ? p.jugadores.find((q) => q.id === c.gente[0]) : undefined;
	if (de && enemigos(de, j)) {
		danar(p, j, de, (va - t.roce) * t.atropella + 12, 'atropello', false, j.x, j.y + 0.9, j.z);
		anuncia(p, 'choca', c, de.id, va * 0.8, j.x, j.y + 0.8, j.z);
	}
	if (j.vivo) empujar(j, c.vx * 0.95 - j.vx + (dx / l) * 4, 5.2, c.vz * 0.95 - j.vz + (dz / l) * 4);
	return true;
}
function atropellar(p: Partida, c: Carro) {
	const t = tipoDe(c);
	if (Math.hypot(c.vx, c.vz) < t.roce) return;
	for (const j of p.jugadores) {
		if (!j.vivo || j.en || Math.abs(j.x - c.x) > 4 || Math.abs(j.z - c.z) > 4 || j.y + j.alto < c.y) continue;
		const [a, b] = local(c, j.x + c.vx * DT, j.z + c.vz * DT);
		if (Math.abs(a) < t.medio[0] + 0.4 && Math.abs(b) < t.medio[1] + 0.5) arrolla(p, c, j);
	}
}

// ── Daño ──────────────────────────────────────────────────────────────────────────────────────────
export function danarCarro(p: Partida, c: Carro, de: Jugador | undefined, dano: number, arma: Causa, x: number, y: number, z: number) {
	if (p.previa || c.vuelve > 0 || dano < 0.5) return;
	const b = bando(p, c);
	if (de && b >= 0 && b === de.equipo && !c.gente.includes(de.id)) return;
	c.vida -= dano;
	c.sano = 0;
	if (de && b !== de.equipo) c.ultimo = de.id;
	if (arma !== 'atropello') anuncia(p, 'chapa', c, de?.id ?? 0, Math.min(255, dano), x, y, z);
	if (c.vida <= 0) reventarCarro(p, c, de && b !== de.equipo ? de : p.jugadores.find((j) => j.id === c.ultimo), arma);
}
export function reventarCarro(p: Partida, c: Carro, de: Jugador | undefined, arma: Causa) {
	const gente = c.gente.map((id) => p.jugadores.find((j) => j.id === id)).filter((j): j is Jugador => !!j && j.vivo);
	c.vida = 0; c.vuelve = APARECE_CARRO; c.gente = c.gente.map(() => 0);
	anuncia(p, 'revienta', c, de?.id ?? 0, 0, c.x, c.y + 0.9, c.z);
	for (const j of gente) { j.en = 0; j.puesto = 0; j.suelo = false; matar(p, j, de?.id ?? j.id, arma, false); }
	if (!de) return;
	for (const j of p.jugadores) { if (!j.vivo || j.en || !enemigos(de, j)) continue; const d = Math.hypot(j.x - c.x, j.y + 0.9 - c.y - 0.9, j.z - c.z); if (d < 5 && p.mundo.ve(c.x, c.y + 1, c.z, j.x, j.y + 1, j.z)) danar(p, j, de, 90 * (1 - d / 5), arma, false, j.x, j.y + 1, j.z); }
}
/** Una explosión cerca: cada carro recibe según lo lejos que le quede. */
export function explosionEnCarros(p: Partida, x: number, y: number, z: number, radio: number, dano: number, de: Jugador, arma: Causa) {
	for (const c of p.carros) { if (c.vuelve > 0) continue; const d = hasta(c, x, y, z); if (d < radio) { const f = Math.min(1, 1.15 * (1 - d / radio)); danarCarro(p, c, de, dano * f * tipoDe(c).fuego, arma, x, y, z); if (!p.previa) { const l = Math.hypot(c.x - x, c.z - z) || 1, q = (4 * f) / tipoDe(c).masa; c.vx += ((c.x - x) / l) * q; c.vz += ((c.z - z) / l) * q; } } }
}

/** Al final de cada tic: los que ruedan solos, los atropellados y los que vuelven a salir. */
export function carros(p: Partida) {
	for (const c of p.carros) {
		if (c.vuelve > 0) {
			c.vuelve -= DT;
			if (c.vuelve <= 0) {
				const estorba = p.jugadores.some((j) => j.vivo && Math.hypot(j.x - c.nace.x, j.z - c.nace.z) < 3.4) || p.carros.some((o) => o !== c && o.vuelve <= 0 && Math.hypot(o.x - c.nace.x, o.z - c.nace.z) < 5);
				if (estorba) c.vuelve = 1; else Object.assign(c, listo(c));
			}
			continue;
		}
		c.gente = c.gente.map((id, i) => { const j = id ? p.jugadores.find((q) => q.id === id) : undefined; return j && j.vivo && j.en === c.id && j.puesto === i ? id : 0; });
		c.toca = Math.max(0, c.toca - DT);
		c.sano += DT;
		if (!c.gente[0] && c.movido !== p.t) manejar(p, c, { mx: 0, mz: 0, giro: 0, alza: 0, saltar: false, agachar: false, disparar: false }, null);
		if (c.vida <= 0) { estrellar(p, c); continue; }
		if (c.y < p.mundo.datos.fondo) { reventarCarro(p, c, c.sano < 6 ? p.jugadores.find((j) => j.id === c.ultimo) : undefined, 'agua'); continue; }
		atropellar(p, c);
		if (c.gente.some(Boolean)) c.solo = 0;
		else if (Math.hypot(c.x - c.nace.x, c.z - c.nace.z) > 5 || c.vida < tipoDe(c).vida * 0.6) { c.solo += DT; if (c.solo > 28 && !p.jugadores.some((j) => j.vivo && Math.hypot(j.x - c.x, j.z - c.z) < 9)) c.vuelve = 0.5; }
	}
	for (const c of p.carros) if (c.vuelve <= 0) for (const id of c.gente) if (id) { const j = p.jugadores.find((q) => q.id === id); if (j) sentar(c, j); }
}
/** Se acabó la nave de tanto golpe: si nadie la venía tumbando, su gente sale volando y se salva con el paraguas. */
function estrellar(p: Partida, c: Carro) {
	const de = c.sano < 6 ? p.jugadores.find((j) => j.id === c.ultimo) : undefined;
	if (!de) for (const id of c.gente) { const j = id ? p.jugadores.find((q) => q.id === id) : undefined; if (!j) continue; bajar(p, j); j.vx *= 0.4; j.vz *= 0.4; j.vy = 13; j.y = Math.max(j.y, c.y + 0.5); j.vida = Math.max(1, j.vida - 30); j.sano = 0; }
	reventarCarro(p, c, de, 'atropello');
}
export function anuncia(p: Partida, que: 'sube' | 'baja' | 'bocina' | 'choca' | 'chapa' | 'revienta', c: Carro, id: number, fuerza: number, x = c.x, y = c.y + 1, z = c.z) { p.eventos.push({ tipo: 'carro', que, carro: c.id, id, fuerza, x, y, z }); }
/** Si un carro cabe parado aquí: lo usan los caminos y las pruebas de los mapas. */
export const cabe = (m: Mundo, x: number, y: number, z: number) => !m.ocupado(x, y + 0.6, z, 1.5, 1.4);
