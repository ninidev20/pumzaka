<script lang="ts">
	import type { Juego } from '../juego/juego.svelte';
	import Tabla from './Tabla.svelte';
	let { j }: { j: Juego } = $props();
	const puesto = $derived(j.filas.findIndex((f) => f.yo) + 1);
	const dicho = $derived(puesto === 1 ? '¡Ganaste!' : puesto <= 3 ? 'Al podio' : `Quedaste de ${puesto}.º`);
</script>

<section aria-label="Fin de la partida">
	<h2>{dicho}</h2>
	<div class="caja">
		<Tabla filas={j.filas} />
		<div class="fila"><button class="boton" onclick={() => j.jugar()}>Otra partida</button><button class="boton otro" onclick={() => j.salir()}>Salir</button></div>
	</div>
</section>

<style>
	section { position: fixed; inset: 0; padding: calc(var(--arriba) + 6px) var(--orillad) var(--abajo) var(--orilla); display: grid; grid-template-rows: auto 1fr; }
	h2 { margin: 0; justify-self: center; font: 400 clamp(34px, 9vw, 76px)/1 var(--letrero); color: var(--amarillo); -webkit-text-stroke: 12px var(--tinta); paint-order: stroke fill; transform: rotate(-2deg); text-align: center; }
	.caja { align-self: end; display: grid; gap: 12px; width: min(440px, 100%); }
	.fila { display: flex; gap: 10px; } .boton:first-child { flex: 1; background: var(--rojo); color: var(--crema); font-size: 20px; }
	@media (max-aspect-ratio: 1/1) { .caja { width: 100%; } .caja :global(tr:nth-child(n + 5):not(.yo)) { display: none; } }
	@media (max-height: 430px) { h2 { font-size: 30px; } .caja :global(tr:nth-child(n + 6):not(.yo)) { display: none; } }
</style>
