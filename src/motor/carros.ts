// El pickup y el tanque, moldeados con código. El frente es -Z y el origen queda en el piso.
import type { ClaseCarro } from '../nucleo/carros';
import { Forma, P } from './forma';
import { giroXYZ, por } from './mates';

/** Huesos: carrocería, cuatro ruedas, torre y cañón. */
const RUEDA = 1, TORRE = 5, CANON = 6;
export const HUESOS_CARRO = 7;
/** Dónde va cada rueda y su radio. */
const EJES: Record<ClaseCarro, { r: number; p: [number, number, number][] }> = {
	pickup: { r: 0.47, p: [[-0.88, 0.47, -1.42], [0.88, 0.47, -1.42], [-0.88, 0.47, 1.42], [0.88, 0.47, 1.42]] },
	tanque: { r: 0.42, p: [[-1.2, 0.62, -1.95], [1.2, 0.62, -1.95], [-1.2, 0.62, 1.95], [1.2, 0.62, 1.95]] },
	heli: { r: 1, p: [[0, 2.62, -0.35], [0.2, 1.98, 3.92]] },
	avion: { r: 1, p: [[0, 1.08, -2.62]] }
};
/** Colores de fábrica: pintura, metal y acento. */
export const PINTA_CARRO: Record<ClaseCarro, [number, number, number]> = { pickup: [0xf07a28, 0x33323f, 0xffd23f], tanque: [0x6f9a4a, 0x35333f, 0xffc23a], heli: [0xf2b632, 0x35333f, 0xff5c8c], avion: [0xe0473c, 0x35333f, 0xffd23f] };
const PI = P(1), OS = P(2), AC = P(3), NEG = 0x211f28, GOMA = 0x2a2730, ARO = 0xd9dbe2, FARO = 0xfff0b8, STOP = 0xff4632;

function rueda(f: Forma, r: number, w: number) {
	const s = 18;
	f.en(0, 0, 0, 0, Math.PI / 2, 0, () => {
		f.tubo(0, 0, -w / 2, w / 2, r, GOMA, s, r, r * 0.6, 0x3a3742);
		for (const q of [-1, 1]) { f.tubo(0, 0, q > 0 ? w / 2 - 0.05 : -w / 2 + 0.02, q > 0 ? w / 2 - 0.02 : -w / 2 + 0.05, r * 0.62, ARO, 12); f.tubo(0, 0, q > 0 ? w / 2 - 0.03 : -w / 2 - 0.01, q > 0 ? w / 2 + 0.01 : -w / 2 + 0.03, r * 0.24, AC, 8); }
		// Tacos: se ven girar.
		for (let k = 0; k < 10; k++) f.en(0, 0, 0, 0, 0, (k / 10) * Math.PI * 2, () => f.tabla(0, r + 0.012, 0, 0.1, 0.05, w * 0.92, 0x35323c));
		for (let k = 0; k < 5; k++) for (const q of [-1, 1]) f.en(0, 0, 0, 0, 0, (k / 5) * Math.PI * 2, () => f.tabla(0, r * 0.4, q * (w / 2 - 0.012), 0.07, r * 0.3, 0.02, 0x5a5862));
	});
}

