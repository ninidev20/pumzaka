import type { DatosMapa } from '../mapa';
import type { Modo } from '../reglas';
import { casco } from './casco';
import { chatarra } from './chatarra';
import { patio } from './patio';
import { selva } from './selva';

export const MAPAS: Record<string, () => DatosMapa> = { patio, casco, selva, chatarra };
export const NOMBRE_MAPA: Record<string, string> = { patio: 'El Patio', casco: 'Casco Viejo', selva: 'La Quebrada', chatarra: 'La Chatarrera' };
/** En qué mapas se juega cada modo. */
export const mapasDe = (m: Modo): string[] => (m === 'choques' ? ['chatarra'] : ['patio', 'casco', 'selva']);
