// El modo de zombis: oleadas, puntos, puestos de compra, tumbados que se levantan y lo que hace cada zombi.
// Los zombis son jugadores como cualquiera (chocan, reciben tiros y viajan por la red igual), en puestos fijos
// que se reutilizan: así nadie entra ni sale de la lista a mitad de la partida.
import { ARMAS, CUERPO, DT, type TipoArma } from './datos';
import { C, carta, escoger, vidaBase } from './cartas';
import type { Punto } from './mapa';
import { cuerpoNuevo, HECHO, mover } from './movimiento';
import { atajar, danarObra, estorbo, obras } from './obras';
import { HORDAS } from './reglas';
import { aparecer, danar, empujar, jugadorNuevo, matar, type Entrada, type Jugador, type Partida } from './partida';

/** 1 trasnochado, 2 desvelado (corre), 3 pesado, 4 Don Lunes (el jefe), 5 soplado (revienta). */
export type Clase = 0 | 1 | 2 | 3 | 4 | 5;
export interface TipoZombi { nombre: string; vida: number; paso: number; dano: number; talla: number; alcance: number; avisa: number; descansa: number; aspecto: number }
export const ZOMBIS: Record<1 | 2 | 3 | 4 | 5, TipoZombi> = {
	1: { nombre: 'Trasnochado', vida: 1, paso: 1, dano: 24, talla: 1, alcance: 1.5, avisa: 0.42, descansa: 0.9, aspecto: 8 },
	2: { nombre: 'Desvelado', vida: 0.6, paso: 2.1, dano: 16, talla: 0.94, alcance: 1.45, avisa: 0.3, descansa: 0.7, aspecto: 9 },
	3: { nombre: 'Pesado', vida: 3.6, paso: 0.86, dano: 38, talla: 1.28, alcance: 1.9, avisa: 0.6, descansa: 1.2, aspecto: 10 },
	4: { nombre: 'Don Lunes', vida: 15, paso: 1.3, dano: 42, talla: 1.75, alcance: 2.6, avisa: 0.55, descansa: 1.3, aspecto: 11 },
	5: { nombre: 'Soplado', vida: 0.8, paso: 0.95, dano: 34, talla: 1.14, alcance: 1.7, avisa: 0.7, descansa: 9, aspecto: 24 }
};
/** El soplado revienta al caer: a los suyos les pega más que a ti. */
export const SOPLO = { radio: 3.4, zombis: 1.1 };
/** Cuántos caben de pie a la vez. */
export const VIVOS = 18;
export const TUMBADO = { aguanta: 28, levanta: 2.6, cerca: 1.9, vida: 60, solo: 5 };
export const PAGA = { golpe: 10, baja: 50, cabeza: 50, jefe: 1000, oleada: 150, levanta: 100, torreta: 30 };
const fuerza = (p: Partida) => p.reglas.horda ?? HORDAS.normal;
/** Lo que pega la horda: igual hasta la 10, y de ahí en adelante cada oleada un poco más, para que toda partida acabe. */
const punza = (p: Partida) => fuerza(p).dano * (1 + 0.07 * Math.max(0, p.horda!.oleada - 10));
/** El descanso alcanza para escoger una mejora, comprar y poner algo. */
export const DESCANSO = 20;
const PRIMERA = 8;

/** Cada oleada trae algo distinto, siempre en el mismo orden: se puede avisar antes de que llegue. */
export type Tema = '' | 'estampida' | 'soplados' | 'jefe' | 'pesados' | 'quincena';
export const temaDe = (n: number): Tema => (n < 3 ? '' : (['jefe', 'pesados', 'quincena', 'estampida', 'soplados'] as const)[n % 5]);
export const TEMAS: Record<Exclude<Tema, ''>, { nombre: string; que: string; /** Multiplica cuántos salen. */ cuantos: number }> = {
	estampida: { nombre: 'Estampida', que: 'Todos corren, pero aguantan poco', cuantos: 0.9 },
	soplados: { nombre: 'Soplados', que: 'Revientan al caer: túmbalos de lejos', cuantos: 0.95 },
	jefe: { nombre: 'Don Lunes', que: 'Llegó el jefe. Salta su pisotón', cuantos: 0.6 },
	pesados: { nombre: 'Pesados', que: 'Pocos y lentos, pero aguantan mucho', cuantos: 0.55 },
	quincena: { nombre: 'Quincena', que: 'Todo da el doble de puntos', cuantos: 1 }
};
const PISA = { radio: 5.2, dano: 45, avisa: 0.95, cada: 9 };

