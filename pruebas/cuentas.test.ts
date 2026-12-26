import { describe, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Llavero } from '../herramientas/llavero';
import { RedFalsa } from '../herramientas/red-falsa';
import { Api } from '../servidor/api';
import { Casa } from '../servidor/casa';
import { Cuentas, TOPE_SUELTO } from '../servidor/cuentas';
import { Azar } from '../src/nucleo/azar';
import { SENCILLA } from '../src/nucleo/galas';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS } from '../src/nucleo/mapas';
import { progresoNuevo, resumenVacio, type Ganancia } from '../src/nucleo/progreso';
import type { Amigos, Entrada, Ficha } from '../src/red/cuenta';
import { Linea, type Avisos } from '../src/red/linea';

const CASA = 'https://juego.prueba';
function armar(ruta?: string) {
	const reloj = { t: Date.UTC(2026, 11, 26, 18) }, c = new Cuentas(ruta, () => reloj.t), api = new Api(c, [CASA, 'https://otro.prueba'], () => reloj.t);
	const pide = async (que: string, d: object = {}, sesion = '', { origen = CASA, ip = '1.1.1.1' } = {}) => { const r = await api.atender(new Request('https://servidor.prueba/api/' + que, { method: 'POST', headers: { origin: origen, ...(sesion ? { authorization: 'Bearer ' + sesion } : {}) }, body: JSON.stringify(d) }), que, ip); return { codigo: r.status, d: (await r.json()) as never }; };
	const crear = async (nombre: string, trae: object = {}, ip = nombre) => { const k = new Llavero(), o = await pide('crear/opciones', { nombre }, '', { ip }), r = await pide('crear', { llave: k.crear(o.d), nombre, ...trae }, '', { ip }); expect(r.codigo).toBe(200); return { k, ...(r.d as Entrada) }; };
	return { reloj, c, api, pide, crear };
}

