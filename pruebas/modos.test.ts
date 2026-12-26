import { describe, expect, test } from 'bun:test';
import { Bot, NIVELES } from '../src/nucleo/bot';
import { Caminos } from '../src/nucleo/caminos';
import { mochila, type TipoArma } from '../src/nucleo/datos';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS, mapasDe } from '../src/nucleo/mapas';
import { avanzar, crearPartida, meter, QUIETO, type Entrada, type Partida } from '../src/nucleo/partida';
import { MODOS, type Modo } from '../src/nucleo/reglas';

const mundos = new Map<string, Caminos>();
const caminos = (id: string) => { let c = mundos.get(id); if (!c) mundos.set(id, (c = new Caminos(new Mundo(MAPAS[id]())))); return c; };
const correr = (p: Partida, n: number, e: Record<number, Partial<Entrada>>) => { const ev = []; for (let i = 0; i < n; i++) { avanzar(p, new Map(p.jugadores.map((j) => [j.id, { ...QUIETO, giro: j.giro, ...e[j.id] }]))); ev.push(...p.eventos); } return ev; };
const armar = (modo: Modo, n = 2) => { const p = crearPartida(caminos('patio').mundo, MODOS[modo], 9); for (let i = 0; i < n; i++) Object.assign(meter(p, 'j' + i, false, i), { protegido: 0 }); return p; };

