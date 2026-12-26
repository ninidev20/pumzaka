import { describe, expect, test } from 'bun:test';
import { RedFalsa } from '../herramientas/red-falsa';
import { Casa } from '../servidor/casa';
import { Azar } from '../src/nucleo/azar';
import { Caminos } from '../src/nucleo/caminos';
import { cabe, contraCarro, hasta, tipoDe, type Carro } from '../src/nucleo/carros';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS } from '../src/nucleo/mapas';
import { avanzar, crearPartida, meter, QUIETO, type Entrada, type Evento, type Jugador, type Partida } from '../src/nucleo/partida';
import { MODOS } from '../src/nucleo/reglas';
import { Escribe, escribirCarro, Lee, leerCarro } from '../src/red/cable';
import { Linea } from '../src/red/linea';

const arena = new Caminos(new Mundo(MAPAS.chatarra()));
/** Una plancha enorme y vacía, para medir el manejo sin estorbos. */
const plano = new Mundo({ ...MAPAS.chatarra(), limites: [-200, -200, 200, 200], bloques: [{ x0: -200, y0: -1, z0: -200, x1: 200, y1: 0, z1: 200, mat: 'asfalto', tinte: 0xffffff, rampa: 0 }] });
const correr = (p: Partida, n: number, e: Record<number, Partial<Entrada>> = {}) => { const ev: Evento[] = []; for (let i = 0; i < n; i++) { avanzar(p, new Map(p.jugadores.map((j) => [j.id, { ...QUIETO, giro: j.giro, ...e[j.id] }]))); ev.push(...p.eventos); } return ev; };
const armar = (n = 2, mundo = plano) => { const p = crearPartida(mundo, MODOS.choques, 5); for (let i = 0; i < n; i++) Object.assign(meter(p, 'j' + i, false, i), { protegido: 0 }); return p; };
const poner = (c: Carro, x: number, z: number, giro = -Math.PI / 2, v = 0) => Object.assign(c, { x, y: 0, z, giro, vx: -Math.sin(giro) * v, vy: 0, vz: -Math.cos(giro) * v, gv: 0, cabeceo: 0, ladea: 0, choco: 0, suelo: true, vida: tipoDe(c).vida });
const lejos = (p: Partida) => p.carros.forEach((c, i) => { poner(c, 100 + i * 8, 100); c.nace = { ...c.nace, x: 100 + i * 8, z: 100 }; });
const montar = (p: Partida, j: Jugador, c: Carro) => { Object.assign(j, { x: c.x, y: c.y, z: c.z + tipoDe(c).medio[0] + 0.8, vx: 0, vz: 0, teniaUsar: false }); correr(p, 1, { [j.id]: { usar: true } }); correr(p, 1); };

