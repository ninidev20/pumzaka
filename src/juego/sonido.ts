// Todos los sonidos se fabrican al abrir: ruido, golpes y tonos sumados a mano. No se descarga nada.
import { Azar } from '../nucleo/azar';

const FS = 32000;
type Onda = (t: number, z: Azar) => number;
const ex = (t: number, k: number) => Math.exp(-t * k);
const T = Math.PI * 2;
/** Tono que baja de f0 a f1; k es qué tan rápido. */
const baja = (t: number, f0: number, f1: number, k: number) => Math.sin(T * (f1 * t + ((f0 - f1) * (1 - Math.exp(-k * t))) / k));

/** Ruido con filtro que se cierra: el cuerpo de un disparo. */
function ruido(corte: (t: number) => number, env: (t: number) => number): Onda {
	let a = 0, b = 0;
	return (t, z) => { const f = Math.min(0.99, corte(t) / FS * T); a += (z.n() * 2 - 1 - a) * f; b += (a - b) * f; return b * env(t); };
}
const junta = (...o: Onda[]): Onda => (t, z) => o.reduce((s, f) => s + f(t, z), 0);
const tras = (d: number, o: Onda): Onda => (t, z) => (t < d ? 0 : o(t - d, z));
const clic = (f: number, k: number, v: number): Onda => (t) => Math.sin(T * f * t) * ex(t, k) * v;

/** Corneta: [cuándo, cuánto dura, nota baja, nota alta]. */
const pito = (l: [number, number, number, number][]): Onda => (t) => { let s = 0; for (const [d, n, a, b] of l) { const q = t - d; if (q < 0 || q > n) continue; const e = Math.min(1, q * 80, (n - q) * 40); for (const f of [a, b]) s += Math.tanh(Math.sin(T * f * q) * 2.4) * 0.26 * e; } return s; };

