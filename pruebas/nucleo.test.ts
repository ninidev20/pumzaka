import { describe, expect, test } from 'bun:test';
import { Bot, NIVELES } from '../src/nucleo/bot';
import { Caminos } from '../src/nucleo/caminos';
import { ARMAS, CUERPO, DT, MARCHA } from '../src/nucleo/datos';
import { Mundo, type DatosMapa } from '../src/nucleo/mapa';
import { MAPAS } from '../src/nucleo/mapas';
import { patio } from '../src/nucleo/mapas/patio';
import { ADORNOS } from '../src/motor/adornos';
import { cuerpoNuevo, mover, type Pasos } from '../src/nucleo/movimiento';
import { avanzar, crearPartida, meter, QUIETO, TODOS, type Entrada, type Partida } from '../src/nucleo/partida';

const plano = (extra: DatosMapa['bloques'] = []): Mundo => new Mundo({
	id: 'plano', nombre: '', limites: [-50, -50, 50, 50], fondo: -5, aparecer: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -20, giro: Math.PI }], trampolines: [], lugares: {}, sol: [0, 1, 0],
	bloques: [{ x0: -50, y0: -1, z0: -50, x1: 50, y1: 0, z1: 50, mat: 'asfalto', tinte: 0, rampa: 0 }, ...extra]
});
const quieto: Pasos = { mx: 0, mz: 0, giro: 0, saltar: false, agachar: false };
const adelante: Pasos = { ...quieto, mz: 1 };

describe('moverse', () => {
	test('corre a su rapidez y frena rápido', () => {
		const m = plano(), c = cuerpoNuevo();
		for (let i = 0; i < 60; i++) mover(m, c, adelante, 1);
		expect(-c.vz).toBeGreaterThan(MARCHA.corre * 0.8);
		expect(-c.vz).toBeLessThanOrEqual(MARCHA.corre + 0.01);
		for (let i = 0; i < 30; i++) mover(m, c, quieto, 1);
		expect(Math.abs(c.vz)).toBeLessThan(0.2);
	});
	test('salta lo que mide un cajón y no lo que mide un contenedor', () => {
		const m = plano(), c = cuerpoNuevo();
		let alto = 0;
		for (let i = 0; i < 60; i++) { mover(m, c, { ...quieto, saltar: i < 3 }, 1); alto = Math.max(alto, c.y); }
		expect(alto).toBeGreaterThan(1.35);
		expect(alto).toBeLessThan(2);
		expect(c.suelo).toBe(true);
	});
	test('la barrida va más rápido que correr y se acaba', () => {
		const m = plano(), c = cuerpoNuevo();
		for (let i = 0; i < 40; i++) mover(m, c, adelante, 1);
		mover(m, c, { ...adelante, agachar: true }, 1);
		expect(-c.vz).toBeGreaterThan(MARCHA.corre * 1.3);
		expect(c.alto).toBe(CUERPO.agachado);
		for (let i = 0; i < 80; i++) mover(m, c, { ...adelante, agachar: true }, 1);
		expect(-c.vz).toBeLessThan(MARCHA.corre);
	});
	test('sube una rampa y no atraviesa una pared', () => {
		const m = plano([{ x0: -2, y0: 0, z0: -10, x1: 2, y1: 2.6, z1: -5, mat: 'metal', tinte: 0, rampa: 4 }, { x0: -5, y0: 0, z0: -20, x1: 5, y1: 6, z1: -19.8, mat: 'metal', tinte: 0, rampa: 0 }, { x0: -5, y0: 0, z0: -19.8, x1: 5, y1: 2.6, z1: -10, mat: 'metal', tinte: 0, rampa: 0 }]);
		const c = cuerpoNuevo();
		for (let i = 0; i < 300; i++) mover(m, c, adelante, 1);
		expect(c.y).toBeCloseTo(2.6, 2);
		expect(c.z).toBeCloseTo(-19.8 + CUERPO.radio, 1);
	});
});

