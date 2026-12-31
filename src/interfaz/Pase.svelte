<script lang="ts">
	// El pase: el calendario entero a la vista antes de pagar, y cada premio se prueba en 3D. Nada sale al azar y no entrar un día no hace perder nada.
	import { untrack } from 'svelte';
	import { esprayDe } from '../arte/llega';
	import { PINTADO } from '../arte/pintas';
	import { ASPECTOS } from '../juego/aspectos';
	import type { Juego } from '../juego/juego.svelte';
	import { nombreDe } from '../juego/nombres';
	import { G, SENCILLA, TIPOS } from '../nucleo/galas';
	import { casillas, diaDelPase, type Casilla } from '../nucleo/pase';
	import { valen } from '../nucleo/tienda';
	import { ENTRAR_A_COMPRAR } from '../red/nini';
	import Muestra from './Muestra.svelte';
	let { j }: { j: Juego } = $props();
	const p = $derived(j.perfil), m = $derived(p.monedero!), pase = $derived(m.pase!), yo = $derived(m.cuenta), moneda = $derived(m.moneda[1]);
	const pagos = $derived(casillas(pase, 'p')), libres = $derived(casillas(pase, 'l')), fin = $derived(pase.dias.length);
	let cual = $state.raw<Casilla | null>(null), paso = $state<'ver' | 'confirmar'>('ver'), listo = $state('');
	const recogido = (k: string) => pase.recogidos.includes(k), puede = (k: string) => pase.listos.includes(k);
	const dia = $derived(diaDelPase(pase));
	const abierto = $derived(dia > 0 && dia <= fin), falta = $derived(Math.max(0, pase.precio - (yo?.saldo ?? 0)));
	/** Se ofrece solo si de verdad se puede comprar. */
	const vende = $derived(abierto && !pase.tiene && !!yo && (m.abierta || !falta || pase.directo));
	/** El pase se puede devolver hasta que se recoge el primer premio pagado: eso se dice antes. */
	const ultima = $derived(!!yo?.cosas.find((c) => c.id === pase.id)?.devolverHasta);
	const fecha = (n: number) => new Date(n).toLocaleDateString(document.documentElement.lang === 'en' ? 'en' : 'es-PA', { day: 'numeric', month: 'long' });
	const nombre = (c: Casilla) => (c.cosa ? nombreDe(c.cosa) : `${c.monedas} ${moneda}`);
	const va = (q: typeof paso) => { paso = q; listo = ''; p.error = ''; };
	const mira = (c: Casilla) => {
		cual = c; listo = ''; p.error = '';
		const q = c.cosa; if (!q) return;
		const pon = (i: number) => j.probar({ gala: j.ajustes.gala.map((v, k) => (k === i ? q.n : v)) });
		if (q.tipo === 'gente') { j.armario = 'personaje'; j.probar({ aspecto: q.n }); }
		else if (q.tipo === 'pinta') { j.armario = 'armas'; j.probar({ gala: SENCILLA.map((_, i) => (i < TIPOS.length || i === G.carro ? q.n : 0)) }); }
		else if (q.tipo === 'bocina') j.pitar(q.n);
		else if (q.tipo !== 'carro') { j.armario = q.tipo; pon(G[q.tipo]); }
	};
	/** Al llegar algo a la cuenta la vista previa se quita: se vuelve a poner lo que estabas mirando. */
	const sigue = () => { if (cual && cual.cosa?.tipo !== 'bocina') mira(cual); };
	const recoge = async () => { const n = pase.listos.length; if (!(await p.recoger())) return; sigue(); listo = n === 1 ? 'Recogiste 1 premio. Está en tu armario' : `Recogiste ${n} premios. Están en tu armario`; };
	const pagoDirecto = async () => {
		if (!vende || !pase.directo || p.ocupado) return;
		const url = await p.pagarMonedas(pase.id);
		if (!url) return;
		try { sessionStorage.setItem('pumzaka.pase', 'si'); } catch { /* sin memoria */ }
		location.assign(url);
	};
	const compra = async () => { if (await p.canjear(pase.id, pase.precio)) { paso = 'ver'; sigue(); listo = 'El pase es tuyo. Gracias por apoyar a Pumzaka'; } };
	const cierra = () => { p.error = ''; j.verPase = false; j.armario = ''; j.prueba = null; };
	const monedas = () => { cierra(); j.alAbrir = { paso: 'monedas', dice: '' }; j.abrirTienda(); };
	/** El cuadro grande recuerda dónde estabas al volver de otra pantalla. */
	untrack(() => { const c = [...pagos, ...libres].find((q) => puede(q.k)) ?? pagos.find((q) => q.dia === Math.max(1, Math.min(dia, fin))); if (c) mira(c.cosa?.tipo === 'bocina' ? pagos[0] : c); });