/** Lo que venden los puestos del mapa. */
export type Venta = TipoArma | 'granadas' | 'botiquin' | 'taller';
export const VENTAS: Record<Venta, { nombre: string; precio: number; que: string }> = {
	pistola: { nombre: 'Pistola', precio: 200, que: '' },
	escopeta: { nombre: 'Escopeta', precio: 700, que: '' },
	metralleta: { nombre: 'Metralleta', precio: 1100, que: '' },
	rifle: { nombre: 'Rifle', precio: 1300, que: '' },
	sniper: { nombre: 'Sniper', precio: 1000, que: '' },
	bazuca: { nombre: 'Bazuca', precio: 2600, que: '' },
	granadas: { nombre: 'Granadas', precio: 350, que: 'Tres granadas' },
	botiquin: { nombre: 'Sancocho', precio: 1500, que: 'Aguantas la mitad más' },
	taller: { nombre: 'Taller', precio: 1500, que: 'Mejora el arma que llevas' }
};
export const SANCOCHO = 50;
/** El taller, nivel por nivel: lo que cuesta, cuánto pega el arma y qué tan rápido recarga. */
export const TALLER = [
	{ precio: 0, pega: 1, recarga: 1, que: '' },
	{ precio: 1500, pega: 2, recarga: 1, que: 'Nivel 1: pega el doble' },
	{ precio: 3000, pega: 3, recarga: 0.75, que: 'Nivel 2: pega el triple y recarga antes' },
	{ precio: 5000, pega: 4.5, recarga: 0.6, que: 'Nivel 3: lo más bravo que hay' }
];
/** En qué nivel de taller está un arma, de 0 a 3: dos bits por puesto de la mochila. */
export const nivelDe = (j: Jugador, i = j.arma) => (i < 0 ? 0 : (j.mejoras >> (i * 2)) & 3);
export const precioDe = (j: Jugador, v: Venta) => (v === 'taller' ? TALLER[Math.min(3, nivelDe(j) + 1)].precio : VENTAS[v].precio);
/** Suma puntos: la quincena los dobla y la rebusca los aumenta. */
export function ganar(p: Partida, j: Jugador, n: number) { j.puntos += Math.round(n * (p.horda && temaDe(p.horda.oleada) === 'quincena' ? 2 : 1) * (1 + carta(j, C.rebusca) * 0.25)); }

export interface Horda {
	oleada: number;
	/** Los que faltan por salir y cada cuánto sale uno. */
	porSalir: number; sale: number;
	/** Segundos de descanso antes de la próxima; 0 si se está peleando. */
	descanso: number;
	jefe: boolean;
}
export const hordaNueva = (): Horda => ({ oleada: 0, porSalir: 0, sale: 0, descanso: PRIMERA, jefe: false });
export const gente = (p: Partida) => p.jugadores.filter((j) => !j.zombi);
export const enPie = (j: Jugador) => j.vivo && j.derribo <= 0;
export const cuantos = (oleada: number, personas: number) => Math.round((5 + oleada * 2.4) * (0.55 + 0.45 * personas));
export const vidaDe = (oleada: number) => Math.round((46 + 13 * oleada) * 1.15 ** Math.max(0, oleada - 8) * 1.14 ** Math.max(0, oleada - 13));

