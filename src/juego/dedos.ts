// Los dedos sobre la pantalla. Se leen como toques (touch) y no como puntero: al decirle al navegador
// que cada toque ya es nuestro, ni la página ni la app que la tenga abierta se quedan con el arrastre.
// Donde no hay toques se usa el puntero, con el mismo camino.
import type { Controles } from './controles';

export type Boton = 'disparar' | 'saltar' | 'agachar' | 'apuntar' | 'recargar' | 'bailar' | 'lanzar' | 'usar' | 'pausa' | 'habla' | 'pinta' | 'mas' | 'otro' | 'nueva' | 'pone' | `carta${number}` | `obra${number}` | `arma${number}` | `sale${number}`;
interface Dedo { que: 'palanca' | 'mira' | Boton; x: number; y: number; t: number; /** Dónde se puso. */ x0?: number; y0?: number }
export interface Palanca { x: number; y: number; dx: number; dy: number }
/** Radio de la palanca y lo que se perdona en el centro. */
export const RADIO = 54;
const QUIETO = 0.14;
/** Botones que se dejan apretados y con los que además se puede mirar arrastrando. */
const SOSTIENE = ['disparar', 'saltar', 'agachar'];
/** Botones que quedan donde va el pulgar de mirar: cuentan al levantar el dedo, y si se arrastra, se mira. */
const DESLIZA = /^(arma\d|lanzar|apuntar|recargar)$/, CORRE = 12;

export class Dedos {
	private dedos = new Map<number, Dedo>();
	private quita: (() => void)[] = [];
	private conToques = 0;
	palanca: Palanca | null = null;
	/** Para saber qué pasa en un aparato que no tenemos a mano. */
	readonly cuenta = { puestos: 0, quitados: 0 };

	constructor(private zona: HTMLElement, private c: Controles, private avisa: { toca(b: Boton): void; palanca(p: Palanca | null): void; robado(veces: number): void }) {
		const en = (t: string, f: (e: never) => void) => { const o: AddEventListenerOptions = { passive: false }; zona.addEventListener(t, f as EventListener, o); this.quita.push(() => zona.removeEventListener(t, f as EventListener, o)); };
		const toque = (f: (id: number, x: number, y: number, e: Event) => void) => (e: TouchEvent) => { if (e.cancelable) e.preventDefault(); this.conToques = performance.now(); for (const q of e.changedTouches) f(q.identifier, q.clientX, q.clientY, e); };
		en('touchstart', toque((id, x, y) => this.pone(id, x, y)));
		en('touchmove', toque((id, x, y) => this.mueve(id, x, y)));
		en('touchend', toque((id) => this.suelta(id, false)));
		en('touchcancel', toque((id) => this.suelta(id, true)));
		// El puntero solo cuenta si de verdad no llegan toques.
		const puntero = (f: (e: PointerEvent) => void) => (e: PointerEvent) => { if (e.pointerType !== 'mouse' && !('ontouchstart' in window)) f(e); };
		en('pointerdown', puntero((e) => { try { zona.setPointerCapture(e.pointerId); } catch { /* sigue igual */ } this.pone(e.pointerId, e.clientX, e.clientY); }));
		en('pointermove', puntero((e) => this.mueve(e.pointerId, e.clientX, e.clientY)));
		en('pointerup', puntero((e) => this.suelta(e.pointerId, false)));
		en('pointercancel', puntero((e) => this.suelta(e.pointerId, true)));
		en('contextmenu', (e: Event) => e.preventDefault());
	}

	private pone(id: number, x: number, y: number) {
		this.cuenta.puestos++;
		this.c.usa('tactil');
		const b = (document.elementFromPoint(x, y) as Element | null)?.closest<HTMLElement>('[data-b]')?.dataset.b as Boton | undefined;
		if (b) {
			this.dedos.set(id, { que: b, x, y, t: performance.now(), x0: x, y0: y });
			if (DESLIZA.test(b)) return;
			if (SOSTIENE.includes(b)) { (this.c.dedo as Record<string, unknown>)[b] = true; if (b === 'saltar') this.c.tocar('salta'); else if (b === 'disparar') this.c.tocar('dispara'); }
			else this.avisa.toca(b);
			return;
		}
		const hay = [...this.dedos.values()].some((d) => d.que === 'palanca');
		if (!hay && x < innerWidth * 0.45) {
			this.dedos.set(id, { que: 'palanca', x, y, t: performance.now() });
			// Sobre la palanca dibujada, cuenta desde su centro: tocar arriba ya es caminar.
			const q = this.zona.querySelector('.quieta')?.getBoundingClientRect(), cx = q ? q.left + q.width / 2 : 0, cy = q ? q.top + q.height / 2 : 0, encima = !!q && Math.hypot(x - cx, y - cy) < RADIO + 12;
			this.palanca = { x: encima ? cx : x, y: encima ? cy : y, dx: 0, dy: 0 };
			this.empuja(x, y);
		} else this.dedos.set(id, { que: 'mira', x, y, t: performance.now() });
	}
	private mueve(id: number, x: number, y: number) {
		const d = this.dedos.get(id);
		if (!d) { this.pone(id, x, y); return; }
		if (DESLIZA.test(d.que)) {
			if (Math.hypot(x - d.x0!, y - d.y0!) < CORRE) return;
			d.que = 'mira';
		}
		if (d.que === 'palanca') this.empuja(x, y);
		else if (d.que === 'mira' || SOSTIENE.includes(d.que)) {
			const t = performance.now(), dt = Math.max(4, t - d.t);
			this.c.arrastrar(x - d.x, y - d.y, dt);
			d.t = t;
		}
		d.x = x; d.y = y;
	}
	private empuja(x: number, y: number) {
		const p = this.palanca!, l = Math.hypot(x - p.x, y - p.y);
		// La palanca sigue al dedo si se pasa: nunca se queda corta.
		if (l > RADIO) { p.x = x - ((x - p.x) * RADIO) / l; p.y = y - ((y - p.y) * RADIO) / l; }
		p.dx = x - p.x; p.dy = y - p.y;
		const m = Math.min(1, l / RADIO), k = m < QUIETO ? 0 : Math.min(1, m * 1.35) / (m || 1) / RADIO;
		this.c.dedo.mx = p.dx * k;
		this.c.dedo.mz = -p.dy * k;
		this.avisa.palanca({ ...p });
	}
	private suelta(id: number, robado: boolean) {
		const d = this.dedos.get(id);
		this.dedos.delete(id);
		if (!d) return;
		if (d.que === 'palanca') { this.palanca = null; this.c.dedo.mx = this.c.dedo.mz = 0; this.avisa.palanca(null); }
		else if (SOSTIENE.includes(d.que) && ![...this.dedos.values()].some((q) => q.que === d.que)) (this.c.dedo as Record<string, unknown>)[d.que] = false;
		else if (!robado && DESLIZA.test(d.que)) this.avisa.toca(d.que as Boton);
		if (robado) this.avisa.robado(++this.cuenta.quitados);
	}
	soltar() { for (const id of [...this.dedos.keys()]) this.suelta(id, false); }
	cerrar() { this.soltar(); this.quita.forEach((f) => f()); }
}
