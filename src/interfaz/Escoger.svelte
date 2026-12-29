<script lang="ts">
	// Modo, mapa y las tres armas de la mochila.
	import type { Juego } from '../juego/juego.svelte';
	import { ARMAS, type TipoArma } from '../nucleo/datos';
	import { mapasDe, NOMBRE_MAPA } from '../nucleo/mapas';
	import { MODOS, type Modo } from '../nucleo/reglas';
	import Arma from './Arma.svelte';
	import Dado from './Dado.svelte';
	let { j, cierra }: { j: Juego; cierra: () => void } = $props();
	const a = $derived(j.ajustes), modos = Object.values(MODOS), tipos = Object.keys(ARMAS) as TipoArma[], mapas = $derived(mapasDe(a.modo)), r = $derived(MODOS[a.modo]);
	const modo = (m: Modo) => { a.azar = false; a.modo = m; if (a.mapa && !mapasDe(m).includes(a.mapa)) a.mapa = ''; j.aplicar(); };
	/** Entra la nueva y sale la que lleva más tiempo escogida. */
	const poner = (t: TipoArma) => { if (!a.armas.includes(t)) { a.armas = [...a.armas.slice(1), t]; j.aplicar(); } };
</script>

<section aria-label="Modo, mapa y armas">
	<div class="caja">
		<header><h2>¿Qué jugamos?</h2><button class="boton" onclick={cierra}>Listo</button></header>
		<div class="modos" role="radiogroup" aria-label="Modo">
			<button class="todo" role="radio" aria-checked={a.azar} onclick={() => { a.azar = true; j.aplicar(); }}><Dado /><span><b>Lo que sea</b><small>Cada partida trae otro modo, otro mapa y otras armas. Ningún modo se repite hasta que salgan todos.</small></span></button>
			{#each modos as m (m.id)}<button role="radio" aria-checked={!a.azar && a.modo === m.id} onclick={() => modo(m.id)}><b>{m.nombre}</b><small>{m.lema}</small></button>{/each}
		</div>
		{#if !a.azar}
		<h3>Mapa contra bots</h3>
		<div class="mapas" role="radiogroup" aria-label="Mapa">
			{#each mapas as m (m)}<button role="radio" aria-checked={a.mapa === m} onclick={() => { a.mapa = m; j.aplicar(); }}>{NOMBRE_MAPA[m]}</button>{/each}
			{#if mapas.length > 1}<button role="radio" aria-checked={!a.mapa} onclick={() => { a.mapa = ''; j.aplicar(); }}>Al azar</button>{/if}
		</div>
		{#if r.zombis}
			<h3>Compañeros bots</h3>
			<div class="mapas cuatro" role="radiogroup" aria-label="Compañeros bots">{#each [0, 1, 2, 3] as n (n)}<button role="radio" aria-checked={a.compas === n} onclick={() => { a.compas = n; j.aplicar(); }}>{n || 'Solo'}</button>{/each}</div>
		{/if}
		{#if r.zombis}<p>Arrancas con pistola. Con tus puntos compras armas y pones barricadas, torretas y trampas. Al acabar cada oleada escoges una mejora.</p>{:else}
			<h3>Tus tres armas</h3>
			{#if r.armas}<p>En {r.nombre} todos llevan {r.armas.map((q) => ARMAS[q].nombre.toLowerCase()).join(' y ')}.</p>{:else if r.con && !a.armas.includes(r.con)}<p>Aquí la {ARMAS[r.con].nombre.toLowerCase()} va de segunda, para que a pie puedas con un carro.</p>{/if}
			<div class={['armas', { fijas: r.armas }]}>
				{#each tipos as t (t)}<button aria-pressed={a.armas.includes(t)} onclick={() => poner(t)}><Arma n={t} alto={20} /><span>{ARMAS[t].nombre}</span>{#if a.armas.includes(t)}<b>{a.armas.indexOf(t) + 1}</b>{/if}</button>{/each}
			</div>
		{/if}
		{/if}
	</div>
	<div class="pie"><button class="boton" id="escogido" onclick={() => { cierra(); if (j.hayServidor) j.entrarEnLinea(); else j.jugar(); }}>Jugar {a.azar ? 'lo que sea' : r.nombre}</button></div>
</section>

<style>
	section { position: fixed; inset: 0; z-index: 6; display: grid; grid-template: minmax(0, 1fr) auto / 100%; justify-items: center; align-items: center; gap: 10px; background: #1a1622f0; padding: 12px; }
	.pie { width: min(760px, 100%); } .pie .boton { width: 100%; background: var(--rojo); color: var(--crema); font-size: clamp(17px, 4.6vw, 24px); min-height: 58px; padding: 10px 8px 8px; }
	.caja { width: min(760px, 100%); max-height: 100%; overflow-y: auto; touch-action: pan-y; display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
	header { display: grid; grid-template-columns: minmax(0, 1fr) 110px; align-items: center; } header .boton { width: 100%; padding: 13px 4px 11px; }
	h2 { margin: 0; font: 400 26px/1 var(--letrero); color: var(--amarillo); }
	h3 { margin: 6px 0 -4px; font-size: 17px; }
	p { margin: 0; font-size: 17px; }
	.modos { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; } .mapas { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
	.modos button, .mapas button, .armas button { border: 3px solid var(--tinta); border-radius: 10px; background: #3a3148; color: var(--crema); min-height: 48px; padding: 6px 8px; font-weight: 700; font-size: 17px; width: 100%; }
	.modos button { text-align: left; padding: 10px 12px; display: grid; align-content: start; gap: 3px; } .modos b { font: 400 17px/1.15 var(--letrero); color: var(--amarillo); } .modos small { font-size: 16px; line-height: 1.25; font-weight: 600; }
	.modos .todo { grid-column: 1 / -1; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 12px; background: #57412a; } .todo span { display: grid; gap: 3px; } .todo b { font-size: 21px; }
	.modos button[aria-checked='true'] b { color: var(--tinta); }
	button[aria-checked='true'], .armas button[aria-pressed='true'] { background: var(--turquesa); color: var(--tinta); }
	.armas { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; } .fijas { opacity: .45; }
	.armas button { position: relative; display: flex; align-items: center; gap: 10px; min-height: 54px; }
	.armas b { margin-left: auto; font: 400 17px/1 var(--letrero); }
	.cuatro { grid-template-columns: repeat(4, minmax(0, 1fr)); }
	@media (min-width: 560px) { .modos { grid-template-columns: repeat(2, minmax(0, 1fr)); } .armas { grid-template-columns: repeat(3, minmax(0, 1fr)); } .mapas { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
	@media (max-height: 430px) { section { padding: 8px 12px; gap: 7px; } .pie .boton { min-height: 44px; font-size: 18px; } }
</style>
