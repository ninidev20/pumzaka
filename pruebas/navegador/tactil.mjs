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

/** Zombis: la horda, comprar en un puesto, quedar tumbado y el jefe. */
async function zombis(p, f, foto, w, tactil) {
	await f.evaluate(() => { const j = window.pumzaka; clearInterval(window.__inmortal); if (j.pantalla !== 'menu') j.salir(); j.ajustes.mapa = 'casco'; j.ajustes.modo = 'zombis'; j.ajustes.compas = 1; });
	await p.waitForTimeout(300);
	await f.click('.cual'); await p.waitForTimeout(400); await foto(`zombis-escoger-${w}`);
	await f.evaluate(() => {
		const j = window.pumzaka; j.jugar();
		window.__planta = (que) => { clearInterval(window.__p); window.__p = setInterval(() => { const y = j.yo, z = j.p; if (!y) return;
			if (que === 'puesto') { const s = z.mundo.datos.lugares.puestos.find((q) => q.vende === 'rifle'); Object.assign(y, { x: s.x, y: s.y, z: s.z, vx: 0, vz: 0, vida: 100, protegido: 1, vivo: true, derribo: 0 }); }
			if (que === 'tumbado') { y.vida = 1; y.derribo = 17; y.seguros = 0; y.ayuda = 0.55; for (const q of z.jugadores) if (!q.zombi && q !== y) { q.vida = 100; q.protegido = 1; } }
			if (que === 'jefe') { y.derribo = 0; y.vida = 100; y.protegido = 1; } }, 8); };
		window.__planta('puesto'); j.yo.puntos = 5000;
	});
	await p.waitForTimeout(900);
	await foto(`zombis-puesto-${w}`);
	const negro = await f.evaluate(() => { const c = document.querySelector('canvas'), q = document.createElement('canvas'); q.width = q.height = 64; const x = q.getContext('2d'); return new Promise((r) => requestAnimationFrame(() => { x.drawImage(c, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 60) n++; r(n / 4096); })); });
	prueba('ninguna textura sale en negro', negro < 0.12, `${(negro * 100).toFixed(0)} %`);
	if (tactil) {
		prueba('sale el botón de comprar', await f.locator('.compra').count() === 1);
		const cajas = await f.evaluate(() => [...document.querySelectorAll('.zona button, .zona .quieta, .marcador, .hud .vida, .hud .puntos')].filter((q) => q.offsetParent !== null || getComputedStyle(q).position === 'fixed').map((q) => { const r = q.getBoundingClientRect(); return { n: q.getAttribute('aria-label') || q.className, a: r.left, b: r.top, c: r.right, d: r.bottom }; }));
		const choques = []; for (const [i, q] of cajas.entries()) { if (q.a < -1 || q.c > w + 1) choques.push(q.n + ' se sale'); for (const o of cajas.slice(i + 1)) if (Math.min(q.c, o.c) - Math.max(q.a, o.a) > 6 && Math.min(q.d, o.d) - Math.max(q.b, o.b) > 6) choques.push(`${q.n} con ${o.n}`); }
		prueba('ningún botón se monta sobre otro', choques.length === 0, choques.join(', '));
		await f.tap('.compra'); await p.waitForTimeout(200);
	} else { await p.keyboard.press('KeyF', { delay: 200 }); }
	await f.waitForFunction(() => window.pumzaka.yo.armas.includes('rifle'), null, { timeout: 5000 }).catch(() => {});
	prueba('se compra el rifle', await f.evaluate(() => window.pumzaka.yo.armas.includes('rifle')));
	await f.evaluate(() => { const j = window.pumzaka, h = j.p.horda; window.__planta('jefe'); h.oleada = 4; h.porSalir = 0; h.descanso = 0.1; for (const q of j.p.jugadores) if (q.zombi) q.vivo = false; });
	await f.waitForFunction(() => window.pumzaka.p.jugadores.some((q) => q.zombi === 4 && q.vivo && q.saca <= 0), null, { timeout: 60000 });
	await f.evaluate(() => { const j = window.pumzaka, y = j.yo, z = j.p.jugadores.find((q) => q.zombi === 4); Object.assign(y, { x: 1.8, y: 0, z: 18 }); Object.assign(z, { x: 2, y: 0, z: 12.8, golpea: 0 }); j.controles.giro = 0; j.controles.alza = 0; });
	await p.waitForTimeout(350); await foto(`zombis-jefe-${w}`);
	await f.evaluate(() => window.__planta('tumbado')); await p.waitForTimeout(500); await foto(`zombis-tumbado-${w}`);
	await f.evaluate(() => { const j = window.pumzaka; clearInterval(window.__p); for (const q of j.p.jugadores) if (!q.zombi) { q.seguros = 0; q.derribo = 0.01; q.ayuda = 0; q.vida = 1; } });
	await f.waitForFunction(() => window.pumzaka.pantalla === 'fin', null, { timeout: 20000 });
	await p.waitForTimeout(2200); await foto(`zombis-fin-${w}`);
	prueba('la partida de zombis termina', true);
}

