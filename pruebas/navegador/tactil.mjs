// El juego en un Chrome de verdad con pantalla táctil: varios dedos a la vez, parado y acostado, solo y
// metido en un marco (así lo abre la app de Claude). Se corre en GitHub Actions con `node pruebas/navegador/tactil.mjs`.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { chromium } from 'playwright-core';

mkdirSync('fotos', { recursive: true });
const juego = readFileSync('dist/index.html'), marco = '<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0;height:300vh}header{height:56px;background:#333}iframe{border:0;width:100%;height:calc(100vh - 56px);display:block}</style><header></header><iframe id="f" src="/juego#prueba" sandbox="allow-scripts allow-same-origin allow-popups allow-forms"></iframe>';
// La cuenta NiniDev20 de mentira: quién entró va en una galleta, como en la de verdad.
const guardadas = {}, conNini = String(juego).replace('<head>', '<head><meta name="pumzaka:nini" content="si">');
async function nini(q, r) {
	const quien = decodeURIComponent(/nini=([^;]+)/.exec(q.headers.cookie ?? '')?.[1] ?? ''), di = (x, n = 200) => { r.writeHead(n, { 'content-type': 'application/json' }); r.end(JSON.stringify(x)); };
	if (q.url.startsWith('/cuenta?')) { r.setHeader('content-type', 'text/html; charset=utf-8'); return r.end(`<title>Cuenta</title><h1>Cuenta</h1><script>const entra = (n) => { document.cookie = 'nini=' + encodeURIComponent(n) + ';path=/'; location.replace('/nini#prueba'); }</script>`); }
	if (q.url.startsWith('/cuenta/api/yo')) return di({ cuenta: quien ? { nombre: quien } : null });
	if (!quien) return di({ error: 'Vuelve a entrar a tu cuenta.' }, 401);
	const c = (guardadas[quien] ??= { datos: null, version: 0 });
	if (q.method === 'GET') return di(c);
	let t = ''; for await (const d of q) t += d; const d = JSON.parse(t);
	if (d.juego !== 'pumzaka') return di({ error: 'No conocemos ese juego.' }, 404);
	if (d.version !== c.version) return di({ error: 'Hay una partida más nueva en otro aparato.' }, 409);
	c.datos = d.datos; di({ version: ++c.version });
}
const s = createServer((q, r) => { if (q.url.startsWith('/cuenta')) return void nini(q, r); if (q.url === '/brand/nini-480.webp') { r.setHeader('content-type', 'image/svg+xml'); return void r.end('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="#0b0716"/><ellipse cx="25" cy="25" rx="16" ry="12" fill="#fff"/><rect x="15" y="19" width="21" height="12" rx="6" fill="#5b2bd6"/></svg>'); } if (q.url.startsWith('/recreo/')) { r.setHeader('content-type', 'text/html'); return void r.end('<title>Recreo</title><h1>Recreo</h1>'); } if (q.url.startsWith('/nini')) { r.setHeader('content-type', 'text/html; charset=utf-8'); return void r.end(conNini); } r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/marco') ? marco : juego); }).listen(8123);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const UA = 'Mozilla/5.0 (Linux; Android 14; SM-G990E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
let malas = 0;
/** En GitHub cada parte corre en su propia máquina; en local, todas seguidas. */
/** Todo se prueba en español; el inglés tiene su parte. */
const contexto = (o) => b.newContext({ locale: 'es-PA', ...o });
const toca = (p) => !process.env.PARTE || process.env.PARTE === p;
const prueba = (n, ok, d = '') => { console.log(ok ? '✓' : '✗', n, d); if (!ok) malas++; };

/** Que ningún botón ni letrero del juego se monte sobre otro ni se salga. */
async function sueltos(f, w, donde) {
	const cajas = await f.evaluate(() => [...document.querySelectorAll('.zona button, .zona .guia > p, .zona .quieta, .marcador, .hud .vida, .hud .puntos, .hud .tablero, .hud .mapa, .viendo, .ver button')].filter((q) => q.offsetParent !== null || getComputedStyle(q).position === 'fixed').map((q) => { const r = q.getBoundingClientRect(); return { n: q.getAttribute('aria-label') || q.className, a: r.left, b: r.top, c: r.right, d: r.bottom }; }));
	const choques = []; for (const [i, q] of cajas.entries()) { if (q.a < -1 || q.c > w + 1) choques.push(q.n + ' se sale'); for (const o of cajas.slice(i + 1)) if (Math.min(q.c, o.c) - Math.max(q.a, o.a) > 6 && Math.min(q.d, o.d) - Math.max(q.b, o.b) > 6) choques.push(`${q.n} con ${o.n}`); }
	prueba('ningún botón se monta sobre otro: ' + donde, choques.length === 0, choques.join(', '));
}

/** Zombis: la horda, comprar en un puesto, quedar tumbado y el jefe. */
async function zombis(p, f, foto, w, tactil) {
	await f.evaluate(() => { const j = window.pumzaka; clearInterval(window.__inmortal); if (j.pantalla !== 'menu') j.salir(); j.ajustes.mapa = 'casco'; j.ajustes.modo = 'zombis'; j.ajustes.compas = 2; });
	await p.waitForTimeout(300);
	await f.click('#modos'); await p.waitForTimeout(400); await foto(`zombis-escoger-${w}`);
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
		await sueltos(f, w, 'zombis');
		await f.tap('.compra'); await p.waitForTimeout(200);
	} else { await p.keyboard.press('KeyF', { delay: 200 }); }
	await f.waitForFunction(() => window.pumzaka.yo.armas.includes('rifle'), null, { timeout: 5000 }).catch(() => {});
	prueba('se compra el rifle', await f.evaluate(() => window.pumzaka.yo.armas.includes('rifle')));
	// El descanso: la guía, escoger una de tres y poner algo en el campo.
	await f.evaluate(() => { const j = window.pumzaka, h = j.p.horda, s = j.p.mundo.datos.aparecer[3]; clearInterval(window.__p); j.p.obras = []; window.__p = setInterval(() => { const y = j.yo; Object.assign(y, { x: s.x, y: s.y, z: s.z, vx: 0, vz: 0, vida: 100, vivo: true, derribo: 0, protegido: 1 }); h.descanso = 14.5; h.porSalir = 0; for (const q of j.p.jugadores) if (q.zombi) q.vivo = false; }, 8); h.oleada = 3; j.yo.puntos = 5000; j.yo.escoge = 3; });
	prueba('salen tres mejoras para escoger', await f.waitForFunction(() => document.querySelectorAll('.bandeja .carta').length === 3, null, { timeout: 8000 }).then(() => true, () => false)); await p.waitForTimeout(500); await foto(`zombis-mejora-${w}`);
	if (tactil) { await sueltos(f, w, 'escogiendo mejora'); await f.tap('[data-b=carta1]'); } else await p.keyboard.press('Digit2', { delay: 200 });
	prueba('escoges una y queda guardada', await f.waitForFunction(() => window.pumzaka.yo.cartas > 0 && !window.pumzaka.yo.escoge, null, { timeout: 5000 }).then(() => true, () => false));
	prueba('el descanso te dice qué comprar', await f.waitForSelector('.bandeja.guia', { timeout: 5000 }).then(() => true, () => false)); await foto(`zombis-guia-${w}`); if (tactil) await sueltos(f, w, 'la guía');
	if (tactil) await f.tap('[data-b=pone]'); else await p.keyboard.press('KeyB', { delay: 200 });
	for (let i = 0; i < 12; i++) { await p.waitForTimeout(350); if (await f.evaluate(() => { const j = window.pumzaka, o = j.hud.obras[0]; if (o && !o.no) return true; j.controles.giro += 0.6; return false; })) break; }
	await foto(`zombis-poner-${w}`); if (tactil) { await sueltos(f, w, 'poniendo'); await f.tap('[data-b=obra0]'); } else await p.keyboard.press('Digit1', { delay: 200 });
	prueba('pones una barricada', await f.waitForFunction(() => window.pumzaka.p.obras.some((o) => o.clase === 'barricada' && o.de === window.pumzaka.yo.id), null, { timeout: 5000 }).then(() => true, () => false)); await p.waitForTimeout(300); await foto(`zombis-barricada-${w}`);
	if (tactil) await f.tap('[data-b=pone]'); else await p.keyboard.press('KeyB', { delay: 200 });
	await f.evaluate(() => { const j = window.pumzaka, h = j.p.horda; window.__planta('jefe'); h.oleada = 4; h.porSalir = 0; h.descanso = 0.1; for (const q of j.p.jugadores) if (q.zombi) q.vivo = false; });
	await f.waitForFunction(() => window.pumzaka.p.jugadores.some((q) => q.zombi === 4 && q.vivo && q.saca <= 0), null, { timeout: 60000 });
	await f.evaluate(() => { const j = window.pumzaka, y = j.yo, z = j.p.jugadores.find((q) => q.zombi === 4); Object.assign(y, { x: 1.8, y: 0, z: 18 }); Object.assign(z, { x: 2, y: 0, z: 12.8, golpea: 0 }); j.controles.giro = 0; j.controles.alza = 0; });
	await p.waitForTimeout(350); await foto(`zombis-jefe-${w}`);
	await f.evaluate(() => window.__planta('tumbado')); await p.waitForTimeout(500); await foto(`zombis-tumbado-${w}`);
	// Fuera, pero tus compañeros siguen: se les ve, se pasa de uno a otro y la cámara se queda donde la dejas.
	await f.evaluate(() => { const j = window.pumzaka; clearInterval(window.__p); const y = j.yo; y.derribo = 0.01; y.seguros = 0; y.ayuda = 0; y.vida = 1; window.__p = setInterval(() => { for (const q of j.p.jugadores) if (!q.zombi && q !== y) { q.vida = 100; q.derribo = 0; q.protegido = 1; } }, 8); });
	prueba('fuera, ves a tu compañero', await f.waitForFunction(() => window.pumzaka.hud.viendo, null, { timeout: 15000 }).then(() => true, () => false)); await p.waitForTimeout(300); await foto(`zombis-viendo-${w}`);
	if (tactil) await sueltos(f, w, 'viendo al compañero');
	const giro = () => f.evaluate(() => window.pumzaka.controles.giro), g0 = await giro();
	if (tactil) await f.evaluate(() => { const z = document.querySelector('.zona'), d = (t, x) => z.dispatchEvent(new TouchEvent(t, { bubbles: true, cancelable: true, changedTouches: [new Touch({ identifier: 77, target: z, clientX: x, clientY: innerHeight * 0.4 })] })); d('touchstart', innerWidth * 0.8); for (let i = 1; i <= 8; i++) d('touchmove', innerWidth * (0.8 - i * 0.03)); d('touchend', innerWidth * 0.56); });
	else await f.evaluate(() => { window.pumzaka.controles.giro += 0.8; });
	await p.waitForTimeout(250); const g1 = await giro(); await p.waitForTimeout(900); const g2 = await giro();
	prueba('mueves la cámara y se queda donde la dejaste', Math.abs(g1 - g0) > 0.15 && Math.abs(g2 - g1) < 0.001, `${g0.toFixed(2)} ${g1.toFixed(2)} ${g2.toFixed(2)}`);
	const antes = await f.evaluate(() => window.pumzaka.hud.viendo); if (tactil) await f.tap('[data-b=otro]'); else { await p.mouse.move(w / 2, 300); await p.mouse.down(); await p.waitForTimeout(150); await p.mouse.up(); }
	prueba('pasas al otro compañero', await f.waitForFunction((a) => window.pumzaka.hud.viendo && window.pumzaka.hud.viendo !== a, antes, { timeout: 5000 }).then(() => true, () => false));
	await f.evaluate(() => { const j = window.pumzaka; clearInterval(window.__p); for (const q of j.p.jugadores) if (!q.zombi) { q.seguros = 0; q.derribo = 0.01; q.ayuda = 0; q.vida = 1; } });
	await f.waitForFunction(() => window.pumzaka.pantalla === 'fin', null, { timeout: 20000 });
	await p.waitForTimeout(2200); await foto(`zombis-fin-${w}`);
	prueba('la partida de zombis termina', true);
}

/** Choques: subirse, manejar, el turbo, el tanque con su cañón y bajarse. */
async function carros(p, f, foto, w, tactil) {
	await f.evaluate(() => { const j = window.pumzaka; if (j.pantalla !== 'menu') j.salir(); j.ajustes.modo = 'choques'; j.ajustes.mapa = ''; });
	await p.waitForTimeout(300); await f.click('#modos'); await p.waitForTimeout(400); await foto(`choques-escoger-${w}`);
	await f.evaluate(() => {
		const j = window.pumzaka; j.jugar(); j.bots = [];
		setInterval(() => { const y = j.yo; if (!y) return; y.vida = 100; y.protegido = 1; const c = j.p.carros.find((q) => q.id === y.en); if (c) c.vida = Math.max(c.vida, 300); }, 8);
		window.__junto = (t) => { const q = j.p.carros.find((c) => c.clase === t && c.vuelve <= 0 && !c.gente.some(Boolean)), l = t === 'pickup' ? 1.9 : 2.3; Object.assign(j.yo, { x: q.x + l * Math.cos(q.giro), y: q.y, z: q.z - l * Math.sin(q.giro), vx: 0, vz: 0 }); j.controles.giro = q.giro + 0.9; j.controles.alza = -0.15; };
	});
	const est = () => f.evaluate(() => { const j = window.pumzaka, c = j.p.carros.find((q) => q.id === j.yo.en); return { en: j.yo.en, hud: j.hud.carro, x: c?.x, z: c?.z, fps: j.medida.fps }; });
	const oprime = async (q, tecla) => { if (tactil) await f.tap(q); else await p.keyboard.press(tecla, { delay: 150 }); await p.waitForTimeout(700); };
	for (const t of ['pickup', 'tanque']) {
		await p.waitForTimeout(500); await f.evaluate((t) => window.__junto(t), t); await f.waitForFunction(() => window.pumzaka.hud.sube, null, { timeout: 9000 }).catch(() => {}); await foto(`${t}-a-la-mano-${w}`); if (tactil) await sueltos(f, w, 'junto al ' + t);
		await oprime('.sube', 'KeyF'); await f.waitForFunction(() => window.pumzaka.hud.carro, null, { timeout: 9000 }).catch(() => {}); await p.waitForTimeout(700);
		const a = await est(); prueba(`te subes al ${t}`, !!a.en && a.hud?.maneja && a.hud.tanque === (t === 'tanque'));
		await f.evaluate(() => { window.__m = setInterval(() => { window.pumzaka.controles.dedo.mz = 1; }, 8); });
		if (!tactil) await p.keyboard.down('KeyW');
		// Sin tarjeta va a pocos cuadros: se espera a que avance, no un rato fijo.
		await f.waitForFunction(([x, z]) => { const j = window.pumzaka, c = j.p.carros.find((q) => q.id === j.yo.en); return c && Math.hypot(c.x - x, c.z - z) > 3; }, [a.x, a.z], { timeout: 12000 }).catch(() => {});
		const v = await est(); prueba(`el ${t} anda`, Math.hypot(v.x - a.x, v.z - a.z) > 1.5, `${v.hud?.v} km/h, ${v.fps} cuadros`);
		if (tactil) await sueltos(f, w, 'manejando el ' + t);
		if (t === 'tanque') { if (tactil) await f.tap('.dispara'); else { await p.mouse.down(); await p.waitForTimeout(120); await p.mouse.up(); } prueba('el cañón dispara', await f.waitForFunction(() => window.pumzaka.hud.carro?.carga < 1, null, { timeout: 5000 }).then(() => true, () => false)); }
		await foto(`${t}-manejando-${w}`);
		if (!tactil) await p.keyboard.up('KeyW');
		await f.evaluate(() => { clearInterval(window.__m); window.pumzaka.controles.dedo.mz = 0; });
		await oprime('.sube', 'KeyF'); await f.waitForFunction(() => !window.pumzaka.yo.en, null, { timeout: 5000 }).catch(() => {}); prueba(`te bajas del ${t}`, !(await est()).en);
	}
}

/** Territorios: volar las dos naves con los botones, tirarse, ver las zonas y escoger dónde volver. */
async function naves(p, f, foto, w, tactil) {
	await f.evaluate(() => { const j = window.pumzaka; if (j.pantalla !== 'menu') j.salir(); j.ajustes.modo = 'territorios'; j.ajustes.mapa = ''; });
	await p.waitForTimeout(300); await f.click('#modos'); await p.waitForTimeout(400); await foto(`territorios-escoger-${w}`);
	await f.evaluate(() => {
		const j = window.pumzaka; j.jugar(); j.bots = [];
		window.__sano = setInterval(() => { const y = j.yo; if (!y) return; y.vida = 100; y.protegido = 1; const c = j.p.carros.find((q) => q.id === y.en); if (c) c.vida = Math.max(c.vida, 220); }, 8);
		window.__junto = (t) => { const q = j.p.carros.find((c) => c.clase === t && Math.sign(c.nace.x) === (j.yo.equipo ? 1 : -1)); Object.assign(j.yo, { x: q.x + 2 * Math.cos(q.giro), y: q.y, z: q.z - 2 * Math.sin(q.giro), vx: 0, vz: 0 }); j.controles.giro = q.giro + 0.9; j.controles.alza = -0.1; };
	});
	await p.waitForTimeout(900);
	const cabe = () => f.evaluate(() => [...document.querySelectorAll('.zonas div, .salidas button, .tablero, .marcador')].filter((q) => { const r = q.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1 || q.scrollWidth > q.clientWidth + 2; }).map((q) => q.textContent.trim().slice(0, 24)).join(', '));
	const cuadra = await cabe(); prueba('las cinco zonas caben arriba', !cuadra && await f.locator('.zonas div').count() === 5, cuadra); await foto(`isla-a-pie-${w}`);
	// Al tirarse junto al heli, el juego ya ofrece pilotarlo en ese mismo cuadro: hay que esperar a que note que soltaste la tecla.
	const sube = async (t) => { await f.evaluate((t) => window.__junto(t), t); await f.waitForFunction(() => /Pilotar/.test(window.pumzaka.hud.sube) && !window.pumzaka.yo.teniaUsar, null, { timeout: 9000 }).catch(() => {}); if (t === 'heli') await foto(`heli-a-la-mano-${w}`); if (tactil) await f.tap('.sube'); else await p.keyboard.press('KeyF', { delay: 150 }); return f.waitForFunction((t) => window.pumzaka.hud.carro?.clase === t, t, { timeout: 9000 }).then(() => true, () => false); };
	for (const t of ['heli', 'avion']) {
		prueba(`pilotas ${t}`, await sube(t));
		const b = t === 'heli' ? '.salta' : null;
		// El dedo se queda puesto: por eso va por los controles y no con un toque.
		if (tactil) { if (b) prueba('hay botones de subir y bajar', await f.locator('.salta').count() === 1 && await f.locator('.barre').count() === 1); await f.evaluate((h) => { window.__m = setInterval(() => { const d = window.pumzaka.controles.dedo; d.mz = h ? 0 : 1; d.saltar = h; }, 8); }, t === 'heli'); }
		else await p.keyboard.down(t === 'heli' ? 'Space' : 'KeyW');
		prueba(`${t} sube`, await f.waitForFunction(() => window.pumzaka.hud.carro?.alto > 9, null, { timeout: 40000 }).then(() => true, () => false), JSON.stringify(await f.evaluate(() => window.pumzaka.hud.carro)));
		await f.evaluate(() => { window.pumzaka.controles.giro += window.pumzaka.controles.giro > 0 ? 0.4 : -0.4; window.pumzaka.controles.alza = -0.25; }); await p.waitForTimeout(900);
		if (tactil) await sueltos(f, w, 'volando ' + t);
		await foto(`${t}-volando-${w}`);
		const n = await f.evaluate(() => window.pumzaka.yo.tiros);
		if (tactil) await f.tap('.dispara'); else { await p.mouse.down(); await p.waitForTimeout(200); await p.mouse.up(); }
		prueba(`${t} dispara`, await f.waitForFunction((n) => window.pumzaka.yo.tiros > n, n, { timeout: 9000 }).then(() => true, () => false));
		if (tactil) await f.evaluate(() => { clearInterval(window.__m); Object.assign(window.pumzaka.controles.dedo, { mz: 0, saltar: false }); }); else await p.keyboard.up(t === 'heli' ? 'Space' : 'KeyW');
		if (tactil) await f.tap('.sube'); else await p.keyboard.press('KeyF', { delay: 150 });
		prueba(`te tiras de ${t}`, await f.waitForFunction(() => !window.pumzaka.yo.en, null, { timeout: 9000 }).then(() => true, () => false));
	}
	await f.evaluate(() => { const j = window.pumzaka, y = j.yo, d = y.equipo; j.p.zonas.forEach((z, i) => { z.dueno = i < 3 ? d : i === 3 ? 1 - d : -1; z.va = i < 3 ? (d ? 1 : -1) : i === 3 ? (d ? -1 : 1) : 0.3; }); clearInterval(window.__sano); Object.assign(y, { vivo: false, vida: 0, vuelve: 6 }); });
	await f.waitForFunction(() => document.querySelectorAll('.salidas button').length === 5, null, { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(300); await foto(`isla-donde-volver-${w}`);
	const mal = await cabe(); prueba('las salidas caben', !mal, mal);
	if (tactil) await f.tap('.salidas button:nth-child(4)'); else await p.keyboard.press('Digit4', { delay: 100 });
	prueba('escoges salir en una zona tuya', await f.waitForFunction(() => window.pumzaka.yo.pide === 2, null, { timeout: 4000 }).then(() => true, () => false));
	await f.evaluate(() => { const j = window.pumzaka; j.verTabla = true; j.hacerTabla(); }); await p.waitForTimeout(400); await foto(`isla-tabla-${w}`); await f.evaluate(() => { window.pumzaka.verTabla = false; });
}

/** Último en pie: caer, el mapita, recoger y cambiar, la lluvia, quedar fuera y mirar a otro. */
async function ultimo(p, f, foto, w, tactil) {
	const espera = (g, a) => f.waitForFunction(g, a, { timeout: 20000 }).then(() => true, () => false);
	await f.evaluate(() => { const j = window.pumzaka; if (j.pantalla !== 'menu') j.salir(); j.ajustes.modo = 'ultimo'; j.ajustes.mapa = ''; });
	await p.waitForTimeout(300); await f.click('#modos'); await p.waitForTimeout(400); await foto(`ultimo-escoger-${w}`);
	const corta = await f.evaluate(() => [...document.querySelectorAll('.modos button')].filter((q) => q.scrollWidth > q.clientWidth + 1).map((q) => q.textContent).join(', ')); prueba('los nombres de los modos caben', !corta, corta);
	await f.evaluate(() => { window.pumzaka.jugar(); }); await p.waitForTimeout(1200);
	prueba('hay mapita y dice cuántos quedan', await espera(() => document.querySelectorAll('.mapa canvas').length === 1 && /2\d/.test(document.querySelector('.marcador')?.textContent ?? '')), await f.locator('.marcador').innerText().catch(() => ''));
	if (tactil) await sueltos(f, w, 'cayendo'); await foto(`ultimo-cayendo-${w}`);
	await f.evaluate(() => {
		const j = window.pumzaka, y = j.yo, u = j.p.ultimo, c = u.botin.find((q) => q.que === 'arma' && q.y < 0.2); j.bots = [];
		window.__junta = (quien) => j.p.jugadores.forEach((q, i) => { if (q !== quien && q.vivo) Object.assign(q, { x: 30 + (i % 6) * 5, z: -20 + (i >> 2) * 5, y: 3, vy: 0 }); }); window.__junta(y);
		u.botin.forEach((q) => { q.hay = false; });
		Object.assign(y, { x: c.x, z: c.z, y: c.y + 0.05, vx: 0, vy: 0, vz: 0, armas: ['pistola', 'rifle', 'escopeta'], balas: [12, 30, 6], arma: 1, escudo: 75, vida: 80 });
		j.controles.giro = 0; j.controles.alza = -0.25;
		[['arma', 'sniper', 0.3, -1.6], ['vida', 'pistola', -1.8, -3.2], ['escudo', 'pistola', -0.4, -4], ['granadas', 'pistola', 1, -3.4], ['arma', 'bazuca', 2.4, -4.6]].forEach(([que, arma, x, z], i) => Object.assign(u.botin[i], { que, arma, x: c.x + x, z: c.z + z, y: j.p.mundo.piso(c.x + x, 1.2, c.z + z), hay: true }));
	});
	prueba('sale el arma por la que puedes cambiar', await espera(() => window.pumzaka.hud.cambia === 'Sniper' || window.pumzaka.hud.cambia !== '')); await p.waitForTimeout(500);
	if (tactil) await sueltos(f, w, 'con el botín'); await foto(`ultimo-botin-${w}`);
	if (tactil) await f.tap('.sube'); else await p.keyboard.press('KeyF', { delay: 150 });
	prueba('la cambias', await espera(() => window.pumzaka.yo.armas.includes('sniper')));
	await f.evaluate(() => { const j = window.pumzaka, u = j.p.ultimo, { x, z } = j.yo; Object.assign(u, { x, z: z - 40, r: 24, dx: x, dz: z - 40, dr: 24, mx: x + 4, mz: z - 44, mr: 10, cierra: true, falta: 25 }); j.controles.alza = 0; });
	prueba('avisa que te estás mojando', await espera(() => window.pumzaka.hud.mojado)); await p.waitForTimeout(700); await foto(`ultimo-lluvia-${w}`);
	// Los demás, secos y juntos hacia el centro de la isla; tú, a sesenta metros, en la lluvia.
	await f.evaluate(() => { const j = window.pumzaka, y = j.yo, x = y.x + (y.x > 0 ? -60 : 60), z = y.z * 0.5; j.p.jugadores.forEach((q, i) => { if (q !== y && q.vivo) { const a = x + (i % 6) * 3 - 8, b = z + (i >> 2) * 3 - 8; Object.assign(q, { x: a, z: b, y: j.p.mundo.piso(a, 30, b) + 0.1, vx: 0, vy: 0, vz: 0, vida: 100 }); } }); Object.assign(j.p.ultimo, { x, z, r: 40, dx: x, dz: z, dr: 40, mx: x, mz: z, mr: 40, cierra: false, falta: 60 }); y.vida = 1; });
	prueba('quedas fuera y ves a otra persona', await espera(() => window.pumzaka.hud.lugar > 0 && window.pumzaka.hud.viendo)); await p.waitForTimeout(500);
	if (tactil) await sueltos(f, w, 'mirando'); await foto(`ultimo-fuera-${w}`);
	const v = await f.evaluate(() => window.pumzaka.hud.viendo);
	if (tactil) await f.tap('.ver button'); else { await p.mouse.down(); await p.waitForTimeout(200); await p.mouse.up(); }
	prueba('pasas a otra', await f.waitForFunction((v) => window.pumzaka.hud.viendo !== v, v, { timeout: 9000 }).then(() => true, () => false));
	await f.evaluate(() => { const j = window.pumzaka; j.p.ultimo.r = j.p.ultimo.dr = j.p.ultimo.mr = 900; j.verTabla = true; j.hacerTabla(); }); await p.waitForTimeout(400); await foto(`ultimo-tabla-${w}`);
	await f.evaluate(() => { const j = window.pumzaka; j.verTabla = false; const l = j.p.jugadores.filter((q) => q.vivo); l.slice(1).forEach((q, i) => Object.assign(q, { vivo: false, lugar: 2 + i, vuelve: 9999 })); });
	prueba('termina y sale tu lugar', await espera(() => window.pumzaka.pantalla === 'fin') && /Quedaste de/.test(await f.locator('h2').innerText())); await p.waitForTimeout(900); await foto(`ultimo-fin-${w}`);
	const sale = await f.evaluate(() => { const r = document.querySelector('section .caja').getBoundingClientRect(); return r.bottom > innerHeight + 1 || r.top < 0 ? `${Math.round(r.top)} a ${Math.round(r.bottom)} de ${innerHeight}` : ''; }); prueba('el final cabe en la pantalla', !sale, sale);
}

/** El armario: cada hoja se abre, cabe en la pantalla, no corta palabras y cambia lo que llevas. */
async function armario(p, f, foto, w) {
	await f.evaluate(() => { const j = window.pumzaka; if (j.pantalla !== 'menu') j.salir(); j.perfil.libreta = { ...j.perfil.libreta, mio: { ...j.perfil.suelto, xp: 700 } }; });
	await p.waitForTimeout(300); await foto(`menu-${w}`);
	await f.click('.ropa'); await f.click('.hojas button:text-is("Armas")'); await f.click('.pintas button:nth-child(5)'); await p.waitForTimeout(300); await foto(`cerrado-${w}`);
	prueba('lo cerrado dice en qué nivel se abre', /Se abre en el nivel \d+/.test(await f.locator('.armario footer').innerText()));
	await f.evaluate(() => { const j = window.pumzaka; j.armario = ''; j.perfil.libreta = { ...j.perfil.libreta, mio: { ...j.perfil.suelto, xp: 60000 } }; }); await p.waitForTimeout(100);
	const juntos = await f.evaluate(() => { const l = [...document.querySelectorAll('.quien button, .mando button:not([role=radio])')].map((q) => [q.textContent.trim(), q.getBoundingClientRect()]); return l.flatMap(([n, a], i) => l.slice(i + 1).filter(([, b]) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > -3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > -3).map(([o]) => `${n} con ${o}`)); });
	prueba('los botones del menú no se tocan', juntos.length === 0, juntos.join(', '));
	await f.click('.ropa'); await p.waitForTimeout(500);
	prueba('la orientación del armario se mantiene entre tics', await f.evaluate(() => {
		const j = window.pumzaka, e = j.esc, v = e.vitrina;
		if (!v || j.armario !== 'personaje') return false;
		return [0, 0.25, 0.5, 0.99, 0].every(k => {
			e.mover(j.p, k, 0, -1);
			return Math.abs(e.vista(v).giro - v.giro) < 0.00001;
		});
	}));
	const malos = [];
	for (const [hoja, boton] of [['Quién', ''], ['Armas', 'Atardecer'], ['Baile', 'La Lancha'], ['Efecto', 'Pixelazo'], ['Espray', 'Rana dorada'], ['Carro', 'Selva']]) {
		await f.click(`.hojas button:text-is("${hoja}")`);
		await f.click(boton ? `.dentro button:has-text("${boton}")` : '.dentro .cuatro button:nth-child(4)');
		await p.waitForTimeout(700); await foto(`armario-${hoja.normalize('NFD').replace(/[^A-Za-z]/g, '').toLowerCase()}-${w}`);
		malos.push(...await f.evaluate((n) => [...document.querySelectorAll('.armario button, .armario p, .armario footer span, .dentro')].filter((q) => { const r = q.getBoundingClientRect(); return q.scrollWidth > q.clientWidth + 1 || r.left < -1 || r.right > innerWidth + 1; }).map((q) => `${n}: ${q.textContent.trim().slice(0, 20) || q.className}`), hoja));
	}
	prueba('el armario cabe y no corta palabras', malos.length === 0, malos.join(', '));
	prueba('queda puesto lo que escoges', await f.evaluate(() => { const a = window.pumzaka.ajustes; return a.aspecto % 4 === 3 && a.gala[0] === 6 && a.gala[6] === 2 && a.gala[7] === 4 && a.gala[8] === 1 && a.gala[9] === 4; }));
	const r = await f.locator('.armario footer .boton').boundingBox(); prueba('el botón Listo se ve', !!r && r.y >= 0 && r.y + r.height <= p.viewportSize().height + 1);
	await f.click('.armario footer .boton');
	prueba('el armario se cierra', await f.locator('.armario').count() === 0);
}

for (const [nombre, w, h, ruta] of [['parado', 360, 780, '/'], ['acostado', 780, 360, '/'], ['en marco', 360, 780, '/marco'], ['dice que tiene mouse', 390, 844, '/']]) if (toca('dedos')) {
	const c = await contexto({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA }), p = await c.newPage(), errores = [];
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
	if (nombre !== 'en marco') { await p.waitForTimeout(600); await foto(`menu-${w}`); await f.tap('#modos'); await p.waitForTimeout(400); await foto(`escoger-${w}`); await p.reload(); await f.waitForFunction(() => window.pumzaka?.pantalla === 'menu'); }
	await f.tap('#jugar');
	await f.waitForFunction(() => window.pumzaka.pantalla === 'jugando');
	await J(() => { const j = window.pumzaka; j.yoP = () => j.p.jugadores[0]; window.__inmortal = setInterval(() => { const y = j.yoP(); y.vida = 100; y.protegido = 1; for (const q of j.p.jugadores.slice(window.__blanco ? 2 : 1)) { q.vivo = false; q.vuelve = 9; } }, 8); });
	await p.waitForTimeout(500);
	if (nombre.startsWith('dice')) { await f.tap('canvas'); await p.waitForTimeout(200); }
	prueba('salen los controles táctiles', await f.locator('.zona').count() === 1);
	const dedos = new Map(), manda = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...dedos].map(([id, [x, y]]) => ({ id, x, y: y + oy })) });
	const pon = async (id, x, y) => { dedos.set(id, [x, y]); await manda('touchStart'); }, mueve = async (id, x, y) => { dedos.set(id, [x, y]); await manda('touchMove'); }, quita = async (id) => { dedos.delete(id); await manda('touchEnd'); };
	const arrastra = async (id, x0, y0, x1, y1, n = 12) => { for (let i = 1; i <= n; i++) { await mueve(id, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n); await p.waitForTimeout(16); } };
	const caja = async (q) => { const k = await f.locator(q).boundingBox(); return [k.x + k.width / 2, k.y + k.height / 2 - oy]; };
	const est = () => J(() => { const j = window.pumzaka, y = j.yoP(), d = j.controles.dedo; return { x: y.x, z: y.z, giro: j.controles.giro, alza: j.controles.alza, balas: y.balas[y.arma], arma: y.arma, mx: d.mx, mz: d.mz, disparar: d.disparar, saltar: d.saltar, vivo: y.vivo, fps: j.medida.fps, sc: [scrollX, scrollY] }; });
	const H = oy ? h - oy : h;

	// Disparando solo no hay botones de disparar, apuntar ni recargar: el lado derecho queda para mirar.
	await J(() => { const j = window.pumzaka, y = j.yoP(); window.__sitio = { x: y.x, y: y.y, z: y.z, giro: j.controles.giro, alza: j.controles.alza }; });
	const sobran = () => f.locator('.zona .dispara, .zona .apunta, .zona .recarga').count();
	prueba('si dispara solo, los botones que sobran no están', await sobran() === 0);
	await sueltos(f, w, 'disparando solo'); await foto(`libre-${w}`);
	const tapado = await J(() => { let n = 0, t = 0; for (let x = innerWidth * 0.5; x < innerWidth - 14; x += 6) for (let y = innerHeight * 0.3; y < innerHeight - 12; y += 6) { t++; if (document.elementFromPoint(x, y)?.closest('[data-b]')) n++; } return n / t; });
	prueba('queda sitio para el pulgar', tapado < 0.2, `los botones tapan ${(tapado * 100).toFixed(0)} %`);
	{
		const z0 = await est(), [ax, ay] = await caja('.zona .armas button:nth-child(2)');
		await pon(21, ax, ay); await arrastra(21, ax, ay, ax - 80, ay - 10); await quita(21); await p.waitForTimeout(120);
		const z1 = await est(); prueba('arrastrar sobre un arma mira y no la cambia', Math.abs(z1.giro - z0.giro) > 0.3 && z1.arma === z0.arma);
	}
	for (const [i, arma] of [[0, 'metralleta'], [1, 'pistola'], [2, 'escopeta']]) {
		// Alguien parado delante de la cruz: tiene que seguir disparando mientras esté ahí.
		const n = await J(() => window.pumzaka.yoP().tiros);
		await f.evaluate(([i, arma]) => { const j = window.pumzaka; clearInterval(window.__blanco); window.__blanco = setInterval(() => { const y = j.yoP(), q = j.p.jugadores[1]; y.armas[i] = arma; if (y.arma !== i) { y.arma = i; y.saca = 0; y.balas[i] = 6; } y.vivo = true; Object.assign(j.controles, { alza: 0 }); Object.assign(q, { vivo: true, vida: 100, protegido: 0, x: y.x - Math.sin(j.controles.giro) * 1.6, z: y.z - Math.cos(j.controles.giro) * 1.6, y: y.y, vx: 0, vz: 0 }); }, 8); }, [i, arma]);
		prueba(`${arma} dispara sola más de una vez`, await f.waitForFunction((n) => window.pumzaka.yoP().tiros >= n + 3, n, { timeout: 12000 }).then(() => true, () => false), `${await J(() => window.pumzaka.yoP().tiros) - n} tiros`);
	}
	await f.evaluate(() => { clearInterval(window.__blanco); window.__blanco = 0; const y = window.pumzaka.yoP(); y.armas[0] = 'sniper'; y.arma = 0; y.vivo = true; });
	// Se espera a que salga, no un rato fijo: con cuatro cuadros por segundo 250 ms no alcanzan ni para uno.
	await f.waitForSelector('.zona .apunta', { timeout: 6000 }).catch(() => {});
	prueba('el sniper sí trae su mira', await f.locator('.zona .apunta').count() === 1 && await f.locator('.zona .dispara').count() === 0); await sueltos(f, w, 'con el sniper');
	await f.evaluate(() => { window.pumzaka.yoP().armas[0] = 'bazuca'; }); await p.waitForTimeout(250);
	prueba('la bazuca sí trae su botón', await f.locator('.zona .dispara').count() === 1); await foto(`libre-bazuca-${w}`);
	await f.evaluate(() => { const j = window.pumzaka, y = j.yoP(); Object.assign(y, { armas: ['metralleta', 'sniper', 'bazuca'], balas: [32, 5, 3], arma: 0, recarga: 0 }); j.ajustes.solo = false; const { giro, alza, ...q } = window.__sitio; Object.assign(y, q, { vx: 0, vy: 0, vz: 0 }); Object.assign(j.controles, { giro, alza }); }); await p.waitForTimeout(250);
	prueba('si disparas tú, vuelven los botones', await sobran() === 3); await sueltos(f, w, 'disparando tú');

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
	// Caminando a ciegas se puede haber caído al Canal: se espera a que vuelva, porque un caído no cambia de arma.
	await f.waitForFunction(() => window.pumzaka.yoP().vivo, null, { timeout: 6000 }).catch(() => {});
	const armas = await f.locator('.zona .armas button').nth(1).boundingBox();
	await pon(5, armas.x + 10, armas.y + 10 - oy); await p.waitForTimeout(30); await quita(5); await f.waitForFunction(() => window.pumzaka.yoP().arma === 1, null, { timeout: 2000 }).catch(() => {});
	{ const e = await est(); prueba('cambia de arma con un toque', e.arma === 1, `arma ${e.arma}, ${e.vivo ? 'vivo' : 'caído'} en ${e.x.toFixed(0)}, ${e.z.toFixed(0)}`); }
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
for (const [w, h, tactil] of [[320, 568, true], [390, 844, true], [1280, 720, false]]) if (toca('medidas')) {
	const c = await contexto(tactil ? { viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA } : { viewport: { width: w, height: h } }), p = await c.newPage(), errores = [];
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

// Los carros, en todas las medidas.
for (const [w, h, tactil] of [[320, 568, true], [360, 780, true], [390, 844, true], [780, 360, true], [1280, 720, false]]) if (toca('carros') || toca('naves') || toca('ultimo')) {
	const c = await contexto(tactil ? { viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA } : { viewport: { width: w, height: h } }), p = await c.newPage(), errores = [];
	p.on('pageerror', (e) => errores.push(e.message));
	await p.goto('http://localhost:8123/#prueba'); await p.waitForFunction(() => window.pumzaka?.pantalla === 'menu');
	console.log(`\ncarros y naves ${w}×${h}`);
	const foto = async (n) => { if (process.env.FOTOS_EN_REGISTRO) console.log(`FOTO ${n} ${(await p.screenshot({ type: 'jpeg', quality: 45, scale: 'css' })).toString('base64')}`); };
	if (toca('carros')) await carros(p, p, foto, w, tactil);
	if (toca('naves')) await naves(p, p, foto, w, tactil);
	if (toca('ultimo')) await ultimo(p, p, foto, w, tactil);
	prueba('sin errores', errores.length === 0, errores.slice(0, 3).join(' | '));
	await c.close();
}

// Las cuentas, con el servidor de verdad y una llave como la del celular: invitado, cuenta, otro aparato, amigos y adiós.
if (toca('cuentas')) {
	console.log('\ncuentas');
	const datos = `${tmpdir()}/pumzaka-${process.pid}.db`, casa = spawn('bun', ['servidor/index.ts'], { env: { ...process.env, PUERTO: '8124', CUENTAS: datos }, stdio: ['ignore', 'ignore', 'inherit'] });
	for (let i = 0; i < 50; i++) { if (await fetch('http://localhost:8124/salud').then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 200)); }
	const errores = [], abre = async (w, h, tactil) => {
		const c = await contexto(tactil ? { viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA } : { viewport: { width: w, height: h } }), p = await c.newPage(), k = await c.newCDPSession(p);
		await k.send('WebAuthn.enable');
		await k.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
		p.on('pageerror', (e) => errores.push(e.message));
		await p.goto('http://localhost:8124/#prueba'); await p.waitForFunction(() => window.pumzaka?.pantalla === 'menu');
		const foto = async (n) => { if (process.env.FOTOS_EN_REGISTRO) console.log(`FOTO ${n}-${w} ${(await p.screenshot({ type: 'jpeg', quality: 45, scale: 'css' })).toString('base64')}`); };
		const hoja = (n) => p.click(`.caja .hojas button:has-text("${n}")`), cuenta = () => p.waitForFunction(() => window.pumzaka.perfil.cuenta, null, { timeout: 8000 }).then(() => true, () => false);
		const cabe = async (n) => { const l = await p.evaluate(() => [...document.querySelectorAll('.caja button, .caja p, .caja li, .caja .dentro, .caja footer span')].filter((q) => { const r = q.getBoundingClientRect(); return q.scrollWidth > q.clientWidth + 1 || (q.tagName === 'BUTTON' && q.scrollHeight > q.clientHeight + 2) || r.left < -1 || r.right > innerWidth + 1; }).map((q) => q.textContent.trim().slice(0, 24))); prueba(`cabe ${n} a ${w}`, l.length === 0, l.join(', ')); };
		return { p, foto, hoja, cuenta, cabe };
	};
	const a = await abre(320, 568, true);
	await a.p.evaluate(() => { const j = window.pumzaka; j.ajustes.nombre = 'Yuyito'; j.perfil.libreta = { ...j.perfil.libreta, mio: { ...j.perfil.suelto, xp: 2345, partidas: 9, retos: [1, 0, 0], dia: j.perfil.progreso.dia } }; });
	await a.p.click('.tuyo'); await a.p.waitForTimeout(200); await a.foto('perfil-nivel'); await a.cabe('el nivel');
	await a.hoja('Amigos'); await a.cabe('amigos sin cuenta'); await a.hoja('Cuenta'); await a.foto('perfil-sin-cuenta'); await a.cabe('crear cuenta');
	await a.p.click('text=Crear cuenta');
	prueba('se crea la cuenta con la llave del aparato', await a.cuenta(), await a.p.locator('.caja footer').innerText().catch(() => ''));
	prueba('lo ganado sin cuenta pasó completo', await a.p.evaluate(() => { const q = window.pumzaka.perfil; return q.progreso.xp === 2345 && q.cuenta.nombre === 'Yuyito' && q.suelto.xp === 0; }));
	await a.p.waitForTimeout(200); await a.foto('perfil-cuenta'); await a.cabe('la cuenta');
	await a.p.click('text=Usar otro aparato'); await a.p.waitForSelector('output.codigo');
	const codigo = await a.p.locator('output.codigo').innerText();
	const c = await abre(1280, 720, false);
	await c.p.click('.tuyo'); await c.hoja('Cuenta'); await c.p.fill('#otro', codigo); await c.p.click('form .si');
	prueba('en la computadora está todo lo del celular', await c.cuenta() && await c.p.evaluate(() => window.pumzaka.perfil.progreso.xp === 2345 && window.pumzaka.ajustes.nombre === 'Yuyito'));
	await c.p.click('text=Agregar una llave'); await c.p.waitForFunction(() => window.pumzaka.perfil.cuenta.llaves === 2, null, { timeout: 8000 }).catch(() => {});
	await c.p.click('button:text-is("Salir")'); await c.p.waitForFunction(() => !window.pumzaka.perfil.cuenta);
	await c.p.click('text=Ya tengo cuenta');
	prueba('se vuelve a entrar con la llave', await c.cuenta(), await c.p.locator('.caja footer').innerText().catch(() => ''));
	await c.p.reload(); await c.p.waitForFunction(() => window.pumzaka?.pantalla === 'menu'); prueba('al recargar sigues adentro', await c.cuenta());
	const d = await abre(390, 844, true);
	await d.p.evaluate(() => { window.pumzaka.ajustes.nombre = 'Tamborito'; }); await d.p.click('.tuyo'); await d.hoja('Cuenta'); await d.p.click('text=Crear cuenta'); await d.cuenta();
	const mio = await a.p.evaluate(() => window.pumzaka.perfil.cuenta.codigo);
	await d.hoja('Amigos'); await d.p.fill('#amigo', mio); await d.p.click('form .si'); await d.p.waitForFunction(() => window.pumzaka.perfil.amigos?.pedidos.length === 1);
	await a.hoja('Amigos'); await a.p.waitForSelector('text=Quiere ser tu amigo'); await a.foto('perfil-piden'); await a.cabe('amigos');
	await a.p.click('text=Aceptar'); await a.p.waitForFunction(() => window.pumzaka.perfil.amigos.amigos.length === 1);
	await d.p.click('.caja footer .boton'); await d.p.click('text=Con amigos'); await d.p.waitForFunction(() => window.pumzaka.pantalla === 'jugando', null, { timeout: 15000 });
	await a.p.evaluate(() => window.pumzaka.perfil.verAmigos()); await a.p.waitForSelector('text=Jugando ahora'); await a.foto('perfil-amigos');
	await a.p.click('.gente .si'); await a.p.waitForFunction(() => window.pumzaka.pantalla === 'jugando', null, { timeout: 15000 });
	prueba('un amigo entra a la partida del otro', await a.p.evaluate(() => window.pumzaka.p.jugadores.filter((q) => !q.bot).length) === 2);
	await a.p.evaluate(() => window.pumzaka.salir()); await a.p.waitForSelector('.tuyo'); await a.p.click('.tuyo'); await a.hoja('Cuenta');
	await a.p.click('text=Borrar mi cuenta'); await a.p.waitForTimeout(150); await a.foto('perfil-borrar'); await a.cabe('borrar'); await a.p.click('text=Sí, borrar todo');
	await a.p.waitForFunction(() => !window.pumzaka.perfil.cuenta, null, { timeout: 8000 });
	await c.p.reload(); await c.p.waitForFunction(() => window.pumzaka?.pantalla === 'menu' && !window.pumzaka.perfil.buscando); prueba('al borrar la cuenta se va de todos los aparatos', await c.p.evaluate(() => !window.pumzaka.perfil.cuenta && window.pumzaka.perfil.nivel.nivel === 1));
	await d.p.evaluate(() => window.pumzaka.perfil.verAmigos()); prueba('y desaparece de sus amigos', await d.p.evaluate(() => window.pumzaka.perfil.amigos.amigos.length === 0));
	prueba('sin errores', errores.length === 0, errores.slice(0, 3).join(' | '));
	casa.kill();
}
// La entrada de quien nunca ha venido, y el juego en inglés en todas las medidas.
if (toca('entrada')) {
	console.log('\nentrada e inglés'); const errores = [];
	for (const [w, h, tactil] of [[320, 568, true], [390, 844, true], [780, 360, true], [1280, 720, false]]) {
		const c = await contexto(tactil ? { viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA } : { viewport: { width: w, height: h } }), p = await c.newPage(), k = await c.newCDPSession(p);
		p.on('pageerror', (e) => errores.push(e.message));
		await p.goto('http://localhost:8123/'); await p.waitForSelector('.estreno', { timeout: 20000 }); await p.waitForTimeout(700);
		if (process.env.FOTOS_EN_REGISTRO) console.log(`FOTO entrada-${w} ${(await p.screenshot({ type: 'jpeg', quality: 45, scale: 'css' })).toString('base64')}`);
		prueba(`entra jugando a ${w}`, await p.locator('.hud .vida').innerText().then((t) => /100/.test(t)));
		await p.waitForTimeout(3000); prueba('nadie lo toca mientras mira', await p.locator('.estreno').count() === 1 && /100/.test(await p.locator('.hud .vida').innerText()));
		if (tactil) { const y = h * 0.7; await k.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 60, y, id: 1 }] }); for (let i = 1; i < 8; i++) { await k.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 60, y: y - i * 9, id: 1 }] }); await p.waitForTimeout(40); } await p.waitForTimeout(300); await k.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
		else { await p.keyboard.down('w'); await p.waitForTimeout(400); await p.keyboard.up('w'); }
		prueba('al moverse empieza', await p.waitForSelector('.estreno', { state: 'detached', timeout: 5000 }).then(() => true, () => false));
		await p.reload(); await p.waitForSelector('#jugar'); prueba('la segunda vez abre el menú', await p.locator('.estreno').count() === 0);
		await c.close();
	}
	for (const [w, h, tactil] of [[320, 568, true], [360, 780, true], [390, 844, true], [780, 360, true], [1280, 720, false]]) {
		const c = await contexto({ locale: 'en-US', viewport: { width: w, height: h }, ...(tactil ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA } : {}) }), p = await c.newPage();
		p.on('pageerror', (e) => errores.push(e.message));
		const foto = async (n) => { if (process.env.FOTOS_EN_REGISTRO) console.log(`FOTO ${n}-${w} ${(await p.screenshot({ type: 'jpeg', quality: 45, scale: 'css' })).toString('base64')}`); };
		const cabe = async (n) => { const l = await p.evaluate(() => [...document.querySelectorAll('button, .caja p, .armario p, .titulo span')].filter((q) => { const r = q.getBoundingClientRect(); return r.width && (q.scrollWidth > q.clientWidth + 1 || (q.tagName === 'BUTTON' && q.scrollHeight > q.clientHeight + 3) || r.left < -1 || r.right > innerWidth + 1); }).map((q) => q.textContent.trim().slice(0, 24))); prueba(`en inglés cabe ${n} a ${w}`, l.length === 0, l.join(', ')); };
		await p.goto('http://localhost:8123/#prueba'); await p.waitForFunction(() => window.pumzaka?.pantalla === 'menu' && /Play/.test(document.querySelector('#jugar')?.textContent ?? '')); await foto('en-menu'); await cabe('el menú');
		await p.click('#modos'); await p.waitForTimeout(200); await foto('en-escoger'); await cabe('escoger'); await p.evaluate(() => [...document.querySelectorAll('button')].filter((q) => q.textContent.trim() === 'Done').at(-1).click());
		await p.click('text=Wardrobe'); await p.waitForTimeout(200); await cabe('el armario'); await p.evaluate(() => (window.pumzaka.armario = 'carro')); await p.waitForTimeout(200); await cabe('los carros'); await p.evaluate(() => (window.pumzaka.armario = ''));
		await p.click('text=Settings'); await p.waitForTimeout(200); await foto('en-ajustes'); await cabe('los ajustes'); await p.evaluate(() => [...document.querySelectorAll('button')].filter((q) => q.textContent.trim() === 'Done').at(-1).click());
		await p.evaluate(() => { const j = window.pumzaka; j.ajustes.modo = 'territorios'; j.jugar(); }); await p.waitForTimeout(1500); await foto('en-juego'); await sueltos(p, w, 'en inglés');
		await c.close();
	}
	prueba('sin errores', errores.length === 0, errores.slice(0, 3).join(' | '));
}
// La tienda, con una cuenta NiniDev20 de mentira: probarse, entrar, pagar monedas, volver, comprar, ponérsela y devolver.
if (toca('tienda')) {
	console.log('\ntienda');
	const casa = spawn('bun', ['pruebas/cuenta-falsa.ts', ...(process.env.ARTE ? [process.env.ARTE] : [])], { env: { ...process.env, PUERTO: '8126' }, stdio: ['ignore', 'ignore', 'inherit'] }), errores = [], URLJ = 'http://localhost:8126/pumzaka/';
	for (let i = 0; i < 50; i++) { if (await fetch(URLJ).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 200)); }
	for (const [w, h, tactil] of [[320, 568, true], [360, 780, true], [390, 844, true], [780, 360, true], [1280, 720, false]]) {
		const c = await contexto(tactil ? { viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA } : { viewport: { width: w, height: h } }), p = await c.newPage();
		p.on('pageerror', (e) => errores.push(e.message));
		const foto = async (n) => { if (process.env.FOTOS_EN_REGISTRO) console.log(`FOTO ${n}-${w} ${(await p.screenshot({ type: 'jpeg', quality: 45, scale: 'css' })).toString('base64')}`); };
		const espera = (f, a, ms = 25000) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false), pie = () => p.locator('.tienda footer').innerText(), texto = () => p.locator('.tienda').innerText();
		const cabe = async (n) => { const l = await p.evaluate(() => [...document.querySelectorAll('.tienda button, .tienda a, .tienda p, .tienda li, .tienda .dentro, .tienda header, .tienda h2, .saldo, .tienda footer, .tienda footer > span, .titulo button')].filter((q) => { const r = q.getBoundingClientRect(); return q.scrollWidth > q.clientWidth + 1 || (/^(BUTTON|A)$/.test(q.tagName) && q.scrollHeight > q.clientHeight + 2) || r.left < -1 || r.right > innerWidth + 1; }).map((q) => q.tagName + ' ' + q.textContent.trim().slice(0, 24))); prueba(`cabe ${n} a ${w}`, l.length === 0, l.join(', ')); };
		await p.goto(URLJ + '#prueba'); await p.waitForSelector('#tienda'); await foto('tienda-menu'); await cabe('el menú');
		await p.click('#tienda'); await p.waitForSelector('.pintas em'); await p.waitForTimeout(500); await foto('tienda-vitrina'); await cabe('la vitrina');
		prueba('te la pruebas sin cuenta', await p.evaluate(() => window.pumzaka.prueba.gala[0] === 10 && window.pumzaka.ajustes.gala[0] < 10));
		prueba('al lado de las monedas dice cuánto es en dólares', /\$2\.99/.test(await pie()), await pie());
		await p.click('.tienda >> text=En el carro'); await p.waitForTimeout(500); await foto('tienda-carro'); await cabe('el carro');
		await p.click('#entrar'); prueba('entras a tu cuenta y vuelves a la tienda', await espera(() => document.querySelector('#saldo')?.textContent === '0'));
		await p.click('.pintas button:nth-child(3)'); await p.click('#comprar'); await foto('tienda-confirmar'); await cabe('confirmar');
		prueba('antes de comprar se dice qué es, cuánto y cómo se devuelve', /Volcán/.test(await texto()) && /\$2\.99/.test(await texto()) && /te faltan 250/.test(await texto()) && /devuelves/.test(await texto()), await texto());
		await p.click('.tienda footer >> text=Más ninarios'); await foto('tienda-monedas'); await cabe('las monedas'); prueba('están los cinco paquetes', await p.locator('.bolsas button').count() === 5);
		if (w === 320) { await p.click('.bolsas button:nth-child(2)'); await p.waitForURL(/\/pago/); await p.click('text=Cancelar'); prueba('si no pagas no llega nada', await espera(() => document.querySelector('#saldo')?.textContent === '0')); await p.click('#monedas'); }
		await p.click('.bolsas button:nth-child(2)'); await p.waitForURL(/\/pago/); await p.click('text=Hacer como');
		prueba('al volver ya tienes tus monedas', await espera(() => document.querySelector('#saldo')?.textContent === '500' && /Llegaron 500 ninarios/.test(document.querySelector('.tienda footer')?.textContent ?? '')), await pie().catch(() => '')); await foto('tienda-llegaron'); await cabe('las monedas nuevas');
		prueba('la dirección queda limpia', !/monedas|tienda/.test(p.url()), p.url());
		await p.click('.pintas button:nth-child(3)'); await p.click('#comprar'); await p.click('#pagar');
		prueba('la compras y se descuenta', await espera(() => /Ya es tuya/.test(document.querySelector('.tienda footer')?.textContent ?? '') && document.querySelector('#saldo')?.textContent === '250'), await pie()); prueba('y la sigues viendo puesta', await p.evaluate(() => window.pumzaka.prueba?.gala[0] === 12)); await foto('tienda-tuya'); await cabe('ya es tuya');
		await p.click('.tienda footer >> text=Ponérmela'); prueba('la llevas puesta', await p.evaluate(() => window.pumzaka.ajustes.gala[0] === 12));
		await p.reload(); await p.waitForSelector('#tienda'); prueba('al volver otro día sigue puesta', await p.evaluate(() => window.pumzaka.yo === undefined || window.pumzaka.perfil.compradas.includes('volcan')) && await espera(() => window.pumzaka.perfil.monedero && window.pumzaka.ajustes.gala[0] === 12));
		await p.click('#tienda'); await p.click('.tienda >> text=Mis compras'); await p.waitForTimeout(200); await foto('tienda-recibo'); await cabe('tus compras');
		await p.click('text=/^Devolver, hasta/'); await cabe('devolver'); await p.click('text=/^Sí, devolver/'); prueba('se devuelve sola y vuelven las monedas', await espera(() => document.querySelector('#saldo')?.textContent === '500' && !/Volcán/.test(document.querySelector('.tienda .dentro')?.textContent ?? ''))); await foto('tienda-devuelta');
		prueba('y ya no se lleva', await espera(() => !window.pumzaka.perfil.compradas.length));
		await c.close();
	}
	prueba('sin errores', errores.length === 0, errores.slice(0, 3).join(' | '));
	casa.kill();
}
// El pase: se ve entero sin pagar, se prueba, se recoge lo libre, se compra con monedas, se recoge lo atrasado y se lleva puesto.
if (toca('pase')) {
	console.log('\npase');
	const casa = spawn('bun', ['pruebas/cuenta-falsa.ts', ...(process.env.ARTE ? [process.env.ARTE] : [])], { env: { ...process.env, PUERTO: '8127' }, stdio: ['ignore', 'ignore', 'inherit'] }), errores = [], RAIZ = 'http://localhost:8127', URLJ = RAIZ + '/pumzaka/';
	for (let i = 0; i < 50; i++) { if (await fetch(URLJ).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 200)); }
	const dia = (n) => fetch(`${RAIZ}/dia?n=${n}`);
	for (const [w, h, tactil] of [[320, 568, true], [360, 780, true], [390, 844, true], [780, 360, true], [1280, 720, false]]) {
		const c = await contexto(tactil ? { viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA } : { viewport: { width: w, height: h } }), p = await c.newPage();
		p.on('pageerror', (e) => errores.push(e.message));
		const foto = async (n) => { if (process.env.FOTOS_EN_REGISTRO) console.log(`FOTO ${n}-${w} ${(await p.screenshot({ type: 'jpeg', quality: 45, scale: 'css' })).toString('base64')}`); };
		const espera = (f, a, ms = 25000) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false), pie = () => p.locator('.pase footer').innerText(), texto = () => p.locator('.pase').innerText();
		const cabe = async (n) => { const l = await p.evaluate(() => [...document.querySelectorAll('.pase button, .pase a, .pase p, .pase li, .pase .dentro, .pase header, .pase h2, .pase footer, .pase footer > span, .titulo button')].filter((q) => { const r = q.getBoundingClientRect(); return q.scrollWidth > q.clientWidth + 1 || (/^(BUTTON|A)$/.test(q.tagName) && q.scrollHeight > q.clientHeight + 2) || (!q.closest('.pista') && (r.left < -1 || r.right > innerWidth + 1)); }).map((q) => q.tagName + ' ' + q.textContent.trim().slice(0, 24))); prueba(`cabe ${n} a ${w}`, l.length === 0, l.join(', ')); };
		if (w === 320) { await dia(0); await p.goto(URLJ + '#prueba'); await p.waitForSelector('#tienda'); prueba('sin temporada no hay pase', await p.locator('#pase').count() === 0); }
		await dia(7); await p.goto(URLJ + '#prueba'); await p.reload(); await p.waitForSelector('#pase'); await foto('pase-menu'); await cabe('el menú con el pase');
		await p.click('#pase'); await p.waitForSelector('.pase .dias button'); await p.waitForTimeout(500); await foto('pase-calendario'); await cabe('el calendario');
		prueba('sin cuenta se ven los treinta premios y los diez libres', await p.locator('.dias').first().locator('button').count() === 10 && await p.locator('.dias').nth(1).locator('button').count() === 30 && /Día 7 de 30/.test(await texto()) && await p.locator('#conseguir, #recoger').count() === 0);
		await p.click('.pase .meta');
		prueba('el premio final se alcanza de un salto y las dos filas coinciden', await p.evaluate(() => {
			const filas = document.querySelectorAll('.pase .dias'), fin = filas[1].lastElementChild, r = fin.getBoundingClientRect(), pista = document.querySelector('.pista').getBoundingClientRect();
			return fin.getAttribute('aria-pressed') === 'true' && r.right <= pista.right + 1 && r.left >= pista.left - 1 && [...filas[0].children].every((q,i) => Math.abs(q.getBoundingClientRect().left - filas[1].children[i].getBoundingClientRect().left) < 1);
		}));
		await p.click('.dias:not(.libre) button[aria-label^="Día 30:"]'); await p.waitForTimeout(400); prueba('el último se prueba en 3D antes de pagar', await p.evaluate(() => window.pumzaka.prueba.gala[0] === 26 && window.pumzaka.ajustes.gala[0] < 10) && /Última noche/.test(await p.locator('.pase aside strong').innerText()), await texto()); await foto('pase-ultimo');
		await p.click('.dias button[aria-label^="Día 3:"]'); await p.waitForTimeout(400); prueba('y una muda también', await p.evaluate(() => window.pumzaka.prueba.aspecto === 18)); await foto('pase-muda');
		await p.click('.dias button[aria-label^="Día 5:"]'); await p.waitForTimeout(300); await foto('pase-efecto');
		await p.click('#entrar'); prueba('entras a tu cuenta y vuelves al pase, con lo libre listo', await espera(() => /Recoger 3/.test(document.querySelector('#recoger')?.textContent ?? ''))); await cabe('listo para recoger');
		await p.click('#recoger'); prueba('se recoge lo de los días que no entraste', await espera(() => /Recogiste 3 premios/.test(document.querySelector('.pase footer')?.textContent ?? '') && !document.querySelector('#recoger')), await pie()); await foto('pase-libre'); await cabe('lo libre recogido');
		prueba('los precios distinguen las dos compras del saldo', /500 ninarios/.test(await p.innerText('#conseguir')) && /\$4\.99/.test(await p.innerText('#directo')) && /50 ninarios/.test(await p.innerText('.pase .saldo')));
		await p.click('#directo');
		prueba('Tebex no usa el saldo', await p.locator('#ir-tebex').isVisible() && await p.locator('#mas, #pagar').count() === 0);
		await p.click('.pase footer .otro');
		await p.click('#conseguir'); await p.waitForTimeout(200); prueba('la compra anuncia la pintura exclusiva', (await p.locator('.pase').innerText()).includes('Fundador')); await foto('pase-confirmar'); await cabe('confirmar el pase');
		prueba('antes de comprar se dice cuánto, que no caduca, que no se renueva y cómo se devuelve', await p.locator('#ir-tebex').count() === 0 && /te faltan 450/.test(await texto()) && /no caducan/.test(await texto()) && /no se renueva/.test(await texto()) && /Con ninarios puedes devolverlo en 7 días/.test(await texto()), await texto());
		await p.click('#mas'); await p.click('.bolsas button:nth-child(2)'); await p.waitForURL(/\/pago/); await p.click('text=Hacer como');
		prueba('las monedas del pase no se confunden con un pago', await espera(() => document.querySelector('#saldo')?.textContent === '550' && /Llegaron 500 ninarios/.test(document.querySelector('.tienda footer')?.textContent ?? '')));
		await p.click('.tienda footer >> text=Listo'); await p.click('#pase'); await p.click('#conseguir'); await p.click('#pagar');
		prueba('al comprarlo se junta lo de los siete días', await espera(() => /Recoger 7/.test(document.querySelector('#recoger')?.textContent ?? '') && /El pase es tuyo/.test(document.querySelector('.pase footer')?.textContent ?? '')), await pie()); prueba('y sigues viendo lo que mirabas', await p.evaluate(() => window.pumzaka.armario === '' || !!window.pumzaka.prueba)); await foto('pase-comprado'); await cabe('el pase comprado');
		await p.click('.dias button[aria-label^="Día 7:"]'); prueba('se avisa que al recoger ya no se devuelve', /ya no lo puedes devolver/.test(await pie()), await pie()); await cabe('el aviso');
		await p.click('.pase footer >> text=Listo'); await p.click('#tienda'); await p.click('.tienda >> text=Mis compras'); prueba('en tus compras sale el pase y no los premios', /Pase Pumzaka/.test(await p.locator('.tienda').innerText()) && !/espray|muda/i.test(await p.locator('.tienda .dentro').innerText()) && await p.locator('text=/^Devolver, hasta/').count() === 1);
		await p.click('.tienda footer >> text=Listo'); prueba('el menú dice cuántos te esperan', /7/.test(await p.locator('#pase em').innerText())); await foto('pase-esperan'); await cabe('el menú con premios');
		await p.click('#pase'); await p.click('#recoger'); prueba('los recoges todos', await espera(() => window.pumzaka.perfil.pase.recogidos.length === 10 && window.pumzaka.perfil.monedero.cuenta.saldo === 100)); await p.waitForTimeout(300); await foto('pase-recogido'); await cabe('todo recogido');
		await p.click('.pase footer >> text=Listo'); await p.click('text=Armario'); await p.click('.hojas >> text=Espray'); await p.click('.armario >> text=Globo de agua'); await p.click('.hojas >> text=Armas'); await p.click('.armario >> text=Fundador'); await p.waitForTimeout(300); await foto('pase-armario');
		prueba('en el armario están los tuyos y no los que faltan', await p.evaluate(() => window.pumzaka.ajustes.gala[8] === 10 && window.pumzaka.ajustes.gala.includes(21)) && !/Murga|Carroza/.test(await p.locator('.armario').innerText()), await p.locator('.armario .dentro').innerText());
		await dia(365); await p.reload(); await p.waitForSelector('#pase'); await p.click('#pase'); prueba('un año después, lo tuyo te espera', await espera(() => /Día 30 de 30/.test(document.querySelector('#dia')?.textContent ?? '') && /Recoger 30/.test(document.querySelector('#recoger')?.textContent ?? '')), await texto()); await foto('pase-final'); await cabe('el final');
		await p.click('#recoger'); prueba('y al recogerlo queda puesto lo que llevabas', await espera(() => window.pumzaka.perfil.compradas.includes('pinta-26') && window.pumzaka.ajustes.gala[8] === 10));
		await c.close();
	}
	prueba('sin errores', errores.length === 0, errores.slice(0, 3).join(' | '));
	casa.kill();
}
// La cuenta NiniDev20: entrar desde el menú, volver, y que lo ganado pase de un aparato a otro.
if (toca('sesion')) {
	console.log('\nsesión'); const errores = [];
	const abre = async (w, h, tactil, locale = 'es-PA') => {
		const c = await contexto({ locale, viewport: { width: w, height: h }, ...(tactil ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA } : {}) }), p = await c.newPage(); p.on('pageerror', (e) => errores.push(e.message));
		await p.goto('http://localhost:8123/nini#prueba'); await p.waitForFunction(() => window.pumzaka?.pantalla === 'menu' && window.pumzaka.perfil.nini === null);
		return { c, p, w, espera: (f, a) => p.waitForFunction(f, a, { timeout: 8000 }).then(() => true, () => false), foto: async (n) => { if (process.env.FOTOS_EN_REGISTRO) console.log(`FOTO ${n}-${w} ${(await p.screenshot({ type: 'jpeg', quality: 45, scale: 'css' })).toString('base64')}`); } };
	};
	const cabe = async (q, n) => { const l = await q.p.evaluate(() => { const v = [...document.querySelectorAll('main button, main a, main input, .logo, .caja a, .caja p, .caja button')].map((e) => ({ e, r: e.getBoundingClientRect() })).filter((x) => x.r.width), m = []; for (const [i, a] of v.entries()) { const t = (a.e.textContent.trim() || a.e.id).slice(0, 18); if (a.r.left < -1 || a.r.right > innerWidth + 1 || a.r.top < -1) m.push(t + ' se sale'); if (!a.e.closest('.caja')) for (const o of v.slice(i + 1)) if (!o.e.closest('.caja') && !a.e.contains(o.e) && Math.min(a.r.right, o.r.right) - Math.max(a.r.left, o.r.left) > 6 && Math.min(a.r.bottom, o.r.bottom) - Math.max(a.r.top, o.r.top) > 6) m.push(`${t} con ${(o.e.textContent.trim() || o.e.id).slice(0, 18)}`); } return m; }); prueba(`todo cabe a ${q.w}: ${n}`, l.length === 0, l.join(', ')); };
	const entra = async (q, quien) => { await q.p.click('#cuenta'); await q.p.waitForURL(/\/cuenta\?volver=pumzaka$/); await q.p.evaluate((n) => entra(n), quien); await q.p.waitForFunction(() => window.pumzaka?.perfil.nini); };
	const xp = (q) => q.p.evaluate(() => window.pumzaka.perfil.progreso.xp);
	for (const [w, h, tactil] of [[320, 568, true], [360, 780, true], [390, 844, true], [780, 360, true], [1280, 720, false]]) {
		const q = await abre(w, h, tactil); await q.p.waitForTimeout(400); await q.foto('sesion-sin'); prueba(`el botón se ve a ${w}`, /Iniciar sesión/.test(await q.p.locator('#cuenta').innerText())); await cabe(q, 'sin entrar');
		await q.p.click('.tuyo'); await q.p.waitForTimeout(150); await q.foto('sesion-nivel'); await cabe(q, 'tu nivel'); await q.p.click('.caja footer .boton');
		await entra(q, 'Maximiliana del Carmen'); await q.p.waitForTimeout(400); await q.foto('sesion-con'); prueba('sale tu nombre', /Maximiliana/.test(await q.p.locator('#cuenta').innerText())); await cabe(q, 'con un nombre largo'); await q.c.close();
	}
	const a = await abre(390, 844, true), b2 = await abre(1280, 720, false);
	const parte = (q, bajas) => q.p.evaluate((n) => window.pumzaka.perfil.partida({ modo: 'todos', bajas: n, cabezas: 0, lejos: 0, con: {}, capturas: 0, oleadas: 0, jefes: 0, baila: 0, segundos: 200, termina: true, gana: false, puesto: 4 }), bajas);
	await parte(a, 20); await parte(a, 20); await parte(b2, 9); const xa = await xp(a), xb = await xp(b2);
	await a.p.fill('#nombre', 'Yuyito'); await a.p.press('#nombre', 'Tab');
	await entra(a, 'Yuya'); prueba('lo ganado antes de entrar pasa a la cuenta', await a.espera(() => window.pumzaka.perfil.guardado) && (await xp(a)) === xa);
	await entra(b2, 'Yuya'); prueba('en el otro aparato se suma todo', await b2.espera((n) => window.pumzaka.perfil.progreso.xp === n, xa + xb), `${await xp(b2)} de ${xa + xb}`); prueba('y sale tu apodo', await b2.p.inputValue('#nombre') === 'Yuyito');
	await a.p.reload(); prueba('recargar no lo cuenta dos veces', await a.espera((n) => window.pumzaka?.perfil.guardado && window.pumzaka.perfil.progreso.xp === n, xa + xb), `${await xp(a)}`);
	await a.c.clearCookies(); await a.p.reload(); prueba('si se cierra la sesión, lo ganado sigue aquí', await a.espera(() => window.pumzaka?.perfil.nini === null) && (await xp(a)) === xa + xb && /Iniciar sesión/.test(await a.p.locator('#cuenta').innerText()));
	const i = await abre(320, 568, true, 'en-US'); await i.p.waitForTimeout(300); prueba('en inglés también', /Sign in/.test(await i.p.locator('#cuenta').innerText())); await cabe(i, 'en inglés');
	prueba('sin errores', errores.length === 0, errores.slice(0, 3).join(' | '));
}
// Llegar a la plataforma desde el menú, la pausa y el final, sin perder nada por accidente.
if (toca('salida')) {
	console.log('\nsalida'); const errores = [];
	for (const [w, h, tactil, locale] of [[320, 568, true, 'es-PA'], [360, 780, true, 'en-US'], [390, 844, true, 'es-PA'], [780, 360, true, 'es-PA'], [1280, 720, false, 'es-PA']]) {
		const en = locale === 'en-US', c = await contexto({ locale, viewport: { width: w, height: h }, ...(tactil ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA } : {}) }), p = await c.newPage(); p.on('pageerror', (e) => errores.push(e.message));
		const espera = (f, a) => p.waitForFunction(f, a, { timeout: 9000 }).then(() => true, () => false), foto = async (n) => { if (process.env.FOTOS_EN_REGISTRO) console.log(`FOTO salida-${n}-${w} ${(await p.screenshot({ type: 'jpeg', quality: 45, scale: 'css' })).toString('base64')}`); };
		// Con `todo`, lo que se ve entero sin arrastrar; nada tapado por otra cosa y nada de menos de 44 px.
		const bien = async (n, donde) => { await p.waitForTimeout(150); await foto(n); const l = await p.evaluate((d) => { const m = [], v = [...document.querySelectorAll(d)].map((e) => { let r = e.getBoundingClientRect(); if (/^H\d/.test(e.tagName)) { /* Las letras, no el renglón: el del letrero es más alto y va de lado a lado. */ const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(), m = (q.top + q.bottom) / 2, a = q.height * 0.4; r = { left: q.left, right: q.right, top: m - a, bottom: m + a, width: q.width, height: a * 2 }; } return { e, r, t: (e.textContent.trim() || e.id).slice(0, 20) }; }).filter((x) => x.r.width); for (const [i, a] of v.entries()) { if (a.r.left < -1 || a.r.right > innerWidth + 1 || a.r.top < -1 || a.r.bottom > innerHeight + 1) m.push(a.t + ' se sale'); if (a.e.scrollWidth > a.e.clientWidth + 1) m.push(a.t + ' no cabe'); if (['mas', 'nini', 'irme'].includes(a.e.id) && a.r.height < 44) m.push(a.t + ' es chico'); for (const o of v.slice(i + 1)) if (!a.e.contains(o.e) && Math.min(a.r.right, o.r.right) - Math.max(a.r.left, o.r.left) > 3 && Math.min(a.r.bottom, o.r.bottom) - Math.max(a.r.top, o.r.top) > 3) m.push(`${a.t} con ${o.t}`); } return m; }, donde); prueba(`cabe a ${w}: ${n}`, l.length === 0, l.join(', ')); };
		const vuelve = async () => { await p.goto('http://localhost:8123/nini#prueba'); await p.waitForFunction(() => window.pumzaka?.pantalla === 'menu' && window.pumzaka.perfil.nini === null); await p.waitForTimeout(300); }, juega = async () => { await p.evaluate(() => { const j = window.pumzaka; j.ajustes.modo = 'todos'; j.ajustes.mapa = 'patio'; j.jugar(); }); await espera(() => window.pumzaka.pantalla === 'jugando'); };
		await vuelve(); await bien('menu', 'main button, main a, main input'); prueba('el letrero no toca la salida', await p.evaluate(() => { const l = [...document.querySelectorAll('main h1 span')].at(-1).getBoundingClientRect(), m = document.querySelector('#mas').getBoundingClientRect(); return l.right <= m.left + 1 || l.top >= m.bottom; }));
		prueba('dice a dónde va', (await p.locator('#mas').innerText()).trim() === (en ? 'More games' : 'Más juegos') && await espera(() => document.querySelector('#mas img')?.naturalWidth > 0));
		if (tactil) await p.tap('#mas'); else { await p.focus('#mas'); await p.keyboard.press('Enter'); } prueba('el menú lleva a los juegos', await p.waitForURL('**/recreo/', { timeout: 6000 }).then(() => true, () => false)); await p.goBack(); prueba('y con atrás se vuelve', await espera(() => window.pumzaka?.pantalla === 'menu'));
		await vuelve(); await juega(); await p.evaluate(() => window.pumzaka.pausar()); await p.waitForSelector('#nini'); await bien('pausa', '.caja button, .caja h2');
		await p.click('#nini'); await p.waitForSelector('#irme'); await bien('confirmar', '.velo button, .velo h2, .velo p'); prueba('no se va sin preguntar', p.url().includes('/nini') && await p.evaluate(() => window.pumzaka.pantalla === 'pausa'));
		if (tactil) await p.tap('.velo .boton'); else await p.keyboard.press('Escape'); prueba('quedarte te deja en la partida', await espera(() => !document.querySelector('#irme') && window.pumzaka.pantalla === 'pausa'));
		await p.evaluate(() => { window.pumzaka.cuaderno.r.bajas = 9; });
		await p.click('#nini'); await p.click('#irme'); prueba('la pausa lleva a los juegos', await p.waitForURL('**/recreo/', { timeout: 6000 }).then(() => true, () => false)); prueba('y lo ganado queda guardado', await p.evaluate(() => JSON.parse(localStorage.getItem('pumzaka.progreso') ?? '{}').xp > 0));
		await vuelve(); await juega(); await p.evaluate(() => { window.pumzaka.p.queda = 0.05; }); await espera(() => window.pumzaka.pantalla === 'fin'); await p.waitForTimeout(400); await bien('fin', 'section h2, .caja .fila button, #mas');
		await p.click('#mas'); prueba('al terminar también', await p.waitForURL('**/recreo/', { timeout: 6000 }).then(() => true, () => false)); await c.close();
	}
	prueba('sin errores', errores.length === 0, errores.slice(0, 3).join(' | '));
}
// Las ligas, con siete rivales simulados que también tienen cuenta.
if (toca('ligas')) {
	console.log('\nligas');
	const datos = `${tmpdir()}/pumzaka-ligas-${process.pid}.db`, casa = spawn('bun', ['herramientas/ensayo-liga.ts', '7', 'dedos'], { env: { ...process.env, PUERTO: '8125', CUENTAS: datos, POR_IP: '99' }, stdio: ['pipe', 'pipe', 'inherit'] });
	let sale = ''; casa.stdout.on('data', (d) => (sale += d));
	for (let i = 0; i < 80 && !/SESION \S+\n/.test(sale); i++) await new Promise((r) => setTimeout(r, 250));
	const sesion = /SESION (\S+)/.exec(sale)?.[1] ?? '', errores = [], abre = async (w, h, tactil, con = false) => {
		const c = await contexto(tactil ? { viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: UA } : { viewport: { width: w, height: h } }), p = await c.newPage(), k = await c.newCDPSession(p);
		await k.send('WebAuthn.enable');
		await k.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
		p.on('pageerror', (e) => errores.push(e.message));
		if (con) await c.addInitScript((s) => localStorage.setItem('pumzaka.sesion', s), sesion);
		await p.goto('http://localhost:8125/#prueba'); await p.waitForFunction(() => window.pumzaka?.pantalla === 'menu');
		const foto = async (n) => { if (process.env.FOTOS_EN_REGISTRO) console.log(`FOTO ${n}-${w} ${(await p.screenshot({ type: 'jpeg', quality: 45, scale: 'css' })).toString('base64')}`); };
		const cabe = async (n) => { const l = await p.evaluate(() => [...document.querySelectorAll('.caja button, .caja p, .caja li, .caja strong, .caja .dentro, .caja footer span, .titulo button, .entrando p')].filter((q) => { const r = q.getBoundingClientRect(); return q.scrollWidth > q.clientWidth + 1 || (q.tagName === 'BUTTON' && q.scrollHeight > q.clientHeight + 2) || r.left < -1 || r.right > innerWidth + 1; }).map((q) => q.textContent.trim().slice(0, 24))); prueba(`cabe ${n} a ${w}`, l.length === 0, l.join(', ')); };
		const espera = (f, ms = 90000) => p.waitForFunction(f, null, { timeout: ms }).then(() => true, () => false);
		return { p, foto, cabe, espera };
	};
	const a = await abre(320, 568, true);
	await a.p.evaluate(() => (window.pumzaka.ajustes.nombre = 'Yuyito'));
	await a.p.click('#ligas'); await a.p.waitForTimeout(200); await a.foto('ligas-sin-cuenta'); await a.cabe('ligas sin cuenta');
	await a.p.click('text=Crear cuenta'); await a.p.click('.caja .dentro >> text=Crear cuenta'); prueba('de las ligas se llega a crear la cuenta', await a.espera(() => window.pumzaka.perfil.cuenta, 8000));
	await a.p.click('.caja footer .boton'); await a.p.click('#ligas'); await a.p.waitForSelector('#buscar'); await a.foto('ligas-nueva'); await a.cabe('ligas al empezar');
	prueba('se dice cuántas partidas faltan', /Te faltan 5 partidas/.test(await a.p.locator('.caja').innerText()));
	await a.p.click('.hojas button:nth-child(2)'); prueba('la de mouse no se busca desde un celular', await a.p.locator('#buscar').count() === 0); await a.p.click('.hojas button:nth-child(1)');
	await a.p.click('#buscar'); prueba('entra a la fila', await a.espera(() => window.pumzaka.red?.hay > 0, 8000)); await a.foto('ligas-fila'); await a.cabe('la fila');
	prueba('encuentra rivales', await a.espera(() => window.pumzaka.pantalla === 'jugando'), await a.p.evaluate(() => JSON.stringify(window.pumzaka.red)));
	prueba('son cuatro contra cuatro, sin bots', await a.p.evaluate(() => { const l = window.pumzaka.p.jugadores; return l.length === 8 && !l.some((q) => q.bot) && l.filter((q) => q.equipo === 0).length === 4; }));
	await a.p.waitForTimeout(700); await a.foto('ligas-juego');
	prueba('el teclado no cuenta en la liga de celular', await (async () => { await a.p.keyboard.down('w'); await a.p.waitForTimeout(400); const r = await a.p.evaluate(() => window.pumzaka.aparato === 'tactil' && window.pumzaka.controles.leer(0.016, 0, 3).mz === 0); await a.p.keyboard.up('w'); return r; })());
	await a.p.evaluate(() => window.pumzaka.pausar()); await a.p.click('.caja .fila >> text=Salir'); await a.p.waitForSelector('[role=alert]'); await a.foto('ligas-irse'); await a.cabe('el aviso de irse');
	prueba('el primer toque en Salir solo avisa', await a.p.evaluate(() => window.pumzaka.pantalla === 'pausa')); await a.p.click('text=Seguir');
	casa.stdin.write('acaba\n');
	prueba('al terminar se ve la colocación', await a.espera(() => window.pumzaka.pantalla === 'fin' && window.pumzaka.cambio, 20000) && /Colocación: 1 de 5/.test(await a.p.locator('.caja').innerText())); await a.p.waitForTimeout(300); await a.foto('ligas-fin'); await a.cabe('el final');
	await a.p.click('.caja .fila >> text=Salir'); prueba('la partida quedó en tu cuenta', await a.espera(() => window.pumzaka.perfil.ligas?.dedos.jugadas === 1, 8000));
	casa.stdin.write('mouse\n');
	const c = await abre(1280, 720, false, true); prueba('con liga, el menú la dice', await c.espera(() => /Pelao|Buay|Priti|Fiera|Leyenda/.test(document.querySelector('#ligas')?.textContent ?? ''), 8000), await c.p.locator('#ligas').innerText());
	await c.foto('ligas-menu'); await c.cabe('el menú'); await c.p.click('#ligas'); await c.p.waitForSelector('.tabla li'); await c.foto('ligas-tabla'); await c.cabe('la tabla');
	await c.p.click('#buscar'); prueba('la computadora también encuentra rivales', await c.espera(() => window.pumzaka.pantalla === 'jugando')); await c.p.waitForTimeout(600); await c.foto('ligas-juego');
	casa.stdin.write('acaba\n'); prueba('al terminar se ven los puntos', await c.espera(() => window.pumzaka.cambio && window.pumzaka.pantalla === 'fin', 20000) && /puntos, vas con/.test(await c.p.locator('.caja').innerText())); await c.p.waitForTimeout(300); await c.foto('ligas-fin'); await c.cabe('el final');
	casa.stdin.write('nadie\n');
	for (const [w, h] of [[320, 568], [360, 780], [390, 844], [780, 360]]) { const q = await abre(w, h, true, true); await q.espera(() => window.pumzaka.perfil.ligas, 8000); await q.p.waitForTimeout(200); await q.foto('ligas-menu'); await q.cabe('el menú'); await q.p.click('#ligas'); await q.p.waitForSelector('.tabla li'); await q.foto('ligas-tabla'); await q.cabe('la tabla'); await q.p.context().close(); }
	prueba('sin errores', errores.length === 0, errores.slice(0, 3).join(' | '));
	casa.kill();
}
await b.close();
s.close();
assert.equal(malas, 0, `${malas} pruebas malas`);
