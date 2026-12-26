import { describe, expect, test } from 'bun:test';
import { Llavero } from '../herramientas/llavero';
import { RedFalsa } from '../herramientas/red-falsa';
import { Casa } from '../servidor/casa';
import { Fila, mano, repartir, type EnFila } from '../servidor/cola';
import { Cuentas } from '../servidor/cuentas';
import type { Acta } from '../servidor/sala';
import { senales, Vigia } from '../servidor/vigia';
import { Azar } from '../src/nucleo/azar';
import { Bot, NIVELES } from '../src/nucleo/bot';
import { Caminos } from '../src/nucleo/caminos';
import { mochila, TICS } from '../src/nucleo/datos';
import { abierta, altura, CASTIGOS, COLOCACION, espera, horarioDe, nombreHorario, marcaNueva, mover, nombreRango, rangoDe, renovar, temporada, DURA, type ColaDe, type Marca } from '../src/nucleo/ligas';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS } from '../src/nucleo/mapas';
import { altoOjos, avanzar, crearPartida, enemigos, meter } from '../src/nucleo/partida';
import { MODOS } from '../src/nucleo/reglas';
import type { Cambio } from '../src/red/cable';
import { Linea } from '../src/red/linea';

const marca = (mu: number, duda = 90, jugadas = 20): Marca => ({ mu, duda, jugadas, ganadas: 10 });

describe('el cálculo', () => {
	test('ganar sube, perder baja, y ganarle a uno mejor sube más', () => {
		const a = marca(1500), l = [a, a, a, a], mejores = Array(4).fill(marca(1700)), peores = Array(4).fill(marca(1300)), sube = (o: Marca[]) => mover(a, l, o, 1).mu - 1500;
		expect(sube(l)).toBeGreaterThan(8); expect(sube(mejores)).toBeGreaterThan(sube(l)); expect(sube(peores)).toBeLessThan(sube(l)); expect(sube(peores)).toBeGreaterThan(0);
		expect(mover(a, l, l, 0).mu - 1500).toBeCloseTo(-sube(l), 5); expect(mover(a, l, l, 0.5).mu).toBeCloseTo(1500, 5);
		expect(1500 - mover(a, l, l, 0, 0.5).mu).toBeCloseTo(sube(l) / 2, 5);
	});
	test('las primeras partidas mueven mucho y luego se calma', () => { let m = marcaNueva(); const n = [marca(1500), marca(1500), marca(1500), marca(1500)], v: number[] = []; for (let i = 0; i < 30; i++) { const q = mover(m, [m, ...n.slice(1)], n, i % 2); v.push(Math.abs(q.mu - m.mu)); m = q; } expect(v[0]).toBeGreaterThan(80); expect(v[29]).toBeLessThan(v[0] / 4); });
	test('sin colocación no hay división; después, el nombre y los puntos salen del nivel', () => {
		expect(nombreRango(rangoDe({ ...marcaNueva(), jugadas: 2 }))).toBe('Sin clasificar'); expect(rangoDe({ ...marcaNueva(), jugadas: 2 }).falta).toBe(COLOCACION - 2);
		expect(nombreRango(rangoDe(marca(1050)))).toBe('Pelao III'); expect(nombreRango(rangoDe(marca(1500)))).toBe('Priti III'); expect(nombreRango(rangoDe(marca(9000)))).toBe('Leyenda I'); expect(nombreRango(rangoDe(marca(9000), true))).toBe('Pumzaka');
		let antes = -1; for (let mu = 1050; mu < 2175; mu += 5) { const h = altura(rangoDe(marca(mu))); expect(h).toBeGreaterThan(antes); antes = h; }
	});
	test('el horario cuenta en hora de Panamá y puede pasar de medianoche', () => {
		const h = horarioDe('19-22'), a = (hora: number) => Date.UTC(2026, 11, 26, hora + 5); expect(h).toEqual({ de: 19, a: 22 }); expect([18, 19, 21, 22].map((q) => abierta(h, a(q)))).toEqual([false, true, true, false]);
		expect([21, 23, 25, 26].map((q) => abierta({ de: 22, a: 2 }, a(q)))).toEqual([false, true, true, false]); expect(abierta(null, 0)).toBe(true); expect([horarioDe(''), horarioDe('25-3'), horarioDe('7-7')]).toEqual([null, null, null]); expect(nombreHorario(h!)).toBe('de 7 p. m. a 10 p. m., hora de Panamá');
	});
	test('la temporada de prueba no se acaba; al renovar todos se acercan al medio', () => {
		const d = Date.UTC(2027, 1, 1);
		expect(temporada(d - 1, d).n).toBe(0); expect(temporada(5, 0).n).toBe(0); expect(temporada(d, d).n).toBe(1); expect(temporada(d + DURA, d).n).toBe(2);
		const r = renovar(marca(2000)); expect(r.mu).toBe(1800); expect(r.jugadas).toBe(0);
	});
});

