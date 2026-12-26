<script lang="ts">
	import type { Juego } from '../juego/juego.svelte';
	import Tabla from './Tabla.svelte';
	let { j }: { j: Juego } = $props();
	const puesto = $derived(j.filas.findIndex((f) => f.yo) + 1);
	const dicho = $derived(j.hud.horda ? `Oleada ${j.hud.nuestros}` : j.hud.equipos ? (j.ganaron > 0 ? '¡Ganamos!' : j.ganaron < 0 ? 'Ganaron ellos' : 'Empate') : puesto === 1 ? '¡Ganaste!' : puesto <= 3 ? 'Al podio' : `Quedaste de ${puesto}.º`);
</script>

<section aria-label="Fin de la partida">
	<h2>{dicho}</h2>
	<div class="caja">
		{#if j.hud.horda}<p>{j.hud.nuestros > 1 ? `Aguantaron ${j.hud.nuestros - 1} ${j.hud.nuestros === 2 ? 'oleada' : 'oleadas'}` : 'Ni una oleada. Dale otra vez.'}</p>{:else if j.hud.equipos}<p>Nosotros {j.hud.nuestros}, ellos {j.hud.ellos}</p>{/if}
		<Tabla filas={j.filas} {j} />
		{#if j.red}<p>{j.red.otra > 0 ? `La próxima arranca en ${j.red.otra}` : 'Ya casi arranca la próxima'}</p>{/if}
		<div class="fila">{#if j.red}<button class="boton" onclick={() => (j.verFrases = !j.verFrases)}>Decir algo</button>{:else}<button class="boton" onclick={() => j.jugar()}>Otra partida</button>{/if}<button class="boton otro" onclick={() => j.salir()}>Salir</button></div>
	</div>
</section>

<style>
	section { position: fixed; inset: 0; padding: calc(var(--arriba) + 6px) var(--orillad) var(--abajo) var(--orilla); display: grid; grid-template: auto 1fr / 100%; }
	h2 { margin: 0; font: 400 clamp(34px, 9vw, 76px)/1 var(--letrero); color: var(--amarillo); -webkit-text-stroke: 12px var(--tinta); paint-order: stroke fill; transform: rotate(-2deg); text-align: center; }
	.caja { align-self: end; background: #1a1622b8; border-radius: 14px; padding: 12px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; width: min(420px, 100%); }
	p { margin: 0; font-size: 19px; font-weight: 700; text-shadow: 0 2px 0 #1a1622; }
	.fila { display: grid; grid-template-columns: minmax(0, 1fr) 96px; gap: 10px; } .boton { padding-left: 4px; padding-right: 4px; white-space: nowrap; } .boton:first-child { background: var(--rojo); color: var(--crema); font-size: 20px; }
	@media (max-aspect-ratio: 1/1) { .caja { width: 100%; } .caja :global(tr:nth-child(n + 5):not(.yo)) { display: none; } }
	@media (max-width: 350px) { .boton:first-child { font-size: 17px; } }
	@media (max-height: 430px) { .caja { width: 330px; padding: 8px 10px; gap: 8px; } h2 { font-size: 30px; } .caja :global(tr:nth-child(n + 6):not(.yo)) { display: none; } }
</style>
