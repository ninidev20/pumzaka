// Las reglas de Pumzaka, sin pantalla ni reloj propio: mismo estado + mismas entradas = mismo resultado.
// Corre igual en el navegador (contra bots) y en el servidor (en línea).
import { Azar } from './azar';
import { aBordo, apartar, bando, carros, CARROS, contraCarro, danarCarro, explosionEnCarros, guardado, ponerCarros, subir, type Carro, type ClaseCarro } from './carros';
import { ponerZonas, nacer, zonas, type Zona } from './zonas';
import { ARMAS, ARMAS_BASE, CANON, CUERPO, CURA, DT, FERIA, FIJA, GRANADA, PELOTA, mochila, PREMIO_VIDA, PROTEGIDO, VIDA, type TipoArma } from './datos';
import { galaDeBot, SENCILLA, type Gala } from './galas';
import type { Mundo, Punto } from './mapa';
import { cuerpoNuevo, HECHO, mover, type Cuerpo, type Pasos } from './movimiento';
import { cargaDe, objetivos, ponerCosas, soltar, type Cosa } from './objetivos';
import type { Reglas } from './reglas';
import { caer, cambiar, pareja, ponerUltimo, quedaFuera, ultimo, type Clase as ClaseBotin, type Ultimo } from './ultimo';
import { C, carta, corre, cura, escoger, pega } from './cartas';
import { CLASES_OBRA, poner, type ClaseObra, type Obra } from './obras';
import { comprar, ganar, hordaNueva, llenarHorda, moverZombi, nivelDe, oleadas, PAGA, reventarSoplado, TALLER, tumbar, type Clase, type Horda } from './zombis';
export { TODOS } from './reglas';
export type { Reglas } from './reglas';

export interface Entrada extends Pasos {
	/** Arriba es positivo, en radianes. */
	alza: number;
	disparar: boolean;
	apuntar: boolean;
	recargar: boolean;
	/** Puesto del arma que se pide, o -1. Contra los zombis también: de 10 a 12 pone una obra, y de 20 a 22 escoge una mejora. */
	arma: number;
	bailar: boolean;
	/** Tirar una granada. */
	lanzar: boolean;
	/** Comprar en el puesto de al lado, o subirse y bajarse de un carro. */
	usar: boolean;
	/** En línea: qué momento de la partida se veía en pantalla, en cuartos de tic. */
	visto?: number;
}
export const QUIETO: Entrada = { mx: 0, mz: 0, giro: 0, alza: 0, saltar: false, agachar: false, disparar: false, apuntar: false, recargar: false, arma: -1, bailar: false, lanzar: false, usar: false };

export interface Jugador extends Cuerpo {
	id: number;
	nombre: string;
	bot: boolean;
	/** Cuál figura y qué colores lleva. */
	aspecto: number;
	/** Pinturas, baile, efecto y espray: solo para la vista. */
	gala: Gala;
	/** 0 o 1; -1 si cada quien va por su lado. */
	equipo: number;
	giro: number;
	alza: number;
	vivo: boolean;
	vida: number;
	/** Segundos para volver, y de protección al volver. */
	vuelve: number;
	protegido: number;
	/** Segundos desde el último golpe recibido, y quién lo dio. */
	sano: number;
	ultimo: number;
	armas: TipoArma[];
	arma: number;
	balas: number[];
	enfria: number;
	recarga: number;
	saca: number;
	/** Lo que se ha abierto el tiro por disparar seguido. */
	calor: number;
	/** De 0 a 1, cuánto va subiendo la mira. */
	mira: number;
	teniaGatillo: boolean;
	granadas: number;
	teniaLanzar: boolean;
	bajas: number;
	muertes: number;
	racha: number;
	/** Tiros hechos en la partida: de aquí sale el desvío de cada bala. */
	tiros: number;
	/** Segundos bailando; 0 si no baila. */
	baile: number;
	/** 0 es gente; lo demás, qué clase de zombi. */
	zombi: Clase;
	/** Tamaño contra los tiros y en pantalla. */
	talla: number;
	vidaMax: number;
	/** Puntos para gastar en los puestos. */
	puntos: number;
	/** Segundos que le quedan tumbado, o 0; y cuánto falta para que lo levanten, de 0 a 1. */
	derribo: number;
	ayuda: number;
	/** Veces que se puede levantar sin nadie más. */
	seguros: number;
	/** Nivel de taller de cada arma, dos bits por puesto. */
	mejoras: number;
	/** Mejoras escogidas, dos bits por carta, y la oleada por la que le toca escoger (0 si no debe nada). */
	cartas: number;
	escoge: number;
	/** Golpe de zombi en camino. */
	golpea: number;
	teniaUsar: boolean;
	/** El baile empezó encima de alguien que acababa de eliminar. */
	celebra: boolean;
	/** Carro en el que va, o 0, y en qué puesto. */
	en: number;
	puesto: number;
	/** Nave que tiene en la mira con la bazuca y desde hace cuántos segundos. */
	fija: number;
	fijando: number;
	/** Zonas que ayudó a tomar, y dónde pidió salir: 0 la base, 1 en adelante una zona, -1 donde convenga. */
	tomas: number;
	pide: number;
	/** Último en pie: lo que aguanta antes de la vida, si todavía viene cayendo, y en qué lugar quedó (0 si sigue). */
	escudo: number;
	aire: boolean;
	lugar: number;
}
/** El número del cohete sale de quién lo tiró y de su cuenta de tiros: navegador y servidor le ponen el mismo. */
export interface Cohete { id: number; de: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; vida: number; que: Que; /** Carro al que sigue, o 0. */ sigue: number }
export type Que = 'cohete' | 'granada' | 'canon' | 'feria' | 'pelota' | 'soplado';
export interface Caido { id: number; x: number; y: number; z: number; de: number; t: number }

