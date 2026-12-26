<script lang="ts">
	// Modo, mapa y las tres armas de la mochila.
	import type { Juego } from '../juego/juego.svelte';
	import { ARMAS, type TipoArma } from '../nucleo/datos';
	import { mapasDe, NOMBRE_MAPA } from '../nucleo/mapas';
	import { MODOS, type Modo } from '../nucleo/reglas';
	import Arma from './Arma.svelte';
	let { j, cierra }: { j: Juego; cierra: () => void } = $props();
	const a = $derived(j.ajustes), modos = Object.values(MODOS), tipos = Object.keys(ARMAS) as TipoArma[], mapas = $derived(mapasDe(a.modo)), r = $derived(MODOS[a.modo]);
	const modo = (m: Modo) => { a.modo = m; if (a.mapa && !mapasDe(m).includes(a.mapa)) a.mapa = ''; j.aplicar(); };
	/** Entra la nueva y sale la que lleva más tiempo escogida. */
	const poner = (t: TipoArma) => { if (!a.armas.includes(t)) { a.armas = [...a.armas.slice(1), t]; j.aplicar(); } };
</script>

<section aria-label="Modo, mapa y armas">
	<div class="caja">
		<header><h2>Tu partida</h2><button class="boton" onclick={cierra}>Listo</button></header>
		<div class="modos" role="radiogroup" aria-label="Modo">
			{#each modos as m (m.id)}<button role="radio" aria-checked={a.modo === m.id} onclick={() => modo(m.id)}>{m.nombre}</button>{/each}
		</div>
		<p>{r.lema}</p>
		<h3>Mapa contra bots</h3>
		<div class="mapas" role="radiogroup" aria-label="Mapa">
			{#each mapas as m (m)}<button role="radio" aria-checked={a.mapa === m} onclick={() => { a.mapa = m; j.aplicar(); }}>{NOMBRE_MAPA[m]}</button>{/each}
			{#if mapas.length > 1}<button role="radio" aria-checked={!a.mapa} onclick={() => { a.mapa = ''; j.aplicar(); }}>Al azar</button>{/if}
		</div>
		{#if r.zombis}
			<h3>Compañeros bots</h3>
			<div class="mapas cuatro" role="radiogroup" aria-label="Compañeros bots">{#each [0, 1, 2, 3] as n (n)}<button role="radio" aria-checked={a.compas === n} onclick={() => { a.compas = n; j.aplicar(); }}>{n || 'Solo'}</button>{/each}</div>
		{/if}
		{#if r.zombis}<p>Arrancas con pistola. Las demás se compran con los puntos de la partida.</p>{:else}
			<h3>Tus tres armas</h3>
			{#if r.armas}<p>En {r.nombre} todos llevan {r.armas.map((q) => ARMAS[q].nombre.toLowerCase()).join(' y ')}.</p>{:else if r.con && !a.armas.includes(r.con)}<p>Aquí la {ARMAS[r.con].nombre.toLowerCase()} va de segunda, para que a pie puedas con un carro.</p>{/if}
			<div class={['armas', { fijas: r.armas }]}>
				{#each tipos as t (t)}<button aria-pressed={a.armas.includes(t)} onclick={() => poner(t)}><Arma n={t} alto={20} /><span>{ARMAS[t].nombre}</span>{#if a.armas.includes(t)}<b>{a.armas.indexOf(t) + 1}</b>{/if}</button>{/each}
			</div>
		{/if}
	</div>
</section>

<style>
	section { position: fixed; inset: 0; z-index: 6; display: grid; grid-template-columns: 100%; place-items: center; background: #1a1622d9; padding: 12px; }
	.caja { width: min(620px, 100%); max-height: 100%; overflow-y: auto; touch-action: pan-y; display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
	header { display: grid; grid-template-columns: minmax(0, 1fr) 110px; align-items: center; } header .boton { width: 100%; padding: 13px 4px 11px; }
	h2 { margin: 0; font: 400 26px/1 var(--letrero); color: var(--amarillo); }
	h3 { margin: 6px 0 -4px; font-size: 17px; }
	p { margin: 0; font-size: 17px; }
	.modos, .mapas { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
	.modos button, .mapas button, .armas button { border: 3px solid var(--tinta); border-radius: 10px; background: #3a3148; color: var(--crema); min-height: 48px; padding: 6px 8px; font-weight: 700; font-size: 17px; width: 100%; }
	button[aria-checked='true'], .armas button[aria-pressed='true'] { background: var(--turquesa); color: var(--tinta); }
	.armas { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; } .fijas { opacity: .45; }
	.armas button { position: relative; display: flex; align-items: center; gap: 10px; min-height: 54px; }
	.armas b { margin-left: auto; font: 400 17px/1 var(--letrero); }
	.cuatro { grid-template-columns: repeat(4, minmax(0, 1fr)); }
	@media (min-width: 560px) { .modos, .armas { grid-template-columns: repeat(3, minmax(0, 1fr)); } .mapas { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
</style>
