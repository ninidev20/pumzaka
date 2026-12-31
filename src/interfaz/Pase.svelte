<script lang="ts">
	// El pase: el calendario entero a la vista antes de pagar, y cada premio se prueba en 3D. Nada sale al azar y no entrar un día no hace perder nada.
	import { untrack } from 'svelte';
	import { esprayDe } from '../arte/llega';
	import { pinturaPara } from '../arte/pintas';
	import { ASPECTOS } from '../juego/aspectos';
	import type { Juego } from '../juego/juego.svelte';
	import { nombreDe } from '../juego/nombres';
	import { G, SENCILLA, TIPOS } from '../nucleo/galas';
	import { casillas, diaDelPase, type Casilla } from '../nucleo/pase';
	import { ENTRAR_A_COMPRAR } from '../red/nini';
	import Muestra from './Muestra.svelte';
	let { j }: { j: Juego } = $props();
	const p = $derived(j.perfil), m = $derived(p.monedero!), pase = $derived(m.pase!), yo = $derived(m.cuenta), moneda = $derived(m.moneda[1]);
	const pagos = $derived(casillas(pase, 'p')), libres = $derived(casillas(pase, 'l')), fin = $derived(pase.dias.length);
	let cual = $state.raw<Casilla | null>(null), paso = $state<'ver' | 'confirmar' | 'tebex'>('ver'), listo = $state('');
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
		const q = c.cosa;
		if (!q || q.tipo === 'bocina') { j.armario = 'personaje'; j.prueba = null; if (q) j.pitar(q.n); return; }
		const pon = (i: number) => j.probar({ gala: j.ajustes.gala.map((v, k) => (k === i ? q.n : v)) });
		if (q.tipo === 'gente') { j.armario = 'personaje'; j.probar({ aspecto: q.n }); }
		else if (q.tipo === 'pinta') { j.armario = 'armas'; j.probar({ gala: SENCILLA.map((_, i) => (i < TIPOS.length || i === G.carro ? q.n : 0)) }); }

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
	let pista = $state<HTMLDivElement>();
	const mayor = (n: number) => n === fin || n % 5 === 0;
	function centra(n: number) {
		const celda = pista?.querySelector?.<HTMLElement>('[data-dia="' + n + '"]');
		if (celda && pista?.clientWidth) pista.scrollLeft = celda.offsetLeft - (pista.clientWidth - celda.offsetWidth) / 2;
	}
	function salta(n: number) {
		const c = pagos.find((x) => x.dia === n);
		if (c) { mira(c); centra(n); }
	}
	function rueda(e: WheelEvent) {
		if (!pista || e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
		e.preventDefault();
		pista.scrollLeft += e.deltaY * (e.deltaMode ? 24 : 1);
	}
	untrack(() => { const c = pagos.find(q => puede(q.k)) ?? pagos[0]; if (c) mira(c); });
</script>

{#snippet retrato(pal: string[], traje: number)}
		<svg viewBox="0 0 24 24" height="36" width="36" shape-rendering="crispEdges" aria-hidden="true">
			<path fill={pal[0]} d="M3 24v-6h4v-2h10v2h4v6z"/><path fill={pal[1]} d="M7 18h10v2H7zM10 20h4v4h-4z"/>
			<path fill="#ffc591" d="M5 6h14v9h-3v2H8v-2H5z"/><path fill="#251b35" d="M7 10h10v2H7zM6 10h5v4H6zM13 10h5v4h-5z"/>
			<path fill={pal[2]} d="M5 4h3V1h8v3h3v4H5z"/><path fill={pal[5]} d="M2 7h20v2H2zM7 5h10v2H7z"/>
			{#if traje===16}<path fill="#ffdb80" d="M1 18h5v3H1zm17 0h5v3h-5zM5 23l9-6h3l-9 7H5z"/>
			{:else if traje===17}<path fill={pal[1]} d="M7 17h2v4h6v-4h2v7H7z"/><path fill="#e9d19e" d="M9 21h6v2H9z"/>
			{:else if traje===18}<path fill="#fff1cf" d="M1 18h22v3l-6 3H7l-6-3z"/><path fill={pal[2]} d="M5 18h2v5H5zm6 0h2v6h-2zm6 0h2v5h-2z"/>
			{:else if traje===19}<path fill="#251b35" d="M11 17h2v7h-2zM5 22h14v2H5zM2 9h3v5H2zm17 0h3v5h-3z"/>
			{:else if traje===20}<path fill={pal[4]} d="M6 17h12v7H6z"/><path fill="#ffca55" d="M7 18h4v3H7zm6 0h4v3h-4zM7 22h10v1H7z"/>
			{:else if traje===21}<path fill="#fff1cf" d="M8 17h8l-4 7z"/><path fill={pal[2]} d="M8 18h3v2H8zm5 0h3v2h-3zM11 19h2v1h-2z"/>
			{:else if traje===22}<path fill="#e9b75a" d="M3 4h3V1h2v4h3V1h2v4h3V1h2v3h3v3H3zM4 17h16v2H4zM10 20h4v3h-4z"/>
			{:else if traje===23}<path fill={pal[4]} d="M5 17h3l11 7h-3zm11 0h3L8 24H5z"/><path fill="#e9b75a" d="M10 20h4v2h-4z"/>{/if}
		</svg>
{/snippet}
{#snippet dibujo(c: Casilla)}
	{#if !c.cosa}<b class="moneda">{c.monedas}</b>
	{:else if c.cosa.tipo === 'pinta'}{#key j.arte}<span class="arma"><Muestra dibujo={() => pinturaPara(c.cosa!.n,'rifle')} ancho={84} alto={42} completa /></span>{/key}
	{:else if c.cosa.tipo === 'espray'}{#key j.arte}<Muestra dibujo={() => esprayDe(c.cosa!.n)} ancho={32} alto={32} />{/key}
	{:else if c.cosa.tipo === 'gente'}
		{@render retrato(ASPECTOS[c.cosa.n].colores.map(v => '#' + v.toString(16).padStart(6,'0')),c.cosa.n)}
	{:else}<svg viewBox="0 0 12 12" width="26" height="26" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d={c.cosa.tipo === 'baile' ? 'M5 0h2v2H5zM1 2h2v1h6V2h2v2H9v1H8v2h1v2h1v2H8V9H7V8H5v1H4v2H2V9h1V7h1V5H3V4H1z' : c.cosa.tipo === 'bocina' ? 'M1 4h3V3h1V2h1V1h1v10H6v-1H5V9H4V8H1zM8 4h1v4H8zM10 2h1v8h-1z' : 'M5 0h2v3H5zM5 9h2v3H5zM0 5h3v2H0zM9 5h3v2H9zM2 2h2v2H2zM8 2h2v2H8zM2 8h2v2H2zM8 8h2v2H8zM5 5h2v2H5z'} /></svg>{/if}
{/snippet}
{#snippet fila(lista: Casilla[], libre: boolean)}
	<div class={{ dias: true, libre }} role="group" aria-label={libre ? 'Premios libres' : 'Premios del pase'}>
		{#each pase.dias.map((_, i) => lista.find(x => x.dia === i + 1)) as c}
			{#if c}
				<button class={{ especial: !libre && mayor(c.dia), final: !libre && c.dia === fin, puede: puede(c.k), va: recogido(c.k) }}
					aria-pressed={cual?.k === c.k} aria-label="Día {c.dia}: {nombre(c)}{recogido(c.k) ? '. Recogido' : puede(c.k) ? '. Listo para recoger' : ''}" onclick={() => mira(c)}>
					<span class="dib">{@render dibujo(c)}</span>
					{#if recogido(c.k)}<i>✓</i>{:else if puede(c.k)}<i>●</i>{:else if !libre && mayor(c.dia)}<i>★</i>{/if}
				</button>
			{:else}<span class="vacio" aria-hidden="true">·</span>{/if}
		{/each}
	</div>
{/snippet}

<section class={{ pase: true, confirma: paso !== 'ver' }} aria-label="Pase {pase.nombre}">
	<header>
		<h2>Pase {pase.nombre}</h2>
		<span id="dia">{dia < 1 ? `Empieza el ${fecha(pase.desde)}` : abierto ? `Día ${dia} de ${fin}` : 'Ya terminó'}</span>
		{#if paso === 'ver'}
			{#if pase.tiene}<em>Es tuyo</em>{:else}
				{#if vende && yo}
					<div class="saldo"><span>Tu saldo</span><b class="moneda">{yo.saldo} {moneda}</b></div>
					<div class="oferta">
						{#if pase.directo}<button class="boton" id="directo" disabled={p.ocupado} onclick={() => va('tebex')}><span>Comprar por</span> <strong>$4.99</strong></button>{/if}
						{#if m.abierta || !falta}<button class="boton" id="conseguir" disabled={p.ocupado} onclick={() => va('confirmar')}><span>Comprar por</span> <strong class="moneda">{pase.precio} {moneda}</strong></button>{/if}
					</div>
				{:else}<em class="moneda"><span>Precio</span> {pase.precio} {moneda}</em>{/if}
			{/if}
		{/if}
	</header>
	<div class="dentro" {@attach (d) => { void paso; d.scrollTop = 0; }}>
		{#if paso !== 'ver'}
			<div class="cuanto">{#if paso === 'tebex'}<strong>Tebex · $4.99</strong>{:else}<strong class="moneda">{pase.precio} {moneda}</strong>{/if}</div>
			{#if paso === 'tebex'}
				<p>El mismo pase sin gastar ninarios. Revisa el precio final en Tebex. Si ya pagaste, espera la confirmación.</p>
			{/if}
			<ul>
				{#if paso === 'confirmar'}{#if falta}<li>Tienes {yo?.saldo ?? 0} {moneda}: te faltan {falta}.</li>{:else}<li>Te quedan {(yo?.saldo ?? 0) - pase.precio} {moneda}.</li>{/if}{/if}
				<li>{dia === 1 ? 'Hoy recoges el premio del primer día.' : `Hoy recoges de una vez los ${dia} premios que van.`} Si un día no entras, el tuyo te espera.</li>
				{#if paso === 'confirmar'}<li>Con ninarios puedes devolverlo en 7 días si no recogiste premios de pago.</li>{/if}
				{#if pase.dias[0]?.[0] === 'pinta-21'}<li>Fundador se incluye en compras hasta el 31 de diciembre de 2027 (hora de Panamá). Puedes recogerla después.</li>{/if}
				<li>Se paga una sola vez: no se renueva solo.</li>
				<li>Son {pagos.length} premios fijos, los que ya viste. Nada sale al azar ni cambia la pelea.</li>
				{#if pase.hasta === 0}<li>El pase y tus premios no caducan.</li>{:else}<li>Termina el {fecha(pase.hasta - 1)}. Después todavía puedes recoger lo tuyo.</li>{/if}
			</ul>
		{:else}
			<div class="ficha">
				<div class="leyenda"><span>Gratis</span><b>Premium</b></div>
				<div class="pista" bind:this={pista} onwheel={rueda} {@attach (n) => { const i = untrack(() => cual?.dia ?? 1); queueMicrotask(() => { if (n === pista) centra(i); }); }}>
					{@render fila(libres, true)}
					<div class="fechas" aria-hidden="true">{#each pase.dias as _, i}<span data-dia={i+1} class={{ pasado: dia > i, grande: mayor(i+1), actual: cual?.dia === i+1 }}>{i+1}</span>{/each}</div>
					{@render fila(pagos, false)}
				</div>
			</div>
			<nav aria-label="Premios del pase">
				<button aria-label="Anterior" onclick={() => salta(Math.max(1,(cual?.dia ?? 1)-1))}>‹</button>
				<button onclick={() => salta(Math.max(1,Math.min(dia,fin)))}>Hoy</button>
				<button class="meta" onclick={() => salta(fin)}>★ <span>Gran premio</span></button>
				<button aria-label="Siguiente" onclick={() => salta(Math.min(fin,(cual?.dia ?? 1)+1))}>›</button>
			</nav>
			{#if cual}<aside><small>{cual.dia === fin ? 'Gran premio' : cual.k[0] === 'l' ? 'Gratis' : mayor(cual.dia) ? 'Premio especial' : 'Premium'}</small><strong>{nombre(cual)}</strong></aside>{/if}
		{/if}
	</div>
	<footer>
		<span role="status" class={{ malo: !!p.error }}>{#if p.error}{p.error}{:else if listo}{listo}{:else if paso === 'ver'}{#if pase.listos.length && ultima && pase.listos.some((k) => k[0] === 'p')}Al recoger un premio del pase ya no lo puedes devolver.{:else if cual}<b>{j.escaparate ? 'Muestra del pase: todavía no se vende nada.' : 'Lo que no recojas un día te espera al siguiente.'}</b>{/if}{/if}</span>
		{#if paso !== 'ver'}
			 {#if paso === 'tebex'}<button class="boton" id="ir-tebex" disabled={p.ocupado || !vende || !pase.directo} onclick={pagoDirecto}>Pagar con Tebex</button>{:else if !falta}<button class="boton" id="pagar" disabled={p.ocupado || !vende} onclick={compra}>{pase.directo ? 'Usar ninarios' : 'Comprar'}</button>{:else if m.abierta}<button class="boton" id="mas" onclick={monedas}>Más {moneda}</button>{/if}
			<button class="boton otro" onclick={() => va('ver')}>Volver</button>
		{:else}
			{#if pase.listos.length}<button class="boton" id="recoger" disabled={p.ocupado} onclick={recoge}>Recoger {pase.listos.length}</button>
			{:else if !yo && abierto && !j.escaparate}<a class="boton" id="entrar" href={ENTRAR_A_COMPRAR} onclick={() => { try { sessionStorage.setItem('pumzaka.pase', 'si'); } catch { /* sin memoria: vuelve a la tienda */ } }}>Mi cuenta</a>{/if}
			<button class="boton otro" onclick={cierra}>Listo</button>
		{/if}
	</footer>
</section>

<style>
	.moneda { display: inline-flex; align-items: center; gap: 5px; font-variant-numeric: tabular-nums; } .moneda::before { content: ''; flex: none; width: 22px; height: 22px; background: url('./ninario.webp') center/contain no-repeat; } .dib .moneda { font-size: 16px; color: var(--crema); gap: 3px; }
	.cuanto { display: flex; align-items: center; gap: 14px; font-size: 16px; } .cuanto strong { font: 400 28px/1 var(--letrero); color: var(--amarillo); }
	ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; } li { font-size: 16px; line-height: 1.3; padding-left: 16px; position: relative; } li::before { content: ''; position: absolute; left: 0; top: .45em; width: 7px; height: 7px; background: var(--turquesa); }
	p { margin: 0; font-size: 15px; color: #d9cddd; }
	footer { display: flex; align-items: center; gap: 8px; } footer > span { flex: 1; min-width: 0; font-size: 15px; line-height: 1.2; color: #d9cddd; } footer b { color: var(--crema); font-size: 16px; } footer .malo { color: #ffb3a8; } a.boton { text-decoration: none; }
	.boton { color: var(--tinta); font-size: 17px; padding: 12px 12px 10px; white-space: nowrap; } #conseguir { padding: 9px 12px 8px; min-height: 44px; }
	.pase { --celda:clamp(68px,7vw,108px); --alto:clamp(52px,9vh,90px); --centro:30px; --gap:7px; position:fixed; inset:auto 0 0; z-index:4; background:linear-gradient(120deg,#11182e,#231b3b); color:white; padding:10px var(--orillad) var(--abajo) var(--orilla); box-shadow:0 -3px #786d9a; }
	header,nav { display:flex; align-items:center; gap:12px }
	header { min-height:42px; margin-bottom:8px }
	h2 { margin:0; font:900 clamp(16px,2vw,28px)/1 var(--letrero); text-transform:uppercase; letter-spacing:-.03em }
	header em { color:var(--amarillo); font-style:normal }
	#dia { margin-right:auto; font-size:15px; color:#dcd3fa }
	button { border:0; padding:0; background:transparent; font-weight:800 }
	button:disabled { opacity:.55 }
	.boton { background:var(--amarillo); font-weight:900; box-shadow:0 3px #775229; color:#1a1622; border:0; min-height:38px }
	#conseguir { min-height:38px; padding:8px 15px }
	.ficha { display:grid; grid-template-columns:clamp(78px,9vw,130px) minmax(0,1fr); gap:8px }
	.leyenda { display:grid; grid-template-rows:var(--alto) var(--alto); gap:var(--centro); text-transform:uppercase; font-size:clamp(11px,1.1vw,17px); font-weight:900 }
	.leyenda > * { display:grid; place-items:center; background:#143e51; color:#65f9ef; border-left:4px solid; border-radius:7px }
	.leyenda b { background:#503922; color:#ffce57 }
	.pista { position:relative; overflow-x:auto; overscroll-behavior-x:contain; touch-action:pan-x; scrollbar-width:thin; scrollbar-color:#827aa7 #141328; padding-bottom:5px; scroll-snap-type:x proximity }
	.dias,.fechas { display:grid; width:max-content; grid-auto-flow:column; grid-auto-columns:var(--celda); gap:var(--gap) }
	.dias > * { height:var(--alto); border-radius:9px; display:grid; place-items:center; position:relative; scroll-snap-align:center }
	.dias button { background:linear-gradient(145deg,#644598,#362b59); border:2px solid #9169c6; touch-action:pan-x; color:#ffedc6 }
	.libre button { background:linear-gradient(155deg,#206b83,#18354c); border-color:#38b8c0; color:#a2fffc }
	.dias .especial { background:linear-gradient(135deg,#a75026,#65263e); border-color:#ffaa43; color:#ffe26b }
	.dias .final { background:repeating-conic-gradient(#ffd569 0deg 12deg,#ff9c49 12deg 24deg); color:#371834; border-color:#fff3a2 }
	.dias button[aria-pressed=true],.dias button:hover { border-color:#fff; box-shadow:inset 0 0 0 2px #ffbd30 }
	.dias i { position:absolute; top:1px; right:5px; font:900 14px sans-serif; color:#ffde65; text-shadow:0 1px 3px #160d30 }
	.dias .puede i,.dias .va i { color:#64ffff }
	.va .dib { opacity:.54 }
	.vacio { background:#ffffff06; border:1px dashed #ffffff20; color:#777698 }
	.fechas { height:var(--centro); align-items:center; text-align:center; position:relative; background:linear-gradient(#544c73,#544c73) center/100% 2px no-repeat }
	.fechas span { justify-self:center; font:bold 13px/21px var(--texto); min-width:30px; border-radius:6px; background:#36324e; color:#bbb6cd }
	.fechas .pasado { background:#146571; color:white }
	.fechas .grande { color:#ffdf66; outline:1px solid }
	.fechas .actual { background:#ffcf49; color:#16172d }
	.dib { display:grid; place-items:center; width:100%; filter:drop-shadow(0 3px 1px #11072966) }
	.dib :global(canvas),.dib svg { max-height:calc(var(--alto) - 13px); max-width:85%; width:auto; height:44px }
	.arma { width:83%; transform:rotate(-17deg); clip-path:polygon(0 25%,23% 25%,23% 16%,35% 16%,35% 6%,46% 6%,46% 17%,73% 17%,73% 25%,90% 25%,90% 19%,100% 19%,100% 41%,90% 41%,90% 35%,75% 35%,75% 48%,57% 48%,63% 82%,52% 88%,46% 48%,36% 48%,31% 78%,22% 78%,26% 45%,16% 45%,0 63%); background:#fff }
	.arma :global(canvas) { height:auto; width:100%; max-width:none }
	nav { justify-content:center; margin:4px 0; gap:6px }
	nav button { min-height:34px; padding:0 12px; border-radius:7px; color:#fff; background:#383552; font-size:14px }
	nav button:first-child,nav button:last-child { font-size:24px; line-height:1 }
	nav .meta { color:#ffda5d }
	aside { position:absolute; bottom:calc(100% + 24px); left:var(--orilla); max-width:48%; padding:14px 20px; background:#111629eb; border-left:5px solid #ffbf35; border-radius:0 14px 14px 0; pointer-events:none }
	aside small { text-transform:uppercase; letter-spacing:.12em; font-weight:900; color:#ffd866 }
	aside strong { display:block; font:900 clamp(22px,3vw,46px)/1.12 var(--letrero) }
	footer { min-height:42px }
	footer b { font-size:14px; color:#ccc5df }
	.confirma .dentro { display:grid; gap:10px; overflow:auto; touch-action:pan-y; max-height:60dvh; margin-bottom:10px }
	.confirma { max-width:540px }
	@media(max-width:640px) {
		.pase { --celda:63px; --gap:5px; --alto:56px; --centro:27px; padding:7px 9px var(--abajo) }
		.ficha { grid-template-columns:62px minmax(0,1fr); gap:5px }
		.leyenda { font-size:10px }
		header { gap:6px; min-height:36px; margin-bottom:6px }
		h2 { font-size:15px }
		#dia { font-size:12px }
		.boton,#conseguir { font-size:14px; padding:9px; min-height:36px }
		footer b { display:none }
		footer > span { font-size:12px }
		aside { left:9px; max-width:94%; bottom:calc(100% + 10px); padding:6px 10px; font-size:12px }
		aside strong { font-size:18px }
	}
	@media(max-height:500px) {
		.pase { --alto:42px; --centro:22px; --celda:60px; --gap:5px; padding-block:4px 7px }
		header { margin-bottom:4px; min-height:32px }
		.boton,#conseguir { min-height:30px; padding:6px 10px; font-size:14px }
		nav { position:absolute; left:var(--orilla); bottom:8px }
		nav button { padding:0 7px; font-size:12px; min-height:30px }
		footer { min-height:38px; justify-content:end }
		footer b { display:none }
		.pase:not(.confirma) footer { margin-left:205px }
		footer > span { font-size:11px }
		aside { bottom:calc(100% + 8px); padding:6px 10px; font-size:12px }
		aside strong { font-size:20px }
	}
	@media(max-width:620px) and (max-height:500px) { nav button:nth-child(2), nav .meta span { display:none } .pase:not(.confirma) footer { margin-left:95px } }
	.saldo { display:grid; font-size:13px; color:#d1cae9 }
	.saldo b { color:white; font-size:15px; white-space:nowrap }
	.oferta { display:flex; gap:9px }
	.oferta .boton { display:grid; justify-items:center; align-content:center; gap:2px; font:700 13px/1.1 var(--texto); padding:6px 16px }
	.oferta strong { display:flex; align-items:center; font-size:17px; min-height:22px; white-space:nowrap }
	#directo { background:#72f1da; box-shadow:0 3px #217a78 }
	#directo:hover { background:#a2fff1 }
	.cuanto strong { font:900 20px var(--texto) }
	@media(max-width:840px) {
		header { display:grid; grid-template-columns:1fr auto }
		#dia { margin:0; text-align:right }
		.saldo { grid-column:1/-1; display:flex; align-items:center; gap:7px }
		.oferta { grid-column:1/-1; gap:8px }
		.oferta .boton { flex:1; padding:5px 3px; font-size:13px }
		.oferta strong { font-size:15px }
		header em { grid-column:1/-1 }
	}
	@media(min-width:641px) and (max-width:840px) {
		header { grid-template-columns:1fr auto auto }
		.saldo { grid-column:2; grid-row:1/3; display:grid; gap:0 }
		.oferta { grid-column:3; grid-row:1/3 }
		.oferta .boton { padding:5px 12px }
		#dia { grid-row:2; text-align:left }
	}
</style>
