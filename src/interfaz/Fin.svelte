<script lang="ts">
	import type { Juego } from '../juego/juego.svelte';
	import { nombreDe } from '../juego/nombres';
	import { altura, COLOCACION, nombreRango } from '../nucleo/ligas';
	import Placa from './Placa.svelte';
	import Tabla from './Tabla.svelte';
	import { RECREO } from '../red/nini';
	import Escoger from './Escoger.svelte';
	import Irse from './Irse.svelte';
	import Nini from './Nini.svelte';
	let { j }: { j: Juego } = $props();
	let escoge = $state(false), irse = $state(false);
	const g = $derived(j.perfil.ganancia), n = $derived(j.perfil.nivel);
	const royale = $derived(j.hud.grupo > 0), puesto = $derived(royale ? (j.filas.find((f) => f.yo)?.lugar ?? 0) : j.filas.findIndex((f) => f.yo) + 1), filas = $derived(royale ? j.filas.filter((f, i) => i < 8 || f.yo) : j.filas);
	const c = $derived(j.cambio), puntos = $derived(c ? altura(c.ahora) - altura(c.antes) : 0), subio = $derived(c && !c.ahora.falta && !c.antes.falta ? Math.sign(c.ahora.liga * 3 + c.ahora.parte - c.antes.liga * 3 - c.antes.parte) : 0);
	const dicho = $derived(j.hud.horda ? `Oleada ${j.hud.nuestros}` : j.hud.equipos ? (j.ganaron > 0 ? '¡Ganamos!' : j.ganaron < 0 ? 'Ganaron ellos' : 'Empate') : puesto === 1 ? (j.hud.grupo > 1 ? '¡Ganaron!' : '¡Ganaste!') : puesto <= 3 ? 'Al podio' : `Quedaste de ${puesto}.º`);
</script>

