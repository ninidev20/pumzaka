import { describe, expect, test } from 'bun:test';
import { RedFalsa } from '../herramientas/red-falsa';
import { Casa } from '../servidor/casa';
import { Azar } from '../src/nucleo/azar';
import { Bot, NIVELES } from '../src/nucleo/bot';
import { Caminos } from '../src/nucleo/caminos';
import { tipoDe, type Carro, type ClaseCarro } from '../src/nucleo/carros';
import { FIJA, mochila } from '../src/nucleo/datos';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS } from '../src/nucleo/mapas';
import { avanzar, crearPartida, meter, QUIETO, type Entrada, type Evento, type Jugador, type Partida } from '../src/nucleo/partida';
import { MODOS } from '../src/nucleo/reglas';
import { AFUERA, TECHO } from '../src/nucleo/vuelo';
import { TOMA } from '../src/nucleo/zonas';
import { ADORNOS } from '../src/motor/adornos';
import { Linea } from '../src/red/linea';

const isla = new Caminos(new Mundo(MAPAS.isla()));
const correr = (p: Partida, n: number, e: Record<number, Partial<Entrada>> = {}) => { const ev: Evento[] = []; for (let i = 0; i < n; i++) { avanzar(p, new Map(p.jugadores.map((j) => [j.id, { ...QUIETO, giro: j.giro, ...e[j.id] }]))); ev.push(...p.eventos); } return ev; };
const armar = (n = 2) => { const p = crearPartida(isla.mundo, MODOS.territorios, 5); for (let i = 0; i < n; i++) Object.assign(meter(p, 'j' + i, false, i), { protegido: 0 }); return p; };
const nave = (p: Partida, j: Jugador, clase: ClaseCarro): Carro => { const c = p.carros.find((q) => q.clase === clase && !q.gente[0])!; c.gente[0] = j.id; Object.assign(j, { en: c.id, puesto: 0, giro: c.giro }); return c; };
const sinNaves = (p: Partida, lado: number) => { p.carros = p.carros.filter((c) => !tipoDe(c).vuela || Math.sign(c.nace.x) !== lado); };

describe('Isla Pumzaka', () => {
	test('es pareja: cada cosa tiene su gemela del otro lado', () => {
		const d = isla.mundo.datos, gemela = (x: number, z: number, l: { x: number; z: number }[]) => l.some((q) => Math.hypot(q.x + x, q.z + z) < 0.1);
		expect(d.lugares.zonas.length).toBe(5);
		for (const q of [...d.lugares.zonas, ...d.lugares.carros, ...d.aparecer]) expect(gemela(q.x, q.z, [...d.lugares.zonas, ...d.lugares.carros, ...d.aparecer])).toBe(true);
	});
	test('a pie se llega a las cinco zonas y a todas las salidas; en carro, también a las zonas', () => {
		const d = isla.mundo.datos, s = isla.alcanza(isla.cercano(-90, 0, 30)), g = isla.carros, w = g.alcanza(g.cercano(d.lugares.carros[0].x, 0, d.lugares.carros[0].z));
		for (const q of d.lugares.zonas) expect([...s].filter((n) => Math.hypot(isla.nodos[n].x - q.x, isla.nodos[n].z - q.z) < 8).length).toBeGreaterThan(12);
		for (const q of [...d.aparecer, ...d.lugares.carros]) { const n = isla.cercano(q.x, q.y, q.z); expect(s.has(n)).toBe(true); }
		const r = d.lugares.zonas.filter((q) => [...w].some((n) => Math.hypot(g.nodos[n].x - q.x, g.nodos[n].z - q.z) < 11));
		expect(r.length).toBe(5);
	});
	test('los adornos vienen por pedazos chicos que se arman sin trabar un cuadro', () => {
		const l = ADORNOS.isla.pedazos!(isla.mundo.datos);
		l.slice(0, 6).forEach((q) => q.arma());
		let total = 0;
		for (const q of l) { const t = performance.now(), f = q.arma(); expect(performance.now() - t).toBeLessThan(25); expect(f.v.length / 12).toBeLessThan(65536); total += f.i.length / 3; }
		expect(total).toBeLessThan(80000);
		// Alrededor de quien juega se ve apenas una parte.
		expect(l.length).toBeGreaterThan(20);
	});
});

