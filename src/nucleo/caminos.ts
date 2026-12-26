// Por dónde se puede andar. Se saca solo del mapa: ningún mapa nuevo lleva puntos puestos a mano.
import { CUERPO, MARCHA } from './datos';
import { altoRampa, type Mundo } from './mapa';

export interface Nodo { x: number; y: number; z: number }
/** 0 se camina, 1 hay que saltar, 2 se deja caer, 3 trampolín. */
type Modo = 0 | 1 | 2 | 3;

/** La horda usa los trampolines solo si no hay otra forma de subir. */
const SALTARIN = 40;

export class Caminos {
	readonly nodos: Nodo[] = [];
	private sale: { a: number; costo: number; modo: Modo }[][] = [];
	private celda = new Map<number, number[]>();
	private g: Float32Array;
	private de: Int32Array;
	private modoDe: Uint8Array;
	private visto: Int32Array;
	private vuelta = 0;

	private rodados: Caminos | null = null;
	/** Los mismos caminos para algo ancho que no salta: se sacan la primera vez que alguien maneja. */
	get carros() { return (this.rodados ??= new Caminos(this.mundo, 2, true)); }

	constructor(readonly mundo: Mundo, readonly paso = mundo.datos.paso ?? 1, private ancho = false) {
		const [x0, z0, x1, z1] = mundo.datos.limites, R = ancho ? 1.3 : CUERPO.radio, bajo = ancho ? 0.95 : 0.5;
		const llave = (i: number, k: number) => k * 4096 + i;
		const ni = Math.floor((x1 - x0) / paso), nk = Math.floor((z1 - z0) / paso);
		for (let k = 0; k < nk; k++) for (let i = 0; i < ni; i++) {
			const x = x0 + (i + 0.5) * paso, z = z0 + (k + 0.5) * paso;
			const altos = new Set<number>();
			for (const b of mundo.cerca(x, z, x, z)) if (b.mat !== 'invisible' && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) altos.add(b.rampa ? altoRampa(b, x, z) : b.y1);
			const l: number[] = [];
			for (const y of altos) if (y > mundo.datos.fondo + 0.5 && y < 14 && !mundo.ocupado(x, y + bajo, z, R, CUERPO.alto - 0.5) && (!ancho || [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => Math.abs(mundo.piso(x + a, y + 0.8, z + b) - y) < 0.75))) { l.push(this.nodos.length); this.nodos.push({ x, y, z }); }
			if (l.length) this.celda.set(llave(i, k), l);
		}
		this.sale = this.nodos.map(() => []);
		for (const [k0, lista] of this.celda) {
			const i = k0 % 4096, k = (k0 - i) / 4096;
			for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) {
				const brinco = Math.abs(di) + Math.abs(dk) === 2 && di * dk === 0;
				const otra = this.celda.get(llave(i + di, k + dk));
				if (!otra || ((ancho || paso > 1) && brinco)) continue;
				for (const a of lista) for (const b of otra) {
					const p = this.nodos[a], q = this.nodos[b], dy = q.y - p.y, d = Math.hypot(di, dk) * paso;
					if (dy > 1.4 || dy < -8 || (ancho && !this.rueda(mundo, p, q))) continue;
					const diagonal = di !== 0 && dk !== 0;
					if (diagonal && Math.abs(dy) > 0.6 && !ancho) continue;
					if (brinco && (dy < -3 || this.pisable(mundo, (p.x + q.x) / 2, (p.z + q.z) / 2, Math.max(p.y, q.y)))) continue;
					const alto = Math.max(p.y, q.y) + 0.02;
					const libre = (x: number, z: number) => !mundo.ocupado(x, alto + (ancho ? bajo : Math.abs(dy) < 0.6 && !brinco ? 0.5 : 0), z, R, CUERPO.alto - 0.5);
					if (!libre((p.x + q.x) / 2, (p.z + q.z) / 2) || !libre(p.x, p.z) || !libre(q.x, q.z)) continue;
					if (diagonal && (!libre(p.x, q.z) || !libre(q.x, p.z))) continue;
					const modo: Modo = ancho || (paso > 1 && Math.abs(dy) > 0.3 && this.rueda(mundo, p, q)) ? 0 : brinco || dy > CUERPO.escalon ? 1 : dy < -1 ? 2 : 0;
					// Para saltar hay que caber arriba antes de avanzar: debajo de un techo no se puede.
					if (!ancho && modo && dy > CUERPO.escalon && mundo.ocupado(p.x, q.y + 0.12, p.z, R, CUERPO.alto)) continue;
					// Una rampa sube menos de un escalón por metro; un escalón alto pide salto.
					this.sale[a].push({ a: b, costo: d + (modo === 1 ? 1.2 : modo === 2 ? 0.6 : Math.abs(dy) * 0.5), modo });
				}
			}
		}
		for (const t of mundo.datos.trampolines) {
			const cae = vuelo(mundo, t.x, t.y, t.z, t.vx, t.vy, t.vz);
			const a = this.cercano(t.x, t.y, t.z), b = cae ? this.cercano(cae.x, cae.y, cae.z) : -1;
			if (a >= 0 && b >= 0 && a !== b) this.sale[a].push({ a: b, costo: 3, modo: 3 });
		}
		const n = this.nodos.length;
		this.g = new Float32Array(n);
		this.de = new Int32Array(n);
		this.modoDe = new Uint8Array(n);
		this.visto = new Int32Array(n);
	}

	/** Entre dos puntos el piso va parejo o en rampa, sin escalones que un carro no suba. */
	private rueda(m: Mundo, p: Nodo, q: Nodo) {
		if (Math.abs(q.y - p.y) > 1.3) return false;
		for (const k of [0.25, 0.5, 0.75]) if (Math.abs(m.piso(p.x + (q.x - p.x) * k, Math.max(p.y, q.y) + 0.5, p.z + (q.z - p.z) * k) - (p.y + (q.y - p.y) * k)) > 0.4) return false;
		return true;
	}
	/** Si en medio hay piso a una altura parecida: entonces no hace falta brincar. */
	private pisable(m: Mundo, x: number, z: number, y: number) { return y - m.piso(x, y + 0.6, z) < 0.6; }

	cercano(x: number, y: number, z: number): number {
		const [x0, z0] = this.mundo.datos.limites, i0 = Math.floor((x - x0) / this.paso), k0 = Math.floor((z - z0) / this.paso);
		let m = -1, d = Infinity;
		for (let r = 0; r < 4 && m < 0; r++) for (let k = k0 - r; k <= k0 + r; k++) for (let i = i0 - r; i <= i0 + r; i++) for (const n of this.celda.get(k * 4096 + i) ?? []) {
			const p = this.nodos[n], q = Math.hypot(p.x - x, (p.y - y) * (p.y > y + 0.7 ? 6 : 1.5), p.z - z);
			if (q < d) { d = q; m = n; }
		}
		return m;
	}

	/** Los nodos al alcance de alguien, con lo que falta para tocarlo: sirve aunque esté parado en una orillita. */
	alrededor(x: number, y: number, z: number, r = 2.2): [number, number][] {
		const [x0, z0] = this.mundo.datos.limites, i0 = Math.floor((x - x0) / this.paso), k0 = Math.floor((z - z0) / this.paso), n = Math.ceil(r / this.paso), l: [number, number][] = [];
		for (let k = k0 - n; k <= k0 + n; k++) for (let i = i0 - n; i <= i0 + n; i++) for (const q of this.celda.get(k * 4096 + i) ?? []) { const p = this.nodos[q], d = Math.hypot(p.x - x, p.z - z), dy = Math.abs(p.y - y); if (d <= r && dy < 5) l.push([q, d * 1.5 + (dy < 1.3 ? dy * 2 : 60 + dy * 4)]); }
		return l;
	}

	/** Ruta de un punto a otro, como nodos y el modo en que se llega a cada uno. Vacía si no hay. */
	ruta(a: number, b: number, prisa = 1.15): { n: number; modo: Modo }[] {
		if (a < 0 || b < 0) return [];
		const v = ++this.vuelta, fin = this.nodos[b], cola = new Cola();
		this.g[a] = 0; this.de[a] = -1; this.visto[a] = v;
		cola.mete(a, 0);
		for (let paso = 0; paso < 9000; paso++) {
			const n = cola.saca();
			if (n < 0) return [];
			if (n === b) break;
			for (const s of this.sale[n]) {
				const g = this.g[n] + s.costo;
				if (this.visto[s.a] === v && g >= this.g[s.a] - 1e-4) continue;
				this.visto[s.a] = v; this.g[s.a] = g; this.de[s.a] = n; this.modoDe[s.a] = s.modo;
				const q = this.nodos[s.a];
				cola.mete(s.a, g + Math.hypot(q.x - fin.x, q.y - fin.y, q.z - fin.z) * prisa);
			}
		}
		if (this.visto[b] !== v) return [];
		const r: { n: number; modo: Modo }[] = [];
		for (let n = b; n !== a && n >= 0; n = this.de[n]) r.push({ n, modo: this.modoDe[n] as Modo });
		return r.reverse();
	}

	private entra: { de: number; costo: number }[][] | null = null;
	/** Cuánto falta desde cada nodo hasta la meta más cercana. Cada meta es un nodo y lo que ya cuesta. */
	distancias(metas: [number, number][]): Float32Array {
		if (!this.entra) { this.entra = this.nodos.map(() => []); this.sale.forEach((l, i) => { for (const s of l) this.entra![s.a].push({ de: i, costo: s.modo === 3 ? SALTARIN : s.costo }); }); }
		const d = new Float32Array(this.nodos.length).fill(Infinity), cola = new Cola();
		for (const [m, c] of metas) if (c < d[m]) { d[m] = c; cola.mete(m, c); }
		for (let n = cola.saca(); n >= 0; n = cola.saca()) for (const s of this.entra[n]) { const g = d[n] + s.costo; if (g < d[s.de] - 1e-4) { d[s.de] = g; cola.mete(s.de, g); } }
		return d;
	}
	/** El siguiente paso cuesta abajo en ese campo, o -1 si ya llegó o no hay por dónde. */
	baja(d: Float32Array, n: number): number {
		let r = -1, m = n >= 0 ? d[n] : 0;
		if (n >= 0) for (const s of this.sale[n]) { const v = d[s.a] + (s.modo === 3 ? SALTARIN : s.costo) * 0.999; if (v <= m + 0.01) { m = v; r = s.a; } }
		return r;
	}

	/** Cuántos nodos se alcanzan desde uno: las pruebas exigen que el mapa esté conectado. */
	alcanza(a: number): Set<number> {
		const s = new Set([a]), cola = [a];
		while (cola.length) for (const e of this.sale[cola.pop()!]) if (!s.has(e.a)) { s.add(e.a); cola.push(e.a); }
		return s;
	}
}

