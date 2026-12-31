// Lo que baja quien abre el juego. Falla si pasa de la meta del roadmap: 500 KB antes del primer tiro.
import { gzipSync, brotliCompressSync } from 'node:zlib';
import { readdirSync, readFileSync } from 'node:fs';
let g = 0, b = 0, antes = 0, opcional = 0;
const kb = (n: number) => `${(n / 1024).toFixed(1)} KB`;
for (const f of readdirSync('dist', { recursive: true, withFileTypes: true })) if (f.isFile()) {
	const d = readFileSync(`${f.parentPath}/${f.name}`);
	if (f.parentPath.includes('/detalle/v1')) { opcional += d.length; continue; }
	g += gzipSync(d).length; b += brotliCompressSync(d).length;
	// Con el código adentro ya se juega: la luz de los demás mapas llega después.
	if (f.name === 'index.html') { const i = d.indexOf('<script type="text/plain" id="luz:'); antes = gzipSync(i < 0 ? d : d.subarray(0, i)).length; }
}
console.log(`Primera carga: ${kb(g)} con gzip, ${kb(b)} con brotli. Para empezar a jugar bastan ${kb(antes)}`);
console.log(`Detalle opcional en partida: ${kb(opcional)} (fuera de la primera carga)`);
if (opcional > 160 * 1024) { console.error('El primer paquete de detalle pasa de 160 KB'); process.exit(1); }
if (g > 500 * 1024) { console.error('Pasa de 500 KB'); process.exit(1); }