describe('volar', () => {
	test('el helicóptero sube, avanza hacia donde miras, se queda quieto al soltar y aterriza sano', () => {
		const p = armar(1), [a] = p.jugadores, c = nave(p, a, 'heli'), y0 = c.y;
		correr(p, 240, { [a.id]: { saltar: true } });
		expect(c.y - y0).toBeGreaterThan(12);
		const x = c.x, z = c.z, s = Math.sign(-c.x), giro = s > 0 ? -Math.PI / 2 : Math.PI / 2;
		correr(p, 180, { [a.id]: { mz: 1, giro } });
		expect((c.x - x) * s).toBeGreaterThan(20);
		expect(Math.abs(c.z - z)).toBeLessThan(14);
		correr(p, 240, { [a.id]: { giro } });
		expect(Math.hypot(c.vx, c.vz)).toBeLessThan(0.6);
		const alto = c.y; correr(p, 120, { [a.id]: { giro } });
		expect(Math.abs(c.y - alto)).toBeLessThan(0.2);
		for (let i = 0; i < 600 && !c.suelo; i++) correr(p, 1, { [a.id]: { giro, agachar: true } });
		expect([c.suelo, c.vida]).toEqual([true, tipoDe(c).vida]);
	});
	test('la avioneta despega sola con el motor, aunque mires derecho', () => {
		const p = armar(1), [a] = p.jugadores, c = nave(p, a, 'avion'), giro = c.giro;
		correr(p, 60 * 6, { [a.id]: { mz: 1, giro, alza: 0 } });
		expect(c.suelo).toBe(false);
		expect(c.y).toBeGreaterThan(4);
		expect(c.vuelve).toBe(0);
	});
	test('nadie se mete en un bloque, pasa el techo ni se va de la isla', () => {
		for (const clase of ['heli', 'avion'] as const) for (let q = 0; q < 6; q++) {
			const p = armar(1), [a] = p.jugadores, c = nave(p, a, clase), z = new Azar(40 + q), [x0, z0, x1, z1] = isla.mundo.datos.limites;
			Object.assign(c, { x: z.entre(-60, 60), y: 24, z: z.entre(-50, 50), suelo: false, vx: 5, turbo: 1 });
			let e: Partial<Entrada> = {};
			for (let i = 0; i < 60 * 14 && c.vuelve <= 0; i++) {
				if (i % 50 === 0) e = { mz: z.entre(-0.4, 1), mx: z.entre(-1, 1), giro: z.entre(-3, 3), alza: z.entre(-0.9, 0.7), saltar: z.n() < 0.4, agachar: z.n() < 0.3 };
				a.protegido = 9; c.vida = tipoDe(c).vida;
				correr(p, 1, { [a.id]: e });
				if (c.vuelve > 0) break;
				expect(Number.isFinite(c.x + c.y + c.z + c.giro + c.cabeceo)).toBe(true);
				expect(c.y).toBeLessThanOrEqual(TECHO); expect(c.y).toBeGreaterThan(-8.5);
				expect(c.x > x0 - AFUERA - 30 && c.x < x1 + AFUERA + 30 && c.z > z0 - AFUERA - 30 && c.z < z1 + AFUERA + 30).toBe(true);
				// Los muros invisibles de la orilla son para la gente: las naves pasan por encima.
				expect(p.mundo.cerca(c.x, c.z, c.x, c.z).some((b) => b.mat !== 'invisible' && !b.rampa && c.x > b.x0 && c.x < b.x1 && c.z > b.z0 && c.z < b.z1 && c.y + 0.9 > b.y0 && c.y + 0.9 < b.y1)).toBe(false);
			}
		}
	});
	test('las mismas entradas dan el mismo vuelo', () => {
		const uno = () => { const p = armar(1), [a] = p.jugadores, c = nave(p, a, 'avion'), h = p.carros.find((q) => q.clase === 'heli')!; for (let i = 0; i < 700; i++) correr(p, 1, { [a.id]: { mz: 1, giro: c.giro + Math.sin(i / 60), alza: 0.2 * Math.cos(i / 90) } }); return [c.x, c.y, c.z, c.giro, c.vida, h.x]; };
		expect(uno()).toEqual(uno());
	});
	test('si te tiras, abres el paraguas y caes sano; si no lo abres, también caes, pero rápido', () => {
		const caer = (abre: boolean) => { const p = armar(1), [a] = p.jugadores; Object.assign(a, { x: 30, y: 40, z: 60, vx: 0, vy: 0, vz: 0, suelo: false }); let n = 0, v = 0; while (!a.suelo && n < 1200) { correr(p, 1, { [a.id]: { saltar: abre && n > 5 } }); v = Math.min(v, a.vy); n++; } return { n, v, vida: a.vida, vivo: a.vivo }; };
		const con = caer(true), sin = caer(false);
		expect([con.vivo, con.vida]).toEqual([true, 100]);
		expect(con.n).toBeGreaterThan(sin.n * 1.8);
		expect(con.v).toBeGreaterThan(-14);
	});
});

