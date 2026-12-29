import { describe, expect, test } from 'bun:test';
import { anotar, libretaDe, libretaNueva, nubeDe, total, unir, type Libreta, type Nube } from '../src/juego/libreta';
import { ARMAS_BASE } from '../src/nucleo/datos';
import { SENCILLA } from '../src/nucleo/galas';
import { nivelDe, progresoDe, resumenVacio, retosDe, sumar } from '../src/nucleo/progreso';

const DIA = 20800, puesto = (nombre: string, aspecto = 0) => ({ nombre, aspecto, gala: SENCILLA, armas: ARMAS_BASE });
const juega = (l: Libreta, bajas: number, dia = DIA) => { const antes = total(l); return anotar(l, antes, sumar(antes, { ...resumenVacio('todos'), bajas, termina: true, segundos: 60 }, dia).p); };
/** Una cuenta: lee, junta y guarda, como hace el juego. */
function entra(n: { nube: Nube }, l: Libreta, p = puesto('A'), ahora = Date.now()) { const u = unir(n.nube, l, p, ahora); if (u.cambia) n.nube = nubeDe(JSON.parse(JSON.stringify(u.nube)), ahora); return u.libreta; }

describe('lo ganado en varios aparatos', () => {
	test('lo que ya había en el navegador pasa entero a la cuenta', () => {
		const c = { nube: nubeDe(null) }, l = juega({ ...libretaNueva(), mio: progresoDe({ xp: 5000, partidas: 20, bajas: 90, ganadas: 7 }) }, 10), q = entra(c, l);
		expect(total(q)).toEqual(total(l)); expect(c.nube.partes[l.id].xp).toBe(total(l).xp); expect(q.de).toBe(c.nube.id);
	});
	test('dos aparatos se suman, y juntar muchas veces no duplica', () => {
		const c = { nube: nubeDe(null) }; let a = juega(libretaNueva(), 12), b = juega(juega(libretaNueva(), 5), 8); const debe = total(a).xp + total(b).xp;
		for (let i = 0; i < 4; i++) { a = entra(c, a); b = entra(c, b); }
		expect([total(a).xp, total(b).xp]).toEqual([debe, debe]); expect(total(a).partidas).toBe(3);
		a = entra(c, juega(a, 3)); b = entra(c, b); expect(total(b)).toEqual(total(a)); expect(total(a).partidas).toBe(4);
	});
	test('jugar sin red en los dos a la vez no pierde nada', () => {
		const c = { nube: nubeDe(null) }; let a = entra(c, juega(libretaNueva(), 9)), b = entra(c, libretaNueva()); const antes = total(b).xp;
		const a2 = juega(a, 10), b2 = juega(b, 6), debe = antes + (total(a2).xp - total(a).xp) + (total(b2).xp - total(b).xp);
		a = entra(c, a2); b = entra(c, b2); a = entra(c, a); expect(total(a).xp).toBe(debe); expect(total(b).xp).toBe(debe);
	});
	test('un reto ya cumplido hoy en un aparato no se paga otra vez en otro', () => {
		const c = { nube: nubeDe(null) }, dia = Array.from({ length: 400 }, (_, i) => DIA + i).find((d) => retosDe(d).some((r) => r.texto === 'Tumba a 15 rivales'))!, i = retosDe(dia).findIndex((r) => r.meta === 15);
		const a = entra(c, juega(libretaNueva(), 15, dia)), b = entra(c, libretaNueva()); expect(total(a).retos[i]).toBe(15); expect(total(b).retos[i]).toBe(15);
		expect(sumar(total(b), { ...resumenVacio('todos'), bajas: 15 }, dia).g.retos).not.toContain('Tumba a 15 rivales');
	});
	test('si la respuesta se pierde después de guardar, volver a entrar da lo mismo', () => {
		const c = { nube: nubeDe(null) }, l = juega(libretaNueva(), 11); entra(c, l); expect(total(entra(c, l))).toEqual(total(l));
	});
	test('vale lo último que escogiste, y al entrar por primera vez manda la cuenta', () => {
		const c = { nube: nubeDe(null) }; let a = entra(c, { ...libretaNueva(), cuando: 1000 }, puesto('Yuyito', 4), 2000);
		const u = unir(c.nube, { ...libretaNueva(), cuando: 9000 }, puesto('', 0), 9500); expect(u.viste?.nombre).toBe('Yuyito');
		let b = u.libreta; b = entra(c, { ...b, cuando: 12000 }, puesto('Yuyita', 1), 12001); expect(c.nube.puesto?.nombre).toBe('Yuyita');
		expect(unir(c.nube, a, puesto('Yuyito', 4), 13000).viste?.aspecto).toBe(1); a = entra(c, a, puesto('Yuyita', 1)); expect(nivelDe(total(b).xp).nivel).toBe(1);
	});
	test('lo dañado no rompe y lo que no se conoce no se borra', () => {
		const n = nubeDe({ id: 'abcd1234', partes: { zzzz: { xp: 'mucho' }, '__proto__': 1, 'a b': {} }, puesto: { nombre: 3 }, delFuturo: [1, 2] });
		expect(n.partes).toEqual({ zzzz: progresoDe(null) }); expect(n.puesto).toBeNull(); expect(unir(n, libretaNueva(), puesto('A')).nube.delFuturo).toEqual([1, 2]);
		for (const x of [null, 4, 'x', [], { id: '<b>', mio: [], cuando: Infinity }]) expect(libretaDe(x).id).toMatch(/^[a-z0-9]{4,20}$/);
	});
});
