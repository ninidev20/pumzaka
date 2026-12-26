<script lang="ts">
	let { chico = false }: { chico?: boolean } = $props();
</script>

<h1 class={{ chico }} aria-label="Pumzaka">{#each 'PUMZAKA' as l, i}<span style:--i={i}>{l}</span>{/each}</h1>

<style>
	h1 { margin: 0; font: 400 clamp(46px, 16vw, 104px)/.86 var(--letrero); letter-spacing: -.035em; white-space: nowrap; transform: rotate(-3deg); transform-origin: left center; filter: drop-shadow(0 6px 0 var(--tinta)); }
	h1.chico { font-size: clamp(30px, 8vw, 54px); }
	span { display: inline-block; color: var(--amarillo); -webkit-text-stroke: .13em var(--tinta); paint-order: stroke fill; background: none; transform: translateY(calc(sin(var(--i) * 1.7) * .035em)) rotate(calc(sin(var(--i) * 2.3) * 3deg)); }
	span:nth-child(n + 4) { color: #ff8a2b; }
	span:nth-child(3n) { color: var(--crema); }
	@media (min-width: 760px) { h1 { font-size: clamp(56px, 8.4vw, 118px); } h1.chico { font-size: 54px; } }
	@media (max-height: 430px) { h1 { font-size: 54px; } }
</style>
