import { describe, expect, test } from 'bun:test';
import { Llavero } from '../herramientas/llavero';
import { Api } from '../servidor/api';
import { Cuentas } from '../servidor/cuentas';
import { CobroEnsayo, Tienda } from '../servidor/tienda';
import { Bot, NIVELES } from '../src/nucleo/bot';
import { Caminos } from '../src/nucleo/caminos';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS } from '../src/nucleo/mapas';
import { avanzar, crearPartida, meter } from '../src/nucleo/partida';
import { MODOS } from '../src/nucleo/reglas';
import { DE_PAGA, G, galaDeBot, PINTAS, SENCILLA, TIPOS } from '../src/nucleo/galas';
import { TODO, vestible } from '../src/nucleo/progreso';
import { DEVOLVER, pagada, precio, TOPE_MES, VITRINA } from '../src/nucleo/tienda';
import type { Ficha, Recibo, Tienda as Vista } from '../src/red/cuenta';

const CASA = 'https://juego.prueba', dia = 86_400_000;
async function armar() {
	const reloj = { t: Date.UTC(2026, 11, 26, 18) }, c = new Cuentas(undefined, () => reloj.t), cobro = new CobroEnsayo(() => CASA), notas: string[] = [], t = new Tienda(c.db, cobro, () => reloj.t, (q) => notas.push(q)), api = new Api(c, [CASA], () => reloj.t, t);
	const pide = async (que: string, d: object = {}, sesion = '') => { reloj.t += 1000; const r = await api.atender(new Request(`${CASA}/api/${que}`, { method: 'POST', headers: { origin: CASA, 'content-type': 'application/json', ...(sesion ? { authorization: 'Bearer ' + sesion } : {}) }, body: JSON.stringify(d) }), que, '1.1.1.1'); return { s: r.status, d: (await r.json()) as never as { error?: string } & Vista & Recibo & Ficha & { url: string } }; };
	const crear = async () => { const k = new Llavero(CASA), o = (await pide('crear/opciones', { nombre: 'Ana' })).d; return ((await pide('crear', { llave: k.crear(o as never), nombre: 'Ana' })).d as never as { sesion: string }).sesion; };
	const paga = (compra: string, centavos: number, ref?: string) => { const a = cobro.avisar('pagada', compra, centavos, ref); return t.aviso(a.cabezas, a.cuerpo); };
	return { reloj, c, cobro, t, pide, crear, paga, notas };
}
const [tucan, casete] = VITRINA, armas = (n: number) => SENCILLA.map((v, i) => (i < TIPOS.length ? n : v));

describe('lo que se vende', () => {
	test('la vitrina, los nombres y las pinturas cuadran, y nada se vende y se gana a la vez', () => {
		expect(VITRINA.length).toBe(PINTAS.length - DE_PAGA); expect(new Set(VITRINA.map((a) => a.id)).size).toBe(VITRINA.length);
		for (const a of VITRINA) { expect(TODO.some((q) => (q.tipo === 'pinta' || q.tipo === 'carro') && q.n === a.pinta)).toBe(false); expect(a.centavos).toBeGreaterThan(0); expect(a.centavos).toBeLessThanOrEqual(TOPE_MES); }
		for (let i = 0; i < 200; i++) expect(Math.max(...galaDeBot(i))).toBeLessThan(DE_PAGA);
		expect(precio(199)).toBe('$1.99');
	});
	test('solo quien la compró se la pone, y abre en armas y carros a la vez', () => {
		const g = armas(tucan.pinta); g[G.carro] = tucan.pinta;
		expect(vestible(999, 0, g).gala).toEqual(SENCILLA); expect(vestible(1, 0, g, [tucan.id]).gala).toEqual(g); expect(vestible(1, 0, g, [casete.id]).gala).toEqual(SENCILLA); expect(pagada(3, [])).toBe(true);
	});
	test('con todo comprado o sin nada, la misma partida sale igual', () => {
		const juega = (viste: boolean) => {
			const m = new Mundo(MAPAS.chatarra()), c = new Caminos(m), p = crearPartida(m, MODOS.choques, 21), b = Array.from({ length: 10 }, (_, i) => { const j = meter(p, 'b' + i, true, 0); j.gala = viste ? SENCILLA.map((_v, k) => (k < TIPOS.length || k === G.carro ? DE_PAGA + (i % 10) : 0)) : SENCILLA; return new Bot(j.id, NIVELES.normal, i); });
			for (let t = 0; t < 60 * 45; t++) avanzar(p, new Map(b.map((q) => [q.id, q.decidir(p, c)])));
			return p.jugadores.map((j) => [j.x, j.z, j.vida, j.bajas, j.muertes]);
		};
		const a = juega(false); expect(juega(true)).toEqual(a); expect(a.some((q) => q[3] > 0)).toBe(true);
	}, 30000);
});