const RECETAS: Record<string, [number, () => Onda]> = {
	metralleta: [0.28, () => junta(ruido((t) => 700 + 9000 * ex(t, 60), (t) => ex(t, 26) * 1.5), (t) => baja(t, 230, 62, 55) * ex(t, 24) * 0.85, clic(2400, 160, 0.25), ruido(() => 900, (t) => (1 - ex(t, 60)) * ex(t, 15) * 0.5))],
	sniper: [0.95, () => junta(ruido((t) => 500 + 12000 * ex(t, 28), (t) => ex(t, 11) * 1.7), (t) => baja(t, 300, 42, 34) * ex(t, 9) * 1.1, clic(3100, 120, 0.4), ruido(() => 520, (t) => (1 - ex(t, 30)) * ex(t, 4.6) * 0.9))],
	bazuca: [0.8, () => junta(ruido((t) => 350 + 2600 * ex(t, 9), (t) => Math.min(1, t * 90) * ex(t, 7) * 1.4), (t) => baja(t, 170, 46, 18) * ex(t, 9) * 1.1, tras(0.03, ruido((t) => 2600 - 1500 * t, (t) => ex(t, 5) * 0.5)))],
	rifle: [0.4, () => junta(ruido((t) => 600 + 10000 * ex(t, 45), (t) => ex(t, 18) * 1.6), (t) => baja(t, 250, 52, 45) * ex(t, 17) * 0.95, clic(2700, 140, 0.3), ruido(() => 760, (t) => (1 - ex(t, 50)) * ex(t, 10) * 0.6))],
	escopeta: [0.7, () => junta(ruido((t) => 420 + 8200 * ex(t, 24), (t) => ex(t, 10) * 1.9), (t) => baja(t, 190, 40, 30) * ex(t, 9) * 1.2, tras(0.34, junta(ruido(() => 3600, (t) => ex(t, 60) * 0.5), clic(700, 60, 0.2))), tras(0.46, junta(ruido(() => 4800, (t) => ex(t, 70) * 0.5), clic(980, 70, 0.2))))],
	pistola: [0.24, () => junta(ruido((t) => 900 + 9500 * ex(t, 70), (t) => ex(t, 30) * 1.4), (t) => baja(t, 320, 84, 60) * ex(t, 28) * 0.8, clic(2900, 170, 0.3))],
	lanza: [0.22, () => junta(tras(0.0, clic(2100, 80, 0.25)), ruido((t) => 1200 + 4000 * t, (t) => Math.min(1, t * 40) * ex(t, 16) * 0.6))],
	bota: [0.1, () => junta(clic(640, 60, 0.5), ruido(() => 2600, (t) => ex(t, 70) * 0.5))],
	anota: [1, () => junta(...[523, 784, 1047, 1319].map((f, i) => tras(i * 0.09, junta(clic(f, 6, 0.3), clic(f * 2, 9, 0.1)))))],
	alarma: [0.5, () => junta((t) => Math.sin(T * (t < 0.2 ? 620 : 466) * t) * ex(t % 0.2, 5) * 0.5)],
	explosion: [1.5, () => junta(ruido((t) => 260 + 5200 * ex(t, 12), (t) => ex(t, 5) * 2.1), (t) => baja(t, 125, 27, 9) * ex(t, 4.2) * 1.5, ruido(() => 260, (t) => (1 - ex(t, 14)) * ex(t, 2.6) * 1.8), (t, z) => (z.n() < 0.012 ? z.n() - 0.5 : 0) * ex(t, 3) * 2)],
	golpe: [0.07, () => junta(clic(1850, 85, 0.6), clic(2780, 120, 0.35))],
	cabeza: [0.24, () => junta(clic(2350, 26, 0.5), clic(3525, 30, 0.35), clic(4700, 40, 0.2), ruido(() => 7000, (t) => ex(t, 120) * 0.5))],
	baja: [0.42, () => junta((t) => baja(t, 420, 180, 40) * ex(t, 20) * 0.7, tras(0.06, clic(784, 11, 0.4)), tras(0.06, clic(1568, 15, 0.16)), tras(0.13, clic(1175, 10, 0.4)), tras(0.13, clic(2350, 16, 0.14)))],
	herida: [0.24, () => junta((t) => baja(t, 190, 70, 30) * ex(t, 16) * 1.1, ruido(() => 700, (t) => ex(t, 24) * 0.9))],
	muerte: [0.8, () => junta((t) => baja(t, 330, 55, 5) * ex(t, 4.4) * 0.7, (t) => baja(t, 220, 40, 5) * ex(t, 4) * 0.6, ruido(() => 500, (t) => ex(t, 8) * 0.6))],
	paso: [0.09, () => junta(ruido(() => 900, (t) => ex(t, 60) * 1.1), (t) => baja(t, 120, 60, 60) * ex(t, 50) * 0.4)],
	salto: [0.16, () => ruido((t) => 700 + 3000 * t, (t) => Math.min(1, t * 60) * ex(t, 20) * 0.7)],
	caida: [0.2, () => junta((t) => baja(t, 130, 48, 40) * ex(t, 24) * 0.9, ruido(() => 800, (t) => ex(t, 32) * 0.7))],
	barrida: [0.5, () => ruido((t) => 1900 - 1500 * t, (t) => Math.min(1, t * 30) * ex(t, 5.5) * 0.7)],
	trampolin: [0.45, () => junta((t) => Math.sin(T * (180 * t + 700 * t * t) + Math.sin(T * 26 * t) * 1.4) * ex(t, 6) * 0.6)],
	sacar: [0.16, () => junta(tras(0.02, ruido(() => 3800, (t) => ex(t, 70) * 0.9)), tras(0.09, ruido(() => 5200, (t) => ex(t, 110) * 0.9)), tras(0.09, clic(900, 90, 0.3)))],
	saleCargador: [0.14, () => junta(ruido(() => 4200, (t) => ex(t, 80) * 1), clic(640, 60, 0.35), tras(0.05, ruido(() => 2400, (t) => ex(t, 60) * 0.5)))],
	entraCargador: [0.16, () => junta(clic(420, 50, 0.5), ruido(() => 3600, (t) => ex(t, 60) * 1.2), tras(0.045, junta(clic(1150, 90, 0.35), ruido(() => 6000, (t) => ex(t, 110) * 0.9))))],
	cerrojo: [0.24, () => junta(ruido(() => 5200, (t) => ex(t, 90) * 0.8), clic(1300, 90, 0.3), tras(0.12, junta(ruido(() => 4200, (t) => ex(t, 70) * 1), clic(820, 60, 0.35))))],
	vacio: [0.06, () => junta(clic(1500, 130, 0.4), ruido(() => 6000, (t) => ex(t, 160) * 0.4))],
	rebote: [0.1, () => junta(ruido(() => 3000, (t) => ex(t, 55) * 0.9), clic(520, 60, 0.3))],
	aparece: [0.5, () => junta((t) => Math.sin(T * (280 * t + 620 * t * t)) * Math.min(1, t * 30) * ex(t, 7) * 0.4, tras(0.12, clic(1320, 14, 0.2)))],
	zarpa: [0.5, () => junta((t) => Math.sin(T * (150 - 60 * t) * t + Math.sin(T * 31 * t) * 2.2) * Math.min(1, t * 20) * ex(t, 5) * 0.7, ruido((t) => 700 + 500 * Math.sin(t * 40), (t) => Math.min(1, t * 16) * ex(t, 7) * 0.8))],
	gemido: [1.1, () => junta((t) => Math.sin(T * (118 + 26 * Math.sin(t * 5)) * t + Math.sin(T * 23 * t) * 1.5) * Math.min(1, t * 5) * ex(t, 2.4) * 0.6, ruido((t) => 420 + 260 * Math.sin(t * 9), (t) => Math.min(1, t * 5) * ex(t, 3) * 0.7))],
	ruge: [1.6, () => junta(...[0, 0.12, 0.24, 0.36, 0.48, 0.6].map((d, i) => tras(d, junta(clic(i % 2 ? 1760 : 2090, 22, 0.35), clic(i % 2 ? 2640 : 3135, 30, 0.16)))), (t) => Math.sin(T * (92 - 22 * t) * t + Math.sin(T * 27 * t) * 2.6) * Math.min(1, t * 9) * ex(t, 2) * 0.8)],
	pisoton: [1, () => junta((t) => baja(t, 120, 30, 12) * ex(t, 5) * 1.5, ruido((t) => 300 + 2200 * ex(t, 16), (t) => ex(t, 6) * 1.5))],
	compra: [0.6, () => junta(clic(1319, 14, 0.4), tras(0.08, clic(1760, 9, 0.45)), tras(0.08, clic(3520, 14, 0.15)))],
	oleada: [1.5, () => junta(...[196, 233, 196, 311].map((f, i) => tras(i * 0.2, junta((t) => Math.sin(T * f * t) * ex(t, 5) * 0.4, (t) => Math.sin(T * f * 2.01 * t) * ex(t, 7) * 0.2))))],
	espray: [0.7, () => junta(ruido((t) => 5200 + 1800 * Math.sin(t * 40), (t) => Math.min(1, t * 30) * (t < 0.45 ? 0.8 : 0.8 * ex(t - 0.45, 18))), clic(2600, 90, 0.2), tras(0.06, clic(2200, 90, 0.2)))],
	boton: [0.07, () => clic(720, 60, 0.35)],
	canon: [1.3, () => junta(ruido((t) => 300 + 5200 * ex(t, 16), (t) => ex(t, 6) * 2), (t) => baja(t, 150, 32, 14) * ex(t, 5) * 1.6, clic(1500, 90, 0.3), tras(0.5, junta(ruido(() => 2600, (t) => ex(t, 40) * 0.35), clic(520, 40, 0.25))))],
	fijada: [0.16, () => (t) => (t % 0.08 < 0.05 ? Math.sin(T * 1480 * t) * 0.5 : 0)],
	feria: [0.5, () => junta(ruido((t) => 1800 + 2600 * ex(t, 9), (t) => Math.min(1, t * 40) * ex(t, 8) * 0.9), (t) => Math.sin(T * (700 * t + 900 * t * t)) * ex(t, 7) * 0.25)],
	pelota: [0.09, () => junta((t) => baja(t, 520, 180, 40) * ex(t, 60) * 0.8, ruido(() => 3200, (t) => ex(t, 110) * 0.6))],
	splat: [0.16, () => junta(ruido((t) => 900 + 2400 * ex(t, 40), (t) => ex(t, 34) * 1.2), (t) => baja(t, 260, 120, 40) * ex(t, 40) * 0.6)],
	choca: [0.6, () => junta(ruido((t) => 700 + 4200 * ex(t, 24), (t) => ex(t, 11) * 1.8), (t) => baja(t, 170, 50, 30) * ex(t, 12) * 1.1, clic(1130, 16, 0.22), clic(1790, 20, 0.16), tras(0.09, clic(2480, 24, 0.12)))],
	chapa: [0.12, () => junta(clic(940, 55, 0.5), clic(1510, 70, 0.35), ruido(() => 5200, (t) => ex(t, 90) * 0.6))],
	puerta: [0.3, () => junta(ruido(() => 900, (t) => ex(t, 40) * 1.2), (t) => baja(t, 150, 70, 40) * ex(t, 30), tras(0.11, junta(clic(700, 60, 0.4), ruido(() => 2400, (t) => ex(t, 60) * 0.8))))],
	// Bocinas. Todas nuestras: tonos cuadrados y melodías cortas.
	bocina0: [0.5, () => pito([[0, 0.42, 392, 494]])],
	bocina1: [0.95, () => pito([[0, 0.16, 311, 392], [0.18, 0.12, 311, 392], [0.32, 0.5, 415, 523]])],
	bocina2: [1.1, () => junta(...[0, 0.3, 0.45, 0.75].map((d) => tras(d, (t: number) => baja(t, 210, 78, 26) * ex(t, 13) * 0.9)), ...[0.15, 0.22, 0.6, 0.67, 0.9].map((d) => tras(d, (t: number) => baja(t, 480, 300, 50) * ex(t, 34) * 0.7)))],
	bocina3: [0.8, () => junta(...[0, 0.16, 0.32, 0.5].map((d, i) => tras(d, (t: number) => Math.sin(T * (1500 + i * 140 + 900 * Math.sin(t * 46)) * t) * Math.min(1, t * 60) * ex(t, 16) * 0.5)))],
	bocina4: [0.9, () => pito([[0, 0.2, 440, 466], [0.22, 0.2, 392, 370], [0.44, 0.4, 262, 277]])],
	bocina5: [0.9, () => junta(...[0, 0.13, 0.26, 0.52].map((d, i) => tras(d, (t: number) => Math.sin(T * 2350 * t + Math.sin(T * 34 * t) * 5) * Math.min(1, t * 90) * (t < (i === 3 ? 0.26 : 0.08) ? 0.42 : 0))))],
	bocina6: [1.2, () => pito([[0, 0.13, 392, 494], [0.15, 0.13, 392, 494], [0.3, 0.13, 523, 659], [0.45, 0.24, 587, 740], [0.72, 0.4, 523, 659]])],
	bocina7: [1.3, () => junta(pito([[0, 0.55, 185, 233]]), tras(0.5, ruido((t) => 2600 + 1500 * Math.sin(t * 9), (t) => Math.min(1, t * 14) * ex(t, 3.2) * 0.9)))],
	bocina8: [1.4, () => junta(...[0, 0.32, 0.6].map((d) => tras(d, junta((t: number) => Math.sin(T * (600 * t + 1500 * t * t)) * (t < 0.3 ? Math.min(1, t * 20) * 0.3 : 0), tras(0.31, junta(ruido((t) => 700 + 4200 * ex(t, 30), (t) => ex(t, 13) * 1.3), (t: number) => baja(t, 190, 60, 30) * ex(t, 16) * 0.8))))))],
	racha: [0.7, () => junta(...[523, 659, 784, 1047].map((f, i) => tras(i * 0.07, junta(clic(f, 9, 0.3), clic(f * 2, 14, 0.1)))))],
	fin: [1.4, () => junta(...[392, 523, 659, 784, 1047].map((f, i) => tras(i * 0.11, junta(clic(f, 4, 0.24), clic(f * 1.5, 6, 0.1)))))],
	tambor: [0.3, () => junta((t) => baja(t, 210, 78, 26) * ex(t, 13) * 0.9, ruido(() => 1600, (t) => ex(t, 90) * 0.5))],
	repique: [0.14, () => junta((t) => baja(t, 480, 300, 50) * ex(t, 34) * 0.7, ruido(() => 3600, (t) => ex(t, 120) * 0.5))]
};
export type Sonido = keyof typeof RECETAS;

