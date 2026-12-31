// Dibuja una escena con WebGL 1 puro. No sabe de reglas: recibe mallas, huesos, chispas y luces.
import type { Pedazo } from './adornos';
import type { Mundo } from '../nucleo/mapa';
import { ANCHO_LUZ, caras, type Cara } from './caras';
import { AIRES, aLista, CIELO_GLSL, TOPE_LUZ } from './cielo';
import type { Forma } from './forma';
import { lente, por, uno, vista } from './mates';
import { calcomanias, pintar, type Lienzo, type NombreTextura } from './pixeles';
import { cuadritos } from './chispas';

export interface Malla { v: WebGLBuffer; i: WebGLBuffer; n: number }
export interface Dibujo { clave: string; /** Píxeles por metro. */ densidad: number; /** Cuánto alumbran los tonos claros. */ brilla?: number; pinta(): Lienzo }
export interface Figura {
	malla: Malla;
	/** Matrices de los huesos, una tras otra. */
	huesos: Float32Array;
	/** Ocho colores: el primero es blanco. */
	paleta: Float32Array;
	/** Pixel art que cubre las partes pintadas; `clave` lo reconoce para no pintarlo dos veces. */
	dibujo?: Dibujo;
	/** Cuánto sol y cuánto cielo le llega, de 0 a 1. */
	sol: number;
	cielo: number;
	/** Destello blanco al recibir un golpe. */
	golpe?: number;
	/** Borde de color para reconocer de lejos. */
	borde?: readonly [number, number, number];
}
export interface Camara { x: number; y: number; z: number; giro: number; alza: number; ladeo: number; fov: number }
export interface Luz { x: number; y: number; z: number; r: number; g: number; b: number; radio: number }
export interface Escena {
	esprais?: Quads;
	camara: Camara;
	t: number;
	figuras: Figura[];
	/** Lo que va pegado a la cámara: tus brazos y tu arma, en coordenadas de la vista. */
	manos: Figura[];
	fovManos: number;
	/** Fogonazos de tu arma, también pegados a la cámara. */
	destellos?: Quads;
	luces: Luz[];
	/** Quads ya armados: x y z, u v, r g b a, suma. */
	manchas: Quads;
	chispas: Quads;
	/** La pared de lluvia que cierra la isla: centro y radio. */
	cortina?: { x: number; z: number; r: number };
	/** Tiñe la pantalla de rojo al morir, de 0 a 1. */
	gris: number;
}
/** Bolsa de quads que se llena en cada cuadro sin crear basura. */
export class Quads {
	d: Float32Array;
	n = 0;
	constructor(readonly tope: number) { this.d = new Float32Array(tope * 4 * 10); }
	pon(x: number, y: number, z: number, u: number, v: number, r: number, g: number, b: number, a: number, suma: number) {
		const i = this.n++ * 10, d = this.d;
		d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = u; d[i + 4] = v; d[i + 5] = r; d[i + 6] = g; d[i + 7] = b; d[i + 8] = a; d[i + 9] = suma;
	}
	get lleno() { return this.n + 4 > this.tope * 4; }
}

