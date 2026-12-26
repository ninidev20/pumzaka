// Lo que baja quien abre el juego. Falla si pasa de la meta del roadmap: 500 KB antes del primer tiro.
import { gzipSync, brotliCompressSync } from 'node:zlib';
import { readdirSync, readFileSync } from 'node:fs';
let g = 0, b = 0;
for (const f of readdirSync('dist', { recursive: true, withFileTypes: true })) if (f.isFile()) { const d = readFileSync(`${f.parentPath}/${f.name}`); g += gzipSync(d).length; b += brotliCompressSync(d).length; }
console.log(`Primera carga: ${(g / 1024).toFixed(1)} KB con gzip, ${(b / 1024).toFixed(1)} KB con brotli`);
if (g > 500 * 1024) { console.error('Pasa de 500 KB'); process.exit(1); }
