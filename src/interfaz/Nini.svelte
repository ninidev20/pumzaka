<script lang="ts">
	// El logo de la plataforma, el mismo archivo de la web. Se pide cuando ya hay juego, y si no llega no deja hueco.
	let { lado = 34 }: { lado?: number } = $props();
	let falta = $state(false);
</script>

{#if !falta}<img src="/brand/nini-480.webp" width={lado} height={lado} alt="" loading="lazy" decoding="async" fetchpriority="low" onerror={() => (falta = true)} />{/if}

<style>
	img { display: block; border-radius: 50%; }
</style>
