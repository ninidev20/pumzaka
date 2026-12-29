// Zombis: lo que se pone en el campo, el taller por niveles, escoger una de tres y las oleadas distintas.
import { describe, expect, test } from 'bun:test';
import { C, carta, CARTAS, mano, TOPE } from '../src/nucleo/cartas';
import { Caminos } from '../src/nucleo/caminos';
import { ARMAS } from '../src/nucleo/datos';
import { Manada } from '../src/nucleo/manada';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS, mapasDe } from '../src/nucleo/mapas';
import { CLASES_OBRA, noPone, OBRAS, sitioObra } from '../src/nucleo/obras';
import { avanzar, crearPartida, meter, QUIETO, recargaDe, type Entrada, type Jugador, type Partida } from '../src/nucleo/partida';
import { MODOS } from '../src/nucleo/reglas';
import { nivelDe, precioDe, TALLER, temaDe, vidaDe } from '../src/nucleo/zombis';
import { Escribe, escribirComun, escribirFoto, Lee, leerFoto } from '../src/red/cable';

const c = new Caminos(new Mundo(MAPAS.patio()));
const armar = (n = 1) => { const p = crearPartida(c.mundo, MODOS.zombis, 5); for (let i = 0; i < n; i++) Object.assign(meter(p, 'j' + i, false, i), { protegido: 0, puntos: 20000 }); p.horda!.descanso = 1e9; avanzar(p, new Map()); return { p, l: p.jugadores.filter((j) => !j.zombi) }; };
const pasar = (p: Partida, tics: number, e: Partial<Entrada> = {}, m?: Manada) => { const l: string[] = []; for (let i = 0; i < tics && !p.fin; i++) { const q = new Map<number, Entrada | Entrada[]>(p.jugadores.filter((j) => !j.zombi).map((j) => [j.id, { ...QUIETO, giro: j.giro, ...e }])); m?.decidir(p, c, q); avanzar(p, q); for (const v of p.eventos) l.push(v.tipo === 'obra' ? v.que : v.tipo); } return l; };
const zombi = (p: Partida, x: number, z: number, mas: Partial<Jugador> = {}) => Object.assign(p.jugadores.find((j) => j.zombi && !j.vivo)!, { zombi: 1, vivo: true, vida: 60, vidaMax: 60, x, y: 0, z, vx: 0, vz: 0, giro: Math.PI, saca: 0, golpea: 0, enfria: 0, calor: 3, talla: 1, suelo: true }, mas);
/** Un claro del patio donde caben una persona y lo que ponga. */
const CLARO = { x: 0, y: 0, z: 9, giro: 0.45, vx: 0, vz: 0 }, delante = (j: Jugador, d: number): [number, number] => [j.x - Math.sin(j.giro) * d, j.z - Math.cos(j.giro) * d];

