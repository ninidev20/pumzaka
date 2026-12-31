import { expect, test } from 'bun:test';
import en from '../src/idiomas/en.json';
import { traductor } from '../src/idiomas/idioma';
import { BOCINAS } from '../src/nucleo/galas';
import { ARMAS } from '../src/nucleo/datos';
import { retosDe } from '../src/nucleo/progreso';
import { MODOS } from '../src/nucleo/reglas';
import { CARTAS } from '../src/nucleo/cartas';
import { OBRAS } from '../src/nucleo/obras';
import { TALLER, TEMAS, VENTAS } from '../src/nucleo/zombis';
import { FRASES, MOTIVOS } from '../src/red/cable';

const decir = traductor(en);
test('números, nombres y frases metidas dentro de otras', () => {
	const l: [string, string][] = [
		['Te faltan 3 partidas para entrar a una liga', '3 matches left to get a rank'], ['Vuelves en 1,4', 'Back in 1.4'], ['Te eliminó Doña Fe', 'Doña Fe took you out'], ['Tú tienes nuestra bandera', 'You have our flag'],
		['Sala ABCDE, solo con enlace · 32 ms', 'Room ABCDE, link only · 32 ms'], ['cambiar por tu escopeta', 'swap for your shotgun'], ['· 60 cuadros por segundo · dibuja al 100 %', '· 60 frames per second · drawing at 100 %'],
		['Te faltan 250 ninarios.', 'You need 250 more ninarios.'], ['Te fuiste de una partida. Puedes buscar otra en 5 min.', 'You left a match. You can search again in 5 min.'], [' Vuelves en 2 ', ' Back in 2 '], ['de 7 p. m. a 10 p. m., hora de Panamá', 'from 7 PM to 10 PM, Panama time'],
		['Un nombre raro', 'Un nombre raro'], ['12:30', '12:30'], ['', '']
	];
	for (const [a, b] of l) expect(decir(a)).toBe(b);
});
test('todo lo que sale de las reglas tiene su traducción', () => {
	const iguales = new Set(['SWAT', 'Sniper', 'Rifle', 'Sancocho', 'bot']), l = [...CARTAS.flatMap((c) => [c.nombre, c.que]), ...Object.values(OBRAS).flatMap((o) => [o.nombre, o.que]), ...Object.values(TEMAS).flatMap((t) => [t.nombre, t.que]).filter((t) => t !== 'Don Lunes'), ...TALLER.map((t) => t.que).filter(Boolean), ...Object.values(MODOS).flatMap((m) => [m.nombre, m.lema]), ...Object.values(ARMAS).map((a) => a.nombre), ...Object.values(VENTAS).flatMap((v) => [v.nombre, v.que]), ...FRASES, ...MOTIVOS, ...Array.from({ length: 200 }, (_, d) => retosDe(d)).flat().map((r) => r.texto)].filter((s) => s && !iguales.has(s));
	expect([...new Set(l.filter((s) => decir(s) === s))]).toEqual([]);
});
test('la bocina tiene un nombre claro en el armario y los controles', () => {
	expect(BOCINAS[0]).toBe('Bocina clásica');
	expect(decir(BOCINAS[0])).toBe('Classic horn');
	expect(decir('Bocina')).toBe('Horn');
	expect(decir('Tocar bocina')).toBe('Honk');
	expect(decir('El carro que manejas se pinta con lo tuyo. Toca la bocina con el botón Bocina.')).toBe('The vehicle you drive wears your paint. Honk with the Horn button.');
});
test('cada entrada lleva los mismos números y nombres en los dos idiomas', () => { for (const [k, v] of Object.entries(en)) for (const c of '#*') expect([k, v.split(c).length]).toEqual([k, k.split(c).length]); });
