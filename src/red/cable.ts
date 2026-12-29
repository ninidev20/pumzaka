// Lo que viaja entre el navegador y el servidor. Lo que pasa muchas veces por segundo va en binario;
// lo que pasa de vez en cuando (entrar, avisos, frases) va en JSON.
import type { ColaDe, Rango } from '../nucleo/ligas';
import { ARMAS, CUERPO, type TipoArma } from '../nucleo/datos';
import { PIEZAS, tipoDe, type Carro } from '../nucleo/carros';
import type { Cosa } from '../nucleo/objetivos';
import type { Zona } from '../nucleo/zonas';
import { recargaDe, type Causa, type Que, type Entrada, type Evento, type Jugador, type Partida } from '../nucleo/partida';
import type { Modo } from '../nucleo/reglas';
import { CLASES, type Botin, type Ultimo } from '../nucleo/ultimo';
import type { Gala, Pegado } from '../nucleo/galas';
import type { Ganancia, Progreso } from '../nucleo/progreso';
import type { Clase } from '../nucleo/zombis';
import { CLASES_OBRA, type Obra } from '../nucleo/obras';

/** Sube cada vez que cambia lo que viaja: una página vieja se entera y pide recargar. */
export const VERSION = 10;
/** Cada cuántos tics sale una foto de la partida; con mucha gente, un poco menos seguido para no gastar datos. */
export const CADA = 2, cadaDe = (plazas: number) => (plazas > 12 ? 3 : CADA);
export const TIPO = { entradas: 1, foto: 2, eco: 3 } as const;

const TIPOS = Object.keys(ARMAS) as TipoArma[];
const MATES = ['', 'asfalto', 'concreto', 'contenedor', 'puerta', 'metal', 'madera', 'bus', 'lamina', 'techo', 'amarillo', 'agua', 'liso', 'invisible', 'pasto', 'arena', 'ladrillo', 'adoquin', 'casa', 'estuco', 'teja', 'tela', 'piedra', 'tronco', 'rio', 'hoja', 'penca', 'chapa'];
const VUELTA = Math.PI * 2, K16 = 65536 / VUELTA, KA = 20000;

export class Escribe {
	private v: DataView; private b: Uint8Array; n = 0;
	constructor(tam = 4096) { this.b = new Uint8Array(tam); this.v = new DataView(this.b.buffer); }
	private cabe(k: number) { if (this.n + k <= this.b.length) return; const b = new Uint8Array(this.b.length * 2); b.set(this.b); this.b = b; this.v = new DataView(b.buffer); }
	u8(x: number) { this.cabe(1); this.v.setUint8(this.n, x); this.n += 1; }
	i8(x: number) { this.cabe(1); this.v.setInt8(this.n, Math.max(-127, Math.min(127, Math.round(x)))); this.n += 1; }
	u16(x: number) { this.cabe(2); this.v.setUint16(this.n, x); this.n += 2; }
	i16(x: number) { this.cabe(2); this.v.setInt16(this.n, Math.max(-32767, Math.min(32767, Math.round(x)))); this.n += 2; }
	u32(x: number) { this.cabe(4); this.v.setUint32(this.n, x); this.n += 4; }
	f32(x: number) { this.cabe(4); this.v.setFloat32(this.n, x); this.n += 4; }
	trozo(o: Uint8Array) { this.cabe(o.length); this.b.set(o, this.n); this.n += o.length; }
	poner8(donde: number, x: number) { this.v.setUint8(donde, x); }
	/** Copia de lo escrito. */
	sacar(): Uint8Array<ArrayBuffer> { return this.b.slice(0, this.n) as Uint8Array<ArrayBuffer>; }
	vaciar() { this.n = 0; return this; }
}
export class Lee {
	private v: DataView; n = 0;
	constructor(b: ArrayBuffer | Uint8Array) { this.v = b instanceof Uint8Array ? new DataView(b.buffer, b.byteOffset, b.byteLength) : new DataView(b); }
	get queda() { return this.v.byteLength - this.n; }
	u8() { return this.v.getUint8(this.n++); }
	i8() { return this.v.getInt8(this.n++); }
	u16() { const x = this.v.getUint16(this.n); this.n += 2; return x; }
	i16() { const x = this.v.getInt16(this.n); this.n += 2; return x; }
	u32() { const x = this.v.getUint32(this.n); this.n += 4; return x; }
	f32() { const x = this.v.getFloat32(this.n); this.n += 4; return x; }
}

