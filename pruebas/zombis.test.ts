import { describe, expect, test } from 'bun:test';
import { Bot, NIVELES } from '../src/nucleo/bot';
import { Caminos } from '../src/nucleo/caminos';
import { Manada } from '../src/nucleo/manada';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS, mapasDe } from '../src/nucleo/mapas';
import { avanzar, contraCuerpo, crearPartida, meter, QUIETO, type Entrada, type Jugador, type Partida } from '../src/nucleo/partida';
import { MODOS } from '../src/nucleo/reglas';
import { cuantos, enPie, gente, puestoCerca, TUMBADO, VENTAS, vidaDe, VIVOS } from '../src/nucleo/zombis';

const hechos = new Map<string, Caminos>(), caminos = (id: string) => { let c = hechos.get(id); if (!c) hechos.set(id, (c = new Caminos(new Mundo(MAPAS[id]())))); return c; };
const armar = (n = 1, id = 'patio') => { const p = crearPartida(caminos(id).mundo, MODOS.zombis, 5); for (let i = 0; i < n; i++) Object.assign(meter(p, 'j' + i, false, i), { protegido: 0 }); return { p, m: new Manada(), c: caminos(id) }; };
const pasar = (p: Partida, tics: number, e: (j: Jugador) => Partial<Entrada> = () => ({}), cada?: () => void) => { for (let i = 0; i < tics && !p.fin; i++) { avanzar(p, new Map(gente(p).map((j) => [j.id, { ...QUIETO, giro: j.giro, ...e(j) }]))); cada?.(); } };
const parar = (p: Partida) => { p.horda!.descanso = 1e9; };

