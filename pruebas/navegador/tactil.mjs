// El juego en un Chrome de verdad con pantalla táctil: varios dedos a la vez, parado y acostado, solo y
// metido en un marco (así lo abre la app de Claude). Se corre en GitHub Actions con `node pruebas/navegador/tactil.mjs`.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { chromium } from 'playwright-core';

mkdirSync('fotos', { recursive: true });
const juego = readFileSync('dist/index.html'), marco = '<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0;height:300vh}header{height:56px;background:#333}iframe{border:0;width:100%;height:calc(100vh - 56px);display:block}</style><header></header><iframe id="f" src="/juego#prueba" sandbox="allow-scripts allow-same-origin allow-popups allow-forms"></iframe>';
const s = createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/marco') ? marco : juego); }).listen(8123);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const UA = 'Mozilla/5.0 (Linux; Android 14; SM-G990E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
let malas = 0;
const prueba = (n, ok, d = '') => { console.log(ok ? '✓' : '✗', n, d); if (!ok) malas++; };

for (const [nombre, w, h, ruta] of [['parado', 360, 780, '/'], ['acostado', 780, 360, '/'], ['en marco', 360, 780, '/marco'], ['dice que tiene mouse', 390, 844, '/']]) {
	const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA }), p = await c.newPage(), errores = [];
	if (nombre.startsWith('dice')) await p.addInitScript(() => { const m = window.matchMedia.bind(window); window.matchMedia = (q) => (q.includes('any-pointer: fine') ? { matches: true, addEventListener() {} } : m(q)); });
	p.on('pageerror', (e) => errores.push(e.message));
	p.on('console', (m) => m.type() === 'error' && !/fonts\.g|ERR_/.test(m.text()) && errores.push(m.text()));
	await p.goto('http://localhost:8123' + ruta + (ruta === '/' ? '#prueba' : ''));
	const f = ruta === '/' ? p.mainFrame() : await (await p.waitForSelector('#f')).contentFrame();
	const oy = ruta === '/' ? 0 : 56;
	await f.waitForFunction(() => window.pumzaka?.pantalla === 'menu');
	const J = (g) => f.evaluate(g), cdp = await c.newCDPSession(p);
	console.log(`\n${nombre} ${w}×${h}: abrió en ${Math.round(await J(() => window.pumzaka.medida.listo))} ms, aparato ${await J(() => window.pumzaka.aparato)}`);
	const foto = async (n) => { if (process.env.FOTOS_EN_REGISTRO) console.log(`FOTO ${n} ${(await p.screenshot({ type: 'jpeg', quality: 45, scale: 'css' })).toString('base64')}`); };
	if (nombre !== 'en marco') { await p.waitForTimeout(600); await foto(`menu-${w}`); await f.tap('.cual'); await p.waitForTimeout(400); await foto(`escoger-${w}`); await p.reload(); await f.waitForFunction(() => window.pumzaka?.pantalla === 'menu'); }
	await f.tap('#jugar');
	await f.waitForFunction(() => window.pumzaka.pantalla === 'jugando');
	await J(() => { const j = window.pumzaka; j.yoP = () => j.p.jugadores[0]; window.__inmortal = setInterval(() => { const y = j.yoP(); y.vida = 100; y.protegido = 1; for (const q of j.p.jugadores.slice(1)) { q.vivo = false; q.vuelve = 9; } }, 8); });
	await p.waitForTimeout(500);
	if (nombre.startsWith('dice')) { await f.tap('canvas'); await p.waitForTimeout(200); }
	prueba('salen los controles táctiles', await f.locator('.zona').count() === 1);
	const dedos = new Map(), manda = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...dedos].map(([id, [x, y]]) => ({ id, x, y: y + oy })) });
	const pon = async (id, x, y) => { dedos.set(id, [x, y]); await manda('touchStart'); }, mueve = async (id, x, y) => { dedos.set(id, [x, y]); await manda('touchMove'); }, quita = async (id) => { dedos.delete(id); await manda('touchEnd'); };
	const arrastra = async (id, x0, y0, x1, y1, n = 12) => { for (let i = 1; i <= n; i++) { await mueve(id, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n); await p.waitForTimeout(16); } };
	const caja = async (q) => { const k = await f.locator(q).boundingBox(); return [k.x + k.width / 2, k.y + k.height / 2 - oy]; };
	const est = () => J(() => { const j = window.pumzaka, y = j.yoP(), d = j.controles.dedo; return { x: y.x, z: y.z, giro: j.controles.giro, alza: j.controles.alza, balas: y.balas[y.arma], arma: y.arma, mx: d.mx, mz: d.mz, disparar: d.disparar, saltar: d.saltar, vivo: y.vivo, fps: j.medida.fps, sc: [scrollX, scrollY] }; });
	const H = oy ? h - oy : h;

	// Un dedo: caminar.
	const a0 = await est();
	await pon(1, w * 0.2, H * 0.75);
	await arrastra(1, w * 0.2, H * 0.75, w * 0.2, H * 0.75 - 60);
	const a1 = await est();
	prueba('la palanca empuja hacia adelante', a1.mz > 0.8, `mz ${a1.mz.toFixed(2)}`);
	// Segundo dedo: mirar mientras camina.
	const gx = w * 0.75, gy = H * 0.4;
	await pon(2, gx, gy);
	await arrastra(2, gx, gy, gx - 100, gy);
	const a2 = await est();
	const grados = ((a2.giro - a1.giro) * 180) / Math.PI;
	prueba('se mira con el otro dedo mientras se camina', Math.abs(grados) > 38 && Math.abs(grados) < 110 && a2.mz > 0.8, `100 px = ${grados.toFixed(0)}°, mz ${a2.mz.toFixed(2)}`);
	// Tercer dedo: disparar sin soltar los otros dos.
	const [fx, fy] = await caja('.dispara');
	await pon(3, fx, fy);
	await p.waitForTimeout(700);
	const a3 = await est();
	prueba('dispara con tres dedos puestos', a3.disparar && a3.balas !== a2.balas && a3.mz > 0.8, `balas ${a2.balas} → ${a3.balas}`);
	await arrastra(3, fx, fy, fx - 60, fy - 10);
	const a4 = await est();
	prueba('se apunta arrastrando el botón de disparar', Math.abs(a4.giro - a3.giro) > 0.05, `${(((a4.giro - a3.giro) * 180) / Math.PI).toFixed(0)}°`);
	await p.screenshot({ path: `fotos/tactil-${nombre.replaceAll(' ', '-')}.png` });
	// Copia chica en el registro, para verla sin bajar nada.
	if (process.env.FOTOS_EN_REGISTRO) console.log(`FOTO ${nombre.replaceAll(' ', '-')} ${(await p.screenshot({ type: 'jpeg', quality: 45, scale: 'css' })).toString('base64')}`);
	await quita(3); await quita(2); await quita(1);
	await p.waitForTimeout(80);
	const a5 = await est();
	prueba('al soltar todo se queda quieto', !a5.disparar && a5.mx === 0 && a5.mz === 0);
	// Si el aparato nos quita un dedo a medio arrastre, el siguiente toque funciona como si nada.
	await pon(9, w * 0.2, H * 0.7); await arrastra(9, w * 0.2, H * 0.7, w * 0.2, H * 0.6, 4);
	dedos.clear(); await manda('touchCancel'); await p.waitForTimeout(60);
	const b0 = await est();
	await pon(10, w * 0.2, H * 0.7); await arrastra(10, w * 0.2, H * 0.7, w * 0.3, H * 0.7, 6);
	const b1 = await est(); await quita(10);
	prueba('se recupera si le quitan un dedo', b0.mx === 0 && b0.mz === 0 && b1.mx > 0.8);
	prueba('cada toque queda reclamado para que la app no se lo lleve', await J(() => { const z = document.querySelector('.zona'), t = new Touch({ identifier: 99, target: z, clientX: innerWidth * 0.8, clientY: innerHeight * 0.3 }), hecho = (n) => !z.dispatchEvent(new TouchEvent(n, { bubbles: true, cancelable: true, changedTouches: [t] })); const r = hecho('touchstart') && hecho('touchmove'); hecho('touchend'); return r; }));
	// Tocar la parte de arriba de la palanca ya camina, sin arrastrar.
	const [px, py] = await caja('.quieta');
	await pon(11, px, py - 40); await p.waitForTimeout(60); const b2 = await est(); await quita(11);
	prueba('tocar arriba de la palanca camina', b2.mz > 0.6, `mz ${b2.mz.toFixed(2)}`);
	// Saltar y mirar con el mismo pulgar; toques rápidos.
	const [sx, sy] = await caja('.salta');
	await pon(4, sx, sy); await p.waitForTimeout(30); await quita(4);
	await p.waitForTimeout(60);
	const armas = await f.locator('.zona .armas button').nth(1).boundingBox();
	await pon(5, armas.x + 10, armas.y + 10 - oy); await p.waitForTimeout(30); await quita(5); await p.waitForTimeout(120);
	prueba('cambia de arma con un toque', (await est()).arma === 1);
	// Un gesto largo hacia abajo no debe mover la página ni cancelar el dedo.
	await pon(6, w * 0.2, H * 0.55); await arrastra(6, w * 0.2, H * 0.55, w * 0.2, H * 0.95, 20);
	const a6 = await est(), sp = await p.evaluate(() => scrollY);
	prueba('arrastrar hacia abajo no mueve la página', sp === 0 && a6.mz < -0.8, `página ${sp}, mz ${a6.mz.toFixed(2)}`);
	await quita(6);
	// Toque doble y toque sostenido.
	for (let i = 0; i < 2; i++) { await pon(7, w * 0.7, H * 0.3); await p.waitForTimeout(30); await quita(7); await p.waitForTimeout(60); }
	await pon(8, w * 0.7, H * 0.3); await p.waitForTimeout(900); await arrastra(8, w * 0.7, H * 0.3, w * 0.6, H * 0.3, 6); const a7 = await est(); await quita(8);
	prueba('tras sostener el dedo se sigue mirando', Math.abs(a7.giro - a6.giro) > 0.02);
	prueba('sigue en modo táctil', (await J(() => window.pumzaka.aparato)) === 'tactil' && (await f.locator('.zona').count()) === 1);
	prueba('sin errores', errores.length === 0, errores.slice(0, 3).join(' | '));
	console.log('cuadros por segundo sin tarjeta:', a7.fps);
	if (nombre === 'acostado') for (const m of ['casco', 'selva']) {
		await f.evaluate((id) => { const j = window.pumzaka; clearInterval(window.__inmortal); j.salir(); j.ajustes.mapa = id; j.ajustes.modo = 'equipos'; j.jugar(); }, m);
		await p.waitForTimeout(1600);
		prueba(`abre ${m}`, await J(() => window.pumzaka.pantalla === 'jugando' && window.pumzaka.p.mundo.datos.id) === m);
		await foto(m);
	}
	await c.close();
}
await b.close();
s.close();
assert.equal(malas, 0, `${malas} pruebas malas`);
