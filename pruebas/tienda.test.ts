import { expect, test } from 'bun:test';
import { empacar, muestra } from '../herramientas/empacar';
import { esprayDe, ponerArte } from '../src/arte/llega';
import { LADO, PINTADO, TELAS } from '../src/arte/pintas';
import { PERSONAJES } from '../src/juego/aspectos';
import { grabados, POR_CUADRO } from '../src/motor/animar';
import { Lienzo } from '../src/motor/pixeles';
import { vestible } from '../src/nucleo/progreso';
import { CARNAVAL, casillas, diaDelPase, hayPase, type Pase } from '../src/nucleo/pase';
import { nombreDe } from '../src/juego/nombres';
import { BAILES, BOCINAS, DE_PAGA, EFECTOS, ESPRAIS, esGente, G, galaDeBot, PINTAS, SENCILLA } from '../src/nucleo/galas';
import { nivelPara } from '../src/nucleo/progreso';
import { premioDe, tuya, valen, VITRINA } from '../src/nucleo/tienda';
import { cosas, paquetes } from './cuenta-falsa';

test('cada pintura que se vende tiene su nombre, y ninguna se repite', () => {
	expect(new Set(VITRINA.map((a) => a.id)).size).toBe(VITRINA.length);
	expect(VITRINA.map((a) => a.pinta)).toEqual(PINTAS.map((_, i) => i).slice(DE_PAGA, 20));
	expect(cosas.map((c) => c.id)).toEqual(VITRINA.map((a) => a.id));
});
test('lo de la tienda solo lo lleva quien lo tiene', () => {
	expect(tuya('pinta', DE_PAGA, [])).toBe(false);
	expect(tuya('pinta', DE_PAGA, ['tucan']) && tuya('carro', DE_PAGA, ['tucan'])).toBe(true);
	expect(tuya('pinta', DE_PAGA + 1, ['tucan'])).toBe(false);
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

const pase = (mas: Partial<Pase> = {}): Pase => ({ ...CARNAVAL, hoy: 1, desde: 0, hasta: 30 * 86400000, tiene: false, recogidos: [], listos: [], ...mas });
test('el pase tiene un premio fijo cada día, y todos existen y nadie los gana jugando', () => {
	const p = casillas(pase(), 'p'), l = casillas(pase(), 'l'), todas = [...p, ...l];
	expect(p.map((c) => c.dia)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
	expect(l).toHaveLength(10);
	expect(l.find(c => c.dia === 30)?.monedas).toBe(50);
	const cosas = todas.flatMap((c) => c.cosa ?? []);
	expect(new Set(cosas.map(nombreDe)).size).toBe(cosas.length);
	const hay = { pinta: PINTAS.length, baile: BAILES.length, efecto: EFECTOS.length, espray: ESPRAIS.length, bocina: BOCINAS.length } as Record<string, number>;
	for (const c of cosas) { expect(c.tipo === 'gente' ? esGente(c.n) : c.n < hay[c.tipo]).toBe(true); expect([c, nivelPara(c.tipo, c.n)]).toEqual([c, 0]); }
	// Y al revés: nada nuevo queda sin manera de conseguirse.
	const suelto = (t: string) => cosas.filter((c) => c.tipo === t).map((c) => c.n).sort((a, b) => a - b);
	expect(suelto('pinta')).toEqual([20, 21, 22, 23, 24, 25, 26]);
	expect([suelto('gente'), suelto('espray')]).toEqual([[16, 17, 18, 19, 20, 21, 22, 23], [8, 9, 10, 11, 12, 13, 14, 15]]);
	for (const t of ['baile', 'efecto', 'bocina']) expect(suelto(t)).toEqual([5, 6, 7, 8]);
});
test('un premio solo se lleva cuando es tuyo', () => {
	const g = SENCILLA.map((v, i) => (i === G.espray ? 9 : i === G.baile ? 6 : i === G.carro ? 21 : v));
	expect(vestible(99, 18, g, [])).toEqual({ aspecto: 2, gala: SENCILLA });
	expect(vestible(1, 18, g, ['gente-18', 'espray-9', 'baile-6', 'pinta-21'])).toEqual({ aspecto: 18, gala: g });
	for (let i = 0; i < 300; i++) expect(vestible(99, 0, galaDeBot(i)).gala).toEqual(galaDeBot(i));
});
test('un premio que esta versión no conoce no rompe nada', () => {
	expect([premioDe('sombrero-3'), premioDe('pinta-'), premioDe(50)]).toEqual([null, null, null]);
	expect(casillas(pase({ dias: [['sombrero-3'], [50], ['pinta-21', 'espray-8']] }), 'p').map((c) => c.k)).toEqual(['p2', 'p3']);
});
test('el pase se ve mientras corre, o si queda algo tuyo por recoger', () => {
	expect([hayPase(null), hayPase(pase({ hoy: 0 })), hayPase(pase({ hoy: 30 })), hayPase(pase({ hoy: 31 })), hayPase(pase({ hoy: 31, listos: ['p3'] }))]).toEqual([false, true, true, false, true]);
});

test('Fundador solo se obtiene con el primer pase, desde el día uno', () => {
	expect(CARNAVAL.id).toBe('pase-1');
	expect(CARNAVAL.dias[0][0]).toBe('pinta-21');
	expect(PINTAS[21]).toBe('Fundador');
	expect(VITRINA.some((a) => a.pinta === 21)).toBe(false);
	expect(CARNAVAL.dias.some((d) => d[1] === 'pinta-21')).toBe(false);
	const gala = SENCILLA.map((v, i) => i === 0 || i === G.carro ? 21 : v);
	expect(vestible(999, 0, gala).gala[0]).toBe(0);
	expect(vestible(1, 0, gala, ['pinta-21']).gala).toEqual(gala);
});

test('el pase permanente sigue disponible un año después, incluso sin premios pendientes', () => {
	for (const tiene of [false, true]) {
		const p = pase({ hoy: 365, hasta: 0, tiene });
		expect(hayPase(p)).toBe(true);
		expect(diaDelPase(p)).toBe(30);
		expect(p.listos).toEqual([]);
	}
	expect(diaDelPase(pase({ hoy: 7, hasta: 0 }))).toBe(7);
	expect(diaDelPase(pase({ hoy: 31 }))).toBe(31);
});
