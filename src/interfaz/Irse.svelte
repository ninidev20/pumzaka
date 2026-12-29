<script lang="ts">
	// Antes de ir a la plataforma dejando algo a medias: qué se pierde y qué queda.
	import type { Juego } from '../juego/juego.svelte';
	import { RECREO } from '../red/nini';
	let { j, cierra }: { j: Juego; cierra: () => void } = $props();
	const irse = () => { j.salir(); location.assign(RECREO); };
	const tecla = (e: KeyboardEvent) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); cierra(); } };
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div class="velo" role="alertdialog" tabindex="-1" aria-modal="true" aria-labelledby="irse" aria-describedby="pierdes" onkeydown={tecla}>
	<div class="caja">
		<h2 id="irse">¿Salir a NiniDev20?</h2>
		<p id="pierdes">{j.deLiga ? 'Si te vas, pierdes esta partida, dejas a tu equipo con uno menos y esperas para buscar otra.' : j.red ? 'Te sales de la sala. Tu nivel y tus retos quedan guardados.' : 'Esta partida se acaba aquí. Tu nivel y tus retos quedan guardados.'}</p>
		<div class="dos"><button class="boton" {@attach (b) => b.focus()} onclick={cierra}>Quedarme</button><button id="irme" class="boton otro" onclick={irse}>Salir</button></div>
	</div>
</div>

<style>
	.velo { position: fixed; inset: 0; z-index: 6; display: grid; grid-template-columns: minmax(0, 1fr); place-items: center; background: #1a1622b8; padding: 12px; }
	.caja { width: min(400px, 100%); background: var(--tinta); border: 3px solid var(--amarillo); border-radius: 16px; padding: 16px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
	h2 { margin: 0; font: 400 24px/1.1 var(--letrero); color: var(--amarillo); } p { margin: 0; font-size: 17px; line-height: 1.35; }
	.dos { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 10px; padding-bottom: 5px; } .boton { padding-left: 6px; padding-right: 6px; }
</style>