const COMUN = `precision highp float;
uniform vec3 uOjo,uSol;uniform vec4 uL[3];uniform vec3 uLc[3];uniform float uGris;
${CIELO_GLSL}
vec3 puntual(vec3 p,vec3 n){vec3 s=vec3(0.);for(int i=0;i<3;i++){vec3 d=uL[i].xyz-p;float l=length(d),k=max(0.,1.-l/uL[i].w);s+=uLc[i]*k*k*(.35+.65*max(0.,dot(n,d/max(l,.01))));}return s;}
vec3 sale(vec3 c,vec3 p){
	vec3 d=p-uOjo;float l=length(d);
	vec3 niebla=cielo(normalize(vec3(d.x,max(d.y,0.)*.4+.02*l,d.z)),uSol)*.8;
	c=mix(c,niebla,(1.-exp(-l*uNiebla))*.8);
	c*=.82;c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);
	c=pow(c,vec3(.4545));
	float g=dot(c,vec3(.3,.6,.1));return mix(c,vec3(g*1.02,g*.93,g*.98),uGris);
}`;
const VS_MUNDO = `attribute vec3 aP;attribute vec2 aT,aL;attribute vec4 aC;attribute vec3 aN;uniform mat4 uVP;varying vec3 vP,vN;varying vec2 vT,vL;varying vec3 vC;
void main(){vP=aP;vN=aN;vT=aT;vL=aL;vC=aC.rgb;gl_Position=uVP*vec4(aP,1.);}`;
const FS_MUNDO = `#extension GL_OES_standard_derivatives : enable
${COMUN}
uniform sampler2D uT,uLuz;uniform float uCorta;uniform vec2 uTam;varying vec3 vP,vN;varying vec2 vT,vL;varying vec3 vC;
void main(){
	vec2 q=vT*uTam;
#if __VERSION__ >= 300 || defined(GL_OES_standard_derivatives)
	// Píxeles nítidos de cerca y suaves en su orilla, en cualquier tarjeta.
	vec2 z=floor(q+.5);q=z+clamp((q-z)/max(fwidth(q),1e-4),-.5,.5);
#endif
	vec4 t=texture2D(uT,q/uTam);if(uCorta>.5&&t.a<.5)discard;
	vec3 a=uCorta>.5?t.rgb*vC:mix(t.rgb,t.rgb*vC,t.a);a=pow(a,vec3(2.2));
	vec3 l=texture2D(uLuz,vL).rgb;l=l*l*${TOPE_LUZ.toFixed(1)};
	gl_FragColor=vec4(sale(a*(l+puntual(vP,vN)),vP),1.);
}`;
const VS_COSA = (n: number) => `attribute vec3 aP,aN;attribute vec4 aC;attribute vec2 aH;uniform mat4 uVP,uB[${n}];uniform vec3 uPal[8];varying vec3 vP,vN,vC;varying vec4 vO,vM;varying float vE;
void main(){mat4 m=uB[int(aH.x+.5)];vec4 p=m*vec4(aP,1.);vP=p.xyz;vO=vec4(aP,aC.r*1.417);vM=vec4(aN,step(abs(aC.a*255.-1.),.5));vN=(m*vec4(aN,0.)).xyz;vC=pow(aC.rgb*uPal[int(aC.a*255.+.5)],vec3(2.2));vE=aH.y/255.;gl_Position=uVP*p;}`;
const FS_COSA = `#extension GL_OES_standard_derivatives : enable
${COMUN}
uniform vec4 uA;uniform vec3 uBorde,uPi;uniform float uFijo,uDen;uniform vec2 uTam;uniform sampler2D uPx;varying vec3 vP,vN,vC;varying vec4 vO,vM;varying float vE;
void main(){
	// El dibujo se proyecta desde el costado, desde arriba o desde el frente, según hacia dónde mira la cara.
	vec3 co=vC;float lu=0.;
	if(uDen>.5){
		vec3 an=abs(vM.xyz);vec2 q=an.x>=an.y&&an.x>=an.z?vec2(-vO.z*sign(vM.x),vO.y):an.y>an.z?vec2(-vO.z,vO.x):vec2(-vO.x*sign(vM.z),vO.y);
		q=q*uDen+uTam*vec2(.5,.3);
#if __VERSION__ >= 300 || defined(GL_OES_standard_derivatives)
		vec2 z=floor(q+.5);q=z+clamp((q-z)/max(fwidth(q),1e-4),-.5,.5);
#endif
		vec4 t=texture2D(uPx,q/uTam);vec3 a=mix(t.rgb,t.rgb*uPi,t.a);
		co=mix(vC,pow(a*vO.w,vec3(2.2)),vM.w);lu=vM.w*uA.w*smoothstep(.45,.95,max(t.r,max(t.g,t.b)))*(1.-t.a);
	}
	vec3 n=normalize(vN),v=normalize(uFijo>.5?-vP:uOjo-vP);
	float d=max(0.,dot(n,uSol)),h=n.y*.5+.5,f=pow(1.-max(0.,dot(n,v)),4.);
	vec3 amb=mix(uAire[7],uAire[8],h)*(.4+.6*uA.y);
	vec3 l=uAire[4]*.74*d*uA.x+amb;
	float s=pow(max(0.,dot(n,normalize(uSol+v))),36.)*uA.x;
	vec3 c=co*(l+(uFijo>.5?vec3(0.):puntual(vP,n))+(uFijo>.5?uLc[0]*.5:vec3(0.)))+vec3(1.,.8,.55)*s*.12+uBorde*f*(.35+.65*uA.y);
	c=mix(c,vC*3.2,vE);c=mix(c,co*2.6,lu);c=mix(c,vec3(3.),uA.z);
	gl_FragColor=vec4(sale(c,uFijo>.5?uOjo:vP),1.);
}`;
const VS_CIELO = `attribute vec2 aP;uniform mat4 uI;varying vec3 vD;void main(){vD=(uI*vec4(aP,-1.,0.)).xyz;gl_Position=vec4(aP,1.,1.);}`;
const FS_CIELO = `${COMUN}
uniform float uTm;varying vec3 vD;
float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float nu(vec2 p){return ru(p)*.5+ru(p*2.1)*.27+ru(p*4.3)*.15+ru(p*8.7)*.08;}
void main(){
	vec3 d=normalize(vD),c;float k=max(0.,dot(d,uSol));
	if(d.y>-.002){
		c=cielo(d,uSol);
		vec2 q=d.xz/(d.y+.12);float n=nu(q*1.1+uTm*.006),m=smoothstep(.5,.78,n)*smoothstep(.0,.16,d.y);
		vec3 cl=mix(uAire[5],uAire[6],smoothstep(.35,1.,k*.6+.4*smoothstep(.45,.8,nu(q*1.1+uSol.xz*.16+uTm*.006)-n+.62)));
		c=mix(c,cl,m*.72);
		c+=uAire[4]*smoothstep(.9988,.9993,k)*2.6+uAire[4]*vec3(.41,.35,.26)*pow(k,240.);
	}else{
		// Agua: refleja el cielo y rompe el sol en destellos cuadrados.
		vec2 w=d.xz/-d.y*(uOjo.y+1.7)+uOjo.xz;float l=length(w-uOjo.xz);
		vec2 e=floor(w*2.2)/2.2;float o=ru(e*.55+uTm*.55)+ru(e*vec2(.9,.4)-uTm*.4)-1.;
		vec3 r=normalize(vec3(d.x+o*.16,-d.y+.035,d.z+o*.12));
		c=mix(uAire[9],cielo(r,uSol)*.78,.35+.65*pow(1.-min(1.,-d.y),4.));
		c+=uAire[4]*vec3(.76,.65,.52)*pow(max(0.,dot(r,uSol)),90.)*step(.12,o)*exp(-l*.002);
		c=mix(c,cielo(normalize(vec3(d.x,.03,d.z)),uSol)*.8,1.-exp(-l*uNiebla));
	}
	c*=.82;c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);c=pow(c,vec3(.4545));
	float g=dot(c,vec3(.3,.6,.1));gl_FragColor=vec4(mix(c,vec3(g*1.02,g*.93,g*.98),uGris),1.);
}`;
const VS_CORTINA = `attribute vec3 aP;uniform mat4 uVP;uniform vec3 uC;varying vec3 vP;varying float vA;void main(){vP=vec3(uC.x+cos(aP.z)*uC.z,mix(-3.,58.,aP.y),uC.y+sin(aP.z)*uC.z);vA=abs(cos(aP.z))>abs(sin(aP.z))?1.:0.;gl_Position=uVP*vec4(vP,1.);}`;
const FS_CORTINA = `precision highp float;uniform vec3 uOjo;uniform float uTm;varying vec3 vP;varying float vA;
float h(float n){return fract(sin(n*12.9898)*43758.5453);}
float capa(float w,float v,float l){float u=(vA>.5?vP.z:vP.x)/w,c=floor(u),k=h(c+w);return step(abs(fract(u)-.5),.17)*step(1.-l,fract(vP.y*.11/w*.4+uTm*v*(.7+.6*k)+k*7.));}
void main(){
	float d=distance(vP,uOjo),cerca=1.-smoothstep(18.,70.,d);
	float g=mix(.22,max(capa(.22,2.6,.3),capa(.6,1.5,.42)*.7),cerca)*.5+capa(2.4,.5,.55)*.16;
	float a=(.3+g)*(1.-smoothstep(20.,58.,vP.y))*smoothstep(.3,2.5,d);
	a=max(a,.75*(1.-smoothstep(0.,.5,abs(vP.y))));
	gl_FragColor=vec4(mix(vec3(.16,.33,.66),vec3(.72,.88,1.),g*1.15)*a,a);
}`;
const VS_CHISPA = `attribute vec3 aP;attribute vec2 aT;attribute vec4 aC;attribute float aS;uniform mat4 uVP;varying vec2 vT;varying vec4 vC;varying float vS;void main(){vT=aT;vC=aC;vS=aS;gl_Position=uVP*vec4(aP,1.);}`;
const FS_CHISPA = `precision mediump float;uniform sampler2D uT;varying vec2 vT;varying vec4 vC;varying float vS;void main(){vec4 t=texture2D(uT,vT)*vC;gl_FragColor=vec4(t.rgb*t.a,t.a*(1.-vS));}`;

