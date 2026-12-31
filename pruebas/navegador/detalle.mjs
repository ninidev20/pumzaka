// Reproducción local del arranque y la ruta de detalle sin exigir una GPU real.
// La GPU por software se prueba sin manipular; solo la segunda prueba inyecta el permiso de calidad.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const b = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
mkdirSync('/tmp/pumzaka-fotos', { recursive: true });
try {
	for (const w of [320,390,960]) {
		const page = await b.newPage({ viewport: { width: w, height: w < 400 ? 700 : 540 }, hasTouch: w < 400, isMobile: w < 400 });
		const recursos = [], errores = [];
		page.on('request', r => { if (r.url().includes('/detalle/v1/')) recursos.push(r.url()); });
		page.on('pageerror', e => errores.push(String(e)));
		await page.goto((process.env.VIVO || 'http://127.0.0.1:4179/') + '#prueba-nueva', { waitUntil: 'commit' });
		await page.waitForFunction(() => window.pumzaka?.pantalla === 'jugando', null, { timeout: 20000 });
		const j = () => page.evaluate(() => ({ listo: window.pumzaka.medida.listo, fps: window.pumzaka.medida.fps, textura: window.pumzaka.detalleSubidas, mapa: window.pumzaka.mapa }));
		await page.waitForTimeout(1500);
		assert.equal(recursos.length, 0, 'la primera carga en software no solicita detalle');
		assert.equal((await j()).textura, 0);
		await page.screenshot({ path: '/tmp/pumzaka-fotos/base-'+w+'.png' });
		console.log(w, 'base', await j(), 'descargas', recursos.length);
		if (w === 960) {
			// Inyección exclusivamente de prueba: los FPS reales de SwiftShader no representan una GPU dedicada.
			await page.evaluate(() => { const j=window.pumzaka; j.ajustes.calidad='alta'; j.detalleEleccion='alta'; j.detalleSoftware=false; j.detalle.activo=true; j.detalle.cuadro=()=>{}; });
			await page.waitForFunction(() => window.pumzaka.detalleSubidas === 5, null, {timeout:20000});
			assert.equal(recursos.length, 5);
			await page.screenshot({ path: '/tmp/pumzaka-fotos/detalle.png' });
			await page.evaluate(() => { window.pumzaka.ajustes.calidad = 'baja'; });
			await page.waitForFunction(() => window.pumzaka.detalleSubidas === 0);
			assert.equal(await page.evaluate(() => window.pumzaka.pintor.detalle.size), 0);
			assert.equal(await page.evaluate(() => window.pumzaka.gl.getError()), 0);
			console.log('detalle: cinco archivos, retorno a la base, cero errores GL');
		}
		assert.deepEqual(errores, []);
		await page.close();
	}
} finally { await b.close(); }
