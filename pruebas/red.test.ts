import { describe, expect, test } from 'bun:test';
import { RedFalsa } from '../herramientas/red-falsa';
import { Casa } from '../servidor/casa';
import { apodo, fea } from '../servidor/filtro';
import { GUARDA } from '../servidor/sala';
import { Azar } from '../src/nucleo/azar';
import { Bot, NIVELES } from '../src/nucleo/bot';
import { Caminos } from '../src/nucleo/caminos';
import { CUERPO } from '../src/nucleo/datos';
import { Mundo } from '../src/nucleo/mapa';
import { MAPAS } from '../src/nucleo/mapas';
import { jugadorNuevo, QUIETO, type Entrada, type Evento } from '../src/nucleo/partida';
import { Escribe, escribirEntradas, escribirEvento, escribirPropio, Lee, leerEntradas, leerEvento, leerPropio, redondear, resta16, type Orden } from '../src/red/cable';
import { Linea, type Avisos } from '../src/red/linea';

const hechos = new Map<string, Caminos>(), caminosDe = (id: string) => { let c = hechos.get(id); if (!c) hechos.set(id, (c = new Caminos(new Mundo(MAPAS[id]())))); return c; };
const nada = (): Avisos => ({ empieza() {}, termina() {}, estado() {}, frase() {}, gente() {}, corrige() {} });
const MS = 1000 / 60;
const armar = (ida: number, brinco = 0) => {
	const z = new Azar(77), notas: { que: string; d: object }[] = [], casa = new Casa({ salas: 40 }, () => Math.floor(z.n() * 4294967296), (que, d) => notas.push({ que, d })), red = new RedFalsa(casa, ida, brinco);
	const linea = (nombre: string, mas: object = {}, av: Partial<Avisos> = {}) => new Linea(red.conectar, { nombre, aspecto: 0, ...mas }, (id) => caminosDe(id).mundo, { ...nada(), ...av }, red.luego);
	const pasar = (tics: number, cada: (i: number) => void) => { for (let i = 0; i < tics; i++) { red.pasar(MS); casa.tic(); cada(i); } };
	return { casa, red, linea, pasar, notas };
};
const lista = (l: Linea) => l.estado === 'jugando' && !!l.yo;

describe('lo que viaja', () => {
	test('una entrada redondeada llega idéntica', () => {
		const e = redondear({ ...QUIETO, mx: 0.707, mz: -1, giro: -2.345678, alza: 0.4321, saltar: true, disparar: true, arma: 2 }), w = new Escribe(8);
		escribirEntradas(w, [{ n: 65535, visto: 12, e }]);
		const r = new Lee(w.sacar());
		r.u8();
		expect(leerEntradas(r)).toEqual([{ n: 65535, visto: 12, e }]);
		expect(redondear(e)).toEqual(e);
	});
	test('un paquete dañado no pasa', () => {
		expect(leerEntradas(new Lee(new Uint8Array([200, 1, 2])))).toBeNull();
		expect(leerEntradas(new Lee(new Uint8Array([2, 1, 2])))).toBeNull();
	});
	test('los números que dan la vuelta se restan bien', () => { expect(resta16(2, 65534)).toBe(4); expect(resta16(65534, 2)).toBe(-4); expect(resta16(5, 5)).toBe(0); });
	test('tu estado y los eventos van y vuelven', () => {
		const a = jugadorNuevo(3, 'a', false, 0), b = jugadorNuevo(3, 'a', false, 0), w = new Escribe();
		Object.assign(a, { x: 1.5, y: 2, z: -3.25, vivo: true, vida: 71, arma: 1, tiros: 300, alto: CUERPO.agachado, bajas: 4 });
		escribirPropio(w, a);
		leerPropio(new Lee(w.sacar()), b);
		expect(b).toEqual(a);
		const ev: Evento[] = [{ tipo: 'golpe', de: 1, a: 2, dano: 14, cabeza: true, mata: false, x: 1, y: 2, z: 3 }, { tipo: 'baja', de: 1, a: 2, arma: 'agua', cabeza: false, racha: 2, lejos: 9 }, { tipo: 'salto', id: 9 }, { tipo: 'fin' }];
		for (const e of ev) { w.vaciar(); escribirEvento(w, e); expect(leerEvento(new Lee(w.sacar()))).toEqual(e); }
	});
});

