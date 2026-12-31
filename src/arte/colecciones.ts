// Arte ligero de Pumzaka. Dibujamos motivos, no una máscara de rayas recoloreada.
// Las composiciones son específicas del soporte; los derechos y el número de colección no cambian.
import { hex, Lienzo } from '../motor/pixeles';
import type { TipoArma } from '../nucleo/datos';
import type { ClaseCarro } from '../nucleo/carros';
export type Soporte = TipoArma | ClaseCarro;
export const SOPORTES: Soporte[] = ['metralleta','sniper','bazuca','rifle','escopeta','pistola','pickup','tanque','heli','avion'];
type V = [number,number];
const TINTA=0x21182c, CREMA=0xffebbc, BLANCO=0xfff4de;
const caja=(l:Lienzo,x:number,y:number,w:number,h:number,c:number)=>l.caja(x,y,w,h,hex(c),0);
const disco=(l:Lienzo,x:number,y:number,rx:number,ry:number,c:number)=>{for(let j=-ry;j<=ry;j++)for(let i=-rx;i<=rx;i++)if(i*i/(rx*rx)+j*j/(ry*ry)<=1)l.px(x+i,y+j,hex(c),0);};
const linea=(l:Lienzo,a:V,b:V,c:number,g=1)=>{const n=Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]));for(let i=0;i<=n;i++){const t=i/Math.max(1,n);caja(l,Math.round(a[0]+(b[0]-a[0])*t),Math.round(a[1]+(b[1]-a[1])*t),g,g,c);}};
const pol=(l:Lienzo,p:V[],c:number)=>{const x0=Math.max(0,Math.floor(Math.min(...p.map(v=>v[0])))),x1=Math.min(127,Math.ceil(Math.max(...p.map(v=>v[0])))),y0=Math.max(0,Math.floor(Math.min(...p.map(v=>v[1])))),y1=Math.min(63,Math.ceil(Math.max(...p.map(v=>v[1]))));for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let dentro=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])dentro=!dentro;}if(dentro)l.px(x,y,hex(c),0);}};
const estrella=(l:Lienzo,x:number,y:number,r:number,c:number)=>{pol(l,[[x,y+r],[x+2,y+2],[x+r,y],[x+2,y-2],[x,y-r],[x-2,y-2],[x-r,y],[x-2,y+2]],c);};
const az=(x:number,y:number,n:number)=>((Math.imul(x+17,374761393)^Math.imul(y+31,668265263)^Math.imul(n+1,1274126177))>>>0)%997;