const duelo = (m = plano()): Partida => {
	const p = crearPartida(m, TODOS, 7);
	const a = meter(p, 'A', false, 0), b = meter(p, 'B', false, 1);
	Object.assign(a, { x: 0, y: 0, z: 0, protegido: 0, teniaGatillo: false });
	Object.assign(b, { x: 0, y: 0, z: -12, protegido: 0, teniaGatillo: false });
	return p;
};
const correr = (p: Partida, tics: number, e: (i: number) => Partial<Entrada>) => {
	const ev = [];
	for (let i = 0; i < tics; i++) { avanzar(p, new Map([[p.jugadores[0].id, { ...QUIETO, ...e(i) }]])); ev.push(...p.eventos); }
	return ev;
};

describe('disparar', () => {
	test('la metralleta elimina en menos de un segundo a doce metros', () => {
		const p = duelo();
		const ev = correr(p, 60, () => ({ disparar: true, alza: -0.04 }));
		expect(ev.some((e) => e.tipo === 'baja')).toBe(true);
		expect(p.jugadores[0].bajas).toBe(1);
	});
	test('el sniper apuntado elimina de un tiro a la cabeza', () => {
		const p = duelo();
		p.jugadores[0].arma = 1;
		const ev = correr(p, 30, (i) => ({ apuntar: true, disparar: i > 20, alza: Math.atan2(CUERPO.alto - 0.22 - CUERPO.ojos, 12) }));
		expect(ev.filter((e) => e.tipo === 'disparo').length).toBe(1);
		expect(ev.some((e) => e.tipo === 'baja' && e.cabeza)).toBe(true);
	});
	test('el gatillo del sniper no dispara solo si se deja apretado', () => {
		const p = duelo();
		p.jugadores[0].arma = 1;
		expect(correr(p, 240, () => ({ disparar: true, giro: 2 })).filter((e) => e.tipo === 'disparo').length).toBe(1);
	});
	test('el cohete revienta, empuja y sirve para saltar más alto', () => {
		const p = duelo(), a = p.jugadores[0];
		a.arma = 2;
		let alto = 0;
		const ev = correr(p, 90, (i) => { alto = Math.max(alto, a.y); return { disparar: i === 4, saltar: i === 2, alza: -1.5 }; });
		expect(ev.some((e) => e.tipo === 'explosion')).toBe(true);
		expect(alto).toBeGreaterThan(3.5);
		expect(a.vivo).toBe(true);
	});
	test('una pared tapa la bala y la explosión', () => {
		const p = duelo(plano([{ x0: -5, y0: 0, z0: -8, x1: 5, y1: 4, z1: -7.5, mat: 'metal', tinte: 0, rampa: 0 }]));
		correr(p, 120, () => ({ disparar: true, alza: -0.04 }));
		expect(p.jugadores[1].vida).toBe(100);
	});
	test('recarga sola al vaciarse', () => {
		const p = duelo();
		correr(p, Math.ceil(ARMAS.metralleta.cargador * 0.1 * 60) + 10, () => ({ disparar: true, giro: 2 }));
		expect(p.jugadores[0].recarga).toBeGreaterThan(0);
	});
	test('bailar encima de la víctima es celebrar', () => {
		const p = duelo(), [a, b] = p.jugadores;
		b.z = -2;
		correr(p, 60, () => ({ disparar: !a.bajas, alza: -0.1 }));
		correr(p, 2, () => ({ bailar: true }));
		expect(a.baile).toBeGreaterThan(0);
		expect(a.celebra).toBe(true);
		correr(p, 30, () => ({ mz: 1 }));
		expect(a.baile).toBe(0);
	});
});