describe('zombis', () => {
	for (const id of mapasDe('zombis')) test(`en ${id} la horda llega a donde esté la gente y la partida se acaba`, () => {
		for (const n of [1, 4]) {
			const c = caminos(id), p = crearPartida(c.mundo, MODOS.zombis, 11 + n), m = new Manada(), bots = Array.from({ length: n }, (_, i) => new Bot(meter(p, 'b' + i, true, i).id, NIVELES.normal, 7 + i));
			let tope = 0;
			while (!p.fin && p.t < 60 * 1500) { const e = new Map<number, Entrada | Entrada[]>(bots.map((b) => [b.id, b.decidir(p, c)])); m.decidir(p, c, e); avanzar(p, e); tope = Math.max(tope, p.jugadores.filter((j) => j.zombi && j.vivo).length); }
			console.log(id, n, 'oleada', p.horda!.oleada, Math.round(p.t / 60) + ' s', gente(p).map((j) => j.bajas).join(' '));
			expect(p.fin).toBe(true);
			expect(p.horda!.oleada).toBeGreaterThan(2);
			expect(tope).toBeLessThanOrEqual(VIVOS);
		}
	}, 60000);

	test('los puestos de cada mapa se alcanzan y venden todo', () => {
		for (const id of mapasDe('zombis')) {
			const c = caminos(id), l = c.mundo.datos.lugares.puestos!, a = c.mundo.datos.aparecer[0], s = c.alcanza(c.cercano(a.x, a.y, a.z));
			expect(new Set(l.map((q) => q.vende)).size).toBe(8);
			for (const q of l) {
				expect(q.vende! in VENTAS).toBe(true);
				expect(c.mundo.ocupado(q.x, q.y + 0.02, q.z, 0.5, 1.8)).toBe(false);
				expect(Math.abs(c.mundo.piso(q.x, q.y + 0.3, q.z) - q.y)).toBeLessThan(0.05);
				const n = c.cercano(q.x, q.y, q.z);
				expect(s.has(n) && Math.abs(c.nodos[n].y - q.y) < 0.3).toBe(true);
			}
		}
	});

	test('cada oleada trae más, y más duros, y más si hay más gente', () => {
		expect(cuantos(4, 1)).toBeGreaterThan(cuantos(3, 1));
		expect(cuantos(3, 4)).toBeGreaterThan(cuantos(3, 1) * 1.8);
		for (let o = 1; o < 40; o++) expect(vidaDe(o + 1)).toBeGreaterThan(vidaDe(o));
	});

	test('un golpe que mataría te tumba, y un compañero te levanta', () => {
		const { p } = armar(2), [a, b] = gente(p);
		parar(p);
		const z = p.jugadores.find((j) => j.zombi)!;
		Object.assign(a, { x: 0, y: 0, z: 8, vida: 5 }); Object.assign(b, { x: 20, y: 0, z: -4 });
		Object.assign(z, { vivo: true, vida: 50, vidaMax: 50, x: 0, y: 0, z: 9, giro: 0, golpea: 0.02, saca: 0 });
		pasar(p, 3);
		expect(a.vivo && a.derribo > 0).toBe(true);
		z.vivo = false;
		pasar(p, 60);
		expect(a.ayuda).toBe(0);
		Object.assign(b, { x: 1, y: 0, z: 8 });
		pasar(p, Math.ceil(TUMBADO.levanta * 60) + 2);
		expect(enPie(a)).toBe(true);
		expect(b.puntos).toBe(600);
	});

	test('solo te levantas una vez; a la segunda se acaba', () => {
		const { p } = armar(1), [a] = gente(p);
		parar(p);
		const golpe = () => { const z = p.jugadores.find((j) => j.zombi)!; Object.assign(a, { vida: 5, protegido: 0, x: 0, y: 0, z: 8, vx: 0, vz: 0 }); Object.assign(z, { vivo: true, vida: 50, vidaMax: 50, x: 0, y: 0, z: 9, giro: 0, golpea: 0.02, saca: 0 }); pasar(p, 3); z.vivo = false; };
		golpe();
		expect(p.fin).toBe(false);
		pasar(p, TUMBADO.solo * 60 + 5);
		expect(enPie(a)).toBe(true);
		golpe();
		expect(p.fin).toBe(true);
	});

	test('comprar cobra, da el arma y no deja comprar sin puntos', () => {
		const { p } = armar(1), [a] = gente(p), s = p.mundo.datos.lugares.puestos!.find((q) => q.vende === 'escopeta')!;
		parar(p);
		Object.assign(a, { x: s.x, y: s.y, z: s.z, puntos: 650 });
		expect(puestoCerca(p, a)?.vende).toBe('escopeta');
		pasar(p, 2, () => ({ usar: true }));
		expect(a.armas).toEqual(['pistola']);
		a.puntos = 1000;
		pasar(p, 1);
		pasar(p, 20, () => ({ usar: true }));
		expect(a.armas).toEqual(['pistola', 'escopeta']);
		expect(a.puntos).toBe(300);
	});

	test('el jefe sale en la quinta y es más grande para los tiros', () => {
		const { p, m, c } = armar(1), [a] = gente(p);
		p.horda!.oleada = 4;
		p.horda!.descanso = 0.05;
		let jefe: Jugador | undefined;
		for (let i = 0; i < 400 && !jefe; i++) { a.protegido = 9; const e = new Map<number, Entrada | Entrada[]>(); m.decidir(p, c, e); avanzar(p, e); jefe = p.jugadores.find((j) => j.zombi === 4 && j.vivo); }
		expect(jefe).toBeDefined();
		const o = { x: 0, y: 0, z: -10, alto: 1.8 };
		expect(contraCuerpo(o, 0, 2.6, 0, 0, 0, -1, 50, 1)).toBeNull();
		expect(contraCuerpo(o, 0, 2.6, 0, 0, 0, -1, 50, jefe!.talla)).not.toBeNull();
	});

	test('nadie atraviesa una pared aunque lo aprieten entre muchos', () => {
		const { p, m, c } = armar(1), [a] = gente(p), [x0, z0, x1, z1] = p.mundo.datos.limites;
		p.horda!.oleada = 8; p.horda!.descanso = 0.05;
		for (let i = 0; i < 60 * 60; i++) {
			Object.assign(a, { vida: 100, derribo: 0 });
			const e = new Map<number, Entrada | Entrada[]>([[a.id, { ...QUIETO, mx: Math.sin(i / 50), mz: 1, giro: Math.sin(i / 300) * 3, saltar: i % 40 === 0 }]]);
			m.decidir(p, c, e);
			avanzar(p, e);
			for (const j of p.jugadores) if (j.vivo) expect(j.x > x0 - 0.1 && j.x < x1 + 0.1 && j.z > z0 - 0.1 && j.z < z1 + 13).toBe(true);
		}
	}, 30000);
});
