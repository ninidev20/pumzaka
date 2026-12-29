import { describe, expect, test } from 'bun:test';
import { RedFalsa } from '../herramientas/red-falsa';
import { Casa } from '../servidor/casa';
import { espray, lamina, PINTADO, TELAS } from '../src/arte/pintas';
import { ASPECTOS, PERSONAJES } from '../src/juego/aspectos';
import { Azar } from '../src/nucleo/azar';
import { Bot, NIVELES } from '../src/nucleo/bot';
import { Caminos } from '../src/nucleo/caminos';
import { ARMAS, CUERPO } from '../src/nucleo/datos';
import { BAILES, DE_PAGA, dondePintar, EFECTOS, ESPRAIS, ESPRAY, esGente, G, gala, galaDeBot, GENTE, mudas, PINTAS, pintaDe, SENCILLA, TIPOS } from '../src/nucleo/galas';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS } from '../src/nucleo/mapas';
import { avanzar, crearPartida, meter, TODOS } from '../src/nucleo/partida';
import { Linea, type Avisos } from '../src/red/linea';

describe('lo que se lleva puesto', () => {
	test('lo que venga de afuera se convierte en algo que existe', () => {
		expect(gala(undefined)).toEqual(SENCILLA);
		expect(gala('hola')).toEqual(SENCILLA);
		expect(gala([1, -1, 99, 1.5, '3', null, 2, 4, 7, 8, 9, 9])).toEqual([1, 0, 0, 0, 0, 0, 2, 4, 7, 8, 0]);
		expect(SENCILLA.length).toBe(TIPOS.length + 5);
		expect(TIPOS).toEqual(Object.keys(ARMAS) as typeof TIPOS);
	});
	test('los bots se visten siempre igual y con cosas que existen', () => {
		const usadas = new Set<number>();
		for (let i = 0; i < 64; i++) { const g = galaDeBot(i); expect(gala(g)).toEqual(g); expect(galaDeBot(i)).toEqual(g); for (const t of TIPOS) usadas.add(pintaDe(g, t)); }
		expect(usadas.size).toBe(DE_PAGA); expect(Math.max(...usadas)).toBeLessThan(DE_PAGA);
	});
	test('cada personaje tiene cinco mudas con su misma cabeza', () => {
		expect(PERSONAJES.length * 5).toBe(GENTE.length);
		PERSONAJES.forEach((_, i) => { for (const a of mudas(i)) { expect(esGente(a)).toBe(true); expect(ASPECTOS[a].cabeza).toBe(i); expect(TELAS[ASPECTOS[a].tela ?? 0]).toBeDefined(); } });
		for (const a of [8, 9, 10, 11, 24, -1, 1.5, '0', null]) expect(esGente(a)).toBe(false);
	});
	test('cada nombre tiene su dibujo, en potencias de dos y con pocos colores', () => {
		expect(PINTADO.length).toBe(PINTAS.length);
		const colores = (d: ArrayLike<number>) => { const s = new Set<number>(); for (let i = 0; i < d.length; i += 4) if (d[i + 3]) s.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); return s.size; };
		for (const p of PINTADO) { const l = p.pinta(); expect([l.w, l.h]).toEqual([128, 64]); expect(colores(l.d)).toBeLessThanOrEqual(16); }
		for (const t of TELAS) { const l = t(); expect([l.w & (l.w - 1), l.h & (l.h - 1)]).toEqual([0, 0]); }
		const vistos = new Set<string>();
		ESPRAIS.forEach((_, i) => { const e = espray(i); expect([e.w, e.h]).toEqual([32, 32]); vistos.add(String(e.d)); });
		expect(vistos.size).toBe(ESPRAIS.length);
		const l = lamina(); expect([l.w, l.h]).toEqual([128, 128]);
		expect(BAILES.length).toBeGreaterThan(1); expect(EFECTOS.length).toBeGreaterThan(1);
	});
	test('la ropa no cambia ni un tiro: la misma partida sale igual vestida que sencilla', () => {
		const m = new Mundo(MAPAS.patio()), c = new Caminos(m);
		const juega = (vestir: boolean) => {
			const p = crearPartida(m, TODOS, 9), bots = [0, 1, 2, 3, 4, 5].map((i) => { const j = meter(p, 'b' + i, true, vestir ? GENTE[i + 6] : 0); if (vestir) j.gala = galaDeBot(i + 3); return new Bot(j.id, NIVELES.normal, 50 + i); });
			for (let i = 0; i < 60 * 60 && !p.fin; i++) avanzar(p, new Map(bots.map((b) => [b.id, b.decidir(p, c)])));
			return p.jugadores.map((j) => [j.x, j.y, j.z, j.vida, j.bajas, j.muertes, j.tiros]);
		};
		expect(juega(true)).toEqual(juega(false));
	}, 30000);
});