/** Con qué se eliminó a alguien. */
export type Causa = TipoArma | 'agua' | 'granada' | 'zarpa' | 'canon' | 'atropello' | 'feria' | 'pelota' | 'aguacero' | 'torreta' | 'trampa' | 'soplado';
export type Evento =
	| { tipo: 'disparo'; id: number; arma: TipoArma; x: number; y: number; z: number; hx: number; hy: number; hz: number; toca: 'nada' | 'mapa' | 'jugador'; nx: number; ny: number; nz: number; mat: string; /** Balín que acompaña a otro del mismo tiro. */ eco: boolean }
	| { tipo: 'golpe'; de: number; a: number; dano: number; cabeza: boolean; x: number; y: number; z: number; mata: boolean }
	| { tipo: 'baja'; de: number; a: number; arma: Causa; cabeza: boolean; racha: number; lejos: number }
	| { tipo: 'cosa'; que: 'toma' | 'suelta' | 'vuelve' | 'anota'; id: number; equipo: number; cual: 'bandera' | 'bola' }
	| { tipo: 'zona'; n: number; equipo: number; de: number }
	| { tipo: 'cohete'; que: Que; sigue: number; id: number; de: number; x: number; y: number; z: number; vx: number; vy: number; vz: number }
	| { tipo: 'explosion'; que: Que; x: number; y: number; z: number; de: number; cohete: number }
	| { tipo: 'recarga' | 'vacio' | 'salto' | 'barrida' | 'trampolin' | 'saca' | 'baila' | 'zarpa' | 'ruge' | 'pisoton' | 'tumba' | 'levanta' | 'compra' | 'moja'; id: number }
	| { tipo: 'carro'; que: 'sube' | 'baja' | 'bocina' | 'choca' | 'chapa' | 'revienta'; carro: number; id: number; fuerza: number; x: number; y: number; z: number }
	| { tipo: 'toma'; id: number; n: number; que: ClaseBotin; arma: TipoArma }
	| { tipo: 'aguacero'; fase: number; cierra: boolean }
	| { tipo: 'oleada'; n: number; empieza: boolean }
	| { tipo: 'obra'; que: 'pone' | 'pega' | 'rompe' | 'tira'; /** De quién es, y cuál. */ id: number; n: number; clase: ClaseObra; x: number; y: number; z: number; /** Dónde pegó la torreta. */ hx: number; hy: number; hz: number }
	| { tipo: 'aparece'; id: number; giro: number }
	| { tipo: 'cae'; id: number; fuerza: number }
	| { tipo: 'fin' };

export interface Partida {
	t: number;
	semilla: number;
	/** Copia en el navegador de una partida en línea: adelanta tus pasos y tus tiros, pero nadie sale herido. */
	previa: boolean;
	/** Dónde veía `quien` a `otro` cuando disparó. Lo pone el servidor para emparejar la espera de la red. */
	donde?: (quien: Jugador, otro: Jugador, visto: number) => { x: number; y: number; z: number; alto: number } | null;
	/** Lo mismo con los carros. */
	dondeCarro?: (carro: Carro, visto: number) => { clase: ClaseCarro; x: number; y: number; z: number; giro: number } | null;
	/** Le avisa al navegador del empujón de tu propio cohete. */
	empujon?: (cohete: number, vx: number, vy: number, vz: number) => void;
	azar: Azar;
	mundo: Mundo;
	reglas: Reglas;
	jugadores: Jugador[];
	cohetes: Cohete[];
	/** Cuerpos recién eliminados, para poder celebrar encima. */
	caidos: Caido[];
	eventos: Evento[];
	queda: number;
	fin: boolean;
	sigue: number;
	/** Lo que lleva cada equipo. */
	puntos: [number, number];
	/** Banderas o bola. */
	cosas: Cosa[];
	carros: Carro[];
	zonas: Zona[];
	horda: Horda | null;
	/** Barricadas, torretas y trampas que puso la gente. */
	obras: Obra[];
	ultimo: Ultimo | null;
}

export function crearPartida(mundo: Mundo, reglas: Reglas, semilla: number): Partida {
	const p: Partida = { t: 0, semilla, previa: false, azar: new Azar(semilla), mundo, reglas, jugadores: [], cohetes: [], caidos: [], eventos: [], queda: reglas.segundos, fin: false, sigue: 1, puntos: [0, 0], cosas: [], carros: [], zonas: [], horda: reglas.zombis ? hordaNueva() : null, obras: [], ultimo: null };
	ponerCarros(p);
	p.ultimo = ponerUltimo(p);
	if (p.horda) llenarHorda(p);
	ponerCosas(p);
	ponerZonas(p);
	return p;
}
export const enemigos = (a: Jugador, b: Jugador) => a !== b && (a.equipo < 0 || a.equipo !== b.equipo);

