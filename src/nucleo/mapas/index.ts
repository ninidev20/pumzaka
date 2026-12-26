import type { DatosMapa } from '../mapa';
import type { Modo } from '../reglas';
import { patio } from './patio';

export const MAPAS: Record<string, () => DatosMapa> = { patio };
export const NOMBRE_MAPA: Record<string, string> = { patio: 'El Patio' };
/** En qué mapas se juega cada modo. */
export const mapasDe = (_m: Modo): string[] => Object.keys(MAPAS);
