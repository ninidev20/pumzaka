// El servidor de Pumzaka: `bun servidor/index.ts`. Manda las partidas por WebSocket y, si existe dist/,
// también entrega la página, así una sola máquina basta para jugar.
import { existsSync, readFileSync } from 'node:fs';
import { appendFile } from 'node:fs/promises';
import { TICS } from '../src/nucleo/datos';
import { horarioDe } from '../src/nucleo/ligas';
import { Api } from './api';
import { Casa, type Visita } from './casa';
import { Cuentas } from './cuentas';
import { CobroEnsayo, Tienda } from './tienda';

const PUERTO = Number(process.env.PUERTO ?? 8787), POR_IP = Number(process.env.POR_IP ?? 12), PERMITE = (process.env.ORIGENES ?? '').split(',').filter(Boolean), REPORTES = process.env.REPORTES ?? '';
/** Solo si hay un proxy propio delante, para saber de qué dirección viene cada quien. */
const DETRAS = process.env.DETRAS_DE_PROXY === '1';
/** Archivo donde viven las cuentas. Sin él se juega sin cuentas. */
const cuentas = process.env.CUENTAS ? new Cuentas(process.env.CUENTAS, undefined, Date.parse(process.env.TEMPORADA_DESDE ?? '') || 0) : null, apunta = (que: string, d: object) => { const l = JSON.stringify({ que, cuando: new Date().toISOString(), ...d }); if (REPORTES) void appendFile(REPORTES, l + '\n').catch((e) => console.error('No se guardó el reporte', e)); else console.log(l); };
/** Quién cobra. Sin esto la tienda está cerrada; `ensayo` hace todo el camino sin mover dinero y regala lo que se «compra». */
const ensayo = cuentas && process.env.COBRO === 'ensayo' ? new CobroEnsayo(() => process.env.BASE ?? `http://localhost:${PUERTO}`) : null, tienda = cuentas && ensayo && new Tienda(cuentas.db, ensayo, undefined, apunta), api = cuentas && new Api(cuentas, PERMITE, undefined, tienda);
if (ensayo) console.log('Tienda de ensayo: no cobra nada. No la uses con gente.');
export const casa = new Casa({ salas: Number(process.env.SALAS ?? 40) }, undefined, apunta, cuentas);
casa.calentar();
if (cuentas) { cuentas.horario = horarioDe(process.env.LIGAS_HORARIO ?? ''); cuentas.donde = (c) => casa.donde(c); setInterval(() => { cuentas.limpiar(); tienda?.limpiar(); }, 600_000); }
const pagina = existsSync('dist/index.html') ? readFileSync('dist/index.html', 'utf8').replace('<meta name="pumzaka:servidor" content="">', `<meta name="pumzaka:servidor" content="aqui">${cuentas ? '<meta name="pumzaka:cuentas" content="si">' : ''}`) : '';
const comprimida = pagina ? Bun.gzipSync(new TextEncoder().encode(pagina), { level: 9 }) : null;
const CABEZAS = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'SAMEORIGIN' };

/** Lo que manda quien cobra. Si algo falla de este lado se contesta mal, para que lo vuelva a mandar. */
async function aviso(req: Request, t: Tienda) {
	try { const c = await req.text(); return new Response(null, { status: c.length < 65536 && (await t.aviso(req.headers, c)) ? 200 : 400 }); } catch (e) { console.error('Falló un aviso de cobro', e instanceof Error ? e.message : e); return new Response(null, { status: 500 }); }
}

interface Datos { ip: string; v: Visita | null }
const porIp = new Map<string, number>();
const medida = { tics: 0, ms: 0, peor: 0, tarde: 0 };

const servidor = Bun.serve<Datos>({
	port: PUERTO,
	fetch(req, s) {
		const u = new URL(req.url), ip = (DETRAS && req.headers.get('x-forwarded-for')?.split(',').pop()?.trim()) || s.requestIP(req)?.address || '?';
		if (tienda && u.pathname === '/cobro/aviso' && req.method === 'POST') return aviso(req, tienda);
		if (tienda && ensayo && u.pathname === '/cobro/ensayo') return ensayo.pagina(req, tienda);
		if (api && u.pathname.startsWith('/api/')) return api.atender(req, u.pathname.slice(5), ip);
		if (u.pathname === '/partida') {
			const origen = req.headers.get('origin');
			if (PERMITE.length && (!origen || !PERMITE.includes(origen))) return new Response('Origen no permitido', { status: 403 });
			if ((porIp.get(ip) ?? 0) >= POR_IP) return new Response('Demasiadas conexiones', { status: 429 });
			return s.upgrade(req, { data: { ip, v: null } }) ? undefined : new Response('Aquí se entra por WebSocket', { status: 426 });
		}
		if (u.pathname === '/salud') { const m = { ...medida }; return Response.json({ bien: true, ...casa.resumen(), msPorTic: m.tics ? Math.round((m.ms / m.tics) * 1000) / 1000 : 0, peorTic: Math.round(m.peor * 10) / 10, tarde: m.tarde }); }
		if (u.pathname === '/' && comprimida) return (req.headers.get('accept-encoding') ?? '').includes('gzip') ? new Response(comprimida, { headers: { ...CABEZAS, 'content-encoding': 'gzip', vary: 'accept-encoding' } }) : new Response(pagina, { headers: CABEZAS });
		return new Response('No hay nada aquí', { status: 404 });
	},
	websocket: {
		maxPayloadLength: 2048, idleTimeout: 20, backpressureLimit: 512 * 1024, closeOnBackpressureLimit: true, perMessageDeflate: false,
		open(ws) { porIp.set(ws.data.ip, (porIp.get(ws.data.ip) ?? 0) + 1); ws.data.v = casa.visita((d) => { ws.send(d); }, () => ws.close()); },
		message(ws, d) { ws.data.v?.llega(typeof d === 'string' ? d : new Uint8Array(d.buffer, d.byteOffset, d.byteLength)); },
		close(ws) { const n = (porIp.get(ws.data.ip) ?? 1) - 1; if (n > 0) porIp.set(ws.data.ip, n); else porIp.delete(ws.data.ip); ws.data.v?.seFue(); ws.data.v = null; }
	}
});

let antes = performance.now(), debe = 0;
setInterval(() => {
	const t = performance.now();
	debe += ((t - antes) / 1000) * TICS;
	antes = t;
	// Si la máquina se trabó, se perdona lo atrasado: es mejor un salto que una avalancha.
	if (debe > 15) { medida.tarde += Math.floor(debe - 1); debe = 1; }
	while (debe >= 1) { debe--; const a = performance.now(); casa.tic(); const d = performance.now() - a; medida.tics++; medida.ms += d; medida.peor = Math.max(medida.peor, d); }
}, 1000 / TICS / 2);
console.log(`Pumzaka escucha en el puerto ${servidor.port}${pagina ? ' y entrega la página' : ''}`);
/** Al apagar o actualizar: se guarda lo ganado, la gente sigue contra bots en su aparato y se cierra la base entera. */
let yendo = false;
for (const q of ['SIGTERM', 'SIGINT'] as const) process.on(q, () => {
	if (yendo) return;
	yendo = true; casa.cerrar();
	setTimeout(() => { void servidor.stop(true); cuentas?.cerrar(); process.exit(0); }, 400);
});