/** Los puestos de la horda, vacíos hasta que salen. */
export function llenarHorda(p: Partida) {
	for (let i = 0; i < VIVOS; i++) p.jugadores.push(Object.assign(jugadorNuevo(p.sigue++, 'Zombi', true, 8, 1, ['pistola']), { zombi: 1 as Clase, y: -50 }));
}
/** Por dónde sale: lejos de todos y donde nadie lo vea nacer. */
function puerta(p: Partida): Punto {
	const g = gente(p).filter((j) => j.vivo), l = p.mundo.datos.aparecer;
	let mejor = l[0], nota = -Infinity;
	for (const s of l) {
		let d = 99, visto = 0;
		for (const j of g) { const q = Math.hypot(j.x - s.x, j.z - s.z); d = Math.min(d, q); if (q < 40 && p.mundo.ve(j.x, j.y + CUERPO.ojos, j.z, s.x, s.y + 1.2, s.z)) visto++; }
		const n = p.azar.n() * 16 + (d < 9 ? -40 : d > 34 ? 4 : 10) - visto * 9;
		if (n > nota) { nota = n; mejor = s; }
	}
	return mejor;
}
function salir(p: Partida, z: Jugador, clase: 1 | 2 | 3 | 4 | 5, h: Horda, personas: number) {
	const s = puerta(p), t = ZOMBIS[clase], a = p.azar;
	const vida = Math.round(vidaDe(h.oleada) * t.vida * (clase === 4 ? 0.6 + 0.4 * personas : 0.9 + 0.1 * personas) * fuerza(p).vida);
	Object.assign(z, cuerpoNuevo(), {
		zombi: clase, talla: t.talla, aspecto: t.aspecto, nombre: t.nombre, x: s.x + a.entre(-0.5, 0.5), y: s.y, z: s.z + a.entre(-0.5, 0.5), giro: s.giro ?? 0, alza: 0, vivo: true, vida, vidaMax: vida, protegido: 0, sano: 99,
		// Los primeros segundos sale del piso y no camina.
		saca: 1.1, enfria: 1.4, golpea: 0, recarga: PISA.cada * 0.5, calor: (clase === 2 ? 1 : 0.84 + a.n() * 0.34) * Math.min(4.7, 2.3 + h.oleada * 0.17) * t.paso * fuerza(p).paso, derribo: 0, baile: 0
	});
	p.eventos.push({ tipo: 'aparece', id: z.id, giro: z.giro });
	if (clase === 4) p.eventos.push({ tipo: 'ruge', id: z.id });
}

