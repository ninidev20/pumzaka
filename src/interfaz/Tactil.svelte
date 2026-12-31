<script lang="ts">
	// Mitad izquierda: palanca. Mitad derecha: mirar. Con los botones de ese lado también se mira, arrastrando.
	// Si dispara solo, a pie se quitan los botones que sobran y los demás se van a la esquina.
	import { onMount } from 'svelte';
	import { Dedos, type Boton, type Palanca } from '../juego/dedos';
	import type { Juego } from '../juego/juego.svelte';
	import Arma from './Arma.svelte';
	import Bandeja from './Bandeja.svelte';
	import Salidas from './Salidas.svelte';
	let { j }: { j: Juego } = $props();
	const h = $derived(j.hud), carro = $derived(j.hud.carro), fuera = $derived(j.hud.muerto && (j.hud.grupo > 0 || j.hud.horda));
	let zona: HTMLDivElement, palanca = $state.raw<Palanca | null>(null), apunta = $state(false), mas = $state(false);
	const libre = $derived(j.ajustes.solo && !carro), arma = $derived(h.armas[h.arma]);
	// Mientras se escoge mejora o se pone algo, los botones de adorno le dejan el sitio a la bandeja.
	const ocupa = $derived(h.horda && !h.muerto && (j.poniendo || h.cartas.length > 0));
	function toca(b: Boton) {
		const d = j.controles.dedo;
		if (b === 'mas') { mas = true; return; }
		if (b === 'bailar' || b === 'pinta' || b === 'habla') mas = false;
		if (b === 'apuntar') { apunta = !apunta; d.apuntar = apunta; }
		else if (b === 'recargar' || b === 'bailar' || b === 'lanzar' || b === 'usar') d[b] = true;
		else if (b === 'pausa') j.pausar();
		else if (b === 'pinta') j.pintar();
		else if (b === 'otro') j.verOtro();
		else if (b === 'nueva') j.otra();
		else if (b === 'habla') j.verFrases = !j.verFrases;
		else if (b === 'pone') j.abrirObras();
		else if (b.startsWith('carta')) j.escogerCarta(+b.slice(5));
		else if (b.startsWith('obra')) j.ponerObra(+b.slice(4));
		else if (b.startsWith('sale')) j.salirEn(+b.slice(4) - 1);
		else if (b.startsWith('arma')) { if (libre && +b.slice(4) === h.arma) d.recargar = true; else d.arma = +b.slice(4); }
	}
	onMount(() => { const d = new Dedos(zona, j.controles, { toca, palanca: (p) => (palanca = p), robado: (n) => (j.robados = n) }); return () => d.cerrar(); });
	// La mira del sniper no se queda puesta al cambiar de arma: su botón ya no estaría para quitarla.
	$effect(() => { if (libre && arma !== 'sniper') { apunta = false; j.controles.dedo.apuntar = false; } });
	$effect(() => { if (h.muerto) { apunta = false; j.controles.dedo.apuntar = false; } });
</script>

