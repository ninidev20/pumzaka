// Vuela, salta y toma zonas en el juego compilado, sin navegador. Se corre con `bun run humo:isla`.
import assert from 'node:assert/strict';
import { abrir } from '../herramientas/mesa';

const m = await abrir(480, 270), j = m.j;
const paso = (n: string) => console.log('✓', n);
await m.pasar(0.5);
j.ajustes.modo = 'territorios'; j.jugar(); await m.pasar(0.5);
{
	const yo = j.yo, sano = () => { yo.vida = 100; yo.protegido = 2; };
	assert.equal(j.p.jugadores.length, 24); assert.equal(j.p.mundo.datos.id, 'isla'); assert.equal(j.hud.zonas.length, 5); assert.match(m.texto(), /Pueblo.*Muelle.*Mirador.*Astillero.*Barriada/);
	j.bots.splice(0);
	for (const t of ['heli', 'avion']) {
		const q = j.p.carros.find((c: { clase: string; nace: { x: number } }) => c.clase === t && Math.sign(c.nace.x) === (yo.equipo ? 1 : -1));
		q.gente.fill(0); Object.assign(yo, { x: q.x + 2 * Math.cos(q.giro), y: q.y, z: q.z - 2 * Math.sin(q.giro), vx: 0, vy: 0, vz: 0 }); await m.pasar(0.15, sano);
		assert.match(j.hud.sube, /Pilotar/); m.tecla('KeyF'); m.tecla('KeyF', false); await m.pasar(0.5, sano);
		assert.equal(yo.en, q.id); assert.equal(j.hud.carro.clase, t); assert.match(m.texto(), t === 'heli' ? /Helicóptero/ : /Avioneta/);
		m.tecla(t === 'heli' ? 'Space' : 'KeyW'); await m.pasar(t === 'heli' ? 3 : 5.5, sano); m.tecla(t === 'heli' ? 'Space' : 'KeyW', false);
		assert.ok(j.hud.carro.alto > 4, t + ' sube: ' + j.hud.carro.alto);
		m.clic(0); await m.pasar(0.4, sano); m.clic(0, false); assert.ok(yo.tiros > 0, 'la nave dispara');
		m.tecla('KeyF'); m.tecla('KeyF', false); await m.pasar(0.2, sano); assert.equal(yo.en, 0);
		m.tecla('Space'); await m.pasar(7, sano); m.tecla('Space', false); assert.ok(yo.vivo, 'el paraguas te deja sano');
	}
	const z = j.p.zonas[0]; Object.assign(yo, { x: z.x + 5, y: 0.5, z: z.z + 5, vx: 0, vy: 0, vz: 0 }); await m.pasar(9, sano);
	assert.equal(z.dueno, yo.equipo, 'tomas la zona'); assert.equal(j.hud.zonas[0].de, 'nos');
	Object.assign(yo, { vivo: false, vuelve: 3, vida: 0 }); await m.pasar(0.2); m.tecla('Digit3'); m.tecla('Digit3', false); await m.pasar(0.1); assert.equal(yo.pide, 1, 'escoges salir en el Pueblo');
	await m.pasar(3.5); assert.ok(yo.vivo); assert.ok(Math.hypot(yo.x - z.x, yo.z - z.z) < 16, 'sales en tu zona');
}
paso('territorios: vuelas las dos naves, saltas con paraguas, tomas una zona y sales en ella');
assert.deepEqual(m.errores, []);
assert.equal(m.gl.getError(), 0);
process.exit(0);
