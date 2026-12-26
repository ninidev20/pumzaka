// «Isla Pumzaka»: el mapa grande. Dos pistas, cinco zonas y campo abierto entre ellas. Es igual de media
// vuelta. Las puertas y los pasos quedan en metros impares porque aquí los bots caminan por una red de dos metros.
import { Azar } from '../azar';
import type { DatosMapa, Punto } from '../mapa';
import { COLOR as C, Piezas } from './piezas';

/** Cinco zonas: la del medio es la única que nadie tiene cerca. */
export const ZONAS: (Punto & { nombre: string; r: number })[] = [
	{ x: -61, y: 0, z: 25, r: 9, nombre: 'Pueblo' }, { x: -11, y: 0, z: -57, r: 9, nombre: 'Muelle' }, { x: 0, y: 5.4, z: 0, r: 8, nombre: 'Mirador' },
	{ x: 11, y: 0, z: 57, r: 9, nombre: 'Astillero' }, { x: 61, y: 0, z: -25, r: 9, nombre: 'Barriada' }
];
/** Palmas y árboles: [x, z, alto del tronco]. Se llenan al armar el mapa y el dibujo les pone copa. */
export const MATAS: { arbol: [number, number][]; palma: [number, number][] } = { arbol: [], palma: [] };
const CASAS: number[] = [0xf6cf74, 0xf0a08c, 0x9fd6bc, 0x8fc2e0, 0xf7ead0, 0xc9b0dc];

