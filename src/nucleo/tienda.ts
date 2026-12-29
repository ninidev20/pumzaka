// Lo que se vende y lo que da el pase: nada cambia la pelea. Los precios, el saldo y quién compró qué viven
// en la cuenta NiniDev20 (ninidev20.dev/cuenta); aquí solo se sabe qué es cada cosa.
import { DE_PAGA, PINTAS } from './galas';
import type { Cosa, Tipo } from './progreso';

export interface Articulo { /** No se cambia nunca: con él se guarda la compra. */ id: string; /** Número en `PINTAS`. Vale para todas las armas y todos los carros. */ pinta: number }
export const VITRINA: Articulo[] = ['tucan', 'casete', 'volcan', 'arrecife', 'arcade', 'boquete', 'neon', 'mango', 'dragon', 'aurora'].map((id, i) => ({ id, pinta: DE_PAGA + i }));
export const articulo = (id: unknown) => VITRINA.find((a) => a.id === id);
export const nombreArticulo = (a: Articulo) => PINTAS[a.pinta];
/** Un premio del pase se llama por lo que es: `espray-8`. Lo que no exista en esta versión del juego es `null`. */
export function premioDe(id: unknown): Cosa | null { const q = /^(pinta|gente|espray|efecto|bocina|baile)-(\d+)$/.exec(String(id)); return q ? { tipo: q[1] as Tipo, n: +q[2] } : null; }
/** Si algo está entre lo comprado o recogido con la cuenta. Una pintura vale también para el carro. */
export function tuya(tipo: Tipo, n: number, mias: readonly string[]) { const t = tipo === 'carro' ? 'pinta' : tipo; return mias.includes(`${t}-${n}`) || (t === 'pinta' && n >= DE_PAGA && mias.includes(VITRINA[n - DE_PAGA]?.id)); }
export const dolares = (centavos: number) => '$' + (centavos / 100).toFixed(2);
/** Lo que cuesta juntar unas monedas: el paquete más chico que alcanza, o los que hagan falta del más grande. */
export const valen = (monedas: number, paquetes: readonly { monedas: number; centavos: number }[]) => {
	const l = [...paquetes].sort((a, b) => a.monedas - b.monedas), p = l.find((q) => q.monedas >= monedas), g = l.at(-1);
	return dolares(p ? p.centavos : g ? Math.ceil(monedas / g.monedas) * g.centavos : 0);
};
