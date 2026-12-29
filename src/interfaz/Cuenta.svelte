<script lang="ts">
	// Tu nivel, tus retos, tus amigos y tu cuenta.
	import { untrack } from 'svelte';
	import { nombreDe } from '../juego/nombres';
	import type { Juego } from '../juego/juego.svelte';
	import { PREMIOS, retosDe } from '../nucleo/progreso';
	import type { Amigo } from '../red/cuenta';
	import { ENTRAR } from '../red/nini';
	let { j, cierra, abre = 'nivel' }: { j: Juego; cierra: () => void; abre?: 'nivel' | 'cuenta' } = $props();
	const p = $derived(j.perfil), f = $derived(p.cuenta), n = $derived(p.nivel), retos = $derived(retosDe(p.progreso.dia)), sigue = $derived(PREMIOS.slice(n.nivel - 1, n.nivel + 2));
	let hoja = $state<'nivel' | 'amigos' | 'cuenta'>(untrack(() => abre)), codigo = $state(''), otro = $state(''), dado = $state(''), seguro = $state(false), listo = $state(''), abierto = $state('');
	const hojas = $derived<[typeof hoja, string][]>(p.hayCuentas ? [['nivel', 'Nivel'], ['amigos', 'Amigos'], ['cuenta', 'Cuenta']] : [['nivel', 'Nivel']]);
	const parte = (c: string) => c.replace(/(.{4})(?=.)/, '$1 ');
	const va = (h: typeof hoja) => { hoja = h; p.error = ''; listo = ''; seguro = false; dado = ''; };
	$effect(() => { if (hoja !== 'amigos' || !f) return; void p.verAmigos(); const t = setInterval(() => void p.verAmigos(), 15000); return () => clearInterval(t); });
	const diDado = async () => { const r = await p.darCodigo(); if (r) dado = r.codigo; };
	async function bajar() {
		const d = await p.datos();
		if (!d) return;
		const a = document.createElement('a');
		a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, '\t')], { type: 'application/json' })); a.download = 'mis-datos-de-pumzaka.json'; a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 1000);
	}
	async function copiar() { try { await navigator.clipboard.writeText(f!.codigo); listo = 'Código copiado'; } catch { listo = ''; } }
	const pedir = async () => { const antes = p.amigos?.amigos.length ?? 0; if (await p.amistad('pedir', codigo)) { listo = (p.amigos?.amigos.length ?? 0) > antes ? 'Ya son amigos' : 'Le llegó tu solicitud'; codigo = ''; } };
</script>

