// «El Patio»: un patio de contenedores a la orilla del Canal, con un diablo rojo atravesado en el medio.
// Tres alturas: el piso, los techos de contenedor (2,6 m) y los puestos altos (oficina, grúa y pilas).
import type { DatosMapa } from '../mapa';
import { COLOR as C, Piezas } from './piezas';

export function patio(): DatosMapa {
	const p = new Piezas();
	// Piso y muelle.
	p.de(-31, -1, -25, 31, 0, 21.4, 'asfalto');
	p.de(-31, -3, 21.4, 31, 0.22, 22.2, 'concreto', 0xf2d060);
	// Bordes: contenedores apilados y, encima, aire que no deja salir.
	const tonos = [C.azul, C.rojo, C.turquesa, C.naranja, C.blanco, C.morado, C.verde, C.amarillo, C.rosa];
	let n = 0;
	const tono = () => tonos[(n = (n * 5 + 3) % 9 + (n % 2)) % 9];
	for (let i = 0; i < 10; i++) for (const y of [0, 1]) p.cont(-27 + i * 6, -23.2, 'x', y, tono());
	for (const x of [-29.2, 29.2]) for (let i = 0; i < 7; i++) for (const y of [0, 1]) p.cont(x, -19 + i * 6, 'z', y, tono());
	for (const x of [-29.2, 29.2]) p.de(x - 1.2, 0, 20, x + 1.2, 3.4, 22.2, 'concreto', 0xd9d2c4);
	p.de(-32, 5.2, -26, 32, 40, -22, 'invisible');
	p.de(-32, 5.2, -22, -28, 40, 34, 'invisible');
	p.de(28, 5.2, -22, 32, 40, 34, 'invisible');
	p.de(-32, -9, 34, 32, 40, 36, 'invisible');
	p.de(-32, -9, 22.2, -28, 5.2, 34, 'invisible');
	p.de(28, -9, 22.2, 32, 5.2, 34, 'invisible');

	// El diablo rojo.
	p.de(-4.4, 0, -1.05, 4.4, 0.5, 1.05, 'liso', C.negro);
	const bus = p.de(-4.6, 0.5, -1.25, 4.6, 3, 1.25, 'bus');
	bus.entera = true;
	const trompa = p.de(4.6, 0.35, -1.1, 6.2, 1.7, 1.1, 'bus', C.crudo);
	trompa.entera = true;
	p.cajon(6.85, 0, 0.3, 1.25);
	p.cajon(-5.3, 0, 0.66, 1.3);
	p.cajon(-5.3, 0, -0.66, 1.3);
	p.cajon(-5.25, 1.3, -0.7, 1);

	// Noroeste: pila con rampa.
	p.cont(-14, -12, 'x', 0, C.turquesa);
	p.cont(-14, -9.6, 'x', 0, C.naranja);
	p.cont(-14, -12, 'x', 1, C.rojo);
	p.de(-22, 0, -10.8, -17, 2.6, -8.4, 'metal', 0xffe2a8, 1);
	p.cajon(-11.7, 2.6, -9.6, 1.25);
	p.tunel(-6, -12, 'z', 0, C.amarillo);
	p.cajon(-4.1, 0, -13, 1.3);
	p.cajon(-18.7, 0, -17.6, 1.3);
	p.cont(-22.5, -18, 'x', 0, C.blanco);
	p.cajon(-9, 0, -17.6, 1.3);
	p.cajon(-7.7, 0, -17.9, 1.3);
	p.cajon(-8.4, 1.3, -17.8, 1.1);

	// Norte y centro.
	p.cont(3, -12.5, 'z', 0, C.azul);
	p.cajon(5, 0, -10.2, 1.3);
	p.barrera(-1.6, -6.6, 'x');
	p.barrera(6.5, -6.4, 'x');
	p.barrera(-10, -4.6, 'z');

	// Noreste: la oficina de dos pisos.
	const T = 0x5cc4bd;
	p.pared('x', -11.1, 13, 25, 0, 3, 0.25, 'lamina', T, [[14.5, 16.5, 0, 2.3], [21, 23, 0, 2.3], [17.8, 19.7, 1.1, 2.2]]);
	p.pared('z', 13.1, -22, -11.2, 0, 3, 0.25, 'lamina', T, [[-17.5, -15.5, 0, 2.3]]);
	p.pared('z', 24.9, -22, -11.2, 0, 3, 0.25, 'lamina', T, [[-15, -13, 0, 2.3]]);
	p.de(13, 3, -20.1, 25, 3.2, -9, 'madera', 0xd9b78c);
	p.de(21.2, 3, -22, 25, 3.2, -20.1, 'madera', 0xd9b78c);
	p.de(14.7, 0, -21.9, 21.2, 3.2, -20.3, 'metal', 0xffe2a8, 1);
	p.pared('x', -11.1, 13, 25, 3.2, 6, 0.25, 'lamina', 0xf0e3c0, [[14, 16.5, 4.2, 5.3], [18, 20, 3.2, 5.4], [21.5, 24, 4.2, 5.3]]);
	p.pared('z', 13.1, -22, -11.2, 3.2, 6, 0.25, 'lamina', 0xf0e3c0, [[-19, -14, 4.2, 5.3]]);
	p.pared('z', 24.9, -22, -11.2, 3.2, 6, 0.25, 'lamina', 0xf0e3c0, [[-17, -14, 4.2, 5.3]]);
	p.de(12.6, 6, -22, 25.4, 6.2, -10.4, 'lamina', 0xc8583f);
	p.de(13, 3.2, -9.16, 25, 4, -9, 'metal', 0xe9b949);
	p.de(12.9, 3.2, -11, 13.05, 4, -9, 'metal', 0xe9b949);
	for (const x of [13.15, 24.85]) p.caja(x, 0, -9.15, 0.24, 3, 0.24, 'metal', 0xe9b949);
	p.cajon(18.8, 0, -16.5, 1.1);
	p.caja(23.3, 3.2, -18, 1, 0.9, 2.4, 'madera', 0xb98a5a);
	p.caja(26.6, 0, -8.5, 1.6, 1.2, 1.6, 'madera');

	// Suroeste: la grúa, con pasarela.
	p.de(-25.4, 0, 1.8, -23, 4, 9.8, 'metal', 0xffe2a8, 3);
	p.de(-25.4, 3.8, 9.8, -8.2, 4, 12.4, 'metal', 0xf2c14a);
	for (const [x, z] of [[-24.9, 12.1], [-17, 10.1], [-17, 12.1], [-8.7, 10.1], [-8.7, 12.1]]) p.caja(x, 0, z, 0.55, 3.8, 0.55, 'amarillo', 0xf2b632);
	p.de(-25.4, 4, 12.28, -8.2, 4.85, 12.4, 'metal', 0xe9b949);
	p.de(-21, 4, 9.8, -16, 4.85, 9.92, 'metal', 0xe9b949);
	p.de(-13.6, 4, 9.8, -11, 4.85, 9.92, 'metal', 0xe9b949);
	p.cont(-4, 11.1, 'x', 0, C.verde);
	p.cont(-4, 11.1, 'x', 1, C.rosa);
	p.cont(-14, 17, 'x', 0, C.blanco);
	p.cajon(-10.3, 0, 17.6, 1.25);
	p.cajon(-19, 0, 14.6, 1.3);
	p.cajon(-19.2, 0, 7.2, 1.25);
	p.cajon(-6.4, 0, 9.2, 1.3);
	p.barrera(-12.6, 6.4, 'x');

	// Oeste.
	p.cont(-18, -1.6, 'z', 0, C.morado);
	p.cajon(-16.1, 0, 0.6, 1.3);
	p.barrera(-22.6, -4.6, 'x');

	// Este y sureste: laberinto bajo y trampolín.
	p.cont(12.5, -3.2, 'z', 0, C.rosa);
	p.cajon(10.5, 0, -5.2, 1.25);
	p.barrera(20, -4.2, 'x');
	p.barrera(9.2, 2.6, 'z');
	p.cont(17, 8.2, 'x', 0, C.azul);
	p.cont(17, 8.2, 'x', 1, C.amarillo);
	p.cont(10.9, 8.2, 'x', 0, C.rojo);
	p.cajon(7, 0, 8.6, 1.3);
	p.cont(22.4, 13, 'z', 0, C.turquesa);
	p.cajon(24.4, 0, 14.5, 1.3);
	p.cajon(12.4, 0, 13, 1.3);
	p.tunel(14, 15, 'x', 0, C.naranja);
	p.cajon(19.1, 0, 17.4, 1.3);
	p.cajon(18.9, 1.3, 17.4, 1);
	p.barrera(4.4, 15.6, 'z');
	p.barrera(3, 19, 'x');
	p.caja(23.6, 0, 3.6, 1.9, 0.3, 1.9, 'amarillo');

	const g = Math.PI;
	return {
		id: 'patio', nombre: 'El Patio', limites: [-28, -22, 28, 22], fondo: -1.5, bloques: p.bloques,
		aparecer: [
			{ x: -25.5, y: 0, z: -14.5, giro: -g / 2 }, { x: -25, y: 0, z: 19, giro: -g / 4 }, { x: -1, y: 0, z: -18.5, giro: g }, { x: 9.5, y: 0, z: -18.5, giro: g },
			{ x: 26, y: 0, z: -14.5, giro: g }, { x: 25.5, y: 0, z: 9.5, giro: g / 2 }, { x: 25.8, y: 0, z: 18.8, giro: g / 2 }, { x: 7.5, y: 0, z: 18.6, giro: 0 },
			{ x: -7, y: 0, z: 19, giro: 0 }, { x: -25.5, y: 0, z: -3, giro: -g / 2 }, { x: 18.5, y: 3.2, z: -14, giro: g }, { x: -12.5, y: 0, z: 14, giro: -g / 2 },
			{ x: 25.5, y: 0, z: -1.5, giro: g / 2 }, { x: -2, y: 0, z: 6, giro: 0 }
		],
		trampolines: [{ x: 23.6, y: 0.3, z: 3.6, r: 0.95, vx: -5.9, vy: 17.4, vz: 4.1 }],
		lugares: { podio: [{ x: 0, y: 0, z: 2.5, giro: 0 }], bases: [{ x: -25.5, y: 0, z: -14.5, giro: -g / 2 }, { x: 25.8, y: 0, z: 1.5, giro: g / 2 }], bola: [{ x: 9, y: 0, z: 5 }], puestos: [{ x: -26.6, y: 0, z: 5, vende: 'escopeta' }, { x: -10.6, y: 0, z: -14.8, vende: 'metralleta' }, { x: 15.4, y: 3.2, z: -12.8, vende: 'taller' }, { x: 26.4, y: 0, z: -5.6, vende: 'rifle' }, { x: 0.6, y: 0, z: 16.6, vende: 'granadas' }, { x: -20.4, y: 0, z: 17.8, vende: 'sniper' }, { x: 26, y: 0, z: 15.8, vende: 'bazuca' }, { x: 7.6, y: 0, z: -14.6, vende: 'botiquin' }] },
		sol: [-0.52, 0.5, 0.62]
	};
}