/** Fabrica una onda. Va aparte para poder revisarla en las pruebas sin parlantes. */
export function fabricar(n: string, semilla = 1): Float32Array {
	const [dura, f] = RECETAS[n], o = f(), z = new Azar(semilla), d = new Float32Array(Math.floor(dura * FS));
	let pico = 0;
	for (let i = 0; i < d.length; i++) { const v = Math.tanh(o(i / FS, z) * 1.5); d[i] = v; pico = Math.max(pico, Math.abs(v)); }
	const fin = 0.01 * FS;
	for (let i = 0; i < d.length; i++) d[i] = (d[i] / (pico || 1)) * 0.9 * Math.min(1, (d.length - i) / fin);
	return d;
}
export const SONIDOS = Object.keys(RECETAS);

let ctx: AudioContext | null = null, sale: GainNode, musica: GainNode;
const listos = new Map<string, AudioBuffer>();
let volumen = 0.7, volMusica = 0.35;
const oido = { x: 0, y: 0, z: 0, giro: 0 };

/** Los navegadores solo dejan sonar después de un clic o un toque. */
export function despertar() {
	try {
		if (!ctx) {
			ctx = new AudioContext();
			sale = ctx.createGain();
			musica = ctx.createGain();
			const c = ctx.createDynamicsCompressor();
			c.threshold.value = -14; c.ratio.value = 5; c.attack.value = 0.002; c.release.value = 0.12;
			sale.connect(c); musica.connect(c); c.connect(ctx.destination);
			ponerVolumen(volumen, volMusica);
			// Primero lo que suena al primer tiro; el resto, de a poco.
			const l = [...SONIDOS];
			const sigue = () => { const n = l.shift(); if (!n) return; bufer(n); setTimeout(sigue, 4); };
			bufer('metralleta');
			sigue();
		}
		void ctx.resume().catch(() => {});
	} catch { ctx = null; }
}
export function ponerVolumen(v: number, m: number) { volumen = v; volMusica = m; if (ctx) { sale.gain.value = v * v; musica.gain.value = m * m; } }
export const dormir = () => void ctx?.suspend().catch(() => {});