export function pickup(): Forma {
	const f = new Forma();
	f.caja(0, 0.52, 0, 1.35, 0.24, 4.1, NEG, 0.04);
	// Trompa.
	f.caja(0, 0.86, -1.58, 1.62, 0.5, 1.42, PI, 0.11, [0.94, 1]);
	f.caja(0, 1.13, -1.6, 0.86, 0.1, 0.96, PI, 0.04, [0.8, 0.8], 0.06);
	f.caja(0, 1.19, -1.5, 0.5, 0.05, 0.36, NEG, 0.02);
	f.caja(0, 0.82, -2.3, 1.28, 0.34, 0.06, NEG, 0.02);
	for (let k = 0; k < 6; k++) f.tabla(-0.4 + k * 0.16, 0.82, -2.335, 0.05, 0.3, 0.02, ARO);
	f.luce(0.85, () => { for (const s of [-1, 1]) f.tubo(s * 0.62, 0.9, -2.36, -2.28, 0.135, FARO, 14); });
	for (const s of [-1, 1]) { f.tubo(s * 0.62, 0.9, -2.33, -2.2, 0.17, ARO, 14, 0.17, 0.13, NEG); f.caja(s * 0.82, 0.62, -2.31, 0.18, 0.08, 0.05, AC, 0.02); }
	// Tumbaburros: con esto se atropella.
	f.caja(0, 0.52, -2.36, 1.86, 0.22, 0.2, OS, 0.05);
	for (const s of [-1, 1]) f.caja(s * 0.36, 0.72, -2.44, 0.09, 0.56, 0.09, OS, 0.03);
	f.caja(0, 1.0, -2.44, 0.86, 0.09, 0.09, OS, 0.03);
	f.caja(0, 0.76, -2.44, 0.86, 0.07, 0.07, OS, 0.03);
	// Guardafangos anchos.
	for (const s of [-1, 1]) for (const z of [-1.42, 1.42]) { f.caja(s * 0.9, 1.0, z, 0.36, 0.13, 1.22, PI, 0.05); for (const q of [-1, 1]) f.en(s * 0.9, 0.86, z + q * 0.62, q * 0.75, 0, 0, () => f.caja(0, 0, 0, 0.36, 0.1, 0.36, PI, 0.04)); f.caja(s * 1.05, 1.0, z, 0.05, 0.1, 1.0, OS, 0.02); }
	for (const s of [-1, 1]) f.caja(s * 0.93, 0.42, 0, 0.16, 0.12, 1.5, OS, 0.04);
	// Cabina abierta: se ve quién va manejando.
	f.caja(0, 0.86, -0.22, 1.72, 0.5, 1.5, PI, 0.07);
	f.caja(0, 1.12, -0.22, 1.42, 0.06, 1.26, NEG, 0.02);
	for (const s of [-1, 1]) {
		f.caja(s * 0.865, 0.9, -0.2, 0.02, 0.36, 0.98, PI, 0.01); f.caja(s * 0.885, 0.98, 0.1, 0.03, 0.05, 0.18, ARO, 0.01);
		f.en(s * 0.76, 1.46, -0.82, 0.42, 0, s * 0.06, () => f.caja(0, 0, 0, 0.09, 0.74, 0.09, PI, 0.03));
		f.caja(s * 0.74, 1.45, 0.42, 0.1, 0.68, 0.16, PI, 0.03);
		f.en(s * 0.98, 1.26, -0.78, 0, s * 0.3, 0, () => { f.caja(0, 0, 0, 0.2, 0.17, 0.08, PI, 0.03); f.caja(0, 0, 0.045, 0.15, 0.12, 0.01, 0xbfe6f4, 0.005); });
	}
	f.caja(0, 1.83, -0.12, 1.56, 0.1, 1.2, PI, 0.05, [0.92, 0.9]);
	// Volante y asientos.
	f.en(-0.42, 1.18, -0.52, -0.95, 0, 0, () => f.torno([[0.15, -0.02], [0.185, 0], [0.15, 0.02], [0.12, 0], [0.15, -0.02]], NEG, 14, true));
	for (const s of [-1, 1]) f.caja(s * 0.42, 1.2, 0.32, 0.5, 0.5, 0.13, 0x7a4a34, 0.05);
	// Paila con costados bajos y barra con luces.
	f.caja(0, 0.68, 1.4, 1.6, 0.08, 1.82, OS, 0.02);
	for (let k = 0; k < 6; k++) f.tabla(-0.6 + k * 0.24, 0.725, 1.4, 0.05, 0.02, 1.7, 0x4a4854);
	for (const s of [-1, 1]) f.caja(s * 0.83, 0.93, 1.4, 0.11, 0.48, 1.86, PI, 0.04);
	f.caja(0, 0.93, 2.28, 1.72, 0.48, 0.1, PI, 0.04);
	f.caja(0, 0.93, 0.56, 1.6, 0.48, 0.08, PI, 0.03);
	f.luce(0.7, () => { for (const s of [-1, 1]) f.caja(s * 0.72, 0.96, 2.335, 0.14, 0.2, 0.03, STOP, 0.01); });
	f.caja(0, 0.9, 2.34, 0.44, 0.16, 0.02, 0xf6efd8, 0.01); f.caja(0, 0.9, 2.352, 0.3, 0.06, 0.01, 0x2c4aa8, 0.004);
	f.caja(0, 0.52, 2.32, 1.7, 0.16, 0.16, OS, 0.05);
	for (const s of [-1, 1]) { f.caja(s * 0.68, 1.3, 0.62, 0.08, 1.24, 0.08, OS, 0.03); f.en(s * 0.68, 1.28, 0.86, -0.42, 0, 0, () => f.caja(0, 0, 0, 0.06, 1.2, 0.06, OS, 0.02)); f.tubo(s * 0.5, 0.42, 2.2, 2.46, 0.07, ARO, 10, 0.075, 0.05, NEG); }
	f.caja(0, 1.93, 0.62, 1.44, 0.08, 0.08, OS, 0.03);
	for (let k = 0; k < 4; k++) { f.tubo(-0.48 + k * 0.32, 2.02, 0.5, 0.62, 0.1, OS, 12); f.luce(1, () => f.tubo(-0.48 + k * 0.32, 2.02, 0.485, 0.505, 0.082, FARO, 12)); }
	EJES.pickup.p.forEach((_, i) => f.con(RUEDA + i, () => rueda(f, EJES.pickup.r, 0.34)));
	return f;
}