/** Dónde cae algo lanzado, con la gravedad de los jugadores. */
export function vuelo(m: Mundo, x: number, y: number, z: number, vx: number, vy: number, vz: number): Nodo | null {
	const dt = 1 / 60;
	for (let t = 0; t < 4; t += dt) {
		vy -= MARCHA.gravedad * dt;
		const ny = y + vy * dt, nx = x + vx * dt, nz = z + vz * dt;
		if (vy < 0) { const h = m.piso(nx, y, nz); if (h > ny) return { x: nx, y: h, z: nz }; }
		x = nx; y = ny; z = nz;
	}
	return null;
}

/** Montículo binario pequeño. */
class Cola {
	private n: number[] = [];
	private p: number[] = [];
	mete(n: number, p: number) {
		let i = this.n.length;
		this.n.push(n); this.p.push(p);
		while (i > 0) { const a = (i - 1) >> 1; if (this.p[a] <= p) break; this.n[i] = this.n[a]; this.p[i] = this.p[a]; i = a; }
		this.n[i] = n; this.p[i] = p;
	}
	saca(): number {
		if (!this.n.length) return -1;
		const r = this.n[0], n = this.n.pop()!, p = this.p.pop()!, l = this.n.length;
		if (l) {
			let i = 0;
			for (;;) { let h = 2 * i + 1; if (h >= l) break; if (h + 1 < l && this.p[h + 1] < this.p[h]) h++; if (this.p[h] >= p) break; this.n[i] = this.n[h]; this.p[i] = this.p[h]; i = h; }
			this.n[i] = n; this.p[i] = p;
		}
		return r;
	}
}
