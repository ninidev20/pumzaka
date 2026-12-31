<script lang="ts">
	import { onMount } from 'svelte';
	import type { Juego } from '../juego/juego.svelte';
	import { cuantaGente } from '../juego/latido';
	import { ENTRAR, RECREO } from '../red/nini';
	import Ajustes from './Ajustes.svelte';
	import { mapasDe, NOMBRE_MAPA } from '../nucleo/mapas';
	import { MODOS } from '../nucleo/reglas';
	import { GENTE } from '../nucleo/galas';
	import { abierta } from '../nucleo/progreso';
	import { tuya } from '../nucleo/tienda';
	import Pase from './Pase.svelte';
	import Armario from './Armario.svelte';
	import Cuenta from './Cuenta.svelte';
	import Tienda from './Tienda.svelte';
	import Ligas from './Ligas.svelte';
	import Placa from './Placa.svelte';
	import { nombreRango } from '../nucleo/ligas';
	import Escoger from './Escoger.svelte';
	import Logo from './Logo.svelte';
	import Nini from './Nini.svelte';
	import Dado from './Dado.svelte';
	let { j }: { j: Juego } = $props();
	let abierto = $state(false), escoge = $state(false), perfil = $state<'' | 'nivel' | 'cuenta'>(''), ligas = $state(false);
	let gente = $state(''); onMount(async () => { gente = await cuantaGente(document.documentElement.lang); });
	const a = $derived(j.ajustes);
	const r = $derived(j.perfil.ligas?.[j.aparato === 'tactil' ? 'dedos' : 'mouse'].rango);
	const n = $derived(j.perfil.nivel), mios = $derived(GENTE.filter((a) => abierta(n.nivel, 'gente', a) || tuya('gente', a, j.perfil.compradas)));
	const cambia = (d: number) => { j.ajustes.aspecto = mios[(mios.indexOf(j.ajustes.aspecto) + d + mios.length) % mios.length]; j.aplicar(); };
	const niveles = [['suave', 'Suave'], ['normal', 'Normal'], ['bravo', 'Bravo']] as const;
</script>