<section aria-label="Fin de la partida">
	<h2>{dicho}</h2>
	<div class="caja">
		{#if j.hud.horda}<p>{j.hud.nuestros > 1 ? `Aguantaron ${j.hud.nuestros - 1} ${j.hud.nuestros === 2 ? 'oleada' : 'oleadas'}` : 'Ni una oleada. Dale otra vez.'}</p>{:else if j.hud.equipos}<p>Nosotros {j.hud.nuestros}, ellos {j.hud.ellos}</p>{/if}
		{#if c}<div class="liga" role="status"><Placa r={c.ahora} lado={46} /><div><b>{c.ahora.falta ? `Colocación: ${COLOCACION - c.ahora.falta} de ${COLOCACION}` : c.antes.falta ? `Quedaste en ${nombreRango(c.ahora)}` : subio > 0 ? `¡Subiste a ${nombreRango(c.ahora)}!` : subio < 0 ? `Bajaste a ${nombreRango(c.ahora)}` : nombreRango(c.ahora)}</b>{#if !c.antes.falta}<span>{puntos >= 0 ? '+' : '−'}{Math.abs(puntos)} puntos, vas con {c.ahora.puntos}</span>{:else if c.ahora.falta}<span>{c.ahora.falta === 1 ? 'Te falta una' : `Te faltan ${c.ahora.falta}`} para entrar a una liga</span>{/if}</div></div>{:else if j.deLiga}<p>Contando los puntos</p>{/if}
		{#if g}<div class="gano" role="status"><b>+{g.xp} XP</b><div class="barra"><i style:width="{(n.lleva / n.pide) * 100}%"></i></div><span>Nivel {n.nivel}</span>{#if g.premios.length}<p>Se abrió: {g.premios.map(nombreDe).join(' y ')}</p>{/if}{#if g.retos.length}<p>Reto hecho: {g.retos.join(' y ')}</p>{/if}</div>{/if}
		<Tabla {filas} {j} />
		{#if j.red && !j.deLiga}<p>{j.red.otra > 0 ? `La próxima arranca en ${j.red.otra}` : 'Ya casi arranca la próxima'}</p>{/if}
		<div class="fila">{#if j.deLiga}<button class="boton" onclick={() => j.otra()}>Buscar otra</button>{:else if j.red}<button class="boton" onclick={() => (j.verFrases = !j.verFrases)}>Decir algo</button>{:else}<button class="boton" onclick={() => j.jugar()}>{j.ajustes.azar ? 'Otra al azar' : 'Otra partida'}</button>{/if}<button class="boton otro" onclick={() => j.salir()}>Salir</button>{#if !j.red && !j.deLiga}<button id="cambiar" class="boton cambia" onclick={() => (escoge = true)}>Cambiar de modo</button>{/if}</div>
		{#if j.perfil.hayNini}<a id="mas" href={RECREO} aria-label="Más juegos en NiniDev20" onclick={(e) => { if (j.red && !j.deLiga) { e.preventDefault(); irse = true; } }}><Nini lado={26} />Más juegos</a>{/if}
	</div>
</section>
{#if escoge}<Escoger {j} cierra={() => (escoge = false)} />{/if}
{#if irse}<Irse {j} cierra={() => (irse = false)} />{/if}

<style>
	section { position: fixed; inset: 0; padding: calc(var(--arriba) + 6px) var(--orillad) var(--abajo) var(--orilla); display: grid; grid-template: auto 1fr / 100%; }
	h2 { margin: 0; font: 400 clamp(34px, 9vw, 76px)/1 var(--letrero); color: var(--amarillo); -webkit-text-stroke: 12px var(--tinta); paint-order: stroke fill; transform: rotate(-2deg); text-align: center; }
	.caja { align-self: end; background: #1a1622b8; border-radius: 14px; padding: 12px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; width: min(420px, 100%); }
	p { margin: 0; font-size: 19px; font-weight: 700; text-shadow: 0 2px 0 #1a1622; }
	.liga { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 12px; align-items: center; } .liga b { display: block; font: 400 21px/1.1 var(--letrero); color: var(--amarillo); } .liga span { font-size: 17px; font-weight: 700; font-variant-numeric: tabular-nums; }
	.gano { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 4px 10px; align-items: center; font-size: 17px; font-weight: 700; } .gano b { color: var(--amarillo); } .gano p { grid-column: 1 / 4; font-size: 16px; color: var(--turquesa); } .barra { height: 12px; border-radius: 6px; background: #57496b; overflow: hidden; } .barra i { display: block; height: 100%; background: var(--turquesa); }
	.fila { display: grid; grid-template-columns: minmax(0, 1fr) 96px; gap: 10px; } .boton { padding-left: 4px; padding-right: 4px; white-space: nowrap; } .boton:first-child { background: var(--rojo); color: var(--crema); font-size: 20px; }
	.fila .cambia { grid-column: 1 / -1; background: var(--amarillo); color: var(--tinta); font-size: 16px; min-height: 46px; }
	#mas { justify-self: center; display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 12px; color: var(--crema); font-size: 16px; font-weight: 700; } #mas:hover { color: var(--amarillo); }
	@media (max-height: 430px) { #mas { position: absolute; top: var(--arriba); right: var(--orillad); } }
	@media (max-aspect-ratio: 1/1) { .caja { width: 100%; } .caja :global(tr:nth-child(n + 5):not(.yo)) { display: none; } }
	@media (max-width: 350px) { .boton:first-child { font-size: 17px; } }
	@media (max-height: 430px) { .caja { width: 330px; padding: 8px 10px; gap: 8px; } .caja:has(#cambiar) { width: 470px; } .caja:has(#cambiar) .fila { grid-template-columns: minmax(0, 1.1fr) 84px minmax(0, 1fr); } .fila .cambia { grid-column: auto; font-size: 14px; } .caja:has(#cambiar) .boton:first-child { font-size: 16px; } h2 { font-size: 30px; } .caja :global(tr:nth-child(n + 6):not(.yo)) { display: none; } }
</style>
