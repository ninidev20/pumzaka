// Pumzaka vive en ninidev20.dev/pumzaka (mismo esquema que Noctara, Aevora y Myria). Va la página y también
// las partidas en línea: cada sala es un Durable Object y otro hace de lobby (servidor/nube.ts). Las cuentas y
// las ligas siguen necesitando el servidor propio (docs/servidor.md).
// Workers Builds: build `bun run build:cf`, deploy `bunx cf deploy`.
import { bindings, defineConfig, exports } from 'cf/config';
import * as entrypoint from './servidor/nube.ts' with { type: 'cf-worker' };

export default defineConfig({
	worker: {
		name: 'pumzaka',
		entrypoint,
		compatibilityDate: '2026-12-01',
		assets: { runWorkerFirst: ['/pumzaka/partida'] },
		exports: { Sala: exports.durableObject({ storage: 'sqlite' }), Lobby: exports.durableObject({ storage: 'sqlite' }) },
		env: {
			ASSETS: bindings.assets(),
			Sala: bindings.durableObject({ worker: 'pumzaka', exportName: 'Sala' }),
			Lobby: bindings.durableObject({ worker: 'pumzaka', exportName: 'Lobby' })
		},
		triggers: [
			{ type: 'fetch', pattern: 'ninidev20.dev/pumzaka', zone: 'ninidev20.dev' },
			{ type: 'fetch', pattern: 'ninidev20.dev/pumzaka/*', zone: 'ninidev20.dev' }
		]
	}
});
