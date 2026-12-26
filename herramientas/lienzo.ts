// Un WebGL sin pantalla para poder MIRAR lo que se dibuja: lo usan las fotos y las pruebas de imagen.
import crear from 'gl';
import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import { Pintor } from '../src/motor/pintor';

export function estudio(w: number, h: number) {
	const gl = crear(w, h, { preserveDrawingBuffer: true, antialias: true }) as unknown as WebGLRenderingContext;
	const p = new Pintor(gl);
	p.ancho = w;
	p.alto = h;
	return {
		p, gl,
		async luz(id: string) { const { data, info } = await sharp(readFileSync(`src/arte/luz-${id}.webp`)).removeAlpha().raw().toBuffer({ resolveWithObject: true }); p.ponerLuz({ w: info.width, h: info.height, d: new Uint8Array(data) }); },
		async guardar(ruta: string) {
			const d = new Uint8Array(w * h * 4);
			gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d);
			for (let i = 3; i < d.length; i += 4) d[i] = 255;
			await sharp(d, { raw: { width: w, height: h, channels: 4 } }).flip().png().toFile(ruta);
		}
	};
}
