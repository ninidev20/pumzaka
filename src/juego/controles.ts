// Teclado y mouse, dedos o control de consola: todo termina en la misma Entrada.
import { QUIETO, type Entrada } from '../nucleo/partida';
import { topar } from '../motor/mates';
import type { Ajustes } from './ajustes';

export type Aparato = 'teclado' | 'tactil' | 'control';
const TECLAS: Record<string, string> = { KeyW: 'arriba', ArrowUp: 'arriba', KeyS: 'abajo', ArrowDown: 'abajo', KeyA: 'izq', ArrowLeft: 'izq', KeyD: 'der', ArrowRight: 'der', Space: 'salta', ShiftLeft: 'agacha', KeyC: 'agacha', ControlLeft: 'agacha', KeyR: 'recarga', KeyG: 'lanza', KeyT: 'baila', KeyB: 'pone', KeyQ: 'cambia', KeyF: 'usa', KeyE: 'usa', Digit1: 'a0', Digit2: 'a1', Digit3: 'a2', Digit4: 'a3', Digit5: 'a4' };

export class Controles {
	aparato: Aparato = 'teclado';
	giro = 0;
	alza = 0;
	/** Lo que escriben los botones en pantalla. */
	dedo = { mx: 0, mz: 0, disparar: false, apuntar: false, saltar: false, agachar: false, recargar: false, bailar: false, lanzar: false, usar: false, arma: -1 };
	private abajo = new Set<string>();
	private pide = -1;
	private rueda = 0;
	/** Toques cortos que no se pueden perder entre dos tics. */
	private toque = new Set<string>();
	private anterior: boolean[] = [];
	private quita: (() => void)[] = [];
	/** Mouse sin captura: se mira arrastrando. */
	private arrastra = false;
	atrapado = false;
	private tocado = -9999;
	/** Lo que se frena la mirada cuando la cruz pasa sobre alguien (dedos y control). */
	freno = 1;
	aumento = 1;
	/** Mirada hecha desde el último cuadro, para el balanceo del arma. */
	movio = { x: 0, y: 0 };

