// La misma fórmula ilumina el horneado y pinta el fondo. Cada mapa trae su aire: hora, color y neblina.
type V3 = [number, number, number];
export interface Aire {
	/** Horizonte lejos del sol, horizonte del lado del sol, arriba y resplandor. */
	frio: V3; calido: V3; alto: V3; brillo: V3;
	sol: V3;
	/** Nubes en sombra y con sol. */
	nube: V3; nubeSol: V3;
	/** Luz de relleno de personajes, de abajo y de arriba, y color del agua. */
	bajo: V3; arriba: V3; agua: V3;
	niebla: number;
}
export const AIRES: Record<string, Aire> = {
	isla: { frio: [0.5, 0.86, 1.22], calido: [1.2, 1.1, 0.86], alto: [0.06, 0.34, 1], brillo: [0.9, 0.78, 0.46], sol: [3.4, 3, 2.2], nube: [0.92, 1, 1.14], nubeSol: [1.95, 1.86, 1.66], bajo: [0.42, 0.4, 0.3], arriba: [0.52, 0.68, 0.9], agua: [0.02, 0.36, 0.42], niebla: 0.0028 },
	patio: { frio: [0.62, 0.6, 0.98], calido: [1.55, 0.72, 0.38], alto: [0.13, 0.38, 0.95], brillo: [1.3, 0.75, 0.35], sol: [3.4, 2.3, 1.35], nube: [0.78, 0.56, 0.72], nubeSol: [2.1, 1.25, 0.75], bajo: [0.4, 0.3, 0.27], arriba: [0.56, 0.62, 0.86], agua: [0.05, 0.2, 0.27], niebla: 0.003 },
	casco: { frio: [0.62, 0.92, 1.2], calido: [1.12, 1.06, 0.98], alto: [0.08, 0.34, 0.98], brillo: [0.7, 0.6, 0.42], sol: [3.3, 3, 2.45], nube: [0.92, 1, 1.14], nubeSol: [1.9, 1.86, 1.76], bajo: [0.44, 0.36, 0.3], arriba: [0.56, 0.68, 0.88], agua: [0.03, 0.3, 0.36], niebla: 0.0024 },
	selva: { frio: [0.5, 0.78, 0.7], calido: [1.3, 1.24, 0.74], alto: [0.2, 0.5, 0.66], brillo: [0.95, 0.85, 0.4], sol: [3.1, 2.8, 1.75], nube: [0.7, 0.86, 0.82], nubeSol: [1.6, 1.55, 1.12], bajo: [0.26, 0.34, 0.22], arriba: [0.5, 0.68, 0.62], agua: [0.05, 0.24, 0.16], niebla: 0.0105 },
	chatarra: { frio: [0.56, 0.74, 0.98], calido: [1.5, 0.98, 0.52], alto: [0.1, 0.36, 0.82], brillo: [1.25, 0.86, 0.42], sol: [3.5, 2.75, 1.75], nube: [0.88, 0.72, 0.7], nubeSol: [2.1, 1.6, 1.05], bajo: [0.46, 0.36, 0.26], arriba: [0.56, 0.62, 0.78], agua: [0.3, 0.24, 0.16], niebla: 0.0042 }
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const paso = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function cielo(x: number, y: number, z: number, sol: readonly number[], a: Aire): V3 {
	const h = Math.max(0, y), l = Math.hypot(sol[0], sol[1], sol[2]), d = Math.max(0, (x * sol[0] + y * sol[1] + z * sol[2]) / l);
	const r: V3 = [0, 0, 0];
	for (let i = 0; i < 3; i++) {
		const bajo = mix(a.frio[i], a.calido[i], paso(0.1, 1, d * 0.7 + 0.3 * (1 - h)));
		r[i] = mix(bajo, a.alto[i], paso(0.05, 0.85, Math.sqrt(h))) + a.brillo[i] * Math.pow(d, 9) * 0.55;
	}
	return r;
}
/** En el orden en que los lee el dibujo. */
export const aLista = (a: Aire) => new Float32Array([a.frio, a.calido, a.alto, a.brillo, a.sol, a.nube, a.nubeSol, a.bajo, a.arriba, a.agua].flat());
export const CIELO_GLSL = `
uniform vec3 uAire[10];uniform float uNiebla;
vec3 cielo(vec3 d, vec3 s){
	float h=max(d.y,0.),k=max(dot(d,s),0.);
	vec3 bajo=mix(uAire[0],uAire[1],smoothstep(.1,1.,k*.7+.3*(1.-h)));
	return mix(bajo,uAire[2],smoothstep(.05,.85,sqrt(h)))+uAire[3]*pow(k,9.)*.55;
}`;
/** Tope de luz que cabe en el mapa horneado. */
export const TOPE_LUZ = 5;
