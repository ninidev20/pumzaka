// Juega el juego compilado (dist/) de punta a punta, sin navegador. Se corre con `bun run humo`.
import assert from 'node:assert/strict';
import { abrir } from '../herramientas/mesa';
import { PERSONAJES } from '../src/juego/aspectos';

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
p.horda.oleada = 4; p.horda.porSalir = 0; p.horda.descanso = 0.1;
for (const q of p.jugadores) if (q.zombi) q.vivo = false;
let jefe = false;
await m.pasar(25, () => { sano(); jefe ||= p.jugadores.some((q: { zombi: number; vivo: boolean }) => q.zombi === 4 && q.vivo); });
assert.ok(jefe, 'sale Don Lunes');
for (const q of p.jugadores) if (!q.zombi) q.protegido = 0;
await m.pasar(150, () => { if (!p.fin) for (const q of p.jugadores) if (!q.zombi) q.vida = Math.min(q.vida, 4); });
assert.ok(p.puntos[1] > 0);
assert.equal(j.pantalla, 'fin');
assert.match(m.texto(), /Oleada/);
assert.ok(j.podio.length === 2 && j.podio.every((q: { zombi: number }) => !q.zombi), 'en el podio baila la gente, no los zombis');
paso('zombis: sale el jefe, te tumban y la partida se acaba');

j.salir(); await m.pasar(0.2);
j.ajustes.modo = 'choques'; j.jugar(); await m.pasar(0.5);
{
	const yo = j.yo, sano = () => { yo.vida = 100; yo.protegido = 2; }, libre = (t: string) => j.p.carros.find((c: { clase: string; vuelve: number; gente: number[] }) => c.clase === t && c.vuelve <= 0 && !c.gente.some(Boolean));
	assert.equal(j.p.jugadores.length, 10); assert.equal(j.p.mundo.datos.id, 'chatarra'); assert.ok(yo.armas.includes('bazuca'));
	for (const t of ['pickup', 'tanque']) {
		const q = libre(t), l = t === 'pickup' ? 1.9 : 2.3;
		Object.assign(yo, { x: q.x + l * Math.cos(q.giro), z: q.z - l * Math.sin(q.giro), vx: 0, vz: 0 }); await m.pasar(0.15, sano);
		assert.match(j.hud.sube, /Manejar/); m.tecla('KeyF'); m.tecla('KeyF', false); await m.pasar(0.5, sano);
		assert.equal(yo.en, q.id); assert.ok(j.hud.carro.maneja); assert.match(m.texto(), t === 'pickup' ? /Pickup/ : /Tanque/);
		assert.ok(Math.hypot(j.cam.x - q.x, j.cam.z - q.z) > 2, 'la cámara sale del carro');
		const [x, z] = [q.x, q.z]; m.tecla('KeyW'); await m.pasar(1.2, sano); m.tecla('KeyW', false); assert.ok(Math.hypot(q.x - x, q.z - z) > 3, 'el ' + t + ' anda');
		if (t === 'tanque') { m.clic(0); await m.pasar(0.1, sano); m.clic(0, false); assert.ok(j.hud.carro.carga < 1, 'el cañón dispara'); }
		m.tecla('KeyF'); m.tecla('KeyF', false); await m.pasar(0.3, sano); assert.equal(yo.en, 0); assert.equal(j.hud.carro, null);
	}
	yo.protegido = 0; await m.pasar(20); assert.ok(j.p.jugadores.some((q: { en: number }) => q.en) || j.p.puntos[0] + j.p.puntos[1] > 0, 'los bots pelean y manejan');
}
paso('choques: te subes al pickup y al tanque, manejas, disparas y te bajas');


j.salir(); await m.pasar(0.2);
assert.ok(j.perfil.suelto.xp > 0, 'las partidas anteriores dejaron experiencia');
m.boton('Armario'); await m.pasar(0.3);
m.boton('Armas'); await m.pasar(0.1);
[...m.win.document.querySelectorAll('.pintas button')].at(-1).click(); await m.pasar(0.2);
assert.match(m.texto(), /Se abre en el nivel 31/);
assert.equal(j.ajustes.gala[0], 0, 'lo cerrado se prueba pero no se lleva');
m.boton('Quién');
j.perfil.suelto = { ...j.perfil.suelto, xp: 60000 }; await m.pasar(0.1);
assert.equal(j.armario, 'personaje');
m.boton(PERSONAJES[3].nombre); await m.pasar(0.1);
assert.equal(j.ajustes.aspecto % 4, 3);
m.boton('Armas'); await m.pasar(0.2);
[...m.win.document.querySelectorAll('.pintas button')][3].click(); await m.pasar(0.2);
assert.equal(j.ajustes.gala[0], 3);
for (const [hoja, cosa, i, n] of [['Baile', 'La Licuadora', 6, 4], ['Efecto', 'Pixelazo', 7, 4], ['Espray', 'Rana dorada', 8, 1], ['Carro', 'Jaguar', 9, 3], ['Carro', 'Tamborera', 10, 2]] as const) { m.boton(hoja); await m.pasar(0.2); [...m.win.document.querySelectorAll('.dentro button')].find((q: { textContent: string }) => q.textContent.includes(cosa))!.click(); await m.pasar(2); assert.equal(j.ajustes.gala[i], n); }
m.boton('Listo'); await m.pasar(0.2);
assert.equal(j.armario, '');
j.ajustes.modo = 'equipos'; j.ajustes.mapa = 'patio'; j.jugar(); await m.pasar(0.5);
assert.deepEqual([...j.yo.gala], [3, 0, 0, 0, 0, 0, 4, 4, 1, 3, 2]);
j.controles.alza = -1.2; await m.pasar(0.2, () => { j.yo.vida = 100; });
m.tecla('KeyX'); await m.pasar(0.1); m.tecla('KeyX', false);
assert.equal(j.esc.pegados.size, 1);
paso('armario: te vistes, entras con eso puesto y pintas el piso');

assert.equal(m.gl.getError(), 0);
assert.deepEqual(m.errores, []);
paso('sin errores de WebGL ni promesas rotas');
process.exit(0);
