import { describe, expect, test } from 'bun:test';
import { RedFalsa } from '../herramientas/red-falsa';
import { Casa } from '../servidor/casa';
import { ENTRADA } from '../servidor/sala';
import { Azar } from '../src/nucleo/azar';
import { Bot, NIVELES } from '../src/nucleo/bot';
import { Caminos } from '../src/nucleo/caminos';
import { ARMAS } from '../src/nucleo/datos';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS } from '../src/nucleo/mapas';
import { avanzar, crearPartida, danar, enemigos, matar, meter, QUIETO, tabla, type Entrada, type Evento, type Jugador, type Partida } from '../src/nucleo/partida';
import { MODOS } from '../src/nucleo/reglas';
import { cambio, FASES, seco } from '../src/nucleo/ultimo';
import { Linea } from '../src/red/linea';

const isla = new Caminos(new Mundo(MAPAS.isla()));
const correr = (p: Partida, n: number, e: Record<number, Partial<Entrada>> = {}) => { const ev: Evento[] = []; for (let i = 0; i < n && !p.fin; i++) { avanzar(p, new Map(p.jugadores.map((j) => [j.id, { ...QUIETO, giro: j.giro, ...e[j.id] }]))); ev.push(...p.eventos); } return ev; };
const armar = (n = 3, modo: 'ultimo' | 'duos' = 'ultimo', s = 5) => { const p = crearPartida(isla.mundo, MODOS[modo], s); for (let i = 0; i < n; i++) meter(p, 'j' + i, false, i); return p; };
/** De pie en un sitio llano, sin nada cerca. */
const parar = (p: Partida, j: Jugador, x = 0, z = 0) => Object.assign(j, { x, y: p.mundo.piso(x, 30, z) + 0.01, z, vx: 0, vy: 0, vz: 0, aire: false, suelo: true, protegido: 0 });
const limpiar = (p: Partida) => { p.ultimo!.botin.forEach((q) => (q.hay = false)); };
const poner = (p: Partida, j: Jugador, que: 'arma' | 'vida' | 'escudo' | 'granadas', arma: Jugador['armas'][number] = 'rifle') => { const q = p.ultimo!.botin.find((o) => !o.hay)!; Object.assign(q, { que, arma, hay: true, x: j.x, y: j.y, z: j.z }); return q; };

describe('lo que hay en la isla', () => {
	test('la misma semilla riega lo mismo; otra, distinto', () => {
		const a = armar(1).ultimo!, b = armar(1).ultimo!, c = armar(1, 'ultimo', 6).ultimo!;
		expect(a.botin).toEqual(b.botin); expect(a.botin).not.toEqual(c.botin);
		expect(a.botin.length).toBeGreaterThan(95);
		expect(a.botin.filter((q) => q.que === 'arma').length).toBeGreaterThan(50);
	});
	test('nada cae debajo de un carro estacionado', () => {
		const tapa: string[] = [];
		for (let s = 1; s <= 60; s++) { const p = armar(1, 'ultimo', s); expect(p.carros.length).toBeGreaterThan(0); for (const q of p.ultimo!.botin) for (const c of p.carros) if (Math.hypot(q.x - c.x, q.z - c.z) < 3.2 && Math.abs(q.y - c.y) < 3) tapa.push(`${s}: ${q.que} con ${c.clase}`); }
		expect(tapa).toEqual([]);
	});
	test('a casi todo se llega caminando; lo demás está en un techo, para quien cae encima', () => {
		const s = isla.alcanza(isla.cercano(-90, 0, 30)), l = [5, 6, 7].flatMap((k) => armar(1, 'ultimo', k).ultimo!.botin), malos = l.filter((q) => { const n = isla.cercano(q.x, q.y, q.z); return !s.has(n) || Math.hypot(isla.nodos[n].x - q.x, isla.nodos[n].z - q.z) > 2.5; });
		expect(malos.length / l.length).toBeLessThan(0.09); expect(malos.every((q) => q.y > 2)).toBe(true);
	});
	test('cada círculo cabe en el anterior y la partida dura entre siete y ocho minutos como mucho', () => {
		for (let s = 1; s < 9; s++) {
			const u = armar(3, 'ultimo', s).ultimo!; let [x, z, r] = [u.x, u.z, u.r];
			const p = armar(3, 'ultimo', s); let fase = 0;
			for (const j of p.jugadores) j.protegido = 1e9;
			while (fase < FASES.length - 1) { for (const j of p.jugadores) { j.vida = 100; } correr(p, 60); const v = p.ultimo!; if (v.fase !== fase || fase === 0) { if (fase) { expect(Math.hypot(v.x - x, v.z - z) + v.r).toBeLessThanOrEqual(r + 0.01); [x, z, r] = [v.x, v.z, v.r]; } expect(Math.hypot(v.mx - v.x, v.mz - v.z) + v.mr).toBeLessThanOrEqual(v.r + 0.01); if (v.fase === fase) { fase = Math.max(fase, 1); while (p.ultimo!.fase < 1) { for (const j of p.jugadores) j.vida = 100; correr(p, 60); } } else fase = v.fase; } }
		}
		const total = FASES.reduce((n, f) => n + f.espera + f.cierra, 0);
		expect(total).toBeGreaterThan(420); expect(total).toBeLessThan(480);
	}, 30000);
});

