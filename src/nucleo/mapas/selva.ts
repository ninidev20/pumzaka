// «La Quebrada»: un río hundido entre ruinas y ranchos, con neblina. También es igual de media vuelta.
import type { DatosMapa } from '../mapa';
import { aparecerDoble, Piezas, puestosDobles } from './piezas';

/** Troncos grandes: el dibujo les pone copa encima. */
export const ARBOLES: [number, number, number][] = [[-10.6, 7.2, 1.9], [-7.6, -17.4, 1.6], [-27, -5.2, 1.7], [-13.4, 18.4, 1.7]];

export function selva(): DatosMapa {
	const p = new Piezas();
	// El río corre hundido de norte a sur.
	p.de(-5, -2, -28, 5, -0.7, 28, 'rio');
	p.par(() => {
		p.de(-36, -2, -28, -5, 0, 28, 'pasto');
		for (const [z, l] of [[-9.5, 4], [6, 3.4]]) p.de(-5, -0.7, z, -3, 0, z + l, 'arena', 0xffffff, 2);
		// Paredes del cañón.
		const alto = [6.4, 7.6, 6, 7.2, 6.8];
		alto.forEach((h, i) => p.de(-36, 0, -28 + i * 11.2, -30, h, -16.8 + i * 11.2, i % 2 ? 'hoja' : 'piedra', i % 2 ? 0xffffff : 0xcfd6bc));
		p.de(-30, 0, -28, -17, 6.6, -22, 'piedra', 0xcfd6bc);
		p.de(-17, 0, -28, -5, 7.6, -22, 'hoja');
		p.de(5, 0, -28, 18, 6.2, -22, 'piedra', 0xcfd6bc);
		p.de(18, 0, -28, 30, 7.2, -22, 'hoja');
		p.de(-5, -0.7, -28, 5, 6.8, -22, 'rio', 0xf2fffa);
		p.de(-36, 6, -28, 36, 40, -22, 'invisible');
		p.de(-36, 6, -22, -30, 40, 28, 'invisible');
	});

	// Puente de piedra sobre el río: por arriba se cruza, por abajo también se pasa.
	p.de(-5, 1.6, -2, 5, 2, 2, 'piedra');
	p.par(() => {
		p.de(-9.6, 0, -2, -5, 2, 2, 'piedra', 0xffffff, 1);
		p.de(-5, -0.7, -2, -4.2, 1.6, 2, 'piedra');
		p.de(-5, 2, -2, -1.6, 2.95, -1.65, 'piedra');
		p.de(1.4, 2, -2, 4.2, 2.95, -1.65, 'piedra');
		p.de(-6.2, -0.15, -15, 6.2, 0.3, -13.4, 'tronco');
	});

	p.par(() => {
		// La ruina: dos terrazas y un techo roto.
		p.de(-26, 0, -18.5, -14, 1.6, -6.5, 'piedra');
		p.de(-24.5, 1.6, -17.2, -16, 3.2, -10.2, 'piedra');
		p.de(-14, 0, -14.6, -10.6, 1.6, -11.6, 'piedra', 0xffffff, 2);
		p.de(-22, 0, -6.5, -19, 1.6, -3.2, 'piedra', 0xffffff, 4);
		p.de(-20.6, 1.6, -10.2, -17, 3.2, -8.6, 'piedra', 0xffffff, 2);
		p.de(-22.6, 1.6, -10.2, -20.6, 3.2, -8.6, 'piedra');
		for (const [x, z, h] of [[-23.9, -16.6, 2.7], [-16.6, -16.6, 2.7], [-16.6, -10.8, 1.1], [-23.9, -10.8, 2.7]]) p.caja(x, 3.2, z, 0.85, h, 0.85, 'piedra');
		p.de(-24.6, 5.9, -17.3, -20, 6.3, -10.1, 'piedra');
		p.de(-22, 3.2, -14.4, -18.8, 4.2, -13.6, 'piedra');
		p.caja(-14.8, 1.6, -7.4, 1.2, 1.1, 1.2, 'piedra');
		p.caja(-25.2, 1.6, -8.2, 1.2, 1.3, 1.2, 'piedra');

		// El rancho en alto, con escalera y techo de penca.
		p.de(-26, 2.4, 9, -17, 2.6, 16.5, 'madera', 0xc08a58);
		for (const x of [-25.7, -17.3]) for (const z of [9.3, 16.2]) { p.caja(x, 0, z, 0.4, 2.4, 0.4, 'tronco'); p.caja(x, 2.6, z, 0.34, 2.6, 0.34, 'tronco'); }
		p.de(-17, 0, 11.4, -12.4, 2.6, 13.4, 'madera', 0xc08a58, 2);
		p.de(-26, 2.6, 8.95, -20.6, 3.5, 9.12, 'madera', 0xa8764a);
		p.de(-18.8, 2.6, 8.95, -17, 3.5, 9.12, 'madera', 0xa8764a);
		p.de(-26, 2.6, 16.38, -17, 3.5, 16.55, 'madera', 0xa8764a);
		p.de(-17.17, 2.6, 13.4, -17, 3.5, 16.4, 'madera', 0xa8764a);
		p.de(-26.8, 5.2, 8.2, -16.2, 5.5, 17.3, 'penca');
		p.de(-25, 5.5, 10, -18, 6.2, 15.5, 'penca');
		p.de(-26.8, 5.5, 8.2, -16.2, 8.5, 17.3, 'invisible');
		p.de(-24.6, 6.3, -17.3, -20, 9, -10.1, 'invisible');
		p.caja(-22.5, 2.6, 14.8, 2, 0.95, 1, 'madera');
		p.cajon(-24, 0, 11.6, 1.3);
		p.cajon(-22.7, 0, 11.9, 1.2);

		// Troncos, piedras y cajas para no quedar al descubierto.
		for (const [x, z, l] of ARBOLES) p.caja(x, 0, z, l, 9, l, 'tronco');
		p.de(-22.6, 0, 1, -15.6, 1.15, 2.2, 'tronco', 0xe8dcc8);
		p.caja(-12.4, 0, -5, 2.2, 1.3, 1.6, 'piedra', 0xcfd6bc);
		p.caja(-7.4, 0, 12.4, 2, 1.4, 2, 'piedra', 0xcfd6bc);
		p.caja(-8.4, 0, 4, 1.5, 1.1, 1.3, 'piedra', 0xcfd6bc);
		p.caja(-28, 0, 19.6, 2.4, 1.4, 1.8, 'piedra', 0xcfd6bc);
		p.caja(-7.6, 0, -8, 1.6, 1.2, 2.6, 'piedra', 0xcfd6bc);
		p.caja(-12, 0, -19.8, 2.4, 1.2, 1.3, 'piedra', 0xcfd6bc);
		p.caja(-1.8, -0.7, -8.4, 2, 1.5, 1.6, 'piedra', 0xcfd6bc);
		p.caja(1.6, -0.7, -18.2, 1.6, 1.4, 1.6, 'piedra', 0xcfd6bc);
		p.cajon(-9.4, 0, 16.4, 1.3);
		p.cajon(-28.6, 0, 6.6, 1.3);
		p.caja(-12.2, 0, 0.4, 1.9, 0.3, 1.9, 'amarillo');
	});

	return {
		id: 'selva', nombre: 'La Quebrada', limites: [-30, -22, 30, 22], fondo: -8, bloques: p.bloques,
		aparecer: aparecerDoble([[-28, 0, -20], [-17, 0, -20], [-9.5, 0, -11], [-28, 0, 0], [-28.4, 0, 13.6], [-20, 0, 19.8], [-9, 0, 19.8]]),
		trampolines: [{ x: -12.2, y: 0.3, z: 0.4, r: 0.95, vx: -4.4, vy: 14.4, vz: -7 }, { x: 12.2, y: 0.3, z: -0.4, r: 0.95, vx: 4.4, vy: 14.4, vz: 7 }],
		lugares: { podio: [{ x: -7, y: 0, z: -11, giro: (Math.PI * 3) / 4 }], bases: [{ x: -26.6, y: 0, z: 4, giro: -Math.PI / 2 }, { x: 26.6, y: 0, z: -4, giro: Math.PI / 2 }], bola: [{ x: 0, y: 2, z: 0 }], puestos: puestosDobles([[-19.4, 2.6, 15, 'rifle', 'sniper'], [-17.6, 3.2, -14.8, 'taller', 'bazuca'], [-28.4, 0, -2, 'escopeta', 'metralleta'], [-8.4, 0, -13, 'granadas', 'botiquin']]) },
		sol: [0.5, 0.72, -0.34]
	};
}
