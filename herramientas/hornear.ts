// Hornea la luz de los mapas: sol con borde suave, cielo y dos rebotes de color. Se corre a mano cuando
// cambia un mapa (`bun run hornear`) y deja src/arte/luz-<mapa>.webp. Así el celular no calcula nada.
import sharp from 'sharp';
import { ANCHO_LUZ, caras, mezcla, type Cara } from '../src/motor/caras';
import { AIRES, cielo, TOPE_LUZ } from '../src/motor/cielo';
import { Azar } from '../src/nucleo/azar';
import { Mundo, type Bloque } from '../src/nucleo/mapa';
import { MAPAS } from '../src/nucleo/mapas';
import { MATAS } from '../src/nucleo/mapas/isla';
import { ARBOLES } from '../src/nucleo/mapas/selva';

let AIRE = AIRES.patio;
const RAYOS = Number(process.env.RAYOS ?? 72), REBOTES = 2;
/** Las copas no chocan, pero sí dan sombra: elipses que dejan pasar algunos rayos. */
const COPAS: Record<string, number[][]> = { get isla() { return [...MATAS.arbol.map(([x, z]) => [x, 6.6, z, 3.2, 1.9]), ...MATAS.palma.map(([x, z]) => [x, 4.9, z, 2.4, 0.6])]; }, selva: ARBOLES.flatMap(([x, z]) => [[x, 10.4, z, 5, 2.4], [-x, 10.4, -z, 5, 2.4]]) };
const enCopa = (id: string, x: number, y: number, z: number, dx: number, dy: number, dz: number) => (COPAS[id] ?? []).some(([a, b, c, r, h]) => {
	const e = r / h, oy = (y - b) * e, vy = dy * e, ox = x - a, oz = z - c, A = dx * dx + vy * vy + dz * dz, B = ox * dx + oy * vy + oz * dz, C = ox * ox + oy * oy + oz * oz - r * r;
	return B < 0 && B * B > A * C;
});
/** Lo que rebota cada textura que ya trae su color. */
const PROPIO: Partial<Record<string, number[]>> = { adoquin: [0.36, 0.19, 0.13], teja: [0.48, 0.14, 0.06], pasto: [0.13, 0.3, 0.06], hoja: [0.05, 0.16, 0.05], arena: [0.6, 0.44, 0.22], piedra: [0.33, 0.33, 0.24], tronco: [0.2, 0.12, 0.07], rio: [0.05, 0.22, 0.2], penca: [0.42, 0.28, 0.12] };
const cuales = process.argv.slice(2);
for (const [id, crear] of Object.entries(MAPAS)) {
	if (cuales.length && !cuales.includes(id)) continue;
	AIRE = AIRES[id];
	const t0 = performance.now(), m = new Mundo(crear()), { caras: cs, alto } = caras(m);
	const l = Math.hypot(...m.datos.sol), S = m.datos.sol.map((v) => v / l), z = new Azar(5), N = ANCHO_LUZ * alto;
	const directa = new Float32Array(N * 3), suma = new Float32Array(N * 3);
	let previa = new Float32Array(N * 3);
	const porBloque = new Map<Bloque, Cara[]>();
	for (const c of cs) porBloque.set(c.b, [...(porBloque.get(c.b) ?? []), c]);
	const lineal = (t: number) => [16, 8, 0].map((s) => 0.62 * (((t >> s) & 255) / 255) ** 2.2);
	const color = new Map(cs.map((c) => [c, c.tex === 'asfalto' ? [0.13, 0.125, 0.13] : PROPIO[c.tex] ? PROPIO[c.tex]! : c.tex.startsWith('bus') ? [0.5, 0.12, 0.08] : lineal(c.b.tinte)]));
	const luzEn = (b: Bloque, x: number, y: number, w: number, nx: number, ny: number, nz: number, out: number[]) => {
		out[0] = out[1] = out[2] = 0;
		const c = porBloque.get(b)?.find((q) => q.n[0] * nx + q.n[1] * ny + q.n[2] * nz > 0.95);
		if (!c) return;
		const [o, u, , v] = c.p, f = (a: number[], L: number) => ((x - o[0]) * (a[0] - o[0]) + (y - o[1]) * (a[1] - o[1]) + (w - o[2]) * (a[2] - o[2])) / (L * L);
		const s = Math.max(0, Math.min(1, f(u, c.U))), t = Math.max(0, Math.min(1, f(v, c.V || 1)));
		const i = (c.ly + Math.round(t * (c.lh - 1))) * ANCHO_LUZ + c.lx + Math.round(s * (c.lw - 1)), k = color.get(c)!;
		for (let q = 0; q < 3; q++) out[q] = (directa[i * 3 + q] + previa[i * 3 + q]) * k[q];
	};
	const cada = (f: (c: Cara, i: number, x: number, y: number, w: number) => void) => {
		for (const c of cs) for (let b = 0; b < c.lh; b++) for (let a = 0; a < c.lw; a++) {
			// Un pelo hacia adentro: las orillas quedan justo en la esquina de otro bloque.
			const s = Math.max(0.03 / c.U, Math.min(1 - 0.03 / c.U, a / (c.lw - 1))), t = Math.max(0.03 / c.V, Math.min(1 - 0.03 / c.V, b / (c.lh - 1)));
			const p = mezcla(c.p, s, t);
			f(c, (c.ly + b) * ANCHO_LUZ + c.lx + a, p[0] + c.n[0] * 0.02, p[1] + c.n[1] * 0.02, p[2] + c.n[2] * 0.02);
		}
	};
	const metido = new Uint8Array(N);
	cada((c, i, x, y, w) => {
		for (const o of m.cerca(x, w, x, w)) if (o !== c.b && !o.rampa && o.mat !== 'invisible' && x > o.x0 && x < o.x1 && w > o.z0 && w < o.z1 && y > o.y0 && y < o.y1) metido[i] = 1;
		const k = c.n[0] * S[0] + c.n[1] * S[1] + c.n[2] * S[2];
		if (k <= 0 || metido[i]) return;
		let v = 0;
		const n = 12;
		for (let q = 0; q < n; q++) {
			const dx = S[0] + z.entre(-0.022, 0.022), dy = S[1] + z.entre(-0.022, 0.022), dz = S[2] + z.entre(-0.022, 0.022), g = Math.hypot(dx, dy, dz);
			if (!m.rayo(x, y, w, dx / g, dy / g, dz / g, 90)) v += enCopa(id, x + Math.sin(x * 5 + w * 3) * 0.5, y, w + Math.cos(w * 5 - x * 3) * 0.5, dx / g, dy / g, dz / g) ? 0.22 : 1;
		}
		for (let q = 0; q < 3; q++) directa[i * 3 + q] = (AIRE.sol[q] * k * v) / n;
	});
	const col = [0, 0, 0];
	for (let r = 0; r <= REBOTES; r++) {
		suma.fill(0);
		cada((c, i, x, y, w) => {
			if (metido[i]) return;
			const [nx, ny, nz] = c.n, ax = Math.abs(ny) < 0.9 ? 0 : 1, ay = ax ? 0 : 1;
			let tx = ay * nz, ty = -ax * nz, tz = ax * ny - ay * nx;
			const g = Math.hypot(tx, ty, tz);
			tx /= g; ty /= g; tz /= g;
			const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
			for (let q = 0; q < RAYOS; q++) {
				const u = (q + z.n()) / RAYOS, f = q * 2.399963 + z.n(), s = Math.sqrt(u), h = Math.sqrt(1 - u), a = Math.cos(f) * s, b = Math.sin(f) * s;
				const dx = tx * a + bx * b + nx * h, dy = ty * a + by * b + ny * h, dz = tz * a + bz * b + nz * h;
				const t = m.rayo(x, y, w, dx, dy, dz, 60);
				if (t) luzEn(t.b!, x + dx * t.d, y + dy * t.d, w + dz * t.d, t.nx, t.ny, t.nz, col);
				else { const k = cielo(dx, Math.abs(dy), dz, S, AIRE), e = dy < 0 ? 0.45 : 1.02; col[0] = k[0] * e; col[1] = k[1] * e; col[2] = k[2] * e; }
				for (let k = 0; k < 3; k++) suma[i * 3 + k] += col[k] / RAYOS;
			}
		});
		previa = suma.slice();
	}
	// Suaviza el grano dentro de cada cara, junta todo y rellena bordes y puntos metidos en otro bloque.
	const fin = new Float32Array(N * 3), ok = new Uint8Array(N);
	for (const c of cs) for (let b = 0; b < c.lh; b++) for (let a = 0; a < c.lw; a++) {
		const i = (c.ly + b) * ANCHO_LUZ + c.lx + a;
		if (metido[i]) continue;
		let n = 0;
		const s = [0, 0, 0];
		for (let q = -1; q <= 1; q++) for (let k = -1; k <= 1; k++) {
			const e = b + q, d = a + k;
			if (e < 0 || d < 0 || e >= c.lh || d >= c.lw) continue;
			const j = (c.ly + e) * ANCHO_LUZ + c.lx + d, w = (q ? 1 : 2) * (k ? 1 : 2);
			if (metido[j]) continue;
			n += w;
			for (let h = 0; h < 3; h++) s[h] += previa[j * 3 + h] * w;
		}
		ok[i] = 1;
		// En los mapas grandes, con la luz más gruesa, adentro de las casas queda siempre algo de claridad.
		for (let h = 0; h < 3; h++) { const v = directa[i * 3 + h] + s[h] / n; fin[i * 3 + h] = m.datos.luz ? Math.hypot(v, [0.25, 0.225, 0.21][h]) : v; }
	}
	for (const c of cs) for (let paso = 0; paso < 6; paso++) {
		const nuevos: number[] = [];
		for (let b = -1; b <= c.lh; b++) for (let a = -1; a <= c.lw; a++) {
			const i = (c.ly + b) * ANCHO_LUZ + c.lx + a;
			if (ok[i]) continue;
			let n = 0;
			const s = [0, 0, 0];
			for (let q = -1; q <= 1; q++) for (let k = -1; k <= 1; k++) {
				if (b + q < -1 || a + k < -1 || b + q > c.lh || a + k > c.lw) continue;
				const j = i + q * ANCHO_LUZ + k;
				if (ok[j] !== 1) continue;
				n++;
				for (let h = 0; h < 3; h++) s[h] += fin[j * 3 + h];
			}
			if (n) { nuevos.push(i); for (let h = 0; h < 3; h++) fin[i * 3 + h] = s[h] / n; }
		}
		if (!nuevos.length) break;
		for (const i of nuevos) ok[i] = 1;
	}
	const px = Buffer.alloc(N * 3);
	for (let i = 0; i < N * 3; i++) px[i] = Math.round(255 * Math.sqrt(Math.min(1, fin[i] / TOPE_LUZ)));
	const r = await sharp(px, { raw: { width: ANCHO_LUZ, height: alto, channels: 3 } }).webp({ quality: m.datos.luz ? 58 : 82, smartSubsample: true, effort: 6 }).toFile(`src/arte/luz-${id}.webp`);
	console.log(`${id}: ${cs.length} caras, ${ANCHO_LUZ}×${alto}, ${(r.size / 1024).toFixed(1)} KB, ${((performance.now() - t0) / 1000).toFixed(1)} s`);
}