// ── Entradas ──────────────────────────────────────────────────────────────────────────────────────
/** Una entrada numerada, y qué momento de la partida estaba viendo quien la mandó (en cuartos de tic). */
export interface Orden { n: number; visto: number; e: Entrada }
const giro16 = (g: number) => Math.round((((g % VUELTA) + VUELTA) % VUELTA) * K16) & 65535;

/** Deja la entrada como va a llegar: el navegador adelanta con esto mismo y así no se desvía del servidor. */
export function redondear(e: Entrada): Entrada {
	const g = giro16(e.giro) / K16;
	return { ...e, mx: Math.round(Math.max(-1, Math.min(1, e.mx)) * 100) / 100, mz: Math.round(Math.max(-1, Math.min(1, e.mz)) * 100) / 100, giro: g > Math.PI ? g - VUELTA : g, alza: Math.round(Math.max(-1.54, Math.min(1.54, e.alza)) * KA) / KA };
}
export function escribirEntradas(w: Escribe, l: Orden[]) {
	w.u8(TIPO.entradas);
	w.u8(l.length);
	for (const { n, visto, e } of l) {
		w.u16(n & 65535);
		w.u16(visto & 65535);
		w.i8(e.mx * 100); w.i8(e.mz * 100);
		w.u16(giro16(e.giro)); w.i16(e.alza * KA);
		w.u8((e.saltar ? 1 : 0) | (e.agachar ? 2 : 0) | (e.disparar ? 4 : 0) | (e.apuntar ? 8 : 0) | (e.recargar ? 16 : 0) | (e.bailar ? 32 : 0) | (e.lanzar ? 64 : 0) | (e.usar ? 128 : 0));
		w.i8(e.arma);
	}
}
/** Devuelve null si el paquete no cuadra: viene de una página dañada o de alguien probando cosas. */
export function leerEntradas(r: Lee): Orden[] | null {
	const n = r.u8();
	if (n > 40 || r.queda !== n * 12) return null;
	const l: Orden[] = [];
	for (let i = 0; i < n; i++) {
		const num = r.u16(), visto = r.u16(), mx = Math.max(-1, r.i8() / 100), mz = Math.max(-1, r.i8() / 100), g = r.u16() / K16, alza = r.i16() / KA, b = r.u8(), arma = r.i8();
		l.push({ n: num, visto, e: { mx: Math.min(1, mx), mz: Math.min(1, mz), giro: g > Math.PI ? g - VUELTA : g, alza, saltar: !!(b & 1), agachar: !!(b & 2), disparar: !!(b & 4), apuntar: !!(b & 8), recargar: !!(b & 16), bailar: !!(b & 32), lanzar: !!(b & 64), usar: !!(b & 128), arma } });
	}
	return l;
}
/** Diferencia más corta entre dos números de 16 bits que dan la vuelta. */
export const resta16 = (a: number, b: number) => ((a - b + 98304) & 65535) - 32768;

