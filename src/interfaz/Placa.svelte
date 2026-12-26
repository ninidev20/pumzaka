<script lang="ts">
	import { PLACAS } from '../arte/placas';
	import { nombreRango, type Rango } from '../nucleo/ligas';
	let { r, lado = 34 }: { r: Rango; lado?: number } = $props();
	const p = $derived(PLACAS[r.cima ? 5 : r.liga]);
	// Un trazo por color y no un cuadrito por punto: la tabla pinta decenas de placas.
	const tinta = $derived(Object.entries(p.colores).map(([k, color]) => ({ color, d: p.filas.map((f, y) => [...f.matchAll(new RegExp(k + '+', 'g'))].map((m) => `M${m.index + 3} ${y + 3}h${m[0].length}v1h-${m[0].length}z`).join('')).join('') })));
</script>

<svg width={lado} height={lado * 1.2} viewBox="0 0 20 24" shape-rendering="crispEdges" role="img" aria-label={nombreRango(r)}>
	<path fill="#1a1622" d="M1 0h18v1h1v15h-1v2h-2v2h-3v2h-2v1h-4v-1H6v-2H3v-2H1v-2H0V1h1z" />
	{#if r.falta}<path fill="#57496b" d="M1 1h18v15h-2v2h-3v2h-3v1H9v-1H6v-2H3v-2H1z" /><path fill="#d9cddd" d="M7 5h6v1h1v4h-1v1h-1v1h-1v2H9v-3h1v-1h1V9h1V7H8v2H6V6h1zM9 15h2v2H9z" />
	{:else}
		<path fill={p.escudo} d="M1 1h18v15h-2v2h-3v2h-3v1H9v-1H6v-2H3v-2H1z" /><path fill={p.luz} d="M1 1h18v1H2v14H1z" />
		{#each tinta as t (t.color)}<path fill={t.color} d={t.d} />{/each}
		{#if !r.cima}{#each Array.from({ length: r.parte + 1 }, (_, i) => i) as i}<path fill="#ffc62e" d="M{9 - r.parte * 1.5 + i * 3} 17h2v2h-2z" />{/each}{/if}
	{/if}
</svg>

<style>
	svg { display: block; flex: none; }
</style>
