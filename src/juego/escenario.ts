// De la partida a lo que se ve: poses, manos, cámara, chispas y luces. No toca la pantalla ni el
// teclado, así que las fotos sin navegador usan esto mismo.
import { Azar } from '../nucleo/azar';
import { CARROS, guardado, type Carro, type ClaseCarro } from '../nucleo/carros';
import { ARMAS, CUERPO, type TipoArma } from '../nucleo/datos';
import type { Clase, Ultimo } from '../nucleo/ultimo';
import { cargaDe } from '../nucleo/objetivos';
import { enemigos, recargaDe, type Jugador, type Partida } from '../nucleo/partida';
import { precioDe, noCompra, type Venta } from '../nucleo/zombis';
import { TORRETA, sitioObra } from '../nucleo/obras';
import { huesosNuevos, posar, posarManos, type Manos } from '../motor/animar';
import { HUESOS_CARRO, avion, heli, paraguas, pickup, PINTA_CARRO, posarCarro, tanque } from '../motor/carros';
import { Chispas, plano, S } from '../motor/chispas';
import { giroCorto, giroXYZ, hacia, mezclar, por, topar } from '../motor/mates';
import { arma, bandera, bola, brazoPropio, cargador, cohete, barricada, engranaje, granada, hilo, olla, torreta, trampa, tripode, personaje, raspao, puesto, PINTA, PUNTOS } from '../motor/modelos';
import { Quads, type Dibujo, type Camara, type Escena, type Figura, type Luz, type Malla, type Pintor } from '../motor/pintor';
import { laminaDe } from '../arte/llega';
import { PINTADO, pinturaPara, TELAS } from '../arte/pintas';
import { ESPRAY, G, pintaDe, type Pegado } from '../nucleo/galas';
import { ASPECTOS, paletaDe } from './aspectos';

interface Vista {
	x: number; y: number; z: number; giro: number; alza: number;
	/** Donde estaba en el tic anterior. */
	ax: number; ay: number; az: number; ag: number; aa: number;
	fase: number; pisada: number; baja: number; barre: number; aire: number; tiro: number; golpe: number;
	sol: number; cielo: number; mSol: number; mCielo: number; mira: number;
	caido: number; caeA: number; donde: [number, number, number, number];
	huesos: Float32Array; arma: Float32Array; carga: Float32Array;
	paleta: Float32Array; colores: number[][]; aspecto: number;
	/** Zombi: segundos saliendo del piso y golpeando. Gente: qué tan tumbado está. */
	nace: number; zarpa: number; tumbado: number;
}
interface VistaCarro {
	x: number; y: number; z: number; giro: number; torre: number;
	ax: number; ay: number; az: number; ag: number; at: number;
	/** Lo que han rodado las llantas, hacia dónde miran las de adelante y lo que se mece la carrocería. */
	rueda: number; timon: number; mece: number; ladea: number; vf: number;
	patada: number; golpe: number; sol: number; cielo: number; mira: number; humo: number;
	huesos: Float32Array;
}
export const BORDES: Record<string, [number, number, number]> = { rojo: [1.25, 0.16, 0.1], amarillo: [1.2, 0.95, 0.1], celeste: [0.1, 0.95, 1.3] };
/** Los de tu equipo se ven en azul; si escogiste celeste para los enemigos, en verde. */
export const ALIADO: [number, number, number] = [0.12, 0.5, 1.5], ALIADO2: [number, number, number] = [0.2, 1.1, 0.35];
/** Lo que tarda un zombi en salir del piso. */
const NACE = 1.1;
const TIPOS = Object.keys(ARMAS) as TipoArma[];

const rgb = (r: number, g: number, b: number) => { const q = (v: number) => Math.min(255, Math.round((0.12 + v * 0.62) * 255)); return (q(r) << 16) | (q(g) << 8) | q(b); };

const COLOR_BOTIN: Record<Clase, [number, number, number]> = { arma: [1, 0.78, 0.2], vida: [0.35, 1, 0.4], escudo: [0.25, 0.8, 1], granadas: [1, 0.5, 0.2] };

export class Escenario {
	readonly chispas: Chispas;
	private vistas = new Map<number, Vista>();
	private cuerpos: Malla[]; private trajes = new Map<number, Malla>(); private armas: Record<string, Malla> = {}; private cargas: Record<string, Malla> = {}; private brazos: Malla[]; private cohete: Malla; private granada: Malla; private bandera: Malla; private bola: Malla; private puesto: Malla; private olla: Malla; private engranaje: Malla; private paraguas: Malla; private carros: Record<ClaseCarro, Malla>;
	private rodados = new Map<number, VistaCarro>();
	private pintas: Record<string, Float32Array> = {}; private dorado = paletaDe([0xffd23f]);
	private manchas = new Quads(520); private quads = new Quads(1400); private destellos = new Quads(16);
	private luces: (Luz & { t: number; dura: number })[] = [];
	private cohetes = new Map<number, { x: number; y: number; z: number; estela: number }>();
	readonly manos: Manos = { arma: 'metralleta', mira: 0, saca: 0, recarga: 0, atras: 0, sube: 0, rezaX: 0, rezaY: 0, fase: 0, corre: 0, cae: 0, barre: 0, t: 0 };
	private fogon = 0;
	private giroFogon = 0;
	private mm = [0, 0, 0, 0].map(() => new Float32Array(16));
	sacude = 0;
	/** Paleta y dibujo de un arma con su pintura, guardados para no armarlos en cada cuadro. */
	private vestidas = new Map<string, { paleta: Float32Array; dibujo: Dibujo; trazo: readonly number[] }>();
	private vestirCarro(t: ClaseCarro, n: number) {
		const k = t + n;
		let r = this.vestidas.get(k);
		// En el carro cada píxel del dibujo mide como tres centímetros: se lee a media arena.
		if (!r) { const q = PINTADO[n]; this.vestidas.set(k, (r = { paleta: paletaDe(q.colores ?? PINTA_CARRO[t]), dibujo: { clave: 'pinta' + t + n, densidad: 30, brilla: q.brilla, pinta: () => pinturaPara(n,t) }, trazo: q.trazo })); }
		return r;
	}
	rodado(c: Carro): VistaCarro {
		let v = this.rodados.get(c.id);
		if (!v) this.rodados.set(c.id, (v = { x: c.x, y: c.y, z: c.z, giro: c.giro, torre: c.torre, ax: c.x, ay: c.y, az: c.z, ag: c.giro, at: c.torre, rueda: 0, timon: 0, mece: 0, ladea: 0, vf: 0, patada: 0, golpe: 0, sol: 1, cielo: 1, mira: c.id, humo: 0, huesos: new Float32Array(HUESOS_CARRO * 16) }));
		return v;
	}
	private vestir(t: TipoArma, n: number) {
		const k = t + n;
		let r = this.vestidas.get(k);
		if (!r) { const q = PINTADO[n]; this.vestidas.set(k, (r = { paleta: paletaDe(q.colores ?? PINTA[t]), dibujo: { clave: 'pinta' + t + n, densidad: 170, brilla: q.brilla, pinta: () => pinturaPara(n,t) }, trazo: q.trazo })); }
		return r;
	}
	private cuerpoDe(aspecto: number): Malla {
		const n = aspecto % ASPECTOS.length, q = ASPECTOS[n];
		if (n < 16 || n > 23) return this.cuerpos[q.cabeza];
		let m = this.trajes.get(n);
		if (!m) this.trajes.set(n, m = this.pintor.malla(personaje(q.cabeza,n)));
		return m;
	}

