// Juega en línea con el juego compilado contra el servidor de verdad. Se corre con `bun run humo:red`.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { abrir } from '../herramientas/mesa';

const puerto = 8791, s = spawn('bun', ['servidor/index.ts'], { env: { ...process.env, PUERTO: String(puerto) }, stdio: ['ignore', 'ignore', 'inherit'] });
process.on('exit', () => s.kill());
const paso = (n: string) => console.log('✓', n);
await new Promise((r) => setTimeout(r, 1200));
const m = await abrir(480, 270, false, 'dist/index.html', `http://localhost:${puerto}/?servidor=ws://localhost:${puerto}/partida#prueba`);
await m.vivir(0.6);
m.boton('Con amigos');
await m.vivir(1.5);
const j = m.j;
assert.equal(j.pantalla, 'jugando');
assert.match(m.win.location.hash, /^#sala=[A-Z0-9]{5}$/);
assert.equal(j.p.jugadores.length, 8);
paso('crea una sala con enlace y entra: ' + m.win.location.hash);

const x = j.yo.x, z = j.yo.z, balas = j.yo.balas[0];
m.tecla('KeyW'); m.clic(0);
let lejos = 0;
const fps = await m.vivir(2, () => { lejos = Math.max(lejos, Math.hypot(j.yo.x - x, j.yo.z - z)); });
m.tecla('KeyW', false); m.clic(0, false);
assert.ok(lejos > 1 || j.yo.muertes > 0, 'camina');
assert.ok(j.yo.balas[0] !== balas || j.yo.muertes > 0, 'dispara');
paso(`camina y dispara en línea, a ${Math.round(fps)} cuadros por segundo sin tarjeta`);

m.tecla('KeyV'); await m.vivir(0.1);
assert.ok(j.verFrases);
m.tecla('Digit2'); m.tecla('Digit2', false);
await m.vivir(0.5);
assert.ok(j.dichos.some((d: { que: string }) => d.que === '¡Buena esa!'));
paso('dice una frase');
if (process.argv[2]) await m.foto(process.argv[2]);

await m.vivir(6);
const otros = j.p.jugadores.filter((q: { id: number }) => q.id !== j.yo.id);
assert.ok(otros.some((q: { vx: number; vz: number }) => Math.hypot(q.vx, q.vz) > 2), 'los demás se mueven');
j.pausar(); await m.vivir(0.3);
assert.equal(j.pantalla, 'pausa');
const t = j.p.t; await m.vivir(0.5); assert.ok(j.p.t > t, 'la partida sigue en pausa');
assert.match(m.texto(), /La partida sigue/);
// Irse a la plataforma desde una sala pregunta antes, y quedarse no la suelta.
j.seguir(); await m.vivir(0.1); j.perfil.hayNini = true; j.pausar(); await m.vivir(0.1); m.boton('Salir a NiniDev20'); await m.vivir(0.1); assert.match(m.texto(), /Te sales de la sala/); m.boton('Quedarme'); await m.vivir(0.1); assert.doesNotMatch(m.texto(), /Te sales de la sala/); assert.ok(j.red);
j.salir(); await m.vivir(0.4);
assert.equal(j.pantalla, 'menu');
assert.equal(m.win.location.hash, '');
const salud = await (await fetch(`http://localhost:${puerto}/salud`)).json() as { gente: number };
assert.equal(salud.gente, 0);
paso('pausa sin parar la partida y sale limpio');

j.ajustes.modo = 'zombis'; await m.vivir(0.1); m.boton('Con amigos'); await m.vivir(2);
assert.equal(j.pantalla, 'jugando');
// Se pone una barricada: se pide con la tecla, la pone el servidor y llega en la foto.
assert.match(m.texto(), /Vienen en/); j.controles.giro += 0.01; m.tecla('KeyB'); await m.vivir(0.3);
for (let i = 0; i < 12 && j.hud.obras[0].no; i++) { j.controles.giro += 0.6; await m.vivir(0.25); }
m.tecla('Digit1'); await m.vivir(0.6); m.tecla('KeyB');
assert.equal(j.p.obras.length, 1); assert.equal(j.p.obras[0].clase, 'barricada'); assert.equal(j.yo.puntos, 200);
await m.vivir(8);
assert.equal(j.p.jugadores.filter((q: { zombi: number }) => !q.zombi).length, 1);
assert.ok(j.p.horda.oleada === 1 && j.p.jugadores.some((q: { zombi: number; vivo: boolean }) => q.zombi && q.vivo), 'la horda sale en línea');
assert.match(m.texto(), /Oleada 1/);
paso('zombis en línea: sala sin bots y la horda sale');
j.salir(); j.ajustes.modo = 'todos'; await m.vivir(0.4);

j.invitado = 'ZZZZZ'; await m.vivir(0.1); m.boton('Entrar'); await m.vivir(0.8);
assert.equal(j.pantalla, 'menu');
assert.match(j.nota, /ya no existe/);
paso('un enlace viejo explica qué pasó');
j.ajustes.modo = 'equipos'; await m.vivir(0.1); m.boton('Con amigos'); await m.vivir(2); assert.equal(j.pantalla, 'jugando');
j.p.puntos[0] = 7; const mapa = j.p.mundo.datos.id; s.kill('SIGTERM'); await m.vivir(1.2);
assert.equal(j.pantalla, 'jugando'); assert.equal(j.red, null); assert.equal(j.p.reglas.id, 'equipos'); assert.equal(j.p.mundo.datos.id, mapa); assert.ok(j.p.puntos.includes(7)); assert.match(m.texto(), /Sigues contra bots/);
const t2 = j.p.t; await m.vivir(0.4); assert.ok(j.p.t > t2); j.salir(); j.ajustes.modo = 'todos'; await m.vivir(0.3);
paso('si el servidor se apaga, la partida sigue contra bots con el mismo marcador');
m.boton('Con amigos'); await m.vivir(1);
assert.equal(j.pantalla, 'menu');
assert.match(j.nota, /conexión/);
paso('sin servidor vuelve al menú y lo dice');
m.boton('Contra bots'); await m.vivir(0.5);
assert.equal(j.pantalla, 'jugando');
paso('sin servidor se puede jugar contra bots');
assert.deepEqual(m.errores, []);
assert.equal(m.gl.getError(), 0);
process.exit(0);