describe('la fila', () => {
	const q = (mu: number, desde = 0, i = Math.random()): EnFila<number> => ({ cuenta: 'c' + i, marca: marca(mu), desde, quien: mu });
	test('junta parecidos y abre la mano con el tiempo', () => {
		const f = new Fila<number>(); for (const m of [1500, 1510, 1490, 1520, 1480, 1505, 1495, 2100]) f.entra(q(m));
		expect(f.paso(1).length).toBe(0); expect(mano(120)).toBeGreaterThan(900 - 1);
		expect(f.paso(120).length).toBe(1); expect(f.l.length).toBe(0);
	});
	test('los dos equipos salen parejos', () => { const z = new Azar(3); for (let k = 0; k < 30; k++) { const [a, b] = repartir(Array.from({ length: 8 }, () => q(1500 + z.entre(-250, 250)))); expect(a.length).toBe(4); expect(b.length).toBe(4); expect(Math.abs(espera(a.map((x) => x.marca), b.map((x) => x.marca)) - 0.5)).toBeLessThan(0.05); } });
	test('en una temporada de prueba los mejores suben y quien pierde a propósito baja', () => {
		const z = new Azar(5), N = 160, campana = () => { let s = 0; for (let i = 0; i < 12; i++) s += z.n(); return s - 6; }, real = Array.from({ length: N }, () => 1500 + campana() * 260), m = real.map(marcaNueva), vagos = new Set([0, 1, 2, 3, 4]), f = new Fila<number>();
		for (let t = 1, n = 0; n < (N * 50) / 8; t++) {
			for (let k = 0; k < 4; k++) { const i = z.entero(N); if (!f.l.some((o) => o.quien === i)) f.entra({ cuenta: 'c' + i, marca: m[i], desde: t, quien: i }); }
			for (const [a, b] of f.paso(t)) {
				n++;
				const A = a.map((o) => o.quien), B = b.map((o) => o.quien), s = (l: number[]) => l.reduce((x, i) => x + real[i] - (vagos.has(i) ? 900 : 0), 0) / 4, gana = z.n() < 1 / (1 + 10 ** (((s(B) - s(A)) / 400) * 1.6)) ? 1 : 0, ma = A.map((i) => m[i]), mb = B.map((i) => m[i]);
				A.forEach((i) => (m[i] = mover(m[i], ma, mb, gana))); B.forEach((i) => (m[i] = mover(m[i], mb, ma, 1 - gana)));
			}
		}
		const l = [...m.keys()].filter((i) => !vagos.has(i)), por = [...l].sort((a, b) => real[b] - real[a]), prom = (x: number[]) => x.reduce((s, i) => s + m[i].mu, 0) / x.length;
		console.log('nivel medio de los 15 mejores, los del medio, los 15 peores y los que pierden a propósito:', [por.slice(0, 15), por.slice(70, 85), por.slice(-15), [...vagos]].map((x) => nombreRango(rangoDe(marca(prom(x))))).join(', '));
		expect(prom(por.slice(0, 15))).toBeGreaterThan(prom(por.slice(70, 85)) + 250); expect(prom(por.slice(-15))).toBeLessThan(prom(por.slice(70, 85)) - 250);
		for (const i of vagos) expect(m[i].mu).toBeLessThan(1300);
	});
});

const dia = 86_400_000;
async function cuentas(n: number, desde = 0) {
	const reloj = { t: Date.UTC(2026, 11, 26, 18) }, c = new Cuentas(undefined, () => reloj.t, desde), sitio = { origen: 'https://juego.prueba', rp: 'juego.prueba' }, l: { id: string; sesion: string }[] = [];
	for (let i = 0; i < n; i++) { const k = new Llavero(), r = await c.crear(k.crear((await c.pedirCrear('Gente ' + i, sitio)) as never) as never, { nombre: 'Gente ' + i }, sitio); l.push({ id: c.deSesion(r.sesion), sesion: r.sesion }); }
	return { c, l, reloj };
}
const acta = (l: { id: string }[], mas: Partial<Acta> = {}): Acta => ({ cola: 'mouse', modo: 'equipos', sala: 'AAAAA', anulada: false, gana: 0, gente: l.map((q, i) => ({ cuenta: q.id, equipo: i < 4 ? 0 : 1, seFue: false, peso: 1, informe: null, senales: [] })), ...mas });