	private telas = TELAS.map((_, i): Dibujo => ({ clave: 'tela' + i, densidad: 118, pinta: () => TELAS[i]() }));
	private tela(j: { aspecto: number }) { const n = ASPECTOS[j.aspecto % ASPECTOS.length].tela; return n === undefined ? undefined : this.telas[n]; }
	/** El último espray de cada quien. */
	private pegados = new Map<number, Pegado & { n: number; t: number }>();
	private esprais = new Quads(40);
	pegar(id: number, n: number, p: Pegado) { this.pegados.delete(id); this.pegados.set(id, { ...p, n, t: 0 }); if (this.pegados.size > 32) this.pegados.delete(this.pegados.keys().next().value!); for (let i = 0; i < 3; i++) this.chispas.polvo(p.x + p.nx * 0.1, p.y + p.ny * 0.1 - 0.1, p.z + p.nz * 0.1, 2, 0.6); }
	/** En el armario: el arma o el espray que se está escogiendo, en vez de la persona. */
	enPase = false;
	muestra: { arma?: TipoArma; carro?: ClaseCarro; pinta?: number; espray?: number } | null = null;
	private exhibido = new Float32Array(HUESOS_CARRO * 16);
	t = 0;
	borde = BORDES.rojo;
	calma = false;
	/** Alguien que se muestra sin estar en la partida: tú, en el menú. */
	vitrina: Jugador | null = null;
	private todos(p: Partida) { return this.vitrina ? [...p.jugadores, this.vitrina] : p.jugadores; }

	constructor(private pintor: Pintor, private z = new Azar(99)) {
		this.chispas = new Chispas(z);
		this.cuerpos = [0, 1, 2, 3, 4, 5].map((i) => pintor.malla(personaje(i)));
		for (const t of TIPOS) { this.armas[t] = pintor.malla(arma(t)); this.cargas[t] = pintor.malla(cargador(t)); this.pintas[t] = paletaDe(PINTA[t]); }
		this.brazos = [-1, 1].map((s) => pintor.malla(brazoPropio(s)));
		this.cohete = pintor.malla(cohete());
		this.granada = pintor.malla(granada());
		this.bandera = pintor.malla(bandera());
		this.bola = pintor.malla(bola());
		this.puesto = pintor.malla(puesto());
		this.olla = pintor.malla(olla());
		this.engranaje = pintor.malla(engranaje());
		this.hilo = pintor.malla(hilo());
		this.carros = { pickup: pintor.malla(pickup()), tanque: pintor.malla(tanque()), heli: pintor.malla(heli()), avion: pintor.malla(avion()) };
		this.paraguas = pintor.malla(paraguas());
		pintor.lamina = laminaDe;
	}
	/** Llegó el arte: lo que ya se había pintado con el relleno se vuelve a pintar. */
	repintar() { this.vestidas.clear(); this.pintor.olvidar(/^(pinta|tela|esprais)/); }
	limpiar() { this.rodados.clear(); this.pegados.clear(); this.vistas.clear(); this.chispas.limpiar(); this.cohetes.clear(); this.golpeadas.clear(); this.luces = []; }

	vista(j: { id: number; aspecto: number; x: number; y: number; z: number; giro: number; alza: number }): Vista {
		let v = this.vistas.get(j.id);
		if (!v) {
			const a = ASPECTOS[j.aspecto % ASPECTOS.length];
			v = { x: j.x, y: j.y, z: j.z, giro: j.giro, alza: j.alza, ax: j.x, ay: j.y, az: j.z, ag: j.giro, aa: j.alza, fase: 0, pisada: 0, baja: 0, barre: 0, aire: 0, tiro: 0, golpe: 0, sol: 1, cielo: 1, mSol: 1, mCielo: 1, mira: j.id % 7, caido: -1, caeA: 1, donde: [0, 0, 0, 0], huesos: huesosNuevos(), arma: new Float32Array(16), carga: new Float32Array(16), paleta: paletaDe(a.colores), colores: a.colores.slice(0, 3).map((h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]), aspecto: j.aspecto, nace: 0, zarpa: 0, tumbado: 0 };
			this.vistas.set(j.id, v);
		}
		return v;
	}
	/** Antes de cada tic: guarda de dónde sale cada quien para moverlo parejo entre tics. */
	recordar(p: Partida) {
		for (const j of p.jugadores) { const v = this.vista(j); v.ax = j.x; v.ay = j.y; v.az = j.z; v.ag = j.giro; v.aa = j.alza; }
		for (const c of p.carros) { const v = this.rodado(c); v.ax = c.x; v.ay = c.y; v.az = c.z; v.ag = c.giro; v.at = c.torre; }
		for (const c of p.cohetes) { const r = this.cohetes.get(c.id); if (r) { r.x = c.x; r.y = c.y; r.z = c.z; } else this.cohetes.set(c.id, { x: c.x, y: c.y, z: c.z, estela: 0 }); }
	}

