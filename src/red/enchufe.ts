// El WebSocket de verdad, con la forma que pide Linea.
import { casaDe } from './cuenta';
import type { Conectar } from './linea';

export const enchufar = (url: string): Conectar => (o) => {
	const s = new WebSocket(url);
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
	if (m === 'aqui') return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/partida`;
	return m.startsWith('wss://') ? m : ((import.meta as { env?: Record<string, string> }).env?.VITE_SERVIDOR ?? '');
}
