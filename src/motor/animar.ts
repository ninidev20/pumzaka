// Pone el cuerpo en pose cada cuadro: correr, apuntar, barrerse, bailar, caer. Sin animaciones grabadas.
import { doblez, escala, giroXYZ, hueso, por, topar } from './mates';
import { H, HUESOS, LARGO, PUNTOS } from './modelos';
import type { TipoArma } from '../nucleo/datos';

export interface Pose {
	x: number; y: number; z: number;
	giro: number; alza: number;
	/** Rapidez en el piso, medida desde su propia mirada: derecha y adelante. */
	lado: number; frente: number;
	/** Avanza con lo caminado. */
	fase: number;
	/** 0 parado, 1 agachado. */
	baja: number;
	/** 0 a 1 mientras se barre, y en el aire. */
	barre: number; aire: number;
	arma: TipoArma;
	/** De 0 a 1 mientras recarga; 0 si no. */
	recarga: number;
	/** Empujón del último tiro, de 1 a 0. */
	tiro: number;
	/** Segundos bailando y cuál baile. */
	baile: number; cualBaile: number;
	/** Segundos desde que cayó, o -1. */
	caido: number;
	/** Hacia dónde cae: 1 de espaldas, -1 de frente. */
	caeA: number;
	/** Zombi: brazos por delante. `zarpa` va de 0 a 1 mientras da el golpe. */
	zombi?: boolean; zarpa?: number;
	/** Tumbado esperando que lo levanten, de 0 a 1. */
	tumbado?: number;
	/** Manejando: sentado y con las manos en el volante, que va de -1 a 1. */
	maneja?: number;
	t: number;
}
/** Un baile que llega con el arte, ya calculado: ocho tiempos en cuadros, con cada número por mil. */
export interface Grabado { cuadros: number; v: number[] }
export const grabados: Record<number, Grabado> = {};
/** Cuántos números lleva un cuadro: diez del cuerpo y siete puntos de tres. */
export const POR_CUADRO = 31;
type V = [number, number, number];
const raiz = new Float32Array(16), tmp = new Float32Array(16);
const pt = (m: Float32Array, x: number, y: number, z: number): V => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const suave = (t: number) => { t = topar(t, 0, 1); return t * t * (3 - 2 * t); };

