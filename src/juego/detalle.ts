// La primera partida nunca espera por estos recursos. El detalle no cambia el mundo ni sus reglas.
export const DETALLES = [
	{ nombre: 'asfalto', ancho: 256, alto: 256 },
	{ nombre: 'concreto', ancho: 256, alto: 256 },
	{ nombre: 'contLado', ancho: 512, alto: 256 },
	{ nombre: 'contPunta', ancho: 256, alto: 256 },
	{ nombre: 'madera', ancho: 128, alto: 128 }
] as const;
export type Detalle = typeof DETALLES[number];
export const urlDetalle = (nombre: Detalle['nombre'], ruta: string) =>
	(ruta === '/pumzaka' || ruta.startsWith('/pumzaka/') ? '/pumzaka/' : './') + 'detalle/v1/' + nombre + '.webp';

export function permiteDetalle(nivel: string, elegido: string, software: boolean, datos: boolean, red?: string, memoria?: number) {
	return !software && !datos && !/^(slow-)?2g$/.test(red ?? '') && (memoria === undefined || memoria >= 4)
		&& (elegido === 'alta' || (elegido === 'auto' && nivel === 'alta'));
}

// Histéresis: cinco segundos medidos de fluidez para subir, dos de lentitud para volver a la base.
// Después de una caída no se vuelve a intentar en la misma sesión: evita saltos de calidad.
export class DetalleProgresivo {
	private segundos = 0;
	private cuadros = 0;
	private buenos = 0;
	private malos = 0;
	activo = false;
	agotado = false;
	cuadro(dt: number, puede: boolean, jugando: boolean) {
		if (!puede) { this.cancelar(); return; }
		if (!jugando) { this.segundos = this.cuadros = this.buenos = this.malos = 0; return; }
		if (this.agotado || !(dt > 0)) return;
		this.segundos += Math.min(dt, 1);
		this.cuadros++;
		if (this.segundos < 1) return;
		const fps = this.cuadros / this.segundos;
		this.segundos = this.cuadros = 0;
		if (this.activo) {
			this.malos = fps < 45 ? this.malos + 1 : 0;
			if (this.malos >= 2) { this.cancelar(); this.agotado = true; }
		} else {
			this.buenos = fps >= 55 ? this.buenos + 1 : 0;
			if (this.buenos >= 5) this.activo = true;
		}
	}
	cancelar() { this.activo = false; this.segundos = this.cuadros = this.buenos = this.malos = 0; }
}