/** El armario: cada hoja se abre, cabe en la pantalla, no corta palabras y cambia lo que llevas. */
async function armario(p, f, foto, w) {
	await f.evaluate(() => { const j = window.pumzaka; if (j.pantalla !== 'menu') j.salir(); });
	await p.waitForTimeout(300); await foto(`menu-${w}`);
	const juntos = await f.evaluate(() => { const l = [...document.querySelectorAll('.quien button, .mando button:not([role=radio])')].map((q) => [q.textContent.trim(), q.getBoundingClientRect()]); return l.flatMap(([n, a], i) => l.slice(i + 1).filter(([, b]) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > -3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > -3).map(([o]) => `${n} con ${o}`)); });
	prueba('los botones del menú no se tocan', juntos.length === 0, juntos.join(', '));
	await f.click('.ropa'); await p.waitForTimeout(500);
	const malos = [];
	for (const [hoja, boton] of [['Quién', ''], ['Armas', 'Atardecer'], ['Baile', 'La Lancha'], ['Efecto', 'Pixelazo'], ['Espray', 'Rana dorada']]) {
		await f.click(`.hojas button:text-is("${hoja}")`);
		await f.click(boton ? `.dentro button:has-text("${boton}")` : '.dentro .cuatro button:nth-child(4)');
		await p.waitForTimeout(700); await foto(`armario-${hoja.normalize('NFD').replace(/[^A-Za-z]/g, '').toLowerCase()}-${w}`);
		malos.push(...await f.evaluate((n) => [...document.querySelectorAll('.armario button, .armario p, .armario footer span, .dentro')].filter((q) => { const r = q.getBoundingClientRect(); return q.scrollWidth > q.clientWidth + 1 || r.left < -1 || r.right > innerWidth + 1; }).map((q) => `${n}: ${q.textContent.trim().slice(0, 20) || q.className}`), hoja));
	}
	prueba('el armario cabe y no corta palabras', malos.length === 0, malos.join(', '));
	prueba('queda puesto lo que escoges', await f.evaluate(() => { const a = window.pumzaka.ajustes; return a.aspecto % 4 === 3 && a.gala[0] === 6 && a.gala[6] === 2 && a.gala[7] === 4 && a.gala[8] === 1; }));
	const r = await f.locator('.armario footer .boton').boundingBox(); prueba('el botón Listo se ve', !!r && r.y >= 0 && r.y + r.height <= p.viewportSize().height + 1);
	await f.click('.armario footer .boton');
	prueba('el armario se cierra', await f.locator('.armario').count() === 0);
}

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
	await p.waitForTimeout(500);
	// Si caminando se cayó al agua, dispara al volver: se espera el tiro, no un rato fijo.
	const vivo3 = (await est()).vivo;
	await f.waitForFunction((n) => { const y = window.pumzaka.yoP(); return y.vivo && y.balas[y.arma] < n; }, a2.balas, { timeout: 6000 }).catch(() => {});
	const a3 = await est();
	prueba('dispara con tres dedos puestos', a3.disparar && a3.balas !== a2.balas && a3.mz > 0.8, `balas ${a2.balas} → ${a3.balas}${vivo3 ? '' : ', tras volver a aparecer'}, dedo ${a3.disparar}`);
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
	await pon(5, armas.x + 10, armas.y + 10 - oy); await p.waitForTimeout(30); await quita(5); await f.waitForFunction(() => window.pumzaka.yoP().arma === 1, null, { timeout: 2000 }).catch(() => {});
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
	if (nombre === 'parado' || nombre === 'acostado') { await zombis(p, f, foto, w, true); await armario(p, f, foto, w); }
	await c.close();
}

// Las medidas más chicas, un celular alto y una computadora: que nada se monte encima de nada.
for (const [w, h, tactil] of [[320, 568, true], [390, 844, true], [1280, 720, false]]) {
	const c = await b.newContext(tactil ? { viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA } : { viewport: { width: w, height: h } }), p = await c.newPage(), errores = [];
	p.on('pageerror', (e) => errores.push(e.message));
	await p.goto('http://localhost:8123/#prueba');
	await p.waitForFunction(() => window.pumzaka?.pantalla === 'menu');
	console.log(`\nzombis ${w}×${h}`);
	const foto = async (n) => { if (process.env.FOTOS_EN_REGISTRO) console.log(`FOTO ${n} ${(await p.screenshot({ type: 'jpeg', quality: 45, scale: 'css' })).toString('base64')}`); };
	await zombis(p, p, foto, w, tactil);
	await armario(p, p, foto, w);
	prueba('sin errores', errores.length === 0, errores.slice(0, 3).join(' | '));
	await c.close();
}
await b.close();
s.close();
assert.equal(malas, 0, `${malas} pruebas malas`);