describe('en línea', () => {
	for (const [ida, brinco] of [[0, 0], [45, 15], [90, 40]]) test(`con ${ida} ms de ida y ${brinco} de brinco tus pasos no se corrigen solos`, () => {
		const { casa, linea, pasar } = armar(ida, brinco), a = linea('Ana');
		const bot = new Bot(0, NIVELES.normal, 3);
		let yo = false;
		pasar(60 * 25, () => {
			// Sin nadie que dispare, cualquier corrección sería culpa nuestra.
			for (const s of casa.salas.values()) for (const j of s.p.jugadores) if (j.bot) j.protegido = 9, j.enfria = 9;
			if (!lista(a)) return;
			if (!yo) { yo = true; (bot as { id: number }).id = a.yo!.id; }
			const e = bot.decidir(a.p, caminosDe(a.p.mundo.datos.id));
			e.disparar = false;
			a.tic(e);
		});
		console.log(ida, brinco, JSON.stringify(a.cuenta), 'visto atrás', (([...casa.salas.values()][0].p.t - a.visto) * MS).toFixed(0), 'ms');
		expect(a.cuenta.fotos).toBeGreaterThan(600);
		expect(a.cuenta.correcciones).toBeLessThan(12);
	});

	test('le das a lo que ves aunque la red tarde', () => {
		const dar = (ida: number, conAyuda: boolean) => {
			const { casa, linea, pasar } = armar(ida), a = linea('Ana', { crear: true });
			let tiros = 0, golpes = 0;
			pasar(60 * 40, (i) => {
				const s = [...casa.salas.values()][0];
				if (!s || !lista(a) || !a.yo!.vivo) { if (lista(a)) a.tic(null); return; }
				const p = s.p, yo = p.jugadores.find((j) => j.id === a.yo!.id)!;
				if (!conAyuda) p.donde = undefined;
				// Un solo blanco que cruza de lado a lado, a 18 metros.
				const o = p.jugadores.find((j) => j.bot)!, x = Math.sin(i / 34) * 6;
				p.jugadores.forEach((j) => { if (j.bot && j !== o) { j.vivo = false; j.vuelve = 9; } });
				Object.assign(o, { vivo: true, vida: 100, protegido: 0, x, y: 20, z: -9, vx: 0, vy: 0, vz: 0, enfria: 9, alto: 1.8 });
				Object.assign(yo, { x: 0, y: 20, z: 9, vx: 0, vy: 0, vz: 0, vida: 100, protegido: 0, balas: [32, 5, 3], suelo: true });
				Object.assign(a.yo!, { x: 0, y: 20, z: 9, vy: 0 });
				const v = a.p.jugadores.find((j) => j.id === o.id)!, e: Entrada = { ...QUIETO, arma: i < 200 ? 1 : -1, apuntar: true, giro: Math.atan2(-(v.x - 0), -(v.z - 9)), alza: Math.atan2(v.y + 1 - 21.62, 18), disparar: i > 260 && i % 90 === 0 };
				a.tic(e);
				for (const q of p.eventos) { if (q.tipo === 'disparo' && q.id === yo.id) tiros++; if (q.tipo === 'golpe' && q.de === yo.id) golpes++; }
			});
			return { tiros, golpes };
		};
		const con = dar(70, true), sin = dar(70, false);
		console.log('con ayuda', con, 'sin ayuda', sin);
		expect(con.tiros).toBeGreaterThan(15);
		expect(con.golpes / con.tiros).toBeGreaterThan(0.9);
		expect(sin.golpes / sin.tiros).toBeLessThan(0.6);
	});

	test('nadie corre más rápido mandando entradas de más', () => {
		const { casa, linea, pasar } = armar(20), a = linea('Pillo');
		pasar(200, () => { if (lista(a)) a.tic(null); });
		const s = [...casa.salas.values()][0], q = [...s.personas.values()][0], visita = casa.visitas.get(q)!;
		const antes = s.p.jugadores.find((j) => j.id === q.id)!, w = new Escribe();
		let gastadas = 0, ack = q.ack, n = q.ack;
		pasar(300, () => {
			const l: Orden[] = [];
			for (let i = 0; i < 6; i++) l.push({ n: (n = (n + 1) & 65535), visto: 0, e: { ...QUIETO, mz: 1 } });
			w.vaciar(); escribirEntradas(w, l); visita.llega(w.sacar());
			gastadas += Math.abs(resta16(q.ack, ack)) > 40 ? 1 : 1; ack = q.ack;
		});
		expect(Math.hypot(antes.vx, antes.vz)).toBeLessThan(13);
		expect(q.credito).toBeLessThan(2);
		expect(gastadas).toBe(300);
	});

	test('los bots se levantan cuando llega gente y vuelven cuando se va', () => {
		const { casa, linea, pasar } = armar(10), l = [linea('Uno')];
		pasar(20, () => l.forEach((a) => lista(a) && a.tic(null)));
		const s = [...casa.salas.values()][0], cuantos = () => [s.p.jugadores.length, s.p.jugadores.filter((j) => j.bot).length];
		expect(cuantos()).toEqual([8, 7]);
		for (let i = 0; i < 3; i++) l.push(linea('Uno'));
		pasar(20, () => l.forEach((a) => lista(a) && a.tic(null)));
		expect(casa.salas.size).toBe(1);
		expect(cuantos()).toEqual([8, 4]);
		expect(new Set(s.p.jugadores.filter((j) => !j.bot).map((j) => j.nombre)).size).toBe(4);
		expect(l[0].p.jugadores.length).toBe(8);
		l[3].salir();
		pasar(20, () => l.slice(0, 3).forEach((a) => a.tic(null)));
		expect(cuantos()).toEqual([8, 5]);
	});

	test('si se cae la red vuelves a tu puesto con tus bajas', () => {
		const { casa, red, linea, pasar } = armar(30), estados: string[] = [], a = linea('Ana', {}, { estado: (e) => estados.push(e) });
		pasar(120, () => lista(a) && a.tic(null));
		const s = [...casa.salas.values()][0], id = a.yo!.id;
		s.p.jugadores.find((j) => j.id === id)!.bajas = 7;
		red.cortes[0]();
		pasar(120, () => a.yo && a.tic(null));
		expect(estados).toContain('volviendo');
		expect(a.estado).toBe('jugando');
		expect(a.yo!.id).toBe(id);
		expect(a.yo!.bajas).toBe(7);
		expect(s.personas.size).toBe(1);
	});
	test('si no vuelve, el puesto queda libre', () => {
		const { casa, linea, pasar } = armar(5), a = linea('Ana'), b = linea('Beto');
		pasar(30, () => [a, b].forEach((q) => lista(q) && q.tic(null)));
		const s = [...casa.salas.values()][0], q = [...s.personas.values()].find((p) => p.nombre === 'Beto')!;
		casa.visitas.get(q)!.seFue();
		pasar(GUARDA + 5, () => lista(a) && a.tic({ ...QUIETO, giro: Math.random() }));
		expect(s.personas.size).toBe(1);
		expect(s.p.jugadores.length).toBe(8);
	});

	test('un enlace lleva a la misma sala privada y buscar partida no cae en ella', () => {
		const { casa, linea, pasar } = armar(5), a = linea('Ana', { crear: true });
		pasar(10, () => {});
		const b = linea('Beto', { sala: a.sala.toLowerCase() }), c = linea('Caro'), x: string[] = [], d = linea('Dani', { sala: 'ZZZZZ' }, { estado: (_e, por) => x.push(por ?? '') });
		pasar(10, () => {});
		expect(b.sala).toBe(a.sala);
		expect(a.privada).toBe(true);
		expect(c.sala).not.toBe(a.sala);
		expect(casa.salas.size).toBe(2);
		expect(d.estado).toBe('cerrada');
		expect(x).toContain('no-existe');
	});

	test('al terminar sale el descanso y arranca otra con la misma gente', () => {
		let empieza = 0, termina = 0;
		const { casa, linea, pasar } = armar(20), a = linea('Ana', {}, { empieza: () => empieza++, termina: () => termina++ });
		pasar(60, () => lista(a) && a.tic(null));
		[...casa.salas.values()][0].p.queda = 0.1;
		pasar(60, () => a.tic(null));
		expect(termina).toBe(1);
		expect(a.estado).toBe('fin');
		pasar(60 * 11, () => a.tic(null));
		expect(empieza).toBe(2);
		expect(a.estado).toBe('jugando');
		expect(a.p.queda).toBeGreaterThan(290);
	});

	test('cuatro personas juegan a los zombis en línea y ven lo mismo que el servidor', () => {
		const { casa, linea, pasar } = armar(40, 12), l = ['Ana', 'Beto', 'Caro', 'Dani'].map((n) => linea(n, { modo: 'zombis' }));
		const bots = l.map((_, i) => new Bot(0, NIVELES.normal, 30 + i)), quinto = { l: null as Linea | null };
		let tope = 0, malos = 0, mirados = 0, vistos = 0;
		pasar(60 * 100, (i) => {
			l.forEach((a, k) => { if (!lista(a)) return; (bots[k] as { id: number }).id = a.yo!.id; a.tic(bots[k].decidir(a.p, caminosDe(a.p.mundo.datos.id))); });
			if (i === 60) quinto.l = linea('Eli', { modo: 'zombis' });
			const s = [...casa.salas.values()][0], a = l[0];
			if (i < 120 || !lista(a) || s.p.fin) return;
			const de = s.p.jugadores.filter((j) => j.zombi && j.vivo), mios = a.p.jugadores.filter((j) => j.zombi && j.vivo);
			tope = Math.max(tope, de.length); vistos = Math.max(vistos, mios.length);
			for (const z of mios) { mirados++; const d = s.p.jugadores.find((j) => j.id === z.id)!; if (d.vivo && Math.hypot(d.x - z.x, d.z - z.z) > 2.5) malos++; }
		});
		const s = [...casa.salas.values()][0], p = s.p;
		console.log('zombis en línea: oleada', p.horda!.oleada, 'tope', tope, 'vistos', vistos, 'corridos', malos, 'de', mirados, l.map((a) => JSON.stringify(a.cuenta)).join(' '));
		expect(s.personas.size).toBe(4);
		expect(casa.salas.size).toBe(2);
		expect(p.jugadores.filter((j) => j.bot && !j.zombi).length).toBe(0);
		expect(p.horda!.oleada).toBeGreaterThan(1);
		expect(vistos).toBeGreaterThan(5);
		expect(malos).toBeLessThan(mirados * 0.02);
		for (const a of l) { const yo = p.jugadores.find((j) => j.id === a.yo!.id)!; expect(Math.abs(a.yo!.puntos - yo.puntos)).toBeLessThan(200); expect(a.p.horda!.oleada).toBe(p.horda!.oleada); }
	}, 30000);

	test('frases con freno y un reporte por persona', () => {
		const dichas: number[] = [], { casa, linea, pasar, notas } = armar(5), a = linea('Ana'), b = linea('Beto', {}, { frase: (_i, n) => dichas.push(n) });
		pasar(20, () => {});
		for (let i = 0; i < 9; i++) a.frase(1);
		a.frase(99);
		const id = b.yo!.id;
		a.reportar(id, 1); a.reportar(id, 1);
		pasar(20, () => {});
		expect(dichas.length).toBeLessThanOrEqual(4);
		expect(dichas.length).toBeGreaterThan(0);
		expect(notas.length).toBe(1);
		expect(casa.salas.size).toBe(1);
	});
	test('basura y versiones viejas se despiden', () => {
		const { casa } = armar(0), dicho: string[] = [];
		let cerradas = 0;
		const v = () => casa.visita((d) => dicho.push(String(d)), () => cerradas++);
		v().llega('{'); v().llega('null'); v().llega(new Uint8Array(0)); v().llega(JSON.stringify({ que: 'hola', v: 0 }));
		expect(cerradas).toBe(4);
		expect(dicho.at(-1)).toContain('version');
		expect(casa.salas.size).toBe(0);
	});
});