describe('los otros mapas', () => {
	const altos: Record<string, [number, number, number][]> = { casco: [[-11, 3.2, -7.5], [1.5, 3.2, -9.5], [0, 0.8, 0], [3.4, 4.1, 0], [11, 3.2, 7.5]], selva: [[-20, 3.2, -15.5], [-22, 2.6, 12], [0, 2, 0], [0, -0.7, 0], [20, 3.2, 15.5]] };
	for (const [id, l] of Object.entries(altos)) test(id, () => {
		const m = new Mundo(MAPAS[id]()), c = new Caminos(m), a = m.datos.aparecer, s = c.alcanza(c.cercano(a[0].x, a[0].y, a[0].z));
		for (const q of [...a, ...m.datos.lugares.bases, ...m.datos.lugares.bola]) {
			expect(m.ocupado(q.x, q.y + 0.01, q.z, CUERPO.radio, CUERPO.alto)).toBe(false);
			const n = c.cercano(q.x, q.y, q.z);
			expect(s.has(n)).toBe(true);
			expect(c.alcanza(n).size).toBe(s.size);
		}
		for (const [x, y, z] of l) { const n = c.cercano(x, y, z); expect(Math.abs(c.nodos[n].y - y)).toBeLessThan(0.3); expect(s.has(n)).toBe(true); }
		// Justo para los dos lados: desde cada base se camina lo mismo a la bola.
		const [b0, b1] = m.datos.lugares.bases.map((b) => c.ruta(c.cercano(b.x, b.y, b.z), c.cercano(0, m.datos.lugares.bola[0].y, 0)).length);
		expect(Math.abs(b0 - b1)).toBeLessThan(4);
	});
	test('los adornos caben en una malla', () => {
		for (const [id, a] of Object.entries(ADORNOS)) for (const f of [a.cerca(MAPAS[id]()), a.lejos()]) { expect(f.v.length / 12).toBeLessThan(65536); expect(f.i.length / 3).toBeLessThan(50000); }
	});
});

describe('El Patio', () => {
	const m = new Mundo(patio()), c = new Caminos(m);
	test('todo lo que se pisa se conecta y nadie aparece dentro de algo', () => {
		const s = c.alcanza(c.cercano(-1, 0, -18.5));
		for (const a of m.datos.aparecer) {
			expect(m.ocupado(a.x, a.y + 0.01, a.z, CUERPO.radio, CUERPO.alto)).toBe(false);
			const n = c.cercano(a.x, a.y, a.z);
			expect(s.has(n)).toBe(true);
			expect(c.alcanza(n).size).toBe(s.size);
		}
		// Los puestos altos se alcanzan andando.
		for (const [x, y, z] of [[-14, 5.2, -12], [18.5, 3.2, -14], [-13, 4, 11], [17, 5.2, 8.2], [0, 3, 0]]) { const n = c.cercano(x, y, z); expect(Math.abs(c.nodos[n].y - y)).toBeLessThan(0.3); expect(s.has(n)).toBe(true); }
		console.log(`nodos ${c.nodos.length}, alcanzables ${s.size}`);
	});
	test('ocho bots juegan una partida entera y sale igual con la misma semilla', () => {
		const juega = () => {
			const p = crearPartida(m, TODOS, 42), bots = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new Bot(meter(p, 'b' + i, true, i).id, NIVELES.normal, 100 + i));
			let anda = 0, agua = 0;
			const armas: Record<string, number> = {};
			for (let i = 0; i < 60 * 301 && !p.fin; i++) {
				avanzar(p, new Map(bots.map((b) => [b.id, b.decidir(p, c)])));
				for (const j of p.jugadores) if (j.vivo && Math.hypot(j.vx, j.vz) > 3) anda++;
				for (const e of p.eventos) if (e.tipo === 'baja') { armas[e.arma] = (armas[e.arma] ?? 0) + 1; if (e.arma === 'agua') agua++; }
			}
			return { t: p.t, puntos: p.jugadores.map((j) => [j.bajas, j.muertes]), anda: anda / p.t / 8, armas };
		};
		const t0 = performance.now(), a = juega(), ms = performance.now() - t0;
		console.log(JSON.stringify(a), `${(ms / a.t).toFixed(3)} ms por tic`);
		expect(juega()).toEqual(a);
		expect(a.anda).toBeGreaterThan(0.5);
		expect(a.puntos.reduce((s, x) => s + x[0], 0)).toBeGreaterThan(30);
	}, 60000);
});
void DT;

test('las texturas que se repiten miden potencias de dos: en WebGL 1 las demás salen negras', async () => {
	const { PINTADAS, pintar } = await import('../src/motor/pixeles');
	for (const n of PINTADAS) { const l = pintar(n); expect([n, l.w & (l.w - 1), l.h & (l.h - 1)]).toEqual([n, 0, 0]); }
});
