import { expect, test } from 'bun:test';
import { HUESOS, personaje } from '../src/motor/modelos';

test('el detalle conserva el cuerpo y los huesos, sin desbordar los índices WebGL 1', () => {
	for (let n = 0; n < 6; n++) {
		const base = personaje(n), alta = personaje(n, true);
		expect(alta.v.slice(0, base.v.length)).toEqual(base.v);
		expect(alta.i.slice(0, base.i.length)).toEqual(base.i);
		expect(alta.i.length > base.i.length).toBe(n < 4);
		expect(alta.v.every(Number.isFinite)).toBe(true);
		expect(alta.i.every(i => i >= 0 && i < 65536 && i < alta.v.length / 12)).toBe(true);
		for (let i = base.v.length + 10; i < alta.v.length; i += 12)
			expect(alta.v[i] >= 0 && alta.v[i] < HUESOS).toBe(true);
	}
});
