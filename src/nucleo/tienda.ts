// Lo que se vende: pinturas que no cambian nada de la pelea. Los precios, el saldo y quién compró qué viven
// en la cuenta NiniDev20 (ninidev20.dev/cuenta); aquí solo se sabe qué pintura es cada cosa.
import { DE_PAGA, PINTAS } from './galas';

export interface Articulo { /** No se cambia nunca: con él se guarda la compra. */ id: string; /** Número en `PINTAS`. Vale para todas las armas y todos los carros. */ pinta: number }
export const VITRINA: Articulo[] = ['tucan', 'casete', 'volcan', 'arrecife', 'arcade', 'boquete', 'neon', 'mango', 'dragon', 'aurora'].map((id, i) => ({ id, pinta: DE_PAGA + i }));
export const articulo = (id: unknown) => VITRINA.find((a) => a.id === id);
export const nombreArticulo = (a: Articulo) => PINTAS[a.pinta];
/** Si alguien puede llevar esa pintura: las que no se venden no preguntan. */
export const pagada = (n: number, mias: readonly string[]) => n < DE_PAGA || mias.includes(VITRINA[n - DE_PAGA]?.id);
export const dolares = (centavos: number) => '$' + (centavos / 100).toFixed(2);
/** Lo que valen unas monedas, al precio más caro al que se venden: nunca menos de lo que se pagó por ellas. */
export const valen = (monedas: number, paquetes: readonly { monedas: number; centavos: number }[]) => dolares(monedas * Math.max(0, ...paquetes.map((p) => p.centavos / p.monedas)));
