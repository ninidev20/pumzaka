<script lang="ts">
	import { onMount } from 'svelte';
	import { Juego } from '../juego/juego.svelte';
	import Hud from './Hud.svelte';
	import Menu from './Menu.svelte';
	import Pausa from './Pausa.svelte';
	import Fin from './Fin.svelte';
	import Tactil from './Tactil.svelte';

	let lienzo: HTMLCanvasElement;
	let j = $state.raw<Juego | null>(null);
	let roto = $state('');
	onMount(() => {
		try { j = new Juego(lienzo); if (location.hash === '#prueba') Object.assign(window, { pumzaka: j }); } catch (e) { roto = 'Algo no arrancó en este aparato: ' + (e instanceof Error ? e.message : e); }
	});
</script>

<canvas bind:this={lienzo} tabindex="-1" aria-label="Pumzaka"></canvas>
{#if roto || j?.pantalla === 'error'}
	<div class="error"><p>{roto || j?.aviso}</p><button class="boton" onclick={() => location.reload()}>Recargar</button></div>
{:else if j}
	{#if j.pantalla === 'menu' || j.pantalla === 'cargando'}<Menu {j} />{/if}
	{#if j.pantalla === 'jugando' || j.pantalla === 'pausa'}
		<Hud {j} />
		{#if j.aparato === 'tactil' && j.pantalla === 'jugando'}<Tactil {j} />{/if}
	{/if}
	{#if j.pantalla === 'pausa'}<Pausa {j} />{/if}
	{#if j.pantalla === 'fin'}<Fin {j} />{/if}
{/if}

<style>
	canvas { position: fixed; inset: 0; width: 100%; height: 100%; display: block; outline: none; touch-action: none; }
	.error { position: fixed; inset: 0; display: grid; place-content: center; justify-items: center; gap: 18px; padding: 24px; text-align: center; background: var(--tinta); }
	.error p { max-width: 34ch; margin: 0; font-size: 20px; }
</style>
