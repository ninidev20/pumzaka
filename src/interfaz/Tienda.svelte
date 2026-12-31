<script lang="ts">
	// La tienda: te la pruebas en 3D y la compras con monedas. Al lado siempre va cuánto es en dólares, y nada sale al azar.
	import { untrack } from 'svelte';
	import { pinturaPara } from '../arte/pintas';
	import type { Juego } from '../juego/juego.svelte';
	import { ARMAS } from '../nucleo/datos';
	import { G, PINTAS, SENCILLA, TIPOS } from '../nucleo/galas';
	import { articulo, dolares, nombreArticulo, valen, VITRINA, type Articulo } from '../nucleo/tienda';
	import { ENTRAR_A_COMPRAR } from '../red/nini';
	import Arma from './Arma.svelte';
	import Muestra from './Muestra.svelte';
	let { j }: { j: Juego } = $props();
	const p = $derived(j.perfil), m = $derived(p.monedero), yo = $derived(m?.cuenta ?? null), mias = $derived(p.compradas);
	let cual = $state<Articulo>(VITRINA[0]), paso = $state<'ver' | 'confirmar' | 'monedas' | 'compras'>('ver'), devuelve = $state(''), listo = $state('');
	const precioDe = (id: string) => m?.cosas.find((c) => c.id === id)?.precio ?? 0;
	/** Con la venta apagada solo se gasta lo que ya se tenía. */
	const vende = $derived(!!m && (m.abierta || !!yo?.saldo));
	const vale = $derived(precioDe(cual.id)), mia = $derived(mias.includes(cual.id)), falta = $derived(Math.max(0, vale - (yo?.saldo ?? 0)));
	const carro = $derived(j.armario === 'carro'), monedas = $derived(m?.moneda[1] ?? '');
	const nombreDe = (id: string) => { const a = articulo(id); return a ? nombreArticulo(a) : id === m?.pase?.id ? `Pase ${m.pase.nombre}` : id; };
	/** Los premios del pase no son compras. */
	const compras = $derived((yo?.cosas ?? []).filter((c) => c.precio));
	const fecha = (n: number) => new Date(n).toLocaleDateString(document.documentElement.lang === 'en' ? 'en' : 'es-PA', { day: 'numeric', month: 'short', year: 'numeric' });
	const prueba = (a: Articulo) => { cual = a; j.probar({ gala: SENCILLA.map((_, i) => (i < TIPOS.length || i === G.carro ? a.pinta : 0)) }); };
	const mira = (q: 'armas' | 'carro') => { j.armario = q; prueba(cual); };
	const va = (a: typeof paso) => { paso = a; listo = ''; devuelve = ''; p.error = ''; };
	const lleva = () => { const a = cual; j.ajustes.gala = j.ajustes.gala.map((v, i) => (carro ? i === G.carro : i === TIPOS.indexOf(j.verArma)) ? a.pinta : v); j.aplicar(); listo = carro ? 'Ya la lleva tu carro' : `Ya la lleva tu ${ARMAS[j.verArma].nombre.toLowerCase()}`; };
	const cierra = () => { p.error = ''; j.verTienda = false; j.armario = ''; j.prueba = null; j.alAbrir = { paso: 'ver', dice: '' }; };
	const pagar = async (paquete: string) => {
		const url = await p.pagarMonedas(paquete);
		if (!url) return;
		try { sessionStorage.setItem('pumzaka.pagos', String(yo?.pagos.length ?? 0)); } catch { /* sin memoria: al volver se cuenta desde cero */ }
		location.assign(url);
	};
	const compra = async () => { if (await p.canjear(cual.id, vale)) { va('ver'); prueba(cual); listo = 'Ya es tuya. Gracias por apoyar a Pumzaka'; } };
	const devolver = async (id: string) => { const n = compras.find((c) => c.id === id)?.precio ?? 0; if (await p.devolver(id)) { listo = `Te devolvimos ${n} ${monedas}`; j.aplicar(); prueba(cual); } devuelve = ''; };
	untrack(() => { paso = j.alAbrir.paso; listo = j.alAbrir.dice; prueba(VITRINA[0]); });
</script>

