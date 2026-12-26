<script lang="ts">
	// Tu división, la tabla y el botón de buscar rival.
	import type { Juego } from '../juego/juego.svelte';
	import { CIMA, CIMA_CABEN, CIMA_CON, COLAS, COLOCACION, LIGAS, nombreHorario, nombreRango, nombreTemporada, type ColaDe } from '../nucleo/ligas';
	import Placa from './Placa.svelte';
	let { j, cierra, cuenta }: { j: Juego; cierra: () => void; cuenta: () => void } = $props();
	const p = $derived(j.perfil), l = $derived(p.ligas), mia = $derived<ColaDe>(j.aparato === 'tactil' ? 'dedos' : 'mouse');
	let otra = $state<ColaDe | null>(null);
	const cola = $derived(otra ?? mia), q = $derived(l?.[cola]);
	const espera = (m: number) => (m < 60 ? `${m} min` : m < 1440 ? `${Math.ceil(m / 60)} h` : 'un día');
	$effect(() => { if (p.cuenta) void p.verLigas(); });
</script>

<section aria-label="Ligas">
	<div class="caja">
		<header class="hojas" role="tablist">{#each Object.entries(COLAS) as [k, t]}<button role="tab" aria-selected={cola === k} onclick={() => (otra = k as ColaDe)}>{t}</button>{/each}</header>
		<div class="dentro">
			{#if !p.cuenta}
				<div class="yo"><Placa r={{ falta: 5, liga: 0, parte: 0, puntos: 0, cima: false }} lado={72} /><div><strong>4 contra 4, sin bots</strong><span>Solo contra personas de tu nivel.</span></div></div>
				<p>Para jugar por tu liga hace falta una cuenta, y no pide correo.</p>
				<button class="boton" onclick={cuenta}>Crear cuenta</button>
			{:else if q && l}
				<div class="yo"><Placa r={q.rango} lado={72} /><div>
					<strong>{nombreRango(q.rango)}</strong>
					{#if q.rango.falta}<div class="pasos" aria-hidden="true">{#each Array.from({ length: COLOCACION }, (_, i) => i) as i}<i class={{ ya: i < COLOCACION - q.rango.falta }}></i>{/each}</div><span>{q.rango.falta === 1 ? 'Te falta una partida' : `Te faltan ${q.rango.falta} partidas`} para entrar a una liga</span>
					{:else}<div class="barra"><i style:width="{q.rango.puntos}%"></i></div><span>{q.rango.puntos} de 100 puntos</span>{/if}
				</div></div>
				{#if l.castigo > 0}<p class="alerta">Te fuiste de una partida. Puedes buscar otra en {espera(l.castigo)}.</p>
				{:else if l.horario && !l.abierta}<p class="alerta">Ahora están cerradas. Abren {nombreHorario(l.horario)}.</p>
				{:else if cola === mia}<button id="buscar" class="boton" onclick={() => { cierra(); j.entrarEnLinea({ liga: cola }); }}>Buscar rivales</button>
				{:else}<p>{cola === 'dedos' ? 'Esta se juega con los dedos. Entra desde tu celular.' : 'Esta se juega con mouse o control. Entra desde tu computadora.'}</p>{/if}
				{#if l.horario && l.abierta}<p>Abiertas {nombreHorario(l.horario)}.</p>{/if}
				<p>Si te vas a mitad de partida, pierdes y esperas para buscar otra.</p>
				<h3>{nombreTemporada(l.temporada)}</h3>
				<p>{q.jugadas === 1 ? 'Una partida' : `${q.jugadas} partidas`}, {q.ganadas === 1 ? 'una ganada' : `${q.ganadas} ganadas`}.{#if l.temporada}{' '}Termina el {new Date(l.hasta).toLocaleDateString(document.documentElement.lang === 'en' ? 'en' : 'es-PA', { day: 'numeric', month: 'long' })}.{/if}</p>
				{#if q.mejores.length}<h3>Los mejores</h3><ol class="tabla">{#each q.mejores as m, i}<li class={{ mio: m.yo }}><b>{i + 1}</b><Placa r={m.rango} lado={24} /><span translate="no">{m.nombre}</span><small>{nombreRango(m.rango)} · {m.rango.puntos}</small></li>{/each}</ol>{/if}
			{:else}<p>{p.error || 'Buscando tu liga'}</p>{/if}
			<h3>De abajo hacia arriba</h3>
			<ul class="escalera">{#each LIGAS as n, i}<li><Placa r={{ falta: 0, liga: i, parte: 2, puntos: 0, cima: false }} lado={32} /><span>{n}</span></li>{/each}<li class={{ falta: (q?.clasificados ?? 0) < CIMA_CON }}><Placa r={{ falta: 0, liga: 4, parte: 2, puntos: 0, cima: true }} lado={32} /><span>{CIMA}</span></li></ul>
			<p>{CIMA} es para los {CIMA_CABEN} mejores y se abre cuando haya {CIMA_CON} clasificados.{#if q}{' '}Van {q.clasificados}.{/if}</p>
		</div>
		<footer><button class="boton otro" onclick={cierra}>Listo</button></footer>
	</div>
</section>

<style>
	section { position: fixed; inset: 0; z-index: 5; display: grid; grid-template-columns: minmax(0, 1fr); place-items: center; background: #1a1622b8; padding: 12px; }
	.caja { width: min(460px, 100%); max-height: 100%; background: var(--tinta); border: 3px solid var(--amarillo); border-radius: 16px; padding: 12px 16px 14px; display: grid; grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr); gap: 12px; }
	.hojas { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px; }
	.hojas button { border: 0; border-bottom: 4px solid transparent; background: none; min-height: 44px; font-size: 18px; font-weight: 700; color: var(--crema); padding: 0; } .hojas button[aria-selected='true'] { color: var(--amarillo); border-color: var(--amarillo); }
	.dentro { overflow-y: auto; touch-action: pan-y; display: grid; grid-template-columns: minmax(0, 1fr); grid-auto-rows: max-content; align-content: start; gap: 10px; }
	h3 { margin: 6px 0 0; font-size: 18px; color: var(--turquesa); } p { margin: 0; font-size: 16px; line-height: 1.35; } ul, ol { list-style: none; margin: 0; padding: 0; }
	.yo { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 16px; align-items: center; } .yo > div { display: grid; gap: 7px; } .yo strong { font: 400 25px/1.05 var(--letrero); color: var(--amarillo); } .yo span { font-size: 16px; font-variant-numeric: tabular-nums; }
	.barra { height: 14px; border-radius: 7px; background: #3a3148; overflow: hidden; } .barra i { display: block; height: 100%; background: var(--turquesa); }
	.pasos { display: flex; gap: 6px; } .pasos i { width: 22px; height: 14px; border-radius: 4px; background: #57496b; } .pasos .ya { background: var(--turquesa); }
	.boton { font-size: 20px; } .otro { justify-self: end; font-size: 18px; padding: 12px 20px 10px; } footer { display: grid; }
	.tabla { display: grid; gap: 4px; } .tabla li { display: grid; grid-template-columns: 26px auto minmax(0, 1fr) auto; gap: 10px; align-items: center; background: #2b2438; border-radius: 8px; padding: 4px 10px 4px 6px; font-size: 16px; } .tabla b { text-align: right; color: var(--amarillo); font-variant-numeric: tabular-nums; } .tabla span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .tabla small { font-size: 15px; font-variant-numeric: tabular-nums; }
	.mio { outline: 2px solid var(--amarillo); outline-offset: -2px; }
	.escalera { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 4px; } .escalera li { display: grid; justify-items: center; gap: 4px; font-size: 13px; } .falta { opacity: .5; }
	.alerta { color: #ffb3a8; }
	@media (max-width: 380px) { .escalera { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px 4px; } .escalera li { font-size: 15px; } }
</style>