	constructor(private lienzo: HTMLElement, private ajustes: () => Ajustes, private avisa: { suelta(): void; pausa(): void; tabla(v: boolean): void; frases(): void; espray(): void; numero(n: number): boolean; pone(): void; aparato(a: Aparato): void }) {
		const en = <K extends keyof WindowEventMap>(t: K, f: (e: WindowEventMap[K]) => void, o?: AddEventListenerOptions, q: EventTarget = window) => { q.addEventListener(t, f as EventListener, o); this.quita.push(() => q.removeEventListener(t, f as EventListener, o)); };
		en('keydown', (e) => {
			if (!this.activo || (e.target as HTMLElement)?.tagName === 'INPUT') return;
			if (e.code === 'Tab') { e.preventDefault(); this.avisa.tabla(true); return; }
			if (e.code === 'Escape' || e.code === 'KeyP') { if (!this.atrapado || e.code === 'KeyP') this.avisa.pausa(); return; }
			if (e.code === 'KeyV') { this.avisa.frases(); return; }
			if (e.code === 'KeyX') { this.avisa.espray(); return; }
			if (e.code === 'KeyB') { this.avisa.pone(); return; }
			if (/^Digit[1-8]$/.test(e.code) && this.avisa.numero(+e.code[5] - 1)) return;
			const k = TECLAS[e.code];
			if (!k || this.soloDedos) return;
			e.preventDefault();
			this.usa('teclado');
			if (!e.repeat) { this.abajo.add(k); this.toque.add(k); if (/^a\d/.test(k)) this.pide = +k[1]; if (k === 'cambia') this.rueda++; }
		});
		en('keyup', (e) => { if (e.code === 'Tab') this.avisa.tabla(false); const k = TECLAS[e.code]; if (k) this.abajo.delete(k); });
		en('blur', () => this.soltarTodo());
		// El primer toque basta para sacar los botones, aunque el aparato diga que tiene mouse.
		en('touchstart', () => { this.tocado = performance.now(); if (this.activo) this.usa('tactil'); }, { passive: true, capture: true });
		en('mousedown', (e) => {
			// Después de un toque el navegador inventa un clic de mouse: ese no cuenta.
			if (!this.activo || this.soloDedos || e.target !== this.lienzo || performance.now() - this.tocado < 1200) return;
			this.usa('teclado');
			if (!this.atrapado) this.atrapar();
			this.arrastra = true;
			const k = e.button === 0 ? 'dispara' : e.button === 2 ? 'apunta' : '';
			if (k) { this.abajo.add(k); this.toque.add(k); }
		});
		en('mouseup', (e) => { this.arrastra = false; this.abajo.delete(e.button === 0 ? 'dispara' : 'apunta'); });
		en('mousemove', (e) => {
			if (!this.activo || this.soloDedos || (!this.atrapado && !this.arrastra)) return;
			// Algunos navegadores sueltan un salto enorme de vez en cuando.
			if (Math.abs(e.movementX) > 600 || Math.abs(e.movementY) > 600) return;
			const s = 0.0022 * this.ajustes().sensibilidad * this.lentitud();
			this.mirar(e.movementX * s, e.movementY * s);
		});
		en('contextmenu', (e) => { if (this.activo) e.preventDefault(); });
		en('wheel', (e) => { if (this.activo && Math.abs(e.deltaY) > 3) this.rueda += Math.sign(e.deltaY); }, { passive: true });
		en('pointerlockchange' as 'blur', () => {
			const antes = this.atrapado;
			this.atrapado = document.pointerLockElement === this.lienzo;
			if (antes && !this.atrapado) { this.soltarTodo(); this.avisa.suelta(); }
		}, undefined, document);
	}
	activo = false;
	/** En la liga de celular el teclado, el mouse y el control no cuentan. */
	soloDedos = false;
	/** Pide el mouse. Si el navegador no deja, se mira arrastrando. */
	atrapar() {
		if (this.aparato === 'tactil') return;
		try { const r = (this.lienzo.requestPointerLock as (o?: object) => Promise<void> | void)({ unadjustedMovement: true }); r?.catch?.(() => { try { void (this.lienzo.requestPointerLock() as unknown as Promise<void>)?.catch?.(() => {}); } catch { /* se arrastra */ } }); } catch { /* se arrastra */ }
	}
	soltar() { if (document.pointerLockElement) document.exitPointerLock(); }
	soltarTodo() { this.abajo.clear(); this.toque.clear(); Object.assign(this.dedo, { mx: 0, mz: 0, disparar: false, apuntar: false, saltar: false, agachar: false, recargar: false, bailar: false, lanzar: false, usar: false, arma: -1 }); this.arrastra = false; }
	usa(a: Aparato) { if (a !== this.aparato) { this.aparato = a; this.avisa.aparato(a); } }
	private lentitud() { return this.aumento > 1.01 ? this.ajustes().apuntando / this.aumento : 1; }
	mirar(dx: number, dy: number) {
		if (this.ajustes().invertir) dy = -dy;
		this.giro -= dx;
		this.alza = topar(this.alza - dy, -1.54, 1.54);
		this.movio.x += dx;
		this.movio.y += dy;
	}
	/** Pide algo por número, como si fuera un arma. */
	pedir(n: number) { this.pide = n; }
	/** Un toque corto cuenta aunque el dedo se levante antes del siguiente tic. */
	tocar(n: string) { this.toque.add(n); }
	/** Mirada con el dedo, en píxeles y milisegundos: despacio es fina y con un tirón da media vuelta. */
	arrastrar(dx: number, dy: number, dt = 16) {
		const v = Math.hypot(dx, dy) / dt, s = 0.0088 * (1 + Math.min(1, v / 1.4) * 0.9) * this.ajustes().tactil * this.lentitud() * this.freno;
		this.usa('tactil');
		this.mirar(dx * s, dy * s);
	}
	private leerControl(dt: number, e: Entrada) {
		if (this.soloDedos) return;
		const c = typeof navigator.getGamepads === 'function' ? [...navigator.getGamepads()].find((g) => g && g.mapping === 'standard') : null;
		if (!c) return;
		const zona = (v: number) => (Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86), [lx, ly, rx, ry] = c.axes.map(zona), b = c.buttons.map((q) => q.pressed || q.value > 0.4);
		if (lx || ly || rx || ry || b.some(Boolean)) this.usa('control');
		if (this.aparato !== 'control') return;
		e.mx += lx; e.mz -= ly;
		const curva = (v: number) => Math.sign(v) * Math.abs(v) ** 1.7, s = 3.6 * dt * this.ajustes().sensibilidad * this.lentitud() * this.freno;
		this.mirar(curva(rx) * s, curva(ry) * s * 0.75);
		e.disparar ||= b[7]; e.apuntar ||= b[6]; e.saltar ||= b[0]; e.agachar ||= b[1] || b[11]; for (const [i, n] of [[2, 'recarga'], [2, 'usa'], [13, 'baila'], [4, 'lanza']] as const) if (b[i] && !this.anterior[i]) this.toque.add(n);
		if (b[3] && !this.anterior[3]) this.rueda++;
		if (b[5] && !this.anterior[5]) this.rueda++;
		// Con la bandeja abierta la cruceta escoge; si no, hace lo de siempre.
		const cruz = [14, 12, 15].findIndex((i) => b[i] && !this.anterior[i]), tomada = cruz >= 0 && this.avisa.numero(cruz);
		if (b[10] && !this.anterior[10]) this.avisa.pone();
		if (!tomada && b[12] && !this.anterior[12]) this.avisa.frases();
		if (!tomada && b[15] && !this.anterior[15]) this.avisa.espray();
		if (b[9] && !this.anterior[9]) this.avisa.pausa();
		this.avisaTabla(b[8]);
		this.anterior = b;
	}
	private tablaVista = false;
	private avisaTabla(v: boolean) { if (v !== this.tablaVista) { this.tablaVista = v; this.avisa.tabla(v); } }