{#snippet dibujo(a: Articulo)}{#key j.arte}<Muestra dibujo={() => pinturaPara(a.pinta, carro ? j.verMueble : j.verArma)} ancho={96} alto={48} completa />{/key}{/snippet}
<section class="tienda" aria-label="Tienda">
	<header><h2>Tienda</h2>{#if m && yo}<div class="saldo">
		{#if m.abierta && paso !== 'monedas'}<button class="monedero" id="monedas" aria-label="Comprar {monedas}" onclick={() => va('monedas')}><span class="moneda" id="saldo">{yo.saldo}</span><b aria-hidden="true">+</b></button>{:else}<span class="moneda" id="saldo">{yo.saldo}</span>{/if}
		{#if paso !== 'ver'}<button class="calla" onclick={() => va('ver')}>Ver la vitrina</button>{:else}<button class="calla" onclick={() => va('compras')}>Mis compras</button>{/if}
	</div>{/if}</header>
	<div class="dentro" {@attach (d) => { void paso; d.scrollTop = 0; }}>
		{#if paso === 'compras' && yo}
			{#if !compras.length && !yo.pagos.length}<p>Todavía no has comprado nada.</p>{/if}
			<ul>{#each compras as c (c.id)}<li>
				<div><b>{nombreDe(c.id)}</b><span class="moneda">{c.precio}</span></div>
				<small>{fecha(c.cuando)}</small>
				{#if devuelve === c.id}<div class="dos"><button class="peligro" disabled={p.ocupado} onclick={() => devolver(c.id)}>Sí, devolver</button><button onclick={() => (devuelve = '')}>No</button></div>
				{:else if c.devolverHasta}<button class="calla" onclick={() => (devuelve = c.id)}>Devolver, hasta el {fecha(c.devolverHasta)}</button>
				{:else}<small>{articulo(c.id) || c.cuando + 7 * 864e5 < Date.now() ? 'Ya pasaron los 7 días para devolverla' : 'Ya recogiste premios: se queda contigo'}</small>{/if}
			</li>{/each}
			{#each yo.pagos as q (q.cuando)}<li>
				<div><b>{q.monedas} {monedas}</b><span>{dolares(q.centavos)}</span></div>
				<small>{fecha(q.cuando)}</small>
				{#if q.quitadas}<small>Reembolsado: se quitaron {q.quitadas}</small>{/if}
			</li>{/each}</ul>
		{:else if paso === 'monedas' && m}
			<div class="bolsas">{#each m.paquetes as q (q.id)}<button disabled={p.ocupado} onclick={() => pagar(q.id)}><span class="moneda">{q.monedas} {monedas}</span><strong>{dolares(q.centavos)}</strong></button>{/each}</div>
			<ul class="claro">
				<li>Un solo pago, en la página de {m.cobra}. Aquí nunca vemos tu tarjeta.</li>
				<li>Son de tu cuenta NiniDev20 y sirven en todos sus juegos con tienda. No vencen, no se cambian por dinero y no se pasan a otra cuenta.</li>
				<li>La compra es final, salvo cuando la ley exija devolver el dinero. Si algo falla, escribe a hola@ninidev20.dev.</li>
				<li>Las paga una persona adulta. Si eres menor de edad, pídeselo a quien te cuida.</li>
			</ul>
		{:else if paso === 'confirmar'}
			<div class="cual">{@render dibujo(cual)}<div><b>{nombreArticulo(cual)}</b><strong class="moneda">{vale}</strong><span>Son {valen(vale, m?.paquetes ?? [])}</span></div></div>
			<ul class="claro">
				{#if falta}<li>Tienes {yo?.saldo ?? 0} {monedas}: te faltan {falta}.</li>{:else}<li>Te quedan {(yo?.saldo ?? 0) - vale} {monedas}.</li>{/if}
				<li>Sirve en todas tus armas y todos tus carros.</li>
				<li>Es solo pintura: no cambia el daño, la vida ni la puntería.</li>
				<li>Si no te gusta, la devuelves tú solo en los primeros 7 días y vuelven tus {monedas}.</li>
			</ul>
		{:else}
			<div class="dos" role="radiogroup" aria-label="Dónde probarla"><button role="radio" aria-checked={!carro} onclick={() => mira('armas')}>En el arma</button><button role="radio" aria-checked={carro} onclick={() => mira('carro')}>En el carro</button></div>
			{#if carro}<div class="cuatro" role="radiogroup" aria-label="Cuál mirar">{#each [['pickup', 'Pickup'], ['tanque', 'Tanque'], ['heli', 'Heli'], ['avion', 'Avión']] as const as [k, n]}<button role="radio" aria-checked={j.verMueble === k} onclick={() => (j.verMueble = k)}>{n}</button>{/each}</div>
			{:else}<div class="seis" role="radiogroup" aria-label="Arma">{#each TIPOS as k}<button role="radio" aria-checked={j.verArma === k} aria-label={ARMAS[k].nombre} onclick={() => (j.verArma = k)}><Arma n={k} alto={14} /></button>{/each}</div>{/if}
			<div class="pintas" role="radiogroup" aria-label="Pinturas">{#each VITRINA as a (a.id)}<button role="radio" aria-checked={cual.id === a.id} onclick={() => { listo = ''; p.error = ''; prueba(a); }}>{@render dibujo(a)}<span>{PINTAS[a.pinta]}</span>{#if mias.includes(a.id)}<em class="mia">Tuya</em>{:else if vende}<em class="moneda">{precioDe(a.id)}</em>{/if}</button>{/each}</div>
		{/if}
	</div>
	<footer>
		<span role="status" class={{ malo: !!p.error }}>{p.error || listo || (paso !== 'ver' ? '' : !vende ? 'Vitrina de prueba: todavía no se vende nada.' : mia ? 'Nada de esto cambia la pelea.' : `Son ${valen(vale, m?.paquetes ?? [])}. No cambia la pelea.`)}</span>
		{#if paso === 'ver' && mia}<button class="boton" onclick={lleva}>Ponérmela</button>
		{:else if paso === 'ver' && vende && yo}<button class="boton" id="comprar" onclick={() => va('confirmar')}><span class="vale">{vale}</span></button>
		{:else if paso === 'ver' && vende}<a class="boton" id="entrar" href={ENTRAR_A_COMPRAR}>Mi cuenta</a>{/if}
		{#if paso === 'confirmar'}{#if !falta}<button class="boton" id="pagar" disabled={p.ocupado} onclick={compra}>Comprar</button>{:else if m?.abierta}<button class="boton" onclick={() => va('monedas')}>Más {monedas}</button>{/if}<button class="boton otro" onclick={() => va('ver')}>Volver</button>{:else}<button class="boton otro" onclick={cierra}>Listo</button>{/if}
	</footer>
</section>

<style>
	.tienda { position: fixed; z-index: 4; left: 0; right: 0; bottom: 0; height: 56%; background: #1a1622f2; border-top: 4px solid var(--amarillo); display: grid; grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr); gap: 10px; padding: 10px var(--orillad) var(--abajo) var(--orilla); }
	header { display: flex; justify-content: space-between; align-items: center; min-height: 44px; } h2 { margin: 0; flex: none; font: 400 22px/1 var(--letrero); color: var(--amarillo); }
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
	.saldo { display: flex; align-items: center; gap: 14px; } .saldo > span { font-size: 17px; font-weight: 700; font-variant-numeric: tabular-nums; }
	.monedero { display: flex; align-items: center; gap: 8px; min-height: 44px; border: 3px solid var(--tinta); border-radius: 10px; background: #3a3148; padding: 0 6px 0 10px; font-size: 17px; font-variant-numeric: tabular-nums; } .monedero b { background: var(--amarillo); color: var(--tinta); border-radius: 6px; width: 22px; line-height: 22px; text-align: center; }
	.vale { display: inline-flex; align-items: center; gap: 5px; } .vale::before, .moneda::before { content: ''; flex: none; width: 22px; height: 22px; background: url('./ninario.webp') center/contain no-repeat; }
	.moneda { display: inline-flex; align-items: center; gap: 5px; }
	/* En dos columnas, para que las condiciones se vean antes de pagar. */
	.bolsas { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; } .bolsas button { border: 3px solid var(--tinta); border-radius: 10px; background: #3a3148; min-height: 56px; padding: 5px 9px 7px; display: grid; gap: 3px; align-content: center; justify-items: start; text-align: left; font-size: 16px; } .bolsas button:last-child:nth-child(odd) { grid-column: 1 / -1; } .bolsas strong { font: 400 20px/1 var(--letrero); color: var(--amarillo); }
	footer { display: flex; align-items: center; gap: 8px; } a.boton { text-decoration: none; } footer > span { flex: 1; min-width: 0; font-size: 15px; line-height: 1.2; color: #d9cddd; } footer .malo { color: #ffb3a8; }
	.boton { color: var(--tinta); font-size: 17px; padding: 12px 12px 10px; white-space: nowrap; }
	@media (min-aspect-ratio: 1/1) { .tienda { top: 0; right: auto; height: auto; width: min(500px, 50%); border-top: 0; border-right: 4px solid var(--amarillo); padding-top: var(--arriba); } }
	@media (max-height: 620px) and (max-aspect-ratio: 1/1) { .tienda { height: 64%; } }
	@media (max-width: 340px) { .boton { font-size: 15px; padding: 12px 9px 10px; } .cuatro button { font-size: 14px; } }
</style>
