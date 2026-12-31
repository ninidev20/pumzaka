// Une todo: el reloj, la partida, los controles, el sonido y lo que muestra la interfaz.
import { conAmigos, miSala } from './amigos';
import { empezoPartida } from './latido';
import { Bot, COMPANERO, NIVELES } from '../nucleo/bot';
import { Caminos } from '../nucleo/caminos';
import { aLaMano, artillero, bando, boca, carroDe, contraCarro, guardado, tipoDe, type Carro, type ClaseCarro } from '../nucleo/carros';
import { ARMAS, CANON, DT, FERIA, FIJA, mochila, NOMBRES, VIDA, type TipoArma } from '../nucleo/datos';
import { Mundo } from '../nucleo/mapa';
import { MAPAS, mapasDe } from '../nucleo/mapas';
import { cargaDe, enCasa } from '../nucleo/objetivos';
import { dentro, enTierra, segura } from '../nucleo/zonas';
import { AFUERA } from '../nucleo/vuelo';
import { MODOS, zombisDe } from '../nucleo/reglas';
import { Sorteo } from './sorteo';
import { altoOjos, apertura, armaDe, avanzar, contraCuerpo, crearPartida, enemigos, enMira, meter, recargaDe, rumbo, tabla, TODOS, type Entrada, type Jugador, type Partida } from '../nucleo/partida';
import { giroCorto, hacia, mezclar, topar } from '../motor/mates';
import { ADORNOS } from '../motor/adornos';
import { Pintor, type Camara } from '../motor/pintor';
import { Perfil } from './perfil.svelte';
import { cargarAjustes, guardarAjustes, type Ajustes } from './ajustes';
import { Ajuste, calidadInicial, esSoftware, ESCALAS, resolucion, TOPES } from './calidad';
import { DETALLES, DetalleProgresivo, permiteDetalle, urlDetalle, type Detalle } from './detalle';
import { Controles, type Aparato } from './controles';
import { BORDES, Escenario } from './escenario';
import { callarMotores, despertar, dormir, motor, oir, ponerVolumen, llover, sonar, tamborera } from './sonido';
import type { ColaDe } from '../nucleo/ligas';
import { FRASES, type Cambio } from '../red/cable';
import { cuentas, enchufar, servidor } from '../red/enchufe';
import { Linea } from '../red/linea';
import { dondePintar, ESPRAY, G, GENTE, TIPOS, type Gala } from '../nucleo/galas';
import { enMuestra } from '../nucleo/pase';
import { Cuaderno, vestible } from '../nucleo/progreso';
import { Manada } from '../nucleo/manada';
import { cambio } from '../nucleo/ultimo';
import { CARTAS, carta, mano } from '../nucleo/cartas';
import { ARREGLA, CLASES_OBRA, noPone, OBRAS } from '../nucleo/obras';
import { gente, nivelDe, noCompra, precioDe, puestoCerca, TALLER, temaDe, TEMAS, VENTAS, type Venta } from '../nucleo/zombis';
import luzCasco from '../arte/luz-casco.webp';
import luzChatarra from '../arte/luz-chatarra.webp';
import luzIsla from '../arte/luz-isla.webp';
import luzPatio from '../arte/luz-patio.webp';
import luzSelva from '../arte/luz-selva.webp';

const LUCES: Record<string, string> = { patio: luzPatio, casco: luzCasco, selva: luzSelva, chatarra: luzChatarra, isla: luzIsla };
export type Pantalla = 'cargando' | 'menu' | 'entrando' | 'jugando' | 'pausa' | 'fin' | 'error';
export interface Fila { id: number; nombre: string; bajas: number; muertes: number; yo: boolean; aspecto: number; bot: boolean; equipo: number; /** En Último en pie, de qué lugar quedó; 0 si sigue. */ lugar?: number }
/** Algo que se señala en pantalla aunque esté detrás de una pared. */
export interface Marca { k: string; x: number; y: number; tipo: 'aliado' | 'bandera' | 'bola' | 'base' | 'auxilio' | 'puesto' | 'zona'; /** De nadie todavía. */ libre?: boolean; mio: boolean; lejos: number; texto: string; borde: boolean }
const POR_QUE: Record<string, string> = { red: 'Se perdió la conexión con el servidor.', version: 'Hay una versión nueva. Recarga la página para jugar en línea.', llena: 'Esa partida ya está llena.', 'no-existe': 'Esa partida ya no existe.', lleno: 'El servidor está lleno. Prueba en un rato.', mal: 'El servidor no entendió a tu navegador. Recarga la página.', quieto: 'Saliste de la partida por estar quieto un buen rato.', cuenta: 'Para jugar en las ligas hace falta entrar con tu cuenta.', anulada: 'Alguien se fue apenas empezó, así que esa partida no contó para nadie más.', horario: 'Las ligas están cerradas a esta hora. Mira el horario en Ligas.', reinicio: 'El servidor se está actualizando. Vuelve en un minuto; contra bots sí puedes jugar ya.', acabo: 'Seguiste buscando en otra pestaña.' };
const falta = (m: number) => (m < 60 ? `${m} ${m === 1 ? 'minuto' : 'minutos'}` : m < 1440 ? `${Math.ceil(m / 60)} horas` : 'un día');
const SERIES = ['', '', 'Doble pum', 'Triple pum', '¡PUMZAKA!'];

export interface ZonaHud { nombre: string; /** De quién es, visto por ti. */ de: 'nos' | 'ellos' | ''; /** De -1, toda de ellos, a 1, toda tuya. */ va: number; /** Puedes salir ahí. */ sale: boolean }
/** Lo que se dibuja en el mapita. */
export interface Mapita { x: number; z: number; giro: number; /** Los de tu equipo. */ amigos: [number, number][]; seco: [number, number, number] | null; sigue: [number, number, number] | null; zonas: { x: number; z: number; r: number; de: string }[] }
export interface VolanteHud { clase: ClaseCarro; alto: number; tanque: boolean; maneja: boolean; artilla: boolean; vida: number; v: number; turbo: number; carga: number; libre: boolean; /** Dónde apunta de verdad el cañón, en porcentaje de la pantalla. */ x: number; y: number }