test('quien salta fuera de la isla regresa con el viento', () => {
	const p = armar(1), [a] = p.jugadores;
	Object.assign(a, { x: -140, y: 34, z: 95, vx: -6, vy: 0, vz: 4, suelo: false });
	correr(p, 60 * 9, { [a.id]: { saltar: true } });
	expect([a.vivo, a.x > -120, a.z < 84, a.muertes]).toEqual([true, true, true, 0]);
	const x = a.x; correr(p, 60, { [a.id]: { mx: 1, giro: 0 } });
	expect(a.x - x).toBeGreaterThan(3);
});

describe('bajar naves desde el piso', () => {
	const duelo = (tapa: boolean) => {
		const p = armar(2), [a, b] = p.jugadores, c = nave(p, a, 'heli');
		b.equipo = 1 - a.equipo;
		Object.assign(c, { x: 0, y: 26, z: 30, suelo: false, turbo: 1, vx: 0, vz: 0 });
		Object.assign(b, { x: 0, y: isla.mundo.piso(0, 30, 74), z: 74, arma: b.armas.indexOf('bazuca'), vivo: true });
		const ev: Evento[] = [];
		for (let i = 0; i < 60 * 14 && c.vuelve <= 0; i++) {
			// Va de lado todo el tiempo: sin fijar, casi nada le daría.
			const X = c.x - b.x, Y = c.y + 1.2 - b.y - 1.62, Z = c.z - b.z;
			b.vida = 100;
			ev.push(...correr(p, 1, { [a.id]: { mx: i % 240 < 120 ? 1 : -1, giro: Math.PI }, [b.id]: { giro: Math.atan2(-X, -Z), alza: Math.atan2(Y, Math.hypot(X, Z)), disparar: tapa ? i % 40 === 0 : b.fijando >= FIJA.tarda } }));
		}
		return { ev, c, a, b, p };
	};
	test('con la bazuca se fija una nave y el cohete la sigue', () => {
		const { ev, c, b } = duelo(false), t = ev.filter((e) => e.tipo === 'cohete' && e.de === b.id);
		expect(t.length).toBeGreaterThan(0);
		expect(t.every((e) => e.tipo === 'cohete' && e.sigue)).toBe(true);
		expect(c.vuelve).toBeGreaterThan(0);
	});
	test('a las propias, a las vacías y a las que están en el piso no se les fija', () => {
		const p = armar(2), [a, b] = p.jugadores, c = nave(p, a, 'heli');
		const mira = () => { const X = c.x - b.x, Y = c.y + 1.2 - b.y - 1.62, Z = c.z - b.z; correr(p, 60, { [b.id]: { giro: Math.atan2(-X, -Z), alza: Math.atan2(Y, Math.hypot(X, Z)) }, [a.id]: {} }); return b.fijando; };
		b.equipo = a.equipo; Object.assign(c, { x: 0, y: 26, z: 30, suelo: false, turbo: 1 }); Object.assign(b, { x: 0, y: isla.mundo.piso(0, 30, 74), z: 74, arma: b.armas.indexOf('bazuca') });
		expect(mira()).toBe(0);
		b.equipo = 1 - a.equipo;
		expect(mira()).toBeGreaterThan(0.5);
		b.arma = b.armas.findIndex((q) => q !== 'bazuca');
		expect(mira()).toBe(0);
	});
	test('estrellarse solo no es una baja para nadie: sales por el aire', () => {
		const p = armar(1), [a] = p.jugadores, c = nave(p, a, 'avion');
		Object.assign(c, { x: 30, y: 30, z: 60, suelo: false, turbo: 1, vy: -30, cabeceo: -0.95, vida: 1 });
		const ev = correr(p, 200, { [a.id]: { mz: 1, alza: -1.2 } });
		expect(c.vuelve).toBeGreaterThan(0);
		expect([a.vivo, a.en]).toEqual([true, 0]);
		expect(ev.some((e) => e.tipo === 'baja')).toBe(false);
	});
});