export function tanque(): Forma {
	const f = new Forma();
	// Orugas: gordas, de juguete.
	for (const s of [-1, 1]) {
		f.caja(s * 1.2, 0.62, 0, 0.56, 1.14, 3.9, GOMA, 0.2);
		for (const q of [-1, 1]) f.en(s * 1.2, 0.62, q * 1.95, 0, Math.PI / 2, 0, () => f.tubo(0, 0, -0.28, 0.28, 0.57, GOMA, 16));
		// Zapatas arriba y abajo.
		for (let k = 0; k < 13; k++) for (const y of [1.2, 0.045]) f.tabla(s * 1.2, y, -1.86 + k * 0.31, 0.6, 0.06, 0.18, 0x3d3a45);
		for (let k = 0; k < 6; k++) for (const q of [-1, 1]) f.en(s * 1.2, 0.62, q * 1.95, q * (0.35 + k * 0.42), 0, 0, () => f.tabla(0, 0.585, 0, 0.6, 0.06, 0.18, 0x3d3a45));
		for (let k = 0; k < 3; k++) f.en(s * 1.5, 0.42, -0.95 + k * 0.95, 0, Math.PI / 2, 0, () => { f.tubo(0, 0, -0.05, 0.05, 0.34, 0x4b4853, 16); f.tubo(0, 0, -0.09, 0.09, 0.2, PI, 12); f.tubo(0, 0, -0.11, 0.11, 0.07, AC, 8); });
		// Faldón pintado.
		f.caja(s * 1.22, 1.28, 0.05, 0.74, 0.1, 4.5, PI, 0.04);
		f.caja(s * 1.52, 1.12, 0.2, 0.06, 0.32, 3.3, PI, 0.02);
	}
	f.caja(0, 0.86, 0.05, 1.86, 0.74, 4.3, PI, 0.14);
	f.en(0, 1.06, -2.08, -0.62, 0, 0, () => { f.caja(0, 0, 0, 1.84, 0.12, 0.86, PI, 0.04); f.caja(0, 0.07, 0.02, 0.5, 0.06, 0.26, NEG, 0.02); });
	f.caja(0, 1.28, 0.1, 1.9, 0.18, 3.6, PI, 0.07);
	f.luce(0.85, () => { for (const s of [-1, 1]) f.tubo(s * 0.98, 1.2, -2.33, -2.24, 0.13, FARO, 12); });
	for (const s of [-1, 1]) { f.tubo(s * 0.98, 1.2, -2.29, -2.05, 0.165, OS, 12); f.en(s * 0.62, 0.72, -2.2, 0, 0, 0, () => f.torno([[0.05, -0.08], [0.1, -0.04], [0.1, 0.04], [0.05, 0.08]], AC, 10)); }
	// Motor, escapes y caja de herramientas atrás.
	for (let k = 0; k < 5; k++) f.caja(0, 1.4, 1.36 + k * 0.13, 1.2, 0.05, 0.07, NEG, 0.015);
	for (const s of [-1, 1]) f.en(s * 0.62, 1.12, 2.24, -0.5, 0, 0, () => f.torno([[0, 0], [0.09, 0], [0.09, 0.42], [0.06, 0.43], [0.05, 0.2], [0, 0.2]], ARO, 10));
	f.caja(1.2, 1.46, 1.3, 0.5, 0.26, 0.8, AC, 0.05); f.caja(-1.2, 1.42, 0.9, 0.34, 0.16, 1.3, 0x8a6a44, 0.06);
	f.luce(0.7, () => { for (const s of [-1, 1]) f.caja(s * 0.8, 0.98, 2.215, 0.16, 0.12, 0.03, STOP, 0.01); });
	EJES.tanque.p.forEach((_, i) => f.con(RUEDA + i, () => f.en(0, 0, 0, 0, Math.PI / 2, 0, () => { f.tubo(0, 0, -0.31, 0.31, 0.4, 0x4b4853, 14); f.tubo(0, 0, -0.335, 0.335, 0.26, PI, 10); for (let k = 0; k < 8; k++) f.en(0, 0, 0, 0, 0, (k / 8) * Math.PI * 2, () => { for (const q of [-1, 1]) f.tabla(0, 0.32, q * 0.315, 0.09, 0.09, 0.03, AC); }); })));
	// Torre redonda, con el origen en su eje.
	f.con(TORRE, () => {
		f.torno([[0.92, 0.0], [1.0, 0.08], [1.0, 0.34], [0.78, 0.62], [0.5, 0.72], [0, 0.74]], PI, 20, false, 0.95, 1.12);
		f.torno([[0.9, -0.04], [0.9, 0.03]], OS, 20, false, 0.95, 1.12);
		f.caja(0, 0.34, 1.12, 1.1, 0.4, 0.5, PI, 0.1); f.caja(0, 0.34, 1.4, 0.9, 0.24, 0.08, OS, 0.03);
		f.caja(0, 0.4, -0.98, 0.72, 0.5, 0.34, PI, 0.12);
		f.en(0.36, 0.7, 0.16, 0, 0, 0, () => { f.torno([[0.32, 0], [0.32, 0.12], [0.26, 0.17], [0, 0.18]], OS, 14); f.caja(0, 0.2, 0.0, 0.3, 0.05, 0.07, AC, 0.02); f.caja(0, 0.13, -0.3, 0.26, 0.1, 0.06, 0x7fdcff, 0.02); });
		f.en(-0.42, 0.68, 0.34, 0, 0, 0, () => f.torno([[0.24, 0], [0.24, 0.07], [0, 0.09]], OS, 12));
		f.caja(-0.72, 1.5, 0.86, 0.025, 1.7, 0.025, NEG, 0.005); f.luce(0.6, () => f.bola(-0.72, 2.36, 0.86, 0.06, 0xff6a3a, 1, 1, 8));
		for (const s of [-1, 1]) for (let k = 0; k < 3; k++) f.en(s * 0.98, 0.42 - k * 0.02, -0.3 + k * 0.17, -1, s * 0.5, 0, () => f.torno([[0, 0], [0.055, 0], [0.055, 0.22], [0, 0.22]], OS, 8));
	});
	f.con(CANON, () => {
		f.tubo(0, 0, -0.62, 0.1, 0.19, OS, 14, 0.24);
		f.tubo(0, 0, -1.7, -0.55, 0.115, PI, 14, 0.14);
		f.tubo(0, 0, -1.34, -1.2, 0.165, AC, 14);
		f.tubo(0, 0, -1.98, -1.66, 0.17, OS, 14, 0.17, 0.09, 0x0f0e13);
	});
	return f;
}