{#if j.verPase && j.perfil.pase}<Pase {j} />{:else if j.verTienda}<Tienda {j} />{:else if j.armario}<Armario {j} />{:else}
<main class={{ nini: j.perfil.hayNini }}>
	<div class="titulo"><Logo />{#if j.invitado}<p>Te invitaron a una partida</p>{:else if gente}<p class="hay" translate="no">{gente}</p>{/if}<div class="par"><button class="cual tuyo" aria-label="Tu nivel: {n.nivel}" onclick={() => (perfil = 'nivel')}><b>Nivel {n.nivel}</b><i><u style:width="{(n.lleva / n.pide) * 100}%"></u></i></button>{#if j.perfil.hayNini && !j.invitado}{#if j.perfil.nini}<a id="cuenta" class="cual tuyo" href={ENTRAR} aria-label="Mi cuenta: {j.perfil.nini.nombre}"><b class="mio" translate="no">{j.perfil.nini.nombre}</b></a>{:else}<a id="cuenta" class={['cual tuyo', { entra: j.perfil.nini === null || !j.perfil.conocida }]} href={ENTRAR}><b>{j.perfil.nini === undefined && j.perfil.conocida ? 'Mi cuenta' : 'Iniciar sesión'}</b></a>{/if}{/if}{#if j.hayServidor && j.perfil.hayCuentas && !j.invitado}<button id="ligas" class="cual tuyo" onclick={() => (ligas = true)}>{#if r && !r.falta}<Placa {r} lado={22} /><b>{nombreRango(r)}</b>{:else}<b>Ligas</b>{/if}</button>{/if}{#if (j.perfil.hayTienda || j.escaparate) && !j.invitado}<button id="tienda" class="cual tuyo" onclick={() => j.abrirTienda()}><b>Tienda</b></button>{/if}{#if j.perfil.pase && !j.invitado}<button id="pase" class="cual tuyo" onclick={() => (j.verPase = true)}><b>Pase</b>{#if j.perfil.pase.listos.length}<em aria-label="{j.perfil.pase.listos.length} premios por recoger">{j.perfil.pase.listos.length}</em>{/if}</button>{/if}</div></div>
	{#if j.perfil.hayNini}<a id="mas" href={RECREO} aria-label="Más juegos en NiniDev20"><Nini /><b>Más juegos</b></a>{/if}
	<div class="quien">
		<button aria-label="Personaje anterior" onclick={() => cambia(-1)}>‹</button>
		<button class="baila" onclick={() => j.saludar()}>Bailar</button>
		<button class="baila ropa" onclick={() => (j.armario = 'personaje')}>Armario</button>
		<button aria-label="Personaje siguiente" onclick={() => cambia(1)}>›</button>
	</div>
	<div class="mando">
		<div class="datos">
			<input id="nombre" maxlength="14" placeholder="Tu apodo" autocomplete="off" spellcheck="false" bind:value={j.ajustes.nombre} onchange={() => j.aplicar()} aria-label="Tu apodo" />
			<div class="nivel" role="radiogroup" aria-label="Qué tan duros son los bots">
				{#each niveles as [v, n]}<button role="radio" aria-checked={j.ajustes.dificultad === v} onclick={() => { j.ajustes.dificultad = v; j.aplicar(); }}>{n}</button>{/each}
			</div>
		</div>
		{#if !j.invitado}<div class="que">
			<button id="modos" aria-label="Cambiar de modo" onclick={() => (escoge = true)}>
				<span class="ojo">Modo de juego</span>
				<b>{a.azar ? 'Lo que sea' : MODOS[a.modo].nombre}</b>
				<span>{a.azar ? 'Modo, mapa y armas al azar' : j.hayServidor ? '10 modos para escoger' : (NOMBRE_MAPA[a.mapa] ?? (mapasDe(a.modo).length > 1 ? 'Mapa al azar' : NOMBRE_MAPA[mapasDe(a.modo)[0]]))}</span>
				<i>Cambiar</i>
			</button>
			<button id="azar" aria-pressed={a.azar} onclick={() => { a.azar = !a.azar; j.aplicar(); }}><Dado /><span>Al azar</span></button>
		</div>{/if}
		{#if j.nota}<p class="nota" role="status">{j.nota}</p>{/if}
		<div class="fila">
			{#if j.hayServidor}<button id="jugar" class="boton jugar" disabled={j.pantalla === 'cargando'} onclick={() => j.entrarEnLinea(j.invitado ? { sala: j.invitado } : j.paraAmigos ? { crear: true } : {})}>{j.invitado ? 'Entrar' : j.paraAmigos ? 'Jugar con amigos' : 'Jugar'}</button>
			{:else}<button id="jugar" class="boton jugar" disabled={j.pantalla === 'cargando'} onclick={() => j.jugar()}>Jugar</button>{/if}
			<button class="boton otro" onclick={() => (abierto = true)}>Ajustes</button>
		</div>
		{#if j.hayServidor}<div class="otras">
			<button class="boton otro" onclick={() => j.jugar()}>Contra bots</button>
			<button class="boton otro" onclick={() => j.entrarEnLinea({ crear: true })}>Con amigos</button>
		</div>{/if}
	</div>
</main>
{/if}
{#if escoge}<Escoger {j} cierra={() => (escoge = false)} />{/if}
{#if perfil}<Cuenta {j} abre={perfil} cierra={() => (perfil = '')} />{/if}
{#if ligas}<Ligas {j} cierra={() => (ligas = false)} cuenta={() => { ligas = false; perfil = 'cuenta'; }} />{/if}
{#if abierto}<Ajustes {j} cierra={() => (abierto = false)} />{/if}

<style>
	main { position: fixed; inset: 0; padding: var(--arriba) var(--orillad) var(--abajo) var(--orilla); pointer-events: none; display: grid; grid-template: auto 1fr auto auto / 100%; }
	main > * { pointer-events: auto; }
	.titulo { padding-top: 14px; pointer-events: none; }
	.nota { margin: 0; width: auto; transform: none; background: #a8221c; font-size: 16px; }
	.otras { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; } .otras .boton { font-size: 14px; padding: 10px 4px 8px; min-height: 42px; }
	.cual { pointer-events: auto; display: block; margin: 14px 0 0 4px; border: 3px solid var(--tinta); border-radius: 10px; background: var(--tinta); color: var(--crema); padding: 7px 14px 8px; min-height: 46px; text-align: left; transform: rotate(-2deg); font-size: 18px; }
	.cual b { color: var(--amarillo); } .cual:hover { background: #3a3148; }
	/* Lo que se va a jugar va pegado al botón de jugar: ahí se mira. */
	.que { display: grid; grid-template-columns: minmax(0, 1fr) 82px; gap: 10px; }
	.que button { border: 3px solid var(--tinta); border-radius: 12px; background: var(--amarillo); color: var(--tinta); min-height: 74px; padding: 8px 12px; text-align: left; }
	#modos { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 1px 8px; }
	#modos b { font: 400 clamp(16px, 4.7vw, 21px)/1.1 var(--letrero); } #modos span { font-size: 15px; font-weight: 600; } #modos b, #modos .ojo { grid-column: 1 / 3; } #modos .ojo { font-size: 14px; }
	#modos i { font: 700 15px/1 inherit; font-style: normal; background: var(--tinta); color: var(--crema); border-radius: 7px; padding: 6px 9px 7px; }
	#azar { display: grid; justify-items: center; align-content: center; gap: 3px; background: var(--crema); padding: 6px 4px; font-weight: 700; font-size: 15px; }
	#azar[aria-pressed='true'] { background: var(--turquesa); box-shadow: inset 0 0 0 3px var(--crema); }
	.que button:hover { filter: brightness(1.07); }
	.par { display: flex; flex-wrap: wrap; gap: 0 8px; } @media (max-width: 400px) { .par i { display: none; } }
	.tuyo { display: flex; align-items: center; gap: 10px; margin-top: 8px; transform: rotate(-1deg); } .tuyo i { width: 74px; height: 10px; border-radius: 5px; background: #57496b; overflow: hidden; } .tuyo u { display: block; height: 100%; background: var(--turquesa); }
	.tuyo em { font-style: normal; font-size: 15px; line-height: 1; background: var(--turquesa); color: var(--tinta); border-radius: 6px; padding: 4px 7px; }
	a.tuyo { text-decoration: none; } .entra { background: var(--turquesa); } .entra b { color: var(--tinta); } .entra:hover { background: #4fd4d4; } .mio { max-width: min(38vw, 190px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	/* La salida a la plataforma va arriba a la derecha, y en el teléfono el letrero le cede el sitio. */
	#mas { position: absolute; top: calc(var(--arriba) + 14px); right: var(--orillad); display: flex; align-items: center; gap: 9px; min-height: 48px; padding: 5px 14px 5px 6px; border: 3px solid var(--tinta); border-radius: 27px; background: #0b0716; color: var(--crema); font-size: 17px; line-height: 1; text-decoration: none; white-space: nowrap; }
	#mas:hover { background: #2b1b52; }
	@media (max-width: 759px) and (min-height: 431px) { .nini .titulo :global(h1) { font-size: clamp(36px, 12.4vw, 84px); } #mas { top: calc(var(--arriba) - 4px); flex-direction: column; justify-content: center; gap: 2px; padding: 2px 7px 5px; border-radius: 13px; font-size: 14px; } #mas :global(img) { width: 28px; height: 28px; } }
	.titulo p { margin: 16px 0 0 4px; font-size: 19px; font-weight: 700; width: fit-content; background: var(--tinta); padding: 3px 12px 4px; border-radius: 6px; transform: rotate(-3deg); }
	.titulo .hay { margin-top: 10px; font-size: 15px; font-weight: 600; transform: none; }
	.quien { grid-area: 3 / 1; display: flex; gap: 8px; align-items: center; justify-content: center; pointer-events: none; margin-bottom: 16px; }
	.quien > * { pointer-events: auto; }
	.quien button { width: 48px; height: 48px; border-radius: 50%; border: 3px solid var(--tinta); background: var(--crema); color: var(--tinta); font: 400 26px/1 var(--letrero); padding: 0 0 4px; }
	.quien .baila { width: auto; border-radius: 24px; padding: 0 18px; font-size: 15px; background: var(--rosa); color: var(--tinta); }
	.quien .ropa { background: var(--amarillo); }
	@media (max-width: 380px) and (max-height: 640px) { #modos .ojo { display: none; } .que button { min-height: 58px; padding: 5px 9px; } .mando { gap: 8px; } .datos { gap: 7px; } .jugar { min-height: 56px; font-size: 26px; } .quien { margin-bottom: 9px; } }
	@media (max-width: 340px) { .quien { gap: 5px; } .quien .baila { padding: 0 11px; font-size: 14px; } }
	.mando { grid-area: 4 / 1; display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
	.fila .otro { padding-left: 6px; padding-right: 6px; }
	.fila { display: grid; grid-template-columns: minmax(0, 1fr) 122px; gap: 10px; }
	.datos { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; }
	input { width: 100%; height: 46px; border-radius: 10px; border: 3px solid var(--tinta); background: var(--crema); color: var(--tinta); padding: 0 12px; font-size: 18px; user-select: text; -webkit-user-select: text; }
	input::placeholder { color: #75697c; }
	.nivel { display: flex; border: 3px solid var(--tinta); border-radius: 10px; overflow: hidden; background: var(--tinta); }
	.nivel button { flex: 1; border: 0; background: #3a3148; min-height: 40px; padding: 0 11px; font-weight: 700; font-size: 16px; color: var(--crema); }
	.nivel button[aria-checked='true'] { background: var(--turquesa); color: var(--tinta); }
	.jugar { font-size: 30px; min-height: 66px; background: var(--rojo); color: var(--crema); }
	.jugar:hover { background: #ee4336; }
	@media (min-width: 420px) { .datos { grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); } }
	@media (min-width: 760px) and (min-aspect-ratio: 1/1) {
		main { grid-template: auto 1fr auto / minmax(0, 1fr) minmax(0, 1fr); padding: 3.4vh 4vw 5vh; }
		.titulo { grid-column: 1 / 3; padding-top: 2vh; }
		.mando { grid-area: 3 / 1; max-width: 460px; align-self: end; }
		.quien { grid-area: 3 / 2; margin: 0; align-self: end; }
	}
	@media (max-height: 430px) and (min-aspect-ratio: 1/1) {
		main { grid-template: auto 1fr auto / minmax(0, 1.2fr) minmax(0, 1fr); }
		.titulo { padding-top: 2px; } .titulo p, .cual { margin-top: 6px; font-size: 16px; }
		.mando { grid-area: 3 / 1; gap: 8px; } .quien { grid-area: 3 / 2; margin: 0 0 0 10px; align-self: end; gap: 5px; } .quien .baila { padding: 0 11px; font-size: 14px; }
		.jugar { min-height: 50px; font-size: 23px; }
		.que button { min-height: 54px; padding: 4px 10px; } #modos .ojo { display: none; } #modos { padding: 4px 8px; } #modos b { font-size: 16px; } #modos span { font-size: 14px; } #azar { gap: 0; font-size: 14px; }
	}
</style>