// ── Tu propio estado, completo, para volver a empezar desde ahí ───────────────────────────────────
const PROPIOS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'barre', 'descanso', 'coyote', 'pideSalto', 'enfria', 'recarga', 'saca', 'calor', 'mira', 'baile', 'protegido', 'vuelve', 'derribo', 'ayuda'] as const;
export function escribirPropio(w: Escribe, j: Jugador, c?: Carro) {
	for (const k of PROPIOS) w.f32(j[k]);
	w.u8((j.suelo ? 1 : 0) | (j.alto < CUERPO.alto ? 2 : 0) | (j.teniaSalto ? 4 : 0) | (j.teniaAgacha ? 8 : 0) | (j.teniaGatillo ? 16 : 0) | (j.celebra ? 32 : 0) | (j.vivo ? 64 : 0) | (j.teniaLanzar ? 128 : 0));
	w.u8(j.granadas | (j.planea ? 128 : 0));
	w.u16(Math.min(65535, j.puntos)); w.u8(j.vidaMax); w.u8(j.mejoras); w.u32(j.cartas); w.u8(j.escoge); w.u8(j.seguros); w.u8(Math.ceil(j.escudo) | (j.aire ? 128 : 0)); w.u8(j.lugar);
	w.u8(Math.max(0, Math.min(255, Math.ceil(j.vida))));
	w.u8(j.arma);
	w.u16(j.tiros & 65535);
	w.u16(j.bajas); w.u16(j.muertes);
	w.u8(j.balas.length);
	j.armas.forEach((a, i) => { w.u8(TIPOS.indexOf(a)); w.u8(j.balas[i]); });
	// Si vas en un carro, va completo: quien maneja sigue desde ahí sin esperar.
	w.u8(c ? c.id : 0);
	if (c) { w.u8(j.puesto | (c.suelo ? 16 : 0) | (c.soplando ? 32 : 0)); for (const k of PIEZAS) w.f32(c[k]); }
}
export interface Rueda { id: number; piezas: Pick<Carro, (typeof PIEZAS)[number] | 'suelo' | 'soplando'> }
export function leerPropio(r: Lee, j: Jugador): Rueda | null {
	for (const k of PROPIOS) j[k] = r.f32();
	const b = r.u8();
	j.suelo = !!(b & 1); j.alto = b & 2 ? CUERPO.agachado : CUERPO.alto; j.teniaSalto = !!(b & 4); j.teniaAgacha = !!(b & 8); j.teniaGatillo = !!(b & 16); j.celebra = !!(b & 32); j.vivo = !!(b & 64); j.teniaLanzar = !!(b & 128);
	const gr = r.u8(); j.granadas = gr & 127; j.planea = !!(gr & 128);
	j.puntos = r.u16(); j.vidaMax = r.u8(); j.mejoras = r.u8(); j.cartas = r.u32(); j.escoge = r.u8(); j.seguros = r.u8(); const es = r.u8(); j.escudo = es & 127; j.aire = !!(es & 128); j.lugar = r.u8();
	j.vida = r.u8(); j.arma = r.u8(); j.tiros = r.u16(); j.bajas = r.u16(); j.muertes = r.u16();
	const n = r.u8(), armas: TipoArma[] = [], balas: number[] = [];
	for (let i = 0; i < n; i++) { armas.push(TIPOS[r.u8()]); balas.push(r.u8()); }
	j.armas = armas; j.balas = balas;
	j.en = r.u8(); j.puesto = 0;
	if (!j.en) return null;
	const q = r.u8(), piezas = { suelo: !!(q & 16), soplando: !!(q & 32) } as Rueda['piezas'];
	j.puesto = q & 15;
	for (const k of PIEZAS) piezas[k] = r.f32();
	return { id: j.en, piezas };
}

// ── Los carros, compactos ─────────────────────────────────────────────────────────────────────────
export type CarroVisto = Pick<Carro, 'id' | 'x' | 'y' | 'z' | 'vx' | 'vz' | 'giro' | 'cabeceo' | 'ladea' | 'torre' | 'torreA' | 'vida' | 'gente' | 'soplando' | 'derrapa' | 'suelo' | 'vuelve' | 'pinta' | 'bocina'>;
export function escribirCarro(w: Escribe, c: Carro) {
	w.u8(c.id | (c.vuelve > 0 ? 128 : 0));
	if (c.vuelve > 0) return;
	w.i16(c.x * 100); w.i16(c.y * 100); w.i16(c.z * 100); w.i8(c.vx * 4); w.i8(c.vz * 4);
	w.u16(giro16(c.giro)); w.i8(c.cabeceo * 80); w.i8(c.ladea * 80);
	if (c.clase === 'tanque') { w.u16(giro16(c.torre)); w.i8(c.torreA * 80); }
	w.u8(Math.max(1, Math.min(255, Math.ceil((c.vida / tipoDe(c).vida) * 255))));
	w.u8((c.soplando ? 1 : 0) | (c.derrapa ? 2 : 0) | (c.suelo ? 4 : 0) | (c.bocina << 3));
	w.u8(c.pinta);
	for (const g of c.gente) w.u16(g);
}
const angulo = (r: Lee) => { const g = r.u16() / K16; return g > Math.PI ? g - VUELTA : g; };
/** Las clases no viajan: las dice el mapa, que las dos partes tienen igual. */
export function leerCarro(r: Lee, clase: (id: number) => Carro | undefined): CarroVisto {
	const b = r.u8(), id = b & 127, de = clase(id);
	if (!de) throw new Error('Carro desconocido ' + id);
	const q: CarroVisto = { id, x: 0, y: -60, z: 0, vx: 0, vz: 0, giro: 0, cabeceo: 0, ladea: 0, torre: 0, torreA: 0, vida: 0, gente: de.gente.map(() => 0), soplando: false, derrapa: false, suelo: true, vuelve: 1, pinta: 0, bocina: 0 };
	if (b & 128) return q;
	q.vuelve = 0; q.x = r.i16() / 100; q.y = r.i16() / 100; q.z = r.i16() / 100; q.vx = r.i8() / 4; q.vz = r.i8() / 4;
	q.giro = angulo(r); q.cabeceo = r.i8() / 80; q.ladea = r.i8() / 80;
	if (de.clase === 'tanque') { q.torre = angulo(r); q.torreA = r.i8() / 80; }
	q.vida = (r.u8() / 255) * tipoDe(de).vida;
	const f = r.u8();
	q.soplando = !!(f & 1); q.derrapa = !!(f & 2); q.suelo = !!(f & 4); q.bocina = f >> 3;
	q.pinta = r.u8();
	q.gente = de.gente.map(() => r.u16());
	return q;
}

