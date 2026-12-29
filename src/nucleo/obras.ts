// Lo que la gente pone en el campo contra los zombis: barricadas, torretas y trampas. La gente y las balas
// pasan de largo (así nadie encierra a nadie y el navegador no tiene que adelantar choques); los zombis no.
import { maestria } from './cartas';
import { CUERPO, DT } from './datos';
import { danar, jugador, type Jugador, type Partida } from './partida';
import { enPie, gente, puestoCerca, vidaDe } from './zombis';

export type ClaseObra = 'barricada' | 'torreta' | 'trampa';
export const CLASES_OBRA: ClaseObra[] = ['barricada', 'torreta', 'trampa'];
export const OBRAS: Record<ClaseObra, { nombre: string; precio: number; vida: number; /** Cuántas puede tener cada quien; la de más quita la más vieja. */ tope: number; que: string }> = {
	barricada: { nombre: 'Barricada', precio: 300, vida: 900, tope: 3, que: 'Los frena' },
	torreta: { nombre: 'Torreta', precio: 900, vida: 420, tope: 1, que: 'Dispara sola' },
	trampa: { nombre: 'Trampa', precio: 500, vida: 14, tope: 2, que: 'Les da corriente' }
};
/** Medio ancho y medio fondo de la barricada, y radio de las otras dos. */
export const MEDIDA = { ancho: 1.25, fondo: 0.22, torreta: 0.42, trampa: 1.15 };
export const TORRETA = { alcance: 17, cadencia: 0.33, boca: 1.05 };
const TRAMPA = { cada: 3.2, aturde: 0.9 };
/** Qué parte de la vida recupera por segundo con alguien al lado: poquito peleando, rápido en el descanso. A la
 * barricada que acaban de golpear no se le puede meter mano. */
export const ARREGLA = { cerca: 3.2, peleando: 0.05, descanso: 0.3 };

export interface Obra {
	id: number; clase: ClaseObra; de: number; x: number; y: number; z: number; giro: number;
	/** De 0 a 1. */
	vida: number;
	enfria: number;
	/** La torreta: a quién sigue y hacia dónde apunta. */
	blanco: number; mira: number;
}
/** A qué distancia de los pies queda lo que se pone. */
const PASO = 2.7;
const topeDe = (p: Partida, o: Obra) => OBRAS[o.clase].vida * maestria(jugador(p, o.de));

/** Dónde quedaría si se pone ya: un par de pasos adelante, en piso parejo y sin estorbos. */
export function sitioObra(p: Partida, j: Jugador, clase: ClaseObra): { x: number; y: number; z: number; giro: number; no: string } {
	const sx = -Math.sin(j.giro), sz = -Math.cos(j.giro), x = j.x + sx * PASO, z = j.z + sz * PASO, m = p.mundo, y = m.piso(x, j.y + 0.7, z), r = { x, y: Number.isFinite(y) ? y : j.y, z, giro: j.giro, no: '' };
	const lados = clase === 'barricada' ? [-0.95, 0, 0.95] : [0], radio = clase === 'trampa' ? 0.5 : 0.4;
	if (!(Math.abs(y - j.y) < 0.75) || !m.ve(j.x, j.y + 1, j.z, x, y + 0.7, z) || lados.some((l) => { const a = x + sz * l, b = z - sx * l; return Math.abs(m.piso(a, y + 0.5, b) - y) > 0.3 || m.ocupado(a, y + 0.32, b, radio, CUERPO.alto - 0.4); })) r.no = 'Ahí no cabe';
	else if (puestoCerca(p, r)) r.no = 'Muy cerca del puesto';
	else if (p.obras.some((o) => Math.abs(o.y - y) < 1.5 && Math.hypot(o.x - x, o.z - z) < 1.5) || m.datos.trampolines.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + 1)) r.no = 'Ya hay algo ahí';
	return r;
}
/** Por qué no la puede poner, o vacío si sí. */
export function noPone(p: Partida, j: Jugador, clase: ClaseObra): string {
	return j.puntos < OBRAS[clase].precio ? 'Te faltan puntos' : !j.suelo ? 'Pisa el suelo' : sitioObra(p, j, clase).no;
}
export function poner(p: Partida, j: Jugador, clase: ClaseObra) {
	const w = OBRAS[clase];
	if (noPone(p, j, clase)) { p.eventos.push({ tipo: 'vacio', id: j.id }); return; }
	const s = sitioObra(p, j, clase), mias = p.obras.filter((o) => o.de === j.id && o.clase === clase);
	if (mias.length >= w.tope) p.obras.splice(p.obras.indexOf(mias[0]), 1);
	j.puntos -= w.precio;
	const o: Obra = { id: p.sigue++, clase, de: j.id, x: s.x, y: s.y, z: s.z, giro: s.giro, vida: 1, enfria: 0.4, blanco: 0, mira: s.giro };
	p.obras.push(o);
	p.eventos.push({ tipo: 'obra', que: 'pone', id: j.id, n: o.id, clase, x: o.x, y: o.y, z: o.z, hx: 0, hy: 0, hz: 0 });
}
const avisa = (p: Partida, o: Obra, que: 'pega' | 'rompe' | 'tira', hx = 0, hy = 0, hz = 0) => p.eventos.push({ tipo: 'obra', que, id: o.de, n: o.id, clase: o.clase, x: o.x, y: o.y, z: o.z, hx, hy, hz });
export function danarObra(p: Partida, o: Obra, dano: number) {
	o.vida -= dano / topeDe(p, o);
	if (o.clase === 'barricada') o.enfria = 2;
	avisa(p, o, 'pega');
}

