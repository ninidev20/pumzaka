// ¿Es justo cada mapa? Diez partidas de bots por modo y se suman los puntos de cada lado (`bun run parejo [modo] [mapa]`; PARTIDAS=100 para estar seguro).
import { Bot, NIVELES } from '../src/nucleo/bot';
import { Caminos } from '../src/nucleo/caminos';
import { mochila } from '../src/nucleo/datos';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS, mapasDe } from '../src/nucleo/mapas';
import { avanzar, crearPartida, meter } from '../src/nucleo/partida';
import { MODOS } from '../src/nucleo/reglas';

const N = Number(process.env.PARTIDAS ?? 10), solo = process.argv[2], mapa = process.argv[3];
for (const modo of ['equipos', 'bandera', 'bola', 'swat', 'choques', 'territorios'] as const) if (!solo || solo === modo) for (const id of mapasDe(modo)) if (!mapa || mapa === id) {
	const c = new Caminos(new Mundo(MAPAS[id]())), lados = [0, 0], ventajas: number[] = [];
	let t = 0;
	for (let q = 0; q < N; q++) {
		const p = crearPartida(c.mundo, MODOS[modo], Number(process.env.DESDE ?? 100) + q), z = p.azar;
		const bots = Array.from({ length: MODOS[modo].plazas }, (_, i) => new Bot(meter(p, 'b' + i, true, i, mochila([z.de(['metralleta', 'rifle', 'escopeta'] as const), z.de(['sniper', 'bazuca'] as const), 'pistola'], MODOS[modo].con)).id, NIVELES.normal, 5 + i + q * 9));
		while (!p.fin && p.t < 60 * 800) avanzar(p, new Map(bots.map((b) => [b.id, b.decidir(p, c)])));
		lados[0] += p.puntos[0]; lados[1] += p.puntos[1]; t += p.t / 60; ventajas.push(p.puntos[0] - p.puntos[1]);
	}
	// Ventaja media por partida y su margen: con pocas partidas, una diferencia grande puede ser pura suerte.
	const m = (lados[0] - lados[1]) / N, margen = Math.sqrt(ventajas.reduce((a, v) => a + (v - m) ** 2, 0) / Math.max(1, N - 1) / N), k = Math.max(...lados) / Math.max(1, Math.min(...lados));
	console.log(`${modo.padEnd(8)} ${id.padEnd(6)} ${lados.join(' a ').padEnd(12)} ${Math.round(t / N)} s  ${m.toFixed(1)} ± ${margen.toFixed(1)}${k > 1.15 && Math.abs(m) > 3 * margen ? '   ← disparejo' : ''}`);
}
