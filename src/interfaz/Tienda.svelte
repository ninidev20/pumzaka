<script lang="ts">
	// La vitrina: te la pruebas en 3D, ves el precio en dólares y, si quieres, la compras. Sin cajas ni moneda inventada.
	import { untrack } from 'svelte';
	import { PINTADO } from '../arte/pintas';
	import type { Juego } from '../juego/juego.svelte';
	import { ARMAS } from '../nucleo/datos';
	import { G, PINTAS, SENCILLA, TIPOS } from '../nucleo/galas';
	import { articulo, DEVOLVER, nombreArticulo, precio, VITRINA, type Articulo } from '../nucleo/tienda';
	import type { Recibo } from '../red/cuenta';
	import Arma from './Arma.svelte';
	import Muestra from './Muestra.svelte';
	let { j, cuenta }: { j: Juego; cuenta: () => void } = $props();
	const p = $derived(j.perfil), t = $derived(p.tienda), mias = $derived(p.cuenta?.compradas ?? []);
	let cual = $state<Articulo>(VITRINA[0]), paso = $state<'ver' | 'confirmar' | 'compras'>('ver'), devuelve = $state(''), listo = $state('');
	const vale = $derived(t?.articulos.find((a) => a.id === cual.id)?.centavos ?? cual.centavos), mia = $derived(mias.includes(cual.id));
	const carro = $derived(j.armario === 'carro');
	const fecha = (n: number) => new Date(n).toLocaleDateString(document.documentElement.lang === 'en' ? 'en' : 'es-PA', { day: 'numeric', month: 'short', year: 'numeric' });
	const prueba = (a: Articulo) => { cual = a; j.probar({ gala: SENCILLA.map((_, i) => (i < TIPOS.length || i === G.carro ? a.pinta : 0)) }); };
	const mira = (q: 'armas' | 'carro') => { j.armario = q; prueba(cual); };
	const lleva = () => { const a = cual; j.ajustes.gala = j.ajustes.gala.map((v, i) => (carro ? i === G.carro : i === TIPOS.indexOf(j.verArma)) ? a.pinta : v); j.aplicar(); listo = carro ? 'Ya la lleva tu carro' : `Ya la lleva tu ${ARMAS[j.verArma].nombre.toLowerCase()}`; };
	const cierra = () => { j.verTienda = false; j.armario = ''; j.prueba = null; j.recibo = null; };
	const pagar = async () => { const url = await p.comprar(cual.id, vale); if (url) location.assign(url); };
	const devolver = async (r: Recibo) => { if (await p.devolver(r.compra)) { listo = `Te devolvimos ${precio(r.centavos)}`; j.aplicar(); } devuelve = ''; };
	$effect(() => { void p.verTienda(); });
	// Al volver de pagar se abre en lo que compraste.
	untrack(() => {
		const r = j.recibo;
		if (r) listo = r.estado === 'pagada' ? 'Ya es tuya. Gracias por apoyar a Pumzaka' : r.estado === 'revisar' ? 'La estamos revisando' : 'El pago no se completó';
		prueba(articulo(r?.articulo) ?? VITRINA[0]);
	});
</script>