export function jugadorNuevo(id: number, nombre: string, bot: boolean, aspecto: number, equipo = -1, armas: TipoArma[] = ARMAS_BASE): Jugador {
	return {
		...cuerpoNuevo(), id, nombre, bot, aspecto, gala: bot ? galaDeBot(id) : SENCILLA, equipo, giro: 0, alza: 0, vivo: false, vida: 0, vuelve: 0, protegido: 0, sano: 99, ultimo: 0,
		armas: [...armas], arma: 0, granadas: 0, teniaLanzar: false, balas: armas.map((a) => ARMAS[a].cargador), enfria: 0, recarga: 0, saca: 0, calor: 0, mira: 0, teniaGatillo: false,
		bajas: 0, muertes: 0, racha: 0, tiros: 0, baile: 0, celebra: false,
		zombi: 0, talla: 1, vidaMax: VIDA, puntos: 0, derribo: 0, ayuda: 0, seguros: 0, mejoras: 0, cartas: 0, escoge: 0, golpea: 0, teniaUsar: false, en: 0, puesto: 0, fija: 0, fijando: 0, tomas: 0, pide: -1, escudo: 0, aire: false, lugar: 0
	};
}
/** Mete a alguien. Sin equipo pedido, va al que tenga menos gente. */
export function meter(p: Partida, nombre: string, bot: boolean, aspecto: number, armas?: TipoArma[], equipo?: number): Jugador {
	const n = (q: number) => p.jugadores.filter((j) => j.equipo === q).length;
	const j = jugadorNuevo(p.sigue++, nombre, bot, aspecto, p.horda ? 0 : p.reglas.equipos ? (equipo ?? (n(0) <= n(1) ? 0 : 1)) : p.reglas.grupo === 2 ? pareja(p, bot) : p.reglas.grupo ? p.sigue - 1 : -1, p.reglas.armas ?? (p.reglas.con ? mochila(armas, p.reglas.con) : armas));
	if (p.horda) { j.seguros = 1; j.puntos = 500 + Math.max(0, p.horda.oleada - 1) * 250; }
	p.jugadores.push(j);
	aparecer(p, j);
	return j;
}
export const jugador = (p: Partida, id: number) => p.jugadores.find((j) => j.id === id);
export const armaDe = (j: Jugador) => ARMAS[j.armas[j.arma]];
/** Lo que tarda en recargar lo que lleva en la mano, con taller y mejoras. */
export const recargaDe = (j: Jugador, i = j.arma) => ARMAS[j.armas[i]].recarga * TALLER[nivelDe(j, i)].recarga * (1 - carta(j, C.dedos) * 0.2);
export const altoOjos = (j: Cuerpo) => (j.alto < CUERPO.alto ? CUERPO.ojosBajo : CUERPO.ojos);
export const tabla = (p: Partida) => p.ultimo ? [...p.jugadores].sort((a, b) => a.lugar - b.lugar || b.bajas - a.bajas || a.id - b.id) : p.jugadores.filter((j) => !j.zombi).sort((a, b) => b.bajas - a.bajas || a.muertes - b.muertes || a.id - b.id);

/** El sitio más tranquilo: lejos de los vivos y, si se puede, sin que nadie lo vea. */
function sitio(p: Partida, j: Jugador): Punto {
	let mejor = p.mundo.datos.aparecer[0], nota = -Infinity;
	const base = j.equipo >= 0 ? p.mundo.datos.lugares.bases : undefined, mia = base?.[j.equipo], suya = base?.[1 - j.equipo];
	for (const s of p.mundo.datos.aparecer) {
		let n = p.azar.n() * 6;
		// Por equipos se sale del lado propio. Con la bola, solo al empezar: ella se mueve, y un lado mejor que el otro sería ventaja.
		if (mia && suya && (p.reglas.cosa !== 'bola' || p.t < 60)) n += Math.max(-12, Math.min(12, (Math.hypot(s.x - suya.x, s.z - suya.z) - Math.hypot(s.x - mia.x, s.z - mia.z)) * 0.55));
		for (const o of p.jugadores) {
			if (o === j || !o.vivo) continue;
			const d = Math.hypot(o.x - s.x, o.z - s.z);
			if (!enemigos(j, o)) { if (d < 2) n -= 20; continue; }
			n -= 40 / (1 + d * d * 0.04);
			if (d < 30 && p.mundo.ve(o.x, o.y + 1.6, o.z, s.x, s.y + 1.2, s.z)) n -= 12;
		}
		if (n > nota) { nota = n; mejor = s; }
	}
	return mejor;
}

/** Contra la horda se sale junto a los tuyos. */
function junto(p: Partida, j: Jugador): Punto {
	const o = p.jugadores.find((q) => q !== j && !q.zombi && q.vivo && q.derribo <= 0), l = p.mundo.datos.aparecer;
	return o ? l.reduce((m, s) => (Math.hypot(s.x - o.x, s.z - o.z) < Math.hypot(m.x - o.x, m.z - o.z) ? s : m)) : p.azar.de(l);
}
export function aparecer(p: Partida, j: Jugador) {
	const s = p.horda ? junto(p, j) : p.ultimo ? caer(p, j) : p.zonas.length ? nacer(p, j) : sitio(p, j);
	if (p.horda) { j.armas = [...p.reglas.armas!]; Object.assign(j, { arma: 0, vidaMax: VIDA, mejoras: 0, derribo: 0, ayuda: 0 }); }
	Object.assign(j, cuerpoNuevo(), {
		x: s.x, y: s.y, z: s.z, giro: s.giro ?? 0, alza: 0, vivo: true, vida: VIDA, vuelve: 0, protegido: PROTEGIDO, sano: 99, ultimo: 0,
		balas: j.armas.map((a) => ARMAS[a].cargador), enfria: 0, recarga: 0, saca: 0, calor: 0, mira: 0, teniaGatillo: true, teniaLanzar: true, granadas: p.reglas.granadas, racha: 0, baile: 0, celebra: false, en: 0, puesto: 0, fija: 0, fijando: 0
	});
	if (p.ultimo) Object.assign(j, { armas: [...p.reglas.armas!], balas: [ARMAS.pistola.cargador], arma: 0, escudo: 50, aire: true, suelo: false, lugar: 0, protegido: 5 });
	p.eventos.push({ tipo: 'aparece', id: j.id, giro: j.giro });
}

/** Un tic. `entradas` va por id; quien falte se queda quieto. En línea llega una lista: las que alcanzaron a
 * venir por la red en este tic, que pueden ser ninguna o varias. Los eventos se vacían antes de empezar. */
export function avanzar(p: Partida, entradas: Map<number, Entrada | Entrada[]>) {
	p.eventos.length = 0;
	if (p.fin) return;
	p.t++;
	p.queda = Math.max(0, p.queda - DT);
	for (const j of p.jugadores) {
		const e = entradas.get(j.id) ?? { ...QUIETO, giro: j.giro, alza: j.alza };
		if (j.zombi) { if (j.vivo) moverZombi(p, j, Array.isArray(e) ? e[0] : e); continue; }
		if (!j.vivo) {
			if (p.horda || p.ultimo) continue;
			j.vuelve -= DT;
			if (j.vuelve <= 0) aparecer(p, j);
			continue;
		}
		if (Array.isArray(e)) { for (const q of e) if (j.vivo) actuar(p, j, q); } else actuar(p, j, e);
	}
	if (p.carros.length) carros(p);
	volar(p);
	if (p.cosas.length) objetivos(p);
	if (p.zonas.length) zonas(p);
	if (p.horda) oleadas(p);
	if (p.ultimo) ultimo(p);
	for (const c of p.caidos) c.t += DT;
	p.caidos = p.caidos.filter((c) => c.t < 6);
	if (!p.fin && (p.queda <= 0 || (p.horda ? false : p.ultimo ? p.ultimo.eran > 1 && p.ultimo.vivos <= 1 : p.reglas.equipos ? Math.max(...p.puntos) >= p.reglas.meta : p.jugadores.some((j) => j.bajas >= p.reglas.meta)))) {
		p.fin = true;
		p.eventos.push({ tipo: 'fin' });
	}
}