	/** Convierte los eventos del tic en chispas, luces y sacudidas. */
	eventos(p: Partida, yo: number, cam: Camara) {
		const c = this.chispas;
		for (const e of p.eventos) switch (e.tipo) {
			case 'disparo': {
				const mia = e.id === yo, dx = e.hx - e.x, dy = e.hy - e.y, dz = e.hz - e.z, l = Math.hypot(dx, dy, dz) || 1;
				const v = this.vistas.get(e.id);
				if (v) v.tiro = 1;
				let b: number[];
				if (mia) { this.fogon = 0.05; this.giroFogon = this.z.n() * 6.28; b = this.bocaPropia(cam); }
				else if (v) { const q = PUNTOS[e.arma].boca, m = v.arma; b = m[15] ? [m[0] * q[0] + m[4] * q[1] + m[8] * q[2] + m[12], m[1] * q[0] + m[5] * q[1] + m[9] * q[2] + m[13], m[2] * q[0] + m[6] * q[1] + m[10] * q[2] + m[14]] : [e.x, e.y, e.z]; const s = Math.sin(v.giro), k = Math.cos(v.giro); c.fogonazo(b[0], b[1], b[2], -s, 0, -k, e.arma === 'metralleta' ? 1 : 1.7); }
				else b = [e.x, e.y, e.z];
				this.luz(b[0], b[1], b[2], 5, 2.6, 0.9, e.arma === 'metralleta' ? 5 : 8, 0.05);
				if (e.eco && mia) this.fogon = 0.05;
				if (e.arma !== 'bazuca') { if (!mia || l > 3) { const de = p.jugadores.find((q) => q.id === e.id), n = de ? pintaDe(de.gala, e.arma) : 0; c.trazo(b[0], b[1], b[2], e.hx, e.hy, e.hz, e.arma === 'sniper', n ? PINTADO[n].trazo : e.arma === 'sniper' ? [0.5, 1.5, 1.7] : undefined); } if (e.toca === 'mapa') c.choque(e.hx, e.hy, e.hz, e.nx, e.ny, e.nz, e.mat, e.arma === 'sniper'); }
				break;
			}
			case 'golpe': {
				const v = this.vistas.get(e.a);
				if (v) { v.golpe = 1; if (e.a !== yo) { const q = v.colores[0]; c.golpe(e.x, e.y, e.z, e.cabeza, q[0], q[1], q[2]); } }
				break;
			}
			case 'baja': {
				const a = p.jugadores.find((j) => j.id === e.a), de = p.jugadores.find((j) => j.id === e.de), v = a && this.vistas.get(a.id);
				if (!a || !v) break;
				v.caido = 0;
				v.donde = [a.x, Math.max(a.y - 6, p.mundo.piso(a.x, a.y + 0.1, a.z)), a.z, a.giro];
				if (e.arma === 'agua') v.donde[1] = -20;
				if (de && de !== a) v.caeA = -Math.sin(a.giro) * (de.x - a.x) - Math.cos(a.giro) * (de.z - a.z) > 0 ? 1 : -1;
				c.pum(a.x, a.y + 1, a.z, v.colores, de && de !== a && !de.zombi ? de.gala[G.efecto] : 0);
				break;
			}
			case 'explosion': {
				if (e.que === 'pelota') { c.salpica(e.x, e.y, e.z, e.cohete); break; }
				const piso = p.mundo.piso(e.x, e.y + 0.3, e.z), d = Math.hypot(e.x - cam.x, e.y - cam.y, e.z - cam.z);
				const de = p.jugadores.find((j) => j.id === e.de), n = de ? pintaDe(de.gala, 'bazuca') : 0;
				c.explosion(e.x, e.y, e.z, piso, n ? PINTADO[n].trazo : undefined);
				this.luz(e.x, e.y + 0.4, e.z, 16, 8, 3, 13, 0.24);
				this.sacude = Math.min(1.2, this.sacude + topar(1.25 - d / 16, 0, 1));
				break;
			}
			case 'aparece': { const j = p.jugadores.find((q) => q.id === e.id)!, v = this.vista(j); Object.assign(v, { ax: j.x, ay: j.y, az: j.z, ag: j.giro, x: j.x, y: j.y, z: j.z, caido: -1, golpe: 0, zarpa: 0, tumbado: 0, nace: j.zombi ? NACE : 0 }); if (j.zombi) { c.polvo(j.x, j.y, j.z, 14, 1.6); break; } if (e.id !== yo) c.aparece(j.x, j.y, j.z, v.colores[0][0], v.colores[0][1], v.colores[0][2]); break; }
			case 'cae': { const v = this.vistas.get(e.id); if (v) c.polvo(v.x, v.y, v.z, 3 + e.fuerza * 0.4, 1); if (e.id === yo) this.manos.cae = Math.min(1.4, e.fuerza / 11); break; }
			case 'barrida': { const v = this.vistas.get(e.id); if (v) c.polvo(v.x, v.y, v.z, 7, 1.3); break; }
			case 'trampolin': { const v = this.vistas.get(e.id); if (v) c.aparece(v.x, v.y, v.z, 0.3, 1, 0.9); break; }
			case 'zarpa': { const v = this.vistas.get(e.id); if (v) v.zarpa = 0.01; break; }
			case 'ruge': { const v = this.vistas.get(e.id); if (v) v.zarpa = 0.01; break; }
			case 'pisoton': { const v = this.vistas.get(e.id); if (v) { for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; c.polvo(v.x + Math.cos(a) * (1.2 + (k % 3) * 1.4), v.y, v.z + Math.sin(a) * (1.2 + (k % 3) * 1.4), 3, 1.8); } this.sacude = Math.min(1.2, this.sacude + topar(1.3 - Math.hypot(v.x - cam.x, v.z - cam.z) / 14, 0, 1)); } break; }
			case 'levanta': case 'compra': { const v = this.vistas.get(e.id); if (v) c.aparece(v.x, v.y, v.z, 0.4, 1, 0.5); break; }
			case 'toma': { const b = p.ultimo?.botin.find((o) => o.id === e.n) ?? this.vistas.get(e.id), [r, g, z] = COLOR_BOTIN[e.que]; if (b) c.aparece(b.x, b.y - 0.6, b.z, r, g, z); break; }
			case 'obra': {
				if (e.que === 'pone') { c.polvo(e.x, e.y, e.z, 14, 1.8); c.aparece(e.x, e.y, e.z, 1, 0.7, 0.25); }
				else if (e.que === 'pega') { this.golpeadas.set(e.n, 1); c.polvo(e.x, e.y + 0.6, e.z, 3, 0.8); }
				else if (e.que === 'rompe') { this.golpeadas.delete(e.n); c.polvo(e.x, e.y + 0.4, e.z, 22, 2.4); c.choque(e.x, e.y + 0.7, e.z, 0, 1, 0, 'madera', true); }
				else if (e.clase === 'trampa') { for (let k = 0; k < 3; k++) c.aparece(e.x, e.y - 0.2, e.z, 0.35, 0.9, 1.4); this.luz(e.x, e.y + 0.5, e.z, 2, 6, 10, 8, 0.18); }
				else { const y = e.y + TORRETA.boca, dx = e.hx - e.x, dz = e.hz - e.z, l = Math.hypot(dx, dz) || 1, x = e.x + (dx / l) * 0.62, z = e.z + (dz / l) * 0.62; c.fogonazo(x, y, z, dx / l, 0, dz / l, 0.8); c.trazo(x, y, z, e.hx, e.hy, e.hz, false, undefined); this.luz(x, y, z, 4, 2.2, 0.8, 4, 0.04); }
				break;
			}
			case 'recarga': break;
			case 'cohete': if (e.que === 'feria' || e.que === 'pelota') { const l = Math.hypot(e.vx, e.vy, e.vz); c.fogonazo(e.x, e.y, e.z, e.vx / l, e.vy / l, e.vz / l, e.que === 'feria' ? 1.2 : 0.7); this.luz(e.x, e.y, e.z, 6, 3.6, 1.6, 6, 0.06); } else if (e.que === 'canon') {
				const l = Math.hypot(e.vx, e.vy, e.vz), dx = e.vx / l, dy = e.vy / l, dz = e.vz / l, j = p.jugadores.find((q) => q.id === e.de), v = j && this.rodados.get(j.en);
				if (v) v.patada = 1;
				c.fogonazo(e.x, e.y, e.z, dx, dy, dz, 2.6); c.polvo(e.x, e.y - 1.2, e.z, 10, 2.4);
				this.luz(e.x, e.y, e.z, 12, 7, 2.6, 12, 0.12);
				this.sacude = Math.min(1.2, this.sacude + topar(0.75 - Math.hypot(e.x - cam.x, e.z - cam.z) / 22, 0, 1));
			} break;
			case 'carro': {
				const v = this.rodados.get(e.carro), cerca = Math.hypot(e.x - cam.x, e.z - cam.z);
				if (e.que === 'chapa') { if (v) v.golpe = Math.max(v.golpe, Math.min(1, 0.25 + e.fuerza / 90)); }
				else if (e.que === 'choca') { const n = Math.min(14, 3 + e.fuerza * 0.7); c.choque(e.x, e.y, e.z, 0, 1, 0, 'chapa', e.fuerza > 9); c.polvo(e.x, e.y - 0.5, e.z, n, 1.5); this.sacude = Math.min(1.1, this.sacude + topar((e.fuerza / 24) * (1.2 - cerca / 12), 0, 0.8)); }
				else if (e.que === 'revienta') {
					c.explosion(e.x, e.y, e.z, p.mundo.piso(e.x, e.y + 0.3, e.z)); c.explosion(e.x, e.y + 1.1, e.z, -Infinity); c.polvo(e.x, e.y, e.z, 20, 3);
					this.luz(e.x, e.y + 1, e.z, 18, 9, 3.4, 18, 0.35);
					this.sacude = Math.min(1.2, this.sacude + topar(1.4 - cerca / 20, 0, 1.1));
				} else if (e.que === 'sube') c.polvo(e.x, e.y - 0.8, e.z, 5, 1);
				break;
			}
		}
	}
	private luz(x: number, y: number, z: number, r: number, g: number, b: number, radio: number, dura: number) { if (this.luces.length > 6) this.luces.shift(); this.luces.push({ x, y, z, r, g, b, radio, t: 0, dura }); }

	/** Punta del arma propia llevada al mundo, corrigiendo que las manos usan otro lente. */
	private fovMundo = 1.1;
	fovManos = 0.95;
	private bocaPropia(cam: Camara): number[] {
		const m = this.mm[0], q = PUNTOS[this.manos.arma].boca, k = Math.tan(this.fovMundo / 2) / Math.tan(this.fovManos / 2);
		const x = (m[0] * q[0] + m[4] * q[1] + m[8] * q[2] + m[12]) * k, y = (m[1] * q[0] + m[5] * q[1] + m[9] * q[2] + m[13]) * k, z = m[2] * q[0] + m[6] * q[1] + m[10] * q[2] + m[14];
		const sa = Math.sin(cam.alza), ca = Math.cos(cam.alza), sg = Math.sin(cam.giro), cg = Math.cos(cam.giro), y2 = y * ca - z * sa, z2 = y * sa + z * ca;
		return [cam.x + x * cg + z2 * sg, cam.y + y2, cam.z - x * sg + z2 * cg];
	}

	/** Mueve lo visible a mitad de camino entre dos tics (`k` de 0 a 1). */
	mover(p: Partida, k: number, dt: number, yo: number, suena?: (que: 'paso', v: Vista, id: number) => void) {
		this.t += dt;
		const [sx, sy, sz] = this.pintor.sol, m = p.mundo;
		for (const j of this.todos(p)) {
			const v = this.vista(j);
			if (v.aspecto !== j.aspecto) { this.vistas.delete(j.id); continue; }
			if (j.vivo) {
				const lejos = Math.hypot(j.x - v.ax, j.y - v.ay, j.z - v.az) > 3;
				v.x = lejos ? j.x : mezclar(v.ax, j.x, k); v.y = lejos ? j.y : mezclar(v.ay, j.y, k); v.z = lejos ? j.z : mezclar(v.az, j.z, k);
				// La vitrina no participa en los tics de la partida. Su giro anterior nunca se actualiza.
				v.giro = j === this.vitrina ? j.giro : v.ag + giroCorto(j.giro - v.ag) * k;
				v.alza = mezclar(v.aa, j.alza, k);
			}
			const r = Math.hypot(j.vx, j.vz);
			if (j.vivo && j.suelo && !j.en && j.barre <= 0 && r > 0.6) {
				v.fase += r * dt * 1.52;
				if (Math.floor(v.fase / Math.PI) !== v.pisada) { v.pisada = Math.floor(v.fase / Math.PI); if (r > 4 && j.alto > 1.5) { suena?.('paso', v, j.id); if (j.id !== yo && this.z.n() < 0.5) this.chispas.polvo(v.x, v.y, v.z, 1, 0.7); } }
			}
			v.baja = hacia(v.baja, j.alto < CUERPO.alto ? 1 : 0, 16, dt);
			v.barre = hacia(v.barre, j.barre > 0 ? 1 : 0, 15, dt);
			v.aire = hacia(v.aire, j.suelo ? 0 : 1, 13, dt);
			v.tiro = Math.max(0, v.tiro - dt * 8);
			v.golpe = Math.max(0, v.golpe - dt * 9);
			if (v.caido >= 0) v.caido += dt;
			v.nace = Math.max(0, v.nace - dt);
			if (v.zarpa > 0) { v.zarpa += dt * (j.zombi === 4 ? 1.1 : j.zombi === 3 ? 1.25 : 1.9); if (v.zarpa >= 1) v.zarpa = 0; }
			v.tumbado = hacia(v.tumbado, j.derribo > 0 ? 1 : 0, 12, dt);
			// Cuánto sol y cielo le llega, preguntando de vez en cuando.
			if (++v.mira % 7 === 0) {
				v.mSol = m.rayo(v.x, v.y + 1.1, v.z, sx, sy, sz, 60) ? 0 : 1;
				let c = 0;
				for (const [a, b] of [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) { const l = Math.hypot(a, 1, b); if (!m.rayo(v.x, v.y + 1.2, v.z, a / l, 1 / l, b / l, 12)) c++; }
				v.mCielo = c / 5;
			}
			v.sol = hacia(v.sol, v.mSol, 9, dt);
			v.cielo = hacia(v.cielo, v.mCielo, 7, dt);
		}
		this.rodar(p, k, dt);
		for (const c of p.cohetes) {
			const r = this.cohetes.get(c.id) ?? { x: c.x, y: c.y, z: c.z, estela: 0 };
			this.cohetes.set(c.id, r);
			r.estela += dt;
			if (c.que === 'granada' || c.que === 'pelota') { r.estela = 0; continue; }
			while (r.estela > 0.012) { r.estela -= 0.012; const q = this.z.n(); this.chispas.estela(mezclar(r.x, c.x, q), mezclar(r.y, c.y, q), mezclar(r.z, c.z, q)); }
		}
		for (const id of this.cohetes.keys()) if (!p.cohetes.some((c) => c.id === id)) this.cohetes.delete(id);
		for (const l of this.luces) l.t += dt;
		this.luces = this.luces.filter((l) => l.t < l.dura);
		this.sacude = Math.max(0, this.sacude - dt * 2.6);
		this.chispas.pasar(dt);
	}

	private rodar(p: Partida, k: number, dt: number) {
		const c0 = this.chispas, [sx, sy, sz] = this.pintor.sol;
		for (const c of p.carros) {
			const v = this.rodado(c), lejos = Math.hypot(c.x - v.ax, c.y - v.ay, c.z - v.az) > 4, t = CARROS[c.clase];
			v.x = lejos ? c.x : mezclar(v.ax, c.x, k); v.y = lejos ? c.y : mezclar(v.ay, c.y, k); v.z = lejos ? c.z : mezclar(v.az, c.z, k);
			v.giro = v.ag + giroCorto(c.giro - v.ag) * k; v.torre = v.at + giroCorto(c.torre - v.at) * k;
			if (c.vuelve > 0) { v.golpe = 0; continue; }
			const s = Math.sin(v.giro), q = Math.cos(v.giro), vf = -c.vx * s - c.vz * q, vl = c.vx * q - c.vz * s, gira = giroCorto(c.giro - v.ag) * 60, r = c.clase === 'pickup' ? 0.47 : 0.6;
			if (t.vuela) {
				// Las aspas agarran vuelo al subirse alguien y se van apagando solas.
				v.vf = hacia(v.vf, c.gente[0] || !c.suelo ? 1 : 0, 1.4, dt); v.rueda = (v.rueda + v.vf * dt * (t.vuela === 'heli' ? 19 : 31)) % (Math.PI * 2); v.golpe = Math.max(0, v.golpe - dt * 6); v.mece = v.ladea = 0;
				if (++v.mira % 9 === 0) { v.sol = p.mundo.rayo(v.x, v.y + 2.6, v.z, sx, sy, sz, 70) ? 0.12 : 1; v.cielo = p.mundo.rayo(v.x, v.y + 2.8, v.z, 0, 1, 0, 12) ? 0.45 : 1; }
				const h = p.mundo.piso(v.x, v.y + 0.4, v.z), mal = 1 - c.vida / t.vida;
				if (t.vuela === 'heli' && v.vf > 0.5 && v.y - h < 6 && this.z.n() < dt * 30) { const a = this.z.n() * 6.28; c0.polvo(v.x + Math.cos(a) * 3, h + 0.05, v.z + Math.sin(a) * 3, 1, 1.6); }
				if (mal > 0.5 && (v.humo += dt * (mal > 0.8 ? 40 : 14)) > 1) { v.humo = 0; if (mal > 0.8) c0.estela(v.x, v.y + 1.4, v.z); else c0.polvo(v.x, v.y + 1.4, v.z, 1, 0.6); }
				continue;
			}
			v.rueda = (v.rueda + (vf * dt) / r) % (Math.PI * 2);
			v.timon = hacia(v.timon, topar(Math.abs(vf) > 1 ? Math.atan((gira * 2.8) / vf) : 0, -0.6, 0.6), 12, dt);
			// La carrocería se mece: levanta la trompa al acelerar y se recuesta en las curvas.
			v.mece = hacia(v.mece, topar((vf - v.vf) / Math.max(dt, 0.004) / 260, -0.09, 0.07), 7, dt); v.vf = hacia(v.vf, vf, 30, dt);
			v.ladea = hacia(v.ladea, c.clase === 'pickup' ? topar(gira * vf * 0.0042 + vl * 0.006, -0.12, 0.12) : 0, 8, dt);
			v.patada = Math.max(0, v.patada - dt * 3.2); v.golpe = Math.max(0, v.golpe - dt * 6);
			if (++v.mira % 9 === 0) { v.sol = p.mundo.rayo(v.x, v.y + 1.9, v.z, sx, sy, sz, 70) ? 0.12 : 1; v.cielo = p.mundo.rayo(v.x, v.y + 2.4, v.z, 0, 1, 0, 12) ? 0.45 : 1; }
			// Tierra de las llantas, humo del turbo y del motor golpeado.
			const atras = (x: number, z: number): [number, number] => [v.x + x * q + z * s, v.z - x * s + z * q], rapido = Math.hypot(c.vx, c.vz), n = this.z.n();
			if (c.suelo && n < dt * (Math.abs(vl) > 2.5 || c.derrapa ? 46 : rapido > 6 ? 9 : 0)) { const [x, z] = atras(this.z.n() < 0.5 ? -0.85 : 0.85, t.eje[1]); c0.polvo(x, v.y + 0.05, z, 1, Math.abs(vl) > 2.5 ? 1.5 : 0.9); }
			if (c.soplando) { const [x, z] = atras(this.z.n() < 0.5 ? -0.5 : 0.5, 2.5); c0.estela(x, v.y + 0.45, z); this.luz(x, v.y + 0.45, z, 2.4, 1.5, 0.7, 3.4, 0.05); }
			const mal = 1 - c.vida / t.vida;
			if (mal > 0.55 && (v.humo += dt * (mal > 0.8 ? 34 : 12)) > 1) { v.humo = 0; const [x, z] = atras((this.z.n() - 0.5) * 0.7, c.clase === 'pickup' ? -1.5 : 1.6); if (mal > 0.8) c0.estela(x, v.y + 1.2, z); else c0.polvo(x, v.y + 1.2, z, 1, 0.6); }
		}
	}
	/** Los carros, con su sombra. El tuyo se corre lo que todavía falta por corregir de la red. */
	private ponerCarros(p: Partida, f: Figura[], mq: Quads, yo: Jugador | undefined, cam: Camara, corre?: { x: number; y: number; z: number }) {
		for (const c of p.carros) {
			if (c.vuelve > 0) continue;
			const v = this.rodado(c), mio = !!yo && yo.en === c.id && yo.puesto === 0 ? corre : undefined, x = v.x + (mio?.x ?? 0), y = v.y + (mio?.y ?? 0), z = v.z + (mio?.z ?? 0), s = Math.sin(v.giro), q = Math.cos(v.giro), t = CARROS[c.clase];
			if (-Math.sin(cam.giro) * (x - cam.x) - Math.cos(cam.giro) * (z - cam.z) < -5) continue;
			posarCarro(c.clase, { x, y, z, giro: v.giro, cabeceo: c.cabeceo + v.mece, ladea: c.ladea + v.ladea, rueda: v.rueda, timon: v.timon, torre: v.torre, torreA: c.torreA, patada: v.patada }, v.huesos);
			const ves = this.vestirCarro(c.clase, c.pinta), de = c.gente.map((id) => (id ? p.jugadores.find((j) => j.id === id) : undefined)).find(Boolean);
			f.push({ malla: this.carros[c.clase], huesos: v.huesos, paleta: ves.paleta, dibujo: ves.dibujo, sol: v.sol, cielo: v.cielo, golpe: v.golpe * 0.5, borde: yo && de && de !== yo && !(yo.en === c.id) ? (enemigos(yo, de) ? this.borde : this.aliado) : undefined });
			for (const o of t.discos) { const h = p.mundo.piso(x + s * o, y + 0.9, z + q * o), d = (y - h) * (t.vuela ? 0.3 : 1); if (d < 7) plano(mq, x + s * o, h + 0.016, z + q * o, 0, 1, 0, t.radio * 1.35 * (1 + Math.max(0, d) * 0.08), 0, S.sombra, 0.05, 0.03, 0.09, 0.9 * (1 - Math.max(0, d) / 7)); }
		}
	}
	/** Manos propias: siguen a la mirada con un poco de retraso y sienten cada tiro. */
	moverManos(j: Jugador, dt: number, mx: number, my: number) {
		const m = this.manos, a = ARMAS[j.armas[j.arma]];
		m.arma = j.armas[j.arma];
		m.t += dt;
		m.mira = j.mira * j.mira * (3 - 2 * j.mira);
		m.saca = topar(j.saca / a.saca, 0, 1);
		m.recarga = j.recarga > 0 ? 1 - j.recarga / recargaDe(j) : 0;
		m.rezaX = hacia(m.rezaX, topar(mx * -0.35, -0.045, 0.045), 14, dt);
		m.rezaY = hacia(m.rezaY, topar(my * 0.35, -0.035, 0.035), 14, dt);
		m.atras = hacia(m.atras, 0, 15, dt);
		m.sube = hacia(m.sube, 0, 13, dt);
		m.cae = hacia(m.cae, 0, 9, dt);
		const r = Math.hypot(j.vx, j.vz);
		m.corre = hacia(m.corre, j.suelo && j.barre <= 0 ? topar(r / 7, 0, 1) : 0, 10, dt);
		m.fase = this.vista(j).fase;
		m.barre = hacia(m.barre, j.barre > 0 ? 1 : 0, 12, dt);
		this.fogon = Math.max(0, this.fogon - dt);
	}
	get aliado() { return this.borde === BORDES.celeste ? ALIADO2 : ALIADO; }
	patear(t: TipoArma) { const f = { metralleta: 0.036, rifle: 0.05, pistola: 0.05, sniper: 0.13, escopeta: 0.13, bazuca: 0.15 }[t]; this.manos.atras = Math.min(0.17, this.manos.atras + f); this.manos.sube = Math.min(0.3, this.manos.sube + f * (t === 'metralleta' ? 0.7 : 1.3)); }

	escena(p: Partida, k: number, cam: Camara, yo: Jugador | undefined, propia: boolean, gris = 0, corre?: { x: number; y: number; z: number }): Escena {
		this.fovMundo = cam.fov;
		const f: Figura[] = [], mq = this.manchas, sombras: [number, number, number, number][] = [];
		mq.n = this.quads.n = this.destellos.n = this.esprais.n = 0;
		if (this.muestra) this.mostrar(f, cam);
		for (const j of this.todos(p)) {
			if (this.muestra && j === this.vitrina) continue;
			const v = this.vista(j), muerto = !j.vivo;
			// En el tanque nadie se ve; en el pickup, el que maneja va sentado.
			const mueble = !muerto && j.en ? p.carros.find((c) => c.id === j.en) : undefined, sentado = !!mueble && guardado(p, j);
			if (sentado && mueble!.clase === 'tanque') continue;
			if (j.planea && !muerto && !mueble) { const e = propia && j === yo ? 0.6 : 0, g = giroXYZ(v.x + Math.sin(this.t * 1.7) * 0.05 - Math.sin(v.giro) * e, v.y + 2.35 + e, v.z - Math.cos(v.giro) * e, Math.sin(this.t * 2.1) * 0.06, v.giro, Math.sin(this.t * 1.7) * 0.07); f.push({ malla: this.paraguas, huesos: g, paleta: v.paleta, sol: v.sol, cielo: v.cielo, borde: j === yo || !yo ? undefined : enemigos(yo, j) ? this.borde : this.aliado }); }
			if (muerto && (v.caido < 0 || v.caido > 6)) continue;
			if (!muerto && !mueble) sombras.push([v.x, v.y, v.z, 0.5 * j.talla]);
			if (propia && j === yo) continue;
			// Lo que queda a la espalda no se dibuja.
			const dx = v.x - cam.x, dz = v.z - cam.z;
			if (-Math.sin(cam.giro) * dx - Math.cos(cam.giro) * dz < -2.5) continue;
			const s = Math.sin(v.giro), q = Math.cos(v.giro), t = j.armas[j.arma], a = ARMAS[t];
			posar({
				x: muerto ? v.donde[0] : v.x, y: muerto ? v.donde[1] : v.y, z: muerto ? v.donde[2] : v.z, giro: muerto ? v.donde[3] : sentado ? this.rodado(mueble!).giro : v.giro, alza: v.alza, lado: mueble ? 0 : j.vx * q - j.vz * s, frente: mueble ? 0 : -j.vx * s - j.vz * q,
				fase: v.fase * (j.zombi ? 1.25 / j.talla : 1), baja: v.baja * (1 - v.tumbado), zombi: j.zombi > 0, zarpa: v.zarpa, tumbado: v.tumbado, barre: v.barre, aire: v.aire * (1 - v.barre), arma: t, recarga: j.recarga > 0 ? 1 - j.recarga / recargaDe(j) : 0, tiro: v.tiro, baile: j.vivo ? j.baile : 0, cualBaile: j.gala[G.baile], maneja: sentado ? topar(-this.rodado(mueble!).timon * 1.8, -1, 1) : undefined, caido: muerto ? v.caido : -1, caeA: v.caeA, t: this.t + j.id
			}, v.huesos, v.arma);
			if (j.zombi) { v.arma.fill(0); this.crecer(v.huesos, muerto ? v.donde[0] : v.x, muerto ? v.donde[1] : v.y, muerto ? v.donde[2] : v.z, j.talla, muerto ? 0 : -1.75 * (v.nace / NACE) ** 1.6 * j.talla); }
			const lleva = p.cosas.length ? cargaDe(p, j) : undefined, borde = j === yo || !yo ? undefined : enemigos(yo, j) ? this.borde : this.aliado, luz = { sol: v.sol, cielo: v.cielo, golpe: Math.max(j.zombi === 5 && v.zarpa > 0 ? 0.35 + Math.sin(this.t * 40) * 0.35 : 0, v.golpe * (j.zombi === 4 ? 0.22 : j.zombi ? 0.5 : 0.75), j.protegido > 0 ? 0.25 + Math.sin(this.t * 24) * 0.2 : 0), borde };
			const ves = this.vestir(t, pintaDe(j.gala, t));
			f.push({ malla: this.cuerpoDe(j.aspecto), huesos: v.huesos, paleta: v.paleta, dibujo: this.tela(j), ...luz });
			if (lleva?.clase === 'bola' && !muerto) { const m = new Float32Array(16); if (v.arma[15]) { m.set(v.arma); m[13] += 0.06; f.push({ malla: this.bola, huesos: m, paleta: this.pintas.bazuca, sol: v.sol, cielo: v.cielo }); } }
			else if (v.arma[15] && !sentado) { f.push({ malla: this.armas[t], huesos: v.arma, paleta: ves.paleta, dibujo: ves.dibujo, ...luz }); this.enCargador(v.arma, v.carga, t); if (!(t === 'bazuca' && j.balas[j.arma] === 0)) f.push({ malla: this.cargas[t], huesos: v.carga, paleta: ves.paleta, dibujo: ves.dibujo, ...luz }); }
		}
		if (p.carros.length) this.ponerCarros(p, f, mq, yo, cam, corre);
		this.ponerCosas(p, f, mq, yo, cam);
		if (p.horda) { this.ponerPuestos(p, f, mq, yo); this.ponerObras(p, f, mq, yo); }
		if (p.ultimo) this.ponerBotin(p.ultimo, f, mq, cam);
		for (const c of p.cohetes) {
			if (c.que === 'pelota') { this.chispas.pelota(c.x, c.y, c.z, c.id); continue; }
			if (c.que === 'granada') {
				const r = this.cohetes.get(c.id), g = giroXYZ(r ? mezclar(r.x, c.x, k) : c.x, (r ? mezclar(r.y, c.y, k) : c.y) + 0.01, r ? mezclar(r.z, c.z, k) : c.z, c.vida * 7, c.vida * 3, c.vida * 5);
				f.push({ malla: this.granada, huesos: g, paleta: this.pintas.bazuca, sol: 0.7, cielo: 1, golpe: c.vida < 0.6 && c.vida * 10 % 1 < 0.4 ? 0.6 : 0, borde: this.borde });
				continue;
			}
			const r = this.cohetes.get(c.id), l = Math.hypot(c.vx, c.vy, c.vz), z: [number, number, number] = [-c.vx / l, -c.vy / l, -c.vz / l];
			let xx = z[2], xz = -z[0];
			const n = Math.hypot(xx, xz) || 1;
			xx /= n; xz /= n;
			const h = new Float32Array([xx, 0, xz, 0, z[1] * xz, z[2] * xx - z[0] * xz, -z[1] * xx, 0, z[0], z[1], z[2], 0, r ? mezclar(r.x, c.x, k) : c.x, r ? mezclar(r.y, c.y, k) : c.y, r ? mezclar(r.z, c.z, k) : c.z, 1]);
			f.push({ malla: this.cohete, huesos: h, paleta: this.pintas.bazuca, sol: 1, cielo: 1 });
		}
		for (const [x, y, z, r] of sombras) { const h = p.mundo.piso(x, y + 0.1, z), d = y - h; if (d < 6) plano(mq, x, h + 0.015, z, 0, 1, 0, r * (1 + d * 0.12), 0, S.sombra, 0.05, 0.03, 0.09, 0.95 * (1 - d / 6)); }
		const cg = Math.cos(cam.giro), sg = Math.sin(cam.giro), ca = Math.cos(cam.alza), sa = Math.sin(cam.alza);
		this.chispas.armar(this.quads, mq, [cg, 0, -sg], [sg * sa, ca, cg * sa], cam);

		if (p.ultimo) this.llueve(cam, cg, sg);
		if (!this.muestra?.espray && this.muestra?.espray !== 0) this.pegados.delete(-1);
		for (const [id, q] of this.pegados) {
			// Sale con un golpe de tamaño. Recibe algo de sombra para que no parezca encendido.
			const k = id < 0 ? 1 : Math.min(1, (q.t += 0.016) * 6), l = id < 0 ? 1 : 0.62 + 0.3 * (p.mundo.rayo(q.x + q.nx * 0.1, q.y + q.ny * 0.1, q.z + q.nz * 0.1, ...(this.pintor.sol as [number, number, number]), 40) ? 0 : 1), u = (q.n % 4) / 4, w = (q.n >> 2) / 4;
			plano(this.esprais, q.x + q.nx * 0.015, q.y + q.ny * 0.015, q.z + q.nz * 0.015, q.nx, q.ny, q.nz, ESPRAY.medio * (1.25 - k * 0.25), q.gira, 0, l, l, l, k, [u, w, u + 0.25, w + 0.25]);
		}

		const manos: Figura[] = [], m = this.manos;
		if (propia && yo?.vivo && !(m.arma === 'sniper' && m.mira > 0.82)) {
			const [A, C, I, D] = this.mm, v = this.vista(yo), luz = { sol: v.sol * 0.9, cielo: v.cielo };
			posarManos(m, A, C, I, D);
			if (cargaDe(p, yo)?.clase === 'bola') {
				manos.push({ malla: this.bola, huesos: giroXYZ(0.03 + m.rezaX, -0.36 + m.rezaY + Math.sin(m.fase * 2) * 0.012 * m.corre, -0.62, 0.35, 0.15, 0.05), paleta: this.pintas.bazuca, ...luz });
			} else {
			const ves = this.vestir(m.arma, pintaDe(yo.gala, m.arma)), dibujo = this.tela(yo);
			manos.push({ malla: this.armas[m.arma], huesos: A, paleta: ves.paleta, dibujo: ves.dibujo, ...luz });
			if (!(m.arma === 'bazuca' && yo.balas[yo.arma] === 0 && m.recarga < 0.3)) manos.push({ malla: this.cargas[m.arma], huesos: C, paleta: ves.paleta, dibujo: ves.dibujo, ...luz });
			manos.push({ malla: this.brazos[0], huesos: I, paleta: v.paleta, dibujo, ...luz }, { malla: this.brazos[1], huesos: D, paleta: v.paleta, dibujo, ...luz });
			}
			if (this.fogon > 0) {
				const b = PUNTOS[m.arma].boca, x = A[0] * b[0] + A[4] * b[1] + A[8] * b[2] + A[12], y = A[1] * b[0] + A[5] * b[1] + A[9] * b[2] + A[13], z = A[2] * b[0] + A[6] * b[1] + A[10] * b[2] + A[14] - 0.02, g = m.arma === 'metralleta' ? 0.1 : 0.2, d = this.destellos, w = this.calma ? 0.4 : 1;
				plano(d, x, y, z, 0, 0, 1, g * 1.9, 0, S.brillo, 1.2 * w, 0.62 * w, 0.22 * w, 0.75);
				plano(d, x, y, z, 0, 0, 1, g, this.giroFogon, S.fogonazo, 1.9 * w, 1.45 * w, 0.75 * w, 1);
				for (let i = 0; i < d.n; i++) d.d[i * 10 + 9] = 1;
			}
		} else if (propia && yo?.vivo) posarManos(m, this.mm[0], this.mm[1], this.mm[2], this.mm[3]);
		const luces = [...this.luces].sort((a, b) => b.r * (1 - b.t / b.dura) - a.r * (1 - a.t / a.dura)).slice(0, 3).map((l) => { const q = (1 - l.t / l.dura) * (this.calma ? 0.5 : 1); return { ...l, r: l.r * q, g: l.g * q, b: l.b * q }; });
		return { camara: cam, t: this.t, figuras: f, manos, fovManos: this.fovManos, destellos: this.destellos, esprais: this.esprais, luces, manchas: mq, chispas: this.quads, gris, cortina: p.ultimo && !p.fin ? p.ultimo : undefined };
	}
	/** Flota delante de la cámara, a un lado del armario. */
	private mostrar(f: Figura[], cam: Camara) {
		const q = this.muestra!, asp = this.pintor.ancho / this.pintor.alto, lejos = q.espray !== undefined && (asp < 1 || this.enPase) ? 3.9 : 2.6, t = Math.tan(cam.fov / 2) * lejos, dx = asp > 1 ? t * asp * (this.enPase ? 0.32 : 0.48) : 0, dy = (asp > 1 ? this.enPase ? t * 0.45 : -0.02 : t * 0.5) + Math.sin(this.t * 1.6) * 0.02;
		const v = giroXYZ(cam.x, cam.y, cam.z, cam.alza, cam.giro, 0), p = [0, 1, 2].map((i) => v[i] * dx + v[4 + i] * dy - v[8 + i] * lejos + v[12 + i]);
		if (q.espray !== undefined) { this.pegados.set(-1, { n: q.espray, t: 1, x: p[0], y: p[1], z: p[2], nx: v[8], ny: v[9], nz: v[10], gira: Math.sin(this.t) * 0.06 }); return; }
		if (q.carro) {
			// Da vueltas despacio, un poco visto desde arriba, y mueve las llantas de adelante.
			const ves = this.vestirCarro(q.carro, q.pinta ?? 0), largo = q.carro === 'heli' || q.carro === 'avion' ? 7.6 : q.carro === 'tanque' ? 6.6 : 5.4, a = (asp > 1 ? t * asp * 0.86 : t * asp * 1.75) / largo, h = this.exhibido;
			posarCarro(q.carro, { x: 0, y: -1, z: 0, giro: this.t * 0.55, cabeceo: 0, ladea: 0, rueda: this.t * 2, timon: Math.sin(this.t * 0.9) * 0.4, torre: this.t * 0.55 + Math.sin(this.t * 0.6) * 0.5, torreA: 0.08, patada: 0 }, h);
			const base = por(giroXYZ(p[0], p[1], p[2], cam.alza, cam.giro, 0), giroXYZ(0, 0, 0, 0.24, 0, 0));
			for (let i = 0; i < 12; i++) base[i] *= a;
			for (let i = 0; i < HUESOS_CARRO; i++) h.set(por(base, h.subarray(i * 16, i * 16 + 16)), i * 16);
			f.push({ malla: this.carros[q.carro], huesos: h, paleta: ves.paleta, dibujo: ves.dibujo, sol: 0.75, cielo: 1, borde: [0.42, 0.36, 0.28] });
			return;
		}
		if (!q.arma) return;
		const ves = this.vestir(q.arma, q.pinta ?? 0), g = 1.57 + Math.sin(this.t * 0.7) * 0.8, ancho = asp > 1 ? t * asp * 0.8 : t * asp * 1.6, [largo, centro] = ({ metralleta: [0.87, 0.13], sniper: [1.34, 0.31], bazuca: [1.18, 0.03], rifle: [1.13, 0.24], escopeta: [1.1, 0.19], pistola: [0.5, 0.11] } as Record<TipoArma, number[]>)[q.arma], a = Math.min(ancho / largo, 2.6);
		const h = por(por(giroXYZ(p[0], p[1], p[2], cam.alza, cam.giro, 0), giroXYZ(0, 0, 0, 0.1, g, 0)), giroXYZ(0, -0.04 * a, centro * a, 0, 0, 0)), c = new Float32Array(16), luz = { sol: 0.75, cielo: 1, borde: [0.42, 0.36, 0.28] as [number, number, number] };
		for (let i = 0; i < 12; i++) h[i] *= a;
		this.enCargador(h, c, q.arma);
		f.push({ malla: this.armas[q.arma], huesos: h, paleta: ves.paleta, dibujo: ves.dibujo, ...luz }, { malla: this.cargas[q.arma], huesos: c, paleta: ves.paleta, dibujo: ves.dibujo, ...luz });
	}
	probarEfecto(j: Jugador) { const v = this.vista(j); this.chispas.pum(j.x, j.y + 1, j.z + 0.5, v.colores, j.gala[G.efecto]); }
	/** Agranda un cuerpo desde sus pies y lo hunde en el piso mientras sale. */
	private crecer(h: Float32Array, x: number, y: number, z: number, s: number, hundido: number) {
		const o = [x, y, z];
		for (let i = 0; i < h.length; i += 16) {
			for (let k = 0; k < 11; k++) h[i + k] *= s;
			for (let k = 0; k < 3; k++) h[i + 12 + k] = o[k] + (h[i + 12 + k] - o[k]) * s;
			h[i + 13] += hundido;
		}
	}
	private hilo: Malla; private obrajes: Record<'barricada' | 'tripode' | 'torreta' | 'trampa', Malla> | null = null; private golpeadas = new Map<number, number>();
	/** Con el menú de poner abierto se marca dónde quedaría. */
	poniendo = false;
	private ponerObras(p: Partida, f: Figura[], mq: Quads, yo?: Jugador) {
		// Se moldean la primera vez que hacen falta: quien no juega zombis no las paga.
		const m = (this.obrajes ??= { barricada: this.pintor.malla(barricada()), tripode: this.pintor.malla(tripode()), torreta: this.pintor.malla(torreta()), trampa: this.pintor.malla(trampa()) }), pal = this.pintas.bazuca;
		for (const o of p.obras) {
			const g = Math.max(0, (this.golpeadas.get(o.id) ?? 0) - 0.08), mal = 1 - o.vida, luz = { paleta: pal, sol: 0.8, cielo: 1, golpe: g * 0.6 };
			if (g) this.golpeadas.set(o.id, g); else this.golpeadas.delete(o.id);
			if (o.clase === 'barricada') f.push({ malla: m.barricada, huesos: giroXYZ(o.x, o.y - mal * 0.22, o.z, mal * 0.22 + Math.sin(this.t * 60) * g * 0.05, o.giro, mal * 0.1), ...luz });
			else if (o.clase === 'torreta') f.push({ malla: m.tripode, huesos: giroXYZ(o.x, o.y, o.z, 0, o.giro, 0), ...luz }, { malla: m.torreta, huesos: giroXYZ(o.x, o.y + TORRETA.boca - 0.2, o.z, mal * -0.3, o.mira, mal * 0.12), ...luz });
			else { f.push({ malla: m.trampa, huesos: giroXYZ(o.x, o.y, o.z, 0, o.giro, 0), ...luz }); if (o.enfria <= 0) plano(mq, o.x, o.y + 0.13, o.z, 0, 1, 0, 1.5, 0, S.brillo, 0.25, 0.8, 1.2, 0.35 + Math.sin(this.t * 9) * 0.12); }
		}
		if (this.poniendo && yo?.vivo) { const s = sitioObra(p, yo, 'trampa'), ok = !s.no; plano(mq, s.x, s.y + 0.03, s.z, 0, 1, 0, 1.15, 0, S.aro, ok ? 0.3 : 1.4, ok ? 1.3 : 0.25, ok ? 0.45 : 0.2, 0.9); }
	}
	private ponerPuestos(p: Partida, f: Figura[], mq: Quads, yo?: Jugador) {
		for (const s of p.mundo.datos.lugares.puestos ?? []) {
			const a = Math.atan2(s.x, s.z), v = s.vende as Venta, y = s.y + 1.62 + Math.sin(this.t * 2 + s.x) * 0.06, g = this.t * 1.1 + s.z;
			f.push({ malla: this.puesto, huesos: giroXYZ(s.x, s.y, s.z, 0, a, 0), paleta: this.pintas.bazuca, sol: 0.8, cielo: 1 });
			const m = v === 'granadas' ? this.granada : v === 'botiquin' ? this.olla : v === 'taller' ? this.engranaje : this.armas[v];
			f.push({ malla: m, huesos: giroXYZ(s.x, y, s.z, 0, g, 0), paleta: this.pintas[v] ?? this.pintas.bazuca, sol: 1, cielo: 1, borde: [0.9, 0.75, 0.2] });
			// Lo que te alcanza se enciende y se ve desde el otro lado del mapa.
			const da = !!yo?.vivo && !noCompra(yo, v) && yo.puntos >= precioDe(yo, v);
			plano(mq, s.x, s.y + 0.02, s.z, 0, 1, 0, da ? 2.3 : 1.5, 0, S.brillo, 1, 0.8, 0.25, (da ? 0.75 : 0.35) + Math.sin(this.t * 3) * 0.1);
			if (da) f.push({ malla: this.hilo, huesos: giroXYZ(s.x, s.y, s.z, 0, this.t * 0.6, 0), paleta: this.dorado, sol: 1, cielo: 1 });
		}
	}
	private raspao: Malla | null = null;
	/** Lo que hay tirado: gira sobre su mancha de luz. De lejos solo se ve la luz. */
	private ponerBotin(u: Ultimo, f: Figura[], mq: Quads, cam: Camara) {
		const sg = Math.sin(cam.giro), cg = Math.cos(cam.giro);
		this.raspao ??= this.pintor.malla(raspao());
		for (const q of u.botin) {
			if (!q.hay) continue;
			const dx = q.x - cam.x, dz = q.z - cam.z, d = Math.hypot(dx, dz);
			if (d > 95 || (d > 2.5 && -sg * dx - cg * dz < 0) || mq.lleno) continue;
			const [r, g, b] = COLOR_BOTIN[q.que], late = 0.42 + Math.sin(this.t * 3 + q.id) * 0.08;
			plano(mq, q.x, q.y + 0.02, q.z, 0, 1, 0, 0.95, 0, S.brillo, r, g, b, late);
			if (d > 42) continue;
			const y = q.y + 0.42 + Math.sin(this.t * 2.2 + q.id) * 0.05, a = this.t * 1.3 + q.id;
			if (q.que === 'arma') { const v = this.vestir(q.arma, 0); f.push({ malla: this.armas[q.arma], huesos: giroXYZ(q.x, y, q.z, 0.12, a, 0), paleta: v.paleta, dibujo: v.dibujo, sol: 0.8, cielo: 1, borde: [r * 0.6, g * 0.6, b * 0.6] }); }
			else f.push({ malla: q.que === 'vida' ? this.olla : q.que === 'escudo' ? this.raspao : this.granada, huesos: giroXYZ(q.x, q.que === 'granadas' ? y + 0.1 : y - 0.12, q.z, 0, a, q.que === 'escudo' ? 0.12 : 0), paleta: this.pintas.bazuca, sol: 0.9, cielo: 1, borde: [r * 0.5, g * 0.5, b * 0.5] });
		}
	}
	/** Cuánta lluvia te cae encima, de 0 a 1. */
	lluvia = 0;
	private llueve(cam: Camara, cg: number, sg: number) {
		const q = this.quads, n = Math.round(170 * this.lluvia * Math.max(0.4, this.chispas.cuanto)), h = (k: number) => { const s = Math.sin(k * 127.1) * 43758.5453; return s - Math.floor(s); };
		for (let i = 0; i < n && !q.lleno; i++) {
			// Cada gota vive en su casilla del mundo y se repite alrededor de la cámara.
			const L = 9, x = cam.x + ((((h(i) * L - cam.x) % L) + L) % L) - L / 2, z = cam.z + ((((h(i + 300) * L - cam.z) % L) + L) % L) - L / 2, y = cam.y + ((((h(i + 600) * 9 - this.t * (17 + h(i + 900) * 5) - cam.y) % 9) + 9) % 9) - 4, w = 0.017;
			for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) q.pon(x + cg * w * a, y + b * 0.38, z - sg * w * a, 0.6, 0.6, 0.86, 0.95, 1, b > 0 ? 0.12 : 0.72, 0);
		}
	}
	/** Banderas en su base, tiradas o en la espalda de alguien, y la bola si nadie la lleva. */
	private ponerCosas(p: Partida, f: Figura[], mq: Quads, yo: Jugador | undefined, cam: Camara) {
		for (const c of p.cosas) {
			const j = c.lleva ? p.jugadores.find((q) => q.id === c.lleva) : undefined;
			if (c.clase === 'bola') { if (!j) { f.push({ malla: this.bola, huesos: giroXYZ(c.x, c.y + 0.27 + (c.tirada ? 0 : 0.35 + Math.sin(this.t * 2.4) * 0.08), c.z, c.vz * 0.2, this.t * 1.6, -c.vx * 0.2), paleta: this.pintas.bazuca, sol: 1, cielo: 1, borde: [1.2, 1.1, 0.4] }); plano(mq, c.x, c.y + 0.02, c.z, 0, 1, 0, 0.9, 0, S.brillo, 1, 0.8, 0.2, 0.5); } continue; }
			const mia = !!yo && c.equipo === yo.equipo, [r, g, b] = (yo ? mia : c.equipo === 0) ? this.aliado : this.borde, pal = paletaDe([rgb(r, g, b)]);
			plano(mq, c.bx, c.by + 0.02, c.bz, 0, 1, 0, 1.7, 0, S.brillo, r, g, b, 0.55);
			if (j === yo && yo) continue;
			const v = j && this.vista(j), a = v ? v.giro : Math.sin(this.t * 0.7 + c.equipo) * 0.25 + Math.PI / 2;
			const h = v ? giroXYZ(v.x + Math.sin(a) * 0.3, v.y + 0.35, v.z + Math.cos(a) * 0.3, 0.22, a + Math.PI / 2, 0) : giroXYZ(c.x, c.y, c.z, c.tirada ? 0.5 : 0, a, 0);
			f.push({ malla: this.bandera, huesos: h, paleta: pal, sol: 1, cielo: 1, borde: [r * 0.5, g * 0.5, b * 0.5] });
		}
		void cam;
	}
	private enCargador(w: Float32Array, c: Float32Array, t: TipoArma) { const g = PUNTOS[t].cargador; c.set(w); for (let i = 0; i < 3; i++) c[12 + i] = w[i] * g[0] + w[4 + i] * g[1] + w[8 + i] * g[2] + w[12 + i]; }
}
