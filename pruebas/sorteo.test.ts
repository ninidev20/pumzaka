import { describe, expect, test } from 'bun:test';
import { Sorteo } from '../src/juego/sorteo';
import { leer } from '../src/juego/ajustes';
import { MODOS } from '../src/nucleo/reglas';

const azar = (n: number) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
describe('lo que sea', () => {
	test('salen todos los modos antes de repetir, y ninguno dos veces seguidas', () => {
		for (let k = 1; k <= 40; k++) {
			const s = new Sorteo(azar(k * 977)), n = Object.keys(MODOS).length, l = Array.from({ length: n * 4 }, () => s.modo());
			for (let i = 0; i < l.length; i += n) expect(new Set(l.slice(i, i + n)).size).toBe(n);
			for (let i = 1; i < l.length; i++) expect(l[i]).not.toBe(l[i - 1]);
		}
	});
	test('tres armas distintas, y siempre una que sirve para todo', () => {
		for (let k = 1; k <= 60; k++) { const a = new Sorteo(azar(k * 31)).armas(); expect(new Set(a).size).toBe(3); expect(['metralleta', 'rifle', 'escopeta']).toContain(a[0]); }
	});
	test('queda guardado, y viene apagado', () => { expect(leer(null).azar).toBe(false); expect(leer('{"azar":true}').azar).toBe(true); expect(leer('{"azar":"si"}').azar).toBe(false); });
});