<section class="tienda" aria-label="Tienda">
	<header><h2>Tienda</h2>{#if t && p.cuenta}<button class="calla" onclick={() => { paso = paso === 'compras' ? 'ver' : 'compras'; listo = ''; }}>{paso === 'compras' ? 'Ver la vitrina' : 'Mis compras'}</button>{/if}</header>
	<div class="dentro" {@attach (d) => { void paso; d.scrollTop = 0; }}>
		{#if paso === 'compras' && t}
			{#if !t.recibos.length}<p>Todavía no has comprado nada.</p>{/if}
			<ul>{#each t.recibos as r (r.compra)}<li>
				<div><b>{r.nombre}</b><span>{precio(r.centavos)}</span></div>
				<small>{fecha(r.cuando)} · Recibo {r.compra}</small>
				{#if r.estado === 'devuelta'}<small>Devuelta: te regresamos el dinero</small>
				{:else if r.estado === 'revisar'}<small>La estamos revisando</small>
				{:else if devuelve === r.compra}<div class="dos"><button class="peligro" disabled={p.ocupado} onclick={() => devolver(r)}>Sí, devolver {precio(r.centavos)}</button><button onclick={() => (devuelve = '')}>No</button></div>
				{:else if r.devolverHasta}<button class="calla" onclick={() => (devuelve = r.compra)}>Devolver, hasta el {fecha(r.devolverHasta)}</button>
				{:else}<small>Ya pasaron los {DEVOLVER.dias} días para devolverla</small>{/if}
			</li>{/each}</ul>
		{:else if paso === 'confirmar'}
			<div class="cual"><Muestra dibujo={PINTADO[cual.pinta].pinta} ancho={72} alto={30} desde={18} /><div><b>{nombreArticulo(cual)}</b><strong>{precio(vale)}</strong><span>Un solo pago, en dólares</span></div></div>
			<ul class="claro">
				<li>Sirve en todas tus armas y todos tus carros.</li>
				<li>Es solo pintura: no cambia el daño, la vida ni la puntería.</li>
				<li>Si no te gusta, la devuelves tú solo en los primeros {DEVOLVER.dias} días.</li>
				<li>{t?.ensayo ? 'Es un ensayo: no se cobra nada.' : `Pagas en la página de ${t?.cobra ?? 'quien cobra'}. Aquí nunca vemos tu tarjeta.`}</li>
				<li>Si eres menor de edad, pídele permiso antes a quien te cuida.</li>
			</ul>
		{:else}
			<div class="dos" role="radiogroup" aria-label="Dónde probarla"><button role="radio" aria-checked={!carro} onclick={() => mira('armas')}>En el arma</button><button role="radio" aria-checked={carro} onclick={() => mira('carro')}>En el carro</button></div>
			{#if carro}<div class="cuatro" role="radiogroup" aria-label="Cuál mirar">{#each [['pickup', 'Pickup'], ['tanque', 'Tanque'], ['heli', 'Heli'], ['avion', 'Avión']] as const as [k, n]}<button role="radio" aria-checked={j.verMueble === k} onclick={() => (j.verMueble = k)}>{n}</button>{/each}</div>
			{:else}<div class="seis" role="radiogroup" aria-label="Arma">{#each TIPOS as k}<button role="radio" aria-checked={j.verArma === k} aria-label={ARMAS[k].nombre} onclick={() => (j.verArma = k)}><Arma n={k} alto={14} /></button>{/each}</div>{/if}
			<div class="pintas" role="radiogroup" aria-label="Pinturas">{#each VITRINA as a (a.id)}<button role="radio" aria-checked={cual.id === a.id} onclick={() => { listo = ''; prueba(a); }}><Muestra dibujo={PINTADO[a.pinta].pinta} ancho={72} alto={30} desde={18} /><span>{PINTAS[a.pinta]}</span>{#if t || mias.includes(a.id)}<em class={{ mia: mias.includes(a.id) }}>{mias.includes(a.id) ? 'Tuya' : precio(t?.articulos.find((q) => q.id === a.id)?.centavos ?? a.centavos)}</em>{/if}</button>{/each}</div>
		{/if}
	</div>
	<footer>
		<span role="status" class={{ malo: !!p.error }}>{p.error || listo || (paso !== 'ver' ? '' : j.escaparate ? 'Vitrina de prueba: todavía no se vende nada.' : 'Nada de esto cambia la pelea.')}</span>
		{#if paso === 'ver' && mia}<button class="boton" onclick={lleva}>Ponérmela</button>{:else if paso === 'ver' && t && p.cuenta}<button class="boton" id="comprar" onclick={() => { paso = 'confirmar'; listo = ''; p.error = ''; }}>{precio(vale)}</button>{:else if paso === 'ver' && t}<button class="boton" onclick={() => { cierra(); cuenta(); }}>Crear cuenta</button>{/if}
		{#if paso === 'confirmar'}<button class="boton" id="pagar" disabled={p.ocupado} onclick={pagar}>Pagar {precio(vale)}</button><button class="boton otro" onclick={() => { paso = 'ver'; p.error = ''; }}>Volver</button>{:else}<button class="boton otro" onclick={cierra}>Listo</button>{/if}
	</footer>
</section>

<style>
	.tienda { position: fixed; z-index: 4; left: 0; right: 0; bottom: 0; height: 56%; background: #1a1622f2; border-top: 4px solid var(--amarillo); display: grid; grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr); gap: 10px; padding: 10px var(--orillad) var(--abajo) var(--orilla); }
	header { display: flex; justify-content: space-between; align-items: center; min-height: 44px; } h2 { margin: 0; font: 400 22px/1 var(--letrero); color: var(--amarillo); }
	button { font-weight: 700; color: var(--crema); } button:disabled { opacity: .5; }
	.calla { justify-self: start; border: 0; background: none; text-decoration: underline; min-height: 44px; font-size: 16px; padding: 0; text-align: left; }
	.dentro { overflow-y: auto; touch-action: pan-y; display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; align-content: start; }
	[role='radiogroup'] { display: grid; gap: 6px; } .dos { display: grid; gap: 8px; grid-template-columns: repeat(2, minmax(0, 1fr)); } .cuatro { grid-template-columns: repeat(4, minmax(0, 1fr)); } .seis { grid-template-columns: repeat(6, minmax(0, 1fr)); } .pintas { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	[role='radio'], .dos button { position: relative; border: 3px solid var(--tinta); border-radius: 10px; background: #3a3148; min-height: 44px; padding: 3px; font-size: 16px; overflow: hidden; min-width: 0; } [role='radiogroup'] button[aria-checked='true'] { border-color: var(--amarillo); background: #57496b; }
	.seis button { display: grid; place-items: center; padding: 0; } .seis button :global(svg) { max-width: 92%; } .seis button[aria-checked='true'] { background: var(--amarillo); color: var(--tinta); }
	.pintas button { padding: 0; display: grid; grid-template-columns: minmax(0, 1fr); } .pintas span { padding: 3px 4px 5px; font-size: 15px; line-height: 1.1; }
	em { position: absolute; top: 3px; right: 3px; font-style: normal; font-size: 16px; line-height: 1; font-variant-numeric: tabular-nums; background: #1a1622; color: var(--amarillo); border-radius: 6px; padding: 4px 7px; } em.mia { background: var(--turquesa); color: var(--tinta); }
	p { margin: 0; font-size: 16px; } ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; } li { font-size: 16px; line-height: 1.3; }
	ul:not(.claro) li { display: grid; gap: 4px; background: #2b2438; border-radius: 10px; padding: 9px 12px; } li > div:first-child { display: flex; justify-content: space-between; font-size: 17px; } small { font-size: 14px; color: #d9cddd; overflow-wrap: anywhere; } .dos .peligro { background: #c2281f; }
	.claro li { padding-left: 16px; position: relative; } .claro li::before { content: ''; position: absolute; left: 0; top: .45em; width: 7px; height: 7px; background: var(--turquesa); }
	.cual { display: grid; grid-template-columns: 128px minmax(0, 1fr); gap: 14px; align-items: center; } .cual div { display: grid; gap: 2px; } .cual b { font-size: 19px; } .cual strong { font: 400 28px/1 var(--letrero); color: var(--amarillo); } .cual span { font-size: 15px; } .cual :global(canvas) { border-radius: 8px; }
	footer { display: flex; align-items: center; gap: 8px; } footer span { flex: 1; min-width: 0; font-size: 15px; line-height: 1.2; color: #d9cddd; } footer .malo { color: #ffb3a8; }
	.boton { color: var(--tinta); font-size: 17px; padding: 12px 12px 10px; white-space: nowrap; }
	@media (min-aspect-ratio: 1/1) { .tienda { top: 0; right: auto; height: auto; width: min(500px, 50%); border-top: 0; border-right: 4px solid var(--amarillo); padding-top: var(--arriba); } }
	@media (max-height: 620px) and (max-aspect-ratio: 1/1) { .tienda { height: 64%; } }
	@media (max-width: 340px) { .boton { font-size: 15px; padding: 12px 9px 10px; } .cuatro button { font-size: 14px; } }
</style>