/** Lo que hace un jugador con una entrada. El navegador la repite para no esperar al servidor. */
export function actuar(p: Partida, j: Jugador, e: Entrada) {
	j.giro = e.giro;
	j.alza = Math.max(-1.54, Math.min(1.54, e.alza));

	if (j.en) {
		const arma = aBordo(p, j, e);
		cuidar(p, j);
		if (arma) armas(p, j, e, false, false);
		return;
	}
	// Bailar deja quieto; cualquier otra cosa lo corta.
	if (j.baile > 0) {
		j.baile += DT;
		if (e.disparar || e.saltar || e.agachar || (Math.hypot(e.mx, e.mz) > 0.3 && j.baile > 0.35)) { j.baile = 0; j.celebra = false; j.teniaGatillo = true; }
	} else if (e.bailar && j.suelo && j.derribo <= 0) {
		j.baile = DT;
		const c = p.caidos.find((c) => c.de === j.id && Math.hypot(c.x - j.x, c.z - j.z) < 2.6 && Math.abs(c.y - j.y) < 1.5);
		j.celebra = !!c;
		p.eventos.push({ tipo: 'baila', id: j.id });
	}
	const baila = j.baile > 0;
	const a = armaDe(j), tumbado = j.derribo > 0;
	const carga = p.cosas.length ? cargaDe(p, j) : undefined;
	const paso = a.paso * (1 - (1 - MIRA_LENTA) * j.mira) * (carga ? 0.93 : 1) * (j.cartas ? corre(j) : 1);
	mover(p.mundo, j, baila ? { ...QUIETO, giro: e.giro } : tumbado ? { mx: e.mx, mz: e.mz, giro: e.giro, saltar: false, agachar: true } : e, tumbado ? 0.14 : paso);
	if (p.zonas.length || p.ultimo) aLaIsla(p, j);
	if (HECHO.salto) p.eventos.push({ tipo: 'salto', id: j.id });
	if (HECHO.barrida) p.eventos.push({ tipo: 'barrida', id: j.id });
	if (HECHO.trampolin) p.eventos.push({ tipo: 'trampolin', id: j.id });
	if (HECHO.caida > 4) p.eventos.push({ tipo: 'cae', id: j.id, fuerza: HECHO.caida });
	if (p.ultimo && e.usar && !j.teniaUsar && !p.previa && !baila && cambiar(p, j)) j.teniaUsar = true;
	if (p.carros.length) {
		apartar(p, j);
		if (e.usar && !j.teniaUsar && !p.previa && !baila) { j.teniaUsar = true; if (subir(p, j)) return; }
	}
	if (j.y < p.mundo.datos.fondo) {
		if (!p.previa) matar(p, j, j.sano < 6 ? j.ultimo : j.id, 'agua', false);
		return;
	}

	// Mientras vienes cayendo ni das ni te dan: las dos manos van en el paraguas.
	if (j.aire) { j.protegido = 1.5; if (j.suelo) j.aire = false; j.teniaGatillo = e.disparar; j.teniaUsar = e.usar; return; }
	cuidar(p, j);
	armas(p, j, e, tumbado, baila);
}
function cuidar(p: Partida, j: Jugador) {
	j.protegido = Math.max(0, j.protegido - DT);
	j.sano += DT;
	// En Último en pie nadie se cura solo: hay que encontrar con qué.
	const q = j.cartas ? cura(j) : CURA;
	if (!p.previa && !p.ultimo && j.derribo <= 0 && j.sano > q.espera && j.vida < j.vidaMax) j.vida = Math.min(j.vidaMax, j.vida + q.ritmo * DT);
}
/** El arma en la mano: a pie o de pasajero es lo mismo. */
function armas(p: Partida, j: Jugador, e: Entrada, tumbado: boolean, baila: boolean) {
	const carga = p.cosas.length ? cargaDe(p, j) : undefined;
	j.enfria = Math.max(0, j.enfria - DT);
	j.saca = Math.max(0, j.saca - DT);
	j.calor = Math.max(0, j.calor - DT * (j.enfria > 0 ? 0.02 : 0.14));
	if (e.arma >= 0 && e.arma < j.armas.length && e.arma !== j.arma) {
		j.arma = e.arma;
		j.recarga = 0;
		j.mira = 0;
		j.calor = 0;
		j.enfria = 0;
		j.saca = armaDe(j).saca;
		p.eventos.push({ tipo: 'saca', id: j.id });
	}
	if (p.horda && !p.previa && e.arma >= 10) { if (e.arma >= 20) escoger(p, j, e.arma - 20); else if (!tumbado && CLASES_OBRA[e.arma - 10]) poner(p, j, CLASES_OBRA[e.arma - 10]); }
	if (e.usar && !j.teniaUsar && p.horda && !p.previa && !tumbado) comprar(p, j);
	j.teniaUsar = e.usar;
	const w = armaDe(j);
	if (p.zonas.length && !p.previa) { const f = j.recarga <= 0 ? enMira(p, j) : 0; j.fijando = f && f === j.fija ? j.fijando + DT : 0; j.fija = f; }
	if (e.lanzar && !tumbado && !j.teniaLanzar && !baila && j.granadas > 0 && j.enfria <= 0 && !carga) lanzar(p, j);
	j.teniaLanzar = e.lanzar;
	// Con la bola en las manos no se dispara: el gatillo la pasa.
	if (carga?.clase === 'bola') {
		if (e.disparar && !j.teniaGatillo && !p.previa) { soltar(p, carga, rumbo(j.giro, j.alza + 0.2)); j.enfria = 0.5; }
		j.teniaGatillo = true;
		if (!e.disparar) j.teniaGatillo = false;
		j.mira = 0;
		return;
	}
	const puedeMirar = e.apuntar && !tumbado && !baila && j.recarga <= 0 && j.saca <= 0;
	j.mira = Math.max(0, Math.min(1, j.mira + (puedeMirar ? DT / 0.14 : -DT / 0.1)));
	if (j.recarga > 0) {
		j.recarga -= DT;
		if (j.recarga <= 0) { j.recarga = 0; j.balas[j.arma] = w.cargador; }
	} else if (((e.recargar && j.balas[j.arma] < w.cargador) || j.balas[j.arma] === 0) && j.saca <= 0 && j.enfria <= 0) {
		j.recarga = recargaDe(j);
		p.eventos.push({ tipo: 'recarga', id: j.id });
	}
	const jala = e.disparar && !baila && (w.seguido || !j.teniaGatillo);
	if (e.disparar && !j.teniaGatillo && j.recarga > 0) p.eventos.push({ tipo: 'vacio', id: j.id });
	// El gatillo del sniper se recuerda un momento si se jaló antes de tiempo.
	if (jala && j.enfria <= 0 && j.saca <= 0 && j.recarga <= 0 && j.balas[j.arma] > 0) { tirar(p, j, e); j.teniaGatillo = true; }
	else j.teniaGatillo = e.disparar && (j.teniaGatillo || (j.enfria > 0.18 && !w.seguido) || j.recarga > 0);
}
const MIRA_LENTA = 0.62;

