// Pumzaka vive en ninidev20.dev/pumzaka (mismo esquema que Noctara, Aevora y Myria). Aquí va solo la
// página: se juega contra bots. Las partidas en línea, las cuentas y las ligas necesitan el servidor
// propio (docs/servidor.md).
// Workers Builds: build `bun run build:cf`, deploy `bunx cf deploy`.
import { defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'pumzaka',
		compatibilityDate: '2026-12-01',
		triggers: [
			{ type: 'fetch', pattern: 'ninidev20.dev/pumzaka', zone: 'ninidev20.dev' },
			{ type: 'fetch', pattern: 'ninidev20.dev/pumzaka/*', zone: 'ninidev20.dev' }
		]
	}
});