// ── Los demás, compactos ──────────────────────────────────────────────────────────────────────────
export interface Ajeno { id: number; x: number; y: number; z: number; vx: number; vz: number; giro: number; alza: number; arma: TipoArma; vivo: boolean; suelo: boolean; bajo: boolean; barre: boolean; protegido: boolean; celebra: boolean; planea: boolean; baile: number; recarga: number; bajas: number; muertes: number; zombi: Clase; tumbado: boolean; ayuda: number; sangre: number }
export function escribirAjeno(w: Escribe, j: Jugador) {
	w.u16(j.id);
	w.u8((j.vivo ? 1 : 0) | (j.suelo ? 2 : 0) | (j.alto < CUERPO.alto ? 4 : 0) | (j.barre > 0 ? 8 : 0) | (j.protegido > 0 ? 16 : 0) | (j.celebra ? 32 : 0) | (j.planea ? 64 : 0));
	w.u8(TIPOS.indexOf(j.armas[j.arma]));
	w.i16(j.x * 100); w.i16(j.y * 100); w.i16(j.z * 100);
	w.i8(j.vx * 4); w.i8(j.vz * 4);
	w.u16(giro16(j.giro)); w.i8(j.alza * 80);
	w.u8(j.baile > 0 ? 1 + (Math.floor(j.baile * 20) % 255) : 0);
	w.u8(j.recarga > 0 ? 1 + Math.min(254, Math.floor((1 - j.recarga / recargaDe(j)) * 254)) : 0);
	w.u16(j.bajas); w.u16(j.muertes);
	w.u8(j.zombi | (j.derribo > 0 ? 8 : 0) | (Math.min(15, Math.floor(j.ayuda * 16)) << 4));
	w.u8(Math.max(0, Math.min(255, Math.ceil((j.vida / j.vidaMax) * 255))));
}
export function leerAjeno(r: Lee): Ajeno {
	const id = r.u16(), b = r.u8(), arma = TIPOS[r.u8()] ?? 'metralleta', x = r.i16() / 100, y = r.i16() / 100, z = r.i16() / 100, vx = r.i8() / 4, vz = r.i8() / 4, g = r.u16() / K16, alza = r.i8() / 80, baile = r.u8(), rec = r.u8(), bajas = r.u16(), muertes = r.u16(), c = r.u8();
	return { id, arma, x, y, z, vx, vz, giro: g > Math.PI ? g - VUELTA : g, alza, vivo: !!(b & 1), suelo: !!(b & 2), bajo: !!(b & 4), barre: !!(b & 8), protegido: !!(b & 16), celebra: !!(b & 32), planea: !!(b & 64), baile: baile / 20, recarga: rec ? (rec - 1) / 254 : -1, bajas, muertes, zombi: (c & 7) as Clase, tumbado: !!(c & 8), ayuda: (c >> 4) / 16, sangre: r.u8() / 255 };
}