export function coleccion(n:number,a:number,b:number,soporte:Soporte='rifle'):Lienzo {
	const l=new Lienzo(128,64,hex(a),n?0:255);
	if(!n)return l;
	// Capa de fondo mate, contrastes amplios y emblemas hechos a escala de juego.
	switch(n){
	case 1: // Diablo rojo: cuernos, ojos y llamas, no rayas.
		for(let x=0;x<128;x+=24){pol(l,[[x-8,0],[x+3,24],[x+8,9],[x+15,37],[x+23,0]],0x8e1b2c);pol(l,[[x,0],[x+9,17],[x+15,0]],b);}
		disco(l,64,34,18,13,TINTA);pol(l,[[48,40],[47,58],[59,45]],b);pol(l,[[80,40],[81,58],[69,45]],b);linea(l,[52,35],[61,32],CREMA,3);linea(l,[68,32],[77,35],CREMA,3);break;
	case 2: // Raspao: hielo triturado y tres jarabes.
		for(let y=0;y<64;y+=9)for(let x=0;x<128;x+=11){const t=az(x,y,n);disco(l,x+t%7,y+t%4,4,3,[0xff8baf,0x9bf3ff,0xfff6df][t%3]);}
		pol(l,[[54,10],[74,10],[80,37],[48,37]],0x3bc6df);disco(l,64,40,19,12,BLANCO);linea(l,[69,43],[75,60],b,3);break;
	case 3: // Jaguar: rosetas irregulares, ojos esmeralda.
		for(let i=0;i<48;i++){let x=az(i,4,n)%128,y=az(i,8,n)%64;disco(l,x,y,5+i%3,3+i%2,TINTA);disco(l,x+1,y,2+i%2,2,0xb76429);}
		disco(l,64,33,18,13,0xdca653);disco(l,56,34,5,3,0x78dab2);disco(l,72,34,5,3,0x78dab2);disco(l,64,26,4,2,TINTA);break;
	case 4: // Selva: hojas, nervaduras y pequeñas flores.
		for(let i=0;i<24;i++){const x=az(i,8,n)%128,y=az(i,4,n)%64,s=i%2?1:-1;pol(l,[[x-10,y],[x,y+10*s],[x+12,y],[x,y-5*s]],[0x317b4a,0x93c45a,0x28573d][i%3]);linea(l,[x-7,y],[x+8,y],0xc2cb72);}
		for(const x of [17,63,103]){disco(l,x,32,5,5,0xf5b95e);disco(l,x,32,2,2,0x922c46);}break;
	case 5: // Circuito: pistas ortogonales y nodos.
		for(let i=0;i<9;i++){const y=6+i*6,x=az(i,3,n)%38;linea(l,[x,y],[48+i*3,y],b);linea(l,[48+i*3,y],[48+i*3,32],b);disco(l,x,y,2,2,0x7af8e4);}
		caja(l,52,18,25,26,0x273d61);caja(l,55,21,19,20,b);caja(l,58,24,13,14,a);estrella(l,64,31,5,CREMA);break;
	case 6: case 15: case 19: case 26: { // Paisajes y auroras: planos, cielo y luz.
		const noche=n===19||n===26, niebla=n===15;
		for(let y=0;y<64;y++){const c=niebla?[0x93b0aa,0xbbd4ca,0xe6f0ea][Math.min(2,Math.floor(y/22))]:noche?[0x17243c,0x283e68,0x594c91][Math.min(2,Math.floor(y/22))]:[0x964c7b,0xda7b72,0xffbd68][Math.min(2,Math.floor(y/22))];caja(l,0,y,128,1,c);}
		if(!noche)disco(l,83,38,15,15,niebla?0xdde8c4:0xffe2a0);
		pol(l,[[0,0],[0,15],[18,24],[37,12],[59,31],[78,14],[100,27],[127,13],[127,0]],niebla?0x587f75:0x293859);
		pol(l,[[0,0],[0,7],[25,15],[51,4],[75,18],[94,7],[127,17],[127,0]],niebla?0x315952:0x171f36);
		if(noche){for(let x=0;x<128;x++)for(let y=25;y<64;y++){const d=Math.abs(y-38-9*Math.sin(x/15));if(d<2)l.px(x,y,hex(b),0);else if(d<5)l.px(x,y,hex(0x419ba3),0);}for(let i=0;i<17;i++)estrella(l,az(i,6,n)%128,42+az(i,7,n)%20,1+i%2,CREMA);}break;}
	case 7: // Historieta: viñetas y bocadillo.
		for(let y=0;y<64;y++)for(let x=0;x<128;x++)if(x%5===0&&y%5===0)l.px(x,y,hex(0xd2ba89),0);
		pol(l,[[44,12],[50,25],[39,33],[53,37],[49,51],[65,43],[76,55],[79,41],[91,39],[82,26],[90,16],[71,18],[65,5],[59,19]],TINTA);
		disco(l,65,32,19,12,b);l.texto(53,29,'PUM',hex(BLANCO),2,0);break;
	case 8: case 17: // Frutas: plátano curvo o mango con sal.
		for(let i=0;i<6;i++){const x=12+i*21,y=i%2?19:44;disco(l,x,y,8,11,0xffb834);disco(l,x-3,y-3,5,7,n===17?0xe78128:0xfbe35f);if(n===17){pol(l,[[x,y+7],[x+8,y+15],[x+14,y+10]],0x4a8249);caja(l,x-1,y+5,2,5,0x6a492e);}else{disco(l,x+2,y+3,5,9,a);caja(l,x-2,y+8,3,3,0x754923);}}break;
	case 9: // Noche estrellada: constelaciones.
		for(let i=0;i<22;i++)estrella(l,az(i,11,n)%128,az(i,12,n)%64,1+i%4,[0xffdc8b,0xab9ef3,b][i%3]);
		for(const [p,q] of [[[18,20],[34,34]],[[34,34],[51,25]],[[51,25],[79,43]],[[79,43],[101,21]]] as [V,V][])linea(l,p,q,0x929ac7);
		for(const [x,y] of [[18,20],[34,34],[51,25],[79,43],[101,21]])estrella(l,x,y,4,CREMA);break;
	case 10: // Tucán: plumas y pico articulado.
		for(let x=0;x<128;x+=13)pol(l,[[x-2,0],[x+11,0],[x+4,21]],0x295a47);
		disco(l,58,32,16,19,0x172030);disco(l,62,39,11,11,CREMA);pol(l,[[68,47],[98,38],[69,31]],0xffb52e);pol(l,[[94,39],[99,38],[93,32]],TINTA);disco(l,66,44,3,3,0x25c5b5);disco(l,67,44,1,1,TINTA);break;
	case 11: // Casete: etiqueta, dos carretes, cinta.
		caja(l,14,8,100,48,TINTA);caja(l,18,12,92,40,0xcbbd9b);caja(l,18,37,92,15,0xe27b53);caja(l,31,21,66,15,0x483e44);
		for(const x of [44,84]){disco(l,x,28,7,7,0xffefd6);disco(l,x,28,3,3,TINTA);}l.texto(46,43,'LADO A',hex(TINTA),1,0);break;
	case 12: // Lava fracturada, grietas no bandas.
		for(const [x,y] of [[3,22],[18,56],[34,15],[55,44],[72,10],[90,54],[115,27]]){const pts:V[]=[[x-12,y-14],[x,y],[x+12,y-5],[x+23,y+13]];for(let i=1;i<pts.length;i++){linea(l,pts[i-1],pts[i],0x87322c,5);linea(l,pts[i-1],pts[i],0xff7428,2);}}pol(l,[[42,8],[57,50],[68,50],[91,8]],TINTA);pol(l,[[52,35],[57,50],[68,50],[74,35],[64,41],[58,31]],b);break;
	case 13: // Arrecife: ramas, peces, burbujas.
		for(let i=0;i<8;i++){const x=i*18,y=12+i%3*4;linea(l,[x,y],[x+4,y+21],0xff8fa0,3);linea(l,[x+3,y+10],[x-5,y+19],0xff8fa0,3);linea(l,[x+4,y+15],[x+13,y+22],0xffbc96,3);}
		for(const [x,y] of [[22,44],[66,40],[102,49]]){disco(l,x,y,10,5,0xfac16a);pol(l,[[x-8,y],[x-16,y+7],[x-16,y-7]],0xdb765e);disco(l,x+5,y+1,1,1,TINTA);}break;
	case 14: // Arcade: símbolos de videojuego.
		for(let x=0;x<128;x+=16)for(let y=0;y<64;y+=16)if(az(x,y,n)%3===0)caja(l,x,y,6,6,0x253b55);
		for(let i=0;i<3;i++){const x=23+i*38;l.sello(x-5,26,['X X',' XXX','XXXXX','X X X','XXXXX',' X X '],{X:[0x6ef5aa,0xfbd35a,0xed79fa].map(hex)[i]},0);}
		l.texto(43,44,'HIGH SCORE',hex(b),1,0);break;
	case 16: // Neón: malla y cometa con trazos segmentados.
		for(let x=0;x<128;x+=16)for(let y=0;y<64;y+=16){linea(l,[x,y],[x+8,y+8],0x603671,1);linea(l,[x+8,y+8],[x+16,y],0x603671,1);}
		for(let i=0;i<3;i++)pol(l,[[38+i*12,17],[60+i*12,32],[38+i*12,47],[48+i*12,32]],i===0?0x9169fa:b);break;
	case 18: // Dragón de papel: origami, no ilustración repetida.
		pol(l,[[30,17],[51,31],[42,53],[66,44],[76,57],[78,40],[102,34],[82,24],[68,13],[55,22]],0xe45a32);
		pol(l,[[51,31],[66,44],[78,40],[68,28]],b);pol(l,[[68,28],[78,40],[102,34],[82,24]],0xffbc55);pol(l,[[51,31],[42,53],[66,44]],0xffed9b);disco(l,84,35,2,2,TINTA);break;
	default: // Carnaval: cada motivo propio, familias de objetos festivos.
		if(n===20){for(let i=0;i<36;i++){let x=az(i,2,n)%128,y=az(i,5,n)%64;linea(l,[x,y],[x+5,y+4], [0xf4489c,0x34cdbd,0xffd85c][i%3],2);}}
		else if(n===22){for(let i=0;i<12;i++){let x=az(i,2,n)%128,y=az(i,5,n)%64;for(let k=0;k<6;k++){let t=k*Math.PI/3;disco(l,Math.round(x+6*Math.cos(t)),Math.round(y+6*Math.sin(t)),4,3,BLANCO);}disco(l,x,y,3,3,b);}}
		else if(n===23){for(let x=16;x<128;x+=32){caja(l,x-9,19,18,27,b);disco(l,x,46,9,3,CREMA);disco(l,x,19,9,3,0x854f2e);linea(l,[x-9,19],[x+9,42],TINTA,2);}}
		else if(n===24){for(let i=0;i<7;i++){const x=8+i*19;disco(l,x,35,8,12,[b,0xffd15d,0xfa5a90][i%3]);linea(l,[x,17],[x,23],CREMA,2);}for(const x of [30,90])estrella(l,x,49,6,CREMA);}
		else if(n===25){for(let i=0;i<8;i++){const x=4+i*16;pol(l,[[x,20],[x+8,41],[x+16,20],[x+8,25]],i%2?b:0xfdf2cd);}}
	}
	// Cada objeto tiene composición propia: escudos, paneles, placas de número, símbolos de ala o franja de proa.
	// Nada modifica visibilidad de los jugadores, el impacto, la geometría ni el derecho a usarlo.
	return n>=10 && n<=19 && soporte!=='rifle' ? alterna(l,soporte,a,b,n) : componer(l,soporte,a,b,n);
}
// Motivos secundarios hechos para cada familia física: una colección funciona como conjunto
// de diseños relacionados, no como una calcomanía clonada. Los pequeños llevan un emblema;
// el vehículo tiene su propia rotulación y las alas llevan una composición direccional.
function alterna(principal:Lienzo,t:Soporte,a:number,b:number,n:number):Lienzo {
	const k=SOPORTES.indexOf(t), l=new Lienzo(128,64,hex(a),0);
	const emblem=(x:number,y:number,r:number)=>{
		switch(n){
		case 10: pol(l,[[x-r,y+r],[x+r,y],[x-r,y-r],[x-r/2,y]],b);pol(l,[[x-r,y-r],[x+r,y],[x+r,y-r]],0xc36a29);break; // pico
		case 11: disco(l,x,y,r,r,0xe6cba1);disco(l,x,y,Math.floor(r*.69),Math.floor(r*.69),TINTA);for(let i=0;i<3;i++){const q=i*Math.PI*2/3;linea(l,[x,y],[x+Math.round(r*Math.cos(q)),y+Math.round(r*Math.sin(q))],CREMA,2);}break;
		case 12: pol(l,[[x-5,y-r],[x+r,y+2],[x+2,y+2],[x+9,y+r],[x-r,y-2],[x-3,y-2]],b);break;
		case 13: for(let i=0;i<4;i++){let rr=r-i*3;if(rr>0)disco(l,x-r/2+i*4,y,rr,rr, i%2?0x0f708d:b);}break;
		case 14: pol(l,[[x,y+r],[x+r,y],[x,y-r],[x-r,y]],b);caja(l,x-3,y-3,6,6,TINTA);break;
		case 15: pol(l,[[x-r,y-r],[x,y+r],[x+r,y-r]],0xc3d9cb);pol(l,[[x-r,y-r],[x-4,y+2],[x+2,y-1],[x+7,y+4],[x+r,y-r]],0x315952);break;
		case 16: for(let i=0;i<3;i++)pol(l,[[x-r+i*5,y-r],[x+i*5,y],[x-r+i*5,y+r],[x-r+5+i*5,y]],i%2?0x896bf5:b);break;
		case 17: disco(l,x,y,r-2,r,0xfac344);disco(l,x-3,y+2,r-5,r-3,0xf18136);pol(l,[[x,y+r-2],[x+7,y+r+6],[x+14,y+r]],0x4a8249);break;
		case 18: pol(l,[[x-r,y-r],[x,y+r],[x+r,y-r]],0xffb547);pol(l,[[x,y+r],[x+2,y-2],[x+r,y-r]],b);linea(l,[x-r,y-r],[x+2,y-2],0xffed9b);break;
		case 19: estrella(l,x,y,r,b);estrella(l,x,y,Math.max(2,r-5),BLANCO);break;
		}
	};
	// Pistola: símbolo compacto central, detalles de empuñadura sobrios.
	if(k===5){caja(l,0,0,128,64,TINTA);caja(l,15,10,98,44,a);caja(l,15,12,98,3,b);emblem(65,34,15);for(const x of [25,100])disco(l,x,33,2,2,b);return l;}
	// Francotirador: detalle panorámico y un sello, no repetimos toda la ilustración.
	if(k===1){caja(l,0,0,128,64,TINTA);caja(l,0,21,128,23,a);for(let x=0;x<128;x++)for(let y=21;y<44;y++){if(x<38||x>78){const i=((y+7)%64*128+x)*4;l.d.set(principal.d.subarray(i,i+4),(y*128+x)*4);}}emblem(58,32,10);linea(l,[5,19],[124,19],b,2);return l;}
	// Metralleta: grafismos cortos alternados; bazuca: dos medallones; escopeta: paneles artesanales.
	if(k===0||k===2||k===4){caja(l,0,0,128,64,a);for(let x=0;x<128;x+=k===2?64:32){const r=k===2?17:10;emblem(x+(k===2?32:16),32,r);}if(k===2){caja(l,0,0,128,8,TINTA);caja(l,0,56,128,8,TINTA);}else if(k===4){caja(l,0,0,128,13,0x3a2c34);caja(l,0,51,128,13,0x3a2c34);for(let x=8;x<128;x+=16)linea(l,[x,2],[x+5,11],b);}else{for(let x=4;x<128;x+=16)caja(l,x,12,7,2,b);}return l;}
	// Pickup y tanque: emblema lateral, friso asimétrico, identificación propia por tema.
	if(k===6||k===7){caja(l,0,0,128,64,a);pol(l,[[0,0],[0,18],[48,18],[68,0]],TINTA);pol(l,[[128,64],[128,42],[72,42],[53,64]],b);emblem(k===6?39:90,32,17);l.texto(k===6?77:14,29,['TUC','CAS','LAVA','REEF','PLAY','BQ','NEON','MNG','DRG','AUR'][n-10],hex(CREMA),1,0);if(k===7){for(let x=6;x<128;x+=13)caja(l,x,8,7,3,b);}return l;}
	// Avión/helicóptero: ala direccional estilizada, con el símbolo sobre la punta.
	if(k===8||k===9){caja(l,0,0,128,64,TINTA);pol(l,[[0,6],[80,6],[128,34],[128,64],[58,43]],a);pol(l,[[0,0],[69,0],[128,36],[128,42],[62,10],[0,10]],b);emblem(k===8?33:94,k===8?32:44,12);if(k===8)linea(l,[0,61],[70,22],CREMA,2);else linea(l,[5,58],[66,25],CREMA,2);return l;}
	return componer(principal,t,a,b,n);
}

