<script lang="ts">
	import { ARMAS } from '../nucleo/datos';
	import type { Juego } from '../juego/juego.svelte';
	import Arma from './Arma.svelte';
	import Tabla from './Tabla.svelte';
	let { j }: { j: Juego } = $props();
	const h = $derived(j.hud);
	const reloj = $derived(`${Math.floor(h.queda / 60)}:${String(h.queda % 60).padStart(2, '0')}`);
	const viva = $derived(j.golpes[j.golpes.length - 1]);
	const tacto = $derived(j.aparato === 'tactil');
</script>

<div class={['hud', { tacto, lupa: h.lupa }]}>
	{#if h.lupa}<div class="vidrio"><i></i></div>{/if}
	{#if h.vida < 45 && !h.muerto}<div class="peligro" style:opacity={(45 - h.vida) / 45}></div>{/if}
	{#each j.heridas as q (q.k)}<div class="herida" style:transform="rotate({q.giro}rad)"><i></i></div>{/each}

	<div class="arriba">
		<div class="marcador"><b class={{ gana: h.puesto === 1 }}>{h.puesto}.º</b><span><strong>{h.bajas}</strong> / {h.meta}</span><time class={{ poco: h.queda <= 30 }}>{reloj}</time></div>
	</div>
	<ul class="feed">
		{#each j.feed as f (f.k)}<li class={{ mio: f.mio, mia: f.mia }}>{#if f.de !== f.a}<span>{f.de}</span>{/if}<Arma n={f.arma} alto={12} />{#if f.cabeza}<em>cabeza</em>{/if}<span>{f.a}</span></li>{/each}
	</ul>

	{#if !h.muerto && !h.baile}
		{#if !h.lupa && !(h.mira > 0.5 && h.armas[h.arma] !== 'metralleta' && !tacto)}
			<div class={['cruz', { sobre: h.objetivo }]} style:--a="{Math.max(3, h.cruz)}px" style:opacity={h.armas[h.arma] === 'metralleta' && h.mira > 0.6 ? 0.25 : 1}>
				{#if h.armas[h.arma] === 'bazuca'}<s></s>{:else}<i></i><i></i><i></i><i></i>{/if}<u></u>
			</div>
		{/if}
		{#if h.objetivo}<div class="nombre">{h.objetivo}</div>{/if}
		{#if h.recarga}<div class="recarga"><i style:transform="scaleX({h.recarga})"></i></div>{/if}
	{/if}
	{#key viva?.k}{#if viva}<div class={['toque', { cabeza: viva.cabeza, mata: viva.mata }]}><i></i><i></i><i></i><i></i></div>{/if}{/key}
	{#each j.numeros as n (n.k)}<div class={['numero', { cabeza: n.cabeza }]} style:left="{n.x}%" style:top="{n.y}%">{n.n}</div>{/each}
	{#key j.cartel?.k}{#if j.cartel}<div class="cartel">{#if j.cartel.titulo}<b>{j.cartel.titulo}</b>{/if}<span>{j.cartel.sub}</span></div>{/if}{/key}

	{#if h.muerto}
		<div class="caido"><b>{h.verdugo ? `Te eliminó ${h.verdugo}` : h.con === 'agua' ? 'Al agua, pato' : 'Esa fue tuya'}</b><span>{#if h.verdugo && h.con !== 'agua'}<Arma n={h.con} alto={16} />{/if} Vuelves en {h.vuelve.toFixed(1).replace('.', ',')}</span></div>
	{:else if h.baile}
		<div class="caido baila"><b>{h.celebra ? 'Celebrando' : 'Bailando'}</b><span>Muévete para seguir</span></div>
	{/if}

	<div class={['vida', { baja: h.vida < 35 }]}><strong>{h.vida}</strong><div><i style:transform="scaleX({h.vida / 100})"></i></div></div>
	<div class="armas">
		<div class={['balas', { pocas: h.balas <= h.cargador * 0.2 }]}><strong>{h.balas}</strong><span>/ {h.cargador}</span></div>
		<ol>{#each h.armas as a, i (a)}<li class={{ puesta: i === h.arma }}>{#if !tacto}<small>{i + 1}</small>{/if}<Arma n={a} alto={15} />{#if i === h.arma && !tacto}<span>{ARMAS[a].nombre}</span>{/if}</li>{/each}</ol>
	</div>
	{#if j.pistas && !tacto && !h.muerto}
		<div class="pistas">{#if j.aparato === 'control'}<span>Gatillo derecho dispara</span><span>Gatillo izquierdo apunta</span><span>B se barre</span><span>Y cambia de arma</span>{:else}<span><kbd>WASD</kbd> corre</span><span><kbd>Mayús</kbd> se barre</span><span><kbd>Clic der.</kbd> apunta</span><span><kbd>1 2 3</kbd> cambia de arma</span><span><kbd>T</kbd> baila</span>{#if j.red}<span><kbd>V</kbd> dice algo</span>{/if}{/if}</div>
	{/if}
	{#if j.red}
		{#if j.red.estado === 'volviendo'}<div class="red">Se cayó la red. Volviendo a tu partida…</div>{:else if j.red.ping > 220}<div class="red">Red lenta: {j.red.ping} ms</div>{/if}
	{/if}
	{#if j.verTabla}<div class="tabla"><Tabla filas={j.filas} /></div>{/if}
</div>

<style>
	.hud { position: fixed; inset: 0; pointer-events: none; overflow: hidden; text-shadow: 0 2px 0 #1a1622, 0 0 6px #1a162288; }
	.hud :global(svg) { filter: drop-shadow(0 2px 0 #1a1622); }
	.arriba { position: absolute; top: var(--arriba); left: 0; right: 0; display: grid; justify-items: center; }
	.marcador { display: flex; align-items: center; gap: 14px; background: #1a1622b8; border-radius: 10px; padding: 4px 14px 5px; font-size: 19px; font-variant-numeric: tabular-nums; text-shadow: none; }
	.marcador b { font: 400 21px/1 var(--letrero); color: var(--crema); } .marcador b.gana { color: var(--amarillo); }
	.marcador strong { font-size: 23px; } .marcador time.poco { color: #ff8f7a; }
	.feed { position: absolute; top: calc(var(--arriba) + 2px); right: var(--orillad); margin: 0; padding: 0; list-style: none; display: grid; gap: 4px; justify-items: end; font-size: 16px; }
	.feed li { display: flex; align-items: center; gap: 8px; background: #1a162299; border-radius: 6px; padding: 2px 9px 3px; text-shadow: none; animation: entra .16s ease-out; max-width: 60vw; white-space: nowrap; }
	.feed li > * { flex: none; margin-left: 0; } .feed li :global(* + *) { margin-left: 2px; }
	.feed em { font-style: normal; font-size: 13px; color: var(--amarillo); }
	.feed .mio { background: var(--amarillo); color: var(--tinta); } .feed .mio em { color: #8f2018; } .feed .mio :global(svg) { filter: none; }
	.feed .mia { background: #a8221c; }
	.cruz { position: absolute; left: 50%; top: 50%; color: #fff; }
	.cruz i { position: absolute; width: 9px; height: 2.5px; margin: -1.25px 0 0 -4.5px; background: currentColor; box-shadow: 0 0 0 1px #1a1622a0; }
	.cruz i:nth-child(1) { transform: translateX(calc(var(--a) + 6px)); } .cruz i:nth-child(2) { transform: translateX(calc(-1 * var(--a) - 6px)); }
	.cruz i:nth-child(3) { transform: translateY(calc(var(--a) + 6px)) rotate(90deg); } .cruz i:nth-child(4) { transform: translateY(calc(-1 * var(--a) - 6px)) rotate(90deg); }
	.cruz u { position: absolute; width: 3px; height: 3px; margin: -1.5px; background: currentColor; box-shadow: 0 0 0 1px #1a1622a0; }
	.cruz s { position: absolute; width: 34px; height: 34px; margin: -17px; border: 2.5px solid currentColor; border-radius: 50%; box-shadow: 0 0 0 1px #1a162280, inset 0 0 0 1px #1a162280; }
	.cruz.sobre { color: #ff5a44; }
	.nombre { position: absolute; left: 0; right: 0; top: calc(50% + 44px); text-align: center; font-size: 17px; color: #ffb3a6; }
	.recarga { position: absolute; left: calc(50% - 40px); top: calc(50% + 32px); width: 80px; height: 6px; background: #1a1622aa; border-radius: 3px; overflow: hidden; }
	.recarga i { display: block; height: 100%; background: var(--amarillo); transform-origin: left; }
	.toque { position: absolute; left: 50%; top: 50%; color: #fff; animation: toque .22s ease-out forwards; }
	.toque i { position: absolute; width: 11px; height: 3px; margin: -1.5px -5.5px; background: currentColor; box-shadow: 0 0 0 1px #1a162290; }
	.toque i:nth-child(1) { transform: rotate(45deg) translateX(14px); } .toque i:nth-child(2) { transform: rotate(135deg) translateX(14px); } .toque i:nth-child(3) { transform: rotate(225deg) translateX(14px); } .toque i:nth-child(4) { transform: rotate(315deg) translateX(14px); }
	.toque.cabeza { color: var(--amarillo); } .toque.mata { color: #ff4a36; animation-duration: .34s; }
	@keyframes toque { 0% { transform: scale(1.35); } 60% { transform: scale(1); opacity: 1; } 100% { transform: scale(.95); opacity: 0; } }
	.numero { position: absolute; font: 400 22px/1 var(--letrero); color: #fff; -webkit-text-stroke: 5px #1a1622; paint-order: stroke fill; text-shadow: none; animation: sube .7s ease-out forwards; margin: -20px 0 0 18px; }
	.numero.cabeza { color: var(--amarillo); font-size: 29px; }
	@keyframes sube { 0% { transform: scale(1.5); } 18% { transform: scale(1); } 100% { transform: translate(14px, -44px); opacity: 0; } }
	.cartel { position: absolute; left: 0; right: 0; top: 64%; display: grid; justify-items: center; gap: 2px; animation: cartel 1.9s ease-out forwards; font-size: 21px; }
	.cartel b { font: 400 clamp(26px, 5vw, 44px)/1 var(--letrero); color: var(--amarillo); -webkit-text-stroke: 8px #1a1622; paint-order: stroke fill; text-shadow: none; transform: rotate(-2deg); }
	@keyframes cartel { 0% { transform: scale(1.5); opacity: 0; } 8% { transform: scale(1); opacity: 1; } 78% { opacity: 1; } 100% { opacity: 0; transform: translateY(-10px); } }
	.caido { position: absolute; left: 0; right: 0; top: 22%; display: grid; justify-items: center; gap: 10px; text-align: center; font-size: 20px; padding: 0 12px; }
	.caido b { font: 400 clamp(22px, 5vw, 40px)/1.05 var(--letrero); -webkit-text-stroke: 7px #1a1622; paint-order: stroke fill; text-shadow: none; }
	.caido span { display: flex; align-items: center; gap: 10px; }
	.caido.baila { top: 14%; } .caido.baila b { color: var(--rosa); }
	.vida { position: absolute; left: var(--orilla); bottom: var(--abajo); display: flex; align-items: center; gap: 12px; }
	.vida strong, .balas strong { font: 400 42px/1 var(--letrero); -webkit-text-stroke: 8px #1a1622; paint-order: stroke fill; text-shadow: none; }
	.vida div { width: min(210px, 24vw); height: 16px; background: #1a1622c0; border: 3px solid #1a1622; border-radius: 6px; overflow: hidden; }
	.vida div i { display: block; height: 100%; background: #5fd66a; transform-origin: left; transition: transform .12s; }
	.vida.baja strong { color: #ff7a66; } .vida.baja div i { background: #ff5a44; }
	.armas { position: absolute; right: var(--orillad); bottom: var(--abajo); display: grid; justify-items: end; gap: 6px; }
	.balas { display: flex; align-items: baseline; gap: 6px; font-size: 21px; } .balas.pocas strong { color: #ff7a66; }
	ol { margin: 0; padding: 0; list-style: none; display: flex; gap: 6px; text-shadow: none; }
	ol li { display: flex; align-items: center; gap: 7px; background: #1a1622a8; border-radius: 8px; padding: 6px 10px; opacity: .75; } ol .puesta { background: var(--amarillo); color: var(--tinta); opacity: 1; } ol .puesta :global(svg) { filter: none; }
	small { font-size: 14px; }
	.red { position: absolute; left: 50%; top: calc(var(--arriba) + 46px); transform: translateX(-50%); background: #a8221c; border-radius: 8px; padding: 4px 14px; font-size: 17px; text-shadow: none; white-space: nowrap; }
	.pistas { position: absolute; left: var(--orilla); bottom: calc(var(--abajo) + 62px); display: grid; gap: 5px; font-size: 16px; }
	kbd { font: inherit; background: var(--crema); color: var(--tinta); border-radius: 5px; padding: 0 7px; text-shadow: none; }
	.herida { position: absolute; left: 50%; top: 50%; width: 0; height: 0; } .herida i { position: absolute; left: -46px; top: min(-24vh, -110px); width: 92px; height: 20px; background: radial-gradient(ellipse at 50% 100%, transparent 58%, #ff3d2c 60%); }
	.peligro { position: absolute; inset: 0; box-shadow: inset 0 0 22vmin #d8261ccc; }
	.vidrio { position: absolute; inset: 0; background: radial-gradient(circle at 50% 50%, transparent 41.5vmin, #0c0a10 42vmin); }
	.vidrio::before, .vidrio::after { content: ''; position: absolute; background: #0c0a10; } .vidrio::before { left: calc(50% - .75px); width: 1.5px; top: calc(50% - 42vmin); height: 84vmin; } .vidrio::after { top: calc(50% - .75px); height: 1.5px; left: calc(50% - 42vmin); width: 84vmin; }
	.vidrio i { position: absolute; z-index: 1; left: 50%; top: 50%; width: 5px; height: 5px; margin: -2.5px; background: #ff4a36; border-radius: 50%; }
	.tabla { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(520px, calc(100% - 24px)); text-shadow: none; }
	@keyframes entra { from { transform: translateX(20px); opacity: 0; } }
	.tacto .vida { bottom: auto; top: var(--arriba); } .tacto .vida strong { font-size: 25px; -webkit-text-stroke-width: 6px; } .tacto .vida div { width: min(96px, 16vw); height: 14px; }
	.tacto .armas { display: none; } .tacto .cartel { top: 24%; }
	.tacto .feed { font-size: 14px; }
	@media (max-aspect-ratio: 1/1) {
		.feed { top: calc(var(--arriba) + 46px); }
		.tacto .arriba { justify-items: end; padding-right: var(--orillad); } .tacto .marcador { font-size: 15px; gap: 9px; padding: 3px 9px 4px; } .tacto .marcador b, .tacto .marcador strong { font-size: 18px; }
		.tacto .vida div { width: 48px; } .tacto .vida { gap: 7px; }
	}
	@media (prefers-reduced-motion: reduce) { .numero, .cartel, .feed li { animation-duration: 1.2s; } }
</style>
