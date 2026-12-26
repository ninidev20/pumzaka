import { describe, expect, test } from 'bun:test';
import { abierta, alDia, costo, Cuaderno, diaDe, juntar, nivelDe, nivelPara, PREMIOS, progresoDe, progresoNuevo, resumenDe, resumenVacio, retosDe, sumar, TODO, vestible, xpDe } from '../src/nucleo/progreso';
import { Bot, NIVELES } from '../src/nucleo/bot';
import { Caminos } from '../src/nucleo/caminos';
import { SENCILLA } from '../src/nucleo/galas';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS } from '../src/nucleo/mapas';
import { avanzar, crearPartida, meter } from '../src/nucleo/partida';
import { MODOS } from '../src/nucleo/reglas';

describe('niveles', () => {
	test('cada cosa se gana una sola vez y ninguna queda sin manera de abrirse', () => {
		for (const q of TODO) expect([q, nivelPara(q.tipo, q.n) > 0]).toEqual([q, true]);
		expect(new Set(PREMIOS.map((q) => q.tipo + q.n)).size).toBe(PREMIOS.length);
		for (const q of PREMIOS) expect(TODO).toContainEqual(q);
		expect(TODO.filter((q) => nivelPara(q.tipo, q.n) === 1).length + PREMIOS.length).toBe(TODO.length);
	});
	test('subir nunca devuelve ni se salta un nivel', () => {
		let antes = 1, suma = 0;
		for (let n = 1; n < 40; n++) { expect(nivelDe(suma)).toEqual({ nivel: n, lleva: 0, pide: costo(n) }); suma += costo(n); expect(nivelDe(suma - 1).nivel).toBe(n); }
		for (let xp = 0; xp < 40000; xp += 37) { const n = nivelDe(xp).nivel; expect(n).toBeGreaterThanOrEqual(antes); antes = n; }
	});
	test('lo que no se ha abierto no se puede llevar', () => {
		const g = SENCILLA.map(() => 1);
		expect(vestible(1, 15, g)).toEqual({ aspecto: 3, gala: [0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 1] });
		expect(vestible(99, 15, g)).toEqual({ aspecto: 15, gala: g });
		expect(abierta(1, 'pinta', 99)).toBe(false);
	});
	test('estar parado no paga y ninguna partida vale por diez', () => {
		expect(xpDe(resumenVacio('todos'))).toBe(0);
		expect(xpDe({ ...resumenVacio('todos'), segundos: 300, termina: true, puesto: 8 })).toBe(20);
		expect(xpDe({ ...resumenVacio('zombis'), bajas: 9999, oleadas: 99, segundos: 9999, termina: true })).toBe(600);
		const buena = xpDe({ ...resumenVacio('todos'), bajas: 18, cabezas: 4, segundos: 280, termina: true, gana: true, puesto: 1 }), floja = xpDe({ ...resumenVacio('todos'), bajas: 4, segundos: 300, termina: true, puesto: 7 });
		expect(buena).toBeGreaterThan(floja * 2); expect(floja).toBeGreaterThan(80); expect(buena).toBeGreaterThanOrEqual(costo(1));
	});
});
describe('retos', () => {
	test('salen tres distintos cada día, iguales para todos, y todos llegan a salir', () => {
		const vistos = new Set<string>();
		for (let d = 20800; d < 20900; d++) { const l = retosDe(d).map((r) => r.texto); expect(new Set(l).size).toBe(3); expect(retosDe(d).map((r) => r.texto)).toEqual(l); l.forEach((t) => vistos.add(t)); }
		expect(vistos.size).toBe(14);
	});
	test('el día cambia a medianoche de Panamá', () => { expect(diaDe(Date.UTC(2026, 11, 26, 4, 59))).toBe(diaDe(Date.UTC(2026, 11, 25, 12))); expect(diaDe(Date.UTC(2026, 11, 26, 5, 0))).toBe(diaDe(Date.UTC(2026, 11, 25, 12)) + 1); });
	test('un reto paga una sola vez y al otro día empieza de cero', () => {
		const dia = Array.from({ length: 400 }, (_, i) => 20000 + i).find((d) => retosDe(d).some((r) => r.texto === 'Termina 3 partidas'))!, r = { ...resumenVacio('todos'), termina: true };
		let p = progresoNuevo(); const pagos: string[] = [];
		for (let i = 0; i < 6; i++) { const q = sumar(p, r, dia); p = q.p; pagos.push(...q.g.retos); }
		expect(pagos).toEqual(['Termina 3 partidas']);
		expect(p.xp).toBe(6 * 20 + 120); expect(p.partidas).toBe(6);
		expect(alDia(p, dia + 1).retos).toEqual([0, 0, 0]);
	});
});
describe('progreso', () => {
	test('subir de nivel dice qué se abrió', () => {
		const { p, g } = sumar({ ...progresoNuevo(), xp: costo(1) - 1 }, { ...resumenVacio('todos'), bajas: 5, segundos: 60, termina: true, puesto: 4 }, 20001);
		expect([g.antes, g.nivel]).toEqual([1, 2]); expect(g.premios).toEqual([PREMIOS[0]]); expect(p.xp).toBe(costo(1) - 1 + g.xp);
	});
	test('al crear la cuenta no se pierde nada', () => {
		const a = { ...progresoNuevo(), xp: 500, partidas: 3, dia: 7, retos: [1, 5, 0] as [number, number, number] }, b = { ...progresoNuevo(), xp: 900, bajas: 40, dia: 7, retos: [2, 0, 0] as [number, number, number] };
		expect(juntar(a, b)).toEqual({ v: 1, xp: 1400, partidas: 3, bajas: 40, ganadas: 0, dia: 7, retos: [2, 5, 0] });
		expect(juntar(progresoNuevo(), b)).toEqual(b);
	});
	test('lo dañado o inventado se recorta', () => {
		expect(progresoDe({ xp: -4, bajas: 'x', retos: [1e99, 2.7], dia: NaN })).toEqual({ ...progresoNuevo(), retos: [1e7, 2, 0] });
		expect(progresoDe(null)).toEqual(progresoNuevo());
		const r = resumenDe({ bajas: 1e9, cabezas: 1e9, oleadas: 500, gana: true, con: { sniper: 1e9, __proto__: 4 } }, 'todos');
		expect([r.bajas, r.cabezas, r.oleadas, r.gana, r.con.sniper]).toEqual([60, 60, 0, false, 60]);
	});
	test('el cuaderno cuadra con la tabla de una partida de verdad', () => {
		const c = new Caminos(new Mundo(MAPAS.patio()));
		for (const modo of ['todos', 'equipos'] as const) {
			const p = crearPartida(c.mundo, MODOS[modo], 31), bots = Array.from({ length: 8 }, (_, i) => new Bot(meter(p, 'b' + i, true, i).id, NIVELES.bravo, i + 1)), l = bots.map((b) => new Cuaderno(p, b.id));
			while (!p.fin && p.t < 60 * 500) { avanzar(p, new Map(bots.map((b) => [b.id, b.decidir(p, c)]))); for (const q of l) q.lee(p); }
			const r = l.map((q) => q.cierra(p));
			p.jugadores.forEach((j, i) => { expect(r[i].bajas).toBeGreaterThanOrEqual(j.bajas); expect(r[i].bajas - j.bajas).toBeLessThanOrEqual(j.muertes); });
			expect(r.filter((q) => q.gana).length).toBe(modo === 'todos' ? 1 : p.puntos[0] === p.puntos[1] ? 0 : 4);
			console.log(modo, r.map(xpDe).join(' '));
		}
	}, 30000);
});