export function isla(): DatosMapa {
	const p = new Piezas(), R = 0xcfd6bc;
	// El suelo va por cuadros para que la luz tenga detalle y para dibujar solo lo que queda cerca.
	for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) p.de(-96 + i * 48, -3, -72 + k * 36, -48 + i * 48, 0, -36 + k * 36, 'pasto');
	p.par(() => {
		for (let k = 0; k < 4; k++) p.de(-114, -3, -72 + k * 36, -96, 0, -36 + k * 36, 'arena', 0xf3e2bd);
		for (let i = 0; i < 5; i++) p.de(-120 + i * 48, -3, -84, -72 + i * 48, -0.3, -72, 'arena', 0xf6e8c8);
		p.de(-120, -3, -72, -114, -0.3, 72, 'arena', 0xf6e8c8);
		// Orilla mordida: bancos de arena de distinto largo por fuera de donde se camina, y lengüetas de playa sobre el pasto.
		const o = new Azar(77);
		for (let k = 0, w = -84; w < 84; k++) { const l = Math.min(84 - w, 9 + Math.round(o.n() * 14)), a = 3 + Math.round(o.n() * 13); p.de(-120 - a, -3, w, -120, -0.42, w + l, 'arena', 0xf0dfba); if (k % 2) p.de(-122 - a - Math.round(o.n() * 6), -3, w + 1, -120 - a, -0.8, w + l - 2, 'arena', 0xd8d2b0); w += l; }
		for (let k = 0, x = -120; x < 120; k++) { const l = Math.min(120 - x, 11 + Math.round(o.n() * 17)), a = 2 + Math.round(o.n() * 12); p.de(x, -3, -84 - a, x + l, -0.42, -84, 'arena', 0xf0dfba); if (k % 2) p.de(x + 2, -3, -87 - a - Math.round(o.n() * 5), x + l - 1, -0.8, -84 - a, 'arena', 0xd8d2b0); x += l; }
		for (let k = 0; k < 9; k++) { const x = -92 + k * 21 + Math.round(o.n() * 8), a = 2 + Math.round(o.n() * 5), l = 6 + Math.round(o.n() * 9); if (x + l < 94) p.de(x, 0, -72, x + l, 0.03, -72 + a, 'arena', 0xf3e2bd); }
		p.de(-122, -3, -86, -120, 60, 86, 'invisible');
		p.de(-120, -3, -86, 120, 60, -84, 'invisible');

		// La base: pista, dos hangares, torre de control y plataforma del helicóptero.
		p.de(-112, 0, -48, -101, 0.05, 48, 'asfalto');
		p.de(-99, 0, -8, -83, 0.06, 24, 'concreto', 0xd8d4cc);
		hangar(p, -97, -40, C.turquesa); hangar(p, -97, 28, C.naranja);
		p.de(-98, 0, -22, -88, 0.35, -12, 'concreto', 0xe9e4d8);
		p.de(-84, 0, -30, -78, 6, -24, 'concreto', 0xe9e4d8); p.de(-85, 6, -31, -77, 6.3, -23, 'madera', 0xc08a58);
		p.de(-84, 0, -24, -82, 6.3, -8, 'metal', 0xc8ccd4, 4);
		for (const [a, b] of [[-85, -31], [-77.3, -31], [-85, -23.3], [-77.3, -23.3]]) p.de(a, 6.3, b, a + 0.3, 8.7, b + 0.3, 'metal');
		p.de(-85, 6.3, -31, -77, 7.2, -30.8, 'metal', 0x26bebe); p.de(-77.2, 6.3, -30.8, -77, 7.2, -23, 'metal', 0x26bebe);
		p.de(-85.6, 8.7, -31.6, -76.4, 9, -22.4, 'lamina', C.rojo);
		for (const z of [-9.5, 25.5]) p.barrera(-81, z, 'z', 4);

		// El pueblo: casas alrededor de la plaza, algunas con azotea.
		p.de(-70, 0, 16, -52, 0.05, 34, 'adoquin');
		casa(p, -80, 16, 8, 8, 0, true); casa(p, -80, 28, 8, 8, 1, false); casa(p, -66, 40, 10, 8, 2, true);
		casa(p, -52, 38, 8, 8, 3, false); casa(p, -46, 22, 8, 10, 4, true); casa(p, -66, 2, 8, 8, 5, false); casa(p, -52, 4, 8, 8, 0, false);
		p.caja(-61, 0, 25, 3.2, 0.9, 3.2, 'piedra'); p.caja(-61, 0.9, 25, 1, 1.5, 1, 'piedra');
		for (const [x, z, d] of [[-67, 30, 'x'], [-55.5, 18.6, 'z'], [-66.4, 18.4, 'x'], [-54.6, 32, 'x']] as const) p.barrera(x, z, d);

		// El muelle: galpón abierto, contenedores y tablas que entran al mar.
		p.de(-22, 0, -68, 0, 0.05, -46, 'concreto', 0xd8d4cc);
		p.de(-14, -0.3, -84, -8, 0.05, -68, 'madera', 0xc08a58);
		hangar(p, -40, -68, C.azul);
		p.cont(-19, -65, 'x', 0, C.rojo); p.cont(-19, -65, 'x', 1, C.amarillo); p.cont(-3, -66, 'x', 0, C.verde); p.cont(-21.2, -57, 'z', 0, C.morado);
		p.cont(-1.2, -54, 'z', 0, C.rosa); p.cont(-1.2, -54, 'z', 1, C.turquesa); p.cont(-15, -47.2, 'x', 0, C.azul); p.tunel(-5, -47.2, 'x', 0, C.naranja);
		p.cajon(-7, 0, -61, 1.4); p.cajon(-15.4, 0, -53, 1.4); p.cajon(-5.6, 0, -61, 1.2); p.barrera(-11, -50.6, 'x');

		// Lomas a los lados del mirador: tapan la vista larga y se suben con carro.
		loma(p, -44, -22, 16, 12, 3.2, R); loma(p, -34, 36, 12, 14, 2.6, R); loma(p, 20, -44, 14, 10, 2.8, R);
		// Fortines a medio camino.
		p.de(-32, 0, -4, -31.4, 1.2, 4, 'piedra', R); p.de(-32, 0, -4, -26, 1.2, -3.4, 'piedra', R); p.de(-32, 0, 3.4, -28, 1.2, 4, 'piedra', R);
		p.de(-28, 0, -58, -27.4, 1.2, -50, 'piedra', R);
		// Caminos de tierra.
		for (const [a, b, c, d] of [[-83, 6, -66, 10], [-72, 10, -66, 16], [-46, 18, -38, 21], [-38, -2, -17, 2], [-42, 2, -38, 21], [-78, -54, -22, -51], [-83, -6, -78, 6], [-81, -51, -78, -31]]) p.de(a, 0, b, c, 0.04, d, 'arena', 0xe2c08c);
		// Un bus varado y contenedores perdidos.
		p.caja(-27, 0, -31, 9, 2.7, 2.5, 'bus'); p.cont(-57, -33, 'x', 0, C.amarillo); p.cont(-70, -62, 'z', 0, C.turquesa); p.cont(-88, 58, 'x', 0, C.rosa); p.cont(-24, 61, 'z', 0, C.rojo);
	});

	// El mirador: dos pisos de loma y la antena.
	p.de(-14, 0, -14, 14, 3, 14, 'pasto'); p.de(-8, 3, -8, 8, 5.4, 8, 'piedra', R);
	p.par(() => {
		p.de(-24, 0, -4, -14, 3, 4, 'pasto', 0xffffff, 1); p.de(-4, 0, -24, 4, 3, -14, 'pasto', 0xffffff, 3);
		p.de(-14, 3, 9, -8, 3.05, 14, 'arena', 0xe2c08c); p.de(-14, 3, 4, -8, 5.4, 8, 'piedra', R, 1);
		p.de(-8, 5.4, -8, -2, 6.4, -7.6, 'piedra', R); p.de(-8, 5.4, -7.6, -7.6, 6.4, 0, 'piedra', R);
		p.caja(-11, 3, -11, 2.2, 1.3, 1.8, 'piedra', R); p.caja(11, 3, -9.4, 1.6, 1.2, 2.4, 'piedra', R);
		for (const s of [-1, 1]) p.caja(s * 1.5, 5.4, -1.5, 0.5, 16, 0.5, 'metal', 0xd8412f);
	});
	p.de(-1.8, 21.4, -1.8, 1.8, 21.7, 1.8, 'metal', 0xd8412f);

	// Piedras, árboles y pacas repartidos donde no haya nada: siempre los mismos.
	MATAS.arbol = []; MATAS.palma = [];
	const z = new Azar(41), hechos = [...p.bloques], libre = (x: number, w: number, r: number) => ZONAS.every((q) => Math.hypot(q.x - x, q.z - w) > q.r + r + 1) && !hechos.some((b) => b.y1 > 0.02 && b.mat !== 'invisible' && x + r > b.x0 && x - r < b.x1 && w + r > b.z0 && w - r < b.z1);
	const pon = (n: number, r: number, x0: number, z0: number, x1: number, z1: number, f: (x: number, w: number) => void) => { for (let k = 0, t = 0; k < n && t < 900; t++) { const x = Math.round(z.entre(x0, x1)), w = Math.round(z.entre(z0, z1)); if ((x > 2 || Math.abs(x) <= 2) || !libre(x, w, r)) continue; f(x, w); k++; } };
	const dos = (g: () => void) => { const n = p.bloques.length; p.par(g); hechos.push(...p.bloques.slice(n)); };
	pon(26, 4, -94, -70, -3, 70, (x, w) => dos(() => { MATAS.arbol.push([x, w], [-x, -w]); p.caja(x, 0, w, 0.9, 5.4, 0.9, 'tronco'); }));
	pon(24, 3.4, -94, -70, -3, 70, (x, w) => { const a = z.entre(1.5, 3.4), h = z.entre(1.1, 2.1), l = z.entre(1.5, 3); dos(() => p.caja(x, 0, w, a, h, l, 'piedra', R)); });
	pon(9, 3, -92, -66, -6, 66, (x, w) => dos(() => { p.caja(x, 0, w, 1.8, 1.2, 1.2, 'penca', 0xf2d27a); }));
	pon(16, 3, -118, -82, -4, 82, (x, w) => { if (Math.abs(w) < 73 && x > -113) return; dos(() => { MATAS.palma.push([x, w], [-x, -w]); p.caja(x, -0.3, w, 0.6, 5, 0.6, 'tronco', 0xe8d8c0); }); });

	const g = Math.PI, doble = (l: Punto[]): Punto[] => l.flatMap((q) => [q, { ...q, x: -q.x, z: -q.z, giro: (q.giro ?? 0) + g, ...(q.equipo === undefined ? {} : { equipo: 1 - q.equipo }) }]);
	return {
		id: 'isla', nombre: 'Isla Pumzaka', limites: [-120, -84, 120, 84], fondo: -8, bloques: p.bloques, luz: 0.62, paso: 2,
		aparecer: doble([-31, -9, -3, 3, 11, 21, 25, 47].map((w) => ({ x: -87, y: 0.06, z: w, giro: -g / 2, equipo: 0 }))),
		trampolines: [],
		lugares: {
			podio: [{ x: -73, y: 0, z: 25, giro: -g / 2 }], bases: [{ x: -90, y: 0, z: 4, giro: -g / 2 }, { x: 90, y: 0, z: -4, giro: g / 2 }], bola: [{ x: 0, y: 5.4, z: 4 }],
			zonas: ZONAS,
			carros: doble([
				{ x: -87, y: 0.06, z: 8, giro: -g / 2, vende: 'pickup' }, { x: -87, y: 0.06, z: 14, giro: -g / 2, vende: 'pickup' }, { x: -92, y: 0.06, z: 1, giro: -g / 2, vende: 'tanque' },
				{ x: -93, y: 0.35, z: -17, giro: -g / 2, vende: 'heli' }, { x: -106, y: 0.05, z: 40, giro: 0, vende: 'avion' }, { x: -49, y: 0, z: 15, giro: g / 2, vende: 'pickup' }, { x: -33, y: 0, z: -46, giro: -g / 2, vende: 'pickup' }
			])
		},
		sol: [0.46, 0.7, 0.42]
	};
}
/** Galpón de 12 × 8 abierto por las dos puntas largas. */
function hangar(p: Piezas, x: number, z: number, tono: number) {
	const w = 12, d = 12;
	p.de(x, 0, z, x + w, 0.05, z + d, 'concreto', 0xd8d4cc);
	p.de(x, 0, z - 0.3, x + w, 4.8, z, 'lamina', tono); p.de(x, 0, z + d, x + w, 4.8, z + d + 0.3, 'lamina', tono);
	p.de(x - 0.4, 4.8, z - 0.6, x + w + 0.4, 5.2, z + d + 0.6, 'lamina', tono);
	p.cajon(x + 3, 0, z + 1.2, 1.3); p.cajon(x + 9, 0, z + d - 1.2, 1.3);
}
/** Casita con dos puertas y ventanas. Con azotea lleva escalera por fuera. */
function casa(p: Piezas, x: number, z: number, w: number, d: number, tono: number, azotea: boolean) {
	const t = CASAS[tono], h = 3.2, g = 0.3, cx = x + Math.floor(w / 2 / 2) * 2 + 1, cz = z + Math.floor(d / 2 / 2) * 2 + 1;
	p.pared('x', z + g / 2, x, x + w, 0, h, g, 'estuco', t, [[cx - 1, cx + 1, 0, 2.4], [x + 1, x + 2, 1.1, 2.2]]);
	p.pared('x', z + d - g / 2, x, x + w, 0, h, g, 'estuco', t, [[cx - 3, cx - 1, 0, 2.4], [x + w - 2, x + w - 1, 1.1, 2.2]]);
	p.pared('z', x + g / 2, z + g, z + d - g, 0, h, g, 'estuco', t, [[cz - 1, cz + 1, 1.1, 2.3]]);
	p.pared('z', x + w - g / 2, z + g, z + d - g, 0, h, g, 'estuco', t, [[cz - 2, cz, 1.1, 2.3]]);
	p.de(x + g, 0, z + g, x + w - g, 0.05, z + d - g, 'madera', 0xc08a58);
	if (azotea) {
		p.de(x - 0.2, h, z - 0.2, x + w + 0.2, h + 0.3, z + d + 0.2, 'estuco', 0xf7ead0);
		for (const q of [z - 0.2, z + d - 0.1]) p.de(x - 0.2, h + 0.3, q, x + w + 0.2, h + 1.1, q + 0.3, 'estuco', t);
		p.de(x + w - 0.1, h + 0.3, z + 0.1, x + w + 0.2, h + 1.1, z + d - 0.1, 'estuco', t);
		p.de(x - 2.2, 0, z, x - 0.2, h + 0.3, z + d, 'madera', 0xc08a58, 3);
	} else { p.de(x - 0.5, h, z - 0.5, x + w + 0.5, h + 0.3, z + d + 0.5, 'teja'); p.de(x + 1, h + 0.3, z + 1, x + w - 1, h + 1, z + d - 1, 'teja'); }
}
/** Loma con rampa por los dos lados cortos. */
function loma(p: Piezas, x: number, z: number, w: number, d: number, h: number, tono: number) {
	p.de(x, 0, z, x + w, h, z + d, 'pasto');
	p.de(x - h * 2.6, 0, z + 2, x, h, z + d - 2, 'pasto', 0xffffff, 1);
	p.de(x + w, 0, z + 2, x + w + h * 2.6, h, z + d - 2, 'pasto', 0xffffff, 2);
	p.caja(x + w * 0.3, h, z + d * 0.4, 2.2, 1.1, 1.6, 'piedra', tono); p.caja(x + w * 0.72, h, z + d * 0.7, 1.6, 1.3, 2, 'piedra', tono);
}
