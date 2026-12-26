import type { DatosMapa } from '../mapa';
import type { Modo } from '../reglas';
import { casco } from './casco';
import { patio } from './patio';
import { selva } from './selva';

export const MAPAS: Record<string, () => DatosMapa> = { patio, casco, selva };
export const NOMBRE_MAPA: Record<string, string> = { patio: 'El Patio', casco: 'Casco Viejo', selva: 'La Quebrada' };
/** En qué mapas se juega cada modo. */
export const mapasDe = (_m: Modo): string[] => Object.keys(MAPAS);