{#snippet flecha(d: string)}<svg viewBox="0 0 24 24"><path {d} fill="none" stroke="currentColor" stroke-width="3" /></svg>{/snippet}

<div class={['zona', { baja5: h.zonas.length, libre, ocupa }]} role="application" aria-label="Controles táctiles" bind:this={zona}>
	{#if fuera}{:else if palanca}<div class="palanca" style:left="{palanca.x}px" style:top="{palanca.y}px"><i style:transform="translate({palanca.dx}px, {palanca.dy}px)"></i></div>
	{:else}<div class="palanca quieta"><i></i></div>{/if}

	{#if h.muerto && h.zonas.length}<!-- Caído solo se escoge dónde volver. -->
	{:else if fuera}{#if h.viendo}<div class="ver"><button data-b="otro">Ver a otro</button>{#if h.grupo && !j.red?.privada}<button class="si" data-b="nueva">Otra partida</button>{/if}</div>{/if}
	{:else if carro?.maneja || carro?.artilla}
		{#if carro.artilla}<button class="dispara" aria-label="Disparar" data-b="disparar"><Arma n={carro.clase === 'heli' ? 'feria' : carro.clase === 'avion' ? 'pelota' : 'canon'} alto={24} /></button>
		{:else}<button class="dispara turbo" aria-label="Turbo" data-b="disparar"><b>Turbo</b></button>{/if}
		{#if carro.maneja && carro.clase === 'heli'}<button class="salta" aria-label="Subir" data-b="saltar">{@render flecha('M4 15l8-9 8 9')}</button><button class="barre" aria-label="Bajar" data-b="agachar">{@render flecha('M4 9l8 9 8-9')}</button>{/if}
		{#if carro.maneja && carro.clase === 'pickup'}<button class="barre freno" aria-label="Freno de mano" data-b="saltar">Freno</button>{/if}
		{#if carro.maneja && carro.clase !== 'heli' && carro.clase !== 'avion'}<button class="salta pita" aria-label="Tocar bocina" data-b="bailar">Bocina</button>{/if}
	{:else}
		{#if !libre || arma === 'bazuca'}<button class="dispara" aria-label="Disparar" data-b="disparar"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="2.6" /><path d="M12 1v6M12 17v6M1 12h6M17 12h6" stroke="currentColor" stroke-width="2.6" /></svg></button>{/if}
		{#if !libre || arma === 'sniper'}<button class={['apunta', { si: apunta }]} aria-label="Apuntar" data-b="apuntar"><svg viewBox="0 0 24 24"><path d="M2 12s4-6.500 10-6.500S22 12 22 12s-4 6.500-10 6.500S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2.600" /><circle cx="12" cy="12" r="3" fill="currentColor" /></svg></button>{/if}
		<button class="salta" aria-label="Saltar" data-b="saltar"><svg viewBox="0 0 24 24"><path d="M4 15l8-9 8 9M4 21h16" fill="none" stroke="currentColor" stroke-width="3" /></svg></button>
		<button class="barre" aria-label="Barrerse" data-b="agachar"><svg viewBox="0 0 24 24"><path d="M4 8l8 9 8-9M4 21h16" fill="none" stroke="currentColor" stroke-width="3" /></svg></button>
		{#if !libre}<button class="recarga" aria-label="Recargar" data-b="recargar"><b class={{ pocas: h.balas <= h.cargador * 0.2 }}>{h.balas}</b><small>{h.recarga ? 'cargando' : 'recargar'}</small></button>{/if}
		<div class="armas">{#each h.armas as a, i (a)}<button class={{ puesta: i === h.arma }} aria-label={libre && i === h.arma ? 'Recargar' : a} data-b="arma{i}"><Arma n={a} alto={15} />{#if libre && i === h.arma}<b class={{ pocas: h.balas <= h.cargador * 0.2 }}>{h.recarga ? '···' : h.balas}</b>{/if}</button>{/each}</div>
	{/if}
	{#if carro}<button class="sube baja" aria-label="Bajarte" data-b="usar">{carro.alto > 2 ? 'Tirarte' : 'Bajarte'}</button>{:else if h.cambia}<button class="sube si" data-b="usar">Tomar {h.cambia.toLowerCase()}</button>{:else if h.sube}<button class="sube si" data-b="usar">{h.sube}</button>{/if}
	{#if h.muerto && h.zonas.length && !j.verTabla}<div class="salidas"><Salidas {j} /></div>{/if}
	{#if h.horda && !h.muerto && !j.verTabla}<Bandeja {j} />{#if !h.tumbado && !h.cartas.length}<button class={['pone', { si: j.poniendo }]} data-b="pone">{j.poniendo ? 'Cerrar' : 'Poner'}</button>{/if}{/if}
	<button class="pausa" aria-label="Pausa" data-b="pausa">II</button>
	{#if libre && !mas && !h.muerto && !ocupa}<button class="baila" data-b="mas">Más</button>{/if}
	{#if !carro && !h.muerto && !ocupa && (!libre || mas)}<button class="baila pinta" aria-label="Pintar" data-b="pinta">Pintar</button>{/if}
	{#if h.granadas && !carro && !(h.muerto && (h.zonas.length || fuera))}<button class="bomba" aria-label="Tirar granada" data-b="lanzar"><Arma n="granada" alto={20} /><small>{h.granadas}</small></button>{/if}
	{#if h.compra}<button class={['compra', { no: h.compra.no }]} data-b="usar"><b>{h.compra.nombre}</b><small>{h.compra.no || `Comprar por ${h.compra.precio}`}</small></button>{/if}
	{#if !carro && !h.muerto && !ocupa && (!libre || mas)}<button class="baila" aria-label="Bailar" data-b="bailar">Bailar</button>{/if}
	{#if j.red && !ocupa && (!libre || mas || h.muerto)}<button class="habla" aria-label="Decir algo" data-b="habla">Decir</button>{/if}
</div>

<style>
	.zona { position: fixed; inset: 0; touch-action: none; }
	button { position: absolute; border-radius: 50%; border: 2.5px solid #fff4dec0; background: #1a162270; color: var(--crema); display: grid; place-items: center; padding: 0; touch-action: none; }
	.zona > button:active { background: #fff4de66; }
	svg { width: 52%; height: 52%; }
	.palanca { position: absolute; width: 108px; height: 108px; margin: -54px; border-radius: 50%; border: 2.5px solid #fff4de90; background: #1a162240; pointer-events: none; }
	.palanca i { position: absolute; left: 30px; top: 30px; width: 43px; height: 43px; border-radius: 50%; background: #fff4ded0; }
	.quieta { left: calc(var(--orilla) + 74px); bottom: calc(var(--abajo) + 20px); margin: 0 0 0 -54px; opacity: .55; }
	.dispara { right: calc(var(--orillad) + 62px); bottom: calc(var(--abajo) + 58px); width: 84px; height: 84px; background: #d8322ab8; }
	.apunta { right: calc(var(--orillad) + 8px); bottom: calc(var(--abajo) + 146px); width: 58px; height: 58px; } .apunta.si { background: var(--turquesa); color: var(--tinta); }
	.salta { right: var(--orillad); bottom: calc(var(--abajo) + 76px); width: 56px; height: 56px; }
	.barre { right: calc(var(--orillad) + 6px); bottom: var(--abajo); width: 60px; height: 60px; }
	.recarga { right: calc(var(--orillad) + 156px); bottom: calc(var(--abajo) + 26px); width: 60px; height: 60px; align-content: center; line-height: 1; }
	.recarga b { font: 400 21px/1 var(--letrero); } .recarga .pocas { color: #ff8f7a; } .recarga small { font-size: 12px; }
	.bomba { right: calc(var(--orillad) + 158px); bottom: calc(var(--abajo) + 94px); width: 50px; height: 50px; align-content: center; justify-items: center; line-height: 1; } .bomba small { font-size: 13px; }
	.armas { position: absolute; right: calc(var(--orillad) + 74px); bottom: calc(var(--abajo) + 156px); display: flex; gap: 6px; }
	.armas button { position: static; width: 54px; height: 42px; border-radius: 10px; } .armas .puesta { background: var(--amarillo); color: var(--tinta); }
	.salidas { position: absolute; left: 0; right: 0; top: calc(31% + 72px); display: grid; justify-items: center; padding: 0 12px; }
	.ver { position: absolute; left: 0; right: 0; bottom: calc(var(--abajo) + 14px); display: flex; justify-content: center; gap: 10px; } .ver button { position: static; height: 48px; padding: 0 16px; border-radius: 12px; font-size: 17px; font-weight: 700; } .ver .si { background: var(--amarillo); color: var(--tinta); border-color: var(--tinta); }
	.baja5 { --baja: 32px; }
	.pausa { left: var(--orilla); top: calc(var(--arriba) + 44px + var(--baja, 0px)); width: 44px; height: 44px; border-radius: 10px; font: 400 16px var(--letrero); }
	.compra { left: 50%; bottom: calc(var(--abajo) + 26px); transform: translateX(-50%); width: auto; min-width: 136px; padding: 7px 14px 8px; border-radius: 12px; background: var(--amarillo); color: var(--tinta); border-color: var(--tinta); line-height: 1.15; } .compra b { font: 400 17px/1.1 var(--letrero); } .compra small { font-size: 15px; font-weight: 700; } .compra.no { background: #3a3148e0; color: var(--crema); border-color: #fff4de90; }
	@media (max-aspect-ratio: 1/1) { .compra { bottom: calc(var(--abajo) + 232px); left: 34%; } }
	.dispara.turbo { background: #1f8f94c8; } .dispara b { font: 400 16px/1 var(--letrero); } .freno, .pita { font: 700 14px/1 var(--texto); }
	.sube { left: 50%; bottom: calc(var(--abajo) + 26px); transform: translateX(-50%); width: auto; min-width: 104px; height: 48px; padding: 0 16px; border-radius: 12px; font-size: 16px; font-weight: 700; } .sube.si { background: var(--amarillo); color: var(--tinta); border-color: var(--tinta); }
	@media (max-aspect-ratio: 1/1) { .sube { bottom: calc(var(--abajo) + 224px); left: 32%; } }
	.zona .baja { left: calc(var(--orilla) + 52px); right: auto; bottom: auto; top: calc(var(--arriba) + 44px + var(--baja, 0px)); transform: none; height: 44px; min-width: 92px; padding: 0 12px; border-radius: 10px; }
	.habla { right: var(--orillad); top: 27%; width: auto; padding: 0 12px; height: 44px; border-radius: 10px; font-size: 15px; font-weight: 700; }
	.baila { left: calc(var(--orilla) + 52px); top: calc(var(--arriba) + 44px + var(--baja, 0px)); width: auto; padding: 0 12px; height: 44px; border-radius: 10px; font-size: 15px; font-weight: 700; }
	.pone { left: var(--orilla); top: calc(var(--arriba) + 128px); width: auto; min-width: 76px; padding: 0 14px; height: 44px; border-radius: 10px; font-size: 16px; font-weight: 700; background: var(--amarillo); color: var(--tinta); border-color: var(--tinta); } .pone.si { background: #3a3148; color: var(--crema); }
	.pinta { left: calc(var(--orilla) + 126px); }
	@media (max-aspect-ratio: 1/1) { .recarga { right: calc(var(--orillad) + 148px); width: 50px; height: 50px; } .bomba { right: calc(var(--orillad) + 148px); width: 46px; height: 46px; } .recarga small { font-size: 11px; } .quieta { left: var(--orilla); margin: 0; } .quieta { width: 98px; height: 98px; } .quieta i { left: 25px; top: 25px; } }
	@media (max-height: 430px) { .ocupa:not(.libre) .armas { display: none; } }
	/* Dispara solo: todo pegado a la esquina, y el resto del lado derecho para mirar. */
	.libre .salta { right: var(--orillad); bottom: calc(var(--abajo) + 64px); }
	.libre .barre { right: var(--orillad); bottom: var(--abajo); width: 56px; height: 56px; }
	.libre .bomba { right: calc(var(--orillad) + 64px); bottom: var(--abajo); width: 48px; height: 48px; }
	.libre .dispara, .libre .apunta { right: calc(var(--orillad) + 64px); bottom: calc(var(--abajo) + 56px); width: 64px; height: 64px; }
	.libre .armas { right: auto; left: 50%; bottom: var(--abajo); transform: translateX(-50%); }
	.libre .armas button { display: flex; align-items: center; justify-content: center; gap: 4px; } .libre .armas .puesta { width: 82px; } .armas b { font: 400 16px/1 var(--letrero); min-width: 22px; } .armas .pocas { color: #b3150f; }
	.libre .sube, .libre .compra { bottom: calc(var(--abajo) + 52px); }
	@media (max-aspect-ratio: 1/1) { .libre .armas { left: auto; right: var(--orillad); transform: none; bottom: calc(var(--abajo) + 130px); } .libre .sube { bottom: calc(var(--abajo) + 184px); } .libre .compra { bottom: calc(var(--abajo) + 184px); } }
</style>
