// Lo publicado, tal como le llega a la gente: carga, se juega contra bots, zombis, y una sala propia en línea.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

mkdirSync('fotos', { recursive: true });
const URL_ = process.env.VIVO ?? 'https://ninidev20.dev/pumzaka/', b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let malas = 0;
const prueba = (n, ok, d = '') => { console.log(ok ? '✓' : '✗', n, d); if (!ok) malas++; };
for (const [n, w, h, tactil] of [['teléfono', 390, 844, true], ['computadora', 1280, 720, false]]) {
	console.log(`\n${n} ${w}×${h}`);
	const x = await b.newContext({ locale: 'es-PA', viewport: { width: w, height: h }, hasTouch: tactil, isMobile: tactil }), p = await x.newPage(), errores = [];
	p.on('pageerror', (e) => errores.push(String(e)));
	const t0 = Date.now(), r = await p.goto(URL_ + '#prueba', { waitUntil: 'commit' });
	prueba('responde', r.status() === 200, `${r.status()}`);
	const J = (f, a) => p.evaluate(f, a), espera = (f, ms = 20000) => p.waitForFunction(f, null, { timeout: ms }).then(() => true, () => false);
	prueba('abre', await espera(() => window.pumzaka && !['cargando', 'error'].includes(window.pumzaka.pantalla)), `en ${Date.now() - t0} ms`);
	// La primera vez ya se entra jugando: se sale al menú para escoger.
	await J(() => { const j = window.pumzaka; if (j.pantalla !== 'menu') j.salir(); Object.assign(j.ajustes, { modo: 'zombis', mapa: 'casco', compas: 2, azar: false }); j.jugar(); });
	prueba('empieza zombis contra la horda', await espera(() => window.pumzaka.p?.horda && window.pumzaka.pantalla === 'jugando'));
	console.log('  fuerza de la horda en «normal»:', JSON.stringify(await J(() => window.pumzaka.p.reglas.horda)));
	if (await J(() => 'obras' in window.pumzaka.p)) {
		await J(() => { const j = window.pumzaka, s = j.p.mundo.datos.aparecer[3]; window.__v = setInterval(() => { const h = j.p.horda; Object.assign(j.yo, { x: s.x, y: s.y, z: s.z, vx: 0, vz: 0, vida: 100, vivo: true, derribo: 0 }); h.descanso = 14.5; h.porSalir = 0; for (const q of j.p.jugadores) if (q.zombi) q.vivo = false; }, 8); j.p.horda.oleada = 3; j.yo.puntos = 5000; j.yo.escoge = 3; });
		prueba('salen tres mejoras', await espera(() => document.querySelectorAll('.bandeja .carta').length === 3)); await p.waitForTimeout(400); await p.screenshot({ path: `fotos/vivo-mejora-${w}.png` });
		if (tactil) await p.tap('[data-b=carta0]'); else await p.keyboard.press('Digit1', { delay: 200 });
		prueba('se escoge una', await espera(() => window.pumzaka.yo.cartas > 0));
		if (tactil) await p.tap('[data-b=pone]'); else await p.keyboard.press('KeyB', { delay: 200 });
		for (let i = 0; i < 14; i++) { await p.waitForTimeout(350); if (await J(() => { const j = window.pumzaka, o = j.hud.obras[1]; if (o && !o.no) return true; j.controles.giro += 0.6; return false; })) break; }
		if (tactil) await p.tap('[data-b=obra1]'); else await p.keyboard.press('Digit2', { delay: 200 });
		prueba('se pone una torreta', await espera(() => window.pumzaka.p.obras.some((o) => o.clase === 'torreta' && o.de === window.pumzaka.yo.id))); await p.waitForTimeout(300); await p.screenshot({ path: `fotos/vivo-torreta-${w}.png` });
		await J(() => clearInterval(window.__v));
	}
	await J(() => { const j = window.pumzaka, y = j.yo; Object.assign(y, { derribo: 0.01, seguros: 0, ayuda: 0, vida: 1 }); window.__v = setInterval(() => { for (const q of j.p.jugadores) if (!q.zombi && q !== y) Object.assign(q, { vida: 100, derribo: 0, protegido: 1 }); }, 8); });
	prueba('fuera, ves a tu compañero', await espera(() => window.pumzaka.hud.viendo)); await p.waitForTimeout(400);
	const giro = () => J(() => window.pumzaka.controles.giro); await J(() => { window.pumzaka.controles.giro += 0.8; }); await p.waitForTimeout(300); const g = await giro(); await p.waitForTimeout(900);
	prueba('la cámara se queda donde la dejas', Math.abs((await giro()) - g) < 0.001); await p.screenshot({ path: `fotos/vivo-viendo-${w}.png` });
	await J(() => { clearInterval(window.__v); window.pumzaka.salir(); }); await p.waitForTimeout(500);
	// Con la cuenta NiniDev20: el botón está, lleva a entrar y dice a dónde volver. Aquí no entra nadie.
	if (await p.locator('#cuenta').count()) {
		prueba('se puede iniciar sesión', await espera(() => window.pumzaka.perfil.nini === null) && /Iniciar sesión/.test(await p.locator('#cuenta').innerText())); await p.screenshot({ path: `fotos/vivo-menu-${w}.png` });
		if (process.env.FOTOS_EN_REGISTRO) console.log(`FOTO vivo-menu-${w} ${(await p.screenshot({ type: 'jpeg', quality: 45, scale: 'css' })).toString('base64')}`);
		const q = await x.newPage(); await q.goto(new URL(await p.locator('#cuenta').getAttribute('href'), URL_).href); await q.waitForTimeout(2500);
		prueba('y lleva a tu cuenta', new URL(q.url()).pathname === '/cuenta' && new URL(q.url()).searchParams.get('volver') === 'pumzaka' && /Google/.test(await q.locator('body').innerText()), q.url()); await q.close();
	} else prueba('se puede iniciar sesión', false, 'no hay botón');
	// En línea, en una sala propia con enlace: no le cae encima a nadie que esté jugando.
	await J(() => { const j = window.pumzaka; j.entrarEnLinea({ crear: true }); });
	prueba('abre una sala en línea', await espera(() => window.pumzaka.red?.estado === 'jugando' && window.pumzaka.pantalla === 'jugando' && window.pumzaka.p.previa, 30000), JSON.stringify(await J(() => window.pumzaka.red)));
	prueba('sin errores', errores.length === 0, errores.join(' | '));
	// La salida a la plataforma, desde esa sala: avisa y lleva a los demás juegos.
	await J(() => window.pumzaka.pausar()); await p.click('#nini', { timeout: 5000 }).catch(() => {}); prueba('en una sala, avisa antes de irte', await espera(() => /Te sales de la sala/.test(document.querySelector('.velo')?.textContent ?? ''), 5000));
	await p.click('#irme', { timeout: 5000 }).catch(() => {}); prueba('y lleva a los demás juegos', await p.waitForURL('**/recreo/**', { timeout: 15000 }).then(() => true, () => false), p.url());
	await x.close();
}
await b.close();
assert.equal(malas, 0, `${malas} pruebas malas`);
