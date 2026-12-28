// El WebSocket de verdad, con la forma que pide Linea.
import { casaDe } from './cuenta';
import type { Conectar, Rumbo } from './linea';

/** La dirección lleva el rumbo: en Cloudflare la puerta escoge la sala antes de abrir. El servidor propio no lo mira. */
export function conRumbo(url: string, r: Rumbo) {
	const q = new URLSearchParams();
	if (r.sala) q.set('sala', r.sala); else { q.set('modo', r.modo ?? 'todos'); if (r.crear) q.set('crear', '1'); else if (r.azar) q.set('azar', '1'); }
	return `${url}?${q}`;
}
export const enchufar = (url: string): Conectar => (o, r) => {
	const s = new WebSocket(conRumbo(url, r));
	s.binaryType = 'arraybuffer';
	s.onopen = () => o.abre();
	s.onmessage = (m) => o.llega(m.data as string | ArrayBuffer);
	s.onclose = () => o.cierra();
	return { enviar: (d) => { if (s.readyState === 1) s.send(d); }, cerrar: () => s.close() };
};
/** Dónde se atienden las cuentas, o vacío si este servidor no tiene. */
export function cuentas(): string {
	const s = servidor(), m = document.querySelector('meta[name="pumzaka:cuentas"]')?.getAttribute('content') === 'si';
	return s && (m || /^ws:\/\/(localhost|127\.0\.0\.1)/.test(s)) ? casaDe(s) : '';
}
/** Dónde está el servidor: el que trae la página, el de la compilación o uno en tu propia máquina para probar. */
export function servidor(): string {
	const m = document.querySelector('meta[name="pumzaka:servidor"]')?.getAttribute('content') ?? '', propio = new URLSearchParams(location.search).get('servidor') ?? '';
	if (/^ws:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/partida$/.test(propio)) return propio;
	if (m === 'aqui' || m.startsWith('/')) return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${m === 'aqui' ? '/partida' : m}`;
	return m.startsWith('wss://') ? m : ((import.meta as { env?: Record<string, string> }).env?.VITE_SERVIDOR ?? '');
}