export function componer(original:Lienzo,soporte:Soporte,a:number,b:number,n:number):Lienzo {
	if(!n)return original;
	const l=new Lienzo(original.w,original.h,hex(a),0);
	// El gráfico principal ocupa posiciones y escalas distintas según la forma; no se comparte textura GPU.
	const k=SOPORTES.indexOf(soporte), sx=[1.15,.88,1.24,1,.93,1.35,1.05,.83,1.08,.98][k]??1;
	const off=[14,-22,28,0,-12,32,-18,23,-31,9][k]??0;
	for(let y=0;y<l.h;y++)for(let x=0;x<l.w;x++){
		const u=((Math.floor((x-64)*sx+64+off)%l.w)+l.w)%l.w,v=(y+(k===5?8:0))%l.h,i=(v*l.w+u)*4;
		l.d.set(original.d.subarray(i,i+4),(y*l.w+x)*4);
	}
	// Zonas de descanso para que no sea un papel tapiz continuo.
	if(k===5){caja(l,0,0,128,8,TINTA);caja(l,0,56,128,8,TINTA);caja(l,0,8,128,2,b);}
	else if(k===1){caja(l,0,0,128,7,TINTA);caja(l,0,55,128,9,TINTA);caja(l,0,53,128,2,b);}
	else if(k===2){for(const x of [0,110]){caja(l,x,0,18,64,TINTA);caja(l,x+4,0,3,64,b);}}
	else if(k===6||k===7){caja(l,0,0,128,10,TINTA);caja(l,0,10,128,3,b);caja(l,7,22,22,18,TINTA);l.texto(10,28,k===6?'PZ':'07',hex(CREMA),2,0);}
	else if(k===8||k===9){pol(l,[[0,0],[28,0],[8,64],[0,64]],TINTA);pol(l,[[128,0],[98,0],[119,64],[128,64]],TINTA);linea(l,[24,0],[4,64],b,2);linea(l,[101,0],[122,64],b,2);}
	else if(k===0){caja(l,0,0,128,7,TINTA);for(const x of [8,112])disco(l,x,52,4,4,b);}
	else if(k===4){caja(l,0,0,128,10,TINTA);caja(l,0,10,128,2,b);caja(l,0,54,128,10,TINTA);}
	return l;
}
