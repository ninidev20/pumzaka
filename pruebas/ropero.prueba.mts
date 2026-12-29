// Choques y el armario en el juego compilado, sin navegador. Se corre con `bun run humo:ropero`.
import assert from 'node:assert/strict';
import { abrir } from '../herramientas/mesa';
import { PERSONAJES } from '../src/juego/aspectos';

const m = await abrir(480, 270), j = m.j;
const paso = (n: string) => console.log('✓', n);
await m.pasar(0.5);

j.salir(); await m.pasar(0.2);
j.ajustes.modo = 'choques'; j.jugar(); await m.pasar(0.5);
{
	const yo = j.yo, sano = () => { yo.vida = 100; yo.protegido = 2; }, libre = (t: string) => j.p.carros.find((c: { clase: string; vuelve: number; gente: number[] }) => c.clase === t && c.vuelve <= 0 && !c.gente.some(Boolean));
	assert.equal(j.p.jugadores.length, 10); assert.equal(j.p.mundo.datos.id, 'chatarra'); assert.ok(yo.armas.includes('bazuca'));
	// Los bots esperan mientras tanto: si no, a veces te ganan el carro.
	const bots = j.bots.splice(0);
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
	j.bots.push(...bots); yo.protegido = 0; await m.pasar(20); assert.ok(j.p.jugadores.some((q: { en: number }) => q.en) || j.p.puntos[0] + j.p.puntos[1] > 0, 'los bots pelean y manejan');
}
paso('choques: te subes al pickup y al tanque, manejas, disparas y te bajas');


j.p.queda = 0.01; await m.pasar(0.6); assert.equal(j.pantalla, 'fin');
j.salir(); await m.pasar(0.2);
assert.ok(j.perfil.suelto.xp > 0, 'las partidas anteriores dejaron experiencia');
m.boton('Armario'); await m.pasar(0.3);
m.boton('Armas'); await m.pasar(0.1);
[...m.win.document.querySelectorAll('.pintas button')].at(-1).click(); await m.pasar(0.2);
assert.match(m.texto(), /Se abre en el nivel 31/);
assert.equal(j.ajustes.gala[0], 0, 'lo cerrado se prueba pero no se lleva');
m.boton('Quién');
j.perfil.libreta = { ...j.perfil.libreta, mio: { ...j.perfil.suelto, xp: 60000 } }; await m.pasar(0.1);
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
