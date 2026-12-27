// Una cuenta NiniDev20 de mentira, para probar la tienda sin red y sin dinero: entrega la página ya compilada y contesta
// igual que `/cuenta/api` de ninidev20.dev. `bun pruebas/cuenta-falsa.ts` la abre en el puerto 8126.
import { existsSync, readFileSync } from 'node:fs';
import { CARNAVAL } from '../src/nucleo/pase';

export const paquetes = [{ id: '500', monedas: 500, centavos: 499 }, { id: '1000', monedas: 1000, centavos: 899 }, { id: '2500', monedas: 2500, centavos: 1999 }];
export const cosas = ['tucan', 'casete', 'volcan', 'arrecife', 'arcade', 'boquete', 'neon', 'mango', 'dragon', 'aurora'].map((id) => ({ id, precio: ['arcade', 'neon', 'dragon', 'aurora'].includes(id) ? 500 : 250 }));

interface Cuenta { cosas: { id: string; precio: number; cuando: number }[]; pagos: { monedas: number; quitadas: number; centavos: number; cuando: number }[]; /** Del pase: casillas y monedas ganadas. */ recogidos: string[]; premio: number }
export function abrir(puerto: number, arte: Record<string, string> = {}) {
	const cuentas = new Map<string, Cuenta>(), DIA = 86_400_000;
	const saldo = (c: Cuenta) => c.premio + c.pagos.reduce((s, p) => s + p.monedas - p.quitadas, 0) - c.cosas.reduce((s, x) => s + x.precio, 0);
	/** Qué día del pase es; `/dia?n=7` lo cambia, y 0 es sin pase. */
	let hoy = 0;
	const paseDe = (c?: Cuenta) => {
		if (!hoy) return null;
		const tiene = !!c?.cosas.some((x) => x.id === CARNAVAL.id), recogidos = c?.recogidos ?? [], fin = CARNAVAL.dias.length, desde = Date.now() - (hoy - 1) * DIA;
		const listos = !c ? [] : CARNAVAL.dias.flatMap((d, i) => (i >= hoy ? [] : [...(tiene ? [`p${i + 1}`] : []), ...(d[1] && (tiene || hoy <= fin) ? [`l${i + 1}`] : [])])).filter((k) => !recogidos.includes(k));
		return { ...CARNAVAL, hoy, desde, hasta: desde + fin * DIA, tiene, recogidos, listos };
	};
	const vista = (c?: Cuenta) => ({ moneda: ['chenchén', 'chenchenes'], cobra: 'Acme', abierta: true, paquetes, cosas, pase: paseDe(c), cuenta: c ? { saldo: saldo(c), cosas: c.cosas.map((x) => ({ ...x, devolverHasta: !x.precio || (x.id === CARNAVAL.id && c.recogidos.some((k) => k[0] === 'p')) ? 0 : x.cuando + 7 * DIA })), pagos: c.pagos } : null });
	const mal = (n: number, error: string) => Response.json({ error }, { status: n }), html = (h: string) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">${h}`, { headers: { 'content-type': 'text/html' } });
	return Bun.serve({
		port: puerto,
		async fetch(req) {
			const u = new URL(req.url), quien = /quien=(\w+)/.exec(req.headers.get('cookie') ?? '')?.[1] ?? '', c = cuentas.get(quien);
			if (u.pathname === '/pumzaka/') return html(readFileSync('dist/index.html', 'utf8').replace('<meta name="pumzaka:nini" content="">', '<meta name="pumzaka:nini" content="si">'));
			if (u.pathname === '/cuenta') { const n = crypto.randomUUID().slice(0, 8); cuentas.set(n, { cosas: [], pagos: [], recogidos: [], premio: 0 }); return new Response(null, { status: 302, headers: { location: `/${u.searchParams.get('volver')}/?tienda#prueba`, 'set-cookie': `quien=${n}; Path=/` } }); }
			if (u.pathname === '/dia') { hoy = Number(u.searchParams.get('n')); return new Response('ok'); }
			// La página de quien cobra: pagar abona, y volver sin pagar no.
			if (u.pathname === '/pago') return html(`<a href="/pagado?p=${encodeURIComponent(u.searchParams.get('p') ?? '')}">Hacer como que pago</a> <a href="/pumzaka/?tienda#prueba">Cancelar</a>`);
			if (u.pathname === '/pagado' && c) { const p = paquetes.find((x) => x.id === u.searchParams.get('p'))!; setTimeout(() => c.pagos.unshift({ monedas: p.monedas, quitadas: 0, centavos: p.centavos, cuando: Date.now() }), 1200); return new Response(null, { status: 302, headers: { location: '/pumzaka/?monedas#prueba' } }); }
			if (!u.pathname.startsWith('/cuenta/api/')) return new Response(null, { status: 404 });
			const que = u.pathname.slice(12), d = req.method === 'POST' ? ((await req.json()) as { paquete?: string; cosa?: string; precio?: number }) : {};
			if (que === 'monedero') return Response.json(vista(c));
			if (que === 'arte') return Response.json(arte.libre ? { libre: arte.libre } : {});
			if (!c) return mal(401, 'Entra primero en tu cuenta.');
			if (que === 'arte-mio') return Response.json(Object.fromEntries(c.cosas.filter((x) => arte[x.id]).map((x) => [x.id, arte[x.id]])));
			if (que === 'pagar') return Response.json({ url: `/pago?p=${d.paquete}` });
			const q = cosas.find((x) => x.id === d.cosa) ?? (hoy && d.cosa === CARNAVAL.id ? CARNAVAL : undefined);
			if (que === 'canjear') {
				if (!q || d.precio !== q.precio) return mal(409, 'El precio cambió.');
				if (saldo(c) < q.precio) return mal(402, `Te faltan ${q.precio - saldo(c)} chenchenes.`);
				c.cosas.unshift({ id: q.id, precio: q.precio, cuando: Date.now() });
			} else if (que === 'recoger') {
				for (const k of paseDe(c)?.listos ?? []) { const x = CARNAVAL.dias[+k.slice(1) - 1][k[0] === 'p' ? 0 : 1]!; c.recogidos.push(k); if (typeof x === 'number') c.premio += x; else c.cosas.unshift({ id: x, precio: 0, cuando: Date.now() }); }
			} else if (que === 'devolver') c.cosas = c.cosas.filter((x) => x.id !== d.cosa);
			return Response.json(vista(c));
		}
	});
}
if (import.meta.main) {
	const de = process.argv[2], arte = de ? Object.fromEntries(['libre', ...cosas.map((c) => c.id)].filter((id) => existsSync(`${de}/${id}.txt`)).map((id) => [id, readFileSync(`${de}/${id}.txt`, 'utf8')])) : {};
	console.log(`Cuenta de mentira en http://localhost:${abrir(Number(process.env.PUERTO ?? 8126), arte).port}/pumzaka/`);
}