describe('zonas', () => {
	test('se toma parándose adentro, da puntos y volando no cuenta', () => {
		const p = armar(1), [a] = p.jugadores, q = p.zonas[0], y = isla.mundo.piso(q.x, q.y + 1, q.z);
		Object.assign(a, { x: q.x, y, z: q.z });
		const ev = correr(p, 60 * TOMA + 5);
		expect([q.dueno, a.tomas]).toEqual([a.equipo, 1]);
		expect(ev.some((e) => e.tipo === 'zona' && e.n === 0 && e.equipo === a.equipo)).toBe(true);
		const antes = p.puntos[a.equipo]; correr(p, 600);
		expect(p.puntos[a.equipo] - antes).toBe(10);
		const v = armar(1), [b] = v.jugadores, c = nave(v, b, 'heli'), r = v.zonas[0];
		for (let i = 0; i < 60 * TOMA + 60; i++) { Object.assign(c, { x: r.x, y: r.y + 5, z: r.z, vx: 0, vy: 0, vz: 0, turbo: 1, suelo: false }); correr(v, 1); }
		expect(r.dueno).toBe(-1);
	});
	test('con gente de los dos lados no se mueve, y más compañeros la toman más rápido', () => {
		const tarda = (n: number) => { const p = armar(n), q = p.zonas[0]; p.jugadores.forEach((j, i) => Object.assign(j, { equipo: 0, x: q.x + i, y: isla.mundo.piso(q.x + i, q.y + 1, q.z), z: q.z })); let t = 0; while (q.dueno < 0 && t < 900) { correr(p, 1); t++; } return t; };
		expect(tarda(3)).toBeLessThan(tarda(1) * 0.6);
		const p = armar(2), [a, b] = p.jugadores, q = p.zonas[0]; b.equipo = 1 - a.equipo;
		for (const j of [a, b]) Object.assign(j, { x: q.x, y: isla.mundo.piso(q.x, q.y + 1, q.z), z: q.z, arma: 0 });
		correr(p, 600);
		expect([q.dueno, q.va]).toEqual([-1, 0]);
	});
	test('sales donde pediste si la zona es tuya, y si no, en tu base', () => {
		const p = armar(2), [a, b] = p.jugadores, q = p.zonas[3];
		b.equipo = 1 - a.equipo;
		const sale = (pide: number, dueno: number) => { Object.assign(q, { dueno, va: dueno ? 1 : -1 }); Object.assign(a, { pide, vivo: false, vuelve: 0.05, vida: 0 }); correr(p, 8); expect(a.vivo).toBe(true); return Math.hypot(a.x - q.x, a.z - q.z); };
		for (let i = 0; i < 12; i++) expect(sale(4, a.equipo)).toBeLessThan(q.r * 1.6);
		expect(sale(4, b.equipo)).toBeGreaterThan(q.r * 2);
		const base = isla.mundo.datos.aparecer.filter((s) => s.equipo === a.equipo);
		sale(0, a.equipo);
		expect(Math.min(...base.map((s) => Math.hypot(s.x - a.x, s.z - a.z)))).toBeLessThan(1.5);
	});
	test('se puede ganar sin subirse a una aeronave', () => {
		// El equipo sin naves gana al menos una de estas partidas contra bots que sí vuelan.
		let gana = 0;
		for (const [s, lado] of [[1, -1], [3, -1], [2, 1]]) {
			const p = crearPartida(isla.mundo, { ...MODOS.territorios, meta: 450 }, s), z = p.azar;
			sinNaves(p, lado);
			const bots = Array.from({ length: 24 }, (_, i) => new Bot(meter(p, 'b' + i, true, i % 16, mochila([z.de(['metralleta', 'rifle', 'escopeta'] as const), z.de(['sniper', 'bazuca'] as const), 'pistola'], 'bazuca')).id, NIVELES.normal, 5 + i + s * 9));
			while (!p.fin && p.t < 60 * 800) avanzar(p, new Map(bots.map((b) => [b.id, b.decidir(p, isla)])));
			expect(p.fin).toBe(true);
			if (p.puntos[lado < 0 ? 0 : 1] > p.puntos[lado < 0 ? 1 : 0]) gana++;
		}
		expect(gana).toBeGreaterThan(0);
	}, 30000);
});