function bufer(n: string): AudioBuffer {
	let b = listos.get(n);
	if (!b) { const d = fabricar(n); b = ctx!.createBuffer(1, d.length, FS); b.getChannelData(0).set(d); listos.set(n, b); }
	return b;
}
export function oir(x: number, y: number, z: number, giro: number) { oido.x = x; oido.y = y; oido.z = z; oido.giro = giro; }

export function sonar(n: string, v = 1, donde?: { x: number; y: number; z: number }, tono = 1, cuando = 0, alMusica = false) {
	if (!ctx || ctx.state !== 'running' || (!volumen && !alMusica)) return;
	let pan = 0, corte = 0;
	if (donde) {
		const dx = donde.x - oido.x, dy = donde.y - oido.y, dz = donde.z - oido.z, d = Math.hypot(dx, dy, dz);
		v *= 1 / (1 + (d / 9) ** 1.5);
		if (v < 0.006) return;
		if (d > 0.5) pan = ((dx * Math.cos(oido.giro) - dz * Math.sin(oido.giro)) / d) * 0.8;
		corte = d;
	}
	const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner();
	s.buffer = bufer(n);
	s.playbackRate.value = tono * (0.96 + Math.random() * 0.08);
	g.gain.value = v;
	p.pan.value = pan;
	let u: AudioNode = s;
	// Lejos se pierde el brillo.
	if (corte > 8) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(700, 14000 / (1 + corte / 9)); u.connect(f); u = f; }
	u.connect(g).connect(p).connect(alMusica ? musica : sale);
	s.start(cuando);
}

