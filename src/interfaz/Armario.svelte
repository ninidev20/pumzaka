<script lang="ts">
	// Lo que llevas puesto. Se ve en 3D al lado mientras lo cambias.
	import { esprayDe } from '../arte/llega';
	import { pinturaPara } from '../arte/pintas';
	import { ASPECTOS, PERSONAJES, nombreTraje } from '../juego/aspectos';
	import type { Juego } from '../juego/juego.svelte';
	import { ARMAS } from '../nucleo/datos';
	import { BAILES, BOCINAS, EFECTOS, ESPRAIS, G, mudas, PINTAS, TIPOS } from '../nucleo/galas';
	import { nivelPara, tipoDe, type Tipo } from '../nucleo/progreso';
	import { tuya } from '../nucleo/tienda';
	import Arma from './Arma.svelte';
	import Muestra from './Muestra.svelte';
	let { j }: { j: Juego } = $props();
	const a = $derived(j.prueba ?? j.ajustes), nivel = $derived(j.perfil.nivel.nivel), quien = $derived(ASPECTOS[a.aspecto].cabeza), puesta = $derived(a.gala[TIPOS.indexOf(j.verArma)]);
	const hojas = [['personaje', 'Quién'], ['armas', 'Armas'], ['baile', 'Baile'], ['efecto', 'Efecto'], ['espray', 'Espray'], ['carro', 'Carro']] as const;
	/** Lo cerrado se puede probar aquí, pero no se lleva puesto. */
	let falta = $state(0);
	const mia = (t: Tipo, n: number) => tuya(t, n, j.perfil.compradas);
	/** Lo que se compra no sale aquí hasta que es tuyo. */
	const sale = (t: Tipo, n: number) => nivelPara(t, n) > 0 || mia(t, n);
	const pide = (t: Tipo, n: number) => { if (mia(t, n)) return 0; const q = nivelPara(t, n); return q > nivel ? q : 0; };
	const pon = (i: number, n: number) => { const gala = j.ajustes.gala.map((v, k) => (k === i ? n : v)); falta = pide(tipoDe(i), n); if (falta) j.probar({ gala }); else { j.ajustes.gala = gala; j.aplicar(); } };
	const viste = (n: number) => { falta = pide('gente', n); if (falta) j.probar({ aspecto: n }); else { j.ajustes.aspecto = n; j.aplicar(); } };
	const va = (k: typeof j.armario) => { j.armario = k; j.prueba = null; falta = 0; };
	const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
	const lista = $derived(j.armario === 'baile' ? BAILES : EFECTOS), cual = $derived(j.armario === 'baile' ? G.baile : G.efecto);
	const muda = $derived(Math.max(0, mudas(quien).indexOf(a.aspecto)));
	/** Al cambiar de personaje se queda la misma muda, si la tienes. */
	const suya = (i: number) => { const m = mudas(i)[muda]; return sale('gente', m) && !pide('gente', m) ? m : mudas(i)[0]; };
</script>