/** Llena `r` con las matrices de los huesos y `w` con la del arma (en cero si no la lleva en la mano). */
export function posar(p: Pose, r: Float32Array, w: Float32Array) {
	const v = Math.hypot(p.lado, p.frente), corre = topar(v / 7, 0, 1.15) * (1 - p.aire) * (1 - p.barre), f = p.fase;
	const baila = p.baile > 0, muerto = p.caido >= 0;
	let cadY = 0.79 - 0.3 * p.baja + Math.abs(Math.sin(f)) * 0.045 * corre - 0.02 * corre + Math.sin(p.t * 2.1) * 0.006;
	let cadX = 0, cadZ = 0, incX = -0.16 * corre * Math.sign(p.frente || 1) * Math.min(1, Math.abs(p.frente) / 4) - 0.22 * p.baja, incZ = -0.1 * topar(p.lado / 7, -1, 1), torce = 0, cabZ = 0;
	// Las caderas se orientan hacia donde camina y el pecho sigue apuntando.
	let cadG = v > 0.5 ? topar(Math.atan2(-p.lado * Math.sign(p.frente || 1), Math.abs(p.frente) + 0.4), -0.85, 0.85) : 0;
	const atras = p.frente < -0.5 ? -1 : 1;
	// Pies, en el espacio de la cadera.
	const pie = (s: number): V => {
		const q = f + (s > 0 ? Math.PI : 0), zz = Math.sin(q), alto = Math.max(0, Math.cos(q));
		const paso = 0.34 * corre;
		return [s * (0.1 + 0.02 * p.baja), 0.09 + alto * 0.24 * corre, -zz * paso * atras + 0.02];
	};
	let pI = pie(-1), pD = pie(1);
	let rod: V = [0, 0, -1];
	if (p.aire > 0) { const a = p.aire; pI = [pI[0], pI[1] + 0.2 * a, pI[2] - 0.16 * a]; pD = [pD[0], pD[1] + 0.06 * a, pD[2] + 0.22 * a]; }
	if (p.barre > 0) { const a = p.barre; cadY -= (cadY - 0.3) * a; incX += 0.62 * a; pI = [-0.12, 0.12, -0.72 * a]; pD = [0.13, 0.13 + 0.1 * a, -0.34 * a]; }
	let brI: V | null = null, brD: V | null = null, codI: V = [-0.7, -0.8, 0.25], codD: V = [0.75, -0.75, 0.3], cabX = 0, cabG = 0, salto = 0, vuelta = 0;
	if (baila) {
		// Bailes nuestros, contados en tiempos de medio segundo.
		const b = p.baile * 2.1, n = b % 1, k = Math.floor(b) % 8, g = Math.sin(b * Math.PI), rebote = Math.abs(Math.sin(b * Math.PI));
		cadG = 0;
		const gr = grabados[p.cualBaile];
		if (gr) {
			const q = ((b % 8) / 8) * gr.cuadros, i = Math.floor(q), o = Math.min(gr.cuadros - 1, i + 1), k = q - i, d = (n: number) => { const x = gr.v[i * POR_CUADRO + n]; return (x + (gr.v[o * POR_CUADRO + n] - x) * k) / 1000; }, tres = (n: number): V => [d(n), d(n + 1), d(n + 2)];
			cadX = d(0); cadY += d(1); incX = d(2); incZ = d(3); torce = d(4); cabX = d(5); cabG = d(6); cabZ = d(7); salto = d(8); vuelta = d(9);
			brI = tres(10); brD = tres(13); codI = tres(16); codD = tres(19); pI = tres(22); pD = tres(25); rod = tres(28);
		} else if (p.cualBaile === 0) {
			// «El Meneo»: cadera de lado a lado, puños al cielo y vuelta en el ocho.
			cadX = g * 0.085; incZ = -g * 0.17; incX = -0.05; cadY -= 0.08 + rebote * 0.05; torce = g * 0.35; cabZ = g * 0.16;
			const arr = k < 4 ? 1 : 0, u = k % 2 ? 1 : -1;
			brI = arr ? [-0.3, 0.62 + (u < 0 ? 0.2 : 0) * rebote, -0.12] : [-0.36 - rebote * 0.12, 0.12 + g * 0.16, -0.22];
			brD = arr ? [0.3, 0.62 + (u > 0 ? 0.2 : 0) * rebote, -0.12] : [0.36 + rebote * 0.12, 0.12 - g * 0.16, -0.22];
			codI = [-1, -0.2, 0.2]; codD = [1, -0.2, 0.2];
			pI = [-0.17 + (g > 0 ? 0.03 : 0), 0.09 + Math.max(0, g) * 0.09, 0]; pD = [0.17, 0.09 + Math.max(0, -g) * 0.09, 0];
			if (k === 7) vuelta = suave(n) * Math.PI * 2;
		} else {
			// «La Culebra»: ondas de brazos y rodillas que se abren y cierran.
			const o = p.baile * 6.2;
			cadY -= 0.12 + Math.sin(o) * 0.05; incX = Math.sin(o) * 0.13; torce = Math.sin(o * 0.5) * 0.5; cabX = -Math.sin(o + 0.8) * 0.18; cabG = -torce;
			brI = [-0.5, 0.36 + Math.sin(o + 1.2) * 0.2, -0.1]; brD = [0.5, 0.36 + Math.sin(o + 4) * 0.2, -0.1]; codI = [0, Math.cos(o), 0.3]; codD = [0, Math.cos(o + 2.8), 0.3];
			const ab = Math.sin(o * 0.5) * 0.07; pI = [-0.17 - ab, 0.09, 0]; pD = [0.17 + ab, 0.09, 0]; rod = [Math.sin(o) * 0.8, 0, -1];
		}
	}
	if (p.zombi && !muerto) {
		// Arrastra los pies, se bambolea y estira los brazos; al golpear los sube y los baja de una.
		const o = p.t * 1.7, z = p.zarpa ?? 0, sube = Math.sin(Math.min(1, z * 1.5) * Math.PI * 0.5) * (z < 0.66 ? 1 : 1 - (z - 0.66) / 0.34), baja = z > 0.6 ? Math.sin(((z - 0.6) / 0.4) * Math.PI) : 0;
		cadX = Math.sin(f) * 0.05; incZ = Math.sin(f) * 0.12 + Math.sin(o) * 0.03; incX = -0.2 - 0.16 * baja + 0.12 * sube; torce = Math.sin(f) * 0.16; cabZ = Math.sin(o * 0.7) * 0.2; cabX = 0.12 + Math.sin(o * 1.3) * 0.05;
		brI = [-0.17, 0.36 + Math.sin(o + 1) * 0.05 + sube * 0.34 - baja * 0.3, -0.42 + sube * 0.16 - baja * 0.08]; brD = [0.17, 0.3 + Math.sin(o + 2.6) * 0.05 + sube * 0.38 - baja * 0.26, -0.44 + sube * 0.16 - baja * 0.08];
		codI = [-0.8, -0.5, 0.1]; codD = [0.8, -0.5, 0.1];
	}
	if (p.maneja !== undefined && !muerto) {
		cadY = 0.4; cadX = cadZ = 0; cadG = 0; incX = 0.1; incZ = p.maneja * 0.1; torce = 0; cabZ = p.maneja * 0.08; cabG = -p.maneja * 0.35;
		pI = [-0.13, 0.16, -0.52]; pD = [0.13, 0.16, -0.52]; rod = [0.1, 1, -0.6];
		brI = [-0.17, 0.26 - p.maneja * 0.1, -0.4]; brD = [0.17, 0.26 + p.maneja * 0.1, -0.4]; codI = [-0.7, -0.9, 0.1]; codD = [0.7, -0.9, 0.1];
	}
	if (p.tumbado && !muerto) { const a = p.tumbado; cadY -= (cadY - 0.2) * a; incX += 0.28 * a; pI = [-0.16, 0.1, -0.5 * a]; pD = [0.17, 0.14, -0.42 * a]; }
	giroXYZ(p.x, p.y + salto, p.z, 0, p.giro + vuelta, 0, raiz);
	let limpio = 0;
	if (muerto) {
		const k = suave(p.caido / 0.42), a = p.caeA;
		limpio = k;
		// Rebota apenas y al final se hunde.
		const rb = p.caido < 0.42 ? 0 : Math.max(0, Math.sin((p.caido - 0.42) * 14)) * 0.06 * Math.exp(-(p.caido - 0.42) * 6);
		giroXYZ(p.x, p.y + 0.15 * k + rb - topar((p.caido - 4.6) * 0.4, 0, 0.6), p.z, a * 1.5 * k, p.giro, 0.12 * k, raiz);
		cadY = 0.79 - 0.05 * k; incX = -a * 0.1 * k; incZ = 0; cadG = 0;
		pI = [-0.12 - 0.16 * k, 0.09 + 0.05 * k, -a * 0.12 * k]; pD = [0.12 + 0.1 * k, 0.09 + 0.2 * k, a * 0.05 * k]; rod = [0.3, 0, -1];
		brI = [-0.25 - 0.27 * k, 0.4 + 0.1 * k, -0.2 + a * 0.24 * k]; brD = [0.25 + 0.26 * k, 0.35 - 0.2 * k, -0.2 + a * 0.24 * k]; codI = [-0.4, -1, 0.2]; codD = [0.5, -1, 0.2];
	}

	const b = (i: number) => r.subarray(i * 16, i * 16 + 16) as Float32Array;
	// Cadera.
	const cad = giroXYZ(cadX, cadY, cadZ, incX * 0.3, cadG, incZ * 0.4);
	por(raiz, cad, b(H.cadera));
	// Piernas: van con la cadera, los pies con el piso.
	const suelo = giroXYZ(cadX * 0.2, 0, 0, 0, cadG, 0);
	for (const [s, m, q, o] of [[-1, H.musloI, H.pieI, pI], [1, H.musloD, H.pieD, pD]] as const) {
		const a = pt(cad, s * 0.092, -0.035, 0), t = pt(suelo, o[0], o[1], o[2]), d = pt(giroXYZ(0, 0, 0, 0, cadG, 0), rod[0] * s, rod[1], rod[2]);
		const [k, e] = doblez(a, t, LARGO.muslo, LARGO.pierna, d);
		const frente = pt(giroXYZ(0, 0, 0, 0, cadG + s * -0.12, 0), 0, 0, 1);
		por(raiz, hueso(a[0], a[1], a[2], k[0], k[1], k[2], frente[0], frente[1], frente[2]), b(m));
		por(raiz, hueso(k[0], k[1], k[2], e[0], e[1], e[2], frente[0], frente[1], frente[2]), b(q));
	}
	// Torso y cabeza se reparten la mirada.
	const alza = baila || muerto || p.maneja !== undefined ? 0 : p.alza;
	const tor = giroXYZ(cadX, cadY + 0.1, cadZ, incX + alza * 0.42, torce, incZ);
	por(raiz, tor, b(H.torso));
	const cuello = pt(tor, 0, 0.455, -0.005);
	por(raiz, giroXYZ(cuello[0], cuello[1], cuello[2], (alza * 0.85 + incX * 0.25 + cabX) * (1 - limpio) - 0.25 * limpio, cabG, incZ * 0.3 + cabZ), b(H.cabeza));

	const hombro = (s: number) => pt(tor, s * 0.212, 0.385, 0);
	if (!brI) {
		// El arma se sostiene frente al pecho y gira con la mirada.
		const pun = PUNTOS[p.arma], alHombro = p.arma === 'bazuca';
		const pecho = pt(tor, 0, 0.36, 0), mira = giroXYZ(pecho[0], pecho[1], pecho[2], alza - p.tiro * 0.09 - (p.recarga ? Math.sin(p.recarga * Math.PI) * 0.45 : 0), 0, p.recarga ? Math.sin(p.recarga * Math.PI) * 0.35 : 0);
		const g = alHombro ? giroXYZ(0.2, 0.06, -0.16 + p.tiro * 0.07, 0, 0, 0) : giroXYZ(0.115, -0.035 - 0.03 * corre, -0.25 + p.tiro * 0.06, -0.12 * corre, 0.1 * corre, 0);
		const arma = por(mira, g);
		por(raiz, arma, w);
		brD = pt(arma, ...pun.der);
		// Al recargar, la mano izquierda baja al cinturón y vuelve.
		const k = p.recarga ? Math.sin(topar(p.recarga * 1.25, 0, 1) * Math.PI) : 0, iz = pt(arma, ...(k ? pun.cargador : pun.izq)), cin = pt(tor, -0.16, 0.02, -0.16);
		brI = [iz[0] + (cin[0] - iz[0]) * k, iz[1] + (cin[1] - iz[1]) * k, iz[2] + (cin[2] - iz[2]) * k];
	} else {
		w.fill(0);
		if (baila) { brI = pt(tor, ...brI); brD = pt(tor, ...brD!); }
		else { brI = pt(tor, ...brI); brD = pt(tor, ...brD!); }
	}
	for (const [s, m, q, t, c] of [[-1, H.brazoI, H.manoI, brI, codI], [1, H.brazoD, H.manoD, brD!, codD]] as const) {
		const a = hombro(s), [k, e] = doblez(a, t, LARGO.brazo, LARGO.antebrazo + 0.03, c);
		por(raiz, hueso(a[0], a[1], a[2], k[0], k[1], k[2], 0, 0, 1), b(m));
		// El dorso de la mano mira hacia afuera al sostener el arma.
		por(raiz, hueso(k[0], k[1], k[2], e[0], e[1], e[2], s * 0.35, 1, 0.3), b(q));
	}
}
export const huesosNuevos = () => new Float32Array(HUESOS * 16);

