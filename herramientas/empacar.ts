// Empaca el arte que no va en este repositorio, para guardarlo en la cuenta NiniDev20.
// bun herramientas/empacar.ts <carpeta con el arte> <salida>
// La carpeta es otra copia de Pumzaka con su `src/arte/pintas.ts` definitivo. Deja en la salida un archivo por fila de la
// tabla `arte`: `libre`, que ve todo el mundo, y uno por cada pintura de la tienda o del pase, que solo se le entrega a su dueño.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { deflateRawSync } from 'node:zlib';
import type { Dibujado, Paquete } from '../src/arte/llega';
import { BAILES, DE_PAGA, PINTAS } from '../src/nucleo/galas';
import { VITRINA } from '../src/nucleo/tienda';
import type { Lienzo } from '../src/motor/pixeles';

/** Junta la ficha y los píxeles. `dibujos` va en el mismo orden en que `ponerArte` los lee. */
export function empacar(arma: (pon: (l: Lienzo) => Dibujado) => Paquete): string {
	const px: number[] = [], ficha = new TextEncoder().encode(JSON.stringify(arma((l) => {
		const v = new DataView(l.d.buffer, l.d.byteOffset), c: number[] = [], donde = new Map<number, number>();
		for (let i = 0; i < l.w * l.h; i++) { const q = v.getUint32(i * 4); if (!donde.has(q)) { donde.set(q, c.length); c.push(q); } px.push(donde.get(q)!); }
		if (c.length > 256) throw new Error(`Un dibujo tiene ${c.length} colores y caben 256`);
		return { w: l.w, h: l.h, c };
	}))), t = new Uint8Array(4 + ficha.length + px.length);
	new DataView(t.buffer).setUint32(0, ficha.length, true);
	t.set(ficha, 4); t.set(px, 4 + ficha.length);
	return deflateRawSync(t, { level: 9 }).toString('base64');
}
/** Para probársela antes de comprar: se ve cómo es, pero dice que es una muestra. */
export function muestra(l: Lienzo): Lienzo {
	for (let y = 5, n = 0; y < l.h; y += 16, n++) for (let x = n % 2 ? -14 : 4; x < l.w; x += 38) { l.texto(x + 1, y + 1, 'MUESTRA', [20, 16, 28], 1, 0); l.texto(x, y, 'MUESTRA', [255, 255, 255], 1, 0); }
	return l;
}

if (import.meta.main) {
	const [de, a] = process.argv.slice(2);
	if (!de || !a) { console.error('Uso: bun herramientas/empacar.ts <carpeta con el arte> <salida>'); process.exit(1); }
	const casa = resolve(de), { PINTADO, TELAS, lamina } = (await import(casa + '/src/arte/pintas.ts')) as typeof import('../src/arte/pintas'), { PERSONAJES } = (await import(casa + '/src/juego/aspectos.ts')) as typeof import('../src/juego/aspectos'), animar = (await import(casa + '/src/motor/animar.ts')) as { grabar?: (n: number) => NonNullable<Paquete['bailes']>[number]; };
	const mio = JSON.parse(readFileSync(new URL('../src/idiomas/en.json', import.meta.url), 'utf8')) as Record<string, string>, suyo = JSON.parse(readFileSync(casa + '/src/idiomas/en.json', 'utf8')) as Record<string, string>;
	const pinta = (n: number, l: Lienzo, pon: (l: Lienzo) => Dibujado) => { const { colores, trazo, brilla } = PINTADO[n]; return { colores, trazo, brilla, i: pon(l) }; };
	const filas: Record<string, string> = {
		libre: empacar((pon) => ({
			pintas: Object.fromEntries(PINTADO.map((p, n) => [n, pinta(n, n < DE_PAGA ? p.pinta() : muestra(p.pinta()), pon)])),
			telas: TELAS.map((t) => pon(t())),
			esprais: pon(lamina()),
			gente: PERSONAJES.map((p) => ({ ...p })),
			bailes: animar.grabar ? Object.fromEntries(BAILES.flatMap((_, n) => (n < 2 ? [] : [[n, animar.grabar!(n)]]))) : undefined,
			en: Object.fromEntries(Object.entries(suyo).filter(([k]) => !Object.hasOwn(mio, k)))
		})),
		...Object.fromEntries([...VITRINA, ...PINTAS.flatMap((_, n) => (n < DE_PAGA + VITRINA.length ? [] : [{ id: `pinta-${n}`, pinta: n }]))].map((v) => [v.id, empacar((pon) => ({ pintas: { [v.pinta]: pinta(v.pinta, PINTADO[v.pinta].pinta(), pon) } }))]))
	};
	mkdirSync(a, { recursive: true });
	for (const [id, t] of Object.entries(filas)) { writeFileSync(`${a}/${id}.txt`, t); console.log(id.padEnd(10), (t.length / 1024).toFixed(1) + ' KB'); }
	writeFileSync(`${a}/arte.sql`, Object.entries(filas).map(([id, t]) => `INSERT OR REPLACE INTO arte (juego, id, datos) VALUES ('pumzaka', '${id}', '${t}');\n`).join(''));
}