describe('espráis', () => {
	const m = new Mundo(MAPAS.casco());
	test('se pinta en la pared de enfrente, en el piso, y nunca en el aire', () => {
		const ojo = { x: 2, y: 0, z: 13, alto: CUERPO.alto, giro: 0, alza: 0 };
		let paredes = 0;
		for (let i = 0; i < 64; i++) { const p = dondePintar(m, { ...ojo, giro: (i / 64) * Math.PI * 2 }); if (!p) continue; paredes++; expect(Math.hypot(p.x - ojo.x, p.z - ojo.z)).toBeLessThanOrEqual(ESPRAY.lejos + 0.01); expect(Math.hypot(p.nx, p.ny, p.nz)).toBeCloseTo(1); }
		expect(paredes).toBeGreaterThan(3);
		expect(dondePintar(m, { ...ojo, alza: -1.4 })?.ny).toBe(1);
		expect(dondePintar(m, { ...ojo, y: 40 })).toBeNull();
	});
	test('en línea el servidor escoge el sitio, no deja llenar la pared y todos lo ven', () => {
		const z = new Azar(5), casa = new Casa({ salas: 4 }, () => Math.floor(z.n() * 4294967296), () => {}), red = new RedFalsa(casa, 30, 5), hechos = new Map<string, Mundo>();
		const mundoDe = (id: string) => { let q = hechos.get(id); if (!q) hechos.set(id, (q = new Mundo(MAPAS[id]()))); return q; };
		const vistos: [string, number, number][] = [], de = (quien: string): Avisos => ({ empieza() {}, termina() {}, estado() {}, frase() {}, gente() {}, corrige() {}, espray(id, n) { vistos.push([quien, id, n]); } });
		const ropa = SENCILLA.map((_, i) => (i === G.espray ? 5 : i === G.baile ? 400 : 0));
		const a = new Linea(red.conectar, { nombre: 'Ana', aspecto: 13, gala: ropa, crear: true }, mundoDe, de('a'), red.luego);
		const pasa = (n: number, cada = () => {}) => { for (let i = 0; i < n; i++) { red.pasar(1000 / 60); casa.tic(); cada(); } };
		pasa(60);
		const sala = [...casa.salas.values()][0], b = new Linea(red.conectar, { nombre: 'Beto', aspecto: 9, sala: sala.codigo }, mundoDe, de('b'), red.luego);
		pasa(60);
		const ana = sala.p.jugadores.find((j) => j.nombre === 'Ana')!, beto = sala.p.jugadores.find((j) => j.nombre === 'Beto')!;
		expect(ana.aspecto).toBe(13); expect(beto.aspecto).toBe(0);
		expect(ana.gala).toEqual(gala(ropa)); expect(ana.gala[G.baile]).toBe(0);
		expect(b.p!.jugadores.find((j) => j.id === ana.id)!.gala[G.espray]).toBe(5);
		const quieta = () => { Object.assign(ana, { vivo: true, vida: 100, protegido: 9, alza: -1.3, vx: 0, vz: 0 }); };
		pasa(5, quieta);
		for (let i = 0; i < 20; i++) a.espray();
		pasa(30, quieta);
		expect(vistos.filter((v) => v[0] === 'a')).toEqual([['a', ana.id, 5]]);
		expect(vistos.filter((v) => v[0] === 'b')).toEqual([['b', ana.id, 5]]);
		pasa(ESPRAY.cada * 60, quieta); a.espray(); pasa(30, quieta);
		expect(vistos.length).toBe(4);
	}, 20000);
});