// Motores: dos voces que suenan seguido y solo cambian de tono. Una es la tuya; la otra, la del carro más cerca.
interface Voz { grave: OscillatorNode; agudo: OscillatorNode; ruido: AudioBufferSourceNode; filtro: BiquadFilterNode; roza: GainNode; vol: GainNode; pan: StereoPannerNode }
const voces: (Voz | null)[] = [null, null];
export interface Ronco { tanque: boolean; vuela?: 'heli' | 'avion'; v: number; turbo: boolean; derrapa: boolean; fuerza: number; donde?: { x: number; y: number; z: number } }
export function motor(n: 0 | 1, q: Ronco | undefined) {
	if (!ctx || ctx.state !== 'running') return;
	let z = voces[n];
	if (!q) { if (z) z.vol.gain.setTargetAtTime(0, ctx.currentTime, 0.08); return; }
	if (!z) {
		const grave = ctx.createOscillator(), agudo = ctx.createOscillator(), filtro = ctx.createBiquadFilter(), vol = ctx.createGain(), pan = ctx.createStereoPanner(), roza = ctx.createGain(), ruido = ctx.createBufferSource(), b = ctx.createBuffer(1, FS, FS), d = b.getChannelData(0), a = new Azar(8);
		for (let i = 0, u = 0; i < d.length; i++) { u += (a.n() * 2 - 1 - u) * 0.5; d[i] = u; }
		grave.type = 'sawtooth'; agudo.type = 'square'; filtro.type = 'lowpass'; ruido.buffer = b; ruido.loop = true; vol.gain.value = 0; roza.gain.value = 0;
		const mitad = ctx.createGain(); mitad.gain.value = 0.35;
		grave.connect(filtro); agudo.connect(mitad).connect(filtro); ruido.connect(roza).connect(vol); filtro.connect(vol).connect(pan).connect(sale);
		grave.start(); agudo.start(); ruido.start();
		z = voces[n] = { grave, agudo, ruido, filtro, roza, vol, pan };
	}
	const t = ctx.currentTime, v = Math.min(1.5, q.v);
	let f = q.fuerza, pan = 0;
	if (q.donde) { const dx = q.donde.x - oido.x, dz = q.donde.z - oido.z, l = Math.hypot(dx, q.donde.y - oido.y, dz); f /= 1 + (l / 8) ** 1.6; pan = ((dx * Math.cos(oido.giro) - dz * Math.sin(oido.giro)) / Math.max(1, l)) * 0.8; }
	// Cambios de marcha de mentira: el tono sube y vuelve a bajar.
	const marcha = q.tanque ? v : (v * 3) % 1, base = q.vuela === 'heli' ? 25 + (q.turbo ? 8 : 0) + v * 5 : q.vuela ? 62 + v * 46 : q.tanque ? 32 + v * 26 : 44 + marcha * 46 + v * 26 + (q.turbo ? 26 : 0);
	z.grave.frequency.setTargetAtTime(base, t, 0.05); z.agudo.frequency.setTargetAtTime(base * (q.vuela === 'heli' ? 3.02 : q.tanque ? 0.5 : 2.01), t, 0.05);
	z.filtro.frequency.setTargetAtTime(q.vuela === 'heli' ? 520 : q.vuela ? 700 + v * 500 : (q.tanque ? 210 : 340) + v * 520 + (q.turbo ? 900 : 0), t, 0.08);
	z.roza.gain.setTargetAtTime(q.vuela ? 0.3 : q.derrapa ? 0.9 : q.tanque ? 0.12 + v * 0.3 : q.turbo ? 0.5 : v * 0.12, t, 0.06);
	z.vol.gain.setTargetAtTime(f * (0.2 + v * 0.16), t, 0.08);
	z.pan.pan.setTargetAtTime(pan, t, 0.05);
}
export function callarMotores() { motor(0, undefined); motor(1, undefined); }