type Prog = { vao?: WeakMap<Malla, WebGLVertexArrayObject>; p: WebGLProgram; a: Record<string, number>; u: Record<string, WebGLUniformLocation | null> };

export class Pintor {
	readonly gl: WebGLRenderingContext;
	private readonly gl2?: WebGL2RenderingContext;
	private mundo: Prog; private cosa: Prog; private solida: Prog; private cielo: Prog; private chispa: Prog; private cortina: Prog | null = null; private bCortina!: WebGLBuffer;
	private tex = new Map<string, WebGLTexture>();
	private mapa: { v: WebGLBuffer; i: WebGLBuffer; tramos: { tex: NombreTextura; de: number; n: number }[]; pega: { de: number; n: number }; luz: WebGLTexture; sol: number[]; alto: number; aire: Float32Array; niebla: number } | null = null;
	private pantalla: WebGLBuffer; private bChispa: WebGLBuffer; private iChispa: WebGLBuffer;
	private aniso: { TEXTURE_MAX_ANISOTROPY_EXT: number } | null;
	fondo: Malla | null = null;
	extra: Malla | null = null;
	/** Adornos de un mapa grande: cada pedazo se arma cuando la cámara se acerca y se dibuja solo si se ve. */
	private pedazos: (Pedazo & { malla?: Malla })[] = [];
	/** Hasta dónde se ven los adornos, en metros: baja con la calidad. */
	lejos = 125;
	ponerPedazos(l: Pedazo[]) { this.pedazos = l.map((q) => ({ ...q })); }
	/** Arma el pedazo más cercano que falte. Se llama una vez por cuadro. Devuelve si quedan. */
	armarPedazo(x: number, z: number, hasta = this.lejos + 25): boolean {
		let m: (typeof this.pedazos)[number] | undefined, d = hasta;
		for (const q of this.pedazos) if (!q.malla) { const l = Math.hypot(q.x - x, q.z - z) - q.r; if (l < d) { d = l; m = q; } }
		if (m) m.malla = this.malla(m.arma());
		return !!m;
	}
	ancho = 1; alto = 1;
	/** Los espráis se dibujan la primera vez que alguien pone uno. */
	lamina: (() => Lienzo) | null = null;
	private unaCaja = uno();
	private blanca = new Float32Array(24).fill(1);