/** Helicóptero gordito de juguete: burbuja, patines y aspas de colores. */
export function heli(): Forma {
	const f = new Forma(), VID = 0xbfe6f4;
	// Panza y piso, con las puertas abiertas para que la gente dispare de lado.
	f.caja(0, 0.62, -0.35, 1.5, 0.34, 2.5, PI, 0.14); f.caja(0, 0.8, -0.35, 1.36, 0.05, 2.2, NEG, 0.02);
	f.caja(0, 0.98, -1.62, 1.36, 0.5, 0.5, PI, 0.16); f.caja(0, 0.62, -1.7, 0.9, 0.22, 0.32, OS, 0.06);
	// Burbuja: marcos y vidrio arriba.
	for (const s of [-1, 1]) { f.en(s * 0.62, 1.62, -1.5, 0.52, 0, s * 0.08, () => f.caja(0, 0, 0, 0.09, 1.02, 0.09, PI, 0.03)); f.caja(s * 0.68, 1.55, -0.62, 0.09, 1.4, 0.12, PI, 0.03); f.caja(s * 0.68, 1.5, 0.72, 0.1, 1.5, 0.22, PI, 0.04); }
	f.en(0, 1.22, -1.78, 0.2, 0, 0, () => f.caja(0, 0, 0, 0.09, 0.6, 0.06, PI, 0.02));
	f.caja(0, 2.14, -0.55, 1.5, 0.16, 1.4, VID, 0.06, [0.86, 0.8]);
	f.caja(0, 2.2, 0.2, 1.44, 0.34, 1.5, PI, 0.14, [0.8, 0.84]);
	f.caja(0, 1.5, 0.98, 1.46, 1.44, 0.5, PI, 0.2, [0.9, 0.8]);
	f.en(0, 1.24, -1.42, -0.8, 0, 0, () => f.caja(0, 0, 0, 0.9, 0.3, 0.06, NEG, 0.02));
	f.caja(0, 1.16, -0.58, 0.6, 0.62, 0.14, 0x7a4a34, 0.05);
	// Motor, cola y timón.
	f.caja(0, 2.42, 0.1, 0.5, 0.2, 0.9, OS, 0.07); f.torno([[0.12, 2.42], [0.1, 2.62], [0, 2.63]], OS, 10);
	for (const s of [-1, 1]) f.tubo(s * 0.5, 2.05, 0.9, 1.3, 0.12, ARO, 10, 0.13, 0.08, NEG);
	f.tubo(0, 1.7, 1.1, 3.9, 0.3, PI, 12, 0.13); f.tubo(0, 1.7, 2.5, 2.74, 0.232, AC, 12, 0.222); f.tubo(0, 1.7, 3.0, 3.12, 0.2, AC, 12, 0.19);
	f.en(0, 2.06, 3.9, 0.42, 0, 0, () => f.caja(0, 0, 0, 0.09, 0.96, 0.42, PI, 0.03, [1, 0.7]));
	f.caja(0, 1.74, 3.4, 1.5, 0.07, 0.34, PI, 0.02); for (const s of [-1, 1]) f.caja(s * 0.76, 1.8, 3.4, 0.06, 0.34, 0.4, AC, 0.02);
	// Patines.
	for (const s of [-1, 1]) { f.tubo(s * 0.92, 0.07, -1.7, 1.2, 0.06, OS, 8); f.en(s * 0.92, 0.17, -1.78, 0.7, 0, 0, () => f.caja(0, 0, 0, 0.1, 0.1, 0.34, OS, 0.03)); for (const z of [-0.95, 0.5]) f.en(s * 0.8, 0.3, z, 0, 0, s * 0.5, () => f.caja(0, 0, 0, 0.07, 0.6, 0.07, OS, 0.02)); }
	// Cohetes de feria a los lados.
	for (const s of [-1, 1]) { f.caja(s * 0.96, 0.78, -0.9, 0.34, 0.07, 0.3, OS, 0.02); f.tubo(s * 1.15, 0.7, -1.5, -0.4, 0.17, AC, 12, 0.17, 0.12, NEG); for (let k = 0; k < 4; k++) f.bola(s * 1.15 + Math.cos(k * 1.57 + 0.78) * 0.075, 0.7 + Math.sin(k * 1.57 + 0.78) * 0.075, -1.46, 0.045, [0xff5c8c, 0x35c4e8, 0xffffff, 0x7cc043][k], 1, 1, 6); }
	f.luce(0.9, () => { f.bola(0, 0.72, -1.88, 0.13, FARO, 1, 1, 10); f.bola(0, 2.5, 3.98, 0.07, STOP, 1, 1, 8); f.bola(-0.78, 1.0, 0.98, 0.06, STOP, 1, 1, 6); f.bola(0.78, 1.0, 0.98, 0.06, 0x57e08a, 1, 1, 6); });
	f.con(RUEDA, () => { f.torno([[0.2, -0.06], [0.24, 0], [0.16, 0.12], [0, 0.16]], OS, 12); for (let k = 0; k < 3; k++) f.en(0, 0.03, 0, 0, (k / 3) * Math.PI * 2, 0, () => f.en(0, 0, 0, 0, 0, 0.03, () => { f.caja(1.5, 0, 0, 2.7, 0.05, 0.3, 0x4a4854, 0.02); f.caja(2.72, 0, 0, 0.44, 0.055, 0.31, AC, 0.02); })); });
	f.con(RUEDA + 1, () => { f.bola(0, 0, 0, 0.08, OS, 1, 1, 8); for (let k = 0; k < 3; k++) f.en(0, 0, 0, (k / 3) * Math.PI * 2, 0, 0, () => f.caja(0, 0.26, 0, 0.03, 0.46, 0.11, AC, 0.01)); });
	return f;
}
/** Avioneta de dos alas, con hélice y cola de juguete. */
export function avion(): Forma {
	const f = new Forma();
	f.tubo(0, 1.05, -2.3, -1.2, 0.5, PI, 16, 0.52); f.tubo(0, 1.05, -1.2, 1, 0.52, PI, 16, 0.42); f.tubo(0, 1.05, 1, 2.7, 0.42, PI, 16, 0.16);
	f.tubo(0, 1.05, -2.42, -2.18, 0.42, OS, 16, 0.54); f.tubo(0, 1.05, -1.62, -1.46, 0.545, AC, 16);
	for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; f.en(0, 1.05, -2.3, 0, 0, a, () => f.caja(0, 0.36, 0, 0.13, 0.16, 0.18, ARO, 0.03)); }
	// Dos puestos abiertos, con parabrisas.
	for (const z of [0.1, 1.05]) { f.en(0, 1.44, z, 0, 0, 0, () => f.torno([[0.36, 0], [0.4, 0.06], [0.34, 0.08], [0.28, 0], [0, -0.02]], [0x7a4a34, 0x7a4a34, 0x7a4a34, NEG], 14)); f.en(0, 1.62, z - 0.4, 0.5, 0, 0, () => f.caja(0, 0, 0, 0.5, 0.26, 0.03, 0xbfe6f4, 0.01)); }
	// Alas con las puntas de otro color, y los palitos.
	for (const [y, z] of [[2.05, -0.85], [0.68, -0.85]]) { f.caja(0, y, z, 6.2, 0.11, 1.26, PI, 0.05); for (const s of [-1, 1]) { f.caja(s * 2.75, y, z, 0.72, 0.12, 1.28, AC, 0.05); f.caja(s * 1.7, y + 0.062, z, 0.3, 0.01, 1.2, 0xfff4de, 0.004); } }
	for (const s of [-1, 1]) { for (const x of [2.1, 0.42]) for (const z of [-1.24, -0.46]) f.caja(s * x, 1.36 + (x < 1 ? 0.3 : 0), z, 0.06, x < 1 ? 0.78 : 1.32, 0.07, OS, 0.02); f.en(s * 1.25, 1.36, -0.85, 0, 0, s * 0.92, () => f.caja(0, 0, 0, 0.025, 2.1, 0.025, ARO, 0.005)); }
	// Cola.
	f.caja(0, 1.16, 2.5, 2.1, 0.08, 0.66, PI, 0.03); for (const s of [-1, 1]) f.caja(s * 0.9, 1.16, 2.5, 0.32, 0.09, 0.68, AC, 0.03);
	f.en(0, 1.62, 2.56, -0.2, 0, 0, () => { f.caja(0, 0, 0, 0.08, 0.94, 0.62, PI, 0.03, [1, 0.6]); f.caja(0, 0.3, 0.02, 0.09, 0.2, 0.44, AC, 0.02); });
	// Ruedas fijas.
	for (const s of [-1, 1]) { f.en(s * 0.62, 0.52, -1.1, 0, 0, s * 0.5, () => f.caja(0, 0, 0, 0.07, 0.7, 0.1, OS, 0.02)); f.en(s * 0.86, 0.3, -1.1, 0, Math.PI / 2, 0, () => { f.tubo(0, 0, -0.09, 0.09, 0.3, GOMA, 14); f.tubo(0, 0, -0.1, 0.1, 0.14, AC, 10); }); }
	f.en(0, 0.5, 2.4, 0, Math.PI / 2, 0, () => f.tubo(0, 0, -0.05, 0.05, 0.13, GOMA, 10)); f.caja(0, 0.76, 2.4, 0.06, 0.46, 0.06, OS, 0.02);
	for (const s of [-1, 1]) f.tubo(s * 0.9, 0.9, -1.9, -1.1, 0.07, OS, 8, 0.07, 0.04, NEG);
	f.con(RUEDA, () => { f.en(0, 0, 0, Math.PI / 2, 0, 0, () => f.torno([[0.2, 0.2], [0.17, -0.06], [0, -0.2]], AC, 12, true)); for (let k = 0; k < 2; k++) f.en(0, 0, 0.02, 0, 0, k * Math.PI, () => f.en(0, 0.52, 0, 0, 0.5, 0, () => { f.caja(0, 0, 0, 0.17, 0.94, 0.05, 0x8a5a34, 0.02); f.caja(0, 0.4, 0, 0.175, 0.16, 0.055, 0xffd23f, 0.02); })); });
	return f;
}
/** El paraguas con el que se cae despacito. */
export function paraguas(): Forma {
	const f = new Forma(), n = 8;
	for (let k = 0; k < n; k++) f.en(0, 0, 0, 0, (k / n) * Math.PI * 2, 0, () => { const c = k % 2 ? P(1) : 0xfff4de; for (let q = 0; q < 3; q++) { const r = 0.24 + q * 0.42, y = 0.52 - q * q * 0.1 - q * 0.06; f.en(0, y, -r, -0.24 - q * 0.22, 0, 0, () => { f.tabla(0, 0, 0, 0.36 + q * 0.33, 0.03, 0.47, c); }); } f.bola(0, 0.02, -1.29, 0.045, 0xffd23f, 1, 1, 6); });
	f.caja(0, -0.2, 0, 0.045, 1.5, 0.045, 0x7a4a34, 0.01); f.bola(0, 0.62, 0, 0.07, 0xffd23f, 1, 1, 8);
	return f;
}

