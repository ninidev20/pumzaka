// Apodos que se pueden leer en voz alta. No pretende atraparlo todo: para lo que se cuele está el reporte.
const FEAS = ['puta', 'puto', 'verga', 'pinga', 'chucha', 'cueco', 'maricon', 'marica', 'pendej', 'mierda', 'cabron', 'culiao', 'culero', 'concha', 'polla', 'joder', 'zorra', 'perra', 'violad', 'violar', 'hitler', 'nazi', 'negrata', 'sudaca', 'mongol', 'retrasad', 'suicid', 'porno', 'pedofil', 'fuck', 'shit', 'bitch', 'cunt', 'nigg', 'faggot', 'whore', 'slut', 'rape', 'penis', 'vagina', 'dick', 'cock', 'porn'];
/** Palabras sanas que llevan una fea adentro. */
const SANAS = ['computa', 'reputa', 'disputa', 'diputa', 'imputa', 'amputa', 'conchagua', 'ampolla', 'repolla', 'mongolia', 'peacock', 'hancock', 'cocktail', 'cockpit', 'grape', 'drape', 'trapero', 'scrape', 'vergara', 'convergan', 'divergan', 'pingaso', 'emperra', 'zoraid', 'zoray'];
const LETRA: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', $: 's', '!': 'i' };

export function fea(n: string): boolean {
	let s = n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[0134578@$!]/g, (c) => LETRA[c]).replace(/[^a-zñ]/g, '');
	for (const b of SANAS) s = s.replaceAll(b, '_');
	const junta = s.replace(/(.)\1+/g, '$1');
	return FEAS.some((f) => s.includes(f) || junta.includes(f.replace(/(.)\1+/g, '$1')));
}
/** Apodo limpio, o uno de la casa si no sirve. `usados` evita dos iguales en la misma partida. */
export function apodo(crudo: unknown, usados: string[]): string {
	let n = typeof crudo === 'string' ? crudo.normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim() : '';
	if (!/\p{L}/u.test(n) || fea(n)) n = 'Invitado';
	if (!usados.includes(n)) return n;
	for (let i = 2; ; i++) { const s = ` ${i}`, q = n.slice(0, 14 - s.length) + s; if (!usados.includes(q)) return q; }
}
