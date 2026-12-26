<script lang="ts">
	import { ASPECTOS } from '../juego/aspectos';
	import type { Fila, Juego } from '../juego/juego.svelte';
	import { MOTIVOS } from '../red/cable';
	import Tabla from './Tabla.svelte';
	/** Con `j` salen los botones para callar y reportar a la gente. */
	let { filas, j }: { filas: Fila[]; j?: Juego } = $props();
	let abierta = $state(0);
	const mio = $derived(filas.find((f) => f.yo)?.equipo ?? -1);
	const royale = $derived(filas.some((f) => f.lugar !== undefined));
	const color = (n: number) => '#' + ASPECTOS[n % ASPECTOS.length].colores[0].toString(16).padStart(6, '0');
</script>

{#if filas.length > 12 && royale}<div class="dos"><Tabla filas={filas.slice(0, 12)} {j} /><Tabla filas={filas.slice(12)} {j} /></div>{:else if filas.length > 12 && mio >= 0}<div class="dos"><Tabla filas={filas.filter((f) => f.equipo === mio)} {j} /><Tabla filas={filas.filter((f) => f.equipo !== mio)} {j} /></div>{:else}
<table class={{ muchos: filas.length > 9, royale }}>
	<thead><tr><th>Jugador</th><th>Bajas</th><th>Caídas</th></tr></thead>
	<tbody>
		{#each filas as f, i (f.id)}<tr class={{ yo: f.yo, corte: f.equipo >= 0 && i > 0 && filas[i - 1].equipo !== f.equipo, nuestro: f.equipo >= 0 && f.equipo === mio }}><td><div><b>{royale ? f.lugar || '·' : f.equipo >= 0 ? '' : i + 1}</b><i style:background={color(f.aspecto)}></i><span translate="no">{f.nombre}</span>{#if f.bot}<small>bot</small>{:else if j?.red && !f.yo}<button class="mas" aria-expanded={abierta === f.id} aria-label="Opciones de {f.nombre}" onclick={() => (abierta = abierta === f.id ? 0 : f.id)}>···</button>{/if}</div></td><td>{f.bajas}</td><td>{f.muertes}</td></tr>
			{#if j?.red && abierta === f.id}<tr class="opciones"><td colspan="3"><div>
				<button onclick={() => j.callar(f.id)}>{j.callados.includes(f.id) ? 'Volver a oírlo' : 'Callar'}</button>
				{#if j.reportados.includes(f.id)}<span>Gracias, lo revisamos</span>{:else}<span>Reportar por:</span>{#each MOTIVOS as m, n}<button onclick={() => j.reportar(f.id, n)}>{m}</button>{/each}{/if}
			</div></td></tr>{/if}
		{/each}
	</tbody>
</table>
{/if}

<style>
	table { width: 100%; table-layout: fixed; border-collapse: collapse; font-size: 18px; font-variant-numeric: tabular-nums; }
	.royale th:nth-child(3), .royale td:nth-child(3) { display: none; } .royale b { width: 1.4em; }
	th { text-align: right; font-size: 14px; color: #c9bccf; font-weight: 600; padding: 0 10px 4px; }
	th:first-child { text-align: left; } th:nth-child(2) { width: 68px; } th:nth-child(3) { width: 76px; }
	td { padding: 5px 10px; text-align: right; background: #1a1622c4; }
	td:first-child { text-align: left; border-radius: 7px 0 0 7px; }
	.dos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; align-items: start; }
	.muchos { font-size: 16px; } .muchos td { padding: 3px 8px; }
	@media (max-width: 640px) { .muchos small { display: none; } .dos { gap: 6px; } .muchos th:nth-child(3), .muchos td:nth-child(3) { display: none; } .muchos td:nth-child(2) { border-radius: 0 7px 7px 0; } .muchos { font-size: 14px; } .muchos td { padding: 3px 5px; } .muchos th:nth-child(2) { width: 44px; } }
	td div { display: flex; align-items: center; gap: 8px; }
	td:last-child { border-radius: 0 7px 7px 0; }
	tr { border-bottom: 3px solid transparent; background-clip: padding-box; }
	b { width: 1.1em; color: var(--amarillo); }
	i { width: 14px; height: 14px; border-radius: 4px; flex: none; }
	.mas { flex: none; width: 34px; border: 0; background: #ffffff22; border-radius: 6px; padding: 0 8px; height: 24px; line-height: 1; }
	.opciones div { flex-wrap: wrap; } .opciones td { border-radius: 7px; } .opciones button { border: 0; background: var(--crema); color: var(--tinta); border-radius: 6px; padding: 5px 10px; font-size: 15px; min-height: 34px; }
	span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	small { font-size: 13px; color: #a99bb0; }
	.nuestro td { background: #1f3f7ac4; } .corte td { border-top: 8px solid transparent; background-clip: padding-box; }
	.yo td { background: var(--amarillo); color: var(--tinta); }
	.yo b { color: var(--tinta); }
	@media (max-width: 380px) { th:nth-child(2) { width: 54px; } th:nth-child(3) { width: 66px; } td, th { padding-left: 7px; padding-right: 7px; } }
	@media (max-height: 430px) { table { font-size: 15px; } td { padding: 2px 10px; } }
</style>
