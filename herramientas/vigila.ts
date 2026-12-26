// Avisa si el servidor se cae, si va lento o si ya volvió. Córrelo desde OTRA máquina: si vive en la misma, se cae con ella.
// SALUD=https://tu-dominio/salud AVISAR_A=https://… bun herramientas/vigila.ts        mira cada 30 segundos
// `AVISAR_A` puede ser un webhook de Discord o un tema de ntfy. Sin él, solo lo escribe en pantalla.
export interface Salud { bien?: boolean; tarde?: number; msPorTic?: number; gente?: number }
/** Decide cuándo vale la pena avisar: dos fallas seguidas, no una, y una sola vez por caída. */
export class Guardia {
	private malas = 0; private caido = false; private lento = 0; private avisado = false; private tarde = 0;
	mira(s: Salud | null): string {
		if (!s?.bien) { this.malas++; if (this.malas === 2 && !this.caido) { this.caido = true; return 'Pumzaka se cayó: el servidor no contesta.'; } return ''; }
		const volvio = this.caido; this.malas = 0; this.caido = false;
		if (volvio) { this.tarde = s.tarde ?? 0; return 'Pumzaka ya volvió.'; }
		// Más de medio segundo perdido por minuto, o cada paso usando media máquina.
		const mal = (s.tarde ?? 0) - this.tarde > 15 || (s.msPorTic ?? 0) > 8; this.tarde = s.tarde ?? 0; this.lento = mal ? this.lento + 1 : 0;
		if (this.lento === 0) this.avisado = false;
		if (this.lento >= 4 && !this.avisado) { this.avisado = true; return `Pumzaka va lento con ${s.gente ?? '?'} personas (${s.msPorTic} ms por paso).`; }
		return '';
	}
}
export async function salud(url: string): Promise<Salud | null> { try { const r = await fetch(url, { signal: AbortSignal.timeout(8000) }); return r.ok ? ((await r.json()) as Salud) : null; } catch { return null; } }
export async function avisar(url: string, texto: string) {
	console.log(new Date().toISOString(), texto);
	if (!url) return;
	const discord = /discord(app)?\.com\/api\/webhooks\//.test(url);
	try { await fetch(url, discord ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ content: texto, allowed_mentions: { parse: [] } }) } : { method: 'POST', body: texto }); } catch (e) { console.error('No salió el aviso:', e instanceof Error ? e.message : e); }
}
if (import.meta.main) {
	const url = process.env.SALUD ?? '', a = process.env.AVISAR_A ?? '', g = new Guardia();
	if (!url) { console.error('Falta SALUD, la dirección que termina en /salud'); process.exit(2); }
	console.log('Mirando', url);
	for (;;) { const t = g.mira(await salud(url)); if (t) await avisar(a, t); await Bun.sleep(30_000); }
}