export class Juego {
	pantalla = $state<Pantalla>('cargando');
	aviso = $state('');
	aparato = $state<Aparato>('teclado');
	ajustes = $state<Ajustes>(cargarAjustes());
	hud = $state({
		vida: 100, balas: 0, cargador: 1, arma: 0, armas: [] as TipoArma[], recarga: 0, bajas: 0, puesto: 1, meta: 25, queda: 0, mejor: 0,
		cruz: 8, mira: 0, lupa: false, objetivo: '', muerto: false, vuelve: 0, verdugo: '', con: '', baile: false, celebra: false, protegido: false, agachado: false, granadas: 0, equipos: false, nuestros: 0, ellos: 0, lema: '', cuenta: 'bajas', carga: '', modo: 'todos',
		horda: false, puntos: 0, vidaMax: 100, tumbado: 0, ayuda: 0, sola: false, mejorada: 0, jefe: 0, compra: null as { nombre: string; precio: number; que: string; no: string } | null,
		/** Zombis: segundos de descanso, lo que viene, las tres mejoras para escoger, lo que se puede poner y qué conviene comprar. */
		descanso: 0, viene: '', cartas: [] as { n: number; nombre: string; que: string; va: number }[], obras: [] as { nombre: string; que: string; precio: number; no: string }[], guia: null as { nombre: string; que: string; falta: number; lejos: number; giro: number } | null,
		/** El carro en el que vas, y el que tienes a la mano. */
		carro: null as VolanteHud | null, sube: '',
		/** Las cinco zonas, en cuál estás parado (-1 en ninguna) y dónde pediste salir: -1 sola, 0 la base, 1 en adelante una zona. */
		zonas: [] as ZonaHud[], enZona: -1, pide: -1,
		/** La bazuca fijando una nave: cuánto lleva, de 0 a 1, y dónde está. Y si a ti te viene siguiendo un cohete. */
		fija: 0, fijaX: 50, fijaY: 50, sigue: false, cae: false,
		/** Último en pie: cuántos van juntos (0 en los demás modos), los que quedan, si el aguacero está cerrando y si te está cayendo. */
		grupo: 0, escudo: 0, vivos: 0, eran: 0, cierra: false, mojado: false, aire: false, lugar: 0,
		/** El arma del piso que puedes tomar a cambio de la tuya, y a quién estás viendo si ya quedaste fuera. */
		cambia: '', viendo: ''
	});
	marcas = $state.raw<Marca[]>([]);
	mapita = $state.raw<Mapita | null>(null);
	get mundo() { return this.p.mundo; }
	/** Avisos del objetivo: quién agarró qué. */
	avisos = $state<{ k: number; texto: string; bueno: boolean }[]>([]);
	ganaron = $state(0);
	feed = $state<{ k: number; de: string; a: string; arma: string; cabeza: boolean; mio: boolean; mia: boolean }[]>([]);
	golpes = $state<{ k: number; cabeza: boolean; mata: boolean }[]>([]);
	numeros = $state<{ k: number; n: number; x: number; y: number; cabeza: boolean }[]>([]);
	heridas = $state<{ k: number; giro: number }[]>([]);
	cartel = $state<{ k: number; titulo: string; sub: string } | null>(null);
	verTabla = $state(false);
	filas = $state<Fila[]>([]);
	medida = $state({ listo: 0, tiro: 0, fps: 0, escala: 1 });
	pistas = $state(true);
	/** Veces que el navegador o la app nos quitó un dedo a medio arrastre. */
	robados = $state(0);
	/** Lo que hay que saber de la partida en línea; `null` si juegas contra bots en tu aparato. */
	red = $state<{ estado: Linea['estado']; sala: string; privada: boolean; ping: number; espera: number; otra: number; hay: number; van: number } | null>(null);
	/** En qué cola de las ligas se juega; `null` en las partidas de siempre. */
	deLiga = $state<ColaDe | null>(null);
	/** Cómo te dejó en la tabla la partida que acaba de terminar. */
	cambio = $state.raw<Cambio | null>(null);
	/** Si esta página sabe a qué servidor conectarse. */
	readonly hayServidor = servidor();
	/** La partida de quien te pasó el enlace. */
	invitado = $state((/^#sala=([A-Za-z0-9]{5})$/.exec(location.hash)?.[1] ?? '').toUpperCase());
	/** Llegó desde su lista de amigos: el botón de jugar abre una partida para invitar. */
	paraAmigos = $state(conAmigos());
	/** En la liga no se invita; en las demás, los bots le dejan el puesto a quien llegue. */
	private paraEntrar(l: Linea) { if (this.linea === l && !l.liga && l.sala) miSala({ codigo: l.sala, gente: l.gente.filter((q) => !q.bot && !q.zombi).length, caben: l.p.reglas.plazas }); }
	/** Un aviso corto en el menú. */
	nota = $state('');
	dichos = $state<{ k: number; de: string; que: string }[]>([]);
	verFrases = $state(false);
	/** El menú de barricadas, torretas y trampas está abierto. */
	poniendo = $state(false);
	callados = $state<number[]>([]);
	reportados = $state<number[]>([]);
	private linea: Linea | null = null;
	readonly perfil: Perfil;
	/** Anota lo que haces, salvo cuando lo anota el servidor en tu cuenta. */
	private cuaderno: Cuaderno | null = null;

	readonly controles: Controles;
	private pintor!: Pintor;
	private esc!: Escenario;
	private p!: Partida;
	private bots: Bot[] = [];
	private manada = new Manada();
	private yo: Jugador | null = null;
	private antes = 0;
	private acumulado = 0;
	private k = 0;
	private cuadro = 0;
	private ajuste = new Ajuste();
	private detalle = new DetalleProgresivo();
	private detalleSoftware = false;
	private detalleIndice = 0;
	private detallePeticion: AbortController | null = null;
	private detalleListo: { ficha: Detalle; imagen: ImageBitmap } | null = null;
	private detalleSubidas = 0;
	private detalleEleccion = '';
	private nivel: 'alta' | 'media' | 'baja' = 'media';
	private cam: Camara = { x: 0, y: 2, z: 8, giro: 0, alza: 0, ladeo: 0, fov: 1.1 };
	/** Retroceso pendiente de sentir y el que hay que devolver. */
	private empujeA = 0; private empujeG = 0; private devuelve = 0; private sinTirar = 9;
	private ojos = 1.6; private saltoCam = 0; private ladeo = 0; private aumento = 1;
	private tercera = 0;
	private serie = 0; private ultimaBaja = -99;
	private origenes: { k: number; x: number; z: number; t: number }[] = [];
	private inicioJugar = 0;
	private semilla = (Date.now() & 0xffffff) | 1;
	private verdugo = 0;
	private listo = false;
	private tiempoMenu = 0;
	private gl!: WebGLRenderingContext;

	constructor(private lienzo: HTMLCanvasElement) {
		this.perfil = new Perfil(cuentas(), () => this.ajustes, (a) => { Object.assign(this.ajustes, a); this.abotonar(); this.aplicar(false); });
		if (this.escaparate) this.perfil.monedero = enMuestra();
		this.abotonar();
		void this.perfil.buscarNini();
		// Volver con «atrás» desde la página de la cuenta trae esta misma página dormida.
		addEventListener('pageshow', (e) => { if ((e as PageTransitionEvent).persisted) void this.perfil.buscarNini(); });
		this.controles = new Controles(lienzo, () => this.ajustes, {
			suelta: () => { if (this.pantalla === 'jugando') this.pausar(); },
			pausa: () => (this.pantalla === 'jugando' ? this.pausar() : this.pantalla === 'pausa' ? this.seguir() : undefined),
			espray: () => this.pintar(),
			frases: () => { if (this.red && this.pantalla === 'jugando') this.verFrases = !this.verFrases; },
			pone: () => { if (this.hud.horda) this.abrirObras(); else this.controles.tocar('baila'); },
			numero: (n) => { if (!this.verFrases && this.hud.horda && !this.hud.muerto && n < 3) { if (this.hud.cartas.length) { this.escogerCarta(n); return true; } if (this.poniendo) { this.ponerObra(n); return true; } } if (this.hud.muerto && this.hud.zonas.length && !this.verFrases) { if (n <= this.hud.zonas.length + 1) this.salirEn(n - 1); return true; } if (!this.verFrases) return false; if (n < FRASES.length) this.decir(n); this.verFrases = false; return true; },
			tabla: (v) => { this.verTabla = v; if (v) this.hacerTabla(); },
			aparato: (a) => (this.aparato = a)
		});
		if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) this.controles.usa('tactil');
		const gl = lienzo.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'high-performance', stencil: false }) as WebGLRenderingContext | null;
		if (!gl) { this.pantalla = 'error'; this.aviso = 'Este navegador no tiene WebGL encendido, y Pumzaka lo necesita para dibujar.'; return; }
		this.gl = gl;
		lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.pantalla = 'error'; this.aviso = 'La tarjeta de video se reinició. Recarga la página para seguir.'; });
		const info = gl.getExtension('WEBGL_debug_renderer_info'), gpu = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
		this.detalleSoftware = esSoftware(gpu);
		this.nivel = calidadInicial(gpu, this.aparato === 'tactil', navigator.hardwareConcurrency || 4);
		this.pintor = new Pintor(gl);
		this.esc = new Escenario(this.pintor);
		this.ponerMapa('patio');
		this.nuevaVitrina();
		document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.pantalla === 'jugando') this.pausar(); dormir(); } else if (this.pantalla !== 'cargando') this.antes = 0; });
		this.aplicar();
		requestAnimationFrame((t) => this.vuelta(t));
	}

	mapa = '';
	private mundos = new Map<string, Mundo>();
	private rutas = new Map<string, Caminos>();
	private ponerMapa(id: string) {
		if (id === this.mapa) return;
		this.mapa = id;
		const m = this.mundoDe(id);
		this.pintor.ponerMapa(m);
		const img = new Image();
		img.onload = () => { if (this.mapa === id) this.pintor.ponerLuz(img); };
		// La luz de los demás mapas viene al final de la página: si todavía no llega, se espera.
		const pon = () => { const l = LUCES[id]; img.src = l.startsWith('luz:') ? (document.getElementById(l)?.textContent ?? '') : l; };
		if (LUCES[id].startsWith('luz:') && !document.getElementById(LUCES[id])) addEventListener('DOMContentLoaded', pon, { once: true }); else pon();
		// La ciudad y los adornos llegan un instante después del primer cuadro.
		this.pintor.quitarAdornos();
		setTimeout(() => { if (this.mapa !== id) return; this.pintor.extra = this.pintor.malla(ADORNOS[id].cerca(m.datos)); this.pintor.fondo = this.pintor.malla(ADORNOS[id].lejos()); this.pintor.ponerPedazos(ADORNOS[id].pedazos?.(m.datos) ?? []); }, 30);
	}

	private mundoDe(id: string) { let m = this.mundos.get(id); if (!m) this.mundos.set(id, (m = new Mundo(MAPAS[id]()))); return m; }
	/** Por dónde caminan los bots. Solo se arma si van a pensar aquí; en línea piensan en el servidor. */
	private get caminos() { let c = this.rutas.get(this.mapa); if (!c) this.rutas.set(this.mapa, (c = new Caminos(this.mundoDe(this.mapa)))); return c; }

	/** El menú: tú al frente y, detrás, bots que ya están peleando. */
	private nuevaVitrina() {
		this.ponerMapa('patio');
		this.p = crearPartida(this.caminos.mundo, { ...TODOS, meta: 9999, segundos: 1e9 }, this.semilla++);
		this.esc.limpiar();
		this.bots = [];
		for (let i = 0; i < 6; i++) this.meterBot(i + 1);
		this.armario = '';
		const v = meter(this.p, '', false, this.ajustes.aspecto);
		this.p.jugadores.pop();
		Object.assign(v, { gala: $state.snapshot(this.ajustes.gala), x: 1.3, y: 0, z: 2.5, giro: Math.PI + 0.3, alza: 0, vivo: true, protegido: 0, suelo: true });
		this.esc.vitrina = v;
		this.yo = null;
	}
	private meterBot(i: number, dif: Ajustes['dificultad'] = 'normal') {
		const usados = this.p.jugadores.map((j) => j.nombre), z = this.p.azar;
		const j = meter(this.p, z.de(NOMBRES.filter((n) => !usados.includes(n))), true, GENTE[(i * 5 + (this.semilla % 3)) % 12], mochila([z.de(['metralleta', 'metralleta', 'rifle', 'escopeta'] as const), z.de(['sniper', 'bazuca', 'escopeta'] as const), 'pistola']));
		// Mezcla: casi todos del nivel escogido y alguno distinto, para que no se sientan clones.
		const orden = ['suave', 'normal', 'bravo'] as const, n = topar(orden.indexOf(dif) + (i % 4 === 3 ? -1 : 0), 0, 2);
		this.bots.push(new Bot(j.id, this.p.horda ? COMPANERO : NIVELES[orden[n]], this.semilla * 31 + i));
	}

	private sorteo = new Sorteo();
	/** `fijo`: se juega lo escogido aunque esté puesto «lo que sea». */
	jugar(fijo = false) {
		// Si viene de una en línea que se cortó, es la misma partida. La del estreno cuenta cuando la persona se mueve.
		if (!this.linea && !this.estreno) empezoPartida();
		despertar();
		this.colgar();
		this.inicioJugar = performance.now();
		this.medida.tiro = 0;
		const azar = this.ajustes.azar && !fijo; if (azar) this.ajustes.modo = this.sorteo.modo();
		const modo = this.ajustes.modo, l = mapasDe(modo);
		this.ponerMapa(azar ? this.sorteo.mapa(l) : l.includes(this.ajustes.mapa) ? this.ajustes.mapa : l[this.semilla % l.length]);
		this.manada = new Manada();
		if (MODOS[modo].carros) void this.caminos.carros;
		this.p = crearPartida(this.caminos.mundo, modo === 'zombis' ? zombisDe(this.ajustes.dificultad) : MODOS[modo], this.semilla++);
		this.esc.limpiar();
		this.esc.vitrina = null;
		this.bots = [];
		this.yo = meter(this.p, this.ajustes.nombre.trim() || 'Tú', false, this.ajustes.aspecto, azar ? this.sorteo.armas() : this.ajustes.armas);
		this.yo.gala = $state.snapshot(this.ajustes.gala);
		this.cuaderno = new Cuaderno(this.p, this.yo.id);
		for (let i = 0; i < (modo === 'zombis' ? this.ajustes.compas : MODOS[modo].plazas - 1); i++) this.meterBot(i + 1, this.ajustes.dificultad);
		this.arrancar();
	}
	/** Pantalla limpia y manos a la obra: igual contra bots que en línea. */
	private arrancar() {
		this.perfil.ganancia = null;
		const yo = this.yo!;
		this.feed = []; this.golpes = []; this.numeros = []; this.heridas = []; this.cartel = null; this.origenes = [];
		this.avisos = []; this.marcas = []; this.pistas = true;
		Object.assign(this.hud, { equipos: this.p.reglas.equipos, lema: this.p.reglas.lema, cuenta: this.p.reglas.cuenta, modo: this.p.reglas.id, horda: !!this.p.horda, cartas: [], obras: [], guia: null, descanso: 0, compra: null, tumbado: 0, jefe: 0, carro: null, sube: '', zonas: [], enZona: -1, pide: -1, fija: 0, sigue: false, cae: false, grupo: this.p.reglas.grupo ?? 0, cierra: false, mojado: false, lugar: 0, cambia: '', viendo: '' });
		this.mapita = null; this.viendo = 0; this.fuera = 0; this.esc.lluvia = 0;
		this.afuera = 0; this.quietaMira = 0;
		this.serie = 0; this.verdugo = 0; this.pinto = -9999; this.verTabla = false; this.tercera = 0;
		this.mirarComo(yo);
		if (this.p.ultimo) this.controles.alza = -0.4;
		this.acumulado = 0;
		this.pantalla = 'jugando';
		this.controles.activo = true;
		this.controles.soltarTodo();
		this.controles.atrapar();
		sonar('aparece', 0.6);
	}
	/** Entra a una partida en línea: la de un enlace, una propia para invitar o la primera con puesto. */
	entrarEnLinea(como: { sala?: string; crear?: boolean; liga?: ColaDe } = {}) {
		despertar();
		if (this.ajustes.azar && !como.sala && !como.liga) this.ajustes.modo = this.sorteo.modo();
		this.colgar();
		this.nota = '';
		this.inicioJugar = performance.now();
		this.medida.tiro = 0;
		this.pantalla = 'entrando';
		this.red = { estado: 'conectando', sala: '', privada: false, ping: 0, espera: 0, otra: 0, hay: 0, van: 0 };
		this.deLiga = como.liga ?? null; this.cambio = null;
		this.callados = []; this.reportados = []; this.dichos = [];
		// El mouse se pide aquí porque el navegador solo lo presta justo después de un clic.
		// En la fila no, porque la espera puede ser larga y hay que poder cancelar.
		if (!como.liga) this.controles.atrapar();
		const l: Linea = new Linea(enchufar(this.hayServidor), { nombre: this.ajustes.nombre.trim(), aspecto: this.ajustes.aspecto, gala: $state.snapshot(this.ajustes.gala), armas: $state.snapshot(this.ajustes.armas) as TipoArma[], modo: this.ajustes.modo, azar: this.ajustes.azar, sesion: this.perfil.sesion, ...como }, (mapa) => this.mundoDe(mapa), {
			empieza: () => {
				if (this.linea !== l) return;
				empezoPartida();
				this.p = l.p; this.yo = l.yo; this.bots = [];
				this.cuaderno = this.perfil.sesion || !l.yo ? null : new Cuaderno(l.p, l.yo.id);
				this.ponerMapa(l.p.mundo.datos.id);
				this.esc.limpiar(); this.esc.vitrina = null;
				Object.assign(this.red!, { sala: l.sala, privada: l.privada });
				this.paraAmigos = false; this.paraEntrar(l);
				if (l.privada) history.replaceState(null, '', '#sala=' + l.sala);
				this.deLiga = l.liga;
				this.controles.soloDedos = l.liga === 'dedos';
				this.arrancar();
				if (l.liga) { document.title = document.hidden ? '¡Ya empezó! · Pumzaka' : 'Pumzaka'; if (this.aparato === 'teclado' && !this.controles.atrapado) this.avisar('Haz clic para agarrar la mira', false); }
			},
			termina: () => {},
			fila: (hay, van) => { if (this.linea !== l || !this.red) return; this.red.hay = hay; this.red.van = van; document.title = `Buscando rivales, ${hay} de 8 · Pumzaka`; },
			rango: (c) => { if (this.linea === l) this.cambio = c; },
			estado: (e, por, minutos) => {
				if (this.linea !== l || !this.red) return;
				this.red.estado = e;
				this.red.otra = l.otra;
				// La sala de liga se apaga sola: quien está viendo cómo quedó se puede quedar mirando.
				if (e === 'cerrada' && por === 'acabo' && this.pantalla === 'fin') { this.linea = null; this.red = null; this.verFrases = false; return; }
				// Se cayó o se está actualizando: la partida sigue aquí mismo, contra bots.
				if (e === 'cerrada' && ['red', 'no-existe', 'reinicio'].includes(por ?? 'red') && !l.liga && l.p && !l.p.fin && (this.pantalla === 'jugando' || this.pantalla === 'pausa')) { this.seguirSolo(l, por === 'reinicio'); return; }
				// Quería jugar con quien fuera y no hubo cómo entrar: juega igual, contra bots.
				if (e === 'cerrada' && ['red', 'lleno'].includes(por ?? 'red') && this.pantalla === 'entrando' && !como.sala && !como.crear && !como.liga) { this.linea = null; this.jugar(true); this.avisar('Ahora mismo no hay juego en línea. Vas contra bots mientras tanto', false); return; }
				if (e === 'cerrada') { this.nota = por === 'castigo' ? `Te fuiste de una partida de liga. Puedes buscar otra en ${falta(minutos ?? 1)}.` : POR_QUE[por ?? 'red'] ?? POR_QUE.red; if (por === 'no-existe' || por === 'llena') this.invitado = ''; this.salir(); }
			},
			frase: (id, n) => { if (this.callados.includes(id) || !FRASES[n]) return; const j = l.gente.find((q) => q.id === id), k = this.k0++; if (!j) return; this.dichos = [...this.dichos.slice(-3), { k, de: id === l.yo?.id ? 'Tú' : j.nombre, que: FRASES[n] }]; setTimeout(() => (this.dichos = this.dichos.filter((d) => d.k !== k)), 5000); },
			espray: (id, n, p) => { if (this.linea !== l || this.callados.includes(id)) return; this.esc.pegar(id, n, p); sonar('espray', 0.5, p); },
			gano: (g, p) => this.perfil.gano(g, p),
			gente: () => { this.paraEntrar(l); if (this.linea === l && this.pantalla !== 'fin') this.p = l.p; },
			corrige: (x, y, z) => { if (l.yo) { const v = this.esc.vista(l.yo); v.ax += x; v.ay += y; v.az += z; } }
		});
		this.linea = l;
	}
	/** La partida en línea se cortó: sigue en este aparato con el mismo modo, mapa y marcador. */
	private seguirSolo(l: Linea, avisado: boolean) {
		const v = l.p!, yo = l.yo, { modo, mapa } = this.ajustes, pausado = this.pantalla === 'pausa', mira = { giro: this.controles.giro, alza: this.controles.alza };
		this.ajustes.modo = v.reglas.id; this.ajustes.mapa = v.mundo.datos.id;
		try { this.jugar(true); } finally { this.ajustes.modo = modo; this.ajustes.mapa = mapa; }
		const p = this.p, nuevo = this.yo!;
		if (yo && yo.equipo >= 0 && yo.equipo !== nuevo.equipo) p.puntos = [v.puntos[1], v.puntos[0]] as typeof p.puntos; else if (!p.horda) p.puntos = [...v.puntos] as typeof p.puntos;
		if (yo && !p.ultimo && !p.horda) { Object.assign(nuevo, { bajas: yo.bajas, muertes: yo.muertes }); p.queda = Math.max(60, v.queda); if (yo.vivo && !yo.en) { Object.assign(nuevo, { x: yo.x, y: yo.y, z: yo.z, giro: yo.giro }); Object.assign(this.controles, mira); } }
		this.avisar(avisado ? 'El servidor se está actualizando. Sigues contra bots' : 'Se cayó la conexión. Sigues contra bots', false);
		if (pausado) this.pausar();
	}
	/** Cierra el cuaderno y suma lo hecho, aunque te vayas a mitad de partida. */
	private pagar() { const c = this.cuaderno; this.cuaderno = null; if (c && this.p) void this.perfil.partida(c.cierra(this.p)); }
	/** Quita de encima lo que tu nivel todavía no abre. */
	private abotonar() { const q = vestible(this.perfil?.nivel.nivel ?? 1, this.ajustes.aspecto, $state.snapshot(this.ajustes.gala), this.perfil?.compradas); this.ajustes.aspecto = q.aspecto; this.ajustes.gala = q.gala; }
	/** Suelta la partida en línea, si hay. */
	private colgar() { this.pagar(); if (this.linea && this.perfil.sesion) setTimeout(() => { void this.perfil.refresca(); if (this.perfil.ligas) void this.perfil.verLigas(); }, 1200); this.linea?.salir(); this.linea = null; this.red = null; this.verFrases = false; this.controles.soloDedos = false; this.deLiga = null; this.cambio = null; document.title = 'Pumzaka'; }
	private pinto = -9999;
	/** Deja tu espray en la pared de enfrente. En línea lo decide el servidor. */
	pintar() {
		const yo = this.yo;
		if (!yo?.vivo || this.pantalla !== 'jugando' || this.p.t - this.pinto < ESPRAY.cada * 60) return;
		const q = dondePintar(this.p.mundo, { x: yo.x, y: yo.y, z: yo.z, alto: yo.alto, giro: this.controles.giro, alza: this.controles.alza });
		if (!q) { this.avisar('Acércate a una pared para pintar', false); return; }
		this.pinto = this.p.t;
		if (this.linea) this.linea.espray(); else { this.esc.pegar(yo.id, yo.gala[G.espray], q); sonar('espray', 0.5); }
	}
	/** Qué se está mirando en el armario; vacío es el menú normal. */
	armario = $state<'' | 'personaje' | 'armas' | 'baile' | 'efecto' | 'espray' | 'carro'>('');
	verMueble = $state<ClaseCarro>('pickup');
	verTienda = $state(false);
	verPase = $state(false);
	/** La página se armó para enseñar la vitrina, sin servidor y sin vender. */
	readonly escaparate = (import.meta as { env?: Record<string, string> }).env?.VITE_ESCAPARATE === '1';
	/** Por dónde abre la tienda y qué decir al abrir. */
	alAbrir: { paso: 'ver' | 'monedas'; dice: string } = { paso: 'ver', dice: '' };
	/** Sube cuando llega el arte, para que las pantallas se vuelvan a pintar. */
	arte = $state(0);
	abrirTienda() { this.armario = 'armas'; this.verTienda = true; }
	/** Se vuelve de entrar a la cuenta con `?tienda`, y de pagar monedas con `?monedas`. */
	private async alVolver() {
		const u = new URL(location.href), pago = u.searchParams.has('monedas'), tienda = u.searchParams.has('tienda');
		const trae = this.perfil.traerNini(() => { this.esc?.repintar(); this.arte++; });
		if (!pago && !tienda) return;
		// La cuenta siempre devuelve a la tienda; si se salió desde el pase, se vuelve ahí.
		let pase = false; try { pase = !pago && sessionStorage.getItem('pumzaka.pase') === 'si'; sessionStorage.removeItem('pumzaka.pase'); } catch { /* sin memoria: a la tienda */ }
		u.searchParams.delete('monedas'); u.searchParams.delete('tienda'); history.replaceState(null, '', u.pathname + u.search + u.hash);
		this.nota = pago ? 'Revisando tu pago' : pase ? 'Abriendo el pase' : 'Abriendo la tienda';
		let habia = 0; try { habia = Number(sessionStorage.getItem('pumzaka.pagos') ?? 0) || 0; sessionStorage.removeItem('pumzaka.pagos'); } catch { /* sin memoria: se cuenta desde cero */ }
		await trae;
		const n = pago ? await this.perfil.esperarMonedas(habia) : 0, m = this.perfil.monedero;
		this.nota = '';
		if (pase && this.perfil.pase && this.pantalla === 'menu') { this.verPase = true; return; }
		if (!this.perfil.hayTienda || this.pantalla !== 'menu') return;
		this.alAbrir = { paso: 'ver', dice: !pago ? '' : n ? `Llegaron ${n} ${m!.moneda[1]}` : 'Tu pago todavía no llega. Puede tardar unos minutos: si ya pagaste, no pagues otra vez.' };
		this.abrirTienda();
	}
	pitar(n: number) { despertar(); sonar('bocina' + n, 0.5); }
	verArma = $state<TipoArma>('metralleta');
	/** Algo que todavía no has abierto y te estás probando en el armario: no se lleva a la partida. */
	prueba = $state.raw<{ aspecto: number; gala: Gala } | null>(null);
	probar(p: { aspecto?: number; gala?: Gala }) { this.prueba = { aspecto: this.ajustes.aspecto, gala: $state.snapshot(this.ajustes.gala), ...p }; this.muestraEfecto = 0; const v = this.esc.vitrina; if (v?.baile) v.baile = 0.01; }
	private lucir() {
		const v = this.esc.vitrina, a = this.prueba ?? this.ajustes, q = this.armario;
		if (!v) return;
		if (!q) this.prueba = null;
		v.aspecto = a.aspecto; if (this.prueba) v.gala = this.prueba.gala; else if (v.gala[G.efecto] !== a.gala[G.efecto] || v.gala[G.baile] !== a.gala[G.baile]) v.gala = $state.snapshot(this.ajustes.gala);
		v.giro = Math.PI + (q && this.lienzo.clientWidth > this.lienzo.clientHeight ? -0.34 : 0.3);
		this.esc.enPase = this.verPase;
		this.esc.muestra = q === 'armas' ? { arma: this.verArma, pinta: a.gala[TIPOS.indexOf(this.verArma)] } : q === 'espray' ? { espray: a.gala[G.espray] } : q === 'carro' ? { carro: this.verMueble, pinta: a.gala[G.carro] } : null;
		if (q === 'baile') { if (v.baile <= 0) v.baile = 0.01; } else if (q) v.baile = 0;
	}
	/** Dónde quieres volver: -1 donde convenga, 0 tu base, 1 en adelante una zona tuya. */
	salirEn(n: number) { if (n > 0 && !this.hud.zonas[n - 1]?.sale) return; this.hud.pide = n; if (this.linea) this.linea.nace(n); else if (this.yo) this.yo.pide = n; }
	decir(n: number) { this.linea?.frase(n); this.verFrases = false; }
	callar(id: number) { this.callados = this.callados.includes(id) ? this.callados.filter((q) => q !== id) : [...this.callados, id]; }
	reportar(id: number, motivo: number) { this.linea?.reportar(id, motivo); this.reportados = [...this.reportados, id]; }
	enlace() { return `${location.origin}${location.pathname}#sala=${this.red?.sala ?? ''}`; }

	private mirarComo(j: Jugador, giro = j.giro) { this.controles.giro = giro; this.controles.alza = 0; this.empujeA = this.empujeG = this.devuelve = 0; this.ojos = altoOjos(j); }
	pausar() { if (this.pantalla !== 'jugando') return; callarMotores(); llover(0); this.pantalla = 'pausa'; this.controles.activo = false; this.controles.soltar(); this.controles.soltarTodo(); this.hacerTabla(); }
	seguir() { this.pantalla = 'jugando'; this.controles.activo = true; this.controles.atrapar(); this.antes = 0; despertar(); }
	salir() { this.colgar(); callarMotores(); llover(0); if (location.hash.startsWith('#sala=')) history.replaceState(null, '', location.pathname + location.search); this.pantalla = 'menu'; this.estreno = false; this.controles.activo = false; this.controles.soltar(); this.nuevaVitrina(); }
	aplicar(avisa = true) {
		const a = this.ajustes;
		guardarAjustes($state.snapshot(a));
		if (avisa) this.perfil.avisa();
		this.prueba = null;
		ponerVolumen(a.volumen, a.musica);
		if (!this.esc) return;
		this.esc.borde = BORDES[a.enemigo];
		this.esc.calma = a.calma;
		if (this.esc.vitrina) { if (this.esc.vitrina.gala[G.baile] !== a.gala[G.baile] && this.esc.vitrina.baile > 0) this.esc.vitrina.baile = 0.01; this.esc.vitrina.aspecto = a.aspecto; this.esc.vitrina.gala = $state.snapshot(a.gala); }
		this.muestraEfecto = 0;
		this.ajuste = new Ajuste();
	}
	private avisar(texto: string, bueno: boolean) { const k = this.k0++; this.avisos = [...this.avisos.slice(-1), { k, texto, bueno }]; setTimeout(() => (this.avisos = this.avisos.filter((q) => q.k !== k)), 2400); }
	private muestraEfecto = 0;
	saludar() { const v = this.esc.vitrina; if (v) { v.baile = v.baile > 0 ? 0 : 0.01; despertar(); } }

	private medidas() {
		const l = this.lienzo, w = l.clientWidth, h = l.clientHeight, q = this.ajustes.calidad === 'auto' ? this.nivel : this.ajustes.calidad, t = TOPES[q];
		const s = resolucion(devicePixelRatio, w, h, t, this.ajustes.calidad === 'auto' ? ESCALAS[this.ajuste.paso] : 1), a = Math.max(1, Math.round(w * s)), b = Math.max(1, Math.round(h * s));
		if (l.width !== a || l.height !== b) { l.width = a; l.height = b; }
		this.pintor.ancho = a;
		this.pintor.alto = b;
		this.esc.chispas.cuanto = t.chispas;
		this.medida.escala = Math.round(s * 100) / 100;
	}

	/** Primera vez en este navegador y sin enlace a ninguna parte: en vez del menú, ya estás jugando. */
	private readonly nueva = (() => { try { return !this.paraAmigos && localStorage.getItem('pumzaka.ajustes') === null && (!location.hash || location.hash === '#prueba-nueva') && !new URLSearchParams(location.search).has('compra'); } catch { return false; } })();
	estreno = $state(false);
	private estrenar() { this.estreno = true; this.jugar(true); this.giroEstreno = this.controles.giro; this.cuaderno = null; }
	/** Mientras no se toque nada, nadie te hace daño y el reloj espera. */
	private esperarte(yo: Jugador, e: Entrada) {
		if (e.mx || e.mz || e.disparar || e.saltar || e.lanzar || e.recargar || e.apuntar || Math.abs(this.controles.giro - this.giroEstreno) > 0.12) { this.estreno = false; empezoPartida(); this.cuaderno = new Cuaderno(this.p, yo.id); yo.protegido = 2; return; }
		yo.protegido = 2; this.p.queda = this.p.reglas.segundos;
	}
	private giroEstreno = 0;
	private vuelta(ahora: number) {
		if (this.pantalla === 'error') { this.soltarDetalle(); return; }
		requestAnimationFrame((t) => this.vuelta(t));
		const real = this.antes ? (ahora - this.antes) / 1000 : 1 / 60;
		const dt = Math.min(0.1, real);
		this.antes = ahora;
		this.cuadro++;
		if (this.cuadro % 12 === 1) this.medidas();
		const pausa = this.pantalla === 'pausa' && !this.linea;
		if (!pausa && this.ajuste.cuadro(dt, 45)) this.medidas();
		if (this.cuadro % 60 === 0) this.medida.fps = Math.round(this.ajuste.fps);
		if (!pausa) this.pasar(dt);
		this.dibujar(pausa ? 0 : dt);
		this.pasarDetalle(real);
		if (!this.listo) {
			this.listo = true;
			this.medida.listo = performance.now();
			performance.mark('pumzaka:listo');
			this.pantalla = 'menu';
			const vuelve = /[?&](tienda|monedas)\b/.test(location.search);
			void this.alVolver();
			if (this.nueva && !vuelve) this.estrenar();
		}
	}

	// Un solo recurso a la vez; si se pausa, no empieza otra descarga ni se sube a la GPU.
	private pasarDetalle(dt: number) {
		const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
		const elegido = this.ajustes.calidad;
		if (elegido !== this.detalleEleccion) {
			this.detalleEleccion = elegido;
			this.soltarDetalle();
			this.detalle = new DetalleProgresivo();
		}
		const puede = this.listo && this.mapa === 'patio' && permiteDetalle(this.nivel, elegido, this.detalleSoftware, !!n.connection?.saveData, n.connection?.effectiveType, n.deviceMemory);
		const jugando = this.pantalla === 'jugando' && !document.hidden;
		this.detalle.cuadro(dt, puede, jugando);
		if (!this.detalle.activo) { this.soltarDetalle(); return; }
		if (!jugando) return;
		if (this.detalleListo) {
			const { ficha, imagen } = this.detalleListo;
			this.detalleListo = null;
			try { this.pintor.ponerDetalle(ficha.nombre, imagen); this.detalleSubidas++; }
			catch { this.detalle.cancelar(); this.detalle.agotado = true; this.soltarDetalle(); }
			finally { imagen.close(); }
			return; // Como máximo una subida a la GPU en este cuadro.
		}
		if (this.detallePeticion || this.detalleIndice >= DETALLES.length || typeof createImageBitmap !== 'function') return;
		const ficha = DETALLES[this.detalleIndice++];
		const peticion = this.detallePeticion = new AbortController();
		void (async () => {
			try {
				const r = await fetch(urlDetalle(ficha.nombre, location.pathname), { signal: peticion.signal, cache: 'force-cache', priority: 'low' } as RequestInit);
				if (!r.ok) return;
				const datos = await r.blob();
				if (datos.size > 96 * 1024) return;
				const imagen = await createImageBitmap(datos);
				if (peticion.signal.aborted || imagen.width !== ficha.ancho || imagen.height !== ficha.alto) { imagen.close(); return; }
				this.detalleListo = { ficha, imagen };
			} catch { /* El dibujo inicial sigue completo, hasta sin conexión. */ }
			finally { if (this.detallePeticion === peticion) this.detallePeticion = null; }
		})();
	}
	private soltarDetalle() {
		this.detallePeticion?.abort(); this.detallePeticion = null;
		this.detalleListo?.imagen.close(); this.detalleListo = null;
		if (this.detalleSubidas) this.pintor.quitarDetalle();
		this.detalleSubidas = this.detalleIndice = 0;
	}

	private pasar(dt: number) {
		const yo = this.yo, c = this.controles;
		let e: Entrada | null = null;
		if (this.linea && this.red && this.cuadro % 30 === 0) { this.red.ping = Math.round(this.linea.ping); this.red.espera = this.linea.sinConfirmarMs; this.red.otra = this.linea.otra; }
		const l = this.pantalla === 'entrando' ? null : this.linea;
		if (yo) {
			if (!this.estreno) this.ayudar(yo, dt);
			e = c.leer(dt, yo.arma, yo.armas.length);
			if (this.aparato === 'tactil' && !this.estreno && this.ajustes.solo && this.hud.objetivo && yo.vivo && !guardado(this.p, yo) && yo.armas[yo.arma] !== 'bazuca' && (yo.armas[yo.arma] !== 'sniper' || yo.mira > 0.96)) e.disparar ||= ARMAS[yo.armas[yo.arma]].seguido || !yo.teniaGatillo; // Las de un tiro por apretón necesitan que se suelte el gatillo.
			this.alVolante(yo, e, dt);
			if (this.estreno) this.esperarte(yo, e);
			if ((this.hud.lugar || (this.p.horda && !yo.vivo && this.fuera > 0.8)) && this.pantalla === 'jugando') { if (e.disparar && !this.gatillo) this.verOtro(); this.gatillo = e.disparar; if (this.hud.lugar && e.usar && !this.red?.privada && !this.deLiga) { this.otra(); return; } } else this.gatillo = e.disparar;
		}
		this.acumulado = Math.min(this.acumulado + dt, 0.1);
		while (this.acumulado >= DT) {
			this.acumulado -= DT;
			this.esc.recordar(this.p);
			if (l) l.tic(e);
			else {
				const m = new Map<number, Entrada>();
				for (const b of this.bots) m.set(b.id, b.decidir(this.p, this.caminos));
				if (this.p.horda) this.manada.decidir(this.p, this.caminos, m);
				if (yo && e) m.set(yo.id, e);
				avanzar(this.p, m);
			}
			if (yo) c.usado();
			this.esc.eventos(this.p, yo?.id ?? -1, this.cam);
			this.cuaderno?.lee(this.p);
			this.contar();
			if (e) { e.arma = -1; e.recargar = false; e.bailar = false; e.lanzar = false; e.usar = false; }
			if (this.p.fin && (this.pantalla === 'jugando' || this.pantalla === 'pausa')) { this.terminar(); break; }
		}
		this.k = this.acumulado / DT;
		this.esc.mover(this.p, this.p.fin ? 1 : this.k, dt, yo?.id ?? -1, (_q, v, id) => sonar('paso', id === yo?.id ? 0.16 : 0.5, id === yo?.id ? undefined : v));
		if (yo) this.retroceder(yo, dt);
		if (yo && this.p.horda && this.pantalla === 'jugando' && this.p.t > this.gime) { this.gime = this.p.t + 50 + Math.random() * 110; const l = this.p.jugadores.filter((j) => j.zombi && j.vivo && Math.hypot(j.x - yo.x, j.z - yo.z) < 24); if (l.length) { const q = l[Math.floor(Math.random() * l.length)]; sonar('gemido', 0.55, { x: q.x, y: q.y + 1.4, z: q.z }, 0.8 + (q.id % 7) * 0.07); } }
		if (this.pantalla === 'menu' || this.pantalla === 'fin') tamborera(this.pantalla === 'fin' ? 1 : 0.7);
		const v = this.esc.vitrina;
		if (v) {
			this.tiempoMenu += dt; if (v.baile > 0) v.baile += dt;
			this.lucir();
			if (this.armario === 'efecto' && (this.muestraEfecto -= dt) <= 0) { this.muestraEfecto = 1.7; this.esc.probarEfecto(v); }
		} else this.esc.muestra = null;
	}

	/** Dedos y control: la mirada se frena sobre un enemigo y lo sigue un poquito. */
	private seguido: { id: number; g: number; a: number } | null = null;
	private ayudar(yo: Jugador, _dt: number) {
		const c = this.controles;
		c.freno = 1;
		if (this.aparato === 'teclado' || !yo.vivo || guardado(this.p, yo)) { this.seguido = null; return; }
		let mejor: { id: number; g: number; a: number } | null = null, cerca = 0.11;
		const oy = yo.y + this.ojos;
		for (const j of this.p.jugadores) {
			if (!j.vivo || !enemigos(yo, j) || guardado(this.p, j)) continue;
			const dx = j.x - yo.x, dy = j.y + j.alto * j.talla * 0.66 - oy, dz = j.z - yo.z, h = Math.hypot(dx, dz);
			if (h > 45) continue;
			const g = Math.atan2(-dx, -dz), a = Math.atan2(dy, h), d = Math.hypot(giroCorto(g - c.giro), a - c.alza);
			if (d < cerca && this.p.mundo.ve(yo.x, oy, yo.z, j.x, j.y + j.alto * j.talla * 0.66, j.z)) { cerca = d; mejor = { id: j.id, g, a }; }
		}
		if (mejor) {
			c.freno = 0.62 + cerca * 3;
			if (this.seguido?.id === mejor.id) { const f = this.aparato === 'tactil' ? 0.42 : 0.34; c.giro += topar(giroCorto(mejor.g - this.seguido.g) * f, -0.05, 0.05); c.alza += topar((mejor.a - this.seguido.a) * f, -0.03, 0.03); }
		}
		this.seguido = mejor;
	}

	/** Cuánto va la cámara por fuera del carro, de 0 a 1; hacia dónde iba el carro y cuánto lleva la vista quieta. */
	private afuera = 0; private giroCarro = 0; private quietaMira = 0; private ibaEn = 0;
	private volante: VolanteHud = { clase: 'pickup', alto: 0, tanque: false, maneja: false, artilla: false, vida: 1, v: 0, turbo: 1, carga: 1, libre: false, x: 50, y: 50 };
	/** Lo que cambia en los controles cuando vas en un carro. */
	private alVolante(yo: Jugador, e: Entrada, dt: number) {
		const c = this.controles, q = yo.vivo ? carroDe(this.p, yo) : undefined;
		if (!q) { this.ibaEn = 0; return; }
		if (this.ibaEn !== q.id) { this.ibaEn = q.id; this.giroCarro = q.giro; this.quietaMira = 9; if (yo.puesto === 0) { c.giro = q.giro; c.alza = 0; } }
		if (yo.puesto === 0 && q.clase === 'pickup') {
			// La vista va con el carro; si la mueves se queda donde la pusiste y al rato vuelve sola.
			c.giro += giroCorto(q.giro - this.giroCarro);
			this.quietaMira = Math.abs(c.movio.x) + Math.abs(c.movio.y) > 0.0015 ? 0 : this.quietaMira + dt;
			if (this.quietaMira > 0.8 && Math.hypot(q.vx, q.vz) > 2) { const k = 1 - Math.exp(-dt * 3); c.giro += giroCorto(q.giro - c.giro) * k; c.alza += (0 - c.alza) * k; }
		}
		this.giroCarro = q.giro;
		if (tipoDe(q).vuela) {
			c.alza = topar(c.alza, -1.1, 0.7);
			if (yo.puesto === 0) {
				// Muy lejos de la isla la nave regresa sola: la vista la acompaña.
				const [x0, z0, x1, z1] = this.p.mundo.datos.limites, A = AFUERA - 3;
				if (q.x < x0 - A || q.x > x1 + A || q.z < z0 - A || q.z > z1 + A) c.giro += giroCorto(Math.atan2(q.x, q.z) - c.giro) * (1 - Math.exp(-dt * 2.5));
				// El helicóptero apunta aparte de cómo vuela: la feria cae justo donde está la cruz.
				if (q.clase === 'heli' && this.afuera > 0.5) e.alza = this.punteria(q)[1];
			}
			return;
		}
		c.alza = topar(c.alza, -0.7, 0.6);
		if (artillero(q) === yo.puesto && this.afuera > 0.5) { const [g, a] = this.punteria(q); e.giro = g; e.alza = a; }
	}
	/** Giro y alza del cañón para darle a lo que está bajo la cruz: la cámara mira desde más arriba y más atrás. */
	private punteria(q: Carro): [number, number] {
		const c = this.cam, [dx, dy, dz] = rumbo(c.giro, c.alza), salta = 9.5, ox = c.x + dx * salta, oy = c.y + dy * salta, oz = c.z + dz * salta;
		let d = this.p.mundo.rayo(ox, oy, oz, dx, dy, dz, 110)?.d ?? 110;
		for (const o of this.p.carros) if (o !== q && o.vuelve <= 0) { const g = contraCarro(o, ox, oy, oz, dx, dy, dz, d); if (g) d = g.d; }
		for (const j of this.p.jugadores) if (j.vivo && !j.en) { const g = contraCuerpo(j, ox, oy, oz, dx, dy, dz, d, j.talla); if (g) d = g.d; }
		const X = ox + dx * d - q.x, Y = oy + dy * d - q.y - (q.clase === 'tanque' ? 1.85 : 1.2), Z = oz + dz * d - q.z;
		return [Math.atan2(-X, -Z), Math.atan2(Y, Math.hypot(X, Z))];
	}
	private verCarro(yo: Jugador) {
		const h = this.hud, q = yo.vivo ? carroDe(this.p, yo) : undefined, cerca = yo.vivo && this.p.carros.length && !q ? aLaMano(this.p, yo) : null;
		const sube = cerca ? (tipoDe(cerca.c).vuela ? (cerca.puesto ? 'Subirte de pasajero' : cerca.c.clase === 'heli' ? 'Pilotar el helicóptero' : 'Pilotar la avioneta') : cerca.c.clase === 'tanque' ? (cerca.puesto ? 'Usar el cañón' : 'Manejar el tanque') : cerca.puesto ? 'Subirte atrás' : 'Manejar el pickup') : '';
		if (h.sube !== sube) h.sube = sube;
		if (!q) { if (h.carro) h.carro = null; return; }
		const artilla = artillero(q) === yo.puesto, t = tipoDe(q), dos = q.gente[0] && q.gente[1], vuela = !!t.vuela;
		let x = 50, y = 50;
		if (artilla) { const [bx, by, bz] = vuela ? [q.x, q.y + 1.2, q.z] : boca(q), [dx, dy, dz] = rumbo(q.torre, q.torreA), d = this.p.mundo.rayo(bx, by, bz, dx, dy, dz, 90)?.d ?? 90, m = this.proyectar(bx + dx * d, by + dy * d, bz + dz * d); if (m) [x, y] = m; }
		const n: VolanteHud = { clase: q.clase, alto: vuela ? Math.max(0, Math.round(q.y - Math.max(-1.6, this.p.mundo.piso(q.x, q.y + 0.5, q.z)))) : 0, tanque: q.clase === 'tanque', maneja: yo.puesto === 0, artilla, vida: Math.max(0.01, Math.round((q.vida / t.vida) * 100) / 100), v: Math.round(Math.hypot(q.vx, vuela ? q.vy : 0, q.vz) * 3.6), turbo: Math.round(q.turbo * 25) / 25, carga: q.clase === 'avion' ? 1 : Math.round((1 - q.enfria / (vuela ? FERIA.cadencia : dos ? CANON.cadencia : CANON.solo)) * 25) / 25, libre: yo.puesto > 0 && !q.gente[0], x: Math.round(x * 5) / 5, y: Math.round(y * 5) / 5 };
		if (!h.carro || (Object.keys(n) as (keyof VolanteHud)[]).some((k) => n[k] !== this.volante[k])) h.carro = this.volante = n;
	}
	/** El motor del tuyo y el del más cercano de los demás. */
	private ronca() {
		const c = this.cam, yo = this.yo, mio = yo?.vivo ? carroDe(this.p, yo) : undefined;
		let otro: Carro | undefined, d = 42;
		for (const q of this.p.carros) if (q !== mio && q.vuelve <= 0 && q.gente[0]) { const l = Math.hypot(q.x - c.x, q.z - c.z); if (l < d) { d = l; otro = q; } }
		const que = (q: Carro | undefined, v: number, donde?: { x: number; y: number; z: number }) => q && ({ tanque: q.clase === 'tanque', vuela: tipoDe(q).vuela, v: Math.hypot(q.vx, q.vz) / tipoDe(q).v, turbo: tipoDe(q).vuela ? q.turbo > 0.5 : q.soplando, derrapa: q.derrapa && q.suelo && Math.hypot(q.vx, q.vz) > 4, fuerza: v, donde });
		motor(0, que(mio, 0.5)); motor(1, que(otro, 0.6, otro && { x: otro.x, y: otro.y + 1, z: otro.z }));
	}

	private retroceder(yo: Jugador, dt: number) {
		const c = this.controles;
		const k = 1 - Math.exp(-dt * 38), a = this.empujeA * k, g = this.empujeG * k;
		this.empujeA -= a; this.empujeG -= g;
		c.alza = topar(c.alza + a, -1.54, 1.54);
		c.giro += g;
		this.devuelve += a;
		// Si la persona ya bajó la mira por su cuenta, eso no se le devuelve dos veces.
		if (c.movio.y > 0) this.devuelve = Math.max(0, this.devuelve - c.movio.y);
		this.sinTirar += dt;
		if (this.sinTirar > 0.11) { const v = this.devuelve * (1 - Math.exp(-dt * 8)); this.devuelve -= v; c.alza -= v; }
		this.esc.moverManos(yo, dt, c.movio.x, c.movio.y);
		c.movio.x = c.movio.y = 0;
	}

	/** Lo que pasó en este tic, para la pantalla y los parlantes. */
	private contar() {
		const yo = this.yo, p = this.p, n = (id: number) => (id === yo?.id ? 'Tú' : (p.jugadores.find((j) => j.id === id)?.nombre ?? '')), en = (id: number) => { const j = p.jugadores.find((q) => q.id === id); return j && id !== yo?.id ? { x: j.x, y: j.y + 1, z: j.z } : undefined; };
		const lejano = yo ? 1 : 0.3;
		for (const e of p.eventos) switch (e.tipo) {
			case 'disparo':
				if (e.eco) break;
				sonar(e.arma, (e.id === yo?.id ? 0.55 : 0.95) * lejano, e.id === yo?.id ? undefined : e);
				if (e.id === yo?.id) {
					const a = ARMAS[e.arma], q = yo.mira;
					this.empujeA += a.patada.sube * (1 - q * 0.3) * (this.ajustes.calma ? 0.7 : 1);
					this.empujeG += (Math.random() * 2 - 1) * a.patada.lado;
					this.sinTirar = 0;
					this.esc.patear(e.arma);
					if (e.arma === 'sniper') { setTimeout(() => sonar('cerrojo', 0.35), 330); }
					if (!this.medida.tiro) { this.medida.tiro = Math.round(performance.now() - this.inicioJugar); performance.mark('pumzaka:primer-tiro'); }
				} else if (e.toca === 'mapa' && yo && Math.random() < 0.4) sonar('rebote', 0.4, { x: e.hx, y: e.hy, z: e.hz });
				break;
			case 'golpe':
				if (!yo) break;
				if (e.de === yo.id && e.a !== yo.id) {
					sonar(e.cabeza ? 'cabeza' : 'golpe', e.cabeza ? 0.5 : 0.42);
					this.echar('golpes', { k: this.k0++, cabeza: e.cabeza, mata: e.mata }, 3, 260);
					if (this.ajustes.verNumeros) { const q = this.proyectar(e.x, e.y + 0.2, e.z); if (q) this.echar('numeros', { k: this.k0++, n: e.dano, x: q[0], y: q[1], cabeza: e.cabeza }, 8, 700); }
				} else if (e.a === yo.id) {
					sonar('herida', 0.6);
					this.esc.sacude = Math.min(1, this.esc.sacude + e.dano / 170);
					const d = p.jugadores.find((j) => j.id === e.de);
					if (d && d !== yo) { const k = this.k0++; this.origenes = [...this.origenes.slice(-3), { k, x: d.x, z: d.z, t: 1.1 }]; }
				}
				break;
			case 'baja': {
				if (!yo) break;
				// Contra la horda solo se anuncia lo importante.
				const z = p.jugadores.find((j) => j.id === e.a)?.zombi ?? 0;
				if (z && z !== 4) { if (e.de === yo.id) sonar(e.cabeza ? 'baja' : 'golpe', 0.45); break; }
				this.echar('feed', { k: this.k0++, de: n(e.de), a: n(e.a), arma: e.arma, cabeza: e.cabeza, mio: e.de === yo.id, mia: e.a === yo.id }, 4, 5200);
				if (e.de === yo.id && e.a !== yo.id) {
					sonar('baja', 0.6);
					this.serie = p.t * DT - this.ultimaBaja < 4.2 ? Math.min(4, this.serie + 1) : 1;
					this.ultimaBaja = p.t * DT;
					if (this.serie >= 2) sonar('racha', 0.4, undefined, 0.84 + this.serie * 0.08);
					const titulo = this.serie >= 2 ? SERIES[this.serie] : e.cabeza ? 'A la cabeza' : '';
					this.cartel = { k: this.k0++, titulo, sub: n(e.a) + (e.arma === 'agua' ? ' cayó al agua' : e.arma === 'aguacero' ? ' se quedó en la lluvia' : e.lejos > 28 ? ` a ${Math.round(e.lejos)} m` : '') };
					const k = this.cartel.k;
					setTimeout(() => { if (this.cartel?.k === k) this.cartel = null; }, 1900);
				}
				if (e.a === yo.id) { this.verdugo = e.de === yo.id ? 0 : e.de; this.hud.verdugo = e.de === yo.id ? '' : n(e.de); this.hud.con = e.arma; this.serie = 0; sonar('muerte', 0.6); }
				break;
			}
			case 'cohete': if (e.que === 'feria') sonar('feria', (e.de === yo?.id ? 0.45 : 0.9) * lejano, e.de === yo?.id ? undefined : e); else if (e.que === 'pelota') sonar('pelota', (e.de === yo?.id ? 0.3 : 0.6) * lejano, e.de === yo?.id ? undefined : e); else if (e.que === 'canon') { sonar('canon', (e.de === yo?.id ? 0.8 : 1.2) * lejano, e.de === yo?.id ? undefined : e); if (e.de === yo?.id) this.sinTirar = 0; } else if (e.que === 'granada') sonar('lanza', e.de === yo?.id ? 0.4 : 0.5, e.de === yo?.id ? undefined : e); break;
			case 'cosa': {
				if (!yo) break;
				const quien = n(e.id), nuestra = e.equipo === yo.equipo, suyo = p.jugadores.find((j) => j.id === e.id)?.equipo === yo.equipo, cual = e.cual === 'bola' ? 'la bola' : nuestra ? 'nuestra bandera' : 'su bandera';
				const [texto, bueno] = e.que === 'toma' ? [`${quien} ${quien === 'Tú' ? 'tienes' : 'tiene'} ${cual}`, suyo] : e.que === 'suelta' ? [`${quien} ${quien === 'Tú' ? 'soltaste' : 'soltó'} ${cual}`, !suyo] : e.que === 'vuelve' ? [`${cual[0].toUpperCase()}${cual.slice(1)} volvió a su sitio`, nuestra] : [`${quien} ${quien === 'Tú' ? 'anotaste' : 'anotó'}`, suyo];
				if (e.que !== 'vuelve' || nuestra || e.cual === 'bola') { this.avisos = [...this.avisos.slice(-1), { k: this.k0++, texto, bueno }]; const k = this.k0 - 1; setTimeout(() => (this.avisos = this.avisos.filter((q) => q.k !== k)), 3200); }
				sonar(e.que === 'anota' ? 'anota' : bueno ? 'racha' : 'alarma', 0.4);
				break;
			}
			case 'oleada': {
				if (!yo) break;
				const tema = e.empieza ? temaDe(e.n) : '';
				if (!e.empieza) this.poniendo = false;
				this.cartel = { k: this.k0++, titulo: e.empieza ? (tema ? TEMAS[tema].nombre : `Oleada ${e.n}`) : 'Un respiro', sub: tema ? TEMAS[tema].que : e.empieza ? 'Ahí vienen' : `Pasaste la oleada ${e.n}` };
				const k = this.cartel.k;
				setTimeout(() => { if (this.cartel?.k === k) this.cartel = null; }, 2600);
				sonar(e.empieza ? 'oleada' : 'racha', 0.5);
				break;
			}
			case 'zarpa': case 'ruge': case 'pisoton': sonar(e.tipo, 0.9 * lejano, en(e.id)); break;
			case 'obra': {
				const mia = e.id === yo?.id;
				if (e.que === 'pone') sonar('puerta', 0.6, e, 0.8); else if (e.que === 'pega') sonar('chapa', 0.5 * lejano, e, e.clase === 'barricada' ? 0.6 : 1); else if (e.que === 'tira') sonar(e.clase === 'torreta' ? 'pistola' : 'cerrojo', (e.clase === 'torreta' ? 0.35 : 0.8) * lejano, e, e.clase === 'torreta' ? 1.35 : 1.5);
				else { sonar('choca', 0.7 * lejano, e); if (mia) this.avisar(`Se rompió tu ${OBRAS[e.clase].nombre.toLowerCase()}`, false); }
				break;
			}
			case 'compra': sonar('compra', e.id === yo?.id ? 0.6 : 0.3, en(e.id)); break;
			case 'tumba': case 'levanta': {
				if (!yo) break;
				const mio = e.id === yo.id, cae = e.tipo === 'tumba';
				this.avisos = [...this.avisos.slice(-1), { k: this.k0++, texto: mio ? (cae ? 'Te tumbaron' : 'De pie otra vez') : cae ? `Tumbaron a ${n(e.id)}: levántalo` : `${n(e.id)} se levantó`, bueno: !cae }];
				const k = this.k0 - 1;
				setTimeout(() => (this.avisos = this.avisos.filter((q) => q.k !== k)), 3200);
				sonar(cae ? 'alarma' : 'aparece', 0.5);
				break;
			}
			case 'zona': {
				if (!yo) break;
				const z = p.zonas[e.n]?.nombre ?? '', nuestra = e.de === yo.equipo;
				if (e.equipo < 0) { if (nuestra) { this.avisar(`Nos están quitando ${z}`, false); sonar('alarma', 0.35); } break; }
				this.avisar(e.equipo === yo.equipo ? `${z} es nuestro` : `Ellos tomaron ${z}`, e.equipo === yo.equipo);
				sonar(e.equipo === yo.equipo ? 'anota' : 'alarma', 0.35);
				break;
			}
			case 'toma': {
				const mio = e.id === yo?.id;
				sonar(e.que === 'arma' ? 'sacar' : 'compra', mio ? 0.55 : 0.25 * lejano, en(e.id));
				if (mio) this.avisar(e.que === 'arma' ? ARMAS[e.arma].nombre : e.que === 'vida' ? 'Sancocho: +50 de vida' : e.que === 'escudo' ? 'Raspao: +50 de escudo' : 'Dos granadas', true);
				break;
			}
			case 'aguacero': {
				if (!yo) break;
				const k = this.k0++;
				this.cartel = { k, titulo: e.cierra ? '¡Aguacero!' : '', sub: e.cierra ? 'La lluvia está cerrando. Métete al círculo blanco' : 'Escampó un rato. Ya se sabe dónde cierra' };
				setTimeout(() => { if (this.cartel?.k === k) this.cartel = null; }, 2600);
				sonar(e.cierra ? 'alarma' : 'racha', 0.45);
				break;
			}
			case 'moja': if (e.id === yo?.id) { sonar('splat', 0.3); this.esc.sacude = Math.min(1, this.esc.sacude + 0.12); } break;
			case 'explosion': if (e.que === 'pelota') { sonar('splat', 0.4 * lejano, e); break; } sonar('explosion', 1.15 * lejano, e); break;
			case 'carro': {
				const mio = !!yo?.en && e.carro === yo.en;
				if (e.que === 'bocina') sonar('bocina' + e.fuerza, mio ? 0.45 : 0.9 * lejano, mio ? undefined : e);
				else if (e.que === 'choca') { sonar('choca', Math.min(1.1, 0.25 + e.fuerza / 20) * lejano, mio ? undefined : e, e.fuerza > 11 ? 0.85 : 1.15); if (mio) this.esc.sacude = Math.min(1, this.esc.sacude + e.fuerza / 40); }
				else if (e.que === 'revienta') sonar('explosion', 1.3 * lejano, e, 0.8);
				else if (e.que === 'chapa') { if (yo && e.id === yo.id && !mio) { sonar('chapa', 0.4); this.echar('golpes', { k: this.k0++, cabeza: false, mata: false }, 3, 260); if (this.ajustes.verNumeros) { const q = this.proyectar(e.x, e.y + 0.4, e.z); if (q) this.echar('numeros', { k: this.k0++, n: e.fuerza, x: q[0], y: q[1], cabeza: false }, 8, 700); } } else if (mio) { sonar('chapa', 0.35); const d = p.jugadores.find((j) => j.id === e.id); if (d && d !== yo) this.origenes = [...this.origenes.slice(-3), { k: this.k0++, x: d.x, z: d.z, t: 1.1 }]; } }
				else if (e.id === yo?.id) sonar(e.que === 'sube' ? 'puerta' : 'puerta', 0.4, undefined, e.que === 'sube' ? 1 : 1.2);
				break;
			}
			case 'recarga': if (e.id === yo?.id) { const d = recargaDe(yo) * 1000; sonar('saleCargador', 0.4); setTimeout(() => this.yo?.recarga && sonar('entraCargador', 0.45), d * 0.64); setTimeout(() => this.yo?.recarga && sonar('sacar', 0.35), d * 0.85); } break;
			case 'saca': if (e.id === yo?.id) sonar('sacar', 0.35); break;
			case 'vacio': if (e.id === yo?.id) sonar('vacio', 0.35); break;
			case 'salto': case 'barrida': case 'trampolin': sonar(e.tipo, e.id === yo?.id ? 0.24 : 0.5 * lejano, en(e.id)); break;
			case 'cae': if (e.fuerza > 6) sonar('caida', Math.min(0.5, e.fuerza / 30) * lejano, en(e.id)); break;
			case 'aparece': if (e.id === yo?.id) { this.mirarComo(yo, e.giro); this.verdugo = 0; sonar('aparece', 0.4); } break;
			case 'baila': if (e.id === yo?.id) this.tercera = Math.max(this.tercera, 0.01); break;
		}
	}
	private k0 = 1;
	private echar<K extends 'feed' | 'golpes' | 'numeros'>(l: K, v: Juego[K][number], tope: number, ms: number) {
		(this as unknown as Record<string, { k: number }[]>)[l] = [...(this[l] as { k: number }[]).slice(-(tope - 1)), v];
		setTimeout(() => ((this as unknown as Record<string, { k: number }[]>)[l] = (this[l] as { k: number }[]).filter((q) => q.k !== v.k)), ms);
	}
	private proyectar(x: number, y: number, z: number): [number, number] | null {
		const c = this.cam, dx = x - c.x, dy = y - c.y, dz = z - c.z, s = Math.sin(c.giro), k = Math.cos(c.giro), sa = Math.sin(c.alza), ca = Math.cos(c.alza);
		const der = dx * k - dz * s, f = -dx * s - dz * k, arr = dy * ca - f * sa, prof = f * ca + dy * sa;
		if (prof < 0.1) return null;
		const t = Math.tan(c.fov / 2), a = this.lienzo.clientWidth / this.lienzo.clientHeight;
		return [50 + (der / prof / t / a) * 50, 50 - (arr / prof / t) * 50];
	}

	private hacerTabla() { this.filas = tabla(this.p).map((j) => ({ id: j.id, nombre: j === this.yo ? `${j.nombre}` : j.nombre, bajas: j.bajas, muertes: j.muertes, yo: j === this.yo, aspecto: j.aspecto, bot: j.bot, equipo: this.p.ultimo ? -1 : j.equipo, lugar: this.p.ultimo ? j.lugar : undefined })).sort((a, b) => (a.equipo === b.equipo ? 0 : a.equipo === this.yo?.equipo ? -1 : 1)); const y = this.yo?.equipo ?? 0; if (this.p.ultimo) this.ganaron = this.yo?.lugar === 1 ? 1 : -1; else if (y >= 0) { const [a, b] = this.p.puntos; this.ganaron = Math.sign(y ? b - a : a - b); } }

	private terminar() {
		this.pagar();
		const P = this.p.mundo.datos.lugares.podio[0], g0 = P.giro ?? 0, s0 = Math.sin(g0), k0 = Math.cos(g0);
		this.hacerTabla();
		this.pantalla = 'fin';
		this.controles.activo = false;
		this.controles.soltar();
		this.controles.soltarTodo();
		sonar('fin', 0.6);
		// Podio: los tres primeros, bailando frente al bus.
		const mejor = !this.p.horda && this.p.puntos[1] > this.p.puntos[0] ? 1 : 0, t = tabla(this.p).filter((j) => (this.p.ultimo ? this.p.ultimo.grupo === 1 || j.lugar === 1 : j.equipo < 0 || j.equipo === mejor)).slice(0, 3);
		this.p.cosas = [];
		this.p.carros.forEach((c) => { c.gente = c.gente.map(() => 0); if (Math.hypot(c.x - P.x, c.z - P.z) < 7) c.vuelve = 9; });
		this.p.jugadores.forEach((j) => { j.en = 0; j.puesto = 0; });
		callarMotores(); llover(0);
		this.marcas = []; this.mapita = null; this.esc.lluvia = 0; this.p.jugadores.forEach((j) => { j.planea = false; j.aire = false; });
		this.p.jugadores.forEach((j) => { if (!t.includes(j)) { j.vivo = false; j.y = -50; this.esc.vista(j).caido = -1; } });
		t.forEach((j, i) => { Object.assign(j, { vivo: true, x: P.x + k0 * [0, -1.5, 1.5][i] + s0 * [0.3, -0.2, -0.2][i], y: P.y, z: P.z - s0 * [0, -1.5, 1.5][i] + k0 * [0.3, -0.2, -0.2][i], vx: 0, vy: 0, vz: 0, giro: g0 + Math.PI, derribo: 0, alza: 0, baile: 0.1 + i * 0.4, suelo: true, barre: 0, alto: 1.8, protegido: 0 }); const v = this.esc.vista(j); Object.assign(v, { ax: j.x, ay: j.y, az: j.z, ag: j.giro, aa: 0, caido: -1, tumbado: 0 }); });
		this.podio = t;
		this.p.cohetes = [];
		this.tiempoMenu = 0;
	}
	/** Ya fuera: a quién miras y hace cuánto caíste. */
	private viendo = 0; private fuera = 0; private gatillo = false; private giroVer = 0;
	/** La vista que dejó puesta la cámara de quien espera: si cambió, la movió la persona y ya no se le toca. */
	private suya = false; private puesta: [number, number] = [0, 0];
	private movio() { const c = this.controles; if (Math.abs(giroCorto(c.giro - this.puesta[0])) + Math.abs(c.alza - this.puesta[1]) > 1e-4) this.suya = true; return this.suya; }
	private poner(giro: number, alza: number) { this.controles.giro = giro; this.controles.alza = alza; this.puesta = [giro, alza]; }
	/** Donde toca esperar un buen rato se mira a los demás: en Último en pie a cualquiera, y contra los zombis a los tuyos. */
	private get espera() { return !!(this.p.ultimo || this.p.horda); }
	private paraVer(yo: Jugador) { return this.p.jugadores.filter((j) => j.vivo && j !== yo && (!!this.p.ultimo || !enemigos(yo, j))); }
	/** Pasa a la siguiente persona que siga en pie. */
	verOtro() {
		if (!this.yo) return;
		const l = this.paraVer(this.yo).map((j) => j.id).sort((a, b) => a - b), q = l.find((id) => id > this.viendo) ?? l[0] ?? 0;
		if (q !== this.viendo) this.suya = false;
		this.viendo = q;
		this.fuera = 9;
	}
	/** Busca otra partida sin esperar a que esta termine. */
	otra() { if (this.deLiga) this.entrarEnLinea({ liga: this.deLiga }); else if (this.linea) this.entrarEnLinea(); else this.jugar(); }
	/** Tu pareja, si aguanta; si no, quien te sacó; si no, quien esté más cerca. */
	private aQuien(yo: Jugador): Jugador | undefined {
		const l = this.paraVer(yo), v = l.find((j) => j.id === this.viendo);
		if (v) return v;
		const d = this.esc.vista(yo).donde, q = l.find((j) => j.equipo === yo.equipo) ?? l.find((j) => j.id === this.verdugo) ?? l.sort((a, b) => Math.hypot(a.x - d[0], a.z - d[2]) - Math.hypot(b.x - d[0], b.z - d[2]))[0];
		this.viendo = q?.id ?? 0;
		this.suya = false;
		if (q) this.giroVer = q.giro;
		return q;
	}
	/** La cámara va detrás de quien estás viendo hasta que la mueves; de ahí en adelante la llevas tú. Devuelve si hay alguien a quien ver. */
	private espectar(yo: Jugador, dt: number, base: number): boolean {
		const q = this.aQuien(yo), c = this.cam;
		this.hud.viendo = q?.nombre ?? '';
		if (!q) return false;
		const v = this.esc.vista(q), R = q.en ? 7.5 : 3.4, X = v.x, Y = v.y + (q.en ? 2.2 : 1.75), Z = v.z;
		this.giroVer += giroCorto((q.en ? (this.p.carros.find((o) => o.id === q.en)?.giro ?? v.giro) : v.giro) - this.giroVer) * (1 - Math.exp(-dt * 7));
		const libre = this.movio();
		if (libre) this.poner(this.controles.giro, topar(this.controles.alza, -1.25, 0.7)); else this.poner(this.giroVer, topar(v.alza * 0.5, -0.5, 0.3) - 0.14);
		const g = this.controles.giro, a = this.controles.alza, dx = Math.sin(g) * Math.cos(a), dy = -Math.sin(a), dz = Math.cos(g) * Math.cos(a), m = this.p.mundo.rayo(X, Y, Z, dx, dy, dz, R + 0.3), r = Math.min(R, m ? Math.max(0.4, m.d - 0.3) : R);
		Object.assign(c, { x: X + dx * r, y: Y + dy * r, z: Z + dz * r, giro: g, alza: a, ladeo: 0, fov: base });
		return true;
	}
	/** El círculo, los que quedan, el escudo y la lluvia. */
	private verUltimo(yo: Jugador, dt: number) {
		const h = this.hud, u = this.p.ultimo!, c = this.cam, borde = Math.hypot(c.x - u.x, c.z - u.z) - u.r, llueve = borde > 0;
		h.escudo = Math.ceil(yo.escudo); h.vivos = u.vivos; h.eran = u.eran; h.cierra = u.cierra; h.queda = Math.max(0, Math.ceil(u.falta)); h.aire = yo.vivo && yo.aire;
		h.mojado = llueve && yo.vivo && !yo.aire; h.lugar = yo.vivo ? 0 : yo.lugar;
		h.cae = yo.vivo && !yo.en && !yo.planea && (yo.aire || yo.vy < -9);
		const q = cambio(this.p, yo), n = q ? ARMAS[q.arma].nombre : '';
		if (h.cambia !== n) h.cambia = n;
		this.esc.lluvia = hacia(this.esc.lluvia, llueve ? 1 : 0, 5, dt);
		llover(this.pantalla !== 'jugando' ? 0 : llueve ? 1 : Math.max(0, 1 + borde / 26) ** 2 * 0.7);
	}
	/** Una foto para el mapita, unas diez veces por segundo. */
	private verMapita(yo: Jugador) {
		const u = this.p.ultimo, q = yo.vivo ? yo : (this.p.jugadores.find((j) => j.id === this.viendo && j.vivo) ?? yo), v = this.esc.vista(q);
		this.mapita = {
			x: v.x, z: v.z, giro: this.cam.giro,
			amigos: this.p.jugadores.filter((j) => j !== q && j.vivo && !enemigos(yo, j)).map((j) => { const w = this.esc.vista(j); return [w.x, w.z]; }),
			seco: u ? [u.x, u.z, u.r] : null, sigue: u ? [u.mx, u.mz, u.mr] : null,
			zonas: this.p.zonas.map((z) => ({ x: z.x, z: z.z, r: z.r, de: z.dueno < 0 ? '' : z.dueno === yo.equipo ? 'nos' : 'ellos' }))
		};
	}
	private podio: Jugador[] = [];
	private gime = 0;

	private dt = 0;
	private dibujar(dt: number) {
		this.dt = dt;
		const yo = this.yo, c = this.cam, retrato = this.lienzo.clientHeight > this.lienzo.clientWidth;
		let propia = false, gris = 0;
		if (this.pantalla === 'fin') {
			for (const j of this.podio) j.baile += dt;
			this.tiempoMenu += dt;
			const P = this.p.mundo.datos.lugares.podio[0], g = (P.giro ?? 0) + Math.sin(this.tiempoMenu * 0.35) * 0.3, r = retrato ? 8.8 : 5.6;
			Object.assign(c, { x: P.x + Math.sin(g) * r, y: P.y + 1.55, z: P.z + Math.cos(g) * r, giro: g + (retrato ? 0 : 0.27), alza: retrato ? -0.12 : -0.04, ladeo: 0, fov: 0.85 });
		} else if (!yo) {
			// Menú: tú al frente; el nombre y los botones quedan a la izquierda, o arriba y abajo en vertical.
			const g = this.armario ? 0 : Math.sin(this.tiempoMenu * 0.22) * 0.05;
			const asp = this.lienzo.clientWidth / Math.max(1, this.lienzo.clientHeight);
			// Las armas y los espráis, contra el cielo; la persona, a un lado de la hoja.
			if (this.armario === 'armas' || this.armario === 'espray') Object.assign(c, { x: 1.3, y: 1.5, z: 9, giro: Math.PI + g * 0.6, alza: 0.32, ladeo: 0, fov: 0.72 });
			else if (this.armario && retrato) Object.assign(c, { x: 1.3 + g * 3, y: 1.15, z: 6.6, giro: g, alza: -0.21, ladeo: 0, fov: 0.82 });
			else if (this.armario && this.verPase) Object.assign(c, { x: 1.3 - 0.76 * asp + g * 2, y: 1.25, z: 7.5, giro: g, alza: -0.28, ladeo: 0, fov: 0.86 });
			else if (this.armario) Object.assign(c, { x: 1.3 - 0.376 * asp * 3.9 * 0.5 + g * 2, y: 1.25, z: 6.4, giro: g, alza: -0.07, ladeo: 0, fov: 0.72 });
			else if (retrato) Object.assign(c, { x: 1.3 + g * 3, y: 1.35, z: 6.9, giro: g, alza: -0.05, ladeo: 0, fov: 0.82 });
			else Object.assign(c, { x: 0.15 + g * 3, y: 1.3, z: 6, giro: 0.06 + g, alza: -0.03, ladeo: 0, fov: 0.72 });
		} else {
			const v = this.esc.vista(yo), a = this.ajustes, h = this.hud;
			this.tercera = topar(this.tercera + (yo.vivo && yo.baile > 0 ? dt * 3.4 : -dt * 4.5), 0, 1);
			this.ojos = hacia(this.ojos, altoOjos(yo), 17, dt);
			// Subir un escalón no da un brinco en la vista.
			const w = topar(Math.abs(v.y - this.saltoCam) > 1 ? 1 : 1 - Math.exp(-dt * 26), 0, 1);
			this.saltoCam = yo.suelo ? mezclar(this.saltoCam, v.y, w) : v.y;
			// En línea, lo que el servidor corrige se absorbe poquito a poco en la cámara.
			const o = this.linea?.desvio, X = v.x + (o?.x ?? 0), Y = this.saltoCam + (o?.y ?? 0), Z = v.z + (o?.z ?? 0);
			const base = 2 * Math.atan(Math.tan((a.campo * Math.PI) / 360) / Math.max(1.35, Math.min(2.1, this.lienzo.clientWidth / this.lienzo.clientHeight))), arma = armaDe(yo), z = this.esc.manos.mira;
			this.aumento = 1 + (arma.aumento - 1) * z;
			this.controles.aumento = this.aumento;
			const veloz = topar((Math.hypot(yo.vx, yo.vz) - 8) / 8, 0, 1) * 0.09;
			const fov = 2 * Math.atan(Math.tan((base * (1 + veloz)) / 2) / this.aumento), s = a.calma ? 0.25 : 1;
			const lado = yo.vx * Math.cos(yo.giro) - yo.vz * Math.sin(yo.giro);
			this.ladeo = hacia(this.ladeo, -lado * 0.0022 * s + (yo.barre > 0 ? 0.045 * s : 0), 9, dt);
			const mueble = yo.vivo ? carroDe(this.p, yo) : undefined, porFuera = !!mueble && guardado(this.p, yo);
			this.afuera = topar(this.afuera + (porFuera ? dt * 3.2 : -dt * 5), 0, 1);
			if (yo.vivo) {
				this.fuera = 0; if (h.viendo) h.viendo = '';
				const k = this.tercera * this.tercera * (3 - 2 * this.tercera), ts = this.esc.sacude * this.esc.sacude * 0.05 * s, t = this.esc.t * 34;
				const m = this.esc.manos, vaiven = Math.sin(m.fase * 2) * 0.012 * m.corre * (1 - z) * s;
				const gi = this.controles.giro + Math.sin(t * 1.1) * ts, al = this.controles.alza + Math.sin(t * 1.37 + 1) * ts - m.cae * 0.02 * s;
				const y = Y + this.ojos + vaiven - m.cae * 0.09;
				if (k > 0) {
					// Al bailar, la cámara sale y rodea; si celebras, baja a mirar también a la víctima.
					const g = this.controles.giro + Math.PI * 0.8 * k + yo.baile * 0.3, R = 3.5 * k, ty = Y + (yo.celebra ? 0.95 : 1.15), al2 = yo.celebra ? -0.34 : -0.14;
					const dx = Math.sin(g) * Math.cos(al2), dy = -Math.sin(al2), dz = Math.cos(g) * Math.cos(al2), q = this.p.mundo.rayo(X, ty, Z, dx, dy, dz, R + 0.3), r = Math.min(R, q ? q.d - 0.3 : R);
					Object.assign(c, { x: X + dx * r, y: mezclar(y, ty + dy * r, k), z: Z + dz * r, giro: g, alza: mezclar(al, al2, k), ladeo: 0, fov: mezclar(fov, 0.95, k) });
				} else Object.assign(c, { x: X, y, z: Z, giro: gi, alza: al, ladeo: this.ladeo + Math.sin(t * 0.9) * ts, fov });
				propia = k < 0.12;
				if (mueble && this.afuera > 0) { this.seguirCarro(mueble, dt, base, ts, o); propia = !porFuera; }
			} else {
				// Caído: la cámara se aleja y voltea a ver quién fue.
				if (!this.fuera) { this.suya = false; this.viendo = 0; this.empujeA = this.empujeG = this.devuelve = 0; this.poner(this.controles.giro, 0); }
				this.fuera += dt;
				const q = this.p.jugadores.find((j) => j.id === this.verdugo), d = v.donde, t = topar(this.fuera / 2.2, 0, 1);
				gris = topar(t * 4, 0, 0.75);
				const ox = d[0], oy = Math.max(d[1], -1) + 1.3 + t * 1.2, oz = d[2];
				// Si ya está viendo a alguien, la cámara es de esa persona; si no, voltea sola solo mientras nadie la mueva.
				if (this.espera && this.fuera > 2.8 && this.espectar(yo, dt, base)) gris = 0;
				else {
					const libre = this.movio();
					let g = this.controles.giro;
					if (q && !libre) { const w2 = this.esc.vista(q); g += giroCorto(Math.atan2(-(w2.x - ox), -(w2.z - oz)) - g) * (1 - Math.exp(-dt * 5)); }
					this.poner(g, libre ? topar(this.controles.alza, -1.1, 0.9) : 0);
					const a = this.controles.alza - 0.16, k = Math.cos(a), dx = Math.sin(g) * k, dy = -Math.sin(a), dz = Math.cos(g) * k;
					const r = 2.6 * Math.min(1, t * 3), hit = this.p.mundo.rayo(ox, oy, oz, dx, dy, dz, r + 0.3), rr = Math.min(r, hit ? Math.max(0, hit.d - 0.3) : r);
					Object.assign(c, { x: ox + dx * rr, y: oy + dy * rr, z: oz + dz * rr, giro: g, alza: a, ladeo: 0, fov: base });
				}
				this.aumento = this.controles.aumento = 1;
				this.tercera = this.afuera = 0;
			}
			this.mirarQue(yo, propia);
			// Interfaz.
			const alto = this.lienzo.clientHeight, dentro = armaDe(yo);
			h.vida = Math.ceil(yo.vida); h.balas = yo.balas[yo.arma]; h.cargador = dentro.cargador; h.arma = yo.arma; if (h.armas.length !== yo.armas.length || h.armas.some((q, i) => q !== yo.armas[i])) h.armas = [...yo.armas];
			h.recarga = yo.recarga > 0 ? 1 - yo.recarga / recargaDe(yo) : 0; h.bajas = yo.bajas; h.meta = this.p.reglas.meta; if (!this.p.ultimo) h.queda = Math.ceil(this.p.queda);
			h.cruz = Math.round((Math.tan(apertura(yo)) / Math.tan(c.fov / 2)) * alto * 0.5 * 10) / 10; h.mira = Math.round(z * 20) / 20; h.lupa = yo.vivo && yo.armas[yo.arma] === 'sniper' && z > 0.82;
			h.muerto = !yo.vivo; h.vuelve = Math.max(0, Math.ceil(yo.vuelve * 10) / 10); h.baile = yo.baile > 0; h.celebra = yo.celebra; h.protegido = yo.protegido > 0; h.agachado = yo.alto < 1.5;
			h.granadas = yo.granadas; h.carga = this.p.cosas.length ? (cargaDe(this.p, yo)?.clase ?? '') : '';
			if (this.p.horda) this.verHorda(yo);
			if (this.p.ultimo) this.verUltimo(yo, dt);
			if ((this.p.ultimo || this.p.zonas.length) && this.cuadro % 6 === 0) this.verMapita(yo);
			if (this.p.carros.length) this.verCarro(yo);
			if (this.p.zonas.length) this.verZonas(yo);
			if (h.equipos) { h.nuestros = this.p.puntos[yo.equipo]; h.ellos = this.p.puntos[1 - yo.equipo]; this.marcar(yo); } else if (h.grupo > 1) this.marcar(yo);
			if (this.cuadro % 10 === 0) { const t = tabla(this.p); h.puesto = t.indexOf(yo) + 1; h.mejor = Math.max(0, ...this.p.jugadores.filter((j) => j !== yo && !j.zombi).map((j) => j.bajas)); if (this.verTabla) this.hacerTabla(); }
			if (this.origenes.length) { this.origenes = this.origenes.filter((o) => (o.t -= dt) > 0); this.heridas = this.origenes.map((o) => ({ k: o.k, giro: giroCorto(c.giro - Math.atan2(-(o.x - c.x), -(o.z - c.z))) })); } else if (this.heridas.length) this.heridas = [];
			if (this.pistas && this.p.t > 60 * 14) this.pistas = false;
		}
		oir(c.x, c.y, c.z, c.giro);
		if (this.p.carros.length && this.pantalla === 'jugando') this.ronca();
		if (this.cuadro % 2 === 0) this.pintor.armarPedazo(c.x, c.z);
		this.pintor.cuadro(this.esc.escena(this.p, this.k, c, yo ?? undefined, propia, gris, this.linea?.desvio));
	}
	private largo = 7;
	/** Detrás y por encima del carro. Se mete hacia adelante si hay una pared, y se aleja con la velocidad. */
	private seguirCarro(q: Carro, dt: number, base: number, tiembla: number, corre?: { x: number; y: number; z: number }) {
		const c = this.cam, v = this.esc.rodado(q), retrato = this.lienzo.clientHeight > this.lienzo.clientWidth, tanque = q.clase === 'tanque', nave = tipoDe(q).vuela, manda = this.yo?.puesto === 0 ? corre : undefined, k = this.afuera * this.afuera * (3 - 2 * this.afuera);
		const X = v.x + (manda?.x ?? 0), Y = v.y + (manda?.y ?? 0) + (nave ? 3 : tanque ? 2.9 : 1.9), Z = v.z + (manda?.z ?? 0), rapido = topar(Math.hypot(q.vx, q.vz) / 23, 0, 1), t = this.esc.t * 34;
		const g = this.controles.giro + Math.sin(t * 1.1) * tiembla, a = this.controles.alza - (nave ? 0.04 : tanque ? 0.17 : 0.2) + Math.sin(t * 1.37 + 1) * tiembla, R = (nave ? 9 + rapido * 1.5 : tanque ? 7.6 : 5.9 + rapido * 1.5) * (retrato ? 1.3 : 1);
		const dx = Math.sin(g) * Math.cos(a), dy = -Math.sin(a), dz = Math.cos(g) * Math.cos(a), m = this.p.mundo.rayo(X, Y, Z, dx, dy, dz, R + 0.4), r = Math.min(R, m ? Math.max(1.2, m.d - 0.4) : R);
		// Acercarse es de una vez para no ver a través de la pared; alejarse, con calma.
		this.largo = r < this.largo ? r : hacia(this.largo, r, 5, dt);
		const x = X + dx * this.largo, y = Math.max(Y + dy * this.largo, this.p.mundo.piso(X + dx * this.largo, Y + 3, Z + dz * this.largo) + 0.4), z = Z + dz * this.largo;
		Object.assign(c, { x: mezclar(c.x, x, k), y: mezclar(c.y, y, k), z: mezclar(c.z, z, k), giro: g, alza: mezclar(c.alza, a, k), ladeo: 0, fov: mezclar(c.fov, base * (this.ajustes.calma ? 1 : 1 + rapido * 0.14) * (tanque ? 0.94 : 1), k) });
	}
	/** Las zonas, la nave que tienes fijada y el cohete que te sigue. */
	private verZonas(yo: Jugador) {
		const h = this.hud, l: ZonaHud[] = this.p.zonas.map((q) => ({ nombre: q.nombre, de: q.dueno < 0 ? '' : q.dueno === yo.equipo ? 'nos' : 'ellos', va: Math.round(q.va * (yo.equipo ? 1 : -1) * 40) / 40, sale: segura(q, yo.equipo) }));
		if (l.length !== h.zonas.length || l.some((q, i) => { const o = h.zonas[i]; return q.de !== o.de || q.va !== o.va || q.sale !== o.sale; })) h.zonas = l;
		h.enZona = yo.vivo && enTierra(this.p, yo) ? this.p.zonas.findIndex((q) => dentro(q, yo.x, yo.y, yo.z)) : -1;
		h.cae = yo.vivo && !yo.en && !yo.planea && yo.vy < -9;
		// En línea la cuenta de verdad la lleva el servidor; aquí se repite solo para dibujarla.
		if (this.linea) { const f = yo.vivo && !yo.en && yo.recarga <= 0 ? enMira(this.p, yo) : 0; yo.fijando = f && f === yo.fija ? yo.fijando + this.dt : 0; yo.fija = f; }
		const o = yo.fija && !yo.en ? this.p.carros.find((q) => q.id === yo.fija) : undefined, v = o && this.esc.rodado(o), m = v && this.proyectar(v.x, v.y + 1.2, v.z);
		if (m) { h.fijaX = Math.round(m[0] * 10) / 10; h.fijaY = Math.round(m[1] * 10) / 10; }
		const antes = h.fija; h.fija = m ? Math.max(0.05, Math.round(Math.min(1, yo.fijando / FIJA.tarda) * 20) / 20) : 0;
		if (h.fija >= 1 && antes < 1) sonar('fijada', 0.4);
		const s = !!yo.en && this.p.cohetes.some((q) => q.sigue === yo.en);
		if (s && this.cuadro % 14 === 0) sonar('fijada', 0.35, undefined, 0.7);
		h.sigue = s;
	}
	abrirObras() { if (this.hud.horda && this.pantalla === 'jugando' && !this.hud.muerto && !this.hud.tumbado) this.poniendo = !this.poniendo; }
	escogerCarta(n: number) { if (this.hud.cartas[n]) { this.controles.pedir(20 + n); this.escogida = this.yo?.escoge ?? 0; this.hud.cartas = []; } }
	ponerObra(n: number) { const o = this.hud.obras[n]; if (!o) return; if (o.no) { sonar('vacio', 0.35); return; } this.controles.pedir(10 + n); }
	/** La oleada por la que ya escogió: en línea la respuesta tarda un momento y no hay que volver a preguntar. */
	private escogida = 0;
	/** Lo que más le conviene comprar ahora, y por dónde queda. */
	private guiar(yo: Jugador) {
		const orden: Venta[] = [...(yo.armas.some((a) => a === 'metralleta' || a === 'rifle') ? [] : (['metralleta', 'rifle', 'escopeta'] as Venta[])), 'taller', 'botiquin', ...(yo.granadas ? [] : (['granadas'] as Venta[]))], l = (this.p.mundo.datos.lugares.puestos ?? []).map((s) => ({ s, v: s.vende as Venta }));
		const no = (v: Venta) => { const q = noCompra(yo, v); return q && q !== 'Te faltan puntos'; }, sirve = orden.filter((v) => !no(v)), v = sirve.find((q) => yo.puntos >= precioDe(yo, q)) ?? sirve.reduce<Venta | undefined>((m, q) => (!m || precioDe(yo, q) < precioDe(yo, m) ? q : m), undefined), q = l.find((o) => o.v === v);
		if (!v || !q) return null;
		const g = giroCorto(this.cam.giro - Math.atan2(-(q.s.x - yo.x), -(q.s.z - yo.z)));
		return { nombre: VENTAS[v].nombre, que: v === 'taller' ? TALLER[nivelDe(yo) + 1].que : VENTAS[v].que, falta: Math.max(0, precioDe(yo, v) - yo.puntos), lejos: Math.round(Math.hypot(q.s.x - yo.x, q.s.z - yo.z)), giro: Math.round((g * 180) / Math.PI / 5) * 5 };
	}
	/** Lo propio de los zombis: puntos, puesto de compra, tumbado y la vida del jefe. */
	private verHorda(yo: Jugador) {
		const h = this.hud, s = yo.vivo && yo.derribo <= 0 ? puestoCerca(this.p, yo) : null;
		h.puntos = yo.puntos; h.vidaMax = yo.vidaMax; h.tumbado = yo.vivo ? Math.ceil(yo.derribo) : 0; h.ayuda = Math.round(yo.ayuda * 50) / 50; h.mejorada = nivelDe(yo);
		h.sola = yo.seguros > 0 && !gente(this.p).some((j) => j !== yo && j.vivo && j.derribo <= 0);
		const no = s ? noCompra(yo, s.vende) : '', v = s && { ...VENTAS[s.vende], precio: precioDe(yo, s.vende), que: s.vende === 'taller' ? (TALLER[nivelDe(yo) + 1]?.que ?? '') : VENTAS[s.vende].que };
		if (!v) { if (h.compra) h.compra = null; } else if (h.compra?.nombre !== v.nombre || h.compra.no !== no || h.compra.precio !== v.precio) h.compra = { ...v, no };
		const b = this.p.jugadores.find((j) => j.zombi === 4 && j.vivo);
		h.jefe = b ? Math.max(0.01, Math.round((b.vida / b.vidaMax) * 100) / 100) : 0;
		const paz = this.p.horda!.descanso, o = this.p.horda!.oleada, tema = temaDe(o + 1);
		h.descanso = paz > 0 && paz < 1e6 ? Math.ceil(paz) : 0; h.viene = h.descanso && tema ? TEMAS[tema].nombre : '';
		if (!yo.vivo || yo.derribo > 0) this.poniendo = false;
		this.esc.poniendo = this.poniendo;
		if (yo.escoge !== this.escogida) this.escogida = 0;
		const l = yo.vivo && yo.escoge && h.descanso && !this.escogida ? mano(this.p, yo) : [];
		if (l.length !== h.cartas.length || l.some((n, i) => n !== h.cartas[i].n)) h.cartas = l.map((n) => ({ n, nombre: CARTAS[n].nombre, que: CARTAS[n].que, va: carta(yo, n) }));
		if (this.cuadro % 6) return;
		if (this.poniendo) { const l = CLASES_OBRA.map((c) => ({ nombre: OBRAS[c].nombre, que: OBRAS[c].que, precio: OBRAS[c].precio, no: noPone(this.p, yo, c) })); if (l.length !== h.obras.length || l.some((q, i) => q.no !== h.obras[i].no)) h.obras = l; }
		const g = h.descanso && !h.cartas.length && !this.poniendo && yo.vivo ? this.guiar(yo) : null;
		if (JSON.stringify(g) !== JSON.stringify(h.guia)) h.guia = g;
	}
	/** Nombres de tu equipo y flechas hacia banderas y bola. */
	private marcar(yo: Jugador) {
		const l: Marca[] = [], c = this.cam, visto = yo.vivo ? undefined : this.p.jugadores.find((j) => j.id === this.viendo && j.vivo), aqui = visto ?? yo;
		const pon = (k: string, x: number, y: number, z: number, m: Omit<Marca, 'k' | 'x' | 'y' | 'lejos' | 'borde'>, siempre: boolean) => {
			const lejos = Math.round(Math.hypot(x - aqui.x, y - aqui.y, z - aqui.z));
			let q = this.proyectar(x, y, z), borde = false;
			if (!q || q[0] < 5 || q[0] > 95 || q[1] < 12 || q[1] > 84) {
				if (!siempre) return;
				// Fuera de la vista: se pega a la orilla por donde hay que voltear.
				const g = giroCorto(Math.atan2(-(x - c.x), -(z - c.z)) - c.giro), a = Math.abs(g) > 1.2 || !q ? (g > 0 ? 6 : 94) : topar(q[0], 6, 94);
				q = [a, topar(q ? q[1] : 50, 22, 76)]; borde = true;
			}
			l.push({ k, x: Math.round(q[0] * 10) / 10, y: Math.round(q[1] * 10) / 10, lejos, borde, ...m });
		};
		for (const j of this.p.jugadores) if (j !== yo && j !== visto && j.vivo && j.equipo === yo.equipo) { const v = this.esc.vista(j); if (this.p.zonas.length && Math.hypot(v.x - yo.x, v.z - yo.z) > 55) continue; pon('j' + j.id, v.x, v.y + j.alto + 0.35, v.z, j.derribo > 0 ? { tipo: 'auxilio', mio: true, texto: j.ayuda > 0.02 ? 'Levantándose' : `Levanta a ${j.nombre}` } : { tipo: 'aliado', mio: true, texto: j.nombre }, j.derribo > 0); }
		if (this.p.horda) {
			// En el descanso se ve de lejos lo que te alcanza; peleando, solo lo que queda cerca.
			(this.p.mundo.datos.lugares.puestos ?? []).forEach((s, i) => { const v = s.vende as Venta, d = Math.hypot(s.x - yo.x, s.z - yo.z), da = !noCompra(yo, v), n = precioDe(yo, v); if (d > 2 && d < (this.p.puntos[1] ? (da ? 20 : 9) : da ? 90 : 14)) pon('v' + i, s.x, s.y + 2.5, s.z, { tipo: 'puesto', mio: da, texto: `${VENTAS[v].nombre} · ${n}` }, false); });
			for (const o of this.p.obras) if (o.vida < 0.6 && Math.hypot(o.x - yo.x, o.z - yo.z) < 26) pon('o' + o.id, o.x, o.y + 1.7, o.z, { tipo: 'auxilio', mio: true, texto: Math.hypot(o.x - yo.x, o.z - yo.z) < ARREGLA.cerca ? 'Arreglándola' : 'Arréglala de cerca' }, false);
		}
		this.p.zonas.forEach((q, i) => { if (i === this.hud.enZona) return; pon('z' + i, q.x, q.y + 6, q.z, { tipo: 'zona', mio: q.dueno === yo.equipo, libre: q.dueno < 0, texto: q.nombre }, false); });
		this.p.cosas.forEach((q, i) => {
			const mio = q.equipo === yo.equipo, d = q.lleva ? this.p.jugadores.find((j) => j.id === q.lleva) : undefined, y = q.y + (q.clase === 'bola' ? 1.1 : 2.7);
			if (q.lleva !== yo.id) pon('c' + i, q.x, y, q.z, { tipo: q.clase, mio: q.clase === 'bola' ? d?.equipo === yo.equipo : mio, texto: q.clase === 'bola' ? (d ? (d.equipo === yo.equipo ? 'Cuídalo' : 'Quítasela') : 'Agárrala') : mio ? (enCasa(q) ? 'Defiende' : 'Recupérala') : d ? 'Cuídalo' : 'Róbala' }, true);
			else if (q.clase === 'bandera') { const b = this.p.cosas.find((o) => o.equipo === yo.equipo); if (b) pon('b' + i, b.bx, b.by + 2, b.bz, { tipo: 'base', mio: true, texto: 'Llévala aquí' }, true); }
		});
		this.marcas = l;
	}
	/** Quién está bajo la cruz: sale su nombre y, en el celular, dispara solo. */
	private mirarQue(yo: Jugador, propia: boolean) {
		if (this.cuadro % 3) return;
		let n = '';
		if (propia && yo.vivo) {
			const [dx, dy, dz] = rumbo(this.controles.giro, this.controles.alza), oy = yo.y + altoOjos(yo), m = this.p.mundo.rayo(yo.x, oy, yo.z, dx, dy, dz, 90);
			let d = m ? m.d : 90;
			for (const q of this.p.carros) { if (q.vuelve > 0 || q.id === yo.en) continue; const g = contraCarro(q, yo.x, oy, yo.z, dx, dy, dz, d); if (g) { d = g.d; const b = bando(this.p, q); n = b >= 0 && b !== yo.equipo ? tipoDe(q).nombre : ''; } }
			for (const j of this.p.jugadores) { if (!j.vivo || !enemigos(yo, j) || guardado(this.p, j)) continue; const g = contraCuerpo(j, yo.x, oy, yo.z, dx, dy, dz, d, j.talla); if (g) { d = g.d; n = j.nombre; } }
		}
		if (n !== this.hud.objetivo) this.hud.objetivo = n;
	}
	cerrar() { this.controles.cerrar(); this.pantalla = 'error'; }
}
void VIDA;
