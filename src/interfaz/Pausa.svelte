<script lang="ts">
	import { hayAmigos, invitarAmigos } from '../juego/amigos';
	import type { Juego } from '../juego/juego.svelte';
	import { NOMBRE_MAPA } from '../nucleo/mapas';
	import { MODOS, type Modo } from '../nucleo/reglas';
	import Ajustes from './Ajustes.svelte';
	import Irse from './Irse.svelte';
	import Nini from './Nini.svelte';
	import Tabla from './Tabla.svelte';
	let { j }: { j: Juego } = $props();
	let abierto = $state(false), copiado = $state(false), seguro = $state(false), irse = $state(false);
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
		{#if seguro}<p class="alerta" role="alert">Si te vas, pierdes esta partida, dejas a tu equipo con uno menos y esperas para buscar otra.</p>{:else}<div class="lista"><Tabla filas={j.filas} {j} /></div>{/if}
		<div class="fila"><button class="boton" onclick={() => j.seguir()}>Seguir</button>{#if j.red && !j.deLiga}{#if hayAmigos()}<button class="boton otro" onclick={() => invitarAmigos(invitar)}>Invitar amigos</button>{/if}<button class="boton otro" onclick={invitar}>{copiado ? 'Enlace copiado' : 'Invitar'}</button>{/if}<button class="boton otro" onclick={() => (abierto = true)}>Ajustes</button><button class="boton otro" onclick={() => (j.deLiga && !seguro ? (seguro = true) : j.salir())}>{seguro ? 'Irme y perder' : 'Salir'}</button></div>
		{#if j.perfil.hayNini}<button id="nini" onclick={() => (irse = true)}><Nini lado={30} />Salir a NiniDev20</button>{/if}
		{#if j.medida.tiro}<p>Del clic en Jugar al primer tiro: {(j.medida.tiro / 1000).toFixed(1)} s</p>{/if}
	</div>
</section>
{#if abierto}<Ajustes {j} cierra={() => (abierto = false)} />{/if}
{#if irse}<Irse {j} cierra={() => (irse = false)} />{/if}

<style>
	section { position: fixed; inset: 0; z-index: 4; display: grid; grid-template: minmax(0, 1fr) / 100%; place-items: center; background: #1a162294; padding: 12px; }
	/* Si la pantalla es baja, la que se arrastra es la tabla: los botones siempre están a la vista. */
	.caja { width: min(520px, 100%); max-height: 100%; display: flex; flex-direction: column; gap: 14px; } .caja > * { flex: none; } .caja > .lista { flex: 0 1 auto; min-height: 70px; overflow-y: auto; touch-action: pan-y; }
	h2 { margin: 0; font: 400 34px/1 var(--letrero); color: var(--amarillo); -webkit-text-stroke: 7px var(--tinta); paint-order: stroke fill; }
	.fila { display: grid; grid-template-columns: repeat(auto-fit, minmax(118px, 1fr)); gap: 10px; padding-bottom: 6px; } .fila .boton { padding-left: 6px; padding-right: 6px; } @media (max-width: 500px) { .fila .boton:first-child { grid-column: 1 / -1; } }
	#nini { align-self: start; display: flex; align-items: center; gap: 9px; min-height: 46px; padding: 4px 16px 4px 6px; border: 3px solid var(--tinta); border-radius: 25px; background: #0b0716; color: var(--crema); font-size: 17px; font-weight: 700; } #nini:hover { background: #2b1b52; }
	p { margin: 0; font-size: 15px; } .cual { font-size: 18px; } .cual b { color: var(--turquesa); margin-right: 6px; } .alerta { font-size: 17px; background: #a8221c; border-radius: 8px; padding: 7px 12px; }
	@media (max-height: 430px) { .caja { gap: 7px; } h2 { font-size: 22px; } }
</style>