describe('lo que se pone en el campo', () => {
	test('cobra, queda delante y respeta el tope: la de más quita la más vieja', () => {
		const { p, l: [a] } = armar();
		for (const [i, k] of CLASES_OBRA.entries()) {
			p.obras = []; Object.assign(a, CLARO, { puntos: 20000 });
			expect(noPone(p, a, k)).toBe('');
			pasar(p, 1, { arma: 10 + i });
			expect(p.obras.map((o) => o.clase)).toEqual([k]);
			expect(a.puntos).toBe(20000 - OBRAS[k].precio);
			expect(Math.hypot(p.obras[0].x - a.x, p.obras[0].z - a.z)).toBeCloseTo(2.7, 1);
			const vieja = p.obras[0].id;
			for (let n = 0; n < OBRAS[k].tope; n++) { const o = p.obras[p.obras.length - 1]; o.x += 40; pasar(p, 1, { arma: 10 + i }); }
			expect(p.obras.length).toBe(OBRAS[k].tope);
			expect(p.obras.some((o) => o.id === vieja)).toBe(false);
		}
	});
	test('sin puntos, contra una pared o encima de otra no se pone ni se cobra', () => {
		const { p, l: [a] } = armar();
		Object.assign(a, CLARO, { puntos: 100 }); pasar(p, 1, { arma: 10 }); expect(p.obras.length).toBe(0); expect(a.puntos).toBe(100);
		a.puntos = 5000; pasar(p, 1, { arma: 10 }); pasar(p, 1, { arma: 12 }); expect(p.obras.length).toBe(1);
		const [x0] = p.mundo.datos.limites; Object.assign(a, { x: x0 + 1.2, z: 9, giro: Math.PI / 2 }); p.obras = [];
		expect(sitioObra(p, a, 'barricada').no).not.toBe(''); pasar(p, 1, { arma: 10 }); expect(p.obras.length).toBe(0);
	});
	test('la barricada frena a los zombis, se rompe a golpes y se arregla parándose al lado', () => {
		const { p, l: [a] } = armar(), m = new Manada();
		Object.assign(a, CLARO); pasar(p, 1, { arma: 10 });
		const o = p.obras[0], [x, z] = delante(a, 6), q = zombi(p, x, z, { vida: 9999, vidaMax: 9999 });
		pasar(p, 200, {}, m);
		// Sigue del otro lado de la tabla.
		expect(Math.hypot(q.x - a.x, q.z - a.z)).toBeGreaterThan(2.7);
		expect(o.vida).toBeLessThan(1); expect(a.vida).toBe(100);
		o.vida = 0.01; const antes = a.x; a.x += 9; expect(pasar(p, 200, {}, m)).toContain('rompe'); expect(p.obras.length).toBe(0);
		q.vivo = false; a.x = antes; pasar(p, 1, { arma: 10 }); p.obras[0].vida = 0.4; pasar(p, 200); expect(p.obras[0].vida).toBe(1);
	});
	test('la gente pasa por encima de lo que pone: nadie queda encerrado', () => {
		const { p, l: [a] } = armar();
		Object.assign(a, CLARO); pasar(p, 1, { arma: 10 }); const [x, z] = delante(a, 4.5);
		for (let i = 0; i < 90 && Math.hypot(a.x - x, a.z - z) > 0.6; i++) pasar(p, 1, { mz: 1 });
		expect(Math.hypot(a.x - x, a.z - z)).toBeLessThan(0.7);
	});
	test('la torreta tumba sola y la trampa pega y aturde; los dos pagan a quien los puso', () => {
		const { p, l: [a] } = armar(); p.horda!.oleada = 1;
		Object.assign(a, CLARO); pasar(p, 1, { arma: 11 }); const n = a.puntos; let [x, z] = delante(a, 8);
		const q = zombi(p, x, z); pasar(p, 400); expect(q.vivo).toBe(false); expect(a.puntos).toBeGreaterThan(n); expect(a.bajas).toBe(1);
		p.obras = []; pasar(p, 1, { arma: 12 }); [x, z] = delante(a, 2.7); const w = zombi(p, x, z, { vida: 500, vidaMax: 500 }); pasar(p, 30); expect(w.vida).toBeLessThan(500); expect(w.saca).toBeGreaterThan(0);
	});
	test('en todos los mapas de zombis hay dónde poner', () => {
		for (const id of mapasDe('zombis')) {
			const w = new Mundo(MAPAS[id]()), p = crearPartida(w, MODOS.zombis, 3), a = meter(p, 'a', false, 0); a.puntos = 9999; let n = 0;
			for (const s of w.datos.aparecer) for (let g = 0; g < 8; g++) { Object.assign(a, { x: s.x, y: s.y, z: s.z, giro: g * 0.785, suelo: true }); if (!noPone(p, a, 'barricada')) { n++; break; } }
			console.log(id, 'cabe una barricada junto a', n, 'de', w.datos.aparecer.length, 'salidas');
			expect(n).toBeGreaterThan(w.datos.aparecer.length * 0.6);
		}
	});
});

describe('mejoras de la partida', () => {
	test('al acabar la oleada tocan tres distintas, se escoge una y ya no se debe nada', () => {
		const { p, l: [a, b] } = armar(2);
		p.horda!.oleada = 3; p.horda!.descanso = 0; avanzar(p, new Map());
		expect(a.escoge).toBe(3); const l = mano(p, a); expect(new Set(l).size).toBe(3); expect(mano(p, a)).toEqual(l); expect(mano(p, b)).not.toEqual(l);
		pasar(p, 1, { arma: 21 }); expect(carta(a, l[1])).toBe(1); expect(a.escoge).toBe(0);
		const n = a.cartas; pasar(p, 3, { arma: 20 }); expect(a.cartas).toBe(n);
	});
	test('quien no escoge se queda con la primera cuando llega la otra oleada', () => {
		const { p, l: [a] } = armar(); a.escoge = 2; const [n] = mano(p, a); p.horda!.descanso = 0.02; pasar(p, 3); expect(carta(a, n)).toBe(1); expect(a.escoge).toBe(0);
	});
	test('ninguna pasa del tope, y con todas llenas no se cae', () => {
		const { p, l: [a] } = armar();
		for (let k = 1; k <= 45; k++) { a.escoge = k; pasar(p, 1, { arma: 20 }); }
		for (let i = 0; i < CARTAS.length; i++) expect(carta(a, i)).toBe(TOPE);
		expect(a.vidaMax).toBe(175); expect(a.seguros).toBe(4); expect(recargaDe(a)).toBeCloseTo(ARMAS.pistola.recarga * 0.4);
	});
	test('el taller sube tres niveles, cada uno cuesta más y cambiar de arma lo pierde', () => {
		const { p, l: [a] } = armar(), s = p.mundo.datos.lugares.puestos!.find((q) => q.vende === 'taller')!;
		Object.assign(a, { x: s.x, y: s.y, z: s.z, puntos: 9500 });
		for (const n of [1, 2, 3]) { expect(precioDe(a, 'taller')).toBe(TALLER[n].precio); pasar(p, 1, { usar: true }); pasar(p, 1); expect(nivelDe(a)).toBe(n); }
		expect(a.puntos).toBe(0); a.puntos = 9999; pasar(p, 1, { usar: true }); expect(nivelDe(a)).toBe(3); expect(a.puntos).toBe(9999);
	});
	test('quien queda fuera vuelve con sus armas y sus mejoras', () => {
		const { p, l: [, b] } = armar(2); Object.assign(b, { armas: ['pistola', 'rifle'], balas: [1, 2], arma: 1, mejoras: 8, cartas: 1 << (C.cuero * 2), vivo: false, vida: 0 });
		p.horda!.oleada = 2; p.horda!.descanso = 0; avanzar(p, new Map());
		expect(b.vivo).toBe(true); expect(b.armas).toEqual(['pistola', 'rifle']); expect(nivelDe(b)).toBe(2); expect(b.vida).toBe(125); expect(b.balas).toEqual([ARMAS.pistola.cargador, ARMAS.rifle.cargador]);
	});
});