	constructor(gl: WebGLRenderingContext) {
		this.gl = gl;
		this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
		if ('createVertexArray' in gl) this.gl2 = gl as WebGL2RenderingContext;
		else gl.getExtension('OES_standard_derivatives');
		this.mundo = this.programa(VS_MUNDO, FS_MUNDO);
		this.cosa = this.programa(VS_COSA(11), FS_COSA);
		this.solida = this.programa(VS_COSA(1), FS_COSA);
		this.cielo = this.programa(VS_CIELO, FS_CIELO);
		this.chispa = this.programa(VS_CHISPA, FS_CHISPA);
		this.pantalla = this.bufer(new Float32Array([-1, -1, 3, -1, -1, 3]));
		this.bChispa = gl.createBuffer()!;
		const q = new Uint16Array(4096 * 6);
		for (let i = 0; i < 4096; i++) q.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
		this.iChispa = this.indices(q);
		this.tex.set('chispas', this.textura(cuadritos(), false));
		gl.enable(gl.CULL_FACE);
		gl.enable(gl.DEPTH_TEST);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
	}

	private programa(vs: string, fs: string): Prog {
		// Una sola fuente para ambas versiones. En GLSL ES 3 las derivadas son nativas.
		if (this.gl2) {
			const version = '#version 300 es\n';
			vs = version + vs.replace(/\battribute\b/g, 'in').replace(/\bvarying\b/g, 'out');
			fs = version + 'out highp vec4 colorFinal;\n' + fs
				.replace(/^#extension GL_OES_standard_derivatives : enable/, '')
				.replace(/\bvarying\b/g, 'in').replace(/\btexture2D\b/g, 'texture').replace(/\bgl_FragColor\b/g, 'colorFinal');
		}
		const gl = this.gl, p = gl.createProgram()!;
		for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
			const h = gl.createShader(t)!;
			gl.shaderSource(h, s);
			gl.compileShader(h);
			if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h) ?? 'sombreador');
			gl.attachShader(p, h);
		}
		gl.linkProgram(p);
		if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? 'enlace');
		const a: Prog['a'] = {}, u: Prog['u'] = {};
		for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i)!.name; a[n] = gl.getAttribLocation(p, n); }
		for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i)!.name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
		return { p, a, u };
	}
	/** La pared de agua. Su programa se arma la primera vez que hace falta. */
	private llover(vp: Float32Array, e: Escena, c: { x: number; z: number; r: number }) {
		const gl = this.gl, N = 96, p = (this.cortina ??= this.programa(VS_CORTINA, FS_CORTINA));
		if (!this.bCortina) { const v: number[] = []; for (let i = 0; i <= N; i++) for (const y of [0, 1]) v.push(0, y, (i / N) * Math.PI * 2); this.bCortina = this.bufer(new Float32Array(v)); }
		this.usar(p);
		gl.uniformMatrix4fv(p.u.uVP, false, vp); gl.uniform3f(p.u.uC, c.x, c.z, c.r); gl.uniform3f(p.u.uOjo, e.camara.x, e.camara.y, e.camara.z); gl.uniform1f(p.u.uTm, e.t % 600);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.bCortina);
		gl.vertexAttribPointer(p.a.aP, 3, gl.FLOAT, false, 0, 0);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, (N + 1) * 2);
	}
	private bufer(d: ArrayBufferView) { const b = this.gl.createBuffer()!; this.gl.bindBuffer(this.gl.ARRAY_BUFFER, b); this.gl.bufferData(this.gl.ARRAY_BUFFER, d, this.gl.STATIC_DRAW); return b; }
	private indices(d: ArrayBufferView) { const b = this.gl.createBuffer()!; this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER, b); this.gl.bufferData(this.gl.ELEMENT_ARRAY_BUFFER, d, this.gl.STATIC_DRAW); return b; }
	private tam = new Map<WebGLTexture, [number, number]>();
	/** Bota las texturas con ese nombre; se pintan otra vez cuando hagan falta. */
	olvidar(cuales: RegExp) { for (const [k, t] of this.tex) if (cuales.test(k)) { this.gl.deleteTexture(t); this.tam.delete(t); this.tex.delete(k); } }
	private textura(l: Lienzo, repite = true) {
		const gl = this.gl, t = gl.createTexture()!;
		this.tam.set(t, [l.w, l.h]);
		gl.bindTexture(gl.TEXTURE_2D, t);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, l.w, l.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, l.d);
		gl.generateMipmap(gl.TEXTURE_2D);
		// De cerca se ven los píxeles; de lejos se suavizan para que no parpadeen.
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, repite ? gl.LINEAR : gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, repite ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST);
		const w = repite ? gl.REPEAT : gl.CLAMP_TO_EDGE;
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
		if (this.aniso && repite) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
		return t;
	}

	malla(f: Forma): Malla {
		const n = f.v.length / 12, b = new ArrayBuffer(n * 24), d = new Float32Array(b), c = new Int8Array(b), u = new Uint8Array(b), v = f.v, i = f.i;
		for (let k = 0; k < n; k++) {
			for (let q = 0; q < 3; q++) { d[k * 6 + q] = v[k * 12 + q]; c[k * 24 + 12 + q] = Math.round(v[k * 12 + 3 + q] * 127); u[k * 24 + 16 + q] = Math.min(255, Math.round(v[k * 12 + 6 + q] * (v[k * 12 + 9] ? 180 : 255))); }
			u[k * 24 + 19] = v[k * 12 + 9];
			u[k * 24 + 20] = v[k * 12 + 10];
			u[k * 24 + 21] = Math.round(v[k * 12 + 11] * 255);
		}
		// Los triángulos se orientan solos según las normales.
		for (let k = 0; k < i.length; k += 3) {
			const [p, q, r] = [i[k] * 12, i[k + 1] * 12, i[k + 2] * 12], ax = v[q] - v[p], ay = v[q + 1] - v[p + 1], az = v[q + 2] - v[p + 2], bx = v[r] - v[p], by = v[r + 1] - v[p + 1], bz = v[r + 2] - v[p + 2];
			const nx = v[p + 3] + v[q + 3] + v[r + 3], ny = v[p + 4] + v[q + 4] + v[r + 4], nz = v[p + 5] + v[q + 5] + v[r + 5];
			if ((ay * bz - az * by) * nx + (az * bx - ax * bz) * ny + (ax * by - ay * bx) * nz < 0) { const t = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = t; }
		}
		return { v: this.bufer(new Uint8Array(b)), i: this.indices(new Uint16Array(i)), n: i.length };
	}

	/** Al cambiar de mapa se devuelve la memoria de los adornos viejos. */
	quitarAdornos() { for (const m of [this.fondo, this.extra, ...this.pedazos.map((q) => q.malla)]) if (m) { this.gl.deleteBuffer(m.v); this.gl.deleteBuffer(m.i); } this.fondo = this.extra = null; this.pedazos = []; }
	/** Arma el mapa. La luz llega después: mientras tanto se ve parejo y ya se puede jugar. */
	ponerMapa(m: Mundo) {
		const gl = this.gl, { caras: cs, alto } = caras(m), orden = [...cs].sort((a, b) => (a.tex < b.tex ? -1 : a.tex > b.tex ? 1 : 0));
		const L = 48, pegas = letreros(m, cs), total = orden.length + pegas.length, buf = new ArrayBuffer(total * 4 * L), d = new Float32Array(buf), u = new Uint8Array(buf), s = new Int8Array(buf), idx = new Uint16Array(total * 6);
		const tramos: { tex: NombreTextura; de: number; n: number }[] = [];
		const pon = (c: Cara, k: number, tinte: number) => {
			for (let q = 0; q < 4; q++) {
				const i = (k * 4 + q) * (L / 4), j = (k * 4 + q) * L, e = q === 1 || q === 2, r = q > 1;
				d.set(c.p[q], i);
				d.set(c.uv[q], i + 3);
				d[i + 5] = (c.lx + (e ? c.lw - 0.5 : 0.5)) / ANCHO_LUZ;
				d[i + 6] = (c.ly + (r ? c.lh - 0.5 : 0.5)) / alto;
				u.set([(tinte >> 16) & 255, (tinte >> 8) & 255, tinte & 255, 255], j + 28);
				s.set(c.n.map((v) => Math.round(v * 127)), j + 32);
			}
			idx.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3], k * 6);
		};
		orden.forEach((c, k) => {
			pon(c, k, c.b.tinte);
			const t = tramos[tramos.length - 1];
			if (t?.tex === c.tex) t.n += 6; else tramos.push({ tex: c.tex, de: k * 6, n: 6 });
			if (!this.tex.has(c.tex)) this.tex.set(c.tex, this.textura(pintar(c.tex)));
		});
		pegas.forEach((c, k) => pon(c, orden.length + k, c.tinte));
		if (!this.tex.has('pegas')) this.tex.set('pegas', this.textura(calcomanias().l));
		if (this.mapa) { gl.deleteBuffer(this.mapa.v); gl.deleteBuffer(this.mapa.i); gl.deleteTexture(this.mapa.luz); }
		const luz = gl.createTexture()!;
		gl.bindTexture(gl.TEXTURE_2D, luz);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([140, 124, 122]));
		const l = Math.hypot(...m.datos.sol);
		this.mapa = { v: this.bufer(new Uint8Array(buf)), i: this.indices(idx), tramos, aire: aLista(AIRES[m.datos.id] ?? AIRES.patio), niebla: (AIRES[m.datos.id] ?? AIRES.patio).niebla, pega: { de: orden.length * 6, n: pegas.length * 6 }, luz, sol: m.datos.sol.map((v) => v / l), alto };
	}
	ponerLuz(img: TexImageSource | { w: number; h: number; d: Uint8Array }) {
		if (!this.mapa) return;
		const gl = this.gl;
		gl.bindTexture(gl.TEXTURE_2D, this.mapa.luz);
		if ('d' in img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, img.w, img.h, 0, gl.RGB, gl.UNSIGNED_BYTE, img.d);
		else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	}
	get sol() { return this.mapa!.sol; }

	private usar(p: Prog) { this.gl.useProgram(p.p); for (let i = 0; i < 8; i++) if (Object.values(p.a).includes(i)) this.gl.enableVertexAttribArray(i); else this.gl.disableVertexAttribArray(i); }
	private comunes(p: Prog, e: Escena, sol = this.mapa!.sol) {
		const gl = this.gl, c = e.camara, l = new Float32Array(12), k = new Float32Array(9);
		for (let i = 0; i < 3; i++) { const q = e.luces[i]; l.set(q ? [q.x, q.y, q.z, q.radio] : [0, -99, 0, 1], i * 4); if (q) k.set([q.r, q.g, q.b], i * 3); }
		gl.uniform3f(p.u.uOjo, c.x, c.y, c.z);
		gl.uniform3fv(p.u.uSol, sol);
		gl.uniform3fv(p.u.uAire, this.mapa!.aire);
		gl.uniform1f(p.u.uNiebla, this.mapa!.niebla);
		if (p.u.uL) { gl.uniform4fv(p.u.uL, l); gl.uniform3fv(p.u.uLc, k); }
		gl.uniform1f(p.u.uGris, e.gris);
	}
	private enlazarMalla(p: Prog, m: Malla) {
		const gl = this.gl, F = gl.FLOAT, U = gl.UNSIGNED_BYTE;
		// Los índices de atributos pueden variar entre el programa rígido y el animado.
		if (this.gl2) {
			const cache = p.vao ??= new WeakMap<Malla, WebGLVertexArrayObject>();
			const previo = cache.get(m);
			if (previo) { this.gl2.bindVertexArray(previo); return; }
			const vao = this.gl2.createVertexArray();
			this.gl2.bindVertexArray(vao);
			if (vao) cache.set(m, vao);
			for (const i of Object.values(p.a)) gl.enableVertexAttribArray(i);
		}
		gl.bindBuffer(gl.ARRAY_BUFFER, m.v);
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
		gl.vertexAttribPointer(p.a.aP, 3, F, false, 24, 0);
		gl.vertexAttribPointer(p.a.aN, 3, gl.BYTE, true, 24, 12);
		gl.vertexAttribPointer(p.a.aC, 4, U, true, 24, 16);
		gl.vertexAttribPointer(p.a.aH, 2, U, false, 24, 20);
	}
	private cosas(p: Prog, vp: Float32Array, lista: Figura[], fijo: number) {
		const gl = this.gl;
		gl.uniformMatrix4fv(p.u.uVP, false, vp);
		gl.uniform1f(p.u.uFijo, fijo);
		for (const f of lista) {
			this.enlazarMalla(p, f.malla);
			gl.uniformMatrix4fv(p.u.uB, false, f.huesos);
			gl.uniform3fv(p.u.uPal, f.paleta);
			const d = f.dibujo;
			gl.uniform4f(p.u.uA, f.sol, f.cielo, f.golpe ?? 0, d?.brilla ?? 0);
			gl.uniform1f(p.u.uDen, d?.densidad ?? 0);
			if (d) { if (!this.tex.has(d.clave)) this.tex.set(d.clave, this.textura(d.pinta())); this.pega(p.u.uPx, d.clave, 0); gl.uniform2fv(p.u.uTam, this.tam.get(this.tex.get(d.clave)!)!); gl.uniform3f(p.u.uPi, f.paleta[3] / 1.416, f.paleta[4] / 1.416, f.paleta[5] / 1.416); }
			gl.uniform3fv(p.u.uBorde, f.borde ?? [0.2, 0.17, 0.2]);
			gl.drawElements(gl.TRIANGLES, f.malla.n, gl.UNSIGNED_SHORT, 0);
		}
		this.gl2?.bindVertexArray(null);
	}
	private quads(vp: Float32Array, q: Quads, tex: string) {
		if (!q.n) return;
		const gl = this.gl, p = this.chispa, F = gl.FLOAT;
		this.usar(p);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.bChispa);
		gl.bufferData(gl.ARRAY_BUFFER, q.d.subarray(0, q.n * 10), gl.DYNAMIC_DRAW);
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iChispa);
		gl.vertexAttribPointer(p.a.aP, 3, F, false, 40, 0);
		gl.vertexAttribPointer(p.a.aT, 2, F, false, 40, 12);
		gl.vertexAttribPointer(p.a.aC, 4, F, false, 40, 20);
		gl.vertexAttribPointer(p.a.aS, 1, F, false, 40, 36);
		gl.uniformMatrix4fv(p.u.uVP, false, vp);
		this.pega(p.u.uT, tex, 0);
		gl.drawElements(gl.TRIANGLES, (q.n / 4) * 6, gl.UNSIGNED_SHORT, 0);
	}
	private pega(u: WebGLUniformLocation | null, t: string | WebGLTexture, n: number) {
		const gl = this.gl;
		gl.activeTexture(gl.TEXTURE0 + n);
		gl.bindTexture(gl.TEXTURE_2D, typeof t === 'string' ? this.tex.get(t)! : t);
		gl.uniform1i(u, n);
	}

	cuadro(e: Escena) {
		const gl = this.gl, m = this.mapa, c = e.camara;
		if (!m) return;
		gl.viewport(0, 0, this.ancho, this.alto);
		const v = vista(c.x, c.y, c.z, c.giro, c.alza, c.ladeo), pr = lente(c.fov, this.ancho / this.alto, 0.08, 700), vp = por(pr, v);
		gl.depthMask(true);
		gl.disable(gl.BLEND);
		gl.clear(gl.DEPTH_BUFFER_BIT);

		// Mundo.
		let p = this.mundo;
		this.usar(p);
		this.comunes(p, e);
		gl.uniformMatrix4fv(p.u.uVP, false, vp);
		gl.bindBuffer(gl.ARRAY_BUFFER, m.v);
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
		gl.vertexAttribPointer(p.a.aP, 3, gl.FLOAT, false, 48, 0);
		gl.vertexAttribPointer(p.a.aT, 2, gl.FLOAT, false, 48, 12);
		gl.vertexAttribPointer(p.a.aL, 2, gl.FLOAT, false, 48, 20);
		gl.vertexAttribPointer(p.a.aC, 4, gl.UNSIGNED_BYTE, true, 48, 28);
		gl.vertexAttribPointer(p.a.aN, 3, gl.BYTE, true, 48, 32);
		this.pega(p.u.uLuz, m.luz, 1);
		gl.uniform1f(p.u.uCorta, 0);
		for (const t of m.tramos) { this.pega(p.u.uT, t.tex, 0); gl.uniform2fv(p.u.uTam, this.tam.get(this.tex.get(t.tex)!)!); gl.drawElements(gl.TRIANGLES, t.n, gl.UNSIGNED_SHORT, t.de * 2); }
		if (m.pega.n) { this.pega(p.u.uT, 'pegas', 0); gl.uniform2f(p.u.uTam, 128, 128); gl.uniform1f(p.u.uCorta, 1); gl.drawElements(gl.TRIANGLES, m.pega.n, gl.UNSIGNED_SHORT, m.pega.de * 2); }

		// Lo suelto y los personajes.
		p = this.solida;
		this.usar(p);
		this.comunes(p, e);
		const fijas: Figura[] = [];
		if (this.fondo) fijas.push({ malla: this.fondo, huesos: this.unaCaja, paleta: this.blanca, sol: 0.55, cielo: 1, borde: [0, 0, 0] });
		if (this.extra?.n) fijas.push({ malla: this.extra, huesos: this.unaCaja, paleta: this.blanca, sol: 0.8, cielo: 0.8, borde: [0.1, 0.1, 0.1] });
		const sg = Math.sin(c.giro), cg = Math.cos(c.giro);
		for (const q of this.pedazos) { if (!q.malla?.n) continue; const dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz); if (d - q.r < this.lejos && (d < q.r * 1.6 || -sg * dx - cg * dz > -q.r)) fijas.push({ malla: q.malla, huesos: this.unaCaja, paleta: this.blanca, sol: 0.8, cielo: 0.8, borde: [0.1, 0.1, 0.1] }); }
		this.cosas(p, vp, [...fijas, ...e.figuras.filter((f) => f.huesos.length === 16)], 0);
		p = this.cosa;
		this.usar(p);
		this.comunes(p, e);
		this.cosas(p, vp, e.figuras.filter((f) => f.huesos.length > 16), 0);

		// Cielo y agua, solo donde no hay nada.
		p = this.cielo;
		this.usar(p);
		this.comunes(p, e);
		gl.uniform1f(p.u.uTm, e.t);
		const i = this.inversaVista(v, c.fov);
		gl.uniformMatrix4fv(p.u.uI, false, i);
		gl.bindBuffer(gl.ARRAY_BUFFER, this.pantalla);
		gl.vertexAttribPointer(p.a.aP, 2, gl.FLOAT, false, 0, 0);
		gl.depthFunc(gl.LEQUAL);
		gl.depthMask(false);
		gl.drawArrays(gl.TRIANGLES, 0, 3);

		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.disable(gl.CULL_FACE);
		gl.enable(gl.POLYGON_OFFSET_FILL);
		gl.polygonOffset(-2, -2);
		this.quads(vp, e.manchas, 'chispas');
		if (e.esprais?.n) { if (!this.tex.has('esprais')) this.tex.set('esprais', this.textura(this.lamina!(), false)); this.quads(vp, e.esprais, 'esprais'); }
		gl.disable(gl.POLYGON_OFFSET_FILL);
		if (e.cortina && e.cortina.r > 0.5) this.llover(vp, e, e.cortina);
		this.quads(vp, e.chispas, 'chispas');
		gl.enable(gl.CULL_FACE);
		gl.disable(gl.BLEND);
		gl.depthMask(true);

		// Tus manos, con su propio lente y encima de todo.
		if (e.manos.length) {
			gl.clear(gl.DEPTH_BUFFER_BIT);
			p = this.solida;
			this.usar(p);
			// El sol se pasa a coordenadas de la vista.
			const [sx, sy, sz] = m.sol;
			this.comunes(p, e, [v[0] * sx + v[4] * sy + v[8] * sz, v[1] * sx + v[5] * sy + v[9] * sz, v[2] * sx + v[6] * sy + v[10] * sz]);
			const lm = lente(e.fovManos, this.ancho / this.alto, 0.02, 10);
			this.cosas(p, lm, e.manos, 1);
			if (e.destellos?.n) {
				gl.enable(gl.BLEND);
				gl.disable(gl.CULL_FACE);
				gl.depthMask(false);
				this.quads(lm, e.destellos, 'chispas');
				gl.depthMask(true);
				gl.enable(gl.CULL_FACE);
				gl.disable(gl.BLEND);
			}
		}
	}
	private inversaVista(v: Float32Array, fov: number): Float32Array {
		const t = Math.tan(fov / 2), a = (t * this.ancho) / this.alto, r = new Float32Array(16);
		for (let k = 0; k < 3; k++) { r[k] = v[k * 4] * a; r[4 + k] = v[k * 4 + 1] * t; r[8 + k] = v[k * 4 + 2]; }
		return r;
	}
}