// ── Lo que pasó ───────────────────────────────────────────────────────────────────────────────────
const SIMPLES = ['recarga', 'vacio', 'salto', 'barrida', 'trampolin', 'saca', 'baila', 'zarpa', 'ruge', 'pisoton', 'tumba', 'levanta', 'compra', 'moja'] as const;
const EV = { disparo: 1, golpe: 2, baja: 3, explosion: 4, cohete: 5, cae: 6, fin: 7, aparece: 8, cosa: 9, oleada: 10, carro: 11, zona: 12, toma: 13, aguacero: 14, obra: 15, simple: 16 };
const CAUSAS: Causa[] = [...TIPOS, 'agua', 'granada', 'zarpa', 'canon', 'atropello', 'feria', 'pelota', 'aguacero', 'torreta', 'trampa', 'soplado'], QUE: Que[] = ['cohete', 'granada', 'canon', 'feria', 'pelota', 'soplado'], OBRO = ['pone', 'pega', 'rompe', 'tira'] as const, CARS = ['sube', 'baja', 'bocina', 'choca', 'chapa', 'revienta'] as const, QUES = ['toma', 'suelta', 'vuelve', 'anota'] as const;
const TOCA = ['nada', 'mapa', 'jugador'] as const;
export function escribirEvento(w: Escribe, e: Evento) {
	const p = (x: number, y: number, z: number) => { w.i16(x * 100); w.i16(y * 100); w.i16(z * 100); };
	switch (e.tipo) {
		case 'disparo': w.u8(EV.disparo); w.u16(e.id); w.u8(TIPOS.indexOf(e.arma) | (e.eco ? 32 : 0) | (TOCA.indexOf(e.toca) << 6)); p(e.x, e.y, e.z); p(e.hx, e.hy, e.hz); w.i8(e.nx * 127); w.i8(e.ny * 127); w.i8(e.nz * 127); w.u8(Math.max(0, MATES.indexOf(e.mat))); break;
		case 'golpe': w.u8(EV.golpe); w.u16(e.de); w.u16(e.a); w.u8(Math.min(255, e.dano)); w.u8((e.cabeza ? 1 : 0) | (e.mata ? 2 : 0)); p(e.x, e.y, e.z); break;
		case 'baja': w.u8(EV.baja); w.u16(e.de); w.u16(e.a); w.u8(CAUSAS.indexOf(e.arma)); w.u8(e.cabeza ? 1 : 0); w.u8(Math.min(255, e.racha)); w.u8(Math.min(255, Math.round(e.lejos))); break;
		case 'explosion': w.u8(EV.explosion); w.u8(QUE.indexOf(e.que)); w.u16(e.de); w.u32(e.cohete); p(e.x, e.y, e.z); break;
		case 'cosa': w.u8(EV.cosa); w.u16(e.id); w.u8(QUES.indexOf(e.que) | (e.cual === 'bola' ? 8 : 0) | ((e.equipo + 1) << 4)); break;
		case 'oleada': w.u8(EV.oleada); w.u8(Math.min(255, e.n)); w.u8(e.empieza ? 1 : 0); break;
		case 'carro': w.u8(EV.carro); w.u8(CARS.indexOf(e.que)); w.u8(e.carro); w.u16(e.id); w.u8(Math.min(255, Math.max(0, Math.round(e.fuerza)))); p(e.x, e.y, e.z); break;
		case 'cohete': w.u8(EV.cohete); w.u8(QUE.indexOf(e.que)); w.u8(e.sigue); w.u16(e.de); w.u32(e.id); p(e.x, e.y, e.z); w.f32(e.vx); w.f32(e.vy); w.f32(e.vz); break;
		case 'zona': w.u8(EV.zona); w.u8(e.n | ((e.equipo + 1) << 4) | ((e.de + 1) << 6)); break;
		case 'toma': w.u8(EV.toma); w.u16(e.id); w.u16(e.n); w.u8(CLASES.indexOf(e.que) | (TIPOS.indexOf(e.arma) << 4)); break;
		case 'aguacero': w.u8(EV.aguacero); w.u8(e.fase | (e.cierra ? 128 : 0)); break;
		case 'obra': w.u8(EV.obra); w.u8(OBRO.indexOf(e.que) | (CLASES_OBRA.indexOf(e.clase) << 2)); w.u16(e.id); w.u16(e.n); p(e.x, e.y, e.z); if (e.que === 'tira') p(e.hx, e.hy, e.hz); break;
		case 'cae': w.u8(EV.cae); w.u16(e.id); w.u8(Math.min(255, e.fuerza * 6)); break;
		case 'fin': w.u8(EV.fin); break;
		case 'aparece': w.u8(EV.aparece); w.u16(e.id); w.u16(giro16(e.giro)); break;
		default: w.u8(EV.simple + SIMPLES.indexOf(e.tipo)); w.u16(e.id);
	}
}
export function leerEvento(r: Lee): Evento {
	const t = r.u8(), p = () => [r.i16() / 100, r.i16() / 100, r.i16() / 100];
	switch (t) {
		case EV.disparo: { const id = r.u16(), b = r.u8(), [x, y, z] = p(), [hx, hy, hz] = p(); return { tipo: 'disparo', id, arma: TIPOS[b & 31], eco: !!(b & 32), toca: TOCA[b >> 6], x, y, z, hx, hy, hz, nx: r.i8() / 127, ny: r.i8() / 127, nz: r.i8() / 127, mat: MATES[r.u8()] ?? '' }; }
		case EV.golpe: { const de = r.u16(), a = r.u16(), dano = r.u8(), b = r.u8(), [x, y, z] = p(); return { tipo: 'golpe', de, a, dano, cabeza: !!(b & 1), mata: !!(b & 2), x, y, z }; }
		case EV.baja: { const de = r.u16(), a = r.u16(), w = r.u8(); return { tipo: 'baja', de, a, arma: CAUSAS[w] ?? 'metralleta', cabeza: !!r.u8(), racha: r.u8(), lejos: r.u8() }; }
		case EV.explosion: { const que = QUE[r.u8()] ?? 'cohete', de = r.u16(), cohete = r.u32(), [x, y, z] = p(); return { tipo: 'explosion', que, de, cohete, x, y, z }; }
		case EV.cosa: { const id = r.u16(), b = r.u8(); return { tipo: 'cosa', id, que: QUES[b & 3], cual: b & 8 ? 'bola' : 'bandera', equipo: (b >> 4) - 1 }; }
		case EV.oleada: return { tipo: 'oleada', n: r.u8(), empieza: !!r.u8() };
		case EV.carro: { const que = CARS[r.u8()], carro = r.u8(), id = r.u16(), fuerza = r.u8(), [x, y, z] = p(); return { tipo: 'carro', que, carro, id, fuerza, x, y, z }; }
		case EV.cohete: { const que = QUE[r.u8()] ?? 'cohete', sigue = r.u8(), de = r.u16(), id = r.u32(), [x, y, z] = p(); return { tipo: 'cohete', que, sigue, de, id, x, y, z, vx: r.f32(), vy: r.f32(), vz: r.f32() }; }
		case EV.zona: { const b = r.u8(); return { tipo: 'zona', n: b & 15, equipo: ((b >> 4) & 3) - 1, de: (b >> 6) - 1 }; }
		case EV.toma: { const id = r.u16(), n = r.u16(), b = r.u8(); return { tipo: 'toma', id, n, que: CLASES[b & 15], arma: TIPOS[b >> 4] }; }
		case EV.aguacero: { const b = r.u8(); return { tipo: 'aguacero', fase: b & 127, cierra: !!(b & 128) }; }
		case EV.obra: { const b = r.u8(), id = r.u16(), n = r.u16(), [x, y, z] = p(), que = OBRO[b & 3], [hx, hy, hz] = que === 'tira' ? p() : [0, 0, 0]; return { tipo: 'obra', que, id, n, clase: CLASES_OBRA[b >> 2], x, y, z, hx, hy, hz }; }
		case EV.cae: return { tipo: 'cae', id: r.u16(), fuerza: r.u8() / 6 };
		case EV.aparece: return { tipo: 'aparece', id: r.u16(), giro: r.u16() / K16 };
		case EV.fin: return { tipo: 'fin' };
		default: { const s = SIMPLES[t - EV.simple]; if (!s) throw new Error('Evento desconocido ' + t); return { tipo: s, id: r.u16() }; }
	}
}

