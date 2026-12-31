import { expect, test } from 'bun:test';
import { empacar, muestra } from '../herramientas/empacar';
import { esprayDe, ponerArte } from '../src/arte/llega';
import { LADO, PINTADO, TELAS } from '../src/arte/pintas';
import { PERSONAJES } from '../src/juego/aspectos';
import { grabados, POR_CUADRO } from '../src/motor/animar';
import { Lienzo } from '../src/motor/pixeles';
import { DE_PAGA, PINTAS } from '../src/nucleo/galas';
import { vestible } from '../src/nucleo/progreso';
import { pagada, valen, VITRINA } from '../src/nucleo/tienda';
import { cosas, paquetes } from './cuenta-falsa';

test('cada pintura que se vende tiene su nombre, y ninguna se repite', () => {
	expect(new Set(VITRINA.map((a) => a.id)).size).toBe(VITRINA.length);
	expect(VITRINA.map((a) => a.pinta)).toEqual(PINTAS.map((_, i) => i).slice(DE_PAGA));
	expect(cosas.map((c) => c.id)).toEqual(VITRINA.map((a) => a.id));
});
test('lo de la tienda solo lo lleva quien lo tiene', () => {
	expect(pagada(DE_PAGA, [])).toBe(false);
	expect(pagada(DE_PAGA, ['tucan'])).toBe(true);
	expect(pagada(DE_PAGA + 1, ['tucan'])).toBe(false);
	const g = [DE_PAGA, 0, 0, 0, 0, 0, DE_PAGA, 0, 0, 0, 0];
	expect(vestible(1, 0, g, []).gala[0]).toBe(0);
	expect(vestible(1, 0, g, ['tucan']).gala[0]).toBe(DE_PAGA);
});
test('el precio en dólares nunca dice menos de lo que costaron las monedas', () => {
	expect(valen(500, paquetes)).toBe('$4.99');
	for (const p of paquetes) expect(Number(valen(p.monedas, paquetes).slice(1)) * 100).toBeGreaterThanOrEqual(p.centavos - 0.01);
	expect([1, 250, 251, 500, 750, 5500, 6000].map((n) => valen(n, paquetes))).toEqual(['$2.99', '$2.99', '$4.99', '$4.99', '$8.99', '$39.99', '$79.98']);
	expect(valen(100, [])).toBe('$0.00');
});
test('el arte llega empacado y reemplaza al relleno, punto por punto', async () => {
	// Con transparencias: su color también cuenta, porque es donde entra el tinte del arma.
	const dibujo = (n: number, w = 128, h = 64) => { const l = new Lienzo(w, h, [n, 20, 30], 0); l.caja(3, 4, 9, 5, [250, n, 7], 255); return l; }, antes = VITRINA.map((v) => PINTADO[v.pinta]);
	const t = empacar((pon) => ({ pintas: { 0: { trazo: [1, 1, 1], i: pon(dibujo(1)) }, [DE_PAGA]: { colores: [1, 2, 3], trazo: [1, 2, 0.5], brilla: 1, i: pon(dibujo(2)) } }, telas: [pon(dibujo(3, 64, 64))], esprais: pon(dibujo(4)), gente: [{ nombre: 'Uno', oficio: 'De prueba', dice: 'Hola' }], bailes: { 2: { cuadros: 1, v: Array(POR_CUADRO).fill(0) } } }));
	expect(await ponerArte(t)).toBe(true);
	expect([...PINTADO[0].pinta().d]).toEqual([...dibujo(1).d]);
	expect([...PINTADO[DE_PAGA].pinta().d]).toEqual([...dibujo(2).d]);
	expect(PINTADO[DE_PAGA]).toMatchObject({ colores: [1, 2, 3], trazo: [1, 2, 0.5], brilla: 1 });
	expect(PINTADO[DE_PAGA + 1]).toBe(antes[1]);
	expect([...TELAS[0]().d]).toEqual([...dibujo(3, 64, 64).d]);
	expect(esprayDe(0).w).toBe(LADO);
	expect([...esprayDe(0).d.slice(0, 4)]).toEqual([4, 20, 30, 0]);
	expect(PERSONAJES[0].nombre).toBe('Uno');
	expect(grabados[2].cuadros).toBe(1);
	delete grabados[2];
});
test('un paquete dañado no tumba nada', async () => { for (const t of ['', '%%%', 'AAAA', btoa('hola')]) expect(await ponerArte(t)).toBe(false); });
test('la muestra se nota', () => { const l = new Lienzo(128, 64, [10, 10, 10], 0), n = [...muestra(l).d].filter((v, i) => i % 4 === 0 && v === 255).length; expect(n).toBeGreaterThan(400); });