/** Hacia dónde mira. */
export const rumbo = (giro: number, alza: number): [number, number, number] => [-Math.sin(giro) * Math.cos(alza), Math.sin(alza), -Math.cos(giro) * Math.cos(alza)];
/** Cuánto se abre el tiro ahora mismo, en radianes: también lo usa la cruz de la pantalla. */
export function apertura(j: Jugador): number {
	const a = armaDe(j).abre, v = Math.min(1, Math.hypot(j.vx, j.vz) / 8);
	const suelta = a.base + a.corre * v + (j.suelo ? 0 : a.corre * 0.9) + Math.min(a.tope, j.calor);
	return suelta * (1 - j.mira) + (a.mira < 0.05 ? a.mira * (1 + v * 2) : suelta * a.mira) * j.mira;
}

function tirar(p: Partida, j: Jugador, e: Entrada) {
	const tipo = j.armas[j.arma], w = ARMAS[tipo];
	j.balas[j.arma]--;
	j.enfria = w.cadencia;
	j.protegido = 0;
	// De pasajero, la bala sale de donde se veía el carro al disparar: a toda marcha son varios metros.
	const mio = j.en ? p.carros.find((c) => c.id === j.en) : undefined, veia = mio && e.visto !== undefined ? p.dondeCarro?.(mio, e.visto) : undefined;
	const ox = j.x + (veia && mio ? veia.x - mio.x : 0), oz = j.z + (veia && mio ? veia.z - mio.z : 0), oy = j.y + altoOjos(j) + (veia && mio ? veia.y - mio.y : 0);
	const z = new Azar(p.semilla ^ Math.imul(j.id, 0x9e3779b1) ^ Math.imul(++j.tiros, 0x85ebca6b));
	z.n();
	const ab = apertura(j);
	j.calor = Math.min(w.abre.tope, j.calor + w.abre.tiro);
	if (w.cohete) {
		const [dx, dy, dz] = rumbo(j.giro, j.alza);
		// Sale del hombro hacia donde apunta la cruz.
		const m = p.mundo.rayo(ox, oy, oz, dx, dy, dz, 80);
		const d = Math.max(6, m ? m.d : 80);
		const cx = Math.cos(j.giro), cz = -Math.sin(j.giro);
		let sx = ox + cx * 0.24 + dx * 0.5, sy = oy - 0.12 + dy * 0.5, sz = oz + cz * 0.24 + dz * 0.5;
		if (!p.mundo.ve(ox, oy, oz, sx, sy, sz)) { sx = ox; sy = oy; sz = oz; }
		const tx = ox + dx * d - sx, ty = oy + dy * d - sy, tz = oz + dz * d - sz, l = Math.hypot(tx, ty, tz);
		p.eventos.push({ tipo: 'disparo', id: j.id, arma: tipo, x: sx, y: sy, z: sz, hx: sx, hy: sy, hz: sz, toca: 'nada', nx: 0, ny: 0, nz: 0, mat: '', eco: false });
		despachar(p, j, { x: sx, y: sy, z: sz, vx: (tx / l) * w.cohete.v, vy: (ty / l) * w.cohete.v, vz: (tz / l) * w.cohete.v, vida: 4, que: 'cohete', sigue: j.fijando >= FIJA.tarda ? j.fija : 0 });
		return;
	}
	// Los balines que le dan a la misma persona cuentan como un solo golpe.
	const golpes = new Map<Jugador, { dano: number; cabeza: boolean; x: number; y: number; z: number }>();
	const chapas = new Map<Carro, { dano: number; x: number; y: number; z: number }>();
	const balines = w.balines ?? 1;
	for (let b = 0; b < balines; b++) {
		// La escopeta reparte parejo en anillos para que no dependa tanto de la suerte.
		const r = balines > 1 ? (b === 0 ? 0 : b < 4 ? 0.45 : 0.9) * ab * (0.85 + z.n() * 0.3) : Math.sqrt(z.n()) * ab, q = balines > 1 ? (b < 4 ? b / 3 : b / 5) * Math.PI * 2 + z.n() * 0.5 : z.n() * Math.PI * 2;
		const [dx, dy, dz] = rumbo(j.giro + Math.cos(q) * r, j.alza + Math.sin(q) * r);
		const m = p.mundo.rayo(ox, oy, oz, dx, dy, dz, 200);
		let d = m ? m.d : 200, toca: 'nada' | 'mapa' | 'jugador' = m ? 'mapa' : 'nada';
		const nx = m?.nx ?? 0, ny = m?.ny ?? 0, nz = m?.nz ?? 0, mat = m?.b?.mat ?? '';
		let victima: Jugador | null = null, cabeza = false, carro: Carro | null = null, mx = nx, my = ny, mz = nz, chapa = mat;
		for (const c of p.carros) {
			if (c.vuelve > 0 || c === mio) continue;
			const g = contraCarro((e.visto === undefined ? null : p.dondeCarro?.(c, e.visto)) ?? c, ox, oy, oz, dx, dy, dz, d);
			if (g) { d = g.d; carro = c; toca = 'mapa'; mx = g.nx; my = g.ny; mz = g.nz; chapa = 'chapa'; }
		}
		for (const o of p.jugadores) {
			if (!o.vivo || !enemigos(j, o) || (o.en && (guardado(p, o) || o.en === j.en))) continue;
			const g = contraCuerpo((e.visto === undefined ? null : p.donde?.(j, o, e.visto)) ?? o, ox, oy, oz, dx, dy, dz, d, o.talla);
			if (g) { d = g.d; victima = o; carro = null; cabeza = g.cabeza; toca = 'jugador'; }
		}
		const hx = ox + dx * d, hy = oy + dy * d, hz = oz + dz * d;
		p.eventos.push({ tipo: 'disparo', id: j.id, arma: tipo, x: ox, y: oy, z: oz, hx, hy, hz, toca, nx: mx, ny: my, nz: mz, mat: chapa, eco: b > 0 });
		const [c0, c1, q1] = w.cae, f = 1 - Math.max(0, Math.min(1, (d - c0) / (c1 - c0))) * (1 - q1);
		if (carro) { const q = chapas.get(carro) ?? { dano: 0, x: hx, y: hy, z: hz }; q.dano += w.dano * f * CARROS[carro.clase].balas; chapas.set(carro, q); }
		if (!victima) continue;
		const dano = cabeza && p.reglas.cabezaMata ? 999 : w.dano * f * (cabeza ? w.cabeza : 1) * TALLER[nivelDe(j)].pega * pega(j), g = golpes.get(victima);
		if (g) { g.dano += dano; g.cabeza ||= cabeza; } else golpes.set(victima, { dano, cabeza, x: hx, y: hy, z: hz });
	}
	for (const [c, g] of chapas) danarCarro(p, c, j, g.dano, tipo, g.x, g.y, g.z);
	for (const [v, g] of golpes) danar(p, v, j, g.dano, tipo, g.cabeza, g.x, g.y, g.z);
}
/** Suelta un cohete o una granada con un número que servidor y navegador calculan igual. */
export function despachar(p: Partida, j: Jugador, c: Omit<Cohete, 'id' | 'de'>) {
	const o: Cohete = { ...c, id: j.id * 65536 + (j.tiros & 65535), de: j.id };
	if (!p.cohetes.some((q) => q.id === o.id)) p.cohetes.push(o);
	p.eventos.push({ tipo: 'cohete', que: o.que, sigue: o.sigue, id: o.id, de: j.id, x: o.x, y: o.y, z: o.z, vx: o.vx, vy: o.vy, vz: o.vz });
}
function lanzar(p: Partida, j: Jugador) {
	j.granadas--;
	j.tiros++;
	j.enfria = Math.max(j.enfria, 0.35);
	j.recarga = 0;
	j.protegido = 0;
	const oy = j.y + altoOjos(j), [dx, dy, dz] = rumbo(j.giro, Math.min(1.4, j.alza + 0.16)), libre = p.mundo.ve(j.x, oy, j.z, j.x + dx * 0.6, oy + dy * 0.6, j.z + dz * 0.6) ? 0.5 : 0;
	despachar(p, j, { x: j.x + dx * libre, y: oy + dy * libre - 0.05, z: j.z + dz * libre, vx: dx * GRANADA.v + j.vx * 0.5, vy: dy * GRANADA.v, vz: dz * GRANADA.v + j.vz * 0.5, vida: GRANADA.mecha, que: 'granada', sigue: 0 });
}

