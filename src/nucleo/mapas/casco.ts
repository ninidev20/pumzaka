// «Casco Viejo»: una plaza con glorieta entre casas de balcón, a pleno sol. Media vuelta y es igual:
// lo que tiene un equipo lo tiene el otro.
import type { DatosMapa } from '../mapa';
import { aparecerDoble, Piezas, puestosDobles } from './piezas';

const ROSA = 0xf0a08c, MENTA = 0x9fd6bc, CIELO = 0x8fc2e0, AMAR = 0xf6cf74, CREMA = 0xf7ead0, LILA = 0xc9b0dc, CORAL = 0xe98468, BLANCO = 0xfdf6e6;

export function casco(): DatosMapa {
	const p = new Piezas();
	p.de(-34, -1, -28, 34, 0, 28, 'adoquin');

	// Las casas de alrededor.
	const fila: [number, number, number][] = [[-34, 6.4, CIELO], [-24, 7, AMAR], [-16, 6.2, CORAL], [-8, 7.4, BLANCO], [0, 6.4, MENTA], [8, 7, ROSA], [16, 6.2, LILA], [24, 6.8, AMAR]];
	p.par(() => {
		fila.forEach(([x, h, c], i) => p.de(x, 0, -28, fila[i + 1]?.[0] ?? 34, h, -22, 'casa', c));
		p.de(-34, 0, -22, -28, 6.6, -14, 'casa', LILA);
		p.de(-34, 0, -14, -28, 7.2, -6, 'casa', ROSA);
		p.de(-34, 0, -6, -28, 6.2, 2, 'casa', MENTA);
		p.de(-34, 0, 12, -28, 6.8, 22, 'casa', AMAR);
		// Entre dos casas se ve la bahía.
		p.de(-28.6, 0, 2, -28, 1.1, 12, 'estuco', BLANCO);
	}, (t) => t === CIELO ? CORAL : t === CORAL ? CIELO : t === MENTA ? AMAR : t === AMAR ? MENTA : t);
	p.par(() => { p.de(-34, 6.2, -28, 34, 40, -22, 'invisible'); p.de(-34, 6.2, -22, -28, 40, 22, 'invisible'); p.de(-34, 1.1, 2, -28.05, 6.2, 12, 'invisible'); });

	// La glorieta.
	p.caja(0, 0, 0, 7, 0.8, 7, 'estuco', BLANCO);
	p.par(() => {
		p.de(-1.5, 0, 3.5, 1.5, 0.8, 5.5, 'piedra', 0xffffff, 4);
		p.de(3.5, 0, -1.5, 5.5, 0.8, 1.5, 'piedra', 0xffffff, 2);
		for (const s of [-1, 1]) p.caja(-2.95, 0.8, s * 2.95, 0.42, 3, 0.42, 'estuco', BLANCO);
		p.de(-3.4, 0.8, 1.9, -3.2, 1.6, 2.75, 'metal', 0x3c7a6c);
		p.de(-3.4, 0.8, -2.75, -3.2, 1.6, -1.9, 'metal', 0x3c7a6c);
	});
	p.caja(0, 3.8, 0, 8, 0.3, 8, 'teja');
	p.caja(0, 4.1, 0, 4, 0.9, 4, 'teja');

	p.par(() => {
		// Casa por dentro: dos pisos, escalera y balcón a la plaza.
		p.de(-20, 0, -14, -9, 0.02, -5, 'madera', 0xc99a6a);
		p.pared('x', -13.85, -20, -9, 0, 3, 0.3, 'estuco', ROSA, [[-11.6, -9.6, 0, 2.4]]);
		p.pared('x', -5.15, -20, -9, 0, 3, 0.3, 'estuco', ROSA, [[-12.6, -10.4, 0, 2.4], [-17.6, -15.4, 1.1, 2.3]]);
		p.pared('z', -19.85, -13.7, -5.3, 0, 3, 0.3, 'estuco', ROSA, [[-11, -8.8, 0, 2.4]]);
		p.pared('z', -9.15, -13.7, -5.3, 0, 3, 0.3, 'estuco', ROSA, [[-9.6, -7.4, 1.1, 2.3]]);
		p.de(-18.2, 0, -13.7, -12.4, 3.2, -12, 'madera', 0xe2b888, 2);
		p.de(-20, 3, -14, -18.2, 3.2, -12, 'madera', 0xe2b888);
		p.de(-20, 3, -12, -9, 3.2, -5, 'madera', 0xe2b888);
		p.de(-12.4, 3, -14, -9, 3.2, -12, 'madera', 0xe2b888);
		p.pared('x', -13.85, -20, -9, 3.2, 5.9, 0.3, 'estuco', ROSA, [[-17.4, -15.4, 4.2, 5.3]]);
		p.pared('x', -5.15, -20, -9, 3.2, 5.9, 0.3, 'estuco', ROSA, [[-18.4, -16.8, 3.2, 5.4], [-13.4, -11.8, 3.2, 5.4]]);
		p.pared('z', -19.85, -13.7, -5.3, 3.2, 5.9, 0.3, 'estuco', ROSA, [[-10.5, -8.5, 4.2, 5.3]]);
		p.pared('z', -9.15, -13.7, -5.3, 3.2, 5.9, 0.3, 'estuco', ROSA, [[-10.6, -8.8, 3.2, 5.4]]);
		p.de(-20.5, 5.9, -14.5, -8.5, 6.15, -4.5, 'teja');
		p.de(-20.5, 6.15, -14.5, -8.5, 9, -4.5, 'invisible');
		p.de(-19.4, 3, -5, -10.6, 3.2, -3.3, 'madera', 0xc99a6a);
		p.de(-19.4, 3.2, -3.42, -14.6, 4.05, -3.3, 'metal', 0x3c7a6c);
		p.de(-13, 3.2, -3.42, -10.6, 4.05, -3.3, 'metal', 0x3c7a6c);
		for (const x of [-19.2, -15, -10.8]) p.caja(x, 0, -3.45, 0.24, 3, 0.24, 'estuco', BLANCO);
		p.cajon(-10.4, 0, -6.4, 1.1);
		p.caja(-17.5, 3.2, -10.4, 1.9, 0.95, 0.9, 'madera', 0xa8764a);

		// De la ventana del segundo piso se cruza al muro viejo y se baja por los escombros.
		p.de(-9, 3, -10.5, -3, 3.2, -8.9, 'madera', 0xc99a6a);
		p.pared('x', -9.7, -3, 7.4, 0, 3.2, 1.6, 'ladrillo', 0xf2d6bc, [[-0.8, 1.6, 0, 2.5], [4, 6, 0, 2.5]]);
		p.caja(2.9, 3.2, -10.2, 1.2, 0.95, 0.6, 'ladrillo', 0xf2d6bc);
		p.caja(6.4, 3.2, -9.2, 1.2, 0.95, 0.6, 'ladrillo', 0xf2d6bc);
		p.de(7.4, 0, -10.5, 13.2, 3.2, -8.9, 'ladrillo', 0xe2c4a8, 2);
		p.caja(-3.9, 0, -13.6, 1, 4.4, 1, 'ladrillo', 0xf2d6bc);
		p.caja(8.6, 0, -14.6, 2.4, 1.1, 1.1, 'ladrillo', 0xe2c4a8);

		// El mercadito.
		for (const [x, z, c] of [[17.2, -12.6, 0xe0473c], [23.4, -14.2, 0x2f9e8c]] as const) {
			for (const a of [-1.7, 1.7]) for (const b of [-1.2, 1.2]) p.caja(x + a, 0, z + b, 0.16, 2.5, 0.16, 'madera', 0xc99a6a);
			p.caja(x, 2.5, z, 4.2, 0.14, 3.2, 'tela', c);
			p.caja(x, 0, z + 0.9, 3, 1, 0.8, 'madera');
		}
		p.cajon(20.4, 0, -17.8, 1.3);
		p.cajon(21.7, 0, -18, 1.2);
		p.cajon(21, 1.3, -17.9, 1);

		// Fuente, jardineras y bancas.
		p.caja(17.6, 0, -4.2, 4, 0.75, 4, 'piedra', 0xf4ead8);
		p.caja(17.6, 0.75, -4.2, 1.1, 1.5, 1.1, 'piedra', 0xf4ead8);
		for (const [x, z, w, d] of [[8.8, -5.2, 3.2, 1.1], [-6.4, 6.6, 1.1, 3.2], [-23.6, -2.6, 1.1, 3], [24, -7.6, 2.6, 1.1], [1.2, -16.4, 3, 1.1]] as const) { p.caja(x, 0, z, w, 0.7, d, 'estuco', BLANCO); p.caja(x, 0.7, z, w - 0.24, 0.62, d - 0.24, 'hoja'); }
		p.caja(-15, 0, -18, 2.4, 1.05, 0.8, 'madera', 0xa8764a);
		p.caja(-24, 0, -10.8, 1.6, 1.3, 1.6, 'madera');
		p.caja(-23.2, 0, -17.4, 2.6, 1.05, 0.9, 'piedra', 0xf4ead8);
		p.caja(-22, 0, 12.6, 0.44, 6, 0.44, 'tronco', 0xe8dcc8);
		p.caja(11.6, 0, -18.6, 0.44, 6, 0.44, 'tronco', 0xe8dcc8);
		p.caja(9.4, 0, 1.4, 1.9, 0.3, 1.9, 'amarillo');
	}, (t, b) => b.mat === 'estuco' && t === ROSA ? CIELO : b.mat === 'tela' ? (t === 0xe0473c ? 0x7a4bb0 : 0xf08a24) : t);

	return {
		id: 'casco', nombre: 'Casco Viejo', limites: [-28, -22, 28, 22], fondo: -8, bloques: p.bloques,
		aparecer: aparecerDoble([[-26, 0, -19.5], [-12, 0, -19.5], [4.6, 0, -19.6], [15, 0, -19.6], [26, 0, -19.4], [26, 0, -10], [-25.8, 0, -7]]),
		trampolines: [{ x: 9.4, y: 0.3, z: 1.4, r: 0.95, vx: -6.4, vy: 14.6, vz: -0.8 }, { x: -9.4, y: 0.3, z: -1.4, r: 0.95, vx: 6.4, vy: 14.6, vz: 0.8 }],
		lugares: { podio: [{ x: 6, y: 0, z: -1, giro: Math.PI / 2 }], bases: [{ x: -24.6, y: 0, z: -9, giro: -Math.PI / 2 }, { x: 24.6, y: 0, z: 9, giro: Math.PI / 2 }], bola: [{ x: 0, y: 0.8, z: 0 }], puestos: puestosDobles([[-10.8, 0, -8.6, 'escopeta', 'metralleta'], [2.6, 0, -12.6, 'rifle', 'sniper'], [20.6, 0, -15.6, 'granadas', 'botiquin'], [-26.4, 0, 5.4, 'bazuca', 'taller']]) },
		sol: [0.42, 0.8, 0.4]
	};
}
