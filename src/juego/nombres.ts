import { BAILES, BOCINAS, EFECTOS, ESPRAIS, mudas, PINTAS } from '../nucleo/galas';
import type { Cosa } from '../nucleo/progreso';
import { ASPECTOS, PERSONAJES } from './aspectos';

/** Cómo se llama un premio, dicho para alguien que lo acaba de ganar. */
export function nombreDe(c: Cosa): string {
	if (c.tipo === 'gente') { const q = ASPECTOS[c.n].cabeza; return `${PERSONAJES[q].nombre}, muda ${mudas(q).indexOf(c.n) + 1}`; }
	return { pinta: 'Pintura ' + PINTAS[c.n], baile: 'Baile ' + BAILES[c.n], efecto: 'Efecto ' + EFECTOS[c.n], espray: 'Espray ' + ESPRAIS[c.n], carro: `Carro ${PINTAS[c.n]}`, bocina: 'Bocina ' + BOCINAS[c.n] }[c.tipo];
}