// ── Último en pie ─────────────────────────────────────────────────────────────────────────────────
/** El círculo va en cada foto. Lo tirado, cada tanto: un bit por cosa fija y completo lo que soltó alguien. */
export type UltimoVisto = Pick<Ultimo, 'fase' | 'cierra' | 'falta' | 'x' | 'z' | 'r' | 'mx' | 'mz' | 'mr' | 'vivos' | 'eran'> & { hay: boolean[] | null; sueltos: Botin[] };
function escribirUltimo(w: Escribe, p: Partida, u: Ultimo) {
	const todo = p.t % 18 === 0 || p.t < 120;
	w.u8(u.fase | (u.cierra ? 16 : 0) | (todo ? 32 : 0)); w.u16(Math.max(0, u.falta) * 10);
	for (const v of [u.x, u.z, u.r, u.mx, u.mz, u.mr]) w.i16(v * 50);
	w.u8(u.vivos); w.u8(u.eran);
	if (!todo) return;
	w.u8(u.fijos);
	for (let i = 0; i < u.fijos; i += 8) { let b = 0; for (let k = 0; k < 8; k++) if (u.botin[i + k]?.hay && i + k < u.fijos) b |= 1 << k; w.u8(b); }
	const l = u.botin.slice(u.fijos).filter((q) => q.hay);
	w.u8(l.length);
	for (const q of l) { w.u16(q.id); w.u8(CLASES.indexOf(q.que) | (TIPOS.indexOf(q.arma) << 4)); w.i16(q.x * 100); w.i16(q.y * 100); w.i16(q.z * 100); }
}
function leerUltimo(r: Lee): UltimoVisto {
	const b = r.u8(), falta = r.u16() / 10, [x, z, R, mx, mz, mr] = Array.from({ length: 6 }, () => r.i16() / 50), u: UltimoVisto = { fase: b & 15, cierra: !!(b & 16), falta, x, z, r: R, mx, mz, mr, vivos: r.u8(), eran: r.u8(), hay: null, sueltos: [] };
	if (!(b & 32)) return u;
	const n = r.u8(); u.hay = [];
	for (let i = 0; i < n; i += 8) { const q = r.u8(); for (let k = 0; k < 8 && i + k < n; k++) u.hay.push(!!(q & (1 << k))); }
	for (let k = r.u8(); k > 0; k--) { const id = r.u16(), c = r.u8(); u.sueltos.push({ id, que: CLASES[c & 15], arma: TIPOS[c >> 4], x: r.i16() / 100, y: r.i16() / 100, z: r.i16() / 100, hay: true }); }
	return u;
}

