// El cielo del atardecer en el Canal: la misma fórmula ilumina el horneado y pinta el fondo.
export const SOL: [number, number, number] = [3.4, 2.3, 1.35];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const paso = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function cielo(x: number, y: number, z: number, sol: readonly number[]): [number, number, number] {
	const h = Math.max(0, y), l = Math.hypot(sol[0], sol[1], sol[2]), d = Math.max(0, (x * sol[0] + y * sol[1] + z * sol[2]) / l);
	const a = Math.sqrt(h), r: [number, number, number] = [0, 0, 0];
	for (let i = 0; i < 3; i++) {
		const bajo = mix(FRIO[i], CALIDO[i], paso(0.1, 1, d * 0.7 + 0.3 * (1 - h)));
		r[i] = mix(bajo, ALTO[i], paso(0.05, 0.85, a)) + BRILLO[i] * Math.pow(d, 9) * 0.55;
	}
	return r;
}
const FRIO = [0.62, 0.6, 0.98], CALIDO = [1.55, 0.72, 0.38], ALTO = [0.13, 0.38, 0.95], BRILLO = [1.3, 0.75, 0.35];
export const CIELO_GLSL = `
vec3 cielo(vec3 d, vec3 s){
	float h=max(d.y,0.),k=max(dot(d,s),0.);
	vec3 bajo=mix(vec3(.62,.6,.98),vec3(1.55,.72,.38),smoothstep(.1,1.,k*.7+.3*(1.-h)));
	return mix(bajo,vec3(.13,.38,.95),smoothstep(.05,.85,sqrt(h)))+vec3(1.3,.75,.35)*pow(k,9.)*.55;
}`;
/** Tope de luz que cabe en el mapa horneado. */
export const TOPE_LUZ = 5;
