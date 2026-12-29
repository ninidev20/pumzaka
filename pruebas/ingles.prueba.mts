// Recorre el juego en inglés y busca español que se haya quedado. `bun run humo:ingles`.
import assert from 'node:assert/strict';
import { NOMBRES } from '../src/nucleo/datos';
import en from '../src/idiomas/en.json';
import { cosas, paquetes } from './cuenta-falsa';
import { CARNAVAL } from '../src/nucleo/pase';
import { abrir } from '../herramientas/mesa';

const m = await abrir(480, 270, process.argv[2] === 'tactil', 'dist/index.html', 'https://juego.prueba/#prueba', 'en-US'), j = m.j, queda = new Map<string, string>(); let donde = '';
/** Lo que se queda en español a propósito: nombres propios de mapas, ligas, bailes, pinturas y comida. */
const PROPIOS = /^(Pumzaka|El Patio|Casco Viejo|La Quebrada|La Chatarrera|Isla Pumzaka|Don Lunes|Español|Sancocho|Raspao|Diablo rojo|Plátano maduro|Noche de estrellas|Rana dorada|Te vi|El Meneo|La Culebra|La Lancha|El Sueñito|La Licuadora|Hielo raspao|Corneta de bus|Tucán|Volcán|Dragón de papel|Neblina de Boquete|Mango con sal|Arrecife|Luciérnagas|(\d+ )?chenchenes|Historieta|Carnaval|El Culeco|Neón|Buen juego)$/;
/** Una frase en inglés puede llevar un «no» o un «con» sin ser español. */
const YA = new Set(Object.values(en)), DEL_PASE = /Viva la tuna|La Reina|La Tuna|El Trencito/g;
const mira = async () => {
	await new Promise((r) => setTimeout(r)); // el traductor corre apenas termina el cuadro
	const anda = (n: any) => { if (n.nodeType === 3) { const t = NOMBRES.reduce((s, q) => s.replaceAll(q, 'X'), n.data.trim().replace(DEL_PASE, 'X')); if (/[áéíóúñ¿¡]|\b(de|la|el|los|las|para|con|que|una|tu|en|es|tus|por|y|se|un|del|al|no|quien|cada)\b/i.test(t) && !/^No$/.test(t) && !PROPIOS.test(t) && !YA.has(t)) queda.set(t, queda.get(t) ?? donde); return; } if (n.nodeType !== 1 || /^(STYLE|SCRIPT)$/.test(n.tagName) || n.getAttribute('translate') === 'no') return; for (const a of ['aria-label', 'placeholder']) { const v = n.getAttribute(a)?.replace(DEL_PASE, 'X'); if (v && /[áéíóúñ¿¡]| (de|la|el|tu|para|con) /.test(v)) queda.set(`${a}: ${v}`, donde); } for (const h of [...n.childNodes]) anda(h); };
	anda(m.win.document.body);
};
await m.pasar(0.4); donde = 'menú'; assert.equal(m.win.document.documentElement.lang, 'en'); assert.match(m.texto(), /Play/); await mira();
for (const t of ['Free for all', 'Settings', 'Level 1']) { const b = [...m.win.document.querySelectorAll('button')].find((q: any) => q.textContent.includes(t)) as any; assert.ok(b, 'hay botón ' + t); b.click(); await m.pasar(0.2); donde = t; await mira(); if (t === 'Free for all') for (const q of [...m.win.document.querySelectorAll('.modos button')] as any[]) { q.click(); await m.pasar(0.1); await mira(); } const c = [...m.win.document.querySelectorAll('button')].filter((q: any) => /^Done$/.test(q.textContent.trim())).at(-1) as any; c?.click(); await m.pasar(0.1); }
for (const a of ['personaje', 'armas', 'baile', 'efecto', 'espray', 'carro']) { j.armario = a; await m.pasar(0.15); donde = 'armario ' + a; await mira(); } j.armario = ''; await m.pasar(0.1);
j.abrirTienda(); await m.pasar(0.2); donde = 'tienda'; await mira();
// Con sesión en la cuenta NiniDev20 y saldo: las otras pantallas de la tienda.
j.perfil.monedero = { moneda: ['chenchén', 'chenchenes'], cobra: 'Acme', abierta: true, paquetes, cosas, cuenta: { saldo: 400, cosas: [{ ...cosas[2], cuando: Date.now(), devolverHasta: Date.now() + 9e7 }, { ...cosas[3], cuando: 1, devolverHasta: 0 }], pagos: [{ monedas: 1000, quitadas: 100, centavos: 899, cuando: 2 }] } }; await m.pasar(0.2); await mira();
const toca = async (q: string) => { const b = m.win.document.querySelector('.tienda ' + q) as any; assert.ok(b, 'hay ' + q); b.click(); await m.pasar(0.2); await mira(); };
await toca('#comprar'); await toca('footer .otro'); await toca('.pintas button:nth-child(5)'); await toca('#comprar'); await toca('footer .otro'); await toca('#monedas'); await toca('.saldo .calla'); await toca('.saldo .calla'); await toca('li .calla');
// El pase: sin cuenta, con premios listos, al confirmar y al terminar.
j.verTienda = false; j.armario = ''; donde = 'pase';
const pase = { ...CARNAVAL, hoy: 7, desde: Date.now() - 6 * 864e5, hasta: Date.now() + 24 * 864e5, tiene: false, recogidos: ['l1'], listos: ['l4', 'l7'] }, base = j.perfil.monedero, con = async (q: object, cuenta: object | null = base.cuenta) => { j.perfil.monedero = { ...base, cuenta, pase: { ...pase, ...q } }; await m.pasar(0.2); await mira(); }, tocaP = async (q: string) => { const b = m.win.document.querySelector('.pase ' + q) as any; assert.ok(b, 'hay ' + q); b.click(); await m.pasar(0.15); await mira(); };
await con({ hoy: 0, recogidos: [], listos: [] }, null); j.verPase = true; await m.pasar(0.2); await mira(); await con({ listos: [] }, null); await con({}); for (let i = 1; i <= 30; i++) await tocaP(`.dias button:nth-child(${i})`); await tocaP('#conseguir'); await tocaP('footer .otro'); await con({ tiene: true, listos: ['p1'] }, { ...base.cuenta, cosas: [{ id: 'pase-1', precio: 500, cuando: 1, devolverHasta: Date.now() + 9e7 }] }); await con({ tiene: true, hoy: 31 }); j.verPase = false;
j.perfil.monedero = null; j.verTienda = false; j.armario = ''; await m.pasar(0.1);
for (const modo of ['todos', 'equipos', 'bandera', 'bola', 'swat', 'choques', 'territorios', 'ultimo', 'duos', 'zombis']) {
	j.ajustes.modo = modo; j.jugar(); donde = modo;
	for (let i = 0; i < 10; i++) { await m.pasar(1.2); await mira(); if (i === 4 && j.yo) j.yo.vida = 1; }
	if (modo === 'zombis') {
		// Todo lo que solo sale en los descansos: las mejoras, lo que se pone y la guía.
		const h = j.p.horda, y = j.yo, nada = () => { Object.assign(y, { vivo: true, vida: 90, derribo: 0, seguros: 1, protegido: 1 }); for (const q of j.p.jugadores) if (q.zombi) q.vivo = false; };
		for (let o = 1; o < 8; o++) { h.oleada = o; h.porSalir = 0; h.descanso = 12; y.puntos = o * 900; y.escoge = o; await m.pasar(0.4, nada); donde = 'mejoras ' + o; await mira(); m.tecla('Digit1'); await m.pasar(0.3, nada); donde = 'guía ' + o; await mira(); m.tecla('KeyB'); await m.pasar(0.3, nada); donde = 'poner ' + o; await mira(); m.tecla('Digit' + (1 + (o % 3))); await m.pasar(0.3, nada); for (const q of j.p.obras) q.vida = 0.4; await m.pasar(0.2, nada); await mira(); h.descanso = 0.05; await m.pasar(0.4, nada); donde = 'oleada ' + (o + 1); await mira(); j.p.obras.forEach((q: any) => (q.vida = 0)); await m.pasar(0.2, nada); await mira(); }
	}
	j.pausar(); await m.pasar(0.2); await mira(); j.seguir(); if (modo !== 'zombis') { j.p.queda = 0.05; await m.pasar(0.6); await mira(); } j.salir(); await m.pasar(0.2);
}
console.log([...queda].map(([t, d]) => `${d}: ${t}`).join('\n'));
assert.deepEqual(m.errores, []);
assert.equal(queda.size, 0, `${queda.size} textos siguen en español`);
console.log('✓ no quedó español a la vista');
process.exit(0);