describe('último en pie', () => {
	test('caen repartidos con pistola y medio escudo, y en el aire nadie dispara ni recibe', () => {
		const p = armar(24), [a, b] = p.jugadores;
		for (const j of p.jugadores) { expect(j.y).toBeGreaterThan(55); expect(j.armas).toEqual(['pistola']); expect(j.escudo).toBe(50); for (const o of p.jugadores) if (o !== j) expect(Math.hypot(o.x - j.x, o.z - j.z)).toBeGreaterThan(8); }
		correr(p, 60, { [a.id]: { disparar: true } }); danar(p, b, a, 90, 'rifle', false, 0, 0, 0);
		expect(a.tiros).toBe(0); expect(b.vida).toBe(100);
		correr(p, 60 * 9);
		for (const j of p.jugadores) { expect(j.vivo).toBe(true); expect(j.aire).toBe(false); expect(isla.mundo.piso(j.x, j.y + 0.3, j.z)).toBeGreaterThan(-0.5); }
	});
	test('con el paraguas se llega más lejos', () => {
		const lejos = (saltar: boolean) => { const p = armar(2), j = p.jugadores[0]; Object.assign(j, { x: 0, z: 0 }); correr(p, 60 * 14, { [j.id]: { mz: 1, giro: 0, saltar } }); return Math.hypot(j.x, j.z); };
		expect(lejos(true)).toBeGreaterThan(lejos(false) * 0.9);
	});
	test('el escudo aguanta primero, y lo que sobra baja la vida', () => {
		const p = armar(3), [a, b] = p.jugadores; parar(p, a, 0, 0); parar(p, b, 10, 0);
		danar(p, b, a, 30, 'rifle', false, 0, 0, 0); expect([b.escudo, b.vida]).toEqual([20, 100]);
		danar(p, b, a, 30, 'rifle', false, 0, 0, 0); expect([b.escudo, b.vida]).toEqual([0, 90]);
	});
	test('las ayudas se recogen al pisarlas y no se gastan si no hacen falta', () => {
		const p = armar(3), j = p.jugadores[0]; limpiar(p); parar(p, j);
		const v = poner(p, j, 'vida'); correr(p, 5); expect(v.hay).toBe(true);
		j.vida = 30; correr(p, 5); expect([j.vida, v.hay]).toEqual([80, false]);
		poner(p, j, 'escudo'); correr(p, 5); expect(j.escudo).toBe(100);
		poner(p, j, 'granadas'); correr(p, 5); expect(j.granadas).toBe(2);
	});
	test('llevas tres armas; la cuarta se cambia por la de la mano, que queda en el piso', () => {
		const p = armar(3), j = p.jugadores[0]; limpiar(p); parar(p, j);
		poner(p, j, 'arma', 'rifle'); correr(p, 5); expect(j.armas).toEqual(['pistola', 'rifle']); expect(j.arma).toBe(1);
		poner(p, j, 'arma', 'escopeta'); correr(p, 5); expect(j.armas.length).toBe(3);
		const q = poner(p, j, 'arma', 'bazuca'); correr(p, 5); expect(q.hay).toBe(true); expect(cambio(p, j)).toBe(q);
		correr(p, 1, { [j.id]: { usar: true } });
		expect(j.armas).toEqual(['pistola', 'bazuca', 'escopeta']); expect(j.balas[1]).toBe(ARMAS.bazuca.cargador);
		expect(p.ultimo!.botin.some((o) => o.hay && o.arma === 'rifle' && Math.hypot(o.x - j.x, o.z - j.z) < 2)).toBe(true);
	});
	test('la lluvia moja afuera del círculo, traspasa el escudo y adentro no hace nada', () => {
		const p = armar(3), [a, b] = p.jugadores, u = p.ultimo!; limpiar(p); parar(p, a, 0, 0); parar(p, b, 30, 0);
		Object.assign(u, { r: 12, dr: 12, dx: 0, dz: 0, x: 0, z: 0 });
		expect(seco(u, a.x, a.z)).toBe(true);
		correr(p, 60 * 5); expect(a.vida).toBe(100); expect(b.vida).toBe(100 - FASES[0].dano * 5); expect(b.escudo).toBe(50);
		b.vida = 1; const e = correr(p, 61); expect(b.vivo).toBe(false); expect(e.find((q) => q.tipo === 'baja')).toMatchObject({ a: b.id, arma: 'aguacero' });
	});
	test('nadie vuelve: queda su lugar, suelta lo que llevaba y gana quien aguanta', () => {
		const p = armar(3), [a, b, c] = p.jugadores; limpiar(p); parar(p, a, 0, 0); parar(p, b, 12, 0); parar(p, c, 24, 0); correr(p, 1);
		b.armas = ['pistola', 'sniper']; b.balas = [9, 5];
		matar(p, b, a.id, 'pistola', false); expect(b.lugar).toBe(3);
		expect(p.ultimo!.botin.filter((q) => q.hay).map((q) => q.que).sort()).toEqual(['arma', 'escudo']);
		correr(p, 60 * 5); expect(b.vivo).toBe(false); expect(p.fin).toBe(false);
		matar(p, c, a.id, 'pistola', false); correr(p, 3);
		expect(p.fin).toBe(true); expect([a.lugar, b.lugar, c.lugar]).toEqual([1, 3, 2]); expect(tabla(p).map((j) => j.id)).toEqual([a.id, c.id, b.id]);
	});
	test('en pareja no se hieren, y los dos quedan en el lugar del que aguantó más', () => {
		const p = armar(24, 'duos'), par = (e: number) => p.jugadores.filter((j) => j.equipo === e), [a, b] = par(0);
		for (let e = 0; e < 12; e++) expect(par(e).length).toBe(2);
		expect(enemigos(a, b)).toBe(false); expect(enemigos(a, par(1)[0])).toBe(true);
		p.jugadores.forEach((j, i) => parar(p, j, (i % 6) * 9 - 24, Math.floor(i / 6) * 9 - 16)); correr(p, 1);
		matar(p, a, par(1)[0].id, 'rifle', false); expect(p.ultimo!.vivos).toBe(12);
		for (let e = 2; e < 12; e++) for (const j of par(e)) matar(p, j, par(1)[0].id, 'rifle', false);
		matar(p, b, par(1)[0].id, 'rifle', false); correr(p, 3);
		expect(p.fin).toBe(true); expect([a.lugar, b.lugar]).toEqual([2, 2]); expect(par(1).map((j) => j.lugar)).toEqual([1, 1]);
	});
	for (const modo of ['ultimo', 'duos'] as const) test(`veinticuatro bots terminan una partida (${modo}) y al servidor le sobra tiempo`, () => {
		const p = crearPartida(isla.mundo, MODOS[modo], 4), bots = Array.from({ length: 24 }, (_, i) => new Bot(meter(p, 'b' + i, true, i % 16).id, NIVELES[(['normal', 'suave', 'normal', 'bravo'] as const)[i % 4]], 5 + i)), t0 = performance.now();
		let armados = 0;
		while (!p.fin && p.t < 60 * 510) { avanzar(p, new Map(bots.map((b) => [b.id, b.decidir(p, isla)]))); if (p.t === 60 * 40) armados = p.jugadores.filter((j) => j.vivo && j.armas.length > 1).length; }
		console.log(modo, 'dura', Math.round(p.t / 60), 's, a', ((performance.now() - t0) / p.t).toFixed(3), 'ms por tic; armados a los 40 s:', armados);
		expect(p.fin).toBe(true); expect(p.t).toBeGreaterThan(60 * 90); expect(armados).toBeGreaterThan(4);
		expect(p.jugadores.filter((j) => j.lugar === 1).length).toBeLessThanOrEqual(MODOS[modo].grupo!);
		expect(p.jugadores.every((j) => j.lugar >= 1)).toBe(true);
	}, 20000);
});