{#snippet cierre(q: number)}{#if q}<em aria-label="Se abre en el nivel {q}"><svg viewBox="0 0 9 10" width="9" height="10" aria-hidden="true"><path fill="currentColor" d="M2 0h5v1h1v3h1v6H0V4h1V1h1zm1 1v3h3V1z"/></svg>{q}</em>{/if}{/snippet}

<section class="armario" aria-label="Armario">
	<header>
		<div class="hojas" role="tablist">{#each hojas as [k, n]}<button role="tab" aria-selected={j.armario === k} onclick={() => va(k)}>{n}</button>{/each}</div>
	</header>
	<div class="dentro">
		{#if j.armario === 'personaje'}
			<div class="cuatro" role="radiogroup" aria-label="Personaje">{#key j.arte}{#each PERSONAJES as p, i}<button role="radio" aria-checked={quien === i} onclick={() => viste(suya(i))}>{p.nombre}</button>{/each}{/key}</div>
			{#key j.arte}<p><b>{PERSONAJES[quien].oficio}.</b> {PERSONAJES[quien].dice}</p>{/key}
			<div class="tres" role="radiogroup" aria-label="Muda">{#each mudas(quien).filter((m) => sale('gente', m)) as m, i (m)}<button role="radio" aria-checked={a.aspecto === m} aria-label={nombreTraje(m)} onclick={() => viste(m)}><span class="colores">{#each [0, 1, 2, 5] as q}<i style:background={hex(ASPECTOS[m].colores[q])}></i>{/each}</span><small>{nombreTraje(m)}</small>{@render cierre(pide('gente', m))}</button>{/each}</div>
		{:else if j.armario === 'armas'}
			<div class="tiras" role="radiogroup" aria-label="Arma">{#each TIPOS as t}<button role="radio" aria-checked={j.verArma === t} aria-label={ARMAS[t].nombre} onclick={() => { j.verArma = t; j.prueba = null; falta = 0; }}><Arma n={t} alto={16} /></button>{/each}</div>
			<div class="pintas" role="radiogroup" aria-label="Pintura de {ARMAS[j.verArma].nombre}">{#each PINTAS as n, i}{#if sale('pinta', i)}<button role="radio" aria-checked={puesta === i} onclick={() => pon(TIPOS.indexOf(j.verArma), i)}>{#key j.arte}<Muestra dibujo={() => pinturaPara(i,j.verArma)} ancho={96} alto={48} completa />{/key}<span>{n}</span>{@render cierre(pide('pinta', i))}</button>{/if}{/each}</div>
		{:else if j.armario === 'carro'}
			<div class="dos" role="radiogroup" aria-label="Cuál mirar">{#each ['pickup', 'tanque', 'heli', 'avion'] as const as t}<button role="radio" aria-checked={j.verMueble === t} onclick={() => (j.verMueble = t)}>{t === 'heli' ? 'Helicóptero' : t === 'avion' ? 'Avioneta' : t === 'pickup' ? 'Pickup' : 'Tanque'}</button>{/each}</div>
			<div class="pintas" role="radiogroup" aria-label="Pintura del carro">{#each PINTAS as n, i}{#if sale('carro', i)}<button role="radio" aria-checked={a.gala[G.carro] === i} onclick={() => pon(G.carro, i)}>{#key j.arte}<Muestra dibujo={() => pinturaPara(i,j.verMueble)} ancho={96} alto={48} completa />{/key}<span>{n}</span>{@render cierre(pide('carro', i))}</button>{/if}{/each}</div>
			<h3>Bocina</h3>
			<div class="dos" role="radiogroup" aria-label="Bocina">{#each BOCINAS as n, i}{#if sale('bocina', i)}<button role="radio" aria-checked={a.gala[G.bocina] === i} onclick={() => { pon(G.bocina, i); j.pitar(i); }}>{n}{@render cierre(pide('bocina', i))}</button>{/if}{/each}</div>
			<p>El carro que manejas se pinta con lo tuyo. Toca la bocina con {j.aparato === 'teclado' ? 'la T' : 'el botón Bocina'}.</p>
		{:else if j.armario === 'espray'}
			<div class="cuatro" role="radiogroup" aria-label="Espray">{#each ESPRAIS as n, i}{#if sale('espray', i)}<button class="cromo" role="radio" aria-checked={a.gala[G.espray] === i} onclick={() => pon(G.espray, i)}>{#key j.arte}<Muestra dibujo={() => esprayDe(i)} ancho={32} alto={32} />{/key}<span>{n}</span>{@render cierre(pide('espray', i))}</button>{/if}{/each}</div>
			<p>En la partida, párate frente a una pared y {j.aparato === 'teclado' ? 'toca la X' : j.aparato === 'tactil' && j.ajustes.solo ? 'toca Más y Pintar' : 'toca Pintar'}.</p>
		{:else}
			<div class="dos" role="radiogroup" aria-label={j.armario === 'baile' ? 'Baile' : 'Efecto al tumbar a alguien'}>{#each lista as n, k}{#if sale(tipoDe(cual), k)}<button role="radio" aria-checked={a.gala[cual] === k} onclick={() => pon(cual, k)}>{n}{@render cierre(pide(tipoDe(cual), k))}</button>{/if}{/each}</div>
			<p>{j.armario === 'baile' ? 'Sale al bailar y cuando celebras una baja.' : 'Sale cuando tumbas a alguien.'}</p>
		{/if}
	</div>
	<footer><span role="status">{falta ? `Se abre en el nivel ${falta}. Por ahora solo te lo pruebas.` : 'Nada de esto cambia la pelea.'}</span><button class="boton" onclick={() => va('')}>Listo</button></footer>
</section>

<style>
	.armario { position: fixed; z-index: 4; left: 0; right: 0; bottom: 0; height: 54%; background: #1a1622f2; border-top: 4px solid var(--amarillo); display: grid; grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr); gap: 10px; padding: 12px var(--orillad) var(--abajo) var(--orilla); }
	.hojas { display: grid; grid-template-columns: repeat(6, auto); justify-content: space-between; gap: 4px; }
	button { font-weight: 700; color: var(--crema); }
	.hojas button { border: 0; border-bottom: 4px solid transparent; background: none; min-height: 44px; font-size: 16px; padding: 0; } .hojas button[aria-selected='true'] { color: var(--amarillo); border-color: var(--amarillo); }
	.dentro { overflow-y: auto; touch-action: pan-y; display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; align-content: start; }
	.dentro [role='radiogroup'] { display: grid; gap: 7px; } .cuatro { grid-template-columns: repeat(4, minmax(0, 1fr)); } .tres { grid-template-columns: repeat(3, minmax(0, 1fr)); } .dos { grid-template-columns: repeat(2, minmax(0, 1fr)); } .tiras { grid-template-columns: repeat(6, minmax(0, 1fr)); } .pintas { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	em { position: absolute; top: 2px; right: 2px; display: flex; gap: 4px; align-items: center; font-style: normal; font-size: 14px; line-height: 1; background: #1a1622; color: var(--amarillo); border-radius: 6px; padding: 3px 6px; }
	.dentro button { position: relative; border: 3px solid var(--tinta); border-radius: 10px; background: #3a3148; min-height: 46px; padding: 4px; font-size: 16px; overflow: hidden; min-width: 0; }
	.dentro button[aria-checked='true'] { border-color: var(--amarillo); background: #57496b; }
	.tiras button { display: grid; place-items: center; padding: 0; } .tiras button[aria-checked='true'] { background: var(--amarillo); color: var(--tinta); }
	.pintas button, .cromo { padding: 0; display: grid; grid-template-columns: minmax(0, 1fr); } .pintas span, .cromo span { padding: 3px 4px 5px; font-size: 15px; line-height: 1.1; } .cromo :global(canvas) { width: 64px; max-width: 86%; margin: 5px auto 0; } .cromo span { font-size: 13px; }
	.colores { display: flex; gap: 5px; justify-content: center; } .colores i { width: 18px; height: 18px; border-radius: 5px; border: 2px solid #1a1622; }
	h3 { margin: 4px 0 -4px; font-size: 16px; }
	p { margin: 0; font-size: 16px; line-height: 1.3; }
	footer { display: grid; grid-template-columns: minmax(0, 1fr) 120px; align-items: center; gap: 10px; } footer span { font-size: 15px; color: #d9cddd; } footer .boton { color: var(--tinta); font-size: 18px; padding: 12px 4px 10px; }
	@media (min-aspect-ratio: 1/1) { .armario { top: 0; right: auto; height: auto; width: min(500px, 50%); border-top: 0; border-right: 4px solid var(--amarillo); padding-top: var(--arriba); } }
	@media (max-aspect-ratio: 1/1) { .dentro .tiras { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
	@media (max-width: 380px) { .hojas button { font-size: 15px; } .hojas { gap: 2px; } .dentro .cuatro button { font-size: 15px; padding: 4px 1px; } .cromo span { font-size: 12px; } }
	@media (max-width: 340px) { .hojas button { font-size: 14px; } .dentro .cuatro button { font-size: 14px; } }
</style>
