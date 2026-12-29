// Qué tan duro es cada nivel para alguien que no es experto: tarda medio segundo en reaccionar y la mira le tiembla.
import { expect, test } from 'bun:test';
import { Azar } from '../src/nucleo/azar';
import { Bot, COMPANERO, NIVELES, type Nivel } from '../src/nucleo/bot';
import { Caminos } from '../src/nucleo/caminos';
import { mochila } from '../src/nucleo/datos';
import { Manada } from '../src/nucleo/manada';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS } from '../src/nucleo/mapas';
import { avanzar, crearPartida, meter, type Entrada } from '../src/nucleo/partida';
import { MODOS, zombisDe } from '../src/nucleo/reglas';

const NUEVO: Nivel = { reaccion: 0.75, tiembla: 0.12, gira: 3.4, vista: 45, pausa: 0.7 }, NIVEL = ['suave', 'normal', 'bravo'] as const;
const caminos = ['patio', 'casco', 'selva'].map((m) => new Caminos(new Mundo(MAPAS[m]())));
function jugar(nivel: (typeof NIVEL)[number], zombis: boolean, s: number) {
	const c = caminos[s % 3], z = new Azar(77 + s * 13), p = crearPartida(c.mundo, zombis ? zombisDe(nivel) : MODOS.todos, 1000 + s * 7), m = new Manada();
	const yo = meter(p, 'Yo', false, 0, mochila(['metralleta', 'escopeta', 'pistola'])), b = [new Bot(yo.id, NUEVO, 3 + s)];
	for (let i = 0; i < (zombis ? 1 : 7); i++) b.push(new Bot(meter(p, 'b' + i, true, 0, mochila([z.de(['metralleta', 'rifle', 'escopeta'] as const), z.de(['sniper', 'bazuca'] as const), 'pistola'])).id, zombis ? COMPANERO : NIVELES[nivel], s * 31 + i));
	for (let i = 0; i < 60 * 60 * 14 && !p.fin; i++) { const e = new Map<number, Entrada | Entrada[]>(); for (const q of b) e.set(q.id, q.decidir(p, c)); if (p.horda) m.decidir(p, c, e); avanzar(p, e); }
	return { yo, oleada: p.horda?.oleada ?? 0 };
}
test('contra bots, quien empieza sale parejo en normal y mandando en suave', () => {
	const [suave, normal, bravo] = NIVEL.map((n) => { let a = 0, b = 0; for (let s = 0; s < 6; s++) { const { yo } = jugar(n, false, s); a += yo.bajas; b += yo.muertes; } return a / b; });
	console.log(`bajas por cada caída: suave ${suave.toFixed(2)}, normal ${normal.toFixed(2)}, bravo ${bravo.toFixed(2)}`);
	expect(suave).toBeGreaterThan(1.2); expect(normal).toBeGreaterThan(0.7); expect(bravo).toBeLessThan(0.7);
	expect(suave).toBeGreaterThan(normal * 1.2); expect(normal).toBeGreaterThan(bravo * 1.4);
}, 60000);
test('contra los zombis el nivel sí se nota', () => {
	const [suave, normal, bravo] = NIVEL.map((n) => { let o = 0; for (let s = 0; s < 6; s++) o += jugar(n, true, s).oleada; return o / 6; });
	console.log(`oleada con un compañero: suave ${suave.toFixed(1)}, normal ${normal.toFixed(1)}, bravo ${bravo.toFixed(1)}`);
	expect(suave).toBeGreaterThan(normal + 1); expect(normal).toBeGreaterThan(bravo + 0.7); expect(normal).toBeGreaterThan(6);
}, 60000);