{#snippet persona(q: Amigo, tipo: 'amigo' | 'pide' | 'pedido' | 'bloqueado')}
	<li>
		<button class="quien" aria-expanded={abierto === q.codigo} onclick={() => (abierto = abierto === q.codigo ? '' : q.codigo)}><b translate="no">{q.nombre}</b><span>{q.conectado ? (q.sala ? 'Jugando ahora' : 'Jugando, sala llena') : tipo === 'pide' ? 'Quiere ser tu amigo' : tipo === 'pedido' ? 'Sin responder' : tipo === 'bloqueado' ? 'Bloqueado' : `Nivel ${q.nivel}`}</span></button>
		{#if tipo === 'pide'}<button class="si" disabled={p.ocupado} onclick={() => p.amistad('pedir', q.codigo)}>Aceptar</button>{:else if q.sala}<button class="si" onclick={() => { cierra(); j.entrarEnLinea({ sala: q.sala }); }}>Entrar</button>{/if}
		{#if abierto === q.codigo}<div class="mas"><button disabled={p.ocupado} onclick={() => p.amistad('quitar', q.codigo)}>{tipo === 'bloqueado' ? 'Desbloquear' : tipo === 'amigo' ? 'Quitar' : 'Descartar'}</button>{#if tipo !== 'bloqueado'}<button disabled={p.ocupado} onclick={() => p.amistad('bloquear', q.codigo)}>Bloquear</button>{/if}</div>{/if}
	</li>
{/snippet}

<section aria-label="Tu perfil">
	<div class="caja">
		<header>{#if hojas.length > 1}<div class="hojas" role="tablist">{#each hojas as [k, t]}<button role="tab" aria-selected={hoja === k} onclick={() => va(k)}>{t}{#if k === 'amigos' && p.amigos?.piden.length}<i>{p.amigos.piden.length}</i>{/if}</button>{/each}</div>{:else}<h2>Tu nivel</h2>{/if}</header>
		<div class="dentro">
			{#if hoja === 'nivel'}
				<div class="nivel"><strong>{n.nivel}</strong><div><div class="barra" role="progressbar" aria-label="Avance del nivel" aria-valuenow={n.lleva} aria-valuemin="0" aria-valuemax={n.pide}><i style:width="{(n.lleva / n.pide) * 100}%"></i></div><span>{n.lleva} de {n.pide} XP</span></div></div>
				<h3>Retos de hoy</h3>
				<ul class="retos">{#each retos as r, i}<li class={{ hecho: p.progreso.retos[i] >= r.meta }}><span>{r.texto}</span><b>{p.progreso.retos[i] >= r.meta ? 'Hecho' : `${p.progreso.retos[i]} de ${r.meta}`}</b><div class="barra"><i style:width="{Math.min(1, p.progreso.retos[i] / r.meta) * 100}%"></i></div></li>{/each}</ul>
				{#if sigue.length}<h3>Lo que viene</h3><ol class="premios">{#each sigue as c, i}<li><b>{n.nivel + 1 + i}</b><span>{nombreDe(c)}</span></li>{/each}</ol>{/if}
				{#if p.hayNini}<h3>Tu cuenta</h3>{#if p.nini}<p>{p.guardado ? 'Tu avance está guardado en tu cuenta NiniDev20.' : 'Guardando tu avance en tu cuenta NiniDev20.'}</p><a class="boton otro" href={ENTRAR}>Mi cuenta</a>{:else}<p>Tu avance se guarda en este navegador. Entra con tu cuenta NiniDev20 y te sigue a todos lados.</p><a class="boton" href={ENTRAR}>Iniciar sesión</a>{/if}{:else if !p.hayCuentas || !f}<p>{p.hayCuentas ? 'Esto vive solo en este navegador. Con una cuenta te sigue a todos lados.' : 'Esto se guarda en este navegador.'}</p>{/if}
				{#if !p.hayCuentas && !p.nini && p.suelto.xp}{#if seguro}<div class="dos"><button class="peligro" onclick={() => { p.borrarSuelto(); seguro = false; }}>Sí, empezar de cero</button><button onclick={() => (seguro = false)}>No</button></div>{:else}<button class="calla" onclick={() => (seguro = true)}>Borrar mi progreso</button>{/if}{/if}
			{:else if hoja === 'amigos'}
				{#if !f}<p>Para tener amigos aquí hace falta una cuenta.</p><button class="boton" onclick={() => va('cuenta')}>Ver cómo</button>
				{:else}
					<p>Tu código</p><button class="codigo" onclick={copiar} aria-label="Copiar tu código">{f.codigo}</button>
					<form onsubmit={(e) => { e.preventDefault(); void pedir(); }}><input id="amigo" maxlength="9" placeholder="Código de alguien" autocomplete="off" autocapitalize="characters" spellcheck="false" bind:value={codigo} aria-label="Código de alguien" /><button class="si" disabled={p.ocupado || codigo.trim().length < 7}>Agregar</button></form>
					{#if p.amigos}
						<ul class="gente">{#each p.amigos.piden as q (q.codigo)}{@render persona(q, 'pide')}{/each}{#each p.amigos.amigos as q (q.codigo)}{@render persona(q, 'amigo')}{/each}{#each p.amigos.pedidos as q (q.codigo)}{@render persona(q, 'pedido')}{/each}{#each p.amigos.bloqueados as q (q.codigo)}{@render persona(q, 'bloqueado')}{/each}</ul>
						{#if !p.amigos.amigos.length && !p.amigos.piden.length && !p.amigos.pedidos.length}<p>Pásale tu código a alguien, o escribe el suyo.</p>{/if}
					{/if}
					<label class="marca" for="visible"><input id="visible" type="checkbox" checked={f.visible} disabled={p.ocupado} onchange={(e) => p.verse(e.currentTarget.checked)} /><span>Mis amigos ven cuándo juego y pueden entrar</span></label>
				{/if}
			{:else if !f}
				{#if p.buscando}<p>Buscando tu cuenta</p>{:else}
				<p>Sin correo y sin contraseña: tu cuenta se abre con la huella, la cara o el PIN de tu aparato.</p>
				<button class="boton" disabled={p.ocupado} onclick={() => p.crear()}>Crear cuenta</button>
				<p>Todo lo que ya ganaste pasa a ella.</p>
				<button class="boton otro" disabled={p.ocupado} onclick={() => p.entrar()}>Ya tengo cuenta</button>
				<form onsubmit={(e) => { e.preventDefault(); void p.usarCodigo(otro).then((b) => { if (b) otro = ''; }); }}><input id="otro" maxlength="9" placeholder="Código de 8 letras" autocomplete="off" autocapitalize="characters" spellcheck="false" bind:value={otro} aria-label="Código de otro aparato" /><button class="si" disabled={p.ocupado || otro.replace(/\s/g, '').length < 8}>Entrar</button></form>
				{/if}
			{:else}
				<p>Entraste como <b>{f.nombre}</b>. El apodo se cambia en el menú.</p>
				{#if dado}<p>Escríbelo en el otro aparato, en Cuenta. Dura cinco minutos.</p><output class="codigo">{parte(dado)}</output>{:else}<button class="boton otro" disabled={p.ocupado} onclick={diDado}>Usar otro aparato</button>{/if}
				<button class="boton otro" disabled={p.ocupado} onclick={async () => { if (await p.otraLlave()) listo = 'Este aparato ya abre tu cuenta'; }}>Agregar una llave</button>
				<p>{f.llaves === 1 ? 'Tienes una sola llave. Agrega otra: si la pierdes, pierdes la cuenta.' : `Tienes ${f.llaves} llaves.`}</p>
				<div class="dos"><button disabled={p.ocupado} onclick={() => p.salir()}>Salir</button><button disabled={p.ocupado} onclick={async () => { if (await p.salirDeTodo()) listo = 'Se cerró en los demás aparatos'; }}>Cerrar en los demás</button></div>
				<h3>Tus datos</h3>
				<p>Guardamos tu apodo, lo que llevas puesto, tu progreso, tus amigos, tus compras y tus ligas, con lo que mide la revisión de trampas. Nada más.</p>
				<div class="dos"><button disabled={p.ocupado} onclick={bajar}>Bajarlos</button>{#if !seguro}<button class="calla" onclick={() => (seguro = true)}>Borrar mi cuenta</button>{/if}</div>
				{#if seguro}<p class="alerta">Se borra todo ahora mismo y no hay manera de recuperarlo. De las copias de seguridad sale en 14 días{f.compradas.length ? ', también lo que compraste' : ''}.</p><div class="dos"><button class="peligro" {@attach (b) => b.scrollIntoView({ block: 'end' })} disabled={p.ocupado} onclick={() => p.borrar()}>Sí, borrar todo</button><button onclick={() => (seguro = false)}>No</button></div>{/if}
			{/if}
		</div>
		<footer><span role="status" class={{ malo: !!p.error }}>{p.error || listo}</span><button class="boton" onclick={cierra}>Listo</button></footer>
	</div>
</section>

<style>
	section { position: fixed; inset: 0; z-index: 5; display: grid; grid-template-columns: minmax(0, 1fr); place-items: center; background: #1a1622b8; padding: 12px; }
	.caja { width: min(460px, 100%); max-height: 100%; min-height: min(520px, 100%); background: var(--tinta); border: 3px solid var(--amarillo); border-radius: 16px; padding: 12px 16px 14px; display: grid; grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr); gap: 12px; }
	h2 { margin: 6px 0 0; font: 400 24px/1 var(--letrero); color: var(--amarillo); } h3 { margin: 8px 0 0; font-size: 18px; color: var(--turquesa); }
	.hojas { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }
	.hojas button { border: 0; border-bottom: 4px solid transparent; background: none; min-height: 44px; font-size: 18px; font-weight: 700; color: var(--crema); padding: 0; } .hojas button[aria-selected='true'] { color: var(--amarillo); border-color: var(--amarillo); }
	.hojas i { font-style: normal; background: var(--rosa); color: var(--tinta); border-radius: 9px; padding: 0 7px; margin-left: 6px; font-size: 15px; }
	.dentro { overflow-y: auto; touch-action: pan-y; display: grid; grid-template-columns: minmax(0, 1fr); grid-auto-rows: max-content; align-content: start; gap: 10px; }
	p { margin: 0; font-size: 16px; line-height: 1.35; } ul, ol { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 7px; }
	.nivel { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 14px; align-items: center; } .nivel strong { font: 400 46px/1 var(--letrero); color: var(--amarillo); min-width: 48px; text-align: center; } .nivel span { font-size: 15px; font-variant-numeric: tabular-nums; }
	.barra { height: 14px; border-radius: 7px; background: #3a3148; overflow: hidden; } .barra i { display: block; height: 100%; background: var(--turquesa); }
	.retos li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 5px 10px; font-size: 16px; } .retos .barra { grid-column: 1 / 3; height: 7px; } .retos b { font-variant-numeric: tabular-nums; } .hecho b { color: var(--amarillo); } .hecho .barra i { background: var(--amarillo); }
	.premios li { display: flex; gap: 12px; font-size: 16px; } .premios b { min-width: 26px; text-align: center; background: #3a3148; border-radius: 6px; padding: 1px 4px; color: var(--amarillo); }
	.codigo { justify-self: start; border: 3px dashed var(--turquesa); border-radius: 10px; background: none; color: var(--crema); font: 400 25px/1 var(--letrero); padding: 11px 14px 9px; letter-spacing: .06em; user-select: text; -webkit-user-select: text; }
	form { display: grid; grid-template-columns: minmax(0, 1fr) 96px; gap: 8px; }
	input:not([type]) { width: 100%; min-width: 0; height: 46px; border-radius: 10px; border: 3px solid #3a3148; background: var(--crema); color: var(--tinta); padding: 0 10px; font-size: 17px; text-transform: uppercase; user-select: text; -webkit-user-select: text; } input::placeholder { text-transform: none; color: #75697c; }
	.si, .dos button { min-height: 46px; border: 0; border-radius: 10px; font-weight: 700; font-size: 16px; padding: 4px 8px; } .si { background: var(--turquesa); color: var(--tinta); } .dos button { background: #3a3148; color: var(--crema); }
	.dos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; } .dos .peligro { background: #c2281f; }
	button:disabled { opacity: .5; }
	.calla { justify-self: start; border: 0; background: none; color: #d9cddd; text-decoration: underline; min-height: 44px; font-size: 16px; padding: 0; } .dos .calla { justify-self: stretch; text-decoration: none; }
	.gente li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 6px; background: #2b2438; border-radius: 10px; padding: 4px; } .gente .quien { border: 0; background: none; text-align: left; min-height: 46px; padding: 2px 8px; color: var(--crema); display: grid; min-width: 0; } .gente .quien b { font-size: 17px; overflow: hidden; text-overflow: ellipsis; } .gente .quien span { font-size: 14px; color: #d9cddd; } .mas { grid-column: 1 / 3; display: flex; gap: 8px; } .mas button { flex: 1; min-height: 42px; border: 0; border-radius: 8px; background: #3a3148; color: var(--crema); font-weight: 700; }
	.marca { display: grid; grid-template-columns: 26px minmax(0, 1fr); gap: 10px; align-items: center; min-height: 44px; font-size: 16px; } .marca input { width: 24px; height: 24px; margin: 0; accent-color: var(--turquesa); }
	.alerta { color: #ffb3a8; } .malo { color: #ffb3a8; }
	footer { display: grid; grid-template-columns: minmax(0, 1fr) 112px; gap: 10px; align-items: center; } footer span { font-size: 15px; } footer .boton { font-size: 18px; padding: 12px 4px 10px; }
	.dentro .boton { font-size: 17px; padding: 13px 8px 11px; }
	a.boton { display: grid; place-items: center; text-align: center; text-decoration: none; }
</style>
