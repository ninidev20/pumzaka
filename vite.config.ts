import { cloudflare } from '@cloudflare/vite-plugin';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { mkdirSync, readdirSync, readFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** Mete el estilo y el código dentro de la página: un solo viaje a la red y ya se puede jugar.
 *  La luz de los mapas que no son el del menú va después del código: el juego arranca sin esperarla. */
function enUnaPagina(enLinea = ''): Plugin {
	return {
		name: 'pumzaka:en-una-pagina',
		apply: 'build',
		enforce: 'post',
		applyToEnvironment: (e) => e.name === 'client',
		generateBundle(_o, b) {
			const pagina = b['index.html'];
			if (pagina?.type !== 'asset') return;
			let h = String(pagina.source);
			if (enLinea) h = h.replace('<meta name="pumzaka:servidor" content="">', `<meta name="pumzaka:servidor" content="${enLinea}">`);
			const primera = readFileSync('src/arte/luz-patio.webp').toString('base64'), luces: string[] = [];
			for (const [n, a] of Object.entries(b)) {
				const t = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
				if (a.type === 'chunk' && a.isEntry) { h = h.replace(new RegExp(`<script[^>]*${t}[^>]*></script>`), ''); 
					if (/import\.meta|^export |\nexport /.test(a.code)) this.error('El código de la página no puede ser un módulo');
					const code = a.code.replace(/(["'`])data:image\/webp;base64,([A-Za-z0-9+/=]+)\1/g, (t, _q, d) => (d === primera ? t : `"luz:${luces.push(d) - 1}"`));
					h = h.replace('</body>', () => `<script>(()=>{"use strict";${code.replace(/<\/script/g, '<\\/script')}})()</script>\n${luces.map((d, i) => `<script type="text/plain" id="luz:${i}">data:image/webp;base64,${d}</script>\n`).join('')}<script type="application/json" id="idioma:en">${JSON.stringify(JSON.parse(readFileSync('src/idiomas/en.json', 'utf8'))).replace(/</g, '\\u003c')}</script>\n</body>`); delete b[n]; }
				else if (n.endsWith('.css') && a.type === 'asset') { h = h.replace(new RegExp(`<link[^>]*${t}[^>]*>`), () => `<style>${a.source}</style>`); delete b[n]; }
			}
			pagina.source = h;
		}
	};
}
const RUTA = 'pumzaka';

/** Cloudflare recibe /pumzaka/... y busca el archivo en esa misma ruta: se mueven a su subcarpeta. */
function bajoLaRuta(): Plugin {
	let salida = '';
	return {
		name: 'pumzaka:bajo-la-ruta',
		apply: 'build',
		applyToEnvironment: (e) => e.name === 'client',
		configResolved(c) { salida = c.environments.client?.build.outDir ?? c.build.outDir; },
		closeBundle: {
			order: 'post',
			handler() {
				const destino = join(salida, RUTA), piezas = readdirSync(salida).filter((f) => f !== RUTA && !f.startsWith('.') && !f.startsWith('wrangler'));
				mkdirSync(destino, { recursive: true });
				for (const f of piezas) renameSync(join(salida, f), join(destino, f));
			}
		}
	};
}
// `bun run build` deja dist/ para el servidor propio. `bun run build:cf` arma lo que va en ninidev20.dev/pumzaka.
export default defineConfig(({ mode }) => {
	const nube = mode === 'cloudflare';
	return { base: nube ? `/${RUTA}/` : './', plugins: [svelte(), enUnaPagina(nube ? `/${RUTA}/partida` : ''), ...(nube ? [cloudflare(), bajoLaRuta()] : [])], build: { target: 'es2022', modulePreload: false, assetsInlineLimit: 100000, chunkSizeWarningLimit: 900 } };
});