/** Un tic de la dirección: oleadas, tumbados y el final. */
export function oleadas(p: Partida) {
	const h = p.horda!, g = gente(p), z = p.jugadores.filter((j) => j.zombi), vivos = z.filter((j) => j.vivo).length;
	for (const j of z) if (!j.vivo && j.vuelve > 0) j.vuelve = Math.max(0, j.vuelve - DT);
	for (const j of g) if (j.vivo && j.derribo > 0) tumbado(p, j, g);
	if (p.obras.length) obras(p);
	if (h.descanso > 0) {
		h.descanso -= DT;
		if (h.descanso <= 0) {
			h.descanso = 0;
			h.oleada++;
			h.jefe = h.oleada % 5 === 0;
			const tema = temaDe(h.oleada);
			h.porSalir = Math.round(cuantos(h.oleada, g.length) * fuerza(p).cuantos * (tema ? TEMAS[tema].cuantos : 1));
			h.sale = 0;
			// A quien no alcanzó a escoger se le queda la primera: con los zombis encima no se lee nada.
			for (const j of g) if (j.escoge) escoger(p, j, 0);
			p.eventos.push({ tipo: 'oleada', n: h.oleada, empieza: true });
		}
	} else {
		h.sale -= DT;
		const libre = h.sale <= 0 && (h.porSalir > 0 || h.jefe) && vivos < VIVOS ? z.find((j) => !j.vivo && j.vuelve <= 0) : undefined;
		if (libre) {
			const q = p.azar.n(), o = h.oleada, tema = temaDe(o), clase = h.jefe ? 4 : tema === 'estampida' ? 2 : tema === 'soplados' && q < 0.45 ? 5 : tema === 'pesados' && q < 0.45 ? 3 : o >= 4 && q < 0.1 + Math.min(0.12, o * 0.008) ? 3 : o >= 2 && q > 0.86 - Math.min(0.34, o * 0.035) ? 2 : 1;
			salir(p, libre, clase, h, g.length);
			if (h.jefe) h.jefe = false; else h.porSalir--;
			h.sale = Math.max(0.3, 1.9 - o * 0.13) / (0.6 + 0.4 * g.length);
		} else if (!h.porSalir && !h.jefe && !vivos) {
			h.descanso = DESCANSO;
			for (const j of g) {
				ganar(p, j, PAGA.oleada);
				if (!j.vivo) volver(p, j);
				j.granadas = Math.max(j.granadas, 2 + carta(j, C.bolsa));
				j.escoge = Math.min(255, h.oleada);
			}
			p.eventos.push({ tipo: 'oleada', n: h.oleada, empieza: false });
		}
	}
	p.puntos = [h.oleada, h.descanso > 0 ? 0 : h.porSalir + (h.jefe ? 1 : 0) + z.filter((j) => j.vivo).length];
	// Se acaba cuando no queda nadie de pie que pueda levantar a otro.
	if (g.length && !g.some((j) => enPie(j) || (j.vivo && j.seguros > 0 && !g.some((o) => o !== j && enPie(o))))) { p.fin = true; p.eventos.push({ tipo: 'fin' }); }
}

/** Vuelve con sus armas y su taller; el sancocho sí se pierde. */
function volver(p: Partida, j: Jugador) {
	const { armas, mejoras, arma, racha } = j;
	aparecer(p, j);
	Object.assign(j, { armas, mejoras, arma, racha, balas: armas.map((a) => ARMAS[a].cargador), vidaMax: vidaBase(j), vida: vidaBase(j) });
}

/** Quien se queda sin vida cae sentado, puede disparar y espera a que lo levanten. */
export function tumbar(p: Partida, j: Jugador) {
	j.vida = 1;
	j.derribo = TUMBADO.aguanta;
	j.ayuda = 0;
	j.recarga = 0;
	j.baile = 0;
	j.barre = 0;
	j.muertes++;
	p.eventos.push({ tipo: 'tumba', id: j.id });
}
function tumbado(p: Partida, j: Jugador, g: Jugador[]) {
	const o = g.find((q) => q !== j && enPie(q) && Math.abs(q.y - j.y) < 1.3 && Math.hypot(q.x - j.x, q.z - j.z) < TUMBADO.cerca), sola = !g.some((q) => q !== j && enPie(q));
	if (o) j.ayuda += DT / TUMBADO.levanta;
	else if (sola && j.seguros > 0) j.ayuda += DT / TUMBADO.solo;
	else j.ayuda = Math.max(0, j.ayuda - DT * 0.5);
	if (j.ayuda < 1) {
		if (!o) j.derribo -= DT;
		if (j.derribo <= 0) { j.derribo = 0; j.muertes--; matar(p, j, j.ultimo, 'zarpa', false); }
		return;
	}
	if (o) ganar(p, o, PAGA.levanta); else j.seguros--;
	Object.assign(j, { derribo: 0, ayuda: 0, vida: TUMBADO.vida, sano: 0, protegido: 1.5 });
	p.eventos.push({ tipo: 'levanta', id: j.id });
}