// La lluvia: ruido que suena seguido y solo cambia de volumen. De lejos es grave, encima es brillante.
let agua: { vol: GainNode; filtro: BiquadFilterNode } | null = null;
export function llover(v: number) {
	if (!ctx || ctx.state !== 'running' || (!agua && v <= 0.01)) return;
	if (!agua) {
		const b = ctx.createBuffer(1, FS * 2, FS), d = b.getChannelData(0), s = ctx.createBufferSource(), vol = ctx.createGain(), filtro = ctx.createBiquadFilter();
		for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.02 ? 1 : 0.45);
		s.buffer = b; s.loop = true; filtro.type = 'lowpass'; vol.gain.value = 0;
		s.connect(filtro).connect(vol).connect(sale); s.start();
		agua = { vol, filtro };
	}
	agua.vol.gain.setTargetAtTime(Math.min(1, v) * 0.16, ctx.currentTime, 0.2);
	agua.filtro.frequency.setTargetAtTime(700 + Math.min(1, v) ** 2 * 6500, ctx.currentTime, 0.2);
}

// Tamborera del menú y del final: un patrón nuestro de dieciséis golpes.
let paso = 0, sigue = 0;
const GRAVE = 'x..x..x...x.x...', AGUDO = '..x.xx.x..x..xx.';
export function tamborera(fuerza: number) {
	if (!ctx || ctx.state !== 'running' || !volMusica) return;
	if (sigue < ctx.currentTime - 0.3) sigue = ctx.currentTime + 0.05;
	while (sigue < ctx.currentTime + 0.12) {
		const i = paso % 16;
		if (GRAVE[i] === 'x') sonar('tambor', 0.7 * fuerza, undefined, i === 10 ? 1.3 : 1, sigue, true);
		if (AGUDO[i] === 'x') sonar('repique', 0.4 * fuerza, undefined, i % 3 ? 1 : 1.25, sigue, true);
		sigue += 60 / 118 / 4;
		paso++;
	}
}