/** Tus propias manos y arma, en coordenadas de la vista. */
export interface Manos {
	arma: TipoArma;
	/** 0 de cadera, 1 apuntando. */
	mira: number;
	/** 1 guardada, 0 lista. */
	saca: number;
	recarga: number;
	/** Empujón: atrás y arriba, ya suavizados. */
	atras: number; sube: number;
	/** Retraso de la mano frente a la mirada. */
	rezaX: number; rezaY: number;
	fase: number; corre: number;
	/** Golpe al caer y ladeo al barrerse. */
	cae: number; barre: number;
	t: number;
}
export function posarManos(m: Manos, arma: Float32Array, carga: Float32Array, izq: Float32Array, der: Float32Array) {
	const p = PUNTOS[m.arma], k = 1 - m.mira, dc = m.mira;
	const bx = Math.sin(m.fase) * 0.011 * m.corre * (k + 0.12), by = -Math.abs(Math.cos(m.fase)) * 0.013 * m.corre * (k + 0.12), re = Math.sin(m.t * 1.7) * 0.0025 * (k + 0.1);
	const base: V = m.arma === 'bazuca' ? [0.25, -0.235, -0.5] : m.arma === 'sniper' ? [0.18, -0.225, -0.52] : [0.175, -0.215, -0.52];
	const fin: V = m.arma === 'bazuca' ? [0.13, -0.17, -0.33] : [0, -p.mira[1], -0.3];
	let x = base[0] * k + fin[0] * dc + bx + m.rezaX * (k + 0.15), y = base[1] * k + fin[1] * dc + by + re + m.rezaY * (k + 0.15) - m.cae * 0.05, z = base[2] * k + fin[2] * dc + m.atras * (0.6 + 0.4 * k);
	let rx = m.sube * (0.35 + 0.65 * k) - m.rezaY * 1.2, ry = 0.055 * k + m.rezaX * 1.4, rz = -m.rezaX * 1.6 + 0.5 * m.barre * k;
	// Sacar: sube desde abajo.
	const s = m.saca * m.saca;
	y -= s * 0.42; rx -= s * 0.9; rz += s * 0.3;
	const q = m.recarga;
	let fuera = 0, golpe = 0;
	if (q > 0) {
		const v = Math.sin(topar(q * 1.08, 0, 1) * Math.PI), e = suave(topar(v * 1.9, 0, 1));
		y -= 0.055 * e; x -= 0.045 * e; rx += (m.arma === 'bazuca' ? -0.22 : 0.3) * e; rz += (m.arma === 'bazuca' ? 0.12 : -0.42) * e; ry += 0.22 * e;
		// La mano sale con el cargador vacío, vuelve con el nuevo y da el golpe.
		fuera = q < 0.18 ? 0 : q < 0.36 ? suave((q - 0.18) / 0.18) : q < 0.66 ? 1 - suave((q - 0.42) / 0.24) : 0;
		golpe = Math.exp(-(((q - 0.67) / 0.035) ** 2)) + Math.exp(-(((q - 0.87) / 0.03) ** 2)) * 0.7;
		y += golpe * 0.014; rx += golpe * 0.05;
	}
	giroXYZ(x, y, z, rx, ry, rz, arma);
	const c = p.cargador;
	const atras = m.arma === 'bazuca';
	// Cargador en su sitio, o en la mano.
	giroXYZ(c[0], c[1] - (atras ? 0 : fuera * 0.3), c[2] + (atras ? fuera * 0.42 : fuera * 0.09), atras ? 0 : fuera * 0.5, 0, 0, tmp);
	por(arma, tmp, carga);
	const enCarga = q > 0.08 && q < 0.72 ? suave((q - 0.08) / 0.1) * (1 - suave((q - 0.66) / 0.08)) : 0, cerrojo = m.arma === 'sniper' && q > 0.72 && q < 0.96;
	const g1 = pt(arma, ...p.izq), g2 = atras ? pt(carga, 0, -0.06, 0.1) : pt(carga, 0, -0.1, 0), t: V = [g1[0] + (g2[0] - g1[0]) * enCarga, g1[1] + (g2[1] - g1[1]) * enCarga, g1[2] + (g2[2] - g1[2]) * enCarga];
	const d = pt(arma, ...p.der);
	if (cerrojo) { d[0] += 0.05; d[1] += 0.11; d[2] += 0.02 + Math.sin(((q - 0.72) / 0.24) * Math.PI) * 0.07; }
	const dir = [arma[8], arma[9], arma[10]];
	brazo(t, [-0.21 - 0.05 * dc, -0.46, -0.02], dir, izq, -1);
	brazo(d, [0.3 - 0.05 * dc, -0.44, 0.06], dir, der, 1);
}
/** Antebrazo que llega a la mano `t` desde un codo que casi no se ve. */
function brazo(t: V, codo: V, dir: number[], r: Float32Array, s: number) {
	let x = codo[0] - t[0], y = codo[1] - t[1], z = codo[2] - t[2];
	const l = Math.hypot(x, y, z), L = LARGO.antebrazo + 0.03;
	x *= L / l; y *= L / l; z *= L / l;
	hueso(t[0] + x, t[1] + y, t[2] + z, t[0], t[1], t[2], s * 0.4 + dir[0], 0.75 + dir[1], 0.4 + dir[2] * 0.2, r);
	escala(r, 0.86, 1, 0.86);
}