describe('lo que se guarda', () => {
	test('cinco partidas te colocan, cada cola va aparte y sales en la tabla', async () => {
		const { c, l } = await cuentas(8);
		for (let i = 0; i < 5; i++) c.sumarLiga(acta(l));
		const a = c.ligas(l[0].id), b = c.ligas(l[7].id);
		expect(a.mouse).toMatchObject({ jugadas: 5, ganadas: 5, clasificados: 8 }); expect(a.dedos.jugadas).toBe(0); expect(a.dedos.rango.falta).toBe(5);
		expect(altura(a.mouse.rango)).toBeGreaterThan(altura(b.mouse.rango) + 200); expect(a.mouse.mejores.length).toBe(8); expect(a.mouse.mejores.filter((q) => q.yo).length).toBe(1); expect(a.mouse.rango.cima).toBe(false);
	});
	test('irse cuesta: pierde, espera cada vez más, y el equipo que quedó con uno menos pierde la mitad', async () => {
		const { c, l, reloj } = await cuentas(8);
		for (let i = 0; i < 6; i++) c.sumarLiga(acta(l, { gana: i % 2 }));
		const sefue = (anulada = false) => { const a = acta(l, { gana: 1, anulada }); a.gente[0].seFue = true; for (const q of a.gente.slice(1, 4)) q.peso = 0.5; return c.sumarLiga(a); };
		const baja = (r: Map<string, Cambio>, i: number) => altura(r.get(l[i].id)!.antes) - altura(r.get(l[i].id)!.ahora);
		let r = sefue(); expect(r.get(l[0].id)!.castigo).toBe(CASTIGOS[0]); expect(baja(r, 0)).toBeGreaterThan(baja(r, 1) * 1.6); expect(baja(r, 1)).toBeGreaterThan(0);
		expect(c.paraLiga(l[0].id, 'mouse').castigo).toBe(CASTIGOS[0]); expect(c.paraLiga(l[1].id, 'mouse').castigo).toBe(0);
		r = sefue(); expect(r.get(l[0].id)!.castigo).toBe(CASTIGOS[1]);
		r = sefue(true); expect(r.get(l[1].id)!.anulada).toBe(true); expect(baja(r, 1)).toBe(0); expect(baja(r, 4)).toBe(0); expect(baja(r, 0)).toBeGreaterThan(0); expect(r.get(l[0].id)!.castigo).toBe(CASTIGOS[2]);
		reloj.t += 2 * dia; expect(c.paraLiga(l[0].id, 'mouse').castigo).toBe(0); expect(sefue().get(l[0].id)!.castigo).toBe(CASTIGOS[1]);
	});
	test('al empezar otra temporada se vuelve a colocar, y al borrar la cuenta no queda nada', async () => {
		const d = Date.UTC(2027, 0, 10), { c, l, reloj } = await cuentas(8, d);
		for (let i = 0; i < 6; i++) c.sumarLiga(acta(l, { cola: 'dedos' }));
		const antes = c.paraLiga(l[0].id, 'dedos').marca; expect(c.ligas(l[0].id).temporada).toBe(0);
		reloj.t = d + 1; const y = c.ligas(l[0].id); expect(y.temporada).toBe(1); expect(y.dedos.rango.falta).toBe(5); expect(c.paraLiga(l[0].id, 'dedos').marca.mu).toBeLessThan(antes.mu);
		expect((c.datos(l[0].id) as { ligas: unknown[] }).ligas.length).toBe(1);
		c.borrar(l[0].id); expect(c.ligas(l[1].id).dedos.mejores.length).toBe(0);
		expect(() => c.sumarLiga(acta(l))).not.toThrow();
	});
	test('un caso sale para revisar con dos señales, o con la misma tres veces', async () => {
		const { c, l } = await cuentas(8), con = (i: number, s: string[]) => { const a = acta(l); a.gente[i].senales = s; a.gente[i].informe = { tiros: 90, golpes: 70, cabezas: 60, tirones: 0, tirosCon: 0, pegado: 0, cerca: 0, reaccion: 0 }; c.sumarLiga(a); };
		con(1, ['x']); con(1, ['x']); expect(c.casos().length).toBe(0); con(1, ['x']); con(2, ['x', 'y']);
		expect(c.casos().map((q) => q.nombre).sort()).toEqual(['Gente 1', 'Gente 2']); c.visto(c.casos()[0].codigo); expect(c.casos().length).toBe(1);
	});
});