describe('territorios en línea', () => {
	for (const [clase, ida, brinco] of [['heli', 0, 0], ['heli', 45, 15], ['heli', 90, 40], ['avion', 45, 15], ['avion', 90, 40]] as const) test(`${clase} con ${ida} ms de ida: responde ya y sin tirones`, () => {
		const z = new Azar(7), casa = new Casa({ salas: 4 }, () => Math.floor(z.n() * 4294967296)), red = new RedFalsa(casa, ida, brinco, 5);
		const a = new Linea(red.conectar, { nombre: 'Ana', aspecto: 0, modo: 'territorios', crear: true }, () => isla.mundo, { empieza() {}, termina() {}, estado() {}, frase() {}, gente() {}, corrige() {} }, red.luego);
		let ini = -1, antes: number[] | null = null, peor = 0, vuela = 0, id = 0;
		for (let i = 0; i < 60 * 18; i++) {
			red.pasar(1000 / 60); casa.tic();
			if (a.estado !== 'jugando' || !a.yo) continue;
			const s = [...casa.salas.values()][0], yo = s.p.jugadores.find((j) => j.id === a.yo!.id)!, c = s.p.carros.find((q) => q.clase === clase && Math.sign(q.nace.x) === (yo.equipo ? 1 : -1))!;
			for (const j of s.p.jugadores) if (j.bot) { j.vivo = false; j.vuelve = 9; j.en = 0; }
			if (ini < 0 && i > 60) { ini = i; id = c.id; c.gente.fill(0); c.gente[0] = yo.id; Object.assign(yo, { en: c.id, puesto: 0, protegido: 0 }); }
			const mio = a.p.carros.find((q) => q.id === id);
			a.tic(ini < 0 || !a.yo.en ? null : { ...QUIETO, mz: 1, mx: Math.sin(i / 70) * 0.5, giro: c.nace.giro! + Math.sin(i / 90) * 0.9, alza: 0.12, saltar: i % 240 < 150 });
			if (a.yo.en === id && mio) {
				vuela++;
				const q = [mio.x + a.desvio.x, mio.y + a.desvio.y, mio.z + a.desvio.z];
				if (antes && vuela > 6) peor = Math.max(peor, Math.hypot(q[0] - antes[0], q[1] - antes[1], q[2] - antes[2]) - Math.hypot(mio.vx, mio.vy, mio.vz) / 60);
				antes = q;
			}
		}
		console.log(clase, ida, brinco, JSON.stringify(a.cuenta), 'brinco máximo', peor.toFixed(3), 'm');
		expect(vuela).toBeGreaterThan(700);
		expect(a.cuenta.correcciones).toBeLessThan(vuela * 0.06);
		expect(peor).toBeLessThan(0.45);
	});
	test('las zonas, los puntos y dónde quieres salir viajan bien', () => {
		const z = new Azar(3), casa = new Casa({ salas: 4 }, () => Math.floor(z.n() * 4294967296)), red = new RedFalsa(casa, 40, 10, 6);
		const a = new Linea(red.conectar, { nombre: 'Ana', aspecto: 0, modo: 'territorios', crear: true }, () => isla.mundo, { empieza() {}, termina() {}, estado() {}, frase() {}, gente() {}, corrige() {} }, red.luego);
		let vistas = 0;
		for (let i = 0; i < 60 * 60; i++) {
			red.pasar(1000 / 60); casa.tic();
			if (a.estado !== 'jugando') continue;
			a.tic({ ...QUIETO });
			if (i === 300) a.nace(3);
			vistas += a.p.eventos.filter((e) => e.tipo === 'zona').length;
		}
		const s = [...casa.salas.values()][0], yo = s.p.jugadores.find((j) => j.id === a.yo!.id)!;
		expect(a.p.jugadores.length).toBe(24);
		expect(yo.pide).toBe(3);
		expect(vistas).toBeGreaterThan(1);
		expect(a.p.zonas.map((q) => q.dueno)).toEqual(s.p.zonas.map((q) => q.dueno));
		console.log('datos por segundo de cada persona, 24 en la isla:', (a.cuenta.llega / 60 / 1024).toFixed(1), 'KB');
		expect(a.cuenta.llega / 60).toBeLessThan(26000);
	});
});