const GOLPE = { d: 0, cabeza: false };
/** Rayo contra un jugador: una esfera de cabeza y un cilindro de cuerpo. */
export function contraCuerpo(o: { x: number; y: number; z: number; alto: number }, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, talla = 1): typeof GOLPE | null {
	let d = max, ok = false;
	GOLPE.cabeza = false;
	const lx = ox - o.x, lz = oz - o.z;
	{
		const ly = oy - (o.y + (o.alto - 0.22) * talla), r = 0.245 * talla;
		const b = lx * dx + ly * dy + lz * dz, c = lx * lx + ly * ly + lz * lz - r * r, q = b * b - c;
		if (q > 0) { const t = -b - Math.sqrt(q); if (t > 0 && t < d) { d = t; ok = true; GOLPE.cabeza = true; } }
	}
	{
		const r = 0.4 * talla, a = dx * dx + dz * dz, b = lx * dx + lz * dz, c = lx * lx + lz * lz - r * r, y0 = o.y, y1 = o.y + (o.alto - 0.42) * talla;
		const q = b * b - a * c;
		if (a > 1e-9 && q > 0) {
			const t0 = (-b - Math.sqrt(q)) / a, t1 = (-b + Math.sqrt(q)) / a;
			let t = t0;
			const h = oy + dy * t0;
			if (h < y0 || h > y1) { t = ((h < y0 ? y0 : y1) - oy) / dy; if (!(t >= t0 && t <= t1)) t = -1; }
			if (t > 0 && t < d) { d = t; ok = true; GOLPE.cabeza = false; }
		}
	}
	GOLPE.d = d;
	return ok ? GOLPE : null;
}

