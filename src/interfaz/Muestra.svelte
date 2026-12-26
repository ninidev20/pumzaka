<script lang="ts">
	// Un dibujo de pixel art en un cuadrito: la misma textura que va en el juego.
	import type { Lienzo } from '../motor/pixeles';
	let { dibujo, ancho, alto, desde = 0 }: { dibujo: () => Lienzo; ancho: number; alto: number; desde?: number } = $props();
	let c: HTMLCanvasElement;
	$effect(() => {
		const l = dibujo(), x = c.getContext?.('2d');
		if (!x) return;
		const d = x.createImageData(ancho, alto);
		for (let j = 0; j < alto; j++) for (let i = 0; i < ancho; i++) { const q = ((l.h - 1 - desde - j) * l.w + i) * 4; d.data.set(l.d.subarray(q, q + 4), (j * ancho + i) * 4); if (desde) d.data[(j * ancho + i) * 4 + 3] = 255; }
		x.putImageData(d, 0, 0);
	});
</script>

<canvas bind:this={c} width={ancho} height={alto}></canvas>

<style>canvas { display: block; width: 100%; image-rendering: pixelated; }</style>
