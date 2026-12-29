<script lang="ts">
	// Zombis: un solo sitio en pantalla para escoger mejora, poner cosas en el campo y saber qué comprar en el descanso.
	import type { Juego } from '../juego/juego.svelte';
	import Arma from './Arma.svelte';
	let { j }: { j: Juego } = $props();
	const h = $derived(j.hud), tacto = $derived(j.aparato === 'tactil'), teclas = $derived(j.aparato === 'control' ? ['←', '↑', '→'] : ['1', '2', '3']);
	const pone = $derived(j.aparato === 'control' ? 'L3' : 'B');
</script>

{#if h.cartas.length}
	<section class="bandeja" aria-label="Escoge una mejora">
		<h2>Escoge una mejora</h2>
		<div class="tres">{#each h.cartas as c, i (c.n)}<button class="carta" data-b="carta{i}" onclick={() => { if (!tacto) j.escogerCarta(i); }}>{#if !tacto}<kbd>{teclas[i]}</kbd>{/if}<b>{c.nombre}</b><small>{c.que}</small><i aria-hidden="true">{#each [0, 1, 2] as k (k)}<u class={{ ya: k < c.va, esta: k === c.va }}></u>{/each}</i></button>{/each}</div>
		{#if h.viene}<p>Sigue: <b>{h.viene}</b></p>{/if}
	</section>
{:else if j.poniendo}
	<section class="bandeja" aria-label="Poner en el campo">
		<div class="tres">{#each h.obras as o, i (o.nombre)}<button class={{ no: o.no }} data-b="obra{i}" onclick={() => { if (!tacto) j.ponerObra(i); }}>{#if !tacto}<kbd>{teclas[i]}</kbd>{/if}<Arma n={['barricada', 'torreta', 'trampa'][i]} alto={18} /><b>{o.nombre}</b><small>{o.no || o.que}</small><em>{o.precio}</em></button>{/each}</div>
		<p>{#if tacto}Va donde ves el círculo{:else}Va donde ves el círculo. <kbd>{pone}</kbd> cierra{/if}</p>
	</section>
{:else if h.descanso && h.guia}
	<section class="bandeja guia" aria-label="Qué comprar">
		<p class="compra"><svg viewBox="0 0 20 20" width="26" height="26" style:transform="rotate({h.guia.giro}deg)" aria-hidden="true"><path d="M10 1l8 16-8-4-8 4z" fill="currentColor" /></svg><span>{h.guia.falta ? `Te faltan ${h.guia.falta} puntos para` : 'Te alcanza para'} <b>{h.guia.nombre}</b>{#if !h.guia.falta}<small>{h.guia.que}</small>{/if}</span><em>{h.guia.lejos} m</em></p>
		<p>{#if !tacto}<kbd>{pone}</kbd> pon barricadas, torretas y trampas{/if}{#if h.viene}{#if !tacto}<br>{/if}Sigue: <b>{h.viene}</b>{/if}</p>
	</section>
{/if}

<style>
	.bandeja { position: absolute; left: 0; right: 0; top: calc(var(--arriba) + 50px); display: grid; justify-items: center; gap: 6px; padding: 0 8px; text-shadow: none; pointer-events: none; animation: baja .18s ease-out; }
	@keyframes baja { from { transform: translateY(-14px); opacity: 0; } }
	h2 { margin: 0; font: 400 21px/1.1 var(--letrero); color: var(--amarillo); -webkit-text-stroke: 6px var(--tinta); paint-order: stroke fill; }
	p { margin: 0; font-size: 16px; background: #1a1622c8; border-radius: 9px; padding: 3px 12px 5px; text-align: center; } p b { color: var(--amarillo); }
	.tres { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; width: min(560px, 100%); }
	button { position: relative; pointer-events: auto; display: grid; justify-items: center; align-content: center; gap: 3px; min-height: 92px; padding: 8px 6px 9px; border: 3px solid var(--tinta); border-radius: 12px; background: #2d2540f0; color: var(--crema); font-size: 15px; text-align: center; touch-action: none; }
	button b { font: 400 17px/1.1 var(--letrero); color: var(--amarillo); } button small { font-size: 14px; line-height: 1.2; } button em { font: 400 17px/1 var(--letrero); color: var(--crema); }
	button:active { background: #fff4de; color: var(--tinta); } button.no { opacity: .72; } button.no b { color: var(--crema); }
	kbd { font: inherit; font-size: 14px; background: var(--crema); color: var(--tinta); border-radius: 5px; padding: 0 7px; } button kbd { position: absolute; left: 6px; top: 6px; }
	i { display: flex; gap: 4px; } u { width: 12px; height: 6px; border-radius: 3px; background: #6a5c7c; } u.ya { background: var(--amarillo); } u.esta { background: #5fd36a; }
	.compra { display: flex; align-items: center; gap: 10px; text-align: left; font-size: 18px; color: var(--crema); } .compra svg { flex: none; color: var(--amarillo); } .compra small { display: block; font-size: 14px; color: #d9cddd; } .compra em { font: 400 18px/1 var(--letrero); white-space: nowrap; }
	@media (max-aspect-ratio: 1/1) { .bandeja { top: calc(var(--arriba) + 178px); } button { min-height: 104px; } button b { font-size: 16px; } }
	@media (max-height: 430px) { button { min-height: 74px; padding: 5px 6px 6px; } h2 { font-size: 17px; } p { font-size: 14px; } .compra { font-size: 15px; } .tres { width: min(470px, 62vw); } }
	@media (prefers-reduced-motion: reduce) { .bandeja { animation: none; } }
</style>