test('las oleadas cambian de verdad y el soplado se lleva a los de al lado', () => {
	expect([1, 2, 3, 4, 5, 6, 7, 8, 10].map(temaDe)).toEqual(['', '', 'estampida', 'soplados', 'jefe', 'pesados', 'quincena', 'estampida', 'jefe']);
	const salen = (o: number) => { const { p, l: [a] } = armar(), s: number[] = []; p.horda!.oleada = o - 1; p.horda!.descanso = 0.01; for (let i = 0; i < 1500; i++) { Object.assign(a, { protegido: 9 }); avanzar(p, new Map()); for (const v of p.eventos) if (v.tipo === 'aparece') { const j = p.jugadores.find((q) => q.id === v.id)!; if (j.zombi) s.push(j.zombi); } } return new Set(s); };
	expect([...salen(3)]).toEqual([2]); expect(salen(4).has(5)).toBe(true); expect(salen(6).has(3)).toBe(true);
	const { p, l: [a] } = armar(); p.horda!.oleada = 4; Object.assign(a, CLARO, { x: 0, z: 9 });
	const [x, z] = delante(a, 7), s = zombi(p, x, z, { zombi: 5, vida: 1 }), v = zombi(p, x + 1.2, z, { vida: vidaDe(4) * 0.6 });
	a.giro = CLARO.giro; let i = 0; while (s.vivo && i++ < 120) pasar(p, 1, { disparar: i % 10 < 5, alza: -0.06, giro: Math.atan2(-(x - a.x), -(z - a.z)) });
	expect(s.vivo).toBe(false); expect(v.vivo).toBe(false); expect(a.vida).toBe(100);
});

test('lo puesto y las mejoras viajan por la red tal cual', () => {
	const { p, l: [a] } = armar(); Object.assign(a, CLARO); pasar(p, 1, { arma: 11 }); a.giro -= 1.2; pasar(p, 1, { arma: 12 }); Object.assign(a, { cartas: 0b1101, escoge: 7, mejoras: 0b111001 }); p.horda!.descanso = 12.3; p.obras[1].vida = 0.5;
	const f = leerFoto((() => { const r = new Lee(escribirFoto(new Escribe(), p.t, 1, false, 0, a, escribirComun(new Escribe(), p, [{ t: p.t, e: { tipo: 'obra', que: 'tira', id: a.id, n: 3, clase: 'torreta', x: 1, y: 2, z: 3, hx: 4, hy: 5, hz: 6 } }]))); r.u8(); return r; })());
	expect(f.campo!.descanso).toBeCloseTo(12.3); expect(f.campo!.obras.length).toBe(2);
	f.campo!.obras.forEach((o, i) => { const q = p.obras[i]; expect([o.id, o.de, o.clase]).toEqual([q.id, q.de, q.clase]); expect(o.x).toBeCloseTo(q.x, 1); expect(o.vida).toBeCloseTo(q.vida, 1); expect(Math.cos(o.giro - q.giro)).toBeCloseTo(1); });
	expect(f.eventos[0].e).toEqual({ tipo: 'obra', que: 'tira', id: a.id, n: 3, clase: 'torreta', x: 1, y: 2, z: 3, hx: 4, hy: 5, hz: 6 });
	const yo = {} as Jugador; f.propio!(yo); expect([yo.cartas, yo.escoge, yo.mejoras]).toEqual([0b1101, 7, 0b111001]);
});
