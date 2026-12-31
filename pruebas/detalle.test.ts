import { describe, expect, test } from 'bun:test';
import { DetalleProgresivo, permiteDetalle, urlDetalle } from '../src/juego/detalle';

const pasar = (d: DetalleProgresivo, s: number, fps: number, puede = true, juega = true) => {
	for (let i = 0; i < s * fps; i++) d.cuadro(1 / fps, puede, juega);
};
describe('detalle progresivo', () => {
	test('primero juega con la base, el lobby no descarga y la alta necesita fluidez sostenida', () => {
		const d = new DetalleProgresivo();
		pasar(d, 10, 60, true, false); expect(d.activo).toBe(false);
		pasar(d, 4, 60); expect(d.activo).toBe(false);
		pasar(d, 2, 60); expect(d.activo).toBe(true);
	});
	test('baja si cae el rendimiento, sin reintentos continuos', () => {
		const d = new DetalleProgresivo();
		pasar(d, 6, 60); expect(d.activo).toBe(true);
		pasar(d, 1, 30); expect(d.activo).toBe(true);
		pasar(d, 2, 30); expect(d.activo).toBe(false);
		pasar(d, 20, 60); expect(d.activo).toBe(false);
	});
	test('la base manual, GPU de software y ahorro de datos nunca cargan detalle', () => {
		expect(permiteDetalle('alta', 'baja', false, false)).toBe(false);
		expect(permiteDetalle('alta', 'alta', true, false)).toBe(false);
		expect(permiteDetalle('alta', 'auto', false, true)).toBe(false);
		expect(permiteDetalle('alta', 'auto', false, false, '2g')).toBe(false);
		expect(permiteDetalle('alta','auto',false,false,'4g',2)).toBe(false);
		expect(permiteDetalle('alta','auto',false,false,'4g',8)).toBe(true);
	});
	test('el cambio de mapa o de calidad devuelve la base', () => {
		const d = new DetalleProgresivo(); pasar(d, 6, 60);
		d.cuadro(1/60, false, true); expect(d.activo).toBe(false);
		expect(urlDetalle('asfalto','/pumzaka')).toBe('/pumzaka/detalle/v1/asfalto.webp');
		expect(urlDetalle('asfalto','/')).toBe('./detalle/v1/asfalto.webp');
	});
});
