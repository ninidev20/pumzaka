import { describe, expect, test } from 'bun:test';
import { Casa, type Visita } from '../servidor/casa';
import { CALLADA, CAMINO, Lobby } from '../servidor/lobby';
import { Reloj } from '../servidor/reloj';
import { MODOS } from '../src/nucleo/reglas';
import { conRumbo } from '../src/red/enchufe';
import { VERSION } from '../src/red/cable';

describe('el lobby', () => {
	test('junta a la gente en la misma sala hasta llenarla', () => {
		const l = new Lobby(), n = MODOS.todos.plazas, c = Array.from({ length: n + 1 }, () => l.asignar('todos', false, 0).codigo);
		expect(new Set(c.slice(0, n)).size).toBe(1);
		expect(c[n]).not.toBe(c[0]);
	});
	test('cuando llegan, el puesto guardado no cuenta dos veces', () => {
		const l = new Lobby(), a = l.asignar('todos', false, 0).codigo;
		l.asignar('todos', false, 0);
		l.noticia({ codigo: a, modo: 'todos', gente: 2, cabe: true }, 10);
		expect(l.salas.get(a)!.vienen.length).toBe(0);
	});
	test('quien nunca llegó suelta el puesto', () => {
		const l = new Lobby(), n = MODOS.todos.plazas, a = l.asignar('todos', false, 0).codigo;
		for (let i = 1; i < n; i++) l.asignar('todos', false, 0);
		expect(l.asignar('todos', false, CAMINO + 1).codigo).toBe(a);
	});
	test('prefiere la sala con más gente y no manda a una cerrada, callada o que no recibe', () => {
		const l = new Lobby();
		l.noticia({ codigo: 'AAAAA', modo: 'todos', gente: 1, cabe: true }, 0); l.noticia({ codigo: 'BBBBB', modo: 'todos', gente: 3, cabe: true }, 0); l.noticia({ codigo: 'CCCCC', modo: 'todos', gente: 5, cabe: false }, 0);
		expect(l.asignar('todos', false, 1).codigo).toBe('BBBBB');
		l.quitar('BBBBB');
		expect(l.asignar('todos', false, 1).codigo).toBe('AAAAA');
		expect(['AAAAA', 'CCCCC']).not.toContain(l.asignar('todos', false, CALLADA + 1).codigo);
	});
	test('con «lo que sea» va donde haya gente; quien escogió modo se queda en el suyo', () => {
		const l = new Lobby();
		l.noticia({ codigo: 'AAAAA', modo: 'zombis', gente: 1, cabe: true }, 0);
		expect(l.asignar('todos', true, 1)).toEqual({ codigo: 'AAAAA', modo: 'zombis' });
		expect(l.asignar('todos', false, 1).modo).toBe('todos');
	});
});

describe('una casa de una sola sala', () => {
	const hola = (v: Visita, mas: object = {}) => v.llega(JSON.stringify({ que: 'hola', v: VERSION, nombre: 'Ana', aspecto: 0, ...mas }));
	test('todos caen en la misma, pidan lo que pidan', () => {
		const casa = new Casa({ salas: 1 }), dicho: string[] = [];
		casa.fija = 'AAAAA'; casa.abrir(false, 'zombis', undefined, null, 'AAAAA');
		for (const m of [{ modo: 'todos' }, { crear: true }, { sala: 'BBBBB' }]) hola(casa.visita((d) => { if (typeof d === 'string') dicho.push(d); }, () => {}), m);
		expect([...casa.salas.keys()]).toEqual(['AAAAA']);
		expect(casa.salas.get('AAAAA')!.personas.size).toBe(3);
	});
	test('si la sala ya no está, distingue un enlace viejo de un reinicio', () => {
		const casa = new Casa({ salas: 1 }), dicho: string[] = [], v = () => casa.visita((d) => dicho.push(String(d)), () => {});
		casa.fija = 'AAAAA';
		hola(v()); hola(v(), { ficha: 'vieja' });
		expect(dicho.map((d) => JSON.parse(d).por)).toEqual(['no-existe', 'reinicio']);
	});
});

test('el reloj cobra lo justo y perdona un tranque', () => {
	const r = new Reloj(60); let n = 0;
	r.empezar(0);
	for (let t = 7; t <= 7000; t += 7) n += r.debe(t);
	expect(Math.abs(n - 420)).toBeLessThan(2);
	expect(r.debe(9000)).toBe(1);
	expect(r.tarde).toBeGreaterThan(100);
});
test('la dirección lleva el rumbo', () => {
	expect(conRumbo('wss://x/partida', { modo: 'zombis', azar: true })).toBe('wss://x/partida?modo=zombis&azar=1');
	expect(conRumbo('wss://x/partida', { modo: 'todos', crear: true, azar: true })).toBe('wss://x/partida?modo=todos&crear=1');
	expect(conRumbo('wss://x/partida', { modo: 'todos', sala: 'ABCDE' })).toBe('wss://x/partida?sala=ABCDE');
});