describe('manejar', () => {
	test('el pickup agarra velocidad, dobla, derrapa y frena', () => {
		const p = armar(1), [a] = p.jugadores, c = p.carros[0];
		lejos(p); poner(c, 0, 0); montar(p, a, c);
		expect([a.en, a.puesto, c.gente[0]]).toEqual([c.id, 0, a.id]);
		correr(p, 90, { [a.id]: { mz: 1 } });
		expect(Math.hypot(c.vx, c.vz)).toBeGreaterThan(15);
		correr(p, 60, { [a.id]: { mz: 1, agachar: true } });
		expect(Math.hypot(c.vx, c.vz)).toBeGreaterThan(20);
		// Media vuelta a fondo en menos de tres segundos.
		let suma = 0, t = 0;
		while (suma < Math.PI && t < 400) { const g = c.giro; correr(p, 1, { [a.id]: { mz: 1, mx: 1 } }); let d = g - c.giro; if (d < -3) d += Math.PI * 2; suma += Math.max(0, d); t++; }
		expect(t).toBeLessThan(180);
		// Con el freno de mano dobla más cerrado.
		const g = c.giro; correr(p, 45, { [a.id]: { mz: 1, mx: 1, saltar: true } });
		expect(Math.abs(Math.atan2(Math.sin(c.giro - g), Math.cos(c.giro - g)))).toBeGreaterThan(1.2);
		correr(p, 120, { [a.id]: {} });
		expect(Math.hypot(c.vx, c.vz)).toBeLessThan(1);
	});
	test('la rampa del medio lo hace volar y cae sano', () => {
		const p = armar(1, arena.mundo), [a] = p.jugadores, c = p.carros[0];
		p.carros.forEach((o) => { if (o !== c) o.vuelve = 99; });
		poner(c, -26, 0, -Math.PI / 2, 14); Object.assign(c, { gente: [a.id, 0, 0] }); Object.assign(a, { en: c.id, puesto: 0 });
		let alto = 0, aire = 0;
		for (let i = 0; i < 150; i++) { correr(p, 1, { [a.id]: { mz: 1 } }); alto = Math.max(alto, c.y); if (!c.suelo) aire++; }
		expect(alto).toBeGreaterThan(2.6);
		expect(aire).toBeGreaterThan(20);
		expect(c.x).toBeGreaterThan(5);
		expect(c.vida).toBeGreaterThan(tipoDe(c).vida * 0.7);
	});
	test('no atraviesa paredes ni se cuela por donde solo cabe gente', () => {
		const p = armar(1, arena.mundo), [a] = p.jugadores, z = new Azar(4);
		for (let q = 0; q < 24; q++) {
			const c = p.carros[q % 8];
			p.carros.forEach((o) => (o.vuelve = o === c ? 0 : 99));
			const n = arena.carros.nodos[z.entero(arena.carros.nodos.length)];
			poner(c, n.x, n.z, z.entre(-3, 3), 10); c.y = n.y; c.gente = c.gente.map((_, i) => (i ? 0 : a.id)); Object.assign(a, { vivo: true, en: c.id, puesto: 0, vida: 100 });
			let mx = 0;
			for (let i = 0; i < 300 && c.vuelve <= 0; i++) {
				if (i % 40 === 0) mx = z.entre(-1, 1);
				correr(p, 1, { [a.id]: { mz: i % 200 > 160 ? -1 : 1, mx, agachar: true } });
				expect(Number.isFinite(c.x + c.y + c.z + c.giro)).toBe(true);
				expect(Math.abs(c.x) < 50.2 && Math.abs(c.z) < 30.2 && c.y > -0.1 && c.y < 12).toBe(true);
				// El centro nunca queda dentro de un bloque.
				expect(p.mundo.ocupado(c.x, c.y + 0.7, c.z, 0.2, 0.4)).toBe(false);
			}
		}
	});
	test('las mismas entradas dan el mismo recorrido', () => {
		const uno = () => { const p = armar(2, arena.mundo), [a] = p.jugadores, c = p.carros[0]; c.gente[0] = a.id; Object.assign(a, { en: c.id, puesto: 0 }); for (let i = 0; i < 400; i++) correr(p, 1, { [a.id]: { mz: 1, mx: Math.sin(i / 30), saltar: i % 90 > 70 } }); return [c.x, c.y, c.z, c.giro, c.vida]; };
		expect(uno()).toEqual(uno());
	});
});

