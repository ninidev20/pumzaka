<script lang="ts">
	import { hayAmigos, invitarAmigos } from '../juego/amigos';
	import type { Juego } from '../juego/juego.svelte';
	import { NOMBRE_MAPA } from '../nucleo/mapas';
	import { MODOS, type Modo } from '../nucleo/reglas';
	import Ajustes from './Ajustes.svelte';
	import Tabla from './Tabla.svelte';
	let { j }: { j: Juego } = $props();
	let abierto = $state(false), copiado = $state(false), seguro = $state(false);
	async function invitar() {
		const url = j.enlace();
		try { if (j.aparato === 'tactil' && navigator.share) { await navigator.share({ title: 'Pumzaka', text: 'Entra a mi partida', url }); return; } await navigator.clipboard.writeText(url); copiado = true; setTimeout(() => (copiado = false), 2500); } catch { /* cerró el menú de compartir */ }
	}
</script>

<section aria-label="Pausa">
	<div class="caja">
		<h2>{j.red ? 'La partida sigue' : 'Pausa'}</h2>
		<p class="cual"><b>{MODOS[j.hud.modo as Modo].nombre}</b> <span>{NOMBRE_MAPA[j.mapa]}</span></p>
		{#if j.deLiga}<p>Partida de liga · {j.red?.ping ?? 0} ms</p>{:else if j.red}<p>Sala {j.red.sala}{j.red.privada ? ', solo con enlace' : ''} · {j.red.ping} ms</p>{/if}
		{#if seguro}<p class="alerta" role="alert">Si te vas, pierdes esta partida, dejas a tu equipo con uno menos y esperas para buscar otra.</p>{:else}<Tabla filas={j.filas} {j} />{/if}
		<div class="fila"><button class="boton" onclick={() => j.seguir()}>Seguir</button>{#if j.red && !j.deLiga}{#if hayAmigos()}<button class="boton otro" onclick={() => invitarAmigos(invitar)}>Invitar amigos</button>{/if}<button class="boton otro" onclick={invitar}>{copiado ? 'Enlace copiado' : hayAmigos() ? 'Copiar enlace' : 'Invitar'}</button>{/if}<button class="boton otro" onclick={() => (abierto = true)}>Ajustes</button><button class="boton otro" onclick={() => (j.deLiga && !seguro ? (seguro = true) : j.salir())}>{seguro ? 'Irme y perder' : 'Salir'}</button></div>
		{#if j.medida.tiro}<p>Del clic en Jugar al primer tiro: {(j.medida.tiro / 1000).toFixed(1)} s</p>{/if}
	</div>
</section>
{#if abierto}<Ajustes {j} cierra={() => (abierto = false)} />{/if}

<style>
	section { position: fixed; inset: 0; z-index: 4; display: grid; grid-template-columns: 100%; place-items: center; background: #1a162294; padding: 12px; }
	.caja { width: min(520px, 100%); max-height: 100%; overflow-y: auto; touch-action: pan-y; display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
	h2 { margin: 0; font: 400 34px/1 var(--letrero); color: var(--amarillo); -webkit-text-stroke: 7px var(--tinta); paint-order: stroke fill; }
	.fila { display: flex; flex-wrap: wrap; gap: 10px; padding-bottom: 6px; } .fila .boton:first-child { flex: 1; }
	p { margin: 0; font-size: 15px; } .cual { font-size: 18px; } .cual b { color: var(--turquesa); margin-right: 6px; } .alerta { font-size: 17px; background: #a8221c; border-radius: 8px; padding: 7px 12px; }
	@media (max-height: 430px) { .caja { gap: 7px; } h2 { font-size: 22px; } }
</style>