export interface PoseCarro { x: number; y: number; z: number; giro: number; cabeceo: number; ladea: number; rueda: number; timon: number; torre: number; torreA: number; patada: number }
const t1 = new Float32Array(16), t2 = new Float32Array(16), t3 = new Float32Array(16);
/** Llena los siete huesos. La torre apunta en el mundo, así que se le descuenta el giro del casco. */
export function posarCarro(clase: ClaseCarro, p: PoseCarro, r: Float32Array) {
	const b = (i: number) => r.subarray(i * 16, i * 16 + 16) as Float32Array, raiz = giroXYZ(p.x, p.y, p.z, p.cabeceo, p.giro, -p.ladea, b(0));
	if (clase === 'heli') { por(raiz, giroXYZ(0, 2.62, -0.35, 0, p.rueda, 0, t1), b(RUEDA)); por(raiz, giroXYZ(0.2, 2.02, 3.92, p.rueda * 1.7, 0, 0, t1), b(RUEDA + 1)); return; }
	if (clase === 'avion') { por(raiz, giroXYZ(0, 1.05, -2.62, 0, 0, p.rueda, t1), b(RUEDA)); return; }
	EJES[clase].p.forEach(([x, y, z], i) => { por(raiz, por(giroXYZ(x, y, z, 0, i < 2 && clase === 'pickup' ? p.timon : 0, 0, t1), giroXYZ(0, 0, 0, -p.rueda, 0, 0, t2), t3), b(RUEDA + i)); });
	por(raiz, giroXYZ(0, 1.38, 0.1, 0, p.torre - p.giro, 0, t1), b(TORRE));
	por(b(TORRE), giroXYZ(0, 0.44, -0.95 + p.patada * 0.3, p.torreA, 0, 0, t1), b(CANON));
}