describe('último en pie en línea', () => {
	const nada = { empieza() {}, termina() {}, estado() {}, frase() {}, gente() {}, corrige() {} };
	test('el círculo, el botín, el escudo y los lugares llegan bien, sin gastar datos de más', () => {
		const z = new Azar(3), casa = new Casa({ salas: 4 }, () => Math.floor(z.n() * 4294967296)), red = new RedFalsa(casa, 40, 10, 6);
		const a = new Linea(red.conectar, { nombre: 'Ana', aspecto: 0, modo: 'ultimo', crear: true }, () => isla.mundo, nada, red.luego);
		let fuera = 0, n = 0, dif = 0;
		for (let i = 0; i < 60 * 400; i++) {
			red.pasar(1000 / 60); casa.tic();
			if (a.p?.fin) break;
			if (a.estado !== 'jugando' && a.estado !== 'fin') continue;
			const s = [...casa.salas.values()][0], yo = s.p.jugadores.find((j) => j.id === a.yo!.id)!;
			a.tic({ ...QUIETO, saltar: true, mz: 1, giro: i / 200 });
			if (i === 60 * 50) { expect(a.yo!.escudo).toBe(Math.ceil(yo.escudo)); expect(s.cabe).toBe(false); expect(s.p.t).toBeGreaterThan(ENTRADA); }
			if (i % 60 === 0 && i > 200) { n++; const u = a.p.ultimo!, v = s.p.ultimo!; expect(Math.abs(u.r - v.r)).toBeLessThan(1.2); dif += v.botin.filter((q, k) => k < v.fijos && q.hay !== u.botin[k].hay).length; }
			if (!a.yo!.vivo) fuera++;
		}
		const s = [...casa.salas.values()][0];
		expect(a.p.fin).toBe(true); expect(fuera).toBeGreaterThan(0);
		expect(dif / n).toBeLessThan(1);
		expect(a.p.jugadores.map((j) => j.lugar)).toEqual(s.p.jugadores.map((j) => j.lugar));
		console.log('datos por segundo de cada persona en Último en pie:', (a.cuenta.llega / n / 1024).toFixed(1), 'KB');
		expect(a.cuenta.llega / n).toBeLessThan(26000);
	}, 40000);
	test('quien quiere otra partida entra a una nueva, no a la que ya cerró la puerta', () => {
		const z = new Azar(9), casa = new Casa({ salas: 4 }, () => Math.floor(z.n() * 4294967296)), red = new RedFalsa(casa, 20, 0, 6), entra = () => new Linea(red.conectar, { nombre: 'Ana', aspecto: 0, modo: 'ultimo' }, () => isla.mundo, nada, red.luego);
		const a = entra(), corre = (n: number) => { for (let i = 0; i < n; i++) { red.pasar(1000 / 60); casa.tic(); if (a.p) a.tic(null); } };
		corre(120); const b = entra(); corre(120); expect(b.sala).toBe(a.sala);
		corre(ENTRADA); const c = entra(); corre(120); expect(c.estado).toBe('jugando'); expect(c.sala).not.toBe(a.sala);
	}, 20000);
});