/** El puesto que se tiene al alcance de la mano. */
export function puestoCerca(p: Partida, j: { x: number; y: number; z: number }): (Punto & { vende: Venta }) | null {
	for (const s of p.mundo.datos.lugares.puestos ?? []) if (Math.abs(s.y - j.y) < 1.2 && Math.hypot(s.x - j.x, s.z - j.z) < 2.1) return s as Punto & { vende: Venta };
	return null;
}
/** Por qué no se puede comprar, o vacío si sí. */
export function noCompra(j: Jugador, v: Venta): string {
	if (v in ARMAS && j.armas.includes(v as TipoArma)) return 'Ya la llevas';
	if (v === 'taller' && nivelDe(j) > 2) return 'Ya no se puede mejorar más';
	if (v === 'botiquin' && j.vidaMax > vidaBase(j)) return 'Ya te lo tomaste';
	if (v === 'granadas' && j.granadas >= 4 + carta(j, C.bolsa)) return 'No te caben más';
	return j.puntos < precioDe(j, v) ? 'Te faltan puntos' : '';
}
export function comprar(p: Partida, j: Jugador) {
	const s = puestoCerca(p, j);
	if (!s) return;
	if (noCompra(j, s.vende)) { p.eventos.push({ tipo: 'vacio', id: j.id }); return; }
	j.puntos -= precioDe(j, s.vende);
	if (s.vende === 'granadas') j.granadas = Math.min(4 + carta(j, C.bolsa), j.granadas + 3);
	else if (s.vende === 'botiquin') { j.vidaMax = vidaBase(j) + SANCOCHO; j.vida = j.vidaMax; }
	else if (s.vende === 'taller') j.mejoras += 1 << (j.arma * 2);
	else {
		// Con las manos llenas, la nueva toma el lugar de la que se lleva puesta.
		const i = j.armas.length < 3 ? j.armas.length : j.arma;
		j.armas = [...j.armas]; j.balas = [...j.balas];
		j.armas[i] = s.vende;
		j.balas[i] = ARMAS[s.vende].cargador;
		j.mejoras &= ~(3 << (i * 2));
		Object.assign(j, { arma: i, recarga: 0, enfria: 0, mira: 0, calor: 0, saca: ARMAS[s.vende].saca });
	}
	p.eventos.push({ tipo: 'compra', id: j.id });
}

