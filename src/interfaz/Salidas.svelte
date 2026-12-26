<script lang="ts">
	// Dónde volver después de caer: donde convenga, la base o una zona tuya que no te estén quitando.
	import type { Juego } from '../juego/juego.svelte';
	let { j }: { j: Juego } = $props();
	const h = $derived(j.hud), tacto = $derived(j.aparato === 'tactil'), l = $derived(['Donde convenga', 'Base', ...h.zonas.map((z) => z.nombre)]);
</script>

<div class="salidas" role="radiogroup" aria-label="Dónde volver">
	{#each l as n, i (i)}{#if i < 2 || h.zonas[i - 2].sale}<button role="radio" aria-checked={h.pide === i - 1} data-b="sale{i}" onclick={() => { if (!tacto) j.salirEn(i - 1); }}>{#if !tacto}<kbd>{i + 1}</kbd> {/if}{n}</button>{/if}{/each}
</div>

<style>
	.salidas { display: flex; flex-wrap: wrap; justify-content: center; gap: 7px; max-width: 560px; text-shadow: none; }
	button { min-height: 46px; padding: 4px 13px; border-radius: 10px; border: 3px solid var(--tinta); background: #3a3148; color: var(--crema); font-size: 16px; font-weight: 700; touch-action: none; }
	@media (max-height: 430px) { button { min-height: 44px; font-size: 15px; } }
	button[aria-checked='true'] { background: var(--turquesa); color: var(--tinta); }
</style>