describe('pelear con carros', () => {
	test('atropellar duele según la rapidez, y a los tuyos solo los empuja', () => {
		const dar = (v: number, amigo = false) => {
			const p = armar(2), [a, b] = p.jugadores, c = p.carros[0];
			lejos(p); poner(c, -10, 0); montar(p, a, c); poner(c, -10, 0, -Math.PI / 2, v); c.gente[0] = a.id;
			Object.assign(b, { x: -5, y: 0, z: 0.2, vx: 0, vz: 0, vida: 100, equipo: amigo ? a.equipo : 1 - a.equipo });
			const ev = correr(p, 40, { [a.id]: { mz: v / 17 } });
			return { vida: b.vida, ev, movio: Math.hypot(b.x + 5, b.z) };
		};
		expect(dar(4).vida).toBe(100);
		const medio = dar(9.5).vida;
		expect(medio).toBeGreaterThan(20); expect(medio).toBeLessThan(80);
		const duro = dar(17);
		expect(duro.vida).toBe(0);
		expect(duro.ev.some((e) => e.tipo === 'baja' && e.arma === 'atropello')).toBe(true);
		const mio = dar(17, true);
		expect(mio.vida).toBe(100);
		expect(mio.movio).toBeGreaterThan(1);
	});
	test('a pie se le puede ganar a un carro', () => {
		// Bazuca: cuatro cohetes a un pickup con gente adentro.
		const p = armar(2), [a, b] = p.jugadores, c = p.carros[0];
		lejos(p); poner(c, 0, -14, 0); montar(p, a, c);
		Object.assign(b, { x: 0, y: 0, z: 0, arma: b.armas.indexOf('bazuca') });
		const ev: Evento[] = [];
		for (let i = 0; i < 60 * 9 && c.vuelve <= 0; i++) { Object.assign(b, { vida: 100 }); ev.push(...correr(p, 1, { [b.id]: { giro: 0, alza: -0.05, disparar: true } })); }
		expect(c.vuelve).toBeGreaterThan(0);
		expect(ev.some((e) => e.tipo === 'baja' && e.de === b.id && e.a === a.id)).toBe(true);
		expect(p.puntos[b.equipo]).toBe(1);
		// Y a los catorce segundos hay uno nuevo en su sitio.
		correr(p, 60 * 16);
		expect([c.vuelve, c.vida, c.x]).toEqual([0, tipoDe(c).vida, c.nace.x]);
	});
	test('chocar con la trompa conviene más que recibir por el costado', () => {
		const p = armar(2), [a, b] = p.jugadores, [c, d] = p.carros;
		lejos(p); poner(c, -12, 0); poner(d, 0, 0, 0); montar(p, a, c); montar(p, b, d);
		poner(c, -12, 0, -Math.PI / 2, 17); poner(d, 0, 0, 0); c.gente[0] = a.id; d.gente[0] = b.id;
		correr(p, 60, { [a.id]: { mz: 1 } });
		const pierde = tipoDe(c).vida - c.vida, recibe = tipoDe(d).vida - d.vida;
		expect(recibe).toBeGreaterThan(60);
		expect(pierde).toBeLessThan(recibe * 0.6);
	});
	test('en el tanque uno maneja y otro dispara, y con dos carga más rápido', () => {
		const tiros = (dos: boolean) => {
			const p = armar(3), [a, b, x] = p.jugadores, t = p.carros.find((c) => c.clase === 'tanque')!;
			b.equipo = a.equipo; x.equipo = 1 - a.equipo;
			lejos(p); poner(t, 0, 0, 0); montar(p, a, t);
			if (dos) { montar(p, b, t); expect([b.en, b.puesto]).toEqual([t.id, 1]); }
			Object.assign(x, { x: 0, y: 0, z: -30, vida: 100 });
			const ev = correr(p, 60 * 8, { [dos ? b.id : a.id]: { giro: 0, alza: -0.04, disparar: true } });
			expect(ev.some((e) => e.tipo === 'baja' && e.a === x.id && e.arma === 'canon' && e.de === (dos ? b.id : a.id))).toBe(true);
			return ev.filter((e) => e.tipo === 'cohete' && e.canon).length;
		};
		expect(tiros(true)).toBeGreaterThan(tiros(false));
	});
	test('en la paila se dispara con el arma propia, y ahí sí te pueden dar', () => {
		const p = armar(3), [a, b, x] = p.jugadores, c = p.carros[0];
		b.equipo = a.equipo; x.equipo = 1 - a.equipo;
		lejos(p); poner(c, 0, 0, 0); montar(p, a, c); montar(p, b, c);
		expect(b.puesto).toBe(1);
		Object.assign(x, { x: b.x, y: 0, z: -14, vida: 100, arma: 0, giro: Math.PI });
		b.arma = b.armas.indexOf('metralleta'); x.arma = x.armas.indexOf('metralleta');
		const alza = Math.atan2(1.2 - (b.y + 1.62), 14 + b.z);
		const ev = correr(p, 30, { [b.id]: { giro: 0, alza, disparar: true } });
		expect(ev.some((e) => e.tipo === 'golpe' && e.de === b.id && e.a === x.id)).toBe(true);
		Object.assign(x, { vivo: true, vida: 100, x: b.x, y: 0, z: -14 }); a.vida = b.vida = 100;
		const ev2 = correr(p, 30, { [x.id]: { giro: Math.PI, alza: Math.atan2(b.y + 1.55 - 1.62, 14 + b.z), disparar: true } });
		expect(ev2.some((e) => e.tipo === 'golpe' && e.a === b.id)).toBe(true);
		expect(ev2.some((e) => e.tipo === 'golpe' && e.a === a.id)).toBe(false);
	});
	test('la carrocería para las balas y no se puede uno parar adentro', () => {
		const p = armar(1), [a] = p.jugadores, c = p.carros[0];
		lejos(p); poner(c, 0, 0, 0.7);
		const g = contraCarro(c, 8, 0.8, 0, -1, 0, 0, 30)!;
		expect(g.d).toBeGreaterThan(5); expect(g.d).toBeLessThan(8); expect(g.nx).toBeGreaterThan(0);
		expect(contraCarro(c, 8, 3, 0, -1, 0, 0, 30)).toBeNull();
		Object.assign(a, { x: 4, y: 0, z: 0 });
		for (let i = 0; i < 90; i++) { correr(p, 1, { [a.id]: { mz: 1, giro: Math.PI / 2 } }); expect(hasta(c, a.x, 0.5, a.z)).toBeGreaterThan(0.3); }
	});
	test('un carro reventado o un pasajero que se va no dejan puestos trabados', () => {
		const p = armar(2), [a, b] = p.jugadores, c = p.carros[0];
		b.equipo = a.equipo;
		lejos(p); poner(c, 0, 0); montar(p, a, c); montar(p, b, c);
		p.jugadores = p.jugadores.filter((j) => j !== a);
		correr(p, 2);
		expect(c.gente[0]).toBe(0);
		// Quien queda se pasa al timón con el salto y se baja al lado, no adentro.
		correr(p, 1, { [b.id]: { saltar: true } });
		expect([b.puesto, c.gente[0], c.gente[1]]).toEqual([0, b.id, 0]);
		correr(p, 1, { [b.id]: { usar: true } });
		expect(b.en).toBe(0);
		expect(hasta(c, b.x, 0.9, b.z)).toBeGreaterThan(0.2);
	});
});

