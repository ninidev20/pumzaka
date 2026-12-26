<script lang="ts">
	// Mitad izquierda: palanca que nace donde pones el dedo. Mitad derecha: mirar. Disparar también mira.
	import type { Juego } from '../juego/juego.svelte';
	import Arma from './Arma.svelte';
	let { j }: { j: Juego } = $props();
	const d = $derived(j.controles.dedo), h = $derived(j.hud);
	let palanca = $state<{ id: number; x: number; y: number; dx: number; dy: number } | null>(null);
	let miras = new Map<number, { x: number; y: number }>();
	const R = 54;

	function baja(e: PointerEvent) {
		if (e.pointerType === 'mouse') return;
		j.controles.usa('tactil');
		(e.currentTarget as Element).setPointerCapture(e.pointerId);
		if (e.clientX < innerWidth * 0.42 && !palanca) palanca = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
		else miras.set(e.pointerId, { x: e.clientX, y: e.clientY });
	}
	function mueve(e: PointerEvent) {
		if (palanca?.id === e.pointerId) {
			let dx = e.clientX - palanca.x, dy = e.clientY - palanca.y;
			const l = Math.hypot(dx, dy);
			// La palanca sigue al dedo si se pasa: nunca se queda corta.
			if (l > R) { palanca.x += dx * (1 - R / l); palanca.y += dy * (1 - R / l); dx *= R / l; dy *= R / l; }
			palanca.dx = dx; palanca.dy = dy;
			const m = Math.min(1, l / R), k = m < 0.16 ? 0 : 1 / R;
			d.mx = dx * k; d.mz = -dy * k;
			return;
		}
		const m = miras.get(e.pointerId);
		if (!m) return;
		j.controles.arrastrar(e.clientX - m.x, e.clientY - m.y);
		m.x = e.clientX; m.y = e.clientY;
	}
	function sube(e: PointerEvent) {
		if (palanca?.id === e.pointerId) { palanca = null; d.mx = d.mz = 0; }
		miras.delete(e.pointerId);
	}
	/** Un botón que se deja presionado; `mira` deja apuntar arrastrando desde él. */
	function boton(n: 'disparar' | 'saltar' | 'agachar', mira = false) {
		return {
			onpointerdown: (e: PointerEvent) => { e.stopPropagation(); j.controles.usa('tactil'); (e.currentTarget as Element).setPointerCapture(e.pointerId); d[n] = true; if (mira) miras.set(e.pointerId, { x: e.clientX, y: e.clientY }); },
			onpointermove: (e: PointerEvent) => { if (mira) { e.stopPropagation(); mueve(e); } },
			onpointerup: (e: PointerEvent) => { e.stopPropagation(); d[n] = false; miras.delete(e.pointerId); },
			onpointercancel: () => (d[n] = false)
		};
	}
	const toca = (f: () => void) => ({ onpointerdown: (e: PointerEvent) => { e.stopPropagation(); f(); } });
	let apunta = $state(false);
	$effect(() => { if (h.muerto) { apunta = false; d.apuntar = false; } });
</script>

<div class="zona" role="application" aria-label="Controles táctiles" onpointerdown={baja} onpointermove={mueve} onpointerup={sube} onpointercancel={sube}>
	{#if palanca}<div class="palanca" style:left="{palanca.x}px" style:top="{palanca.y}px"><i style:transform="translate({palanca.dx}px, {palanca.dy}px)"></i></div>
	{:else}<div class="palanca quieta"><i></i></div>{/if}

	<button class="dispara" aria-label="Disparar" {...boton('disparar', true)}><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="2.6" /><path d="M12 1v6M12 17v6M1 12h6M17 12h6" stroke="currentColor" stroke-width="2.6" /></svg></button>
	<button class={['apunta', { si: apunta }]} aria-label="Apuntar" {...toca(() => { apunta = !apunta; d.apuntar = apunta; })}><svg viewBox="0 0 24 24"><path d="M2 12s4-6.500 10-6.500S22 12 22 12s-4 6.500-10 6.500S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2.600" /><circle cx="12" cy="12" r="3" fill="currentColor" /></svg></button>
	<button class="salta" aria-label="Saltar" {...boton('saltar')}><svg viewBox="0 0 24 24"><path d="M4 15l8-9 8 9M4 21h16" fill="none" stroke="currentColor" stroke-width="3" /></svg></button>
	<button class="barre" aria-label="Barrerse" {...boton('agachar')}><svg viewBox="0 0 24 24"><path d="M4 8l8 9 8-9M4 21h16" fill="none" stroke="currentColor" stroke-width="3" /></svg></button>
	<button class="recarga" aria-label="Recargar" {...toca(() => (d.recargar = true))}><b class={{ pocas: h.balas <= h.cargador * 0.2 }}>{h.balas}</b><small>{h.recarga ? 'cargando' : 'recargar'}</small></button>
	<div class="armas">{#each h.armas as a, i (a)}<button class={{ puesta: i === h.arma }} aria-label={a} {...toca(() => (d.arma = i))}><Arma n={a} alto={15} /></button>{/each}</div>
	<button class="pausa" aria-label="Pausa" {...toca(() => j.pausar())}>II</button>
	<button class="baila" aria-label="Bailar" {...toca(() => (d.bailar = true))}>Bailar</button>
	{#if h.granadas}<button class="bomba" aria-label="Tirar granada" {...toca(() => (d.lanzar = true))}><Arma n="granada" alto={20} /><small>{h.granadas}</small></button>{/if}
	{#if j.red}<button class="habla" aria-label="Decir algo" {...toca(() => (j.verFrases = !j.verFrases))}>Decir</button>{/if}
</div>

<style>
	.zona { position: fixed; inset: 0; touch-action: none; }
	button { position: absolute; border-radius: 50%; border: 2.5px solid #fff4dec0; background: #1a162270; color: var(--crema); display: grid; place-items: center; padding: 0; touch-action: none; }
	button:active { background: #fff4de66; }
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
	.pausa { left: var(--orilla); top: calc(var(--arriba) + 44px); width: 44px; height: 44px; border-radius: 10px; font: 400 16px var(--letrero); }
	.habla { right: var(--orillad); top: 27%; width: auto; padding: 0 12px; height: 44px; border-radius: 10px; font-size: 15px; font-weight: 700; }
	.baila { left: calc(var(--orilla) + 52px); top: calc(var(--arriba) + 44px); width: auto; padding: 0 12px; height: 44px; border-radius: 10px; font-size: 15px; font-weight: 700; }
	@media (max-aspect-ratio: 1/1) { .recarga { right: calc(var(--orillad) + 134px); width: 52px; height: 52px; } .quieta { left: var(--orilla); margin: 0; } .quieta { width: 98px; height: 98px; } .quieta i { left: 25px; top: 25px; } }
</style>
