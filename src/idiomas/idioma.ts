// El juego se escribe en español. Quien no lo habla lo ve traducido: esto mira lo que sale en pantalla y lo cambia
// con un diccionario, así ninguna pantalla sabe de idiomas y el español no carga ni un byte de más.
// En el diccionario `#` es cualquier número y `*` cualquier palabra, que también se traduce si se conoce.
export type Idioma = 'es' | 'en';
type Dicc = Record<string, string>;
const NUM = /\d+(?:[.,]\d+)?/g, escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Lo que llega después, con el arte. */
export const extra: Dicc = {};
export function traductor(d: Dicc) {
	// Los de más letras primero: «Sala *, solo con enlace» antes que «Sala *».
	const moldes = Object.entries(d).filter(([k]) => k.includes('*')).sort((a, b) => b[0].replaceAll('*', '').length - a[0].replaceAll('*', '').length).map(([k, v]) => ({ r: new RegExp('^' + k.split('*').map((q) => escapa(q).replaceAll('#', '(\\d+(?:[.,]\\d+)?)')).join('(.+?)') + '$'), k: k.replace(/[^#*]/g, ''), v }));
	const cache = new Map<string, string>(), punto = (n: string) => n.replace(',', '.');
	const uno = (s: string): string => {
		if (s.startsWith('· ')) return '· ' + decir(s.slice(2));
		if (Object.hasOwn(extra, s)) return extra[s];
		if (Object.hasOwn(d, s) && !/[#*]/.test(s)) return d[s];
		const n = s.match(NUM) ?? [];
		if (n.length) { const v = Object.hasOwn(d, s.replace(NUM, '#')) ? d[s.replace(NUM, '#')] : ''; if (v && !v.includes('*')) { let i = 0; return v.replace(/#/g, () => punto(n[i++])); } }
		for (const m of moldes) { const q = m.r.exec(s); if (!q) continue; const num: string[] = [], pal: string[] = []; [...m.k].forEach((c, i) => (c === '#' ? num : pal).push(q[i + 1])); return m.v.replace(/[#*]/g, (c) => (c === '#' ? punto(num.shift()!) : decir(pal.shift()!))); }
		return s.includes(' · ') ? s.split(' · ').map(decir).join(' · ') : s;
	};
	const decir = (s: string): string => {
		const t = s.trim(); if (!/\p{L}/u.test(t)) return s;
		let v = cache.get(t); if (v === undefined) { v = uno(t); if (cache.size > 3000) cache.clear(); cache.set(t, v); }
		return v === t ? s : s.replace(t, () => v);
	};
	return decir;
}

const ATRIBUTOS = ['aria-label', 'placeholder', 'title'];
/** Traduce la página y lo que vaya apareciendo. Lo marcado con `translate="no"` (nombres de gente) no se toca. */
export function traducir(raiz: Element, d: Dicc) {
	const decir = traductor(d), puesto = new WeakMap<Node, string>();
	const ajeno = (n: Node) => !!(n instanceof Element ? n : n.parentElement)?.closest('[translate=no], script, style');
	const texto = (n: Text) => { if (puesto.get(n) === n.data || ajeno(n)) return; const v = decir(n.data); puesto.set(n, v); if (v !== n.data) n.data = v; };
	const atributos = (e: Element) => { for (const a of ATRIBUTOS) { const s = e.getAttribute(a); if (!s) continue; const v = decir(s); if (v !== s) e.setAttribute(a, v); } };
	const todo = (n: Node) => { if (n instanceof Text) { texto(n); return; } if (!(n instanceof Element) || ajeno(n)) return; atributos(n); for (const h of [...n.childNodes]) todo(h); };
	todo(raiz);
	new MutationObserver((l) => { for (const m of l) { if (m.type === 'characterData') texto(m.target as Text); else if (m.type === 'attributes') { if (!ajeno(m.target)) atributos(m.target as Element); } else m.addedNodes.forEach(todo); } }).observe(raiz, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS });
	return decir;
}
/** El idioma del aparato, si no se ha escogido uno. */
export const idiomaDe = (escogido: string): Idioma => (escogido === 'es' || escogido === 'en' ? escogido : (navigator.languages?.[0] ?? navigator.language ?? 'es').toLowerCase().startsWith('es') ? 'es' : 'en');
/** Va al final de la página, después del código: quien juega en español ni la lee. */
export async function diccionario(): Promise<Dicc> { const e = document.getElementById('idioma:en'); return e ? (JSON.parse(e.textContent ?? '{}') as Dicc) : import.meta.env?.DEV ? (await import('./en.json')).default : {}; }
