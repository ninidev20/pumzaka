<script lang="ts">
	// Lo primero que ve alguien que nunca ha entrado: ya está adentro, y con dos líneas sabe qué hacer.
	import type { Juego } from '../juego/juego.svelte';
	import Logo from './Logo.svelte';
	let { j }: { j: Juego } = $props();
</script>

<div class="estreno" role="status">
	<Logo />
	<p>Ya estás jugando</p>
	{#if j.aparato === 'tactil'}<span>Arrastra a la izquierda para moverte y a la derecha para mirar</span>
	{:else}<span>Muévete con <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> y haz clic para apuntar y disparar</span>{/if}
</div>

<style>
	.estreno { position: fixed; left: 0; right: 0; top: max(17%, 112px); display: grid; justify-items: center; gap: 12px; padding: 0 18px; pointer-events: none; text-align: center; }
	p { margin: 4px 0 0; font: 400 clamp(20px, 6vw, 34px)/1 var(--letrero); color: var(--crema); -webkit-text-stroke: 8px var(--tinta); paint-order: stroke fill; }
	span { font-size: 19px; line-height: 1.35; font-weight: 700; background: #1a1622c4; border-radius: 10px; padding: 7px 14px 8px; max-width: 34ch; }
	@media (max-height: 430px) { .estreno { top: 7%; gap: 7px; } span { max-width: none; font-size: 16px; } }
</style>
