<script lang="ts">
	// La isla vista desde arriba: el círculo de ahora, el que sigue, tus compañeros y las zonas.
	import type { Juego } from '../juego/juego.svelte';
	import type { Mundo } from '../nucleo/mapa';
	let { j }: { j: Juego } = $props();
	const W = 154, H = 110, D = 2;
	const COLOR: Record<string, string> = { arena: '#e6cf9c', pasto: '#7fb857', asfalto: '#6d6a78', concreto: '#c9c4bb', adoquin: '#b7a594', piedra: '#9a948c', madera: '#a9774a', estuco: '#f3e7cd', teja: '#d8653f', lamina: '#a9b6bf', metal: '#8fa0ad', contenedor: '#d86a4a', tronco: '#7a5a3a', penca: '#3f8f4a', hoja: '#3f8f4a' };
	let lienzo: HTMLCanvasElement;
	let fondo: { m: Mundo; c: HTMLCanvasElement } | null = null;
	function escala(m: Mundo): [(x: number) => number, (z: number) => number, number] { const [x0, z0, x1, z1] = m.datos.limites, k = Math.min(W / (x1 - x0), H / (z1 - z0)); return [(x) => (W / 2 + (x - (x0 + x1) / 2) * k) * D, (z) => (H / 2 + (z - (z0 + z1) / 2) * k) * D, k * D]; }
	/** Los bloques del mapa, de abajo hacia arriba: con eso sale la isla entera. */
	function pintar(m: Mundo) {
		const c = document.createElement('canvas'), [X, Z, k] = escala(m);
		c.width = W * D; c.height = H * D;
		const g = c.getContext('2d')!;
		for (const b of [...m.bloques].filter((b) => b.mat !== 'invisible' && b.mat !== 'agua' && b.y1 > -0.6).sort((a, b) => a.y1 - b.y1)) { g.fillStyle = COLOR[b.mat] ?? '#c9c4bb'; g.fillRect(Math.round(X(b.x0)), Math.round(Z(b.z0)), Math.max(2, Math.round((b.x1 - b.x0) * k)), Math.max(2, Math.round((b.z1 - b.z0) * k))); }
		return c;
	}
	$effect(() => {
		const q = j.mapita, g = lienzo.getContext('2d');
		if (!q || !g) return;
		const m = j.mundo, [X, Z, k] = escala(m);
		if (fondo?.m !== m) fondo = { m, c: pintar(m) };
		g.clearRect(0, 0, W * D, H * D);
		g.fillStyle = '#2f86b8'; g.fillRect(0, 0, W * D, H * D);
		g.drawImage(fondo.c, 0, 0);
		const aro = (x: number, z: number, r: number) => { g.beginPath(); g.arc(X(x), Z(z), Math.max(0, r * k), 0, 7); };
		if (q.seco) { g.fillStyle = '#1d3f8fa8'; g.beginPath(); g.rect(0, 0, W * D, H * D); g.moveTo(X(q.seco[0]) + Math.max(0, q.seco[2] * k), Z(q.seco[1])); g.arc(X(q.seco[0]), Z(q.seco[1]), Math.max(0, q.seco[2] * k), 0, 7, true); g.fill('evenodd'); g.lineWidth = 4; g.strokeStyle = '#bfe4ff'; aro(...q.seco); g.stroke(); }
		if (q.sigue) { g.lineWidth = 4; g.strokeStyle = '#ffffff'; aro(...q.sigue); g.stroke(); }
		for (const z of q.zonas) { g.lineWidth = 3; g.fillStyle = z.de === 'nos' ? '#4f9bffb0' : z.de ? '#ff5a44b0' : '#ffffff70'; g.strokeStyle = '#1a1622'; aro(z.x, z.z, z.r); g.fill(); g.stroke(); }
		g.lineWidth = 3; g.strokeStyle = '#1a1622';
		for (const [x, z] of q.amigos) { g.fillStyle = '#4f9bff'; g.beginPath(); g.arc(X(x), Z(z), 7, 0, 7); g.fill(); g.stroke(); }
		g.save(); g.translate(X(q.x), Z(q.z)); g.rotate(-q.giro);
		g.fillStyle = '#ffcc2e'; g.beginPath(); g.moveTo(0, -15); g.lineTo(11, 11); g.lineTo(0, 5); g.lineTo(-11, 11); g.closePath(); g.lineWidth = 4; g.stroke(); g.fill(); g.restore();
	});
</script>

<canvas bind:this={lienzo} width={W * D} height={H * D} aria-label="Mapa de la isla"></canvas>

<style>canvas { display: block; width: 100%; height: 100%; border-radius: 9px; border: 3px solid #1a1622; opacity: .92; }</style>