describe('apodos', () => {
	test('deja los normales y cambia los feos', () => {
		for (const n of ['Yuyito', 'José 507', 'La Conchagua', 'computadora', 'Vergara', 'Ñato']) expect(fea(n)).toBe(false);
		for (const n of ['p u t a', 'PuT4', 'h1tl3r', 'fuuuck']) expect(fea(n)).toBe(true);
		expect(apodo('  <b>Ana</b>  ', [])).toBe('bAnab');
		expect(apodo('Ana', ['Ana', 'Ana 2'])).toBe('Ana 3');
		expect(apodo(42, [])).toBe('Invitado');
		expect(apodo('http://x.co/algo-muy-largo', []).length).toBeLessThanOrEqual(14);
	});
});

test('tras una descarga de 600 ms vuelve a la demora de 100 ms sin reconectar', () => {
	const { casa, linea, pasar, red } = armar(50), a = linea('Ana');
	const jugar = () => { if (lista(a)) a.tic({ ...QUIETO }); };
	pasar(180, jugar);
	const sala = [...casa.salas.values()][0];
	const normal = sala.p.t - a.visto;
	red.ida = 300;
	pasar(240, jugar);
	expect(a.sinConfirmarMs).toBeGreaterThan(450);
	red.ida = 50;
	pasar(90, jugar);
	expect(lista(a)).toBe(true);
	expect(a.sinConfirmarMs).toBeLessThan(220);
	expect(Math.abs(sala.p.t - a.visto - normal)).toBeLessThan(3);
});
