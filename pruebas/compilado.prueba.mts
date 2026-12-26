// Juega el juego compilado (dist/) de punta a punta, sin navegador. Se corre con `bun run humo`.
import assert from 'node:assert/strict';
import { abrir } from '../herramientas/mesa';

const m = await abrir(480, 270);
const paso = (n: string) => console.log('✓', n);
await m.pasar(0.5);
await new Promise((r) => setTimeout(r, 300));
assert.equal(m.j.pantalla, 'menu');
paso('abre en el menú');

m.boton('Jugar');
await m.pasar(1.2);
const j = m.j, yo = j.yo;
assert.equal(j.pantalla, 'jugando');
assert.equal(j.p.jugadores.length, 8);
paso('Jugar entra a una partida de 8');

const vivo = () => { yo.vida = 100; yo.protegido = 1; };
const antes = yo.balas[0];
m.clic(0);
await m.pasar(0.5, vivo);
m.clic(0, false);
assert.ok(yo.balas[0] < antes, 'el clic dispara');
assert.ok(j.medida.tiro > 0, 'mide el primer tiro');
paso('dispara y mide el primer tiro');

const x = yo.x, z = yo.z;
m.tecla('KeyW');
await m.pasar(0.6, vivo);
m.tecla('KeyW', false);
assert.ok(Math.hypot(yo.x - x, yo.z - z) > 0.5, 'W camina');
for (const [t, n] of [['Digit2', 1], ['Digit3', 2], ['Digit1', 0]] as const) {
	m.tecla(t); await m.pasar(0.1, vivo); m.tecla(t, false); await m.pasar(0.5, vivo);
	assert.equal(yo.arma, n);
}
paso('camina y cambia entre las tres armas');

j.pausar();
await m.pasar(0.1);
assert.equal(j.pantalla, 'pausa');
j.seguir();
await m.pasar(0.2, vivo);
j.p.queda = 0.01;
await m.pasar(0.6);
assert.equal(j.pantalla, 'fin');
m.boton('Otra partida');
await m.pasar(0.5);
assert.equal(j.pantalla, 'jugando');
paso('pausa, termina y deja echar otra');

assert.equal(m.gl.getError(), 0);
assert.deepEqual(m.errores, []);
paso('sin errores de WebGL ni promesas rotas');
process.exit(0);