// ── Zombis: lo que la gente puso ──────────────────────────────────────────────────────────────────
function escribirCampo(w: Escribe, p: Partida) {
	w.u16(Math.min(65535, Math.max(0, Math.round(p.horda!.descanso * 10))));
	w.u8(p.obras.length);
	for (const o of p.obras) { w.u16(o.id); w.u16(o.de); w.u8(CLASES_OBRA.indexOf(o.clase) | (o.enfria > 0 ? 8 : 0)); w.i16(o.x * 100); w.i16(o.y * 100); w.i16(o.z * 100); w.u16(giro16(o.giro)); w.u16(giro16(o.mira)); w.u8(Math.max(1, Math.min(255, Math.round(o.vida * 255)))); }
}
function leerCampo(r: Lee): { descanso: number; obras: Obra[] } {
	const descanso = r.u16() / 10, obras: Obra[] = [];
	for (let n = r.u8(); n > 0; n--) { const id = r.u16(), de = r.u16(), b = r.u8(); obras.push({ id, de, clase: CLASES_OBRA[b & 3], enfria: b & 8 ? 1 : 0, x: r.i16() / 100, y: r.i16() / 100, z: r.i16() / 100, giro: angulo(r), mira: angulo(r), vida: r.u8() / 255, blanco: 0 }); }
	return { descanso, obras };
}

// ── La foto ───────────────────────────────────────────────────────────────────────────────────────
export interface Foto { t: number; queda: number; fin: boolean; ack: number; propio: ((j: Jugador) => void) | null; /** El carro en el que vas, completo. */ rueda: Rueda | null; carros: CarroVisto[]; ajenos: Ajeno[]; puntos: [number, number]; cosas: Pick<Cosa, 'x' | 'y' | 'z' | 'lleva' | 'tirada'>[]; zonas: Pick<Zona, 'va' | 'dueno' | 'hay'>[]; ultimo: UltimoVisto | null; /** Lo puesto en el campo y lo que falta del descanso; null fuera de los zombis. */ campo: { descanso: number; obras: Obra[] } | null; eventos: { t: number; e: Evento }[] }
/** Encabezado y estado propio van por persona; los demás y lo que pasó se escriben una sola vez para toda la sala. */
export function escribirFoto(w: Escribe, t: number, queda: number, fin: boolean, ack: number, j: Jugador | null, comun: Uint8Array, carro?: Carro): Uint8Array<ArrayBuffer> {
	w.vaciar();
	w.u8(TIPO.foto); w.u32(t); w.u16(Math.min(65535, Math.max(0, Math.round(queda * 10)))); w.u8((fin ? 1 : 0) | (j ? 2 : 0)); w.u16(ack & 65535);
	if (j) escribirPropio(w, j, carro);
	w.trozo(comun);
	return w.sacar();
}
export function escribirComun(w: Escribe, p: Partida, eventos: { t: number; e: Evento }[]): Uint8Array {
	const t = p.t;
	w.vaciar();
	const l = p.jugadores.filter((j) => !j.zombi || j.vivo || j.vuelve > 0);
	w.u8(l.length);
	for (const j of l) escribirAjeno(w, j);
	w.u16(p.puntos[0]); w.u16(p.puntos[1]);
	w.u8(p.cosas.length);
	for (const c of p.cosas) { w.i16(c.x * 100); w.i16(c.y * 100); w.i16(c.z * 100); w.u16(c.lleva); w.u8(Math.min(255, Math.ceil(c.tirada * 10))); }
	w.u8(p.carros.length);
	for (const c of p.carros) escribirCarro(w, c);
	w.u8(p.zonas.length);
	for (const z of p.zonas) { w.i8(z.va * 120); w.u8((z.dueno + 1) | (Math.min(7, z.hay[0]) << 2) | (Math.min(7, z.hay[1]) << 5)); }
	w.u8(p.ultimo ? 1 : 0);
	if (p.ultimo) escribirUltimo(w, p, p.ultimo);
	w.u8(p.horda ? 1 : 0);
	if (p.horda) escribirCampo(w, p);
	w.u16(eventos.length);
	for (const q of eventos) { w.u8(Math.min(255, t - q.t)); escribirEvento(w, q.e); }
	return w.sacar();
}
export function leerFoto(r: Lee, carroDe: (id: number) => Carro | undefined = () => undefined): Foto {
	const t = r.u32(), queda = r.u16() / 10, b = r.u8(), ack = r.u16();
	let propio: Foto['propio'] = null, rueda: Foto['rueda'] = null;
	if (b & 2) { const guarda = {} as Jugador; rueda = leerPropio(r, guarda); propio = (j) => Object.assign(j, guarda, { armas: [...guarda.armas], balas: [...guarda.balas] }); }
	const ajenos: Ajeno[] = [], eventos: Foto['eventos'] = [];
	for (let n = r.u8(); n > 0; n--) ajenos.push(leerAjeno(r));
	const puntos: [number, number] = [r.u16(), r.u16()], cosas: Foto['cosas'] = [];
	for (let n = r.u8(); n > 0; n--) cosas.push({ x: r.i16() / 100, y: r.i16() / 100, z: r.i16() / 100, lleva: r.u16(), tirada: r.u8() / 10 });
	const carros: CarroVisto[] = [];
	for (let n = r.u8(); n > 0; n--) carros.push(leerCarro(r, carroDe));
	const zonas: Foto['zonas'] = [];
	for (let n = r.u8(); n > 0; n--) { const va = r.i8() / 120, b = r.u8(); zonas.push({ va, dueno: (b & 3) - 1, hay: [(b >> 2) & 7, b >> 5] }); }
	const ultimo = r.u8() ? leerUltimo(r) : null, campo = r.u8() ? leerCampo(r) : null;
	for (let n = r.u16(); n > 0; n--) { const d = r.u8(); eventos.push({ t: t - d, e: leerEvento(r) }); }
	return { t, queda, fin: !!(b & 1), ack, propio, rueda, ajenos, puntos, cosas, carros, zonas, ultimo, campo, eventos };
}

