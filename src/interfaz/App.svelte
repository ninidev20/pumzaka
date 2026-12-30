<script lang="ts">
	import { onMount } from 'svelte';
	import { miSala, oirAmigos } from '../juego/amigos';
	import { Juego } from '../juego/juego.svelte';
	import Dichos from './Dichos.svelte';
	import Estreno from './Estreno.svelte';
	import Hud from './Hud.svelte';
	import Menu from './Menu.svelte';
	import Pausa from './Pausa.svelte';
	import Fin from './Fin.svelte';
	import Tactil from './Tactil.svelte';

	let lienzo: HTMLCanvasElement;
	let j = $state.raw<Juego | null>(null);
	let roto = $state('');
	onMount(() => {
		try { j = new Juego(lienzo); if (location.hash.startsWith('#prueba')) Object.assign(window, { pumzaka: j }); } catch (e) { roto = 'Algo no arrancó en este aparato: ' + (e instanceof Error ? e.message : e); }
		void oirAmigos();
	});
	// Sin partida en línea no hay adónde invitar.
	$effect(() => { if (!j?.red) miSala(null); });
</script>

<canvas bind:this={lienzo} tabindex="-1" aria-label="Pumzaka"></canvas>
{#if roto || j?.pantalla === 'error'}
	<div class="error"><p>{roto || j?.aviso}</p><button class="boton" onclick={() => location.reload()}>Recargar</button></div>
{:else if j}
	{#if j.pantalla === 'menu' || j.pantalla === 'cargando'}<Menu {j} />{/if}
	{#if j.pantalla === 'jugando' || j.pantalla === 'pausa'}
		<Hud {j} />
		{#if j.estreno && j.pantalla === 'jugando'}<Estreno {j} />{/if}
		{#if j.aparato === 'tactil' && j.pantalla === 'jugando'}<Tactil {j} />{/if}
	{/if}
	{#if j.pantalla === 'entrando'}<div class="entrando">{#if j.deLiga}<b>Buscando rivales</b><p role="status">{j.red?.hay ? `${j.red.hay} de 8 en la fila · ${Math.floor(j.red.van / 60)}:${String(j.red.van % 60).padStart(2, '0')}` : 'Entrando a la fila'}</p>{#if (j.red?.van ?? 0) > 60}<p>Mientras más esperas, más lejos de tu nivel buscamos.</p>{/if}{:else}<b>Buscando partida</b>{/if}<button class="boton otro" onclick={() => j?.salir()}>Cancelar</button></div>{/if}
	{#if j.pantalla === 'fin'}<Fin {j} />{/if}
	{#if j.red && j.pantalla !== 'entrando'}<Dichos {j} />{/if}
	{#if j.pantalla === 'pausa'}<Pausa {j} />{/if}
{/if}

<style>
	canvas { position: fixed; inset: 0; width: 100%; height: 100%; display: block; outline: none; touch-action: none; }
	.entrando { position: fixed; inset: 0; display: grid; place-content: center; justify-items: center; gap: 22px; background: #1a162266; }
	.entrando b { font: 400 clamp(22px, 6vw, 44px)/1.1 var(--letrero); color: var(--amarillo); -webkit-text-stroke: 8px #1a1622; paint-order: stroke fill; text-align: center; animation: late 1s ease-in-out infinite alternate; }
	.entrando p { margin: 0; padding: 0 20px; text-align: center; font-size: 19px; font-variant-numeric: tabular-nums; }
	@keyframes late { to { transform: scale(1.05); } }
	.error { position: fixed; inset: 0; display: grid; place-content: center; justify-items: center; gap: 18px; padding: 24px; text-align: center; background: var(--tinta); }
	.error p { max-width: 34ch; margin: 0; font-size: 20px; }
</style>