export function danar(p: Partida, a: Jugador, de: Jugador, dano: number, arma: Causa, cabeza: boolean, x: number, y: number, z: number) {
	if (p.previa || !a.vivo || a.protegido > 0 || a.derribo > 0) return;
	let n = Math.max(1, Math.round(dano));
	if (a.escudo > 0 && dano < 900) { const q = Math.min(a.escudo, n); a.escudo -= q; if (q >= n) { a.sano = 0; if (de !== a) a.ultimo = de.id; p.eventos.push({ tipo: 'golpe', de: de.id, a: a.id, dano: n, cabeza, x, y, z, mata: false }); return; } n -= q; }
	if (a.zombi && !de.zombi && arma !== 'torreta') ganar(p, de, PAGA.golpe);
	a.vida -= n;
	a.sano = 0;
	if (de !== a) a.ultimo = de.id;
	const mata = a.vida <= 0;
	if (mata && p.horda && !a.zombi) { p.eventos.push({ tipo: 'golpe', de: de.id, a: a.id, dano: n, cabeza, x, y, z, mata: false }); tumbar(p, a); return; }
	p.eventos.push({ tipo: 'golpe', de: de.id, a: a.id, dano: n, cabeza, x, y, z, mata });
	if (mata) matar(p, a, de.id, arma, cabeza);
}

export function matar(p: Partida, a: Jugador, de: number, arma: Causa, cabeza: boolean) {
	a.vivo = false;
	a.vida = 0;
	a.vuelve = a.zombi ? 1.2 : p.reglas.reaparece;
	for (const c of p.cosas) if (c.lleva === a.id) soltar(p, c);
	a.muertes++;
	a.racha = 0;
	a.baile = 0;
	a.en = 0; a.puesto = 0;
	const q = jugador(p, de);
	let lejos = 0;
	if (q && q !== a) {
		q.bajas++;
		if (p.reglas.equipos && p.reglas.cuenta === 'bajas') p.puntos[q.equipo]++;
		if (a.zombi && !q.zombi) { ganar(p, q, (arma === 'torreta' ? PAGA.torreta : PAGA.baja) + (cabeza ? PAGA.cabeza : 0) + (a.zombi === 4 ? PAGA.jefe : 0)); if (q.vivo && q.derribo <= 0) q.vida = Math.min(q.vidaMax, q.vida + carta(q, C.hambre) * 5); }
		q.racha++;
		if (q.vivo && !p.horda && !p.ultimo) q.vida = Math.min(VIDA, q.vida + PREMIO_VIDA);
		lejos = Math.hypot(q.x - a.x, q.y - a.y, q.z - a.z);
	} else if (!p.ultimo) a.bajas = Math.max(0, a.bajas - 1);
	if (p.ultimo) quedaFuera(p, a);
	if (arma !== 'agua') p.caidos.push({ id: a.id, x: a.x, y: Math.max(a.y - 6, p.mundo.piso(a.x, a.y + 0.1, a.z)), z: a.z, de, t: 0 });
	p.eventos.push({ tipo: 'baja', de, a: a.id, arma, cabeza, racha: q && q !== a ? q.racha : 0, lejos });
	if (a.zombi === 5) reventarSoplado(p, a, q && !q.zombi ? q : undefined);
}

export function volar(p: Partida) {
	for (const c of p.cohetes) {
		if (c.que === 'granada') { rodar(p, c); continue; }
		if (c.sigue) perseguir(p, c);
		const v = Math.hypot(c.vx, c.vy, c.vz), dx = c.vx / v, dy = c.vy / v, dz = c.vz / v, paso = v * DT;
		const m = p.mundo.rayo(c.x, c.y, c.z, dx, dy, dz, paso);
		const dueno = jugador(p, c.de);
		let d = m ? m.d : paso, revienta = !!m, directo: Jugador | null = null;
		for (const o of p.jugadores) {
			if (!o.vivo || o.id === c.de || (dueno && !enemigos(dueno, o)) || guardado(p, o)) continue;
			// Un poco más gordo que el cuerpo: acertar de lleno con un cohete se tiene que sentir posible.
			const cx = o.x - c.x, cy = Math.max(o.y, Math.min(o.y + o.alto, c.y)) - c.y, cz = o.z - c.z;
			const t = Math.max(0, Math.min(d, cx * dx + cy * dy + cz * dz));
			if (Math.hypot(cx - dx * t, cy - dy * t, cz - dz * t) < 0.6 * o.talla) { d = t; revienta = true; directo = o; }
		}
		for (const q of p.carros) { if (q.vuelve > 0 || (dueno?.en && q.id === dueno.en)) continue; const g = contraCarro(q, c.x, c.y, c.z, dx, dy, dz, d); if (g) { d = g.d; revienta = true; directo = null; } }
		c.x += dx * d;
		c.y += dy * d;
		c.z += dz * d;
		c.vida -= DT;
		if (revienta || c.vida <= 0) { c.vida = 0; reventar(p, c.x - dx * 0.06, c.y - dy * 0.06, c.z - dz * 0.06, c, directo); }
	}
	p.cohetes = p.cohetes.filter((c) => c.vida > 0);
}