describe('comprar', () => {
	test('se paga, llega sola, sale el recibo y se puede llevar puesta', async () => {
		const { pide, crear, paga } = await armar(), s = await crear();
		expect((await pide('yo/cambiar', { gala: armas(tucan.pinta) }, s)).d.gala).toEqual(SENCILLA);
		const o = await pide('tienda/comprar', { articulo: tucan.id, centavos: tucan.centavos }, s); expect(o.s).toBe(200); expect(o.d.url).toStartWith(CASA + '/cobro/ensayo?d=');
		expect((await pide('tienda/compra', { compra: o.d.compra }, s)).d.estado).toBe('abierta'); expect((await pide('yo', {}, s)).d.compradas).toEqual([]);
		expect(await paga(o.d.compra, tucan.centavos)).toBe(true); expect(await paga(o.d.compra, tucan.centavos)).toBe(true);
		const v = (await pide('tienda', {}, s)).d; expect(v.recibos.length).toBe(1); expect(v.recibos[0]).toMatchObject({ nombre: 'Tucán', centavos: tucan.centavos, estado: 'pagada' });
		expect((await pide('yo/cambiar', { gala: armas(tucan.pinta) }, s)).d.gala).toEqual(armas(tucan.pinta));
		expect((await pide('tienda/comprar', { articulo: tucan.id, centavos: tucan.centavos }, s)).s).toBe(409);
	});
	test('devolver regresa el dinero, quita la pintura y no se puede hacer dos veces', async () => {
		const { pide, crear, paga, cobro, reloj, c } = await armar(), s = await crear(), compra = async (i: number) => { const a = VITRINA[i], o = (await pide('tienda/comprar', { articulo: a.id, centavos: a.centavos }, s)).d; await paga(o.compra, a.centavos); return o.compra; };
		const id = await compra(0); await pide('yo/cambiar', { gala: armas(tucan.pinta) }, s);
		cobro.falla = true; expect((await pide('tienda/devolver', { compra: id }, s)).s).toBe(502); expect((await pide('yo', {}, s)).d.compradas).toEqual([tucan.id]); cobro.falla = false;
		const dos = await Promise.all([pide('tienda/devolver', { compra: id }, s), pide('tienda/devolver', { compra: id }, s)]); expect(dos.map((q) => q.s).sort()).toEqual([200, 409]); expect(cobro.devueltos.length).toBe(1);
		const y = (await pide('yo', {}, s)).d; expect(y.compradas).toEqual([]); expect(y.gala).toEqual(SENCILLA); expect(c.ropa(c.deSesion(s), 0, armas(tucan.pinta)).gala).toEqual(SENCILLA);
		const tarde = await compra(1); reloj.t += (DEVOLVER.dias + 1) * dia; expect((await pide('tienda/devolver', { compra: tarde }, s)).s).toBe(403);
		for (let i = 2; i < 4; i++) expect((await pide('tienda/devolver', { compra: await compra(i) }, s)).s).toBe(200);
		expect((await pide('tienda/devolver', { compra: await compra(4) }, s)).s).toBe(403);
	});
	test('un aviso falso, con otro precio o repetido no regala nada', async () => {
		const { t, cobro, pide, crear, paga, notas } = await armar(), s = await crear(), abre = async () => (await pide('tienda/comprar', { articulo: tucan.id, centavos: tucan.centavos }, s)).d.compra;
		const id = await abre(), a = cobro.avisar('pagada', id, tucan.centavos); expect(await t.aviso(new Headers({ 'x-firma': 'f'.repeat(64) }), a.cuerpo)).toBe(false); expect(await t.aviso(a.cabezas, a.cuerpo.replace('199', '1'))).toBe(false); expect(await t.aviso(new Headers(), a.cuerpo)).toBe(false);
		expect(await paga(id, 1)).toBe(true); expect((await pide('yo', {}, s)).d.compradas).toEqual([]); expect(notas).toEqual(['cobro con otro precio']);
		const b = await abre(), c = await abre(); await paga(b, tucan.centavos); await paga(c, tucan.centavos); expect(cobro.devueltos).toEqual(['ens_' + c]); expect((await pide('yo', {}, s)).d.compradas).toEqual([tucan.id]);
		await paga(b, tucan.centavos, 'otra'); expect(cobro.devueltos.length).toBe(2);
		const v = cobro.avisar('devuelta', b, tucan.centavos); await t.aviso(v.cabezas, v.cuerpo); expect((await pide('yo', {}, s)).d.compradas).toEqual([]);
	});
	test('hace falta cuenta, el precio que viste manda y hay un tope al mes', async () => {
		const { pide, crear, paga, reloj, cobro } = await armar(), s = await crear();
		expect((await pide('tienda')).d.articulos.length).toBe(VITRINA.length); expect((await pide('tienda/comprar', { articulo: tucan.id, centavos: tucan.centavos })).s).toBe(401);
		expect((await pide('tienda/comprar', { articulo: tucan.id, centavos: 1 }, s)).s).toBe(409); expect((await pide('tienda/comprar', { articulo: 'oro', centavos: 1 }, s)).s).toBe(404);
		cobro.falla = true; expect((await pide('tienda/comprar', { articulo: tucan.id, centavos: tucan.centavos }, s)).s).toBe(502); cobro.falla = false;
		const total = VITRINA.reduce((n, a) => n + a.centavos, 0); for (const a of VITRINA) { const o = await pide('tienda/comprar', { articulo: a.id, centavos: a.centavos }, s); expect(o.s).toBe(200); await paga(o.d.compra, a.centavos); reloj.t += 60_000; }
		expect(total).toBeLessThan(TOPE_MES);
	});
	test('otra persona no ve ni devuelve lo tuyo; al borrar la cuenta el recibo queda sin dueño y un pago tarde se devuelve solo', async () => {
		const { pide, crear, paga, c, cobro } = await armar(), s = await crear(), otro = await crear(), o = (await pide('tienda/comprar', { articulo: tucan.id, centavos: tucan.centavos }, s)).d.compra, p = (await pide('tienda/comprar', { articulo: casete.id, centavos: casete.centavos }, s)).d.compra;
		await paga(o, tucan.centavos); expect((await pide('tienda/compra', { compra: o }, otro)).s).toBe(404); expect((await pide('tienda/devolver', { compra: o }, otro)).s).toBe(404);
		await pide('borrar', { seguro: 'borrar' }, s); expect(c.db.query('SELECT cuenta, estado FROM compras WHERE id = ?').get(o)).toEqual({ cuenta: null, estado: 'pagada' });
		await paga(p, casete.centavos); expect(cobro.devueltos).toEqual(['ens_' + p]);
	});
	test('la página de ensayo hace el camino completo', async () => {
		const { pide, crear, cobro, t } = await armar(), s = await crear(), o = (await pide('tienda/comprar', { articulo: tucan.id, centavos: tucan.centavos }, s)).d, h = await cobro.pagina(new Request(o.url), t);
		expect(await h.text()).toContain('Aquí no se cobra nada'); expect((await cobro.pagina(new Request(o.url.slice(0, -1) + '0x'), t)).status).toBe(404);
		const v = await cobro.pagina(new Request(o.url, { method: 'POST', body: new URLSearchParams({ que: 'paga' }) }), t); expect(v.headers.get('location')).toBe(`${CASA}/?compra=${o.compra}`); expect((await pide('yo', {}, s)).d.compradas).toEqual([tucan.id]);
	});
});
