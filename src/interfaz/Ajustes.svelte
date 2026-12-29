<script lang="ts">
	import type { Juego } from '../juego/juego.svelte';
	let { j, cierra }: { j: Juego; cierra: () => void } = $props();
	const a = $derived(j.ajustes);
	const barras = [
		['sensibilidad', 'Rapidez de la mirada', 0.1, 4, 0.05], ['apuntando', 'Rapidez al apuntar', 0.2, 1.5, 0.05], ['tactil', 'Rapidez con el dedo', 0.2, 3, 0.05],
		['campo', 'Campo de visión', 70, 120, 1], ['volumen', 'Efectos', 0, 1, 0.05], ['musica', 'Música', 0, 1, 0.05]
	] as const;
	const cambios = [['invertir', 'Invertir arriba y abajo'], ['solo', 'En el celular, disparar solo al apuntar y quitar el botón'], ['calma', 'Menos sacudidas y destellos'], ['verNumeros', 'Ver el daño de cada tiro']] as const;
	const listas = [['calidad', 'Calidad', [['auto', 'Sola'], ['alta', 'Alta'], ['media', 'Media'], ['baja', 'Baja']]], ['enemigo', 'Color de los enemigos', [['rojo', 'Rojo'], ['amarillo', 'Amarillo'], ['celeste', 'Celeste']]]] as const;
	const habla = document.documentElement.lang;
	/** Cambiar de idioma vuelve a abrir la página, por eso solo se puede desde el menú. */
	const lengua = (v: 'es' | 'en') => { if (v === habla) return; j.ajustes.idioma = v; j.aplicar(); location.reload(); };
	const pon = (k: 'calidad' | 'enemigo', v: string) => Object.assign(j.ajustes, { [k]: v });
</script>

<section aria-label="Ajustes">
	<div class="caja">
		<h2>Ajustes</h2>
		{#each barras as [k, n, min, max, step]}
			<label for={k}><span>{n}</span><output>{k === 'campo' ? Math.round(a[k]) + '°' : k === 'volumen' || k === 'musica' ? Math.round(a[k] * 100) + ' %' : a[k].toFixed(2)}</output>
				<input id={k} type="range" {min} {max} {step} bind:value={j.ajustes[k]} oninput={() => j.aplicar()} /></label>
		{/each}
		{#each listas as [k, n, l]}
			<div class="lista"><span>{n}</span><div role="radiogroup" aria-label={n}>{#each l as [v, t]}<button role="radio" aria-checked={a[k] === v} onclick={() => { pon(k, v); j.aplicar(); }}>{t}</button>{/each}</div></div>
		{/each}
		{#if j.pantalla === 'menu'}<div class="lista"><span>Idioma</span><div role="radiogroup" aria-label="Idioma">{#each [['es', 'Español'], ['en', 'English']] as const as [v, t]}<button role="radio" aria-checked={habla === v} translate="no" onclick={() => lengua(v)}>{t}</button>{/each}</div></div>{/if}
		{#each cambios as [k, n]}<label class="marca" for={k}><input id={k} type="checkbox" bind:checked={j.ajustes[k]} onchange={() => j.aplicar()} /><span>{n}</span></label>{/each}
		<p>Abrió en {(j.medida.listo / 1000).toFixed(2)} s{#if j.medida.fps} · {j.medida.fps} cuadros por segundo · dibuja al {Math.round(j.medida.escala * 100)} %{/if}{#if j.robados} · {j.robados} toques cortados{/if}</p>
		<p><a href="https://ninidev20.dev/privacidad" target="_blank">Contamos cuánta gente juega, sin saber quién eres</a></p>
		<button class="boton" onclick={cierra}>Listo</button>
	</div>
</section>

<style>
	section { position: fixed; inset: 0; z-index: 5; display: grid; place-items: center; background: #1a1622b8; padding: 12px; }
	.caja { width: min(480px, 100%); max-height: 100%; overflow-y: auto; touch-action: pan-y; background: var(--tinta); border: 3px solid var(--amarillo); border-radius: 16px; padding: 18px 20px 22px; display: grid; gap: 12px; }
	h2 { margin: 0; font: 400 26px/1 var(--letrero); color: var(--amarillo); }
	label { display: grid; grid-template-columns: 1fr auto; column-gap: 10px; }
	output { color: var(--amarillo); font-variant-numeric: tabular-nums; }
	input[type='range'] { grid-column: 1 / 3; width: 100%; height: 30px; margin: 0; accent-color: var(--turquesa); touch-action: pan-x; }
	.marca { grid-template-columns: 26px 1fr; align-items: center; min-height: 40px; }
	.marca input { width: 24px; height: 24px; margin: 0; accent-color: var(--turquesa); }
	.lista { display: grid; gap: 6px; }
	.lista div { display: flex; border-radius: 9px; overflow: hidden; }
	.lista button { flex: 1; min-height: 42px; border: 0; background: #3a3148; font-weight: 700; padding: 0 6px; }
	.lista button[aria-checked='true'] { background: var(--turquesa); color: var(--tinta); }
	p { margin: 0; color: #c9bccf; font-size: 15px; font-variant-numeric: tabular-nums; }
</style>
