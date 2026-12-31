<script lang="ts">
	import { MODOS, type Modo } from '../nucleo/reglas';
	import { ARMAS } from '../nucleo/datos';
	import type { Juego } from '../juego/juego.svelte';
	import Arma from './Arma.svelte';
	import Bandeja from './Bandeja.svelte';
	import Mapita from './Mapita.svelte';
	import Salidas from './Salidas.svelte';
	import Tabla from './Tabla.svelte';
	let { j }: { j: Juego } = $props();
	const h = $derived(j.hud);
	const reloj = $derived(`${Math.floor(h.queda / 60)}:${String(h.queda % 60).padStart(2, '0')}`);
	const viva = $derived(j.golpes[j.golpes.length - 1]);
	const tacto = $derived(j.aparato === 'tactil');
	const NAVE = { pickup: 'Pickup', tanque: 'Tanque', heli: 'Helicóptero', avion: 'Avioneta' };
	const z = $derived(h.zonas[h.enZona]);
	const vuela = $derived(h.carro?.clase === 'heli' || h.carro?.clase === 'avion');
</script>

{#snippet viendo()}{#if h.viendo}<div class="viendo"><span>Viendo a <b>{h.viendo}</b></span>{#if !tacto}<span><kbd>{j.aparato === 'control' ? 'Gatillo' : 'Clic'}</kbd> ver a otro</span>{#if h.grupo && !j.red?.privada}<span><kbd>{j.aparato === 'control' ? 'X' : 'F'}</kbd> otra partida</span>{/if}{/if}</div>{/if}{/snippet}

{#snippet tomando()}
	{#if z}<div class="toma"><b>{z.de === 'nos' && z.va >= 1 ? `${z.nombre}: cuidándolo` : z.va < 0 && z.de === 'ellos' ? `Quitándoles ${z.nombre}` : `Tomando ${z.nombre}`}</b><div class={{ mia: z.va > 0 }}><i style:transform="scaleX({Math.abs(z.va)})"></i></div></div>{/if}
{/snippet}

<div class={['hud', { tacto, lupa: h.lupa, conmapa: j.mapita, royale: h.grupo }]}>
	{#if h.lupa}<div class="vidrio"><i></i></div>{/if}
	{#if h.vida < 45 && !h.muerto}<div class="peligro" style:opacity={(45 - h.vida) / 45}></div>{/if}
	{#each j.heridas as q (q.k)}<div class="herida" style:transform="rotate({q.giro}rad)"><i></i></div>{/each}

	<div class="arriba">
		<div class="marcador">{#if h.horda}<b>{h.nuestros ? `Oleada ${h.nuestros}` : 'Prepárate'}</b>{#if h.ellos}<span><strong>{h.ellos}</strong> quedan</span>{:else if h.descanso}<span><span class="largo">Vienen en</span> <strong>{h.descanso}</strong></span>{/if}{:else if h.grupo}<span><strong>{h.vivos}</strong> {h.grupo > 1 ? 'parejas' : 'en pie'}</span><span class="meta">{h.bajas} {h.bajas === 1 ? 'baja' : 'bajas'}</span>{:else if h.equipos}<span class="nos" aria-label="Nosotros">{h.nuestros}</span><span class="meta">a {h.meta}</span><span class="ellos" aria-label="Ellos">{h.ellos}</span>{:else}<b class={{ gana: h.puesto === 1 }}>{h.puesto}.º</b><span><strong>{h.bajas}</strong> / {h.meta}</span>{/if}{#if !h.horda}<time class={{ poco: h.grupo ? h.cierra : h.queda <= 30 }}>{#if h.grupo}<Arma n="aguacero" alto={13} />{/if}{reloj}</time>{/if}</div>
		{#if h.zonas.length}<div class="zonas" aria-label="Zonas">{#each h.zonas as z, i (i)}<div class={[z.de, { aqui: i === h.enZona }]}><i style:transform="scaleX({Math.abs(z.va)})" class={{ mia: z.va > 0 }}></i><span>{z.nombre}</span></div>{/each}</div>{/if}
		{#if h.jefe}<div class="jefe"><span>Don Lunes</span><div><i style:transform="scaleX({h.jefe})"></i></div></div>{/if}
	</div>
	{#if j.mapita}<div class={['mapa', { baja: h.zonas.length }]}><Mapita {j} /></div>{/if}
	{#if h.horda && !tacto && !h.muerto && !j.verTabla}<Bandeja {j} />{/if}
	{#if h.mojado}<div class="mojado"></div>{/if}
	{#if j.pistas && j.pantalla === 'jugando' && !j.estreno && !h.muerto && !h.carro && !(h.horda && h.nuestros) && !(h.grupo && (h.mojado || j.avisos.length))}<div class={['lema', { horda: h.horda, baja: h.zonas.length }]}><b>{MODOS[h.modo as Modo].nombre}</b> <span>{h.lema}</span></div>{/if}
	{#each j.marcas as m (m.k)}<div class={['marca', m.tipo, { mio: m.mio, borde: m.borde, libre: m.libre }]} style:left="{m.x}%" style:top="{m.y}%">{#if m.tipo === 'aliado'}{m.texto}{:else}<i></i><span>{m.texto} <small>{m.lejos} m</small></span>{/if}</div>{/each}
	<ul class="avisos" aria-live="polite">{#each j.avisos as q (q.k)}<li class={{ bueno: q.bueno }}>{q.texto}</li>{/each}</ul>
	<ul class="feed">
		{#each j.feed as f (f.k)}<li class={{ mio: f.mio, mia: f.mia }}>{#if f.de !== f.a}<span>{f.de}</span>{/if}<Arma n={f.arma} alto={12} />{#if f.cabeza}<em>cabeza</em>{/if}<span>{f.a}</span></li>{/each}
	</ul>

	{#if h.enZona >= 0 && !h.muerto}{@render tomando()}{/if}
	{#if h.fija && !h.muerto}<div class={['fija', { ya: h.fija >= 1 }]} style:left="{h.fijaX}%" style:top="{h.fijaY}%" style:--f={h.fija}><i></i><i></i><i></i><i></i></div>{/if}
	{#if h.sigue}<div class="alerta">¡Te sigue un cohete!</div>{:else if h.mojado && !h.cae}<div class="alerta">¡Te mojas! Corre al círculo</div>{:else if h.cae}<div class="alerta calma">Mantén {#if tacto}saltar{:else}<kbd>{j.aparato === 'control' ? 'A' : 'Espacio'}</kbd>{/if} y abres el paraguas</div>{/if}

	{#if h.carro?.artilla && !h.muerto}
		<div class={['punta', { listo: h.carro.carga >= 1, cerca: Math.hypot(h.carro.x - 50, h.carro.y - 50) < 2.5 }]} style:left="{h.carro.x}%" style:top="{h.carro.y}%"></div>
		<div class="cruz tiro"><u></u></div>
		{#if h.carro.carga < 1}<div class="recarga"><i style:transform="scaleX({h.carro.carga})"></i></div>{/if}
	{:else if h.carro?.maneja}{:else if !h.muerto && !h.baile}
		{#if !h.lupa && !(h.mira > 0.5 && !['metralleta', 'rifle', 'pistola', 'escopeta'].includes(h.armas[h.arma]) && !tacto) && h.carga !== 'bola'}
			<div class={['cruz', { sobre: h.objetivo }]} style:--a="{Math.max(3, h.cruz)}px" style:opacity={h.mira > 0.6 && h.armas[h.arma] !== 'bazuca' ? 0.2 : 1}>
				{#if h.armas[h.arma] === 'bazuca'}<s></s>{:else}<i></i><i></i><i></i><i></i>{/if}<u></u>
			</div>
		{/if}
		{#if h.objetivo}<div class="nombre">{h.objetivo}</div>{/if}
		{#if h.recarga}<div class="recarga"><i style:transform="scaleX({h.recarga})"></i></div>{/if}
	{/if}
	{#key viva?.k}{#if viva}<div class={['toque', { cabeza: viva.cabeza, mata: viva.mata }]}><i></i><i></i><i></i><i></i></div>{/if}{/key}
	{#each j.numeros as n (n.k)}<div class={['numero', { cabeza: n.cabeza }]} style:left="{n.x}%" style:top="{n.y}%">{n.n}</div>{/each}
	{#key j.cartel?.k}{#if j.cartel}<div class={['cartel', { horda: h.horda, cede: h.cartas.length || j.poniendo }]}>{#if j.cartel.titulo}<b>{j.cartel.titulo}</b>{/if}<span>{j.cartel.sub}</span></div>{/if}{/key}

	{#if h.compra && !tacto}<div class={['oferta', { no: h.compra.no }]}><b>{h.compra.nombre}</b><span>{#if h.compra.no}{h.compra.no}{:else}<kbd>{j.aparato === 'control' ? 'X' : 'F'}</kbd> comprar por {h.compra.precio}{/if}</span>{#if h.compra.que}<small>{h.compra.que}</small>{/if}</div>{/if}
	{#if h.cambia && !tacto}<div class="oferta"><b>{h.cambia}</b><span><kbd>{j.aparato === 'control' ? 'X' : 'F'}</kbd> cambiar por tu {ARMAS[h.armas[h.arma]].nombre.toLowerCase()}</span></div>{:else if h.sube && !tacto}<div class="oferta"><b>{h.sube}</b><span><kbd>{j.aparato === 'control' ? 'X' : 'F'}</kbd> súbete</span></div>{/if}
	{#if h.carro?.libre}<div class="oferta"><b>Nadie maneja</b><span>{#if tacto}Toca saltar{:else}<kbd>{j.aparato === 'control' ? 'A' : 'Espacio'}</kbd>{/if} y pásate al timón</span></div>{/if}
	{#if h.muerto && h.horda}
		<div class={['caido fuera', { tapado: j.verTabla }]}><b>Quedaste fuera</b><span>Vuelves cuando tu equipo acabe la oleada</span></div>
		{@render viendo()}
	{:else if h.tumbado}
		<div class="caido"><b>Te tumbaron</b><span>{h.sola ? 'Aguanta: te levantas solo esta vez' : `Pide ayuda: te quedan ${h.tumbado} s`}</span><div class="alza"><i style:transform="scaleX({h.ayuda})"></i></div></div>
	{:else if h.muerto && h.grupo}
		<div class={["caido fuera", { tapado: j.verTabla }]}><b>{h.lugar ? `Quedaste de ${h.lugar}.º` : 'Quedaste fuera'}</b><span>{#if h.verdugo}<Arma n={h.con} alto={16} /> {h.verdugo}{:else}{h.con === 'aguacero' ? 'Te agarró el aguacero' : h.con === 'agua' ? 'Al agua, pato' : 'Esa fue tuya'}{/if}</span></div>
		{@render viendo()}
	{:else if h.muerto}
		<div class="caido"><b>{h.verdugo ? `Te eliminó ${h.verdugo}` : h.con === 'agua' ? 'Al agua, pato' : 'Esa fue tuya'}</b><span>{#if h.verdugo && h.con !== 'agua'}<Arma n={h.con} alto={16} />{/if} Vuelves en {h.vuelve.toFixed(1)}</span>
			{#if h.zonas.length && !tacto}<div class={['sitio', { oculto: j.verTabla }]}><Salidas {j} /></div>{/if}
		</div>
	{:else if h.baile}
		<div class="caido baila"><b>{h.celebra ? 'Celebrando' : 'Bailando'}</b><span>Muévete para seguir</span></div>
	{/if}

	<div class={['vida', { baja: h.vida < 35, ido: h.muerto && (h.grupo || h.horda) }]}><strong>{h.vida}</strong><section>{#if h.grupo}<div class="escudo" aria-label="Escudo"><i style:transform="scaleX({h.escudo / 100})"></i></div>{/if}<div><i style:transform="scaleX({h.vida / h.vidaMax})"></i></div></section></div>
	{#if h.horda}<div class="puntos"><strong>{h.puntos}</strong> puntos</div>{/if}
	{#if h.carro}
		<div class={['tablero', { alado: j.mapita, abajo: h.zonas.length, mal: h.carro.vida < 0.35, solo: h.carro.maneja || h.carro.artilla }]}>
			{#if h.carro.maneja}<strong>{h.carro.v}<small> km/h</small></strong>{#if vuela}<strong class="altura">{h.carro.alto}<small> m</small></strong>{/if}{/if}
			<div class="chapa"><span>{NAVE[h.carro.clase]}</span><div><i style:transform="scaleX({h.carro.vida})"></i></div></div>
			{#if h.carro.maneja && h.carro.clase === 'pickup'}<div class="chapa turbo"><span>Turbo</span><div><i style:transform="scaleX({h.carro.turbo})"></i></div></div>{/if}
		</div>
	{/if}
	{#if !(h.muerto && (h.grupo || h.horda)) && (!h.carro || (!h.carro.maneja && !h.carro.artilla))}<div class="armas">
		<div class={['balas', { pocas: h.balas <= h.cargador * 0.2 }]}>{#if h.granadas && !tacto}<span class="bombas"><kbd>G</kbd> <Arma n="granada" alto={18} /> {h.granadas}</span>{/if}<strong>{h.balas}</strong><span>/ {h.cargador}</span></div>
		<ol>{#each h.armas as a, i (a)}<li class={{ puesta: i === h.arma }}>{#if !tacto}<small>{i + 1}</small>{/if}<Arma n={a} alto={15} />{#if i === h.arma && !tacto}<span>{ARMAS[a].nombre}{h.mejorada ? ` nivel ${h.mejorada}` : ''}</span>{/if}</li>{/each}</ol>
	</div>{/if}
	{#if j.pistas && !tacto && !h.muerto}
		<div class={['pistas', { horda: h.horda }]}>{#if h.carro}{#if h.carro.maneja && vuela}{#if j.aparato === 'control'}<span>Va hacia donde miras</span>{#if h.carro.clase === 'heli'}<span>A sube, B baja</span>{/if}<span>Gatillo derecho dispara</span><span>X se tira</span>{:else}<span>Va hacia donde miras</span>{#if h.carro.clase === 'heli'}<span><kbd>Espacio</kbd> sube</span><span><kbd>C</kbd> baja</span>{:else}<span><kbd>W</kbd> más motor</span><span><kbd>S</kbd> menos</span>{/if}<span><kbd>Clic</kbd> dispara</span><span><kbd>F</kbd> se tira</span>{/if}{:else if h.carro.maneja}{#if j.aparato === 'control'}<span>{h.carro.tanque ? 'Gatillo derecho dispara' : 'Gatillo derecho mete turbo'}</span><span>A frena de mano</span><span>X se baja</span>{:else}<span><kbd>WASD</kbd> maneja</span>{#if h.carro.tanque}<span><kbd>Clic</kbd> dispara el cañón</span>{:else}<span><kbd>Mayús</kbd> turbo</span><span><kbd>Espacio</kbd> freno de mano</span>{/if}<span><kbd>T</kbd> bocina</span><span><kbd>F</kbd> se baja</span>{/if}{:else}<span><kbd>{j.aparato === 'control' ? 'X' : 'F'}</kbd> se baja</span>{/if}{:else if j.aparato === 'control'}<span>Gatillo derecho dispara</span><span>Gatillo izquierdo apunta</span><span>B se barre</span><span>Y cambia de arma</span><span>LB tira granada</span>{:else}<span><kbd>WASD</kbd> corre</span><span><kbd>Mayús</kbd> se barre</span><span><kbd>Clic der.</kbd> apunta</span><span><kbd>1 2 3</kbd> cambia de arma</span><span><kbd>G</kbd> tira granada</span><span><kbd>T</kbd> baila</span><span><kbd>X</kbd> pinta la pared</span>{#if j.red}<span><kbd>V</kbd> dice algo</span>{/if}{/if}</div>
	{/if}
	{#if j.red}
		{#if j.red.estado === 'volviendo'}<div class="red">Se cayó la red. Volviendo a tu partida…</div>{:else if j.red.espera > 250 && j.red.espera > j.red.ping + 100}<div class="red">Controles sin confirmar: {j.red.espera} ms</div>{:else if j.red.ping > 220}<div class="red">Red lenta: {j.red.ping} ms</div>{/if}
	{/if}
	{#if tacto && j.robados >= 3}<div class="red">Esta app te suelta los dedos. En Chrome funciona mejor.</div>{/if}
	{#if j.verTabla}<div class={['tabla', { ancha: j.filas.length > 12 }]}><Tabla filas={j.filas} /></div>{/if}
</div>

<style>
	.hud { position: fixed; inset: 0; pointer-events: none; overflow: hidden; text-shadow: 0 2px 0 #1a1622, 0 0 6px #1a162288; }
	.hud :global(svg) { filter: drop-shadow(0 2px 0 #1a1622); }
	.arriba { position: absolute; top: var(--arriba); left: 0; right: 0; display: grid; justify-items: center; }
	.marcador { display: flex; align-items: center; gap: 14px; background: #1a1622b8; border-radius: 10px; padding: 4px 14px 5px; font-size: 19px; font-variant-numeric: tabular-nums; text-shadow: none; }
	.marcador b { font: 400 21px/1 var(--letrero); color: var(--crema); } .marcador b.gana { color: var(--amarillo); }
	.marcador strong { font-size: 23px; } .marcador time.poco { color: #ff8f7a; }
	.marcador .nos { font: 400 23px/1 var(--letrero); color: #6fb0ff; } .marcador .ellos { font: 400 23px/1 var(--letrero); color: #ff7a66; } .marcador .meta { font-size: 15px; color: #c9bccf; }
	.zonas { display: flex; gap: 4px; margin-top: 5px; text-shadow: none; }
	.zonas div { position: relative; width: min(78px, calc((100vw - var(--orilla) - var(--orillad) - 16px) / 5)); height: 24px; border-radius: 6px; background: #1a1622b8; overflow: hidden; display: grid; place-items: center; font-size: 13px; font-weight: 700; border: 2px solid #1a1622; }
	.zonas i { position: absolute; inset: 0; background: #d8432eb0; transform-origin: right; } .zonas i.mia { background: #2f74dcb0; transform-origin: left; }
	.zonas span { position: relative; } .zonas .nos { border-color: #6fb0ff; } .zonas .ellos { border-color: #ff7a66; } .zonas .aqui { box-shadow: 0 0 0 2px var(--amarillo); }
	@media (max-width: 420px) { .zonas div { font-size: 12px; font-stretch: condensed; } }
	.toma { position: absolute; left: 0; right: 0; bottom: calc(var(--abajo) + 84px); display: grid; justify-items: center; gap: 5px; font-size: 18px; }
	.toma div { width: 190px; height: 11px; border-radius: 5px; background: #1a1622c0; border: 2px solid #1a1622; overflow: hidden; } .toma i { display: block; height: 100%; background: #ff5a44; transform-origin: left; } .toma .mia i { background: #4f9bff; }
	.tacto .toma { bottom: auto; top: calc(var(--arriba) + 128px); }
	.fija { position: absolute; color: #fff4de; } .fija.ya { color: #ff5a44; }
	.fija i { position: absolute; width: 13px; height: 13px; margin: -6.5px; border: solid currentColor; border-width: 3px 0 0 3px; --d: calc(-38px + var(--f) * 18px); transform: rotate(0deg) translate(var(--d), var(--d)); }
	.fija i:nth-child(2) { transform: rotate(90deg) translate(var(--d), var(--d)); } .fija i:nth-child(3) { transform: rotate(180deg) translate(var(--d), var(--d)); } .fija i:nth-child(4) { transform: rotate(270deg) translate(var(--d), var(--d)); }
	.alerta { position: absolute; left: 0; right: 0; top: 33%; text-align: center; font: 400 22px/1.1 var(--letrero); color: #ff7a66; } .alerta.calma { font: 700 18px/1.3 var(--texto); color: var(--crema); }
	.sitio { pointer-events: auto; } .oculto { visibility: hidden; }
	.altura { margin-left: 10px; }
	.marca.zona i { background: #ff5a44; } .marca.zona.mio i { background: #4f9bff; } .marca.zona.libre i { background: #e9e4d8; } .marca.zona { font-size: 14px; }
	.lema.baja { top: calc(var(--arriba) + 80px); }
	.lema b { display: block; font: 400 clamp(20px, 5.4vw, 30px)/1.1 var(--letrero); color: var(--amarillo); -webkit-text-stroke: 6px var(--tinta); paint-order: stroke fill; }
	.lema { position: absolute; left: 0; right: 0; top: calc(var(--arriba) + 50px); text-align: center; font-size: 18px; padding: 0 var(--orilla); }
	.marca { position: absolute; transform: translate(-50%, -100%); display: grid; justify-items: center; font-size: 15px; white-space: nowrap; } .marca.aliado { color: #9cc8ff; font-size: 14px; opacity: .85; }
	.marca i { width: 17px; height: 17px; transform: rotate(45deg); background: #ff5a44; border: 3px solid #1a1622; } .marca.mio i { background: #4f9bff; } .marca.bola i { border-radius: 50%; background: var(--amarillo); } .marca.base i { background: #4f9bff; border-radius: 4px; } .marca.borde { transform: translate(-50%, -50%); } .marca.borde span { display: none; }
	.marca small { font-size: 13px; opacity: .85; }
	.avisos { position: absolute; left: 0; right: 0; top: calc(var(--arriba) + 78px); margin: 0; padding: 0; list-style: none; display: grid; justify-items: center; gap: 4px; font-size: 18px; }
	.avisos li { background: #a8221ce0; border-radius: 8px; padding: 3px 14px 5px; text-shadow: none; animation: entra .16s ease-out; } .avisos .bueno { background: #1f5fc0e0; }
	.bombas { display: flex; align-items: center; gap: 5px; margin-right: 8px; }
	.feed { position: absolute; top: calc(var(--arriba) + 2px); right: var(--orillad); margin: 0; padding: 0; list-style: none; display: grid; gap: 4px; justify-items: end; font-size: 16px; }
	.feed li { display: flex; align-items: center; gap: 8px; background: #1a162299; border-radius: 6px; padding: 2px 9px 3px; text-shadow: none; animation: entra .16s ease-out; max-width: 60vw; white-space: nowrap; }
	.feed li > * { flex: none; margin-left: 0; } .feed li :global(* + *) { margin-left: 2px; }
	.feed em { font-style: normal; font-size: 13px; color: var(--amarillo); }
	.feed .mio { background: var(--amarillo); color: var(--tinta); } .feed .mio em { color: #8f2018; } .feed .mio :global(svg) { filter: none; }
	.feed .mia { background: #a8221c; }
	.cruz { position: absolute; left: 50%; top: 50%; color: #fff; }
	.cruz i { position: absolute; width: 9px; height: 2.5px; margin: -1.25px 0 0 -4.5px; background: currentColor; box-shadow: 0 0 0 1px #1a1622a0; }
	.cruz i:nth-child(1) { transform: translateX(calc(var(--a) + 6px)); } .cruz i:nth-child(2) { transform: translateX(calc(-1 * var(--a) - 6px)); }
	.cruz i:nth-child(3) { transform: translateY(calc(var(--a) + 6px)) rotate(90deg); } .cruz i:nth-child(4) { transform: translateY(calc(-1 * var(--a) - 6px)) rotate(90deg); }
	.cruz u { position: absolute; width: 3px; height: 3px; margin: -1.5px; background: currentColor; box-shadow: 0 0 0 1px #1a1622a0; }
	.cruz s { position: absolute; width: 34px; height: 34px; margin: -17px; border: 2.5px solid currentColor; border-radius: 50%; box-shadow: 0 0 0 1px #1a162280, inset 0 0 0 1px #1a162280; }
	.cruz.sobre { color: #ff5a44; }
	.nombre { position: absolute; left: 0; right: 0; top: calc(50% + 44px); text-align: center; font-size: 17px; color: #ffb3a6; }
	.recarga { position: absolute; left: calc(50% - 40px); top: calc(50% + 32px); width: 80px; height: 6px; background: #1a1622aa; border-radius: 3px; overflow: hidden; }
	.recarga i { display: block; height: 100%; background: var(--amarillo); transform-origin: left; }
	.toque { position: absolute; left: 50%; top: 50%; color: #fff; animation: toque .22s ease-out forwards; }
	.toque i { position: absolute; width: 11px; height: 3px; margin: -1.5px -5.5px; background: currentColor; box-shadow: 0 0 0 1px #1a162290; }
	.toque i:nth-child(1) { transform: rotate(45deg) translateX(14px); } .toque i:nth-child(2) { transform: rotate(135deg) translateX(14px); } .toque i:nth-child(3) { transform: rotate(225deg) translateX(14px); } .toque i:nth-child(4) { transform: rotate(315deg) translateX(14px); }
	.toque.cabeza { color: var(--amarillo); } .toque.mata { color: #ff4a36; animation-duration: .34s; }
	@keyframes toque { 0% { transform: scale(1.35); } 60% { transform: scale(1); opacity: 1; } 100% { transform: scale(.95); opacity: 0; } }
	.numero { position: absolute; font: 400 22px/1 var(--letrero); color: #fff; -webkit-text-stroke: 5px #1a1622; paint-order: stroke fill; text-shadow: none; animation: sube .7s ease-out forwards; margin: -20px 0 0 18px; }
	.numero.cabeza { color: var(--amarillo); font-size: 29px; }
	@keyframes sube { 0% { transform: scale(1.5); } 18% { transform: scale(1); } 100% { transform: translate(14px, -44px); opacity: 0; } }
	.cartel { position: absolute; left: 0; right: 0; top: 64%; display: grid; justify-items: center; gap: 2px; animation: cartel 1.9s ease-out forwards; font-size: 21px; }
	.cartel b { font: 400 clamp(26px, 5vw, 44px)/1 var(--letrero); color: var(--amarillo); -webkit-text-stroke: 8px #1a1622; paint-order: stroke fill; text-shadow: none; transform: rotate(-2deg); }
	@keyframes cartel { 0% { transform: scale(1.5); opacity: 0; } 8% { transform: scale(1); opacity: 1; } 78% { opacity: 1; } 100% { opacity: 0; transform: translateY(-10px); } }
	.caido { position: absolute; left: 0; right: 0; top: 22%; display: grid; justify-items: center; gap: 10px; text-align: center; font-size: 20px; padding: 0 12px; }
	.caido b { font: 400 clamp(22px, 5vw, 40px)/1.05 var(--letrero); -webkit-text-stroke: 7px #1a1622; paint-order: stroke fill; text-shadow: none; }
	.caido span { display: flex; align-items: center; gap: 10px; }
	.caido.baila { top: 14%; } .caido.baila b { color: var(--rosa); }
	.vida { position: absolute; left: var(--orilla); bottom: var(--abajo); display: flex; align-items: center; gap: 12px; }
	.vida strong, .balas strong { font: 400 42px/1 var(--letrero); -webkit-text-stroke: 8px #1a1622; paint-order: stroke fill; text-shadow: none; }
	.vida div { width: min(210px, 24vw); height: 16px; background: #1a1622c0; border: 3px solid #1a1622; border-radius: 6px; overflow: hidden; }
	.vida div i { display: block; height: 100%; background: #5fd66a; transform-origin: left; transition: transform .12s; }
	.vida section { display: grid; gap: 4px; } .vida .escudo { height: 11px; } .vida .escudo i { background: var(--turquesa); } .ido { visibility: hidden; }
	.mapa { position: absolute; left: var(--orilla); top: var(--arriba); width: 154px; height: 110px; text-shadow: none; }
	.tacto .mapa { width: 93px; height: 66px; top: calc(var(--arriba) + 94px); } .tacto .mapa.baja { top: calc(var(--arriba) + 126px); }
	@media (max-width: 359px) { .largo { display: none; } }
	.marcador time { display: flex; align-items: center; gap: 6px; }
	.mojado { position: absolute; inset: 0; box-shadow: inset 0 0 26vmin #1c4fb0c0; }
	.caido.fuera { top: 13%; } .caido.fuera.tapado { visibility: hidden; } .caido.fuera b { color: var(--amarillo); }
	.viendo { position: absolute; left: 0; right: 0; bottom: calc(var(--abajo) + 6px); display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 20px; font-size: 18px; } .viendo b { color: var(--amarillo); }
	.tacto .viendo { bottom: calc(var(--abajo) + 74px); }
	.vida.baja strong { color: #ff7a66; } .vida.baja div i { background: #ff5a44; }
	.armas { position: absolute; right: var(--orillad); bottom: var(--abajo); display: grid; justify-items: end; gap: 6px; }
	.balas { display: flex; align-items: baseline; gap: 6px; font-size: 21px; } .balas.pocas strong { color: #ff7a66; }
	ol { margin: 0; padding: 0; list-style: none; display: flex; gap: 6px; text-shadow: none; }
	ol li { display: flex; align-items: center; gap: 7px; background: #1a1622a8; border-radius: 8px; padding: 6px 10px; opacity: .75; } ol .puesta { background: var(--amarillo); color: var(--tinta); opacity: 1; } ol .puesta :global(svg) { filter: none; }
	small { font-size: 14px; }
	.jefe { display: grid; justify-items: center; gap: 3px; margin-top: 6px; font: 400 16px/1 var(--letrero); color: var(--amarillo); } .jefe div { width: min(280px, 46vw); height: 12px; border: 3px solid var(--tinta); border-radius: 6px; background: #1a1622b8; overflow: hidden; } .jefe i { display: block; height: 100%; background: #e0473c; transform-origin: left; transition: transform .15s; }
	.puntos { position: absolute; left: var(--orilla); bottom: calc(var(--abajo) + 52px); font-size: 17px; font-weight: 700; } .puntos strong { font: 400 24px/1 var(--letrero); color: var(--amarillo); }
	.tacto .puntos { bottom: auto; top: calc(var(--arriba) + 96px); }
	.pistas.horda { bottom: calc(var(--abajo) + 94px); }
	.tacto .puntos { background: #1a1622b8; border-radius: 8px; padding: 1px 9px 2px; text-shadow: none; }
	.oferta { position: absolute; left: 50%; top: 62%; transform: translateX(-50%); display: grid; justify-items: center; gap: 2px; background: #1a1622c8; border-radius: 10px; padding: 8px 16px 9px; font-size: 18px; text-shadow: none; white-space: nowrap; } .oferta b { font: 400 21px/1.1 var(--letrero); color: var(--amarillo); } .oferta.no b { color: var(--crema); } .oferta small { font-size: 15px; color: #d9cddd; }
	.alza { width: 190px; height: 12px; border: 3px solid var(--tinta); border-radius: 6px; background: #1a1622b8; overflow: hidden; margin: 6px auto 0; } .alza i { display: block; height: 100%; background: #5fd36a; transform-origin: left; }
	.marca.puesto { font-size: 14px; color: #d9cddd; } .marca.puesto.mio { color: var(--amarillo); } .marca.puesto i { display: none; } .marca.auxilio { color: #ff9a86; }
	.punta { position: absolute; width: 30px; height: 30px; margin: -15px; border: 3px solid #ff8f7a; border-radius: 50%; box-shadow: 0 0 0 1px #1a162280, inset 0 0 0 1px #1a162280; } .punta.listo { border-color: #fff4de; } .punta.listo.cerca { border-color: var(--amarillo); }
	.cruz.tiro u { width: 5px; height: 5px; margin: -2.5px; }
	.tablero { position: absolute; right: var(--orillad); bottom: calc(var(--abajo) + 100px); display: grid; justify-items: end; gap: 6px; } .tablero.solo { bottom: var(--abajo); }
	.tablero strong { font: 400 42px/1 var(--letrero); -webkit-text-stroke: 8px #1a1622; paint-order: stroke fill; text-shadow: none; font-variant-numeric: tabular-nums; } .tablero strong small { font-size: 17px; -webkit-text-stroke-width: 5px; }
	.chapa { display: grid; grid-template-columns: auto 150px; align-items: center; gap: 9px; font-size: 16px; font-weight: 700; } .chapa div { height: 14px; border: 3px solid #1a1622; border-radius: 6px; background: #1a1622c0; overflow: hidden; } .chapa i { display: block; height: 100%; background: #ffcc2e; transform-origin: left; transition: transform .12s; } .chapa.turbo i { background: var(--turquesa); } .mal .chapa:not(.turbo) i { background: #ff5a44; }
	.tacto .tablero { bottom: auto; right: auto; left: var(--orilla); top: calc(var(--arriba) + 96px); justify-items: start; gap: 4px; background: #1a1622b8; border-radius: 9px; padding: 5px 9px; text-shadow: none; } .tacto .tablero strong { font-size: 21px; -webkit-text-stroke-width: 0; } .tacto .tablero strong small { font-size: 13px; -webkit-text-stroke-width: 0; } .tacto .chapa { grid-template-columns: 46px 62px; font-size: 14px; gap: 6px; } .tacto .chapa div { height: 11px; }
	.red { position: absolute; left: 50%; top: calc(var(--arriba) + 46px); transform: translateX(-50%); background: #a8221c; border-radius: 8px; padding: 4px 14px; font-size: 17px; text-shadow: none; white-space: nowrap; }
	.pistas { position: absolute; left: var(--orilla); bottom: calc(var(--abajo) + 62px); display: grid; gap: 5px; font-size: 16px; }
	kbd { font: inherit; background: var(--crema); color: var(--tinta); border-radius: 5px; padding: 0 7px; text-shadow: none; }
	.herida { position: absolute; left: 50%; top: 50%; width: 0; height: 0; } .herida i { position: absolute; left: -46px; top: min(-24vh, -110px); width: 92px; height: 20px; background: radial-gradient(ellipse at 50% 100%, transparent 58%, #ff3d2c 60%); }
	.peligro { position: absolute; inset: 0; box-shadow: inset 0 0 22vmin #d8261ccc; }
	.vidrio { position: absolute; inset: 0; background: radial-gradient(circle at 50% 50%, transparent 41.5vmin, #0c0a10 42vmin); }
	.vidrio::before, .vidrio::after { content: ''; position: absolute; background: #0c0a10; } .vidrio::before { left: calc(50% - .75px); width: 1.5px; top: calc(50% - 42vmin); height: 84vmin; } .vidrio::after { top: calc(50% - .75px); height: 1.5px; left: calc(50% - 42vmin); width: 84vmin; }
	.vidrio i { position: absolute; z-index: 1; left: 50%; top: 50%; width: 5px; height: 5px; margin: -2.5px; background: #ff4a36; border-radius: 50%; }
	.tacto .tablero.alado { left: calc(var(--orilla) + 101px); }
	.tacto .tablero.abajo { top: calc(var(--arriba) + 128px); } .tacto .tablero.solo .chapa { grid-template-columns: auto 60px; }
	.tabla { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(520px, calc(100% - 24px)); text-shadow: none; }
	.tabla.ancha { width: min(780px, calc(100% - 24px)); }
	@keyframes entra { from { transform: translateX(20px); opacity: 0; } }
	.tacto .vida { bottom: auto; top: var(--arriba); } .tacto .vida strong { font-size: 25px; -webkit-text-stroke-width: 6px; } .tacto .vida div { width: min(96px, 16vw); height: 14px; }
	.tacto .armas { display: none; } .tacto .cartel { top: 24%; } .tacto .cartel.cede { visibility: hidden; }
	.tacto .feed { font-size: 14px; } .tacto .cartel.horda { top: 31%; } .tacto .caido { top: 31%; gap: 6px; }
	@media (max-aspect-ratio: 1/1) {
		.feed { top: calc(var(--arriba) + 46px); }
		.tacto .arriba { justify-items: end; padding-right: var(--orillad); } .tacto .marcador { font-size: 15px; gap: 9px; padding: 3px 9px 4px; } .tacto .marcador b, .tacto .marcador strong { font-size: 18px; }
		.tacto .lema { top: calc(var(--arriba) + 96px); } .tacto .lema.horda { top: calc(var(--arriba) + 132px); } .tacto .lema.baja { top: calc(var(--arriba) + 128px); } .tacto .avisos { top: calc(var(--arriba) + 124px); }
		.royale .marcador .meta { display: none; }
		.tacto.conmapa .lema { top: calc(var(--arriba) + 166px); } .tacto.conmapa .lema.baja { top: calc(var(--arriba) + 198px); } .tacto.conmapa .avisos { top: calc(var(--arriba) + 166px); } .tacto.royale .alerta { top: calc(var(--arriba) + 214px); font-size: 17px; padding: 0 12px; }
		.tacto .vida div { width: 48px; } .tacto .vida { gap: 7px; }
	}
	@media (prefers-reduced-motion: reduce) { .numero, .cartel, .feed li { animation-duration: 1.2s; } }
</style>
