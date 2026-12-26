import type { DatosMapa } from '../mapa';
import { patio } from './patio';

export const MAPAS: Record<string, () => DatosMapa> = { patio };