</script>

{#snippet dibujo(c: Casilla)}
	{#if !c.cosa}<b class="moneda">{c.monedas}</b>
	{:else if c.cosa.tipo === 'pinta'}{#key j.arte}<Muestra dibujo={PINTADO[c.cosa.n].pinta} ancho={40} alto={30} desde={18} />{/key}
	{:else if c.cosa.tipo === 'espray'}{#key j.arte}<Muestra dibujo={() => esprayDe(c.cosa!.n)} ancho={32} alto={32} />{/key}
	{:else if c.cosa.tipo === 'gente'}<span class="colores">{#each [0, 1, 2, 5] as q}<i style:background={'#' + ASPECTOS[c.cosa.n].colores[q].toString(16).padStart(6, '0')}></i>{/each}</span>
	{:else}<svg viewBox="0 0 12 12" width="26" height="26" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d={c.cosa.tipo === 'baile' ? 'M5 0h2v2H5zM1 2h2v1h6V2h2v2H9v1H8v2h1v2h1v2H8V9H7V8H5v1H4v2H2V9h1V7h1V5H3V4H1z' : c.cosa.tipo === 'bocina' ? 'M1 4h3V3h1V2h1V1h1v10H6v-1H5V9H4V8H1zM8 4h1v4H8zM10 2h1v8h-1z' : 'M5 0h2v3H5zM5 9h2v3H5zM0 5h3v2H0zM9 5h3v2H9zM2 2h2v2H2zM8 2h2v2H8zM2 8h2v2H2zM8 8h2v2H8zM5 5h2v2H5z'} /></svg>{/if}
{/snippet}
{#snippet fila(l: Casilla[], nombreFila: string)}
	<div class="dias" role="radiogroup" aria-label={nombreFila}>{#each l as c (c.k)}
		<button role="radio" aria-checked={cual?.k === c.k} class={{ hoy: c.dia === dia, puede: puede(c.k), va: recogido(c.k) }} aria-label="Día {c.dia}: {nombre(c)}{recogido(c.k) ? '. Recogido' : puede(c.k) ? '. Listo para recoger' : ''}" onclick={() => mira(c)}>
			<small>{c.dia}</small><span class="dib">{@render dibujo(c)}</span>
			{#if recogido(c.k)}<svg class="si" viewBox="0 0 9 7" width="13" height="10" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M8 0h1v2H8v1H7v1H6v1H5v1H4v1H3V6H2V5H1V4H0V2h1v1h1v1h1v1h1V4h1V3h1V2h1V1h1z" /></svg>{/if}
		</button>{/each}</div>
{/snippet}

<section class="pase" aria-label="Pase {pase.nombre}">
	<header><h2>Pase {pase.nombre}</h2><span id="dia">{dia < 1 ? `Empieza el ${fecha(pase.desde)}` : abierto ? `Día ${dia} de ${fin}` : 'Ya terminó'}</span></header>
	<div class="dentro" {@attach (d) => { void paso; d.scrollTop = 0; }}>
		{#if paso === 'confirmar'}
			<div class="cuanto"><strong class="moneda">{pase.precio}</strong><span>Son {valen(pase.precio, m.paquetes)}</span></div>
			{#if pase.directo && vende}
				<button class="boton" disabled={p.ocupado} onclick={pagoDirecto}>Pagar con Tebex</button>
				<p>El mismo pase sin gastar ninarios. Revisa el precio final en Tebex. Si ya pagaste, espera la confirmación.</p>
			{/if}
			<ul>
				{#if falta}<li>Tienes {yo?.saldo ?? 0} {moneda}: te faltan {falta}.</li>{:else}<li>Te quedan {(yo?.saldo ?? 0) - pase.precio} {moneda}.</li>{/if}
				<li>{dia === 1 ? 'Hoy recoges el premio del primer día.' : `Hoy recoges de una vez los ${dia} premios que van.`} Si un día no entras, el tuyo te espera.</li>
				<li>Con ninarios puedes devolverlo en 7 días si no recogiste premios de pago.</li>
				{#if pase.id === 'pase-1'}<li>Fundador es la pintura exclusiva de este primer pase. Recógela desde el día 1.</li>{/if}
				<li>Se paga una sola vez: no se renueva solo.</li>
				<li>Son {pagos.length} premios fijos, los que ya viste. Nada sale al azar ni cambia la pelea.</li>
				{#if pase.hasta === 0}<li>El pase y tus premios no caducan.</li>{:else}<li>Termina el {fecha(pase.hasta - 1)}. Después todavía puedes recoger lo tuyo.</li>{/if}
			</ul>
		{:else}
			<h3><span>Con el pase</span>{#if pase.tiene}<em class="mio">Es tuyo</em>{:else if vende}<button class="boton" id="conseguir" onclick={() => va('confirmar')}><span class="moneda">{pase.precio}</span></button>{:else}<em class="moneda">{pase.precio}</em>{/if}</h3>
			{@render fila(pagos, 'Premios del pase')}
			<h3><span>Para todo el mundo</span></h3>
			{@render fila(libres, 'Premios libres')}
			<p>{j.escaparate ? 'Muestra del pase: todavía no se vende nada.' : 'Lo que no recojas un día te espera al siguiente.'}</p>
		{/if}
	</div>
	<footer>
		<span role="status" class={{ malo: !!p.error }}>{#if p.error}{p.error}{:else if listo}{listo}{:else if paso === 'ver'}{#if pase.listos.length && ultima && pase.listos.some((k) => k[0] === 'p')}Al recoger un premio del pase ya no lo puedes devolver.{:else if cual}<b>{nombre(cual)}</b>{/if}{/if}</span>
		{#if paso === 'confirmar'}
			{#if !falta}<button class="boton" id="pagar" disabled={p.ocupado || !vende} onclick={compra}>{pase.directo ? 'Usar ninarios' : 'Comprar'}</button>{:else if m.abierta}<button class="boton" id="mas" onclick={monedas}>Más {moneda}</button>{/if}
			<button class="boton otro" onclick={() => va('ver')}>Volver</button>
		{:else}
			{#if pase.listos.length}<button class="boton" id="recoger" disabled={p.ocupado} onclick={recoge}>Recoger {pase.listos.length}</button>
			{:else if !yo && abierto && !j.escaparate}<a class="boton" id="entrar" href={ENTRAR_A_COMPRAR} onclick={() => { try { sessionStorage.setItem('pumzaka.pase', 'si'); } catch { /* sin memoria: vuelve a la tienda */ } }}>Mi cuenta</a>{/if}
			<button class="boton otro" onclick={cierra}>Listo</button>
		{/if}
	</footer>
</section>

<style>
	.pase { position: fixed; z-index: 4; left: 0; right: 0; bottom: 0; height: 58%; background: #1a1622f2; border-top: 4px solid var(--rosa); display: grid; grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr); gap: 8px; padding: 10px var(--orillad) var(--abajo) var(--orilla); }
	header { display: flex; justify-content: space-between; align-items: center; gap: 10px; min-height: 40px; } h2 { margin: 0; font: 400 21px/1 var(--letrero); color: var(--rosa); } header span { font-size: 16px; font-weight: 700; text-align: right; line-height: 1.1; }
	h3 { margin: 2px 0 0; display: flex; justify-content: space-between; align-items: center; min-height: 30px; font-size: 17px; } h3 em { font-style: normal; font-size: 16px; } h3 .mio { background: var(--turquesa); color: var(--tinta); border-radius: 6px; padding: 3px 9px; }
	button { font-weight: 700; color: var(--crema); } button:disabled { opacity: .5; }
	.dentro { overflow-y: auto; touch-action: pan-y; display: grid; grid-template-columns: minmax(0, 1fr); gap: 7px; align-content: start; }
	.dias { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 5px; }
	.dias button { position: relative; border: 3px solid var(--tinta); border-radius: 10px; background: #3a3148; min-height: 60px; min-width: 0; padding: 17px 3px 4px; display: grid; place-items: center; overflow: hidden; color: #d9cddd; }
	.dias small { position: absolute; top: 2px; left: 6px; font-size: 14px; line-height: 1.1; font-variant-numeric: tabular-nums; color: var(--crema); }
	.dias .hoy { background: #57496b; } .dias .hoy small { color: var(--amarillo); }
	.dias .puede { background: #1f6a5c; color: var(--crema); } .dias .va { background: #251f30; } .dias .va .dib { opacity: .55; }
	.dias button[aria-checked='true'] { border-color: var(--amarillo); }
	.dib { width: 100%; height: 34px; display: grid; place-items: center; } .dib :global(canvas) { width: auto; max-width: 100%; height: 34px; border-radius: 4px; }
	.si { position: absolute; top: 4px; right: 5px; color: var(--turquesa); }
	.colores { display: grid; grid-template-columns: 15px 15px; gap: 2px; } .colores i { height: 15px; border-radius: 4px; }
	.moneda { display: inline-flex; align-items: center; gap: 5px; font-variant-numeric: tabular-nums; } .moneda::before { content: ''; flex: none; width: 13px; height: 13px; background: var(--amarillo); box-shadow: inset -3px -3px #b97a12; border: 2px solid var(--tinta); } .dib .moneda { font-size: 16px; color: var(--crema); gap: 3px; }
	.cuanto { display: flex; align-items: center; gap: 14px; font-size: 16px; } .cuanto strong { font: 400 28px/1 var(--letrero); color: var(--amarillo); }
	ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; } li { font-size: 16px; line-height: 1.3; padding-left: 16px; position: relative; } li::before { content: ''; position: absolute; left: 0; top: .45em; width: 7px; height: 7px; background: var(--turquesa); }
	p { margin: 0; font-size: 15px; color: #d9cddd; }
	footer { display: flex; align-items: center; gap: 8px; } footer > span { flex: 1; min-width: 0; font-size: 15px; line-height: 1.2; color: #d9cddd; } footer b { color: var(--crema); font-size: 16px; } footer .malo { color: #ffb3a8; } a.boton { text-decoration: none; }
	.boton { color: var(--tinta); font-size: 17px; padding: 12px 12px 10px; white-space: nowrap; } #conseguir { padding: 9px 12px 8px; min-height: 44px; }
	@media (min-aspect-ratio: 1/1) { .pase { top: 0; right: auto; height: auto; width: min(500px, 50%); border-top: 0; border-right: 4px solid var(--rosa); padding-top: var(--arriba); } }
	@media (max-height: 620px) and (max-aspect-ratio: 1/1) { .pase { height: 64%; } }
	@media (max-width: 340px) { h2 { font-size: 18px; } .boton { font-size: 15px; padding: 12px 9px 10px; } }
</style>