	/** Una vez por cuadro. */
	leer(dt: number, arma: number, armas: number): Entrada {
		const e: Entrada = { ...QUIETO }, k = (n: string) => this.abajo.has(n) || this.toque.has(n), d = this.dedo;
		if (!this.activo) return { ...e, giro: this.giro, alza: this.alza };
		e.mx = (k('der') ? 1 : 0) - (k('izq') ? 1 : 0) + d.mx;
		e.mz = (k('arriba') ? 1 : 0) - (k('abajo') ? 1 : 0) + d.mz;
		e.disparar = k('dispara') || d.disparar; e.apuntar = k('apunta') || d.apuntar; e.saltar = k('salta') || d.saltar; e.agachar = k('agacha') || d.agachar;
		// Estas van una vez por toque: con pocos cuadros por segundo, dejar la tecla puesta te subía y te bajaba.
		const una = (n: string) => this.toque.has(n);
		this.leerControl(dt, e);
		e.recargar = una('recarga') || d.recargar; e.bailar = una('baila') || d.bailar; e.lanzar = una('lanza') || d.lanzar; e.usar = una('usa') || d.usar;
		if (this.pide >= 0) e.arma = this.pide;
		else if (d.arma >= 0) e.arma = d.arma;
		else if (this.rueda) e.arma = (((arma + Math.sign(this.rueda)) % armas) + armas) % armas;
		e.giro = this.giro;
		e.alza = this.alza;
		return e;
	}
	/** Se llama cuando al menos un tic ya usó lo leído. */
	usado() { this.toque.clear(); this.pide = -1; this.rueda = 0; this.dedo.arma = -1; this.dedo.recargar = false; this.dedo.bailar = false; this.dedo.lanzar = this.dedo.usar = false; }
	cerrar() { this.quita.forEach((f) => f()); this.soltar(); }
}