/** Dobla poquito a poco hacia la nave: se le escapa quien se meta detrás de algo o le pase por debajo. */
function perseguir(p: Partida, c: Cohete) {
	const o = p.carros.find((q) => q.id === c.sigue);
	if (!o || o.vuelve > 0) { c.sigue = 0; return; }
	const v = Math.hypot(c.vx, c.vy, c.vz), X = o.x - c.x, Y = o.y + 1.2 - c.y, Z = o.z - c.z, l = Math.hypot(X, Y, Z) || 1, a = [c.vx / v, c.vy / v, c.vz / v], b = [X / l, Y / l, Z / l];
	const ang = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
	if (ang > 1.5) { c.sigue = 0; return; }
	if (ang < 1e-3) return;
	const t = Math.min(1, (FIJA.dobla * DT) / ang), s = Math.sin(ang), f = Math.sin((1 - t) * ang) / s, g = Math.sin(t * ang) / s;
	c.vx = (a[0] * f + b[0] * g) * v; c.vy = (a[1] * f + b[1] * g) * v; c.vz = (a[2] * f + b[2] * g) * v;
}
/** La nave enemiga que está en la cruz de la bazuca, o 0. */
export function enMira(p: Partida, j: Jugador): number {
	if (j.armas[j.arma] !== 'bazuca') return 0;
	const oy = j.y + altoOjos(j), [dx, dy, dz] = rumbo(j.giro, j.alza);
	let r = 0, mejor = Math.cos(FIJA.abre);
	for (const c of p.carros) {
		if (c.vuelve > 0 || c.suelo || !CARROS[c.clase].vuela || c.id === j.en) continue;
		const b = bando(p, c), X = c.x - j.x, Y = c.y + 1.2 - oy, Z = c.z - j.z, l = Math.hypot(X, Y, Z), q = (X * dx + Y * dy + Z * dz) / (l || 1);
		if (b < 0 || b === j.equipo || l > FIJA.lejos || q < mejor || !p.mundo.ve(j.x, oy, j.z, c.x, c.y + 1.2, c.z)) continue;
		mejor = q; r = c.id;
	}
	return r;
}
/** Granada: cae, rebota perdiendo fuerza y revienta al acabarse la mecha. */
function rodar(p: Partida, c: Cohete) {
	c.vy -= 20 * DT;
	c.vida -= DT;
	let falta = DT;
	for (let k = 0; k < 3 && falta > 1e-4; k++) {
		const v = Math.hypot(c.vx, c.vy, c.vz);
		if (v < 0.05) break;
		const dx = c.vx / v, dy = c.vy / v, dz = c.vz / v, m = p.mundo.rayo(c.x, c.y, c.z, dx, dy, dz, v * falta + 0.09, false);
		if (!m || m.d > v * falta + 0.09) { c.x += c.vx * falta; c.y += c.vy * falta; c.z += c.vz * falta; break; }
		const d = Math.max(0, m.d - 0.09), n = c.vx * m.nx + c.vy * m.ny + c.vz * m.nz;
		c.x += dx * d; c.y += dy * d; c.z += dz * d;
		falta -= d / v;
		c.vx = (c.vx - 1.45 * n * m.nx) * 0.74; c.vy = (c.vy - 1.45 * n * m.ny) * 0.74; c.vz = (c.vz - 1.45 * n * m.nz) * 0.74;
	}
	if (c.vida <= 0 || c.y < p.mundo.datos.fondo - 2) { c.vida = 0; reventar(p, c.x, c.y + 0.08, c.z, c, null); }
}

function reventar(p: Partida, x: number, y: number, z: number, c: Cohete, directo: Jugador | null) {
	const k = c.que === 'canon' ? CANON : c.que === 'granada' ? GRANADA : c.que === 'feria' ? FERIA : c.que === 'pelota' ? PELOTA : { ...ARMAS.bazuca.cohete!, dano: ARMAS.bazuca.dano }, q = jugador(p, c.de);
	p.eventos.push({ tipo: 'explosion', que: c.que, x, y, z, de: c.de, cohete: c.id });
	if (!q) return;
	const causa: Causa = c.que === 'cohete' ? 'bazuca' : c.que;
	if (p.carros.length) explosionEnCarros(p, x, y, z, k.radio, k.dano, q, causa);
	for (const o of p.jugadores) {
		if (guardado(p, o)) continue;
		if (!o.vivo || (p.previa && o !== q) || (o !== q && !enemigos(q, o))) continue;
		const cx = Math.max(o.x - 0.38, Math.min(o.x + 0.38, x)), cy = Math.max(o.y, Math.min(o.y + o.alto, y)), cz = Math.max(o.z - 0.38, Math.min(o.z + 0.38, z));
		const d = Math.hypot(cx - x, cy - y, cz - z);
		if (d > k.radio) continue;
		const pecho = o.y + o.alto * 0.6;
		if (o !== directo && d > 0.3 && !p.mundo.ve(x, y, z, o.x, pecho, o.z) && !p.mundo.ve(x, y + 0.3, z, o.x, o.y + o.alto - 0.1, o.z)) continue;
		const f = o === directo ? 1 : Math.min(1, 1.12 * (1 - d / k.radio));
		let ex = o.x - x, ey = pecho - y + 0.35, ez = o.z - z;
		const l = Math.hypot(ex, ey, ez) || 1;
		ex /= l; ey /= l; ez /= l;
		const fuerza = k.empuje * (o === q ? Math.max(0.55, f) : f * 0.8);
		empujar(o, ex * fuerza, ey * fuerza, ez * fuerza);
		if (o === q) p.empujon?.(c.id, ex * fuerza, ey * fuerza, ez * fuerza);
		danar(p, o, q, k.dano * f * (o === q ? k.propio * (p.horda ? 0.5 : 1) : (causa === 'bazuca' ? TALLER[nivelDe(q, q.armas.indexOf('bazuca'))].pega : 1) * pega(q)), causa, false, o.x, pecho, o.z);
	}
}

export function empujar(o: Cuerpo, x: number, y: number, z: number) {
	o.vx += x;
	o.vy = Math.max(o.vy, 0) + y;
	o.vz += z;
	if (y > 2) { o.suelo = false; o.coyote = 1; }
}

/** Quien salta de una nave más allá de la orilla vuelve con el viento: afuera no hay nada que hacer. */
function aLaIsla(p: Partida, j: Jugador) {
	const [x0, z0, x1, z1] = p.mundo.datos.limites, M = CUERPO.radio + 0.05, x = Math.max(x0 + M, Math.min(x1 - M, j.x)), z = Math.max(z0 + M, Math.min(z1 - M, j.z)), d = Math.hypot(x - j.x, z - j.z);
	if (d < 0.01) return;
	const k = Math.min(1, (14 * DT) / d);
	j.x += (x - j.x) * k; j.z += (z - j.z) * k;
	j.y = Math.max(j.y, p.mundo.piso(j.x, j.y + 1, j.z));
}