describe('entrar', () => {
	test('lo ganado sin cuenta pasa a la cuenta, y en otro aparato está todo', async () => {
		const { pide, crear } = armar(), g = [3, 0, 0, 0, 0, 0, 1, 0, 2, 0, 0], a = await crear('Ana', { aspecto: 5, gala: g, armas: ['rifle', 'bazuca', 'pistola'], progreso: { ...progresoNuevo(), xp: 9000, partidas: 30, bajas: 200 } });
		expect(a.yo).toMatchObject({ nombre: 'Ana', aspecto: 5, gala: g, armas: ['rifle', 'bazuca', 'pistola'], llaves: 1 });
		expect(a.yo.progreso).toMatchObject({ xp: 9000, partidas: 30, bajas: 200 });
		const o = await pide('entrar/opciones'), b = await pide('entrar', { llave: a.k.entrar(o.d) });
		expect(b.codigo).toBe(200);
		expect((b.d as Entrada).yo).toEqual(a.yo);
		expect((b.d as Entrada).sesion).not.toBe(a.sesion);
		expect((await pide('yo', {}, (b.d as Entrada).sesion)).d).toEqual(a.yo as never);
	});
	test('una llave copiada, repetida, de otra página o sin cuenta no entra', async () => {
		const { pide, crear, reloj } = armar(), a = await crear('Ana');
		let o = await pide('entrar/opciones'); const buena = a.k.entrar(o.d);
		expect((await pide('entrar', { llave: buena })).codigo).toBe(200);
		expect((await pide('entrar', { llave: buena })).codigo).toBe(400);
		o = await pide('entrar/opciones'); const falsa = a.k.entrar(o.d); falsa.response.signature = Buffer.from(falsa.response.signature, 'base64url').fill(1, 10, 20).toString('base64url');
		expect((await pide('entrar', { llave: falsa })).codigo).toBe(400);
		o = await pide('entrar/opciones'); a.k.origen = 'https://trampa.prueba';
		expect((await pide('entrar', { llave: a.k.entrar(o.d) })).codigo).toBe(400);
		a.k.origen = CASA; o = await pide('entrar/opciones');
		expect((await pide('entrar', { llave: a.k.entrar(o.d) }, '', { origen: 'https://otro.prueba' })).codigo).toBe(400);
		o = await pide('entrar/opciones'); reloj.t += 6 * 60_000;
		expect((await pide('entrar', { llave: a.k.entrar(o.d) })).codigo).toBe(400);
		o = await pide('entrar/opciones');
		expect((await pide('entrar', { llave: new Llavero().entrar(o.d) })).codigo).toBe(404);
		expect((await pide('entrar', { llave: { response: {} } })).codigo).toBe(400);
	});
	test('el código para otro aparato sirve una vez y vence', async () => {
		const { pide, crear, reloj } = armar(), a = await crear('Ana'), da = async () => ((await pide('codigo', {}, a.sesion)).d as { codigo: string }).codigo;
		let k = await da();
		const r = await pide('codigo/usar', { codigo: ` ${k.slice(0, 4).toLowerCase()}-${k.slice(4)} ` });
		expect((r.d as Entrada).yo.codigo).toBe(a.yo.codigo);
		expect((await pide('codigo/usar', { codigo: k })).codigo).toBe(404);
		k = await da(); const otro = await da(); expect((await pide('codigo/usar', { codigo: k })).codigo).toBe(404);
		reloj.t += 301_000; expect((await pide('codigo/usar', { codigo: otro })).codigo).toBe(404);
	});
	test('adivinar códigos se corta pronto, y pedir sin parar también', async () => {
		const { pide } = armar(); let cortes = 0;
		for (let i = 0; i < 30; i++) if ((await pide('codigo/usar', { codigo: 'AAAAAAAA' })).codigo === 429) cortes++;
		expect(cortes).toBe(18);
		for (let i = 0; i < 100; i++) if ((await pide('yo', {}, '', { ip: '2' })).codigo === 429) cortes++;
		expect(cortes).toBeGreaterThanOrEqual(57);
	});
	test('otras páginas no pueden preguntar', async () => { const { pide, api } = armar(); expect((await pide('yo', {}, '', { origen: 'https://mala.prueba' })).codigo).toBe(403); expect((await api.atender(new Request('https://s.prueba/api/yo', { method: 'POST' }), 'yo', '1')).status).toBe(403); });
	test('salir cierra esa sesión, y salir de todo cierra las demás', async () => {
		const { pide, crear } = armar(), a = await crear('Ana'), k = ((await pide('codigo', {}, a.sesion)).d as { codigo: string }).codigo, b = (await pide('codigo/usar', { codigo: k })).d as Entrada;
		await pide('salir/todo', {}, a.sesion);
		expect((await pide('yo', {}, b.sesion)).codigo).toBe(401); expect((await pide('yo', {}, a.sesion)).codigo).toBe(200);
		await pide('salir', {}, a.sesion); expect((await pide('yo', {}, a.sesion)).codigo).toBe(401);
	});
});
describe('la cuenta', () => {
	test('nadie se pone lo que no ha abierto, ni un apodo feo', async () => {
		const { pide, crear } = armar(), a = await crear('Ana', { aspecto: 15, gala: SENCILLA.map(() => 4) });
		expect([a.yo.aspecto, a.yo.gala]).toEqual([3, SENCILLA]);
		const r = (await pide('yo/cambiar', { nombre: 'puta', aspecto: 2, gala: [9, 9, 9, 9, 9, 9, 1, 4, 5], visible: false }, a.sesion)).d as Ficha;
		expect(r).toMatchObject({ nombre: 'Invitado', aspecto: 2, gala: [0, 0, 0, 0, 0, 0, 1, 0, 5, 0, 0], visible: false });
	});
	test('lo jugado contra bots cuenta con tope diario y sin viajar en el tiempo', async () => {
		const { pide, crear, reloj } = armar(), a = await crear('Ana'), r = { ...resumenVacio('todos'), bajas: 25, cabezas: 9, segundos: 300, termina: true, gana: true, puesto: 1 };
		let xp = 0;
		expect((await pide('suelta', { modo: 'todos', resumen: r }, a.sesion)).codigo).toBe(200);
		expect((await pide('suelta', { modo: 'todos', resumen: r }, a.sesion)).codigo).toBe(429);
		for (let i = 0; i < 12; i++) { reloj.t += 300_000; const q = (await pide('suelta', { modo: 'todos', resumen: r }, a.sesion)).d as { p: { xp: number } }; xp = q.p.xp; }
		expect(xp).toBe(TOPE_SUELTO);
		reloj.t += 86_400_000; await pide('suelta', { modo: 'todos', resumen: r }, a.sesion);
		expect(((await pide('yo', {}, a.sesion)).d as Ficha).progreso.xp).toBeGreaterThan(TOPE_SUELTO);
		expect((await pide('traer', { progreso: { xp: 1e9 } }, a.sesion)).codigo).toBe(200);
		expect(((await pide('yo', {}, a.sesion)).d as Ficha).progreso.xp).toBe(TOPE_SUELTO * 2);
	});
	test('borrar no deja rastro en el archivo', async () => {
		const d = mkdtempSync(join(tmpdir(), 'cuentas-')), { pide, crear, c } = armar(join(d, 'c.db')), a = await crear('Zoraida'), b = await crear('Beto');
		await pide('amistad', { que: 'pedir', codigo: b.yo.codigo }, a.sesion); await pide('amistad', { que: 'pedir', codigo: a.yo.codigo }, b.sesion);
		expect(((await pide('amigos', {}, b.sesion)).d as Amigos).amigos.map((q) => q.nombre)).toEqual(['Zoraida']);
		const esta = () => readdirSync(d).some((f) => readFileSync(join(d, f)).includes('Zoraida'));
		expect(esta()).toBe(true);
		expect((await pide('borrar', {}, a.sesion)).codigo).toBe(400);
		expect((await pide('borrar', { seguro: 'borrar' }, a.sesion)).codigo).toBe(200);
		expect((await pide('yo', {}, a.sesion)).codigo).toBe(401);
		expect(((await pide('amigos', {}, b.sesion)).d as Amigos).amigos).toEqual([]);
		const o = await pide('entrar/opciones'); expect((await pide('entrar', { llave: a.k.entrar(o.d) })).codigo).toBe(404);
		c.cerrar(); expect(esta()).toBe(false);
	});
	test('se puede bajar todo lo que se sabe de uno, y no hay secretos', async () => {
		const { pide, crear } = armar(), a = await crear('Ana'), d = (await pide('datos', {}, a.sesion)).d as Record<string, unknown>;
		expect(Object.keys(d).sort()).toEqual(['amigos', 'armas', 'aspecto', 'bloqueados', 'castigo', 'codigo', 'compras', 'creada', 'gala', 'ligas', 'llaves', 'nombre', 'pedidos', 'progreso', 'revision', 'ultimaVisita', 'visible']);
		expect(JSON.stringify(d)).not.toContain(a.sesion);
	});
});
describe('amigos', () => {
	const yo = async (p: ReturnType<typeof armar>, s: string) => (await p.pide('amigos', {}, s)).d as Amigos, haz = (p: ReturnType<typeof armar>, s: string, que: string, codigo: string) => p.pide('amistad', { que, codigo }, s);
	test('pedir, aceptar y quitar', async () => {
		const p = armar(), a = await p.crear('Ana'), b = await p.crear('Beto');
		expect((await haz(p, a.sesion, 'pedir', 'ZZZZZZZ')).codigo).toBe(404); expect((await haz(p, a.sesion, 'pedir', a.yo.codigo)).codigo).toBe(400);
		await haz(p, a.sesion, 'pedir', b.yo.codigo.toLowerCase());
		expect((await yo(p, a.sesion)).pedidos.map((q) => q.nombre)).toEqual(['Beto']); expect((await yo(p, b.sesion)).piden.map((q) => q.nombre)).toEqual(['Ana']);
		await haz(p, b.sesion, 'pedir', a.yo.codigo);
		for (const s of [a.sesion, b.sesion]) { const l = await yo(p, s); expect([l.amigos.length, l.piden.length, l.pedidos.length]).toEqual([1, 0, 0]); }
		await haz(p, a.sesion, 'quitar', b.yo.codigo); expect((await yo(p, b.sesion)).amigos).toEqual([]);
	});
	test('a quien bloqueas no te vuelve a molestar ni se entera', async () => {
		const p = armar(), a = await p.crear('Ana'), b = await p.crear('Beto');
		await haz(p, a.sesion, 'pedir', b.yo.codigo); await haz(p, b.sesion, 'pedir', a.yo.codigo); await haz(p, b.sesion, 'bloquear', a.yo.codigo);
		expect((await yo(p, a.sesion)).amigos).toEqual([]);
		expect((await haz(p, a.sesion, 'pedir', b.yo.codigo)).codigo).toBe(200);
		expect((await yo(p, b.sesion)).piden).toEqual([]); expect((await yo(p, a.sesion)).pedidos.length).toBe(1);
		await haz(p, a.sesion, 'quitar', b.yo.codigo); expect((await yo(p, b.sesion)).bloqueados.length).toBe(1);
		await haz(p, b.sesion, 'quitar', a.yo.codigo); await haz(p, a.sesion, 'pedir', b.yo.codigo); expect((await yo(p, b.sesion)).piden.length).toBe(1);
	});
});
test('en una partida en línea el servidor revisa la ropa, suma la partida y dice dónde estás', async () => {
	const p = armar(), a = await p.crear('Ana', { progreso: { xp: 300 } }), b = await p.crear('Beto');
	await p.pide('amistad', { que: 'pedir', codigo: b.yo.codigo }, a.sesion); await p.pide('amistad', { que: 'pedir', codigo: a.yo.codigo }, b.sesion);
	const z = new Azar(5), casa = new Casa({ salas: 4 }, () => Math.floor(z.n() * 4294967296), () => {}, p.c), red = new RedFalsa(casa, 20, 0), mundos = new Map<string, Mundo>(), gano: Ganancia[] = [];
	p.c.donde = (c) => casa.donde(c);
	const av: Avisos = { empieza() {}, termina() {}, estado() {}, frase() {}, gente() {}, corrige() {}, gano(g) { gano.push(g); } };
	const l = new Linea(red.conectar, { nombre: 'Mentira', aspecto: 15, gala: [1, 9, 0, 0, 0, 0, 0, 0, 0], sesion: a.sesion }, (m) => { let q = mundos.get(m); if (!q) mundos.set(m, (q = new Mundo(MAPAS[m]()))); return q; }, av, red.luego);
	const pasa = (n: number) => { for (let i = 0; i < n; i++) { red.pasar(1000 / 60); casa.tic(); } };
	pasa(60);
	const s = [...casa.salas.values()][0], j = s.p.jugadores.find((q) => q.id === l.yo!.id)!;
	expect([j.nombre, j.aspecto, j.gala[0], j.gala[1]]).toEqual(['Ana', 3, 1, 0]);
	expect(((await p.pide('amigos', {}, b.sesion)).d as Amigos).amigos[0]).toMatchObject({ nombre: 'Ana', conectado: true, sala: s.codigo });
	await p.pide('yo/cambiar', { visible: false }, a.sesion);
	expect(((await p.pide('amigos', {}, b.sesion)).d as Amigos).amigos[0].conectado).toBeUndefined();
	const rival = s.p.jugadores.find((q) => q.bot)!;
	s.p.eventos = []; s.p.queda = 0.05;
	(s as unknown as { personas: Map<string, { cuaderno: { r: { bajas: number } } }> }).personas.forEach((q) => { q.cuaderno.r.bajas = 12; }); void rival;
	pasa(60);
	expect(gano.length).toBe(1); expect(gano[0].xp).toBeGreaterThan(120);
	expect(((await p.pide('yo', {}, a.sesion)).d as Ficha).progreso.xp).toBe(300 + gano[0].xp);
	l.salir(); pasa(30);
	expect(p.c.yo(p.c.deSesion(a.sesion)).progreso.xp).toBe(300 + gano[0].xp);
});
