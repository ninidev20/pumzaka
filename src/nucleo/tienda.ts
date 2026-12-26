// Lo que se vende: pinturas que no cambian nada de la pelea. Aquí viven la lista, el precio y las reglas de compra;
// las usan igual el navegador para mostrarlas y el servidor para cobrarlas.
import { DE_PAGA, PINTAS } from './galas';

export interface Articulo { /** No se cambia nunca: con él se guarda la compra. */ id: string; /** Número en `PINTAS`. Vale para todas las armas y todos los carros. */ pinta: number; /** En centavos de dólar. */ centavos: number }
const IDS = ['tucan', 'casete', 'volcan', 'arrecife', 'arcade', 'boquete', 'neon', 'mango', 'dragon', 'aurora'];
/** Precios de ensayo, hasta que se decidan los de verdad. */
export const VITRINA: Articulo[] = IDS.map((id, i) => ({ id, pinta: DE_PAGA + i, centavos: [4, 6, 8, 9].includes(i) ? 299 : 199 }));
export const articulo = (id: unknown) => VITRINA.find((a) => a.id === id);
export const nombreArticulo = (a: Articulo) => PINTAS[a.pinta];
/** Si alguien puede llevar esa pintura: las que no se venden no preguntan. */
export const pagada = (n: number, mias: readonly string[]) => n < DE_PAGA || mias.includes(VITRINA[n - DE_PAGA]?.id);
/** Sin moneda inventada: siempre dólares. */
export const precio = (centavos: number) => '$' + (centavos / 100).toFixed(2);

/** Días para devolver algo sin dar explicaciones, y cuántas veces seguidas. */
export const DEVOLVER = { dias: 7, veces: 3, cada: 90 };
/** Lo más que una cuenta puede gastar en treinta días. */
export const TOPE_MES = 5000;
