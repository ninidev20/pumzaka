// «La Chatarrera»: una arena de choques entre carros aplastados. Lo ancho es para manejar; por los postes,
// los cuartos y las torres solo pasa quien va a pie. Igual de media vuelta para los dos equipos.
import type { DatosMapa } from '../mapa';
import { aparecerDoble, COLOR as C, Piezas } from './piezas';

/** Medio largo y medio ancho de la arena. */
const X = 50, Z = 30;
/** Pilas de carros aplastados: el dibujo les pone llantas, parrillas y faroles. x, z, a lo largo de x, cuántos. */
export const PILAS: [number, number, boolean, number][] = [[-27, -9.5, true, 2], [-27.4, -12, true, 3], [-15.5, 9.5, false, 2], [-13.1, 10.2, false, 1], [-34, 20.5, true, 2], [-4, -21.5, true, 1], [-20.5, -24.8, true, 3], [-46.6, -25.4, false, 2], [-9.6, 26.2, true, 2]];
const TONOS = [C.rojo, C.turquesa, C.naranja, C.azul, C.verde, C.amarillo, C.morado, C.blanco, C.rosa];

export function chatarra(): DatosMapa {
	const p = new Piezas();
	// Piso: anillo de asfalto y un centro de tierra.
	p.de(-20, -1, -11, 20, 0, 11, 'arena', 0xe6cda6);
	p.par(() => {
		p.de(-X - 1, -1, -Z - 1, X + 1, 0, -11, 'asfalto');
		p.de(-X - 1, -1, -11, -20, 0, 11, 'asfalto');
	});
	// Borde de contenedores, a una y dos alturas.
	let n = 0;
	p.par(() => {
		for (let i = 0; i < 17; i++) { p.cont(-X + 2 + i * 6, -Z - 1.2, 'x', 0, TONOS[(n = (n * 4 + 5) % 9)]); if (i % 3 !== 1) p.cont(-X + 2 + i * 6, -Z - 1.2, 'x', 1, TONOS[(n * 2 + 3) % 9]); }
		for (let i = 0; i < 10; i++) { p.cont(-X - 1.2, -Z + 3 + i * 6, 'z', 0, TONOS[(n = (n * 4 + 7) % 9)]); if (i % 3 !== 2) p.cont(-X - 1.2, -Z + 3 + i * 6, 'z', 1, TONOS[(n * 2 + 1) % 9]); }
		p.de(-X - 4, 0, -Z - 5, X + 4, 40, -Z - 2.4, 'invisible');
		p.de(-X - 5, 0, -Z - 5, -X - 2.4, 40, Z + 5, 'invisible');
		p.de(-X - 2.4, 2.6, -Z - 2.4, X + 2.4, 40, -Z, 'invisible');
		p.de(-X - 2.4, 2.6, -Z, -X, 40, Z, 'invisible');
	});

	// El salto: una mesa de tierra con rampa por los dos lados y paso por debajo solo para gente.
	p.de(-5, 1.9, -4.2, 5, 2.3, 4.2, 'madera', 0xd9b78c);
	p.par(() => {
		p.de(-10.6, 0, -4.2, -5, 2.3, 4.2, 'metal', 0xffe2a8, 1);
		p.de(-5, 0, -4.2, -4.4, 1.9, 4.2, 'concreto', 0xd9d2c4);
		p.caja(-1.5, 0, -3.6, 0.5, 1.9, 0.5, 'concreto', 0xd9d2c4);
	});

	p.par(() => {
		// La base: galpón de dos pisos con puertas donde un carro no cabe.
		const T = 0x6fb0c8;
		p.pared('z', -36, -7, 7, 0, 3, 0.3, 'lamina', T, [[-5.4, -3.8, 0, 2.3], [-1.2, 1.2, 1.1, 2.1], [3.8, 5.4, 0, 2.3]]);
		p.pared('x', -7, -45, -36, 0, 3, 0.3, 'lamina', T, [[-42.6, -41, 0, 2.3]]);
		p.pared('x', 7, -45, -36, 0, 3, 0.3, 'lamina', T, [[-42.6, -41, 0, 2.3]]);
		p.pared('z', -44.95, -7, 7, 0, 3, 0.3, 'lamina', T, [[3.8, 5.4, 0, 2.3]]);
		p.de(-45, 3, -7.2, -35.6, 3.2, 7.2, 'madera', 0xd9b78c);
		p.de(-46.4, 0, -5.6, -45.1, 3.2, 1, 'metal', 0xffe2a8, 3);
		p.de(-46.7, 3, 1, -45, 3.2, 7.2, 'madera', 0xd9b78c);
		p.de(-35.9, 3.2, -7.2, -35.6, 4.15, 7.2, 'metal', 0xe9b949);
		p.de(-45, 3.2, -7.2, -35.9, 4.15, -7, 'metal', 0xe9b949);
		p.de(-46.7, 3.2, 7, -35.9, 4.15, 7.2, 'metal', 0xe9b949);
		for (const z of [-2.6, 2.6]) p.caja(-40.4, 0, z, 0.35, 3, 0.35, 'amarillo', 0xf2b632);
		p.cajon(-39, 0, -4.8, 1.2);
		p.cajon(-43.4, 0, 4.6, 1.2);
		p.caja(-40.6, 3.2, 2.4, 2.2, 0.95, 1, 'madera', 0xb98a5a);
		p.caja(-38.4, 3.2, -3.4, 1, 0.95, 2.2, 'madera', 0xb98a5a);

		// Postes: entre ellos corre la gente y los carros se quedan afuera.
		for (let i = 0; i < 8; i++) p.caja(-30 + i * 2.15, 0, -16.6, 0.55, 1.15, 0.55, 'concreto', 0xf2d060);
		for (let i = 0; i < 5; i++) p.caja(-32.2, 0, -16.6 - i * 2.15, 0.55, 1.15, 0.55, 'concreto', 0xf2d060);
		p.cont(-24, -21.4, 'x', 0, C.verde);
		p.cajon(-28.6, 0, -20, 1.2);
		p.cajon(-18.4, 0, -20.6, 1.3);
		p.cajon(-18.2, 0, -19.2, 1.1);

		// La torre de la grúa: rampa angosta y mirador.
		p.de(6.4, 4, -26.4, 13, 4.2, -20.6, 'metal', 0xf2c14a);
		for (const [x, z] of [[6.8, -26], [12.6, -26], [6.8, -21], [12.6, -21]]) p.caja(x, 0, z, 0.5, 4, 0.5, 'amarillo', 0xf2b632);
		p.de(13, 0, -23.2, 21.4, 4.2, -21.9, 'metal', 0xffe2a8, 2);
		p.de(6.4, 4.2, -20.75, 13, 5.1, -20.6, 'metal', 0xe9b949);
		p.de(6.4, 4.2, -26.4, 6.55, 5.1, -20.75, 'metal', 0xe9b949);
		p.de(12.85, 4.2, -26.4, 13, 5.1, -23.6, 'metal', 0xe9b949);
		p.caja(9.6, 4.2, -24.8, 1.2, 0.95, 1, 'madera', 0xb98a5a);
		p.barrera(9.6, -18.4, 'x');

		// Lanzadera: rampa suelta para volar por encima de una fila de chatarra.
		p.de(-34, 0, 11.6, -28, 1.7, 16.6, 'metal', 0xffe2a8, 1);
		p.de(-26.6, 0, 11.8, -24.4, 1.15, 16.4, 'lamina', C.rojo);
		p.de(-23.8, 0, 12.2, -21.6, 1.15, 16.6, 'lamina', C.turquesa);

		// Muros bajos y cajas para cubrirse a pie.
		p.barrera(-22.6, -8, 'z', 4);
		p.barrera(-12, -13.6, 'x', 4);
		p.barrera(-20, 20, 'x', 3.4);
		p.barrera(-40, 14.6, 'x', 3);
		p.cajon(-8.6, 0, -8.6, 1.3);
		p.cajon(-7.2, 0, -8.9, 1.2);
		p.caja(-3.2, 0, 14.2, 3, 1.3, 3, 'piedra', 0xcfc0a0);
		p.caja(-47.4, 0, 23.6, 1.9, 0.3, 1.9, 'amarillo');
		for (const [i, [x, z, ax, k]] of PILAS.entries()) for (let q = 0; q < k; q++) p.caja(x + (q % 2 ? 0.12 : 0), q * 0.95, z + (q % 2 ? 0.1 : 0), ax ? 4.4 : 2, 0.95, ax ? 2 : 4.4, 'lamina', TONOS[(i * 3 + q * 4) % 9]);
	}, (t, b) => (b.mat === 'lamina' && t === 0x6fb0c8 ? 0xe08a6a : t));

	const g = Math.PI / 2;
	const suyo = (vende: string, x: number, z: number, giro: number) => ({ x, y: 0, z, giro, vende });
	return {
		id: 'chatarra', nombre: 'La Chatarrera', limites: [-X, -Z, X, Z], fondo: -5, bloques: p.bloques,
		aparecer: aparecerDoble([[-48, 0, -10], [-48, 0, 10], [-38, 0, 0], [-43, 0, -2.4], [-30, 0, -24], [-42, 3.2, -4], [-47.6, 0, 18], [-32, 0, 26.6]]),
		trampolines: [{ x: -47.4, y: 0.3, z: 23.6, r: 0.95, vx: 9.4, vy: 15.5, vz: -1 }, { x: 47.4, y: 0.3, z: -23.6, r: 0.95, vx: -9.4, vy: 15.5, vz: 1 }],
		lugares: {
			podio: [{ x: 0, y: 2.3, z: 0, giro: 0 }],
			bases: [{ x: -44, y: 0, z: 0, giro: -g }, { x: 44, y: 0, z: 0, giro: g }],
			carros: [suyo('pickup', -31.5, -5, -g), suyo('pickup', -31.5, 5, -g), suyo('tanque', -39, -20, -g), suyo('pickup', 31.5, 5, g), suyo('pickup', 31.5, -5, g), suyo('tanque', 39, 20, g), suyo('pickup', 0, -14.5, -g), suyo('pickup', 0, 14.5, g)]
		},
		sol: [0.6, 0.42, 0.5]
	};
}