describe('La Chatarrera', () => {
	test('los carros nacen con espacio y todos llegan a todos lados; a los cuartos no', () => {
		const g = arena.carros, l = arena.mundo.datos.lugares.carros, s = g.alcanza(g.cercano(l[0].x, 0, l[0].z));
		expect(l.filter((q) => q.vende === 'tanque').length).toBe(2);
		for (const q of l) { expect(cabe(arena.mundo, q.x, q.y, q.z)).toBe(true); expect(s.has(g.cercano(q.x, q.y, q.z))).toBe(true); }
		expect(s.size / g.nodos.length).toBeGreaterThan(0.75);
		expect([...s].some((n) => Math.abs(g.nodos[n].x) > 37 && Math.abs(g.nodos[n].x) < 44 && Math.abs(g.nodos[n].z) < 6 && g.nodos[n].y < 2)).toBe(false);
	});
});

describe('carros en línea', () => {
	test('van y vuelven compactos', () => {
		const p = armar(1, arena.mundo), w = new Escribe();
		for (const c of p.carros) {
			poner(c, 12.34, -5.67, 1.2, 9); c.gente[0] = 7; c.pinta = 4; c.bocina = 3; c.derrapa = true; c.torre = -2;
			w.vaciar(); escribirCarro(w, c);
			expect(w.n).toBeLessThan(26);
			const q = leerCarro(new Lee(w.sacar()), (id) => p.carros.find((o) => o.id === id));
			expect([q.id, q.gente, q.pinta, q.bocina, q.derrapa, q.vuelve]).toEqual([c.id, c.gente, 4, 3, true, 0]);
			expect(Math.hypot(q.x - c.x, q.z - c.z, q.giro - c.giro)).toBeLessThan(0.02);
			if (c.clase === 'tanque') expect(Math.abs(q.torre - c.torre)).toBeLessThan(0.01);
		}
	});
	for (const [ida, brinco] of [[0, 0], [45, 15], [90, 40]]) test(`con ${ida} ms de ida el timón responde ya y no hay tirones`, () => {
		const z = new Azar(7), casa = new Casa({ salas: 4 }, () => Math.floor(z.n() * 4294967296)), red = new RedFalsa(casa, ida, brinco, new Azar(5));
		const a = new Linea(red.conectar, { nombre: 'Ana', aspecto: 0, modo: 'choques', crear: true }, () => arena.mundo, { empieza() {}, termina() {}, estado() {}, frase() {}, gente() {}, corrige() {} }, red.luego);
		let ini = -1, antes = { x: 0, z: 0 }, peor = 0, maneja = 0, responde = -1;
		for (let i = 0; i < 60 * 22; i++) {
			red.pasar(1000 / 60); casa.tic();
			if (a.estado !== 'jugando' || !a.yo) continue;
			const s = [...casa.salas.values()][0], yo = s.p.jugadores.find((j) => j.id === a.yo!.id)!, c = s.p.carros[0];
			// Nadie más en la arena: si algo se corrige, es culpa del adelanto.
			for (const j of s.p.jugadores) if (j.bot) { j.vivo = false; j.vuelve = 9; j.en = 0; }
			if (ini < 0 && i > 60) { ini = i; c.gente[0] = yo.id; Object.assign(yo, { en: c.id, puesto: 0, protegido: 0 }); }
			const e = { ...QUIETO, mz: 1, mx: Math.sin(i / 70) * 0.8, saltar: i % 300 > 270 };
			const mio = a.p.carros[0], era = mio.vx * mio.vx + mio.vz * mio.vz;
			a.tic(ini < 0 || !a.yo.en ? null : e);
			if (a.yo.en === c.id) {
				if (responde < 0 && mio.vx * mio.vx + mio.vz * mio.vz > era) responde = i;
				if (maneja++ > 5) { const v = Math.hypot(mio.vx, mio.vz) / 60; peor = Math.max(peor, Math.hypot(a.yo.x + a.desvio.x - antes.x, a.yo.z + a.desvio.z - antes.z) - v); }
				antes = { x: a.yo.x + a.desvio.x, z: a.yo.z + a.desvio.z };
			}
		}
		console.log('manejar en línea', ida, brinco, JSON.stringify(a.cuenta), 'brinco máximo', peor.toFixed(3), 'm');
		expect(maneja).toBeGreaterThan(900);
		expect(a.cuenta.correcciones).toBeLessThan(maneja * 0.05);
		expect(peor).toBeLessThan(0.35);
	});
	test('a los demás se les ve en su carro, en el mismo sitio que en el servidor', () => {
		const z = new Azar(9), casa = new Casa({ salas: 4 }, () => Math.floor(z.n() * 4294967296)), red = new RedFalsa(casa, 40, 10, new Azar(6)), fuera: number[] = [];
		const a = new Linea(red.conectar, { nombre: 'Ana', aspecto: 0, modo: 'choques', crear: true }, () => arena.mundo, { empieza() {}, termina() {}, estado() {}, frase() {}, gente() {}, corrige() {} }, red.luego);
		const pasado: { t: number; c: Map<number, [number, number]> }[] = [];
		let montados = 0;
		for (let i = 0; i < 60 * 40; i++) {
			red.pasar(1000 / 60); casa.tic();
			const s = [...casa.salas.values()][0];
			if (!s) continue;
			pasado.push({ t: s.p.t, c: new Map(s.p.carros.filter((c) => c.vuelve <= 0).map((c) => [c.id, [c.x, c.z]])) });
			if (a.estado !== 'jugando' || !a.yo) continue;
			a.tic({ ...QUIETO });
			if (i < 200) continue;
			for (const j of a.p.jugadores) if (j.en && j !== a.yo) montados++;
			const q = pasado.find((o) => o.t >= a.visto);
			if (q) for (const c of a.p.carros) { const r = q.c.get(c.id); if (r && c.vuelve <= 0) fuera.push(Math.hypot(r[0] - c.x, r[1] - c.z)); }
		}
		fuera.sort((x, y) => x - y);
		expect(montados).toBeGreaterThan(300);
		expect(fuera[Math.floor(fuera.length * 0.98)]).toBeLessThan(0.6);
	});
});
