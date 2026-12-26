// La primera vez que alguien entra ya está jugando: nadie lo toca hasta que se mueva. `bun run humo:estreno`.
import assert from 'node:assert/strict';
import { abrir } from '../herramientas/mesa';

const m = await abrir(480, 270, false, 'dist/index.html', 'https://juego.prueba/#prueba-nueva'), j = m.j;
await m.pasar(0.5);
assert.equal(j.pantalla, 'jugando'); assert.ok(j.estreno); assert.match(m.texto(), /Ya estás jugando/);
const queda = j.p.queda; await m.pasar(12); assert.ok(j.estreno); assert.equal(j.yo.vida, 100); assert.equal(j.yo.muertes, 0); assert.equal(j.p.queda, queda);
console.log('✓ espera sin que te tumben ni corra el reloj');
m.tecla('KeyW'); await m.pasar(0.4); m.tecla('KeyW', false); assert.ok(!j.estreno); assert.doesNotMatch(m.texto(), /Ya estás jugando/); await m.pasar(1); assert.ok(j.p.queda < queda);
console.log('✓ al moverte empieza de verdad');
j.salir(); await m.pasar(0.3); assert.equal(j.pantalla, 'menu'); assert.ok(m.win.localStorage.getItem('pumzaka.ajustes'), 'la próxima vez abre el menú');
console.log('✓ la próxima vez abre el menú');
assert.deepEqual(m.errores, []);
process.exit(0);
