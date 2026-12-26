<script lang="ts">
	// Lo que la gente dice y las frases para escoger.
	import { FRASES } from '../red/cable';
	import type { Juego } from '../juego/juego.svelte';
	let { j }: { j: Juego } = $props();
</script>

<div class="todo">
<ul class="dichos" aria-live="polite">{#each j.dichos as d (d.k)}<li><b>{d.de}</b> {d.que}</li>{/each}</ul>
{#if j.verFrases}
	<div class="frases" role="menu" aria-label="Frases">
		{#each FRASES as f, n}<button role="menuitem" onpointerdown={(e) => { e.stopPropagation(); j.decir(n); }}>{#if j.aparato === 'teclado'}<small>{n + 1}</small>{/if}{f}</button>{/each}
	</div>
{/if}
</div>

<style>
	.todo { position: fixed; inset: 0; pointer-events: none; }
	.dichos { position: absolute; left: var(--orilla); top: 30%; margin: 0; padding: 0; list-style: none; display: grid; gap: 4px; justify-items: start; font-size: 17px; pointer-events: none; }
	li { background: #1a1622b0; border-radius: 8px; padding: 3px 11px 4px; text-shadow: none; } li b { color: var(--amarillo); }
	.frases { position: absolute; left: calc(50% - min(170px, 50vw - 8px)); top: 50%; transform: translateY(-50%); width: min(340px, 100vw - 16px); display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; pointer-events: auto; z-index: 5; }
	button { border: 0; background: #1a1622e6; color: var(--crema); border-radius: 9px; padding: 11px 10px; min-height: 46px; font-size: 17px; text-align: left; } button:hover { background: var(--turquesa); color: var(--tinta); }
	small { display: inline-block; width: 18px; color: var(--amarillo); font-size: 15px; }
</style>
