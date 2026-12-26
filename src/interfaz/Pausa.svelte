<script lang="ts">
	import type { Juego } from '../juego/juego.svelte';
	import Ajustes from './Ajustes.svelte';
	import Tabla from './Tabla.svelte';
	let { j }: { j: Juego } = $props();
	let abierto = $state(false), copiado = $state(false);
	async function invitar() {
		const url = j.enlace();
		try { if (j.aparato === 'tactil' && navigator.share) { await navigator.share({ title: 'Pumzaka', text: 'Entra a mi partida', url }); return; } await navigator.clipboard.writeText(url); copiado = true; setTimeout(() => (copiado = false), 2500); } catch { /* cerró el menú de compartir */ }
	}
</script>

<section aria-label="Pausa">
	<div class="caja">
		<h2>{j.red ? 'La partida sigue' : 'Pausa'}</h2>
		{#if j.red}<p>Sala {j.red.sala}{j.red.privada ? ', solo con enlace' : ''} · {j.red.ping} ms</p>{/if}
		<Tabla filas={j.filas} {j} />
		<div class="fila"><button class="boton" onclick={() => j.seguir()}>Seguir</button>{#if j.red}<button class="boton otro" onclick={invitar}>{copiado ? 'Enlace copiado' : 'Invitar'}</button>{/if}<button class="boton otro" onclick={() => (abierto = true)}>Ajustes</button><button class="boton otro" onclick={() => j.salir()}>Salir</button></div>
		{#if j.medida.tiro}<p>Del clic en Jugar al primer tiro: {(j.medida.tiro / 1000).toFixed(1).replace('.', ',')} s</p>{/if}
	</div>
</section>
{#if abierto}<Ajustes {j} cierra={() => (abierto = false)} />{/if}

<style>
	section { position: fixed; inset: 0; z-index: 4; display: grid; grid-template-columns: 100%; place-items: center; background: #1a162294; padding: 12px; }
	.caja { width: min(520px, 100%); max-height: 100%; overflow-y: auto; touch-action: pan-y; display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
	h2 { margin: 0; font: 400 34px/1 var(--letrero); color: var(--amarillo); -webkit-text-stroke: 7px var(--tinta); paint-order: stroke fill; }
	.fila { display: flex; flex-wrap: wrap; gap: 10px; padding-bottom: 6px; } .fila .boton:first-child { flex: 1; }
	p { margin: 0; font-size: 15px; }
	@media (max-height: 430px) { .caja { gap: 7px; } h2 { font-size: 22px; } }
</style>