describe('modos', () => {
	for (const modo of (Object.keys(MODOS) as Modo[]).filter((m) => m !== 'zombis')) for (const mapa of mapasDe(modo)) test(`${modo} en ${mapa}: ocho bots la juegan`, () => {
		const c = caminos(mapa), p = crearPartida(c.mundo, MODOS[modo], 77), z = p.azar, T: TipoArma[] = ['metralleta', 'rifle', 'escopeta'];
		const bots = Array.from({ length: 8 }, (_, i) => new Bot(meter(p, 'b' + i, true, i, mochila([z.de(T), z.de(['sniper', 'bazuca'] as const), 'pistola'])).id, NIVELES.normal, 5 + i)), cosas: Record<string, number> = {}, armas: Record<string, number> = {};
		for (let i = 0; i < 60 * 500 && !p.fin; i++) { avanzar(p, new Map(bots.map((b) => [b.id, b.decidir(p, c)]))); for (const e of p.eventos) { if (e.tipo === 'cosa') cosas[e.que] = (cosas[e.que] ?? 0) + 1; if (e.tipo === 'baja') armas[e.arma] = (armas[e.arma] ?? 0) + 1; } }
		console.log(modo, mapa, Math.round(p.t / 60) + ' s', p.puntos.join('-'), JSON.stringify(cosas), JSON.stringify(armas));
		expect(p.fin).toBe(true);
		if (MODOS[modo].equipos) { expect(p.jugadores.filter((j) => j.equipo === 0).length).toBe(4); expect(p.puntos[0] + p.puntos[1]).toBeGreaterThan(modo === 'bandera' ? 0 : 15); }
		if (modo === 'swat') expect(Object.keys(armas).every((a) => ['rifle', 'pistola', 'agua'].includes(a))).toBe(true);
	}, 60000);

	test('entre compañeros no hay daño y las balas pasan', () => {
		const p = armar('equipos', 3), [a, b, c] = p.jugadores;
		Object.assign(a, { x: 0, y: 20, z: 0, equipo: 0 }); Object.assign(c, { x: 0, y: 20, z: -4, equipo: 0 }); Object.assign(b, { x: 0, y: 20, z: -8, equipo: 1 });
		for (const j of [a, b, c]) j.vy = 0;
		const ev = [];
		for (let i = 0; i < 20; i++) { for (const j of [a, b, c]) { j.y = 20; j.vy = 0; } ev.push(...correr(p, 1, { [a.id]: { disparar: true, alza: -0.05, giro: 0 } })); }
		expect(c.vida).toBe(100);
		expect(b.vida).toBeLessThan(100);
	});
	test('en SWAT un tiro de pistola en la cabeza elimina', () => {
		const p = armar('swat'), [a, b] = p.jugadores;
		Object.assign(a, { x: 0, y: 20, z: 0, arma: 1, teniaGatillo: false }); Object.assign(b, { x: 0, y: 20, z: -9 });
		expect(a.armas).toEqual(['rifle', 'pistola']);
		const ev = correr(p, 1, { [a.id]: { disparar: true, giro: 0, alza: Math.atan2(1.58 - 1.62, 9) } });
		expect(ev.some((e) => e.tipo === 'baja' && e.cabeza)).toBe(true);
		expect(p.puntos[a.equipo]).toBe(1);
	});
	test('robar la bandera y llevarla a casa anota', () => {
		const p = armar('bandera'), [a] = p.jugadores, suya = p.cosas.find((c) => c.equipo !== a.equipo)!, mia = p.cosas.find((c) => c.equipo === a.equipo)!;
		Object.assign(a, { x: suya.bx, y: suya.by, z: suya.bz });
		expect(correr(p, 2, {}).some((e) => e.tipo === 'cosa' && e.que === 'toma')).toBe(true);
		Object.assign(a, { x: mia.bx, y: mia.by, z: mia.bz });
		expect(correr(p, 2, {}).some((e) => e.tipo === 'cosa' && e.que === 'anota')).toBe(true);
		expect(p.puntos[a.equipo]).toBe(1);
		expect(suya.lleva).toBe(0);
	});
	test('la bola da un punto por segundo, no deja disparar y se puede pasar', () => {
		const p = armar('bola'), [a] = p.jugadores, b = p.cosas[0];
		Object.assign(a, { x: b.x, y: b.y, z: b.z });
		correr(p, 180, {});
		expect(b.lleva).toBe(a.id);
		expect(p.puntos[a.equipo]).toBeGreaterThanOrEqual(2);
		const ev = correr(p, 25, { [a.id]: { disparar: true } });
		expect(ev.some((e) => e.tipo === 'disparo')).toBe(false);
		expect(ev.some((e) => e.tipo === 'cosa' && e.que === 'suelta')).toBe(true);
		expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeGreaterThan(2);
	});
	test('la granada rebota y revienta donde cae', () => {
		const p = armar('todos'), [a, b] = p.jugadores;
		Object.assign(a, { x: -8, y: 0, z: -1.5, giro: 0, granadas: 1, teniaLanzar: false }); Object.assign(b, { x: 20, y: 0, z: 19 });
		const ev = correr(p, 130, { [a.id]: { lanzar: true, giro: 0 } }), x = ev.find((e) => e.tipo === 'explosion');
		expect(ev.filter((e) => e.tipo === 'cohete').length).toBe(1);
		expect(x && x.tipo === 'explosion' && x.y).toBeLessThan(3);
		expect(a.granadas).toBe(0);
		expect(a.vivo).toBe(true);
	});
	test('la escopeta elimina de cerca y no de lejos', () => {
		const tiro = (d: number) => { const p = armar('todos'), [a, b] = p.jugadores; a.armas = ['escopeta']; a.balas = [6]; a.arma = 0; Object.assign(a, { x: 0, y: 20, z: 0, teniaGatillo: false }); Object.assign(b, { x: 0, y: 20, z: -d }); correr(p, 1, { [a.id]: { disparar: true, giro: 0, alza: Math.atan2(-0.6, d) } }); return 100 - b.vida; };
		expect(tiro(3)).toBeGreaterThan(80);
		expect(tiro(25)).toBeLessThan(20);
	});
	test('la mochila siempre trae tres armas distintas', () => {
		expect(mochila(['rifle', 'rifle', 'hacha'])).toEqual(['rifle', 'metralleta', 'sniper']);
		expect(mochila('x').length).toBe(3);
		expect(mochila(['toString', 'pistola'])).toEqual(['pistola', 'metralleta', 'sniper']);
	});
});