/** Letreros sobre los contenedores y marcas en el piso. */
function letreros(m: Mundo, cs: Cara[]): (Cara & { tinte: number })[] {
	const { donde } = calcomanias(), r: (Cara & { tinte: number })[] = [], T = 128;
	const pega = (c: Cara, n: string, s: number, t: number, w: number, tinte = 0xffffff) => {
		const [x, y, a, h] = donde[n], alto = (w * h) / a, q = (s1: number, t1: number) => { const p = [0, 0, 0] as [number, number, number]; for (let k = 0; k < 3; k++) p[k] = c.p[0][k] + ((c.p[1][k] - c.p[0][k]) * s1) / c.U + ((c.p[3][k] - c.p[0][k]) * t1) / c.V + c.n[k] * 0.012; return p; };
		const L = (v: number, o: number, l: number) => o + v * (l - 1);
		// La luz sale de la misma cara: basta un rectángulo dentro del suyo.
		r.push({ ...c, p: [q(s, t), q(s + w, t), q(s + w, t + alto), q(s, t + alto)], uv: [[x / T, y / T], [(x + a) / T, y / T], [(x + a) / T, (y + h) / T], [x / T, (y + h) / T]], lx: L(s / c.U, c.lx, c.lw), ly: L(t / c.V, c.ly, c.lh), lw: Math.max(1, (w / c.U) * (c.lw - 1)), lh: Math.max(1, (alto / c.V) * (c.lh - 1)), tinte });
	};
	let k = 0;
	for (const c of cs) {
		if (c.tex === 'contLado' && c.U > 5) {
			k = (k * 7 + 5) % 31;
			if (k % 4 === 0) pega(c, 'pumzaka', 0.9, 1.05, 4.2);
			else if (k % 4 === 1) { pega(c, 'nini', 0.6, 1.5, 3); pega(c, 'logo', 4.3, 0.9, 1.1); }
			else if (k % 4 === 2) pega(c, 'klari', 1.6, 1.35, 2.9);
			else pega(c, 'canal', 0.6, 1.6, 2.6);
			pega(c, 'serie', 4.1, 0.32, 1.4);
		} else if (c.tex === 'contPunta' && c.U > 2) pega(c, 'serie', 1.35, 1.86, 0.8);
		else if (c.b.mat === 'concreto' && c.n[1] < 0.5 && c.U >= 2.9 && c.V < 1.1 && c.V > 0.6) pega(c, 'peligro', 0.1, 0.28, c.U - 0.2);
	}
	// Rayas amarillas en el asfalto.
	const piso = cs.find((c) => c.tex === 'asfalto');
	if (piso && m.datos.id === 'patio') {
		const [x0, , z1] = piso.p[0], raya = (x: number, z: number, w: number, h: number) => { const n = r.length; pega(piso, 'raya', x - x0, z1 - z - h, w); const c = r[n]; c.p[2] = [x + w, 0.012, z]; c.p[3] = [x, 0.012, z]; c.p[0] = [x, 0.012, z + h]; c.p[1] = [x + w, 0.012, z + h]; c.lh = (h / piso.V) * (piso.lh - 1); };
		raya(-22, 20, 44, 0.18);
		raya(-11, -7.6, 24, 0.16);
		raya(-8, 3.4, 17, 0.16);
		for (let i = 0; i < 9; i++) raya(-8 + i * 2, 4, 0.9, 1.9);
		raya(-27, -7.9, 5, 0.16);
		raya(8.2, -7.6, 0.16, 11);
	}
	return r;
}