/** Cuerpo de un zombi: camina, avisa el golpe y lo da. `calor` guarda su rapidez y `recarga` lo que falta para el pisotón. */
export function moverZombi(p: Partida, j: Jugador, e: Entrada) {
	const t = ZOMBIS[(j.zombi || 1) as 1];
	j.giro = e.giro;
	j.saca = Math.max(0, j.saca - DT);
	j.enfria = Math.max(0, j.enfria - DT);
	const quieto = j.saca > 0 || j.golpea > PISA.avisa;
	mover(p.mundo, j, quieto ? { mx: 0, mz: 0, giro: e.giro, saltar: false, agachar: false } : { mx: e.mx, mz: e.mz, giro: e.giro, saltar: e.saltar, agachar: false }, (j.calor / 7.6) * (j.golpea > 0 ? 0.35 : 1));
	if (p.obras.length) atajar(p, j);
	if (HECHO.salto) p.eventos.push({ tipo: 'salto', id: j.id });
	// Si se cae del mapa o se pierde, vuelve a la cola: nadie gana una oleada por eso.
	if (j.y < p.mundo.datos.fondo) { j.vivo = false; j.vuelve = 0.3; if (j.zombi === 4) p.horda!.jefe = true; else p.horda!.porSalir++; return; }
	if (j.saca > 0) return;
	if (j.zombi === 4) j.recarga = Math.max(0, j.recarga - DT);
	if (j.golpea > 0) {
		// El pisotón se guarda por encima de 1 para distinguirlo del manotazo.
		const pisa = j.golpea > 1;
		j.golpea -= DT;
		if (pisa ? j.golpea <= 1 : j.golpea <= 0) { j.golpea = 0; pisa ? pisoton(p, j) : zarpazo(p, j, t); }
		return;
	}
	if (e.lanzar && j.zombi === 4 && j.recarga <= 0 && j.suelo) { j.golpea = 1 + PISA.avisa; j.recarga = PISA.cada; j.enfria = 2; p.eventos.push({ tipo: 'ruge', id: j.id }); return; }
	if (e.disparar && j.enfria <= 0) { j.golpea = t.avisa; j.enfria = t.avisa + t.descansa; p.eventos.push({ tipo: 'zarpa', id: j.id }); }
}
function zarpazo(p: Partida, j: Jugador, t: TipoZombi) {
	const fx = -Math.sin(j.giro), fz = -Math.cos(j.giro);
	// El soplado no araña: se infla y revienta ahí mismo.
	if (j.zombi === 5) { j.protegido = 0; matar(p, j, 0, 'soplado', false); return; }
	const tabla = p.obras.length ? estorbo(p, j, fx, fz) : undefined;
	if (tabla) danarObra(p, tabla, t.dano * (j.zombi === 4 ? 4 : 1) * punza(p));
	for (const o of p.jugadores) {
		if (o.zombi || !enPie(o)) continue;
		const dx = o.x - j.x, dz = o.z - j.z, d = Math.hypot(dx, dz);
		if (d > t.alcance + 0.25 || Math.abs(o.y - j.y) > 1.5 * t.talla || (d > 0.5 && (dx * fx + dz * fz) / d < 0.35)) continue;
		danar(p, o, j, t.dano * punza(p), 'zarpa', false, o.x, o.y + 1.2, o.z);
		// El empujón no se acumula: rodeado se siente apretado, no lanzado.
		if (Math.hypot(o.vx, o.vz) < 5) empujar(o, (dx / (d || 1)) * 2.4 * t.talla, 0, (dz / (d || 1)) * 2.4 * t.talla);
	}
}
/** Un soplado reventó: `de` es quien lo tumbó, o 0 si fue por su cuenta. */
export function reventarSoplado(p: Partida, a: Jugador, de: Jugador | undefined) {
	const y = a.y + 1;
	p.eventos.push({ tipo: 'explosion', que: 'soplado', x: a.x, y, z: a.z, de: de?.id ?? 0, cohete: 0 });
	for (const o of p.jugadores) {
		if (o === a || !o.vivo || Math.abs(o.y - a.y) > 2) continue;
		const d = Math.hypot(o.x - a.x, o.z - a.z);
		if (d > SOPLO.radio || !p.mundo.ve(a.x, y, a.z, o.x, o.y + 1, o.z)) continue;
		const f = 1 - (d / SOPLO.radio) * 0.7;
		if (o.zombi) { if (de) danar(p, o, de, vidaDe(p.horda!.oleada) * SOPLO.zombis * f, 'soplado', false, o.x, o.y + 1, o.z); }
		else if (enPie(o)) danar(p, o, a, ZOMBIS[5].dano * punza(p) * f, 'soplado', false, o.x, o.y + 1, o.z);
	}
	for (const o of p.obras) if (o.clase !== 'trampa' && Math.hypot(o.x - a.x, o.z - a.z) < SOPLO.radio && Math.abs(o.y - a.y) < 1.5) danarObra(p, o, 90 * punza(p));
}
function pisoton(p: Partida, j: Jugador) {
	p.eventos.push({ tipo: 'pisoton', id: j.id });
	for (const o of p.jugadores) {
		if (o.zombi || !enPie(o)) continue;
		const dx = o.x - j.x, dz = o.z - j.z, d = Math.hypot(dx, dz);
		// Saltar a tiempo lo esquiva.
		if (d > PISA.radio || o.y - j.y > 0.75 || o.y - j.y < -1.5) continue;
		danar(p, o, j, PISA.dano * punza(p) * (1.1 - (d / PISA.radio) * 0.6), 'zarpa', false, o.x, o.y + 0.4, o.z);
		empujar(o, (dx / (d || 1)) * 7, 5, (dz / (d || 1)) * 7);
	}
}
