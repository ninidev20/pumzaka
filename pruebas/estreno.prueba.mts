// La primera vez que alguien entra ya está jugando: nadie lo toca hasta que se mueva. `bun run humo:estreno`.
import assert from 'node:assert/strict';
import { abrir } from '../herramientas/mesa';

const m = await abrir(480, 270, process.argv[2] === 'tactil', 'dist/index.html', 'https://juego.prueba/#prueba-nueva'), j = m.j;
await m.pasar(0.5);
assert.equal(j.pantalla, 'jugando'); assert.ok(j.estreno); assert.match(m.texto(), /Ya estás jugando/);
const queda = j.p.queda; await m.pasar(12); assert.ok(j.estreno); assert.equal(j.yo.vida, 100); assert.equal(j.yo.muertes, 0); assert.equal(j.p.queda, queda);
console.log('✓ espera sin que te tumben ni corra el reloj');
if (process.argv[2] === 'tactil') {
	// En el celular se dispara solo al tener a alguien en la mira: aquí todavía no, porque eso ya sería empezar.
	const b = j.p.jugadores.find((q: any) => q.bot); let visto = '';
	await m.pasar(2, () => { Object.assign(b, { vivo: true, vida: 100, protegido: 0, x: j.yo.x - Math.sin(j.yo.giro) * 4, y: j.yo.y, z: j.yo.z - Math.cos(j.yo.giro) * 4 }); visto ||= j.hud.objetivo; });
	assert.ok(visto, 'el rival pasa por la mira'); assert.ok(j.estreno, 'no empieza solo'); assert.equal(j.yo.vida, 100);
	console.log('✓ en el celular no dispara solo antes de que toques algo');
	process.exit(0);
}
m.tecla('KeyW'); await m.pasar(0.4); m.tecla('KeyW', false); assert.ok(!j.estreno); assert.doesNotMatch(m.texto(), /Ya estás jugando/); await m.pasar(1); assert.ok(j.p.queda < queda);
console.log('✓ al moverte empieza de verdad');
j.salir(); await m.pasar(0.3); assert.equal(j.pantalla, 'menu'); assert.ok(m.win.localStorage.getItem('pumzaka.ajustes'), 'la próxima vez abre el menú');
console.log('✓ la próxima vez abre el menú');
assert.deepEqual(m.errores, []);
process.exit(0);
