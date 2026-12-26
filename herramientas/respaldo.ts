// Copias de seguridad de las cuentas. Se puede correr con el servidor andando.
// bun herramientas/respaldo.ts guarda cuentas.db copias/ [días]    copia, la revisa y bota las viejas (14 días)
// bun herramientas/respaldo.ts revisa copias/cuentas-….db.gz       abre la copia y dice qué trae
// bun herramientas/respaldo.ts restaura copias/cuentas-….db.gz nuevo.db
import { Database } from 'bun:sqlite';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const TABLAS = ['cuentas', 'llaves', 'compras', 'ligas'];
/** Abre un archivo y confirma que está sano. Revienta si no. */
export function revisar(ruta: string) {
	const d = new Database(ruta, { readonly: true });
	try {
		const bien = d.query<{ integrity_check: string }, []>('PRAGMA integrity_check').get()?.integrity_check, sueltos = d.query('PRAGMA foreign_key_check').all().length;
		if (bien !== 'ok' || sueltos) throw new Error(`La base no está sana: ${bien}, ${sueltos} filas sueltas`);
		return Object.fromEntries(TABLAS.map((t) => [t, d.query<{ n: number }, []>(`SELECT COUNT(*) n FROM ${t}`).get()!.n]));
	} finally { d.close(); }
}
export function guardar(base: string, carpeta: string, dias = 14, ahora = new Date()) {
	if (!existsSync(base)) throw new Error('No existe ' + base);
	mkdirSync(carpeta, { recursive: true, mode: 0o700 });
	const nombre = join(carpeta, `cuentas-${ahora.toISOString().slice(0, 19).replaceAll(':', '-')}.db.gz`), t = nombre + '.tmp';
	rmSync(t, { force: true });
	const d = new Database(base);
	// VACUUM INTO saca una foto entera aunque alguien esté escribiendo en ese momento.
	try { d.query('VACUUM INTO ?').run(t); } finally { d.close(); }
	let hay; try { hay = revisar(t); writeFileSync(nombre + '.parte', Bun.gzipSync(readFileSync(t)), { mode: 0o600 }); renameSync(nombre + '.parte', nombre); } finally { rmSync(t, { force: true }); }
	const l = readdirSync(carpeta).filter((f) => /^cuentas-.*\.db\.gz$/.test(f)).sort(), botadas = l.slice(0, -3).filter((f) => ahora.getTime() - Date.parse(f.slice(8, 18) + 'T' + f.slice(19, 27).replaceAll('-', ':') + 'Z') > dias * 86_400_000);
	for (const f of botadas) rmSync(join(carpeta, f));
	return { nombre, hay, botadas };
}
export function restaurar(copia: string, destino: string) {
	if (existsSync(destino)) throw new Error(`${destino} ya existe. Muévelo antes: no se pisa nada.`);
	const t = destino + '.tmp'; writeFileSync(t, Bun.gunzipSync(readFileSync(copia)), { mode: 0o600 });
	try { const hay = revisar(t); renameSync(t, destino); return hay; } finally { rmSync(t, { force: true }); }
}
if (import.meta.main) {
	const [, , que, a, b, c] = process.argv;
	try {
		if (que === 'guarda' && a && b) { const r = guardar(a, b, Number(c) || 14); console.log(`Copia lista: ${r.nombre} (${Math.ceil(statSync(r.nombre).size / 1024)} KB)`, r.hay, r.botadas.length ? `Botadas: ${r.botadas.length}` : ''); }
		else if (que === 'revisa' && a) { const t = `${a}.revisa`; rmSync(t, { force: true }); console.log('Sana:', restaurar(a, t)); rmSync(t, { force: true }); }
		else if (que === 'restaura' && a && b) console.log('Restaurada:', restaurar(a, b));
		else { console.error('Uso: respaldo.ts guarda base carpeta [días] | revisa copia | restaura copia destino'); process.exit(2); }
	} catch (e) { console.error('Falló:', e instanceof Error ? e.message : e); process.exit(1); }
}
