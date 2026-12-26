// Casos de puntería para que los mire una persona. No castiga a nadie.
// bun herramientas/revisar.ts cuentas.db            lista los casos
// bun herramientas/revisar.ts cuentas.db visto CODIGO   lo saca de la lista
import { existsSync } from 'node:fs';
import { Cuentas } from '../servidor/cuentas';

const [, , ruta, que, codigo] = process.argv;
if (!ruta || !existsSync(ruta)) { console.error('Falta el archivo de las cuentas.'); process.exit(1); }
const c = new Cuentas(ruta);
if (que === 'visto' && codigo) c.visto(codigo);
const l = c.casos();
if (!l.length) console.log('No hay casos por mirar.');
for (const q of l) { console.log(`\n${q.nombre} (${q.codigo}), ${q.partidas.length} ${q.partidas.length === 1 ? 'partida' : 'partidas'}`); for (const p of q.partidas) console.log(`  ${p.cuando} ${p.modo}, ${p.cola}: ${p.senales.join('; ')}\n    ${JSON.stringify(p.informe)}`); }
c.cerrar();
