import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Llavero } from '../herramientas/llavero';
import { guardar, restaurar } from '../herramientas/respaldo';
import { Guardia } from '../herramientas/vigila';
import { Cuentas } from '../servidor/cuentas';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS } from '../src/nucleo/mapas';
import { enchufar } from '../src/red/enchufe';
import { Linea } from '../src/red/linea';

const casas: Bun.Subprocess[] = [], d = mkdtempSync(join(tmpdir(), 'mudanza-'));
afterAll(() => casas.forEach((c) => c.kill()));
async function monta(puerto: number, base: string) {
	const s = Bun.spawn(['bun', 'servidor/index.ts'], { env: { ...process.env, PUERTO: String(puerto), CUENTAS: base }, stdout: 'ignore', stderr: 'inherit' }); casas.push(s);
	for (let i = 0; i < 60; i++) { if (await fetch(`http://localhost:${puerto}/salud`).then((r) => r.ok, () => false)) return s; await Bun.sleep(100); }
	throw new Error('no arrancó');
}
const pide = async (puerto: number, que: string, cuerpo: object, sesion = '') => (await fetch(`http://localhost:${puerto}/api/${que}`, { method: 'POST', headers: { origin: `http://localhost:${puerto}`, 'content-type': 'application/json', ...(sesion ? { authorization: 'Bearer ' + sesion } : {}) }, body: JSON.stringify(cuerpo) })).json() as Promise<Record<string, any>>;

test('mudanza: se copia, se muda a otro servidor y todo sigue ahí', async () => {
	const a = join(d, 'a.db'), b = join(d, 'b.db'), uno = await monta(8841, a), k = new Llavero('http://localhost:8841');
	const { sesion } = await pide(8841, 'crear', { llave: k.crear((await pide(8841, 'crear/opciones', { nombre: 'Yuyito' })) as never), nombre: 'Yuyito', progreso: { xp: 2345, partidas: 9 } });
	expect(sesion).toHaveLength(43);
	// Jugando mientras se apaga: le avisa y lo ganado queda.
	let por = ''; const m = new Mundo(MAPAS.patio()), l = new Linea(enchufar('ws://localhost:8841/partida'), { nombre: 'x', aspecto: 0, modo: 'todos', sesion }, (id) => (id === 'patio' ? m : new Mundo(MAPAS[id]())), { empieza() {}, termina() {}, estado(e, p) { if (e === 'cerrada') por = p ?? ''; }, frase() {}, gente() {}, corrige() {} });
	for (let i = 0; i < 40 && l.estado !== 'jugando'; i++) await Bun.sleep(50);
	expect(l.estado).toBe('jugando');
	const viva = guardar(a, join(d, 'copias')); expect(viva.hay.cuentas).toBe(1);
	uno.kill('SIGTERM'); expect(await uno.exited).toBe(0); await Bun.sleep(100); expect(por).toBe('reinicio');
	const copia = guardar(a, join(d, 'copias'), 14, new Date(Date.now() + 5000)); expect(restaurar(copia.nombre, b)).toEqual(copia.hay);
	expect(() => restaurar(copia.nombre, b)).toThrow('ya existe');
	await monta(8842, b);
	const yo = await pide(8842, 'yo', {}, sesion); expect(yo.nombre).toBe('Yuyito'); expect(yo.progreso.xp).toBe(2345); expect(yo.llaves).toBe(1);
}, 30000);

describe('copias', () => {
	test('una copia dañada no se restaura y las viejas se botan, pero siempre quedan tres', () => {
		const base = join(d, 'c.db'), dir = join(d, 'viejas'), c = new Cuentas(base); c.cerrar();
		for (let i = 0; i < 6; i++) guardar(base, dir, 14, new Date(Date.UTC(2026, 0, 1 + i * 10)));
		expect(readdirSync(dir).sort().map((f) => f.slice(8, 18))).toEqual(['2026-01-31', '2026-02-10', '2026-02-20']);
		const mala = join(dir, 'mala.gz'); writeFileSync(mala, Bun.gzipSync(new Uint8Array(9000).fill(7))); expect(() => restaurar(mala, join(d, 'x.db'))).toThrow();
	});
	test('la guardia avisa a la segunda falla, una vez, y cuando vuelve', () => {
		const g = new Guardia(), bien = { bien: true, tarde: 0, msPorTic: 1 }; expect([bien, null, null, null, bien, bien].map((s) => g.mira(s))).toEqual(['', '', expect.stringContaining('se cayó'), '', expect.stringContaining('volvió'), '']);
		expect([null, bien, null, bien].map((s) => g.mira(s)).join('')).toBe('');
		const lento = [1, 2, 3, 4, 5, 6].map((n) => g.mira({ bien: true, tarde: n * 100, msPorTic: 9, gente: 80 })); expect(lento.filter(Boolean)).toEqual([expect.stringContaining('lento con 80')]);
	});
});