test('la revisión de puntería señala al programa que apunta solo y deja quietos a los bots', () => {
	const caminos = new Caminos(new Mundo(MAPAS.patio()));
	for (let s = 1; s < 4; s++) {
		const p = crearPartida(caminos.mundo, MODOS.equipos, s), v = new Vigia(), b = Array.from({ length: 8 }, (_, i) => new Bot(meter(p, 'b' + i, false, i, mochila([(['metralleta', 'rifle'] as const)[i & 1], 'sniper', 'pistola'])).id, NIVELES[(['bravo', 'normal'] as const)[(i >> 1) & 1]], s * 9 + i));
		while (!p.fin) {
			const m = new Map(b.map((q) => [q.id, q.decidir(p, caminos)])), j = p.jugadores[0], e = m.get(1)!, oy = j.y + altoOjos(j);
			let d = 45;
			if (j.vivo) for (const q of p.jugadores) { const l = Math.hypot(q.x - j.x, q.z - j.z); if (q.vivo && enemigos(j, q) && l < d && p.mundo.ve(j.x, oy, j.z, q.x, q.y + q.alto * 0.8, q.z)) { d = l; e.giro = Math.atan2(-(q.x - j.x), -(q.z - j.z)); e.alza = Math.atan2(q.y + q.alto * 0.92 - oy, l); e.disparar = p.t % 8 < 5; e.arma = 0; } }
			avanzar(p, m);
			for (const q of p.jugadores) v.mira(p, q, undefined);
		}
		const l = p.jugadores.map((j) => senales(v.informe(j.id)!));
		expect(l[0].length).toBeGreaterThan(1);
		for (const q of l.slice(1)) expect(q.length).toBeLessThan(2);
	}
}, 20000);