/** Qué tan lejos queda el borde de lo puesto, y por dónde. */
function borde(o: Obra, x: number, z: number): { d: number; nx: number; nz: number } {
	const dx = x - o.x, dz = z - o.z;
	if (o.clase !== 'barricada') { const l = Math.hypot(dx, dz) || 1; return { d: l - MEDIDA.torreta, nx: dx / l, nz: dz / l }; }
	const c = Math.cos(o.giro), s = Math.sin(o.giro), a = dx * c - dz * s, f = dx * s + dz * c;
	// De frente se choca con la tabla; por la punta se rodea.
	const ea = Math.abs(a) - MEDIDA.ancho, ef = Math.abs(f) - MEDIDA.fondo, porLado = ea > ef, sg = Math.sign(porLado ? a : f) || 1;
	return porLado ? { d: ea, nx: c * sg, nz: -s * sg } : { d: ef, nx: s * sg, nz: c * sg };
}
/** El zombi no atraviesa lo que está en pie. */
export function atajar(p: Partida, j: Jugador) {
	const r = CUERPO.radio * j.talla;
	for (const o of p.obras) {
		if (o.clase === 'trampa' || Math.abs(o.y - j.y) > 1.1 || Math.abs(o.x - j.x) > 3 || Math.abs(o.z - j.z) > 3) continue;
		const b = borde(o, j.x, j.z), f = r - b.d;
		if (f <= 0) continue;
		const q = Math.min(f, 0.25), x = j.x + b.nx * q, z = j.z + b.nz * q;
		if (!p.mundo.ocupado(x, j.y + 0.05, z, CUERPO.radio, 1)) { j.x = x; j.z = z; }
		const v = j.vx * b.nx + j.vz * b.nz;
		if (v < 0) { j.vx -= b.nx * v; j.vz -= b.nz * v; }
	}
}
/** Lo que tiene enfrente y le estorba para llegar adonde va (`wx`, `wz`). */
export function estorbo(p: Partida, j: Jugador, wx: number, wz: number): Obra | undefined {
	return p.obras.find((o) => { if (o.clase === 'trampa' || Math.abs(o.y - j.y) > 1.1) return false; const b = borde(o, j.x, j.z); return b.d < CUERPO.radio * j.talla + 0.3 && b.nx * wx + b.nz * wz < -0.25; });
}

export function obras(p: Partida) {
	const g = gente(p).filter(enPie), z = p.jugadores.filter((j) => j.zombi && j.vivo && j.saca <= 0), h = p.horda!, paz = h.descanso > 0;
	for (const o of p.obras) {
		o.enfria = Math.max(0, o.enfria - DT);
		if (o.vida < 1 && (o.clase !== 'barricada' || o.enfria <= 0) && g.some((j) => Math.abs(j.y - o.y) < 1.3 && Math.hypot(j.x - o.x, j.z - o.z) < ARREGLA.cerca)) o.vida = Math.min(1, o.vida + (paz ? ARREGLA.descanso : ARREGLA.peleando) * DT);
		const q = jugador(p, o.de);
		if (!q) { o.vida = 0; continue; }
		if (o.clase === 'torreta') {
			let b = z.find((j) => j.id === o.blanco);
			if ((p.t + o.id) % 12 === 0 || (b && !b.vivo)) {
				let d = TORRETA.alcance;
				b = undefined;
				for (const j of z) { const l = Math.hypot(j.x - o.x, j.y - o.y, j.z - o.z); if (j.vivo && l < d && p.mundo.ve(o.x, o.y + TORRETA.boca, o.z, j.x, j.y + 1.1 * j.talla, j.z)) { d = l; b = j; } }
				o.blanco = b?.id ?? 0;
			}
			if (!b?.vivo) continue;
			const g = Math.atan2(-(b.x - o.x), -(b.z - o.z)), dg = Math.atan2(Math.sin(g - o.mira), Math.cos(g - o.mira));
			o.mira += Math.max(-0.14, Math.min(0.14, dg));
			if (Math.abs(dg) > 0.2 || o.enfria > 0) continue;
			o.enfria = TORRETA.cadencia;
			o.vida -= 1 / topeDe(p, o);
			const y = b.y + 1.1 * b.talla;
			avisa(p, o, 'tira', b.x, y, b.z);
			danar(p, b, q, vidaDe(h.oleada) * 0.1 * maestria(q), 'torreta', false, b.x, y, b.z);
		} else if (o.clase === 'trampa' && o.enfria <= 0) {
			const l = z.filter((j) => j.vivo && Math.abs(j.y - o.y) < 0.8 && Math.hypot(j.x - o.x, j.z - o.z) < MEDIDA.trampa + 0.2);
			if (!l.length) continue;
			o.enfria = TRAMPA.cada;
			o.vida -= 1 / topeDe(p, o);
			avisa(p, o, 'tira', o.x, o.y, o.z);
			for (const j of l) { if (j.zombi !== 4) { j.saca = Math.max(j.saca, TRAMPA.aturde); j.golpea = 0; } danar(p, j, q, vidaDe(h.oleada) * 0.75 * maestria(q), 'trampa', false, j.x, j.y + 0.8, j.z); }
		}
	}
	for (const o of p.obras) if (o.vida <= 0) avisa(p, o, 'rompe');
	p.obras = p.obras.filter((o) => o.vida > 0);
}
