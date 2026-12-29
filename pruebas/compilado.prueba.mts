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

// Zombis: sale la horda, se compra con F, te tumban y se acaba.
j.salir(); j.ajustes.modo = 'zombis'; j.ajustes.mapa = 'casco'; j.ajustes.compas = 1; j.jugar();
await m.pasar(0.5);
const p = j.p, z0 = j.yo, puesto = p.mundo.datos.lugares.puestos.find((q: { vende: string }) => q.vende === 'rifle');
assert.equal(p.jugadores.filter((q: { zombi: number }) => !q.zombi).length, 2);
for (const q of p.jugadores) if (!q.zombi && q !== z0) q.protegido = 999;
const sano = () => { z0.vida = 100; z0.protegido = 1; };
await m.pasar(12, sano);
assert.ok(p.horda.oleada === 1 && p.jugadores.some((q: { zombi: number; vivo: boolean }) => q.zombi && q.vivo), 'sale la primera oleada');
z0.puntos = 5000;
const quieto = () => { sano(); Object.assign(z0, { x: puesto.x, y: puesto.y, z: puesto.z, vx: 0, vz: 0 }); };
await m.pasar(0.3, quieto);
assert.match(m.texto(), /comprar por/);
m.tecla('KeyF'); await m.pasar(0.1, quieto); m.tecla('KeyF', false); await m.pasar(0.2, quieto);
assert.ok(z0.armas.includes('rifle') && z0.puntos < 5000, 'F compra el rifle');
paso('zombis: sale la oleada y se compra en el puesto');
// Acaba la oleada: se escoge una de tres con el teclado y se pone algo en el campo.
const nadie = () => { sano(); for (const q of p.jugadores) if (q.zombi) q.vivo = false; }, tecla = async (k: string) => { m.tecla(k); await m.pasar(0.1, nadie); m.tecla(k, false); await m.pasar(0.2, nadie); };
p.horda.porSalir = 0; z0.puntos = 5000; await m.pasar(0.4, nadie);
assert.match(m.texto(), /Escoge una mejora/); assert.equal(j.hud.cartas.length, 3); assert.equal(z0.escoge, 1);
await tecla('Digit2'); assert.equal(z0.escoge, 0); assert.ok(z0.cartas > 0); assert.equal(z0.arma, 1, 'el 2 escogió la mejora y no cambió de arma');
assert.match(m.texto(), /Te alcanza para/);
const s = p.mundo.datos.aparecer[0]; Object.assign(z0, { x: s.x, y: s.y, z: s.z }); await tecla('KeyB'); assert.match(m.texto(), /Barricada/);
for (let i = 0; i < 12 && j.hud.obras[1].no; i++) { j.controles.giro += 0.6; await m.pasar(0.2, nadie); }
const n0 = z0.puntos; await tecla('Digit2'); assert.equal(p.obras.filter((o: { de: number }) => o.de === z0.id)[0]?.clase, 'torreta'); assert.equal(z0.puntos, n0 - 900); await tecla('KeyB'); assert.ok(!j.poniendo);
paso('zombis: escoges una mejora y pones una torreta');
p.horda.oleada = 4; p.horda.porSalir = 0; p.horda.descanso = 0.1;
for (const q of p.jugadores) if (q.zombi) q.vivo = false;
let jefe = false;
await m.pasar(25, () => { sano(); jefe ||= p.jugadores.some((q: { zombi: number; vivo: boolean }) => q.zombi === 4 && q.vivo); });
assert.ok(jefe, 'sale Don Lunes');
const otro = p.jugadores.find((q: { zombi: number }) => !q.zombi && q !== z0), salvo = () => { otro.vida = 100; otro.derribo = 0; otro.protegido = 1; };
Object.assign(z0, { protegido: 0, seguros: 0, vida: 1, derribo: 0.01, ayuda: 0 }); await m.pasar(3.4, salvo);
assert.ok(!z0.vivo); assert.equal(j.hud.viendo, otro.nombre); assert.match(m.texto(), /Viendo a/);
m.raton(200, 30); await m.pasar(0.1, salvo); const g = j.controles.giro; await m.pasar(1, salvo); assert.equal(j.controles.giro, g, 'la cámara se queda donde la dejas');
paso('zombis: fuera, ves a tu compañero y llevas la cámara');
for (const q of p.jugadores) if (!q.zombi) q.protegido = 0;
for (let i = 0; i < 30 && !p.fin; i++) await m.pasar(5, () => { if (!p.fin) for (const q of p.jugadores) if (!q.zombi) q.vida = Math.min(q.vida, 4); });
await m.pasar(1);
assert.ok(p.puntos[1] > 0);
assert.equal(j.pantalla, 'fin');
assert.match(m.texto(), /Oleada/);
assert.ok(j.podio.length === 2 && j.podio.every((q: { zombi: number }) => !q.zombi), 'en el podio baila la gente, no los zombis');
paso('zombis: sale el jefe, te tumban y la partida se acaba');

assert.deepEqual(m.errores, []);
assert.equal(m.gl.getError(), 0);
paso('sin errores de WebGL ni promesas rotas');
process.exit(0);
