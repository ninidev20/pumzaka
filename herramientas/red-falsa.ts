// Una red de mentira para las pruebas: entrega en orden, con la espera y los brincos que se le pidan.
import { Azar } from '../src/nucleo/azar';
import type { Casa } from '../servidor/casa';
import type { Conectar } from '../src/red/linea';

export class RedFalsa {
	private cola: { t: number; f: () => void }[] = [];
	ahora = 0;
	private z: Azar;
	/** Ida y brinco en milisegundos. */
	constructor(private casa: Casa, public ida = 40, public brinco = 0, semilla = 5) { this.z = new Azar(semilla); }
	readonly cortes: (() => void)[] = [];
	luego = (f: () => void, ms: number) => { this.cola.push({ t: this.ahora + ms, f }); };
	conectar: Conectar = (o) => {
		let abierta = true, idaT = 0, vueltaT = 0;
		// En TCP nada se adelanta: un paquete atrasado atrasa a los de atrás.
		const ida = (f: () => void) => { idaT = Math.max(idaT, this.ahora + this.ida + this.z.n() * this.brinco); this.cola.push({ t: idaT, f }); };
		const vuelta = (f: () => void) => { vueltaT = Math.max(vueltaT, this.ahora + this.ida + this.z.n() * this.brinco); this.cola.push({ t: vueltaT, f }); };
		const cerrar = () => { if (!abierta) return; abierta = false; v.seFue(); vuelta(() => o.cierra()); };
		const v = this.casa.visita((d) => { if (abierta) { const c = typeof d === 'string' ? d : d.slice(); vuelta(() => o.llega(c)); } }, () => cerrar());
		this.cortes.push(cerrar);
		ida(() => o.abre());
		return { enviar: (d) => { const c = typeof d === 'string' ? d : d.slice(); ida(() => { if (abierta) v.llega(c); }); }, cerrar: () => ida(cerrar) };
	};
	/** Avanza el reloj y entrega lo que ya llegó. */
	pasar(ms: number) {
		this.ahora += ms;
		for (;;) {
			let m = -1;
			for (let i = 0; i < this.cola.length; i++) if (this.cola[i].t <= this.ahora && (m < 0 || this.cola[i].t < this.cola[m].t)) m = i;
			if (m < 0) return;
			this.cola.splice(m, 1)[0].f();
		}
	}
}