describe('ligas en línea', () => {
	const mundos = new Map<string, Mundo>(), mundoDe = (m: string) => { let q = mundos.get(m); if (!q) mundos.set(m, (q = new Mundo(MAPAS[m]()))); return q; };
	async function armar(n = 8, cola: ColaDe = 'mouse') {
		const { c, l, reloj } = await cuentas(n), z = new Azar(5), casa = new Casa({ salas: 4 }, () => Math.floor(z.n() * 4294967296), () => {}, c), red = new RedFalsa(casa, 20, 5);
		const entra = (i: number, liga = cola, sesion = l[i]?.sesion) => { const g = { l: null as unknown as Linea, cambio: null as Cambio | null, por: '', minutos: 0, hay: 0 }; g.l = new Linea(red.conectar, { nombre: 'x', aspecto: 0, liga, sesion }, mundoDe, { empieza() {}, termina() {}, estado(e, por, min) { if (e === 'cerrada') { g.por = por ?? ''; g.minutos = min ?? 0; } }, frase() {}, gente() {}, corrige() {}, rango(q) { g.cambio = q; }, fila(h) { g.hay = h; } }, red.luego); return g; };
		const g: ReturnType<typeof entra>[] = [], pasar = (t: number) => { for (let i = 0; i < t; i++) { red.pasar(1000 / 60); casa.tic(); for (const q of g) if (q.l.p && q.l.estado !== 'cerrada') q.l.tic({ mx: Math.sin(i / 9), mz: 0, giro: i / 50, alza: 0, disparar: false, apuntar: false, saltar: false, agachar: false, recargar: false, arma: -1, bailar: false, lanzar: false, usar: false }); } };
		return { c, l, reloj, casa, red, entra, g, pasar, sala: () => [...casa.salas.values()].find((s) => s.liga)! };
	}
	test('ocho personas con cuenta juegan una, sin bots, y al final cada quien ve cuánto cambió', async () => {
		const a = await armar(); for (let i = 0; i < 7; i++) a.g.push(a.entra(i));
		a.pasar(180); expect(a.g[0].l.estado).toBe('buscando'); expect(a.g[0].hay).toBe(7); expect(a.sala()).toBeUndefined();
		a.g.push(a.entra(7)); a.pasar(180);
		const s = a.sala(); expect(s.p.jugadores.length).toBe(8); expect(s.p.jugadores.some((j) => j.bot)).toBe(false); expect(s.p.jugadores.filter((j) => j.equipo === 0).length).toBe(4); expect(a.g[0].l.liga).toBe('mouse'); expect(s.cabe).toBe(false);
		s.p.puntos[0] = 9; s.p.queda = 0.05; a.pasar(60);
		for (const q of a.g) { const gana = q.l.yo!.equipo === 0; expect(q.cambio!.ahora.falta).toBe(4); expect(a.c.paraLiga(a.l[a.g.indexOf(q)].id, 'mouse').marca.mu > 1500).toBe(gana); expect(q.l.estado).toBe('fin'); }
		a.pasar(46 * TICS); expect(a.g.every((q) => q.por === 'acabo')).toBe(true); a.pasar(120); expect(a.sala()).toBeUndefined();
	});
	test('sin cuenta no se entra, celular y mouse no se mezclan, y quien se arrepiente sale de la fila', async () => {
		const a = await armar(), x = a.entra(0, 'mouse', ''); a.pasar(60); expect(x.por).toBe('cuenta');
		a.c.horario = { de: 1, a: 2 }; const y = a.entra(1); a.pasar(60); expect(y.por).toBe('horario'); expect(a.c.ligas(a.l[1].id).abierta).toBe(false); a.c.horario = null;
		for (let i = 0; i < 8; i++) a.g.push(a.entra(i, i < 4 ? 'dedos' : 'mouse')); a.pasar(300);
		expect(a.sala()).toBeUndefined(); expect([a.casa.esperan('dedos'), a.casa.esperan('mouse')]).toEqual([4, 4]);
		a.g[0].l.salir(); a.pasar(30); expect(a.casa.esperan('dedos')).toBe(3);
	});
	test('irse al empezar anula la partida; irse después castiga y el equipo sigue', async () => {
		const a = await armar(); for (let i = 0; i < 8; i++) a.g.push(a.entra(i)); a.pasar(180);
		a.g[2].l.salir(); a.pasar(60);
		expect(a.g.filter((q) => q.por === 'anulada').length).toBe(7); expect(a.c.paraLiga(a.l[2].id, 'mouse').castigo).toBe(5); expect(a.c.paraLiga(a.l[3].id, 'mouse').marca.mu).toBe(1500);
		const v = a.entra(2); a.pasar(60); expect([v.por, v.minutos]).toEqual(['castigo', 5]);
		a.reloj.t += 6 * 60_000; a.g.length = 0; for (let i = 0; i < 8; i++) a.g.push(a.entra(i)); a.pasar(180);
		const s = a.sala(); s.p.t += 70 * TICS; a.g[1].l.salir(); a.pasar(30); expect(s.cerrada).toBe(false); expect(s.p.jugadores.length).toBe(7);
		s.p.queda = 0.05; a.pasar(60); expect(s.cerrada).toBe(true); expect(a.c.paraLiga(a.l[1].id, 'mouse').castigo).toBe(5);
	});
	test('quien recarga la página vuelve a su puesto', async () => {
		const a = await armar(); for (let i = 0; i < 8; i++) a.g.push(a.entra(i)); a.pasar(180);
		const s = a.sala(), id = a.g[4].l.yo!.id; a.g[4].l.estado = 'cerrada'; a.red.cortes[4](); a.g.splice(4, 1); a.pasar(120);
		const v = a.entra(4); a.g.push(v); a.pasar(90); expect(v.l.estado).toBe('jugando'); expect(v.l.yo!.id).toBe(id); expect(s.personas.size).toBe(8);
	});
	test('si un equipo entero se va, gana el otro enseguida', async () => {
		const a = await armar(); for (let i = 0; i < 8; i++) a.g.push(a.entra(i)); a.pasar(180);
		const s = a.sala(); s.p.t += 70 * TICS; for (const q of a.g) if (q.l.yo!.equipo === 1) q.l.salir(); a.pasar(60);
		expect(s.cerrada).toBe(true); for (const q of a.g) if (q.l.yo!.equipo === 0) expect(a.c.paraLiga(a.l[a.g.indexOf(q)].id, 'mouse').marca.mu).toBeGreaterThan(1500);
	});
});