/** Lo que te cambió una partida de liga. */
export interface Cambio { antes: Rango; ahora: Rango; /** No contó para ti. */ anulada?: boolean; /** Minutos sin poder buscar, si te fuiste. */ castigo?: number }
// ── Avisos en JSON ────────────────────────────────────────────────────────────────────────────────
export interface Quien { id: number; nombre: string; bot: boolean; aspecto: number; gala?: Gala; equipo: number; zombi?: boolean }
export type DelNavegador =
	| { que: 'hola'; v: number; nombre: string; aspecto: number; gala?: Gala; armas?: TipoArma[]; modo?: Modo; /** Le sirve cualquier modo donde ya haya gente. */ azar?: boolean; sala?: string; crear?: boolean; ficha?: string; /** Sesión de tu cuenta, si tienes. */ sesion?: string; /** Busca partida de liga en esta cola. */ liga?: ColaDe }
	| { que: 'frase'; n: number }
	| { que: 'espray' }
	| { que: 'nace'; n: number }
	| { que: 'reporta'; id: number; motivo: number }
	| { que: 'chao' };
export type DelServidor =
	| { que: 'entra'; id: number; ficha: string; sala: string; privada: boolean; mapa: string; modo: Modo; liga?: ColaDe; semilla: number; t: number; gente: Quien[] }
	| { que: 'fila'; /** Cuántos hay esperando contigo, y hace cuántos segundos. */ hay: number; van: number }
	| { que: 'rango'; c: Cambio }
	| { que: 'gente'; gente: Quien[] }
	| { que: 'lugares'; /** De qué lugar quedó cada quien. */ l: [number, number][] } | { que: 'otra'; en: number }
	| { que: 'frase'; id: number; n: number }
	| { que: 'espray'; id: number; n: number; p: Pegado }
	| { que: 'gano'; g: Ganancia; p: Progreso }
	| { que: 'gracias' }
	| { que: 'no'; por: 'version' | 'llena' | 'no-existe' | 'lleno' | 'mal' | 'quieto' | 'cuenta' | 'castigo' | 'anulada' | 'acabo' | 'horario' | 'reinicio'; /** Minutos que faltan del castigo. */ minutos?: number };

/** Frases que se pueden decir en línea. No hay texto libre: así nadie insulta ni manda enlaces. */
export const FRASES = ['¡Hola!', '¡Buena esa!', 'Gracias', '¡Ayala vida!', '¡Qué xopá!', 'Uy, por poco', 'Buen juego', '¡Otra, otra!'];
export const MOTIVOS = ['Nombre ofensivo', 'Hace trampa', 'Molesta a propósito'];
