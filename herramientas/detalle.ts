// Arte de materiales, derivado de la paleta original. No requiere una IA ni altera sus UV.
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { pintar } from '../src/motor/pixeles';
import { DETALLES } from '../src/juego/detalle';
import { Azar } from '../src/nucleo/azar';

const carpeta = 'public/detalle/v1';
mkdirSync(carpeta, { recursive: true });
for (const { nombre, ancho, alto } of DETALLES) {
	const base = pintar(nombre), azar = new Azar(784 + ancho + nombre.length);
	const d = await sharp(base.d, { raw: { width: base.w, height: base.h, channels: 4 } })
		.resize(ancho, alto, { kernel: nombre === 'asfalto' || nombre === 'concreto' ? 'cubic' : 'nearest' }).raw().toBuffer();
	// Grano mineral, poros en hormigón, metal desgastado y vetas finas de madera.
	for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) {
		const i = (y * ancho + x) * 4, grano = azar.entre(-1, 1);
		let k = 1 + grano * (nombre === 'asfalto' ? .12 : .045);
		if (nombre === 'asfalto' && azar.n() < .035) k *= azar.entre(.62, 1.28);
		if (nombre === 'concreto' && azar.n() < .022) k *= .72;
		if (nombre === 'madera') k *= 1 + .045 * Math.sin(y * 2.1 + Math.sin(x / 17) * 2);
		if (nombre.startsWith('cont')) k *= 1 + .025 * Math.sin(x * .73 + y * .035);
		for (let c = 0; c < 3; c++) d[i+c] = Math.max(0, Math.min(255, Math.round(d[i+c] * k)));
		d[i+3] = 255;
	}
	// Marcas a escala de metal y madera: no son simples píxeles ampliados.
	const marcas: string[] = [];
	const linea = (x: number, y: number, dx: number, dy: number, color: string, op: number, grosor = 1) =>
		marcas.push(`<path d="M${x} ${y}l${dx} ${dy}" fill="none" stroke="${color}" stroke-opacity="${op}" stroke-width="${grosor}" stroke-linecap="round"/>`);
	const tornillo = (x: number, y: number, r: number) => marcas.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="#524a42" opacity=".85"/><circle cx="${x-.7}" cy="${y-.7}" r="${r*.65}" fill="#b3a89a"/><path d="M${x-r*.65} ${y}h${r*1.3}" stroke="#51463b" stroke-width=".8"/>`);
	if (nombre.startsWith('cont')) {
		for (let i = 0; i < 55; i++) {
			const x=8+azar.entero(ancho-16), y=15+azar.entero(alto-30);
			linea(x,y,azar.entre(-5,5),azar.entre(3,25),'#6b5146',.16,azar.entre(.4,1.1));
			linea(x+1,y,0,azar.entre(2,12),'#ffffff',.24,.7);
		}
		for (const x of nombre === 'contPunta' ? [8,40,96,156,212,248] : [8,504]) for (const y of [13,242]) tornillo(x,y,2.3);
		if (nombre === 'contPunta') for (const x of [40,96,156,212]) for (const y of [48,108,208]) tornillo(x,y,2.4);
	} else if (nombre === 'madera') {
		for (let i = 0; i < 75; i++) {
			const x=5+azar.entero(110), y=8+azar.entero(112), largo=azar.entre(3,22);
			linea(x,y,Math.min(largo,123-x),azar.entre(-.9,.9),'#704328',.19,.65);
		}
		for (const x of [8,120]) for (const y of [8,120]) tornillo(x,y,2.5);
	} else if (nombre === 'concreto') {
		for (let i=0;i<22;i++) { const x=azar.entero(ancho), y=azar.entero(alto); linea(x,y,azar.entre(-2,2),azar.entre(3,12),'#777268',.13,.8); }
	}
	const sobre = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}">${marcas.join('')}</svg>`);
	await sharp(d, { raw: { width: ancho, height: alto, channels: 4 } })
		.composite([{ input: sobre }]).webp({ quality: 87, effort: 6 }).toFile(carpeta + '/' + nombre + '.webp');
}
