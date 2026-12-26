// Graba partidas jugadas por un bot en tu lugar, sin navegador: el video crudo de cada modo y todo lo que sonó.
// OLEADA=4 arranca los zombis en la quinta (sale el jefe); CELEBRA=1 baila tras cada baja; FIN=6 acaba la partida a los seis segundos.
// xvfb-run -a node --import tsx herramientas/trailer.mts <página> <carpeta> <modo> <segundos> [mapa] [semilla]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { abrir } from './mesa';
import { NIVELES } from '../src/nucleo/bot';
import { G, SENCILLA, TIPOS } from '../src/nucleo/galas';

const [, , pagina, carpeta, modo, dura, mapa = '', vuelta = '0'] = process.argv, W = 1280, H = 720, FPS = 30, nombre = `${carpeta}/${modo}-${mapa || 'x'}-${vuelta}`;
mkdirSync(carpeta, { recursive: true });

// Un parlante de mentira: anota qué sonó, cuándo, qué tan duro y de qué lado.
let ahora = 0; const sono: object[] = [], ondas: Float32Array[] = [], curvas: { que: string; t: number; v: number }[] = [];
class Perilla { constructor(public value = 0, private que = '') {} setTargetAtTime(v: number) { this.value = v; if (this.que) curvas.push({ que: this.que, t: ahora, v }); } setValueAtTime(v: number) { this.value = v; } linearRampToValueAtTime(v: number) { this.value = v; } exponentialRampToValueAtTime(v: number) { this.value = v; } cancelScheduledValues() {} }
class Nodo { a: Nodo | null = null; gain = new Perilla(1); pan = new Perilla(); frequency = new Perilla(); Q = new Perilla(); threshold = new Perilla(); ratio = new Perilla(); attack = new Perilla(); release = new Perilla(); type = ''; connect(n: Nodo) { this.a = n; return n; } disconnect() {} }
class Fuente extends Nodo { buffer: { n: number; d: Float32Array } | null = null; playbackRate = new Perilla(1); loop = false; stop() {} start(t = 0) { if (this.loop || !this.buffer) return; let v = 1, p = 0, corte = 0, n = this.a, musica = false; while (n) { v *= n.gain.value; p += n.pan.value; if (n.type === 'lowpass') corte = n.frequency.value; if (n === parlante.musica) musica = true; n = n.a; } if (ondas[this.buffer.n] === undefined) ondas[this.buffer.n] = this.buffer.d; sono.push({ t: Math.max(ahora, t), n: this.buffer.n, v, p, r: this.playbackRate.value, corte, musica }); } }
const parlante = { musica: null as Nodo | null }; let voces = 0, hechas = 0;
class Parlante { state = 'running'; destination = new Nodo(); get currentTime() { return ahora; } async resume() {} async suspend() {}
	createGain() { const g = new Nodo(); if (++hechas === 2) parlante.musica = g; return g; } createDynamicsCompressor() { return new Nodo(); } createStereoPanner() { return new Nodo(); } createBiquadFilter() { return new Nodo(); }
	createOscillator() { const o = Object.assign(new Nodo(), { start() {}, stop() {} }); o.frequency = new Perilla(0, `f${voces++}`); return o; }
	createBuffer(_c: number, l: number) { const d = new Float32Array(l), n = ondas.length; ondas.length++; return { n, d, getChannelData: () => d }; } createBufferSource() { return new Fuente(); } }
Object.assign(globalThis, { AudioContext: Parlante });

const m = await abrir(W, H, false, pagina), j = m.j, gl = m.gl;
Object.assign(j.ajustes, { ...(modo === 'menu' ? {} : { modo, mapa }), nombre: 'Tú', calidad: 'alta', campo: 95, compas: 3, aspecto: 1, musica: 0, volumen: 1, verNumeros: false, dificultad: 'suave', armas: ['metralleta', 'escopeta', 'sniper'] });
j.ajustes.gala = SENCILLA.map((_, i) => (i < TIPOS.length ? [1, 9, 7, 5, 3, 2][i] : i === G.carro ? 1 : i === G.baile ? 2 : 1));
for (let i = 0; i < Number(vuelta) * 37; i++) j.semilla++;
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-vf', 'vflip', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', nombre + '.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
let bajas = 0, muertes = 0, quieto = 0, tras = 0;
const env = process.env, notas: { t: number; que: string; v?: number }[] = [], d = new Uint8Array(W * H * 4);
if (modo !== 'menu') {
	j.jugar(); const B = j.bots[0].constructor; let yo = j.yo, b = new B(yo.id, { ...NIVELES.bravo, tiembla: 0.016 }, 5), g = yo.giro, a = 0;
	const c = j.controles;
	c.leer = (dt: number) => {
		if (j.yo !== yo) { yo = j.yo; b = new B(yo.id, NIVELES.bravo, 5); }
		const e = { ...b.decidir(j.p, j.caminos) }, corto = (x: number) => Math.atan2(Math.sin(x), Math.cos(x)), k = 1 - Math.exp(-dt * 13);
		g += corto(e.giro - g) * k; a += (e.alza - a) * k; c.giro = g; c.alza = a; e.giro = g; e.alza = a;
		if (quieto > 0) { quieto -= dt; return { ...e, mx: 0, mz: 0, disparar: false, saltar: false, agachar: false, lanzar: false, arma: -1, bailar: quieto > 2.9 && !yo.baile }; }
		return e;
	};
	j.capturar = true; j.pantalla = 'jugando';
	if (env.OLEADA && j.p.horda) { j.p.horda.oleada = Number(env.OLEADA); for (const q of j.p.jugadores) if (!q.zombi) q.armas = [...(q === j.yo ? ['rifle', 'escopeta'] : ['metralleta', 'pistola'])], q.balas = [30, 8]; }
}
for (let i = 0; i < Number(dura) * FPS; i++) {
	ahora = i / FPS;
	if (modo === 'menu') { if (i === 30) j.saludar(); }
	if (env.FIN && ahora >= Number(env.FIN) && !j.p.fin) { j.p.fin = true; j.pantalla = 'jugando'; for (const q of j.p.jugadores) q.bajas = q === j.yo ? 25 : 24 - (q.id % 19); j.terminar(); }
	await m.pasar(2 / 60);
	if (i % 8 === 0) await new Promise((r) => setTimeout(r, 0));
	gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, d);
	if (!ff.stdin.write(Buffer.from(d))) await new Promise((r) => ff.stdin.once('drain', r));
	const yo = j.yo; if (yo) { if (yo.bajas > bajas) { notas.push({ t: ahora, que: 'baja', v: yo.bajas }); if (env.CELEBRA) quieto = 3.2; } if (yo.muertes > muertes) notas.push({ t: ahora, que: 'muerte' }); bajas = yo.bajas; muertes = yo.muertes; if (i % 15 === 0) notas.push({ t: ahora, que: yo.en ? 'carro' : yo.vivo ? 'pie' : 'fuera' }); }
	if (j.pantalla === 'fin') { if (!tras) { tras = ahora; notas.push({ t: ahora, que: 'fin' }); } if (ahora > tras + 6) break; }
}
ff.stdin.end(); await new Promise((r) => ff.on('close', r));
writeFileSync(nombre + '.json', JSON.stringify({ sono, notas, curvas, ondas: ondas.map((o) => (o ? Buffer.from(new Uint8Array(o.buffer, o.byteOffset, o.byteLength)).toString('base64') : '')) }));
console.log(nombre, 'bajas', bajas, 'muertes', muertes, 'errores', m.errores.length, String(m.errores[0] ?? ''));
process.exit(0);
