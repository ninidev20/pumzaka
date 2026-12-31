// Los personajes y las armas, moldeados con código. El frente es -Z.
import type { TipoArma } from '../nucleo/datos';
import { Forma, P, type Color } from './forma';

/** Huesos: cada pieza se moldea con su unión en el origen y cuelga hacia -Y. */
export const H = { cadera: 0, torso: 1, cabeza: 2, brazoI: 3, manoI: 4, brazoD: 5, manoD: 6, musloI: 7, pieI: 8, musloD: 9, pieD: 10 } as const;
export const HUESOS = 11;
export const LARGO = { brazo: 0.27, antebrazo: 0.27, muslo: 0.36, pierna: 0.34, pie: 0.09, torso: 0.46 };

// Paleta: 1 chaqueta, 2 pantalón, 3 acento, 4 piel, 5 botas y guantes, 6 cabeza (casco, pelo, sombrero), 7 lentes.
const CHAQ = P(1), PANT = P(2), ACEN = P(3), PIEL = P(4), CUERO = P(5), GORRO = P(6), LENTE = P(7);
const OSC = 0x2b2833, CREMA = 0xfff2d8, METAL = 0x8d929c;

function guante(f: Forma, lado: number, cerrado = true) {
	const y = -LARGO.antebrazo;
	f.torno([[0.062, y + 0.082], [0.078, y + 0.074], [0.076, y + 0.03], [0.058, y + 0.022]], P(3), 14);
	f.caja(0, y - 0.025, 0, 0.082, 0.095, 0.115, CUERO, 0.026);
	for (let k = 0; k < 4; k++) f.caja(-lado * 0.012, y - (cerrado ? 0.078 : 0.095), -0.042 + k * 0.028, 0.062, 0.042, 0.026, P(5, 0.93), 0.011);
	f.caja(-lado * 0.046, y - 0.036, -0.048, 0.03, 0.062, 0.034, CUERO, 0.012);
	f.caja(lado * 0.04, y - 0.02, 0, 0.012, 0.05, 0.07, ACEN, 0.005);
}

/** Cuerpo entero. `cabeza` elige quién es: 0 capataza, 1 soldador, 2 el del pintao, 3 mensajera. */
export function personaje(cabeza: number, traje = 0): Forma {
	if (traje >= 16 && traje <= 23) return personajeCarnaval(cabeza, traje);
	const f = new Forma();
	f.con(H.cadera, () => {
		f.caja(0, 0.0, 0, 0.35, 0.22, 0.24, PANT, 0.06);
		f.caja(0, 0.085, 0, 0.37, 0.06, 0.262, CUERO, 0.018);
		f.caja(0, 0.085, -0.134, 0.07, 0.05, 0.02, 0xf2c94c, 0.008);
		f.caja(0.165, 0.045, -0.03, 0.07, 0.11, 0.1, P(5, 0.85), 0.02);
		f.caja(-0.165, 0.045, 0.02, 0.06, 0.1, 0.12, P(5, 0.85), 0.02);
	});
	f.con(H.torso, () => {
		// La unión está en la cintura y sube.
		f.caja(0, 0.1, 0, 0.35, 0.3, 0.235, CHAQ, 0.06, [1.1, 1.06]);
		f.caja(0, 0.33, 0, 0.42, 0.26, 0.27, CHAQ, 0.08, [0.84, 0.84]);
		// Chaleco con franjas que brillan.
		f.caja(0, 0.27, -0.022, 0.36, 0.33, 0.262, ACEN, 0.05, [0.92, 0.9]);
		f.caja(0, 0.185, -0.022, 0.372, 0.036, 0.276, CREMA, 0.01);
		for (const s of [-1, 1]) {
			f.caja(s * 0.105, 0.335, -0.022, 0.04, 0.21, 0.276, CREMA, 0.01, [0.95, 0.88]);
			f.bola(s * 0.2, 0.38, 0, 0.082, CHAQ, 0.95, 1.05, 12);
		}
		f.caja(0, 0.27, -0.155, 0.012, 0.25, 0.012, OSC, 0.004);
		f.caja(-0.085, 0.265, -0.158, 0.075, 0.06, 0.02, P(3, 0.8), 0.01);
		// Mochila.
		f.caja(0, 0.29, 0.165, 0.27, 0.3, 0.13, P(2, 1.12), 0.045, [0.88, 0.8]);
		f.caja(0, 0.22, 0.238, 0.19, 0.13, 0.04, P(2, 0.9), 0.018);
		f.torno([[0.07, 0.44], [0.085, 0.455], [0.08, 0.49], [0.062, 0.5]], P(1, 0.85), 12);
	});
	for (const [b, s, m] of [[H.brazoI, -1, H.manoI], [H.brazoD, 1, H.manoD]] as const) {
		f.con(b, () => { f.torno([[0, 0.03], [0.06, 0.025], [0.082, -0.02], [0.08, -LARGO.brazo + 0.03], [0.066, -LARGO.brazo - 0.02], [0, -LARGO.brazo - 0.045]], CHAQ, 12, true); f.torno([[0.08, -0.105], [0.094, -0.112], [0.094, -0.152], [0.08, -0.16]], CREMA, 14); });
		f.con(m, () => { f.torno([[0, 0.03], [0.056, 0.02], [0.066, -0.03], [0.06, -LARGO.antebrazo + 0.06]], CHAQ, 12, true); guante(f, s); });
	}
	for (const [a, b] of [[H.musloI, H.pieI], [H.musloD, H.pieD]] as const) {
		f.con(a, () => f.torno([[0, 0.05], [0.085, 0.04], [0.112, -0.03], [0.108, -LARGO.muslo + 0.08], [0.088, -LARGO.muslo], [0, -LARGO.muslo - 0.03]], PANT, 12, true));
		f.con(b, () => {
			f.torno([[0, 0.05], [0.08, 0.04], [0.094, -0.04], [0.1, -0.17]], PANT, 12, true);
			f.caja(0, -0.005, -0.068, 0.115, 0.13, 0.06, ACEN, 0.03);
			f.torno([[0.1, -0.165], [0.104, -0.17], [0.1, -0.3], [0.088, -LARGO.pierna]], CUERO, 12);
			f.torno([[0.1, -0.155], [0.12, -0.162], [0.12, -0.198], [0.1, -0.205]], P(5, 1.25), 14);
			f.caja(0, -LARGO.pierna - 0.02, -0.055, 0.165, 0.11, 0.29, CUERO, 0.045, [0.86, 0.8], 0.02);
			f.caja(0, -LARGO.pierna - 0.075, -0.055, 0.178, 0.035, 0.305, OSC, 0.014);
		});
	}
	if (cabeza === 5) f.con(H.torso, () => {
		// Saco y corbata de lunes.
		f.caja(0, 0.29, -0.168, 0.075, 0.3, 0.02, GORRO, 0.012, [0.6, 1]);
		f.caja(0, 0.45, -0.158, 0.075, 0.05, 0.035, P(6, 0.8), 0.014);
		for (const s of [-1, 1]) f.en(s * 0.075, 0.36, -0.166, 0, 0, s * 0.42, () => f.caja(0, 0, 0, 0.06, 0.24, 0.018, P(1, 1.3), 0.008));
	});
	f.con(H.cabeza, () => cabezas(f, cabeza));
	return f;
}

/** Vestuario modular del Carnaval: cada conjunto se construye desde cero con el mismo rig.
 *  Los adornos son visuales; las colisiones y la pose de las manos no dependen de la ropa. */
function personajeCarnaval(quien: number, traje: number): Forma {
	const f = new Forma(), n = traje - 16;
	const oro=0xe9b75a, blanco=0xfff1d8, negro=0x292433, rojo=0xb94950, azul=0x285f82;
	const chaqueta=[0x8e2142,0x1b8d89,0xffead1,0x72479f,0x404953,0x25252e,0x253a74,0x956846][n];
	const bajo=[0xece0c6,0xe9a947,0x285f82,0x36304c,0x333e47,0x292732,0x38528d,0x655240][n];
	const zapato=[0x33242d,0xf5eddb,0x88522e,0xf2e8dd,0x292e34,0x211f27,0x51344d,0x44302b][n];
	const perilla=(x:number,y:number,z:number,c:Color=oro)=>f.bola(x,y,z,.017,c,1,.45,8);
	const perfil=(p:[number,number][],c:Color,ax=1,az=1,lados=12)=>f.torno(p,c,lados,true,ax,az);
	const caja=(x:number,y:number,z:number,w:number,h:number,d:number,c:Color,b=.015)=>f.caja(x,y,z,w,h,d,c,b);
	const tira=(x:number,y:number,z:number,w:number,h:number,ang:number,c:Color)=>f.en(x,y,z,0,0,ang,()=>caja(0,0,0,w,h,.023,c,.005));
	f.con(H.cadera,()=>{
		caja(0,0,0,.35,.20,.24,bajo,.05);
		// La cintura cambia según la prenda, sin bolsillos genéricos.
		if(n===0||n===6) {caja(0,.075,0,.36,.064,.26,oro);for(const s of [-1,1])caja(s*.094,-.07,.10,.15,.21,.065,chaqueta,.025);}
		else if(n===2){perfil([[.196,.11],[.23,.035],[.235,-.10],[.21,-.13]],chaqueta,1,.66,14);perfil([[.23,-.084],[.235,-.13]],rojo,1,.68,14);}
		else if(n===3){caja(0,.035,0,.372,.14,.27,chaqueta,.035);caja(0,-.033,0,.37,.035,.26,negro,.01);}
		else if(n===1){caja(0,.085,0,.36,.043,.255,bajo,.012);tira(-.023,.05,-.131,.018,.09,-.32,blanco);tira(.023,.05,-.131,.018,.09,.32,blanco);}
		else if(n===5){caja(0,.085,0,.35,.045,.255,blanco,.01);for(const s of [-1,1])caja(s*.092,-.09,.095,.154,.22,.07,chaqueta,.018);}
		else {caja(0,.08,0,.36,.06,.26,negro);caja(0,.08,-.141,.075,.046,.025,oro,.008);}
	});
	f.con(H.torso,()=>{
		switch(n){
		case 0: // Director de comparsa: casaca militar de gala, pechera y hombreras con flecos.
			f.caja(0,.24,0,.39,.40,.25,chaqueta,.044,[1.13,.9]);
			for(const s of [-1,1]){
				caja(s*.17,.416,0,.15,.06,.18,oro,.02);
				for(let k=0;k<5;k++)caja(s*.178,.37,-.065+k*.032,.05,.09,.023,oro,.004);
				tira(s*.085,.33,-.145,.07,.23,s*.42,negro);
				for(let k=0;k<3;k++)perilla(s*.075,.18+k*.075,-.16);
			}
			tira(0,.25,-.169,.082,.37,-.63,blanco);caja(0,.455,0,.20,.064,.19,negro);
			break;
		case 1: // Culequero: camisa hawaiana abierta, bermudas y mochila de agua.
			f.caja(0,.235,0,.365,.40,.248,chaqueta,.037,[1.10,.96]);
			caja(0,.31,-.124,.108,.25,.021,blanco,.009);
			for(const q of [-1,1]){
				tira(q*.069,.396,-.141,.067,.126,q*.55,chaqueta);
				for(const [x,y] of [[q*.11,.19],[q*.145,.325]]){
					for(let i=0;i<5;i++){const a=i*2*Math.PI/5;f.bola(x+Math.cos(a)*.019,y+Math.sin(a)*.019,-.13,.017,0xf58061,1,.32,6);}
					f.bola(x,y,-.143,.012,0xffdc82,1,.43,8);
					tira(x-q*.022,y-.031,-.133,.014,.039,q*.52,0xa3d87a);
				}
				tira(q*.14,.29,-.149,.027,.29,q*.12,0x253f55);
			}
			for(let i=0;i<3;i++)perilla(0,.13+i*.055,-.145,0xe7bb66);
			// Mochila de agua de plástico de juguete, una sola forma redondeada.
			caja(0,.24,.188,.26,.32,.15,0x68c4eb,.047);
			caja(0,.24,.269,.17,.20,.025,0xafecf4,.017);
			caja(0,.28,.286,.17,.11,.016,0x1d8fca,.01);
			caja(0,.414,.188,.10,.045,.10,0xf7ba5b,.012);
			break;
		case 2: // Tamborilero: camisa folclórica de mangas abullonadas y poncho con flecos.
			perfil([[.16,.02],[.177,.13],[.21,.4],[.088,.48]],blanco,1,.65);
			perfil([[.22,.12],[.23,.23],[.27,.37],[.10,.48]],chaqueta,1,.64,16);
			for(let k=0;k<13;k++){const a=k/12*Math.PI*2;f.en(Math.cos(a)*.227,.118,Math.sin(a)*.145,0,-a,0,()=>caja(0,-.035,0,.025,.09,.028,k%2?rojo:oro,.005));}
			perfil([[.225,.145],[.231,.19]],rojo,1,.65,16);tira(0,.25,-.163,.052,.35,-.65,rojo);
			caja(.11,.045,.145,.13,.23,.12,0x9c5939,.02);break;
		case 3: // Mensajera: sudadera amplia, capucha, bolsillo canguro y riñonera.
			perfil([[.17,0],[.194,.10],[.22,.31],[.19,.43],[.08,.47]],chaqueta,1,.75);
			caja(0,.12,-.158,.23,.11,.055,0x513765,.028);
			for(const s of [-1,1]){tira(s*.085,.35,-.17,.013,.18,s*.13,blanco);perilla(s*.10,.26,-.18,blanco);}
			f.bola(0,.41,.103,.13,chaqueta,.71,.85,12);tira(-.07,.26,.158,.045,.35,.64,negro);
			caja(.07,.18,.175,.16,.105,.07,negro,.03);break;
		case 4: // Maestro de fuegos: traje de protección acolchado con peto rígido y respirador.
			perfil([[.17,.02],[.20,.09],[.23,.33],[.22,.42],[.11,.49]],chaqueta,1,.78);
			f.caja(0,.27,-.047,.37,.31,.29,0x966d38,.045,[.95,.92]);
			for(let k=0;k<3;k++)caja(0,.16+k*.09,-.19,.29,.065,.04,k===1?negro:0xcf9c4f,.016);
			for(const s of [-1,1])caja(s*.205,.405,0,.135,.14,.19,0x966d38,.035);
			caja(0,.38,.17,.29,.20,.09,negro,.025);break;
		case 5: // Traje de etiqueta: corte entallado, camisa, pajarita y frac.
			f.caja(0,.245,0,.35,.40,.235,chaqueta,.035,[1.16,1]);
			caja(0,.29,-.128,.17,.30,.035,blanco,.01);
			for(const s of [-1,1]){tira(s*.08,.34,-.15,.06,.22,s*.42,0x49414c);tira(s*.04,.43,-.166,.06,.04,s*.35,negro);}
			perilla(0,.43,-.179,negro);for(let k=0;k<3;k++)perilla(0,.17+k*.055,-.155,negro);
			caja(.12,.34,-.125,.065,.02,.025,blanco,.006);break;
		case 6: // Rey: jubón con capa que cae por detrás del torso y cuello de armiño.
			perfil([[.155,.02],[.173,.17],[.207,.38],[.088,.48]],chaqueta,1,.69);
			f.en(0,.21,.13,-.11,0,0,()=>{f.caja(0,-.055,.02,.40,.50,.054,0x6e254f,.026,[.8,1]);caja(0,-.275,.035,.40,.04,.06,oro,.008);});
			perfil([[.22,.34],[.245,.40],[.18,.465],[.095,.49]],blanco,1,.72);
			for(const s of [-1,1])for(let k=0;k<3;k++)perilla(s*(.06+k*.04),.37+(k%2)*.02,-.161,negro);
			f.bola(0,.32,-.153,.048,oro,1,.5,12);f.bola(0,.32,-.179,.026,rojo,1,.5,10);
			for(let k=0;k<3;k++)caja(0,.13+k*.053,-.129,.18,.019,.02,oro,.005);break;
		case 7: // Piloto retro: chaqueta de cuero, cuello de borrego, cinturón y paracaídas.
			perfil([[.17,.01],[.19,.15],[.215,.34],[.18,.43],[.085,.48]],chaqueta,1,.72);
			caja(0,.26,-.153,.025,.30,.025,oro,.006);
			for(const s of [-1,1]){tira(s*.09,.40,-.145,.08,.15,s*.50,blanco);caja(s*.11,.19,-.145,.10,.11,.04,0x6b4934,.014);tira(s*.12,.27,-.17,.032,.29,s*.10,negro);}
			caja(0,.29,.18,.27,.32,.16,0x677c56,.043);caja(0,.26,.27,.19,.11,.035,0x415743,.009);break;
		}
	});
	for(const [b,s,m] of [[H.brazoI,-1,H.manoI],[H.brazoD,1,H.manoD]] as const){
		f.con(b,()=>{
			const r=[.092,.076,.112,.105,.12,.078,.09,.106][n], col=n===1?PIEL:chaqueta;
			if(n===1){perfil([[0,.039],[.087,.027],[.095,-.045],[.092,-.13],[.077,-.145]],chaqueta);perfil([[.092,-.115],[.094,-.132],[.086,-.145]],0xffd27e);perfil([[.071,-.132],[.075,-.19],[.063,-.272],[0,-.305]],PIEL);}
			else perfil([[0,.04],[r*.72,.03],[r,-.025],[r*.96,-.16],[.075,-.275],[0,-.30]],col,1,1,12);
			if(n===2)perfil([[.085,-.17],[.109,-.19],[.088,-.24]],rojo);
			if(n===4)caja(s*.082,-.11,0,.075,.19,.19,0x966d38,.028);
			if(n===0||n===6)perfil([[.078,-.16],[.092,-.17],[.092,-.21],[.074,-.22]],oro);
		});
		f.con(m,()=>{
			const r=[.067,.057,.072,.078,.096,.063,.07,.083][n];
			perfil([[0,.035],[r,.025],[r,-.12],[r*.77,-.215],[0,-.24]],n===1||n===2?PIEL:chaqueta);
			perfil([[r*.9,-.185],[r*1.13,-.188],[r*1.13,-.225],[r*.85,-.23]],n===0?oro:n===4?0x966d38:n===5||n===7?blanco:negro);
			if(n===1||n===2||n===3||n===5){caja(0,-.285,0,.079,.10,.11,PIEL,.026);for(let k=0;k<4;k++)caja(-s*.012,-.326,-.042+k*.028,.06,.042,.023,PIEL,.009);caja(-s*.047,-.282,-.045,.03,.055,.035,PIEL,.01);}
			else guante(f,s);
		});
	}
	for(const [a,b] of [[H.musloI,H.pieI],[H.musloD,H.pieD]] as const){
		f.con(a,()=>{
			const r=[.10,.095,.107,.115,.13,.095,.102,.114][n];
			if(n===1){
				perfil([[0,.05],[.091,.04],[.107,-.03],[.105,-.23],[.106,-.255]],bajo);
				perfil([[.106,-.232],[.108,-.239],[.108,-.255]],0xffd27e);
				perfil([[.076,-.25],[.078,-.29],[.082,-.36],[0,-.39]],PIEL);
				caja(0,-.14,-.091,.094,.11,.035,0xd99039,.012);
				caja(0,-.105,-.114,.10,.032,.017,0xffc264,.006);
			} else perfil([[0,.05],[.085,.04],[r,-.045],[r*.94,-.21],[.084,-.36],[0,-.39]],bajo);
			if(n===3)perfil([[r*.95,-.19],[r*1.03,-.20],[r*1.03,-.24]],negro);
			if(n===4)caja(0,-.14,-.085,.14,.20,.08,0x966d38,.024);
			if(n===7)caja(.02,-.14,-.096,.12,.14,.045,chaqueta,.018);
		});
		f.con(b,()=>{
			const alto=[-.16,-.24,-.30,-.28,-.09,-.30,-.115,-.115][n], r=[.092,.09,.085,.096,.12,.083,.10,.102][n];
			if(n===1){
				perfil([[0,.045],[.078,.04],[.085,-.06],[.081,-.17],[.065,-.28]],PIEL);
				perfil([[.066,-.25],[.078,-.26],[.079,-.33],[.075,-.345]],blanco);
				perfil([[.08,-.265],[.08,-.284]],chaqueta);
			} else perfil([[0,.045],[.08,.04],[r,-.08],[r,alto],[.09,-.30],[.083,-.34]],bajo);
			if(n===0||n===4||n===6||n===7){perfil([[r,-.10],[r*1.1,-.115],[r*1.1,-.15],[r,-.17],[r,-.29],[.09,-.34]],zapato);for(let k=0;k<3;k++)caja(0,-.18-k*.036,-r,.09,.02,.015,n===6?oro:negro,.003);}
			else if(n===3)perfil([[r,-.22],[r*1.03,-.24],[r,-.32]],blanco);
			if(n===4)caja(0,-.035,-.082,.15,.15,.06,0x966d38,.025);
			const ancho=[.17,.19,.155,.184,.19,.151,.165,.18][n], largo=[.27,.31,.24,.27,.30,.25,.27,.29][n];
			f.caja(0,-.36,-.045,ancho,.10,largo,zapato,.032,[.86,.9],.015);
			caja(0,-.412,-.045,ancho+.013,.03,largo+.012,n===3?blanco:negro,.008);
			if(n===1){caja(0,-.36,-.146,.16,.043,.07,chaqueta,.016);caja(0,-.331,-.035,.11,.033,.095,0xe7a74a,.01);}
			if(n===1||n===3||n===7)for(let k=0;k<3;k++)caja(0,-.312,-.098-k*.026,.075,.015,.016,blanco,.003);
		});
	}
	f.con(H.cabeza,()=> {
		const y=.19, pelo=[0x352a29,0x402b23,0x352821,0x513627][quien%4];
		perfil([[.058,-.05],[.068,.05]],PIEL);
		f.caja(0,y,0,.29,.30,.28,PIEL,.091,[1.02,1.02]);
		f.caja(0,y+.067,.048,.29,.20,.22,pelo,.065);
		for(const s of [-1,1]){f.bola(s*.145,y-.015,.014,.033,PIEL,1.2,.9,8);f.bola(s*.061,y+.016,-.134,.028,blanco,1.13,.52,10);f.bola(s*.058,y+.012,-.149,.016,negro,1.2,.5,8);caja(s*.06,y+.057,-.145,.062,.017,.02,pelo,.005);}
		f.bola(0,y-.034,-.148,.025,PIEL,.85,.95,8);caja(0,y-.086,-.148,.075,.014,.016,0x8f4542,.006);
		if(quien===2)for(const s of [-1,1])f.en(s*.038,y-.060,-.152,0,0,s*-.28,()=>caja(0,0,0,.077,.027,.022,pelo,.009));
		switch(n){
		case 0: // Shako con penacho, no casco de construcción.
			perfil([[.164,.29],[.177,.32],[.17,.44],[.14,.47],[0,.47]],chaqueta,1,.92,16);
			perfil([[.17,.31],[.179,.33],[.175,.35]],oro,1,.92,16);caja(0,.30,-.08,.32,.025,.26,negro,.009);
			f.en(0,.44,-.02,-.17,0,-.18,()=>{perfil([[.026,0],[.053,.065],[.061,.14],[.036,.19],[0,.21]],blanco,1,.48,10);});break;
		case 1: // Gorra de verano con visera curva y un pequeño motivo de gota.
			perfil([[.155,.288],[.17,.31],[.164,.367],[.12,.408],[0,.42]],0xf5b546,1,1,16);
			f.caja(0,.296,-.155,.295,.035,.214,0x237c87,.017,[.92,1]);
			f.bola(0,.366,-.152,.026,0x237c87,1.25,.36,8);
			caja(0,.336,.16,.116,.037,.023,0x276b78,.008);
			break;
		case 2: // Sombrero de paja, copa baja y ala ancha; bigote del personaje.
			perfil([[.16,.305],[.30,.31],[.30,.333],[.17,.348]],0xd9b775,1,1,18);
			perfil([[.17,.32],[.165,.39],[.145,.423],[0,.43]],0xd9b775,1,1,16);
			perfil([[.168,.34],[.165,.366]],rojo,1,1,16);break;
		case 3: // Capucha puesta y mechones visibles, gafas en la frente.
			f.bola(0,.216,.065,.183,chaqueta,1.12,.88,14);
			for(const s of [-1,1]) f.en(s*.128,.20,-.036,0,0,s*.08,()=>caja(0,0,0,.075,.27,.17,chaqueta,.037));
			caja(0,.332,-.064,.28,.075,.18,chaqueta,.031);
			for(const s of [-1,1]) {f.en(s*.08,.275,-.117,0,0,s*.3,()=>caja(0,0,0,.06,.10,.06,pelo,.018));}
			break;
		case 4: // Casco de bombero con visor, protector de nuca y respirador.
			perfil([[.178,.20],[.185,.31],[.168,.40],[.1,.45],[0,.455]],0x966d38,1,1.02,16);
			caja(0,.322,-.025,.39,.045,.39,0x966d38,.012);
			caja(0,.22,-.161,.29,.12,.065,negro,.027);caja(0,.234,-.201,.245,.079,.016,0x8db7b0,.018);
			caja(0,.103,-.148,.19,.13,.10,chaqueta,.032);for(const s of [-1,1])f.tubo(s*.11,.12,-.217,-.146,.043,negro,10);break;
		case 5: // Bombín y monóculo, no careta de soldar.
			perfil([[.16,.308],[.223,.312],[.224,.33],[.163,.344]],negro,1,1,16);
			perfil([[.162,.325],[.152,.40],[.108,.437],[0,.445]],negro,1,1,16);
			perfil([[.163,.334],[.158,.357]],0x7c3855,1,1,16);
			f.tubo(.061,.206,-.165,-.147,.044,oro,12,.044,.034);caja(.102,.143,-.158,.012,.10,.012,oro,.003);break;
		case 6: // Corona pequeña, puntas y gemas.
			perfil([[.16,.305],[.174,.32],[.17,.365]],oro,1,1,16);
			for(let k=0;k<8;k++){const a=k*Math.PI/4;f.en(Math.cos(a)*.16,.38,Math.sin(a)*.16,0,-a,0,()=>{f.caja(0,.035,0,.036,.096,.035,oro,.012,[.48,.65]);f.bola(0,.083,0,.018,k%2?rojo:azul,1,1,8);});}
			f.bola(0,.345,-.177,.035,rojo,1,.45,10);break;
		case 7: // Gorro de cuero aviador, orejeras, gafas y bufanda.
			perfil([[.158,.255],[.17,.31],[.154,.38],[.10,.407],[0,.41]],chaqueta,1,1,14);
			for(const s of [-1,1]){caja(s*.139,.228,.006,.058,.196,.16,chaqueta,.025);f.tubo(s*.067,.319,-.176,-.132,.058,negro,12);f.tubo(s*.067,.319,-.186,-.172,.045,0xb9d9cb,12);}
			caja(0,.319,-.15,.045,.025,.025,negro);
			perfil([[.098,-.035],[.114,-.019],[.117,.052],[.098,.066]],rojo,1,1,12);
			f.en(.09,.014,.088,.5,0,-.28,()=>caja(0,-.088,0,.09,.22,.028,rojo,.006));break;
		}
	});
	return f;
}

/** La unión es el cuello. La cabeza es grande a propósito: se reconoce de lejos. */
function cabezas(f: Forma, quien: number) {
	const y = 0.19;
	if (quien === 5) { despertador(f); return; }
	f.torno([[0.058, -0.05], [0.068, 0.05]], PIEL, 10);
	f.caja(0, y, 0, 0.29, 0.3, 0.28, PIEL, 0.095, [1.02, 1.02]);
	for (const s of [-1, 1]) f.bola(s * 0.148, y - 0.015, 0.015, 0.036, P(4, 0.92), 1.2, 0.9, 8);
	f.bola(0, y - 0.035, -0.148, 0.026, P(4, 0.96), 0.85, 1, 8);
	const ojos = () => { for (const s of [-1, 1]) { f.bola(s * 0.062, y + 0.018, -0.133, 0.033, 0xfffaf0, 1.2, 0.5, 10); f.bola(s * 0.058, y + 0.014, -0.147, 0.018, OSC, 1.25, 0.5, 8); f.caja(s * 0.064, y + 0.073, -0.143, 0.062, 0.016, 0.02, P(6, 0.6), 0.006); } };
	if (quien === 4) {
		// Trasnochado: gorro de dormir, ojeras y la boca abierta de un bostezo que nunca acabó.
		for (const s of [-1, 1]) {
			f.caja(s * 0.066, y - 0.018, -0.138, 0.1, 0.05, 0.02, P(4, 0.55), 0.012);
			f.bola(s * 0.064, y + 0.022, -0.13, 0.044, 0xf4f0d8, 1.05, 0.5, 10);
			f.luce(0.5, () => f.bola(s * 0.064, y + 0.018, -0.15, 0.019, LENTE, 1, 0.4, 8));
			f.en(s * 0.064, y + 0.058, -0.146, 0, 0, s * -0.22, () => f.caja(0, 0, 0, 0.1, 0.034, 0.03, P(4, 0.82), 0.01));
		}
		f.caja(0, y - 0.092, -0.136, 0.13, 0.075, 0.03, 0x3a1f2a, 0.02);
		for (const x of [-0.036, 0.008, 0.044]) f.caja(x, y - 0.066, -0.15, 0.024, 0.024, 0.014, 0xeee6c8, 0.005);
		f.caja(-0.02, y - 0.12, -0.15, 0.026, 0.022, 0.014, 0xeee6c8, 0.005);
		f.torno([[0.168, y + 0.085], [0.182, y + 0.095], [0.182, y + 0.135], [0.166, y + 0.142]], CREMA, 16);
		f.torno([[0.166, y + 0.13], [0.15, y + 0.2], [0.105, y + 0.27], [0.07, y + 0.3]], GORRO, 14, true);
		f.en(0.03, y + 0.29, 0.02, 0.5, 0, -1.1, () => { f.torno([[0.075, -0.02], [0.055, 0.07], [0.028, 0.16], [0, 0.18]], GORRO, 12, true); f.bola(0, 0.19, 0, 0.045, CREMA, 1, 1, 10); });
	} else if (quien === 0) {
		// Capataza: casco de obra con lámpara y pañuelo.
		ojos();
		f.torno([[0.178, y + 0.075], [0.182, y + 0.09], [0.172, y + 0.16], [0.13, y + 0.215], [0.06, y + 0.24], [0, y + 0.243]], GORRO, 16, true, 1, 1.05);
		f.caja(0, y + 0.082, -0.05, 0.36, 0.022, 0.44, GORRO, 0.01);
		for (const s of [-1, 0, 1]) f.caja(s * 0.065, y + 0.2, 0, 0.026, 0.09, 0.26, P(6, 0.94), 0.012, [1, 0.7]);
		f.caja(0, y + 0.13, -0.182, 0.09, 0.07, 0.04, OSC, 0.015);
		f.luce(1, () => f.tubo(0, y + 0.13, -0.215, -0.2, 0.028, 0xfff3b0, 10));
		f.caja(0, y - 0.15, 0, 0.27, 0.075, 0.27, ACEN, 0.035);
		f.caja(0, y - 0.19, -0.1, 0.13, 0.1, 0.07, ACEN, 0.03, [1.5, 1]);
		f.caja(0, y - 0.088, -0.147, 0.075, 0.016, 0.012, 0x7a3030, 0.006);
	} else if (quien === 1) {
		// Soldador: careta con visor encendido.
		f.caja(0, y - 0.005, -0.045, 0.345, 0.36, 0.27, GORRO, 0.06, [0.94, 0.9]);
		f.caja(0, y - 0.11, -0.155, 0.22, 0.13, 0.09, P(6, 0.86), 0.035, [1.15, 1]);
		f.caja(0, y + 0.035, -0.18, 0.25, 0.1, 0.03, OSC, 0.016);
		f.luce(0.9, () => f.caja(0, y + 0.035, -0.192, 0.205, 0.058, 0.02, LENTE, 0.012));
		for (const s of [-1, 1]) { f.tubo(s * 0.18, y + 0.04, -0.04, 0.04, 0.045, METAL, 12); for (const k of [0, 1, 2]) f.caja(s * 0.06, y - 0.085 - k * 0.03, -0.2, 0.06, 0.012, 0.02, OSC, 0.004); }
		f.caja(0, y + 0.165, 0.02, 0.1, 0.035, 0.27, ACEN, 0.015, [0.8, 0.85]);
		f.torno([[0.15, y + 0.02], [0.155, y + 0.1], [0.12, y + 0.16], [0, y + 0.18]], P(6, 0.7), 14, true);
	} else if (quien === 2) {
		// El del pintao: sombrero de ala doblada, lentes oscuros y bigote.
		f.torno([[0.3, y + 0.135], [0.305, y + 0.142], [0.2, y + 0.11], [0.155, y + 0.12]], [CREMA, CREMA, GORRO], 20, false, 1, 1.05);
		f.torno([[0.155, y + 0.105], [0.2, y + 0.095], [0.3, y + 0.135]], CREMA, 20, false, 1, 1.05);
		f.torno([[0.215, y + 0.1235], [0.255, y + 0.1335]], OSC, 20, false, 1, 1.05);
		f.torno([[0.158, y + 0.1], [0.16, y + 0.12], [0.158, y + 0.165], [0.15, y + 0.17], [0.148, y + 0.2], [0.143, y + 0.205], [0.138, y + 0.24], [0.1, y + 0.262], [0, y + 0.25]], [OSC, OSC, CREMA, CREMA, OSC, CREMA, CREMA, CREMA], 18, false, 1, 1.08);
		f.caja(0, y + 0.02, -0.142, 0.29, 0.075, 0.035, OSC, 0.02);
		for (const s of [-1, 1]) { f.caja(s * 0.068, y + 0.018, -0.158, 0.11, 0.065, 0.02, LENTE, 0.012); f.caja(s * 0.148, y + 0.03, -0.06, 0.012, 0.022, 0.18, OSC, 0.004); }
		for (const s of [-1, 1]) f.en(s * 0.042, y - 0.068, -0.15, 0, 0, s * -0.35, () => f.caja(0, 0, 0, 0.09, 0.034, 0.03, 0x3a2620, 0.014));
		f.caja(0, y - 0.03, 0.1, 0.275, 0.17, 0.1, 0x3a2620, 0.04);
	} else {
		// Mensajera: gorra al revés, audífonos y colas.
		ojos();
		f.caja(0, y - 0.085, -0.147, 0.07, 0.014, 0.012, 0x8c3a3a, 0.005);
		f.caja(0, y + 0.03, 0.045, 0.31, 0.26, 0.23, P(5, 0.9), 0.09);
		f.torno([[0.164, y + 0.07], [0.168, y + 0.085], [0.158, y + 0.15], [0.115, y + 0.195], [0, y + 0.21]], GORRO, 16, true, 1, 1.04);
		f.caja(0, y + 0.078, 0.19, 0.2, 0.022, 0.15, P(6, 0.85), 0.01, [0.9, 1]);
		f.caja(0, y + 0.1, -0.166, 0.1, 0.05, 0.016, ACEN, 0.008);
		f.torno([[0.02, y + 0.208], [0.022, y + 0.222], [0, y + 0.226]], ACEN, 8);
		for (const s of [-1, 1]) {
			f.en(s * 0.165, y - 0.005, 0.01, 0, (s * Math.PI) / 2, 0, () => { f.tubo(0, 0, -0.022, 0.03, 0.068, ACEN, 14); f.tubo(0, 0, -0.03, -0.02, 0.045, OSC, 12); });
			f.en(s * 0.15, y - 0.08, 0.13, 0.35, 0, s * 0.28, () => { f.bola(0, -0.02, 0, 0.055, P(5, 0.9), 1.3, 1, 10); f.bola(0, -0.115, 0, 0.044, P(5, 0.9), 1.6, 1, 10); f.torno([[0.035, 0.045], [0.04, 0.03], [0.035, 0.015]], ACEN, 8); });
		}
		f.en(0, y + 0.02, 0.01, 0, 0, 0, () => { for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI; f.en(Math.cos(a) * 0.178, Math.sin(a) * 0.2, 0, 0, 0, a, () => f.caja(0, 0, 0, 0.018, 0.09, 0.035, OSC, 0.006)); } });
	}
}

/** Don Lunes: un despertador furioso con corbata. */
function despertador(f: Forma) {
	const y = 0.24;
	f.torno([[0.05, -0.05], [0.055, 0.06]], METAL, 10);
	f.tubo(0, y, -0.1, 0.12, 0.215, GORRO, 26);
	f.tubo(0, y, -0.128, -0.095, 0.225, 0xf2c94c, 26, 0.225, 0.196);
	f.luce(0.25, () => f.tubo(0, y, -0.118, -0.108, 0.19, 0xfff6dc, 26));
	for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; f.en(Math.sin(a) * 0.165, y + Math.cos(a) * 0.165, -0.124, 0, 0, -a, () => f.caja(0, 0, 0, k % 3 ? 0.012 : 0.02, k % 3 ? 0.022 : 0.034, 0.012, OSC, 0.003)); }
	// Ojos y las manecillas de cejas: marcan la hora de levantarse.
	for (const s of [-1, 1]) {
		f.bola(s * 0.075, y + 0.028, -0.12, 0.05, 0xffffff, 1, 0.4, 12);
		f.luce(0.8, () => f.bola(s * 0.068, y + 0.02, -0.142, 0.02, 0xff4a2a, 1, 0.4, 8));
		f.en(s * 0.075, y + 0.082, -0.142, 0, 0, s * 0.5, () => f.caja(0, 0, 0, 0.125, 0.026, 0.02, OSC, 0.008));
	}
	f.caja(0, y - 0.082, -0.128, 0.17, 0.066, 0.02, 0x3a1f2a, 0.018);
	for (let k = 0; k < 5; k++) for (const s of [-1, 1]) f.caja(-0.06 + k * 0.03, y - 0.082 + s * 0.02, -0.14, 0.024, 0.022, 0.012, 0xfffaf0, 0.004);
	for (const s of [-1, 1]) {
		f.en(s * 0.13, y + 0.235, 0.01, 0, 0, s * -0.55, () => { f.torno([[0.1, 0], [0.098, 0.03], [0.07, 0.07], [0, 0.088]], 0xf2c94c, 16, true); f.torno([[0.018, 0.08], [0.018, 0.11], [0, 0.114]], METAL, 8); });
		f.caja(s * 0.12, y - 0.22, 0, 0.05, 0.07, 0.07, METAL, 0.02);
	}
	f.caja(0, y + 0.265, 0.01, 0.022, 0.11, 0.022, METAL, 0.006); f.caja(0, y + 0.315, 0.01, 0.075, 0.035, 0.035, OSC, 0.012);
	f.tubo(0, y, 0.12, 0.14, 0.05, METAL, 12);
}
/** Carretilla de raspao que vende lo que haga falta; lo que vende flota encima. */
export function puesto(): Forma {
	const f = new Forma(), R = 0xe0473c, C = 0x2fb5c8;
	f.caja(0, 0.62, 0, 0.92, 0.52, 0.6, C, 0.05); f.caja(0, 0.9, 0, 1, 0.07, 0.68, CREMA, 0.03); f.caja(0, 0.62, -0.31, 0.72, 0.3, 0.02, CREMA, 0.01);
	f.caja(0, 0.66, -0.325, 0.5, 0.06, 0.02, R, 0.008); f.caja(0, 0.56, -0.325, 0.32, 0.05, 0.02, 0xf2c230, 0.008);
	for (const s of [-1, 1]) f.en(s * 0.5, 0.27, 0.08, 0, Math.PI / 2, 0, () => { f.tubo(0, 0, -0.035, 0.035, 0.27, OSC, 18); f.tubo(0, 0, -0.045, 0.045, 0.19, 0xf2c230, 14); f.tubo(0, 0, -0.055, 0.055, 0.06, R, 10); });
	f.caja(0, 0.2, -0.24, 0.08, 0.4, 0.08, OSC, 0.02);
	f.caja(0.34, 1.45, 0.2, 0.05, 1.15, 0.05, CREMA, 0.01);
	f.en(0.34, 1.95, 0.2, 0.1, 0, 0.12, () => { for (let k = 0; k < 8; k++) f.en(0, 0, 0, 0, (k / 8) * Math.PI * 2, 0, () => f.en(0, 0.04, -0.34, -0.42, 0, 0, () => f.caja(0, 0, 0, 0.56, 0.03, 0.74, k % 2 ? CREMA : R, 0.01, [1, 1]))); f.bola(0, 0.2, 0, 0.05, 0xf2c230, 1, 1, 8); });
	for (const [x, c] of [[-0.34, 0xff5c8c], [-0.2, 0x7cc043], [-0.06, 0xffa53c]] as const) f.en(x, 0.93, 0.1, 0, 0, 0, () => f.torno([[0.045, 0], [0.048, 0.17], [0.02, 0.22], [0.018, 0.27], [0, 0.27]], c, 10));
	return f;
}
/** Barricada de obra: tres tablas rayadas sobre patas en A y un par de sacos. */
export function barricada(): Forma {
	const f = new Forma(), N = 0xf08a24, M = 0x9a6a3c;
	for (const s of [-1, 1]) { f.en(s * 0.98, 0.55, 0.14, -0.24, 0, 0, () => f.caja(0, 0, 0, 0.09, 1.2, 0.07, M, 0.012)); f.en(s * 0.98, 0.55, -0.14, 0.24, 0, 0, () => f.caja(0, 0, 0, 0.09, 1.2, 0.07, M, 0.012)); }
	for (const [y, g] of [[0.32, 0.03], [0.66, -0.025], [1, 0.015]]) f.en(0, y, -0.02, 0, 0, g, () => { f.caja(0, 0, 0, 2.5, 0.25, 0.07, CREMA, 0.015); for (let k = -3; k <= 3; k += 2) f.en(k * 0.36, 0, 0, 0, 0, 0.5, () => f.caja(0, 0, 0, 0.2, 0.27, 0.085, N, 0.008)); });
	for (const [x, z, y] of [[-0.42, 0.3, 0.1], [0.3, 0.32, 0.1], [-0.06, 0.3, 0.29]]) f.caja(x, y, z, 0.6, 0.2, 0.32, 0xcdb58a, 0.09);
	for (const s of [-1, 1]) f.luce(0.9, () => f.bola(s * 1.05, 1.2, 0, 0.06, 0xffb52e, 1, 1, 8));
	return f;
}
/** La torreta va en dos partes: el trípode se queda quieto y la cabeza voltea. */
export function tripode(): Forma {
	const f = new Forma();
	for (let k = 0; k < 3; k++) f.en(0, 0, 0, 0, (k / 3) * Math.PI * 2, 0, () => { f.en(0, 0.38, -0.2, -0.5, 0, 0, () => f.caja(0, 0, 0, 0.07, 0.84, 0.07, OSC, 0.012)); f.caja(0, 0.03, -0.41, 0.14, 0.06, 0.14, 0xf08a24, 0.02); });
	f.torno([[0.1, 0.6], [0.12, 0.64], [0.12, 0.8], [0.09, 0.84]], METAL, 12, true);
	return f;
}
export function torreta(): Forma {
	const f = new Forma(), N = 0xf08a24;
	f.caja(0, 0.12, 0.06, 0.34, 0.3, 0.46, N, 0.05); f.caja(0, 0.12, -0.17, 0.28, 0.22, 0.06, OSC, 0.02); f.caja(0, 0.3, 0.1, 0.2, 0.09, 0.26, OSC, 0.02);
	for (const s of [-1, 1]) { f.tubo(s * 0.075, 0.1, -0.62, -0.15, 0.034, METAL, 10); f.tubo(s * 0.075, 0.1, -0.66, -0.58, 0.045, OSC, 10); f.caja(s * 0.2, 0.1, 0.08, 0.08, 0.2, 0.26, 0x4f7a3a, 0.02); }
	f.luce(1, () => { f.bola(0, 0.17, -0.2, 0.035, 0xff4a2a, 1, 0.6, 8); f.bola(0, 0.37, 0.1, 0.03, 0x7dff6a, 1, 1, 8); });
	return f;
}
/** Trampa: una placa de metal con corriente. */
export function trampa(): Forma {
	const f = new Forma();
	f.caja(0, 0.03, 0, 2, 0.06, 2, 0x4a4d58, 0.02); f.caja(0, 0.055, 0, 1.76, 0.03, 1.76, OSC, 0.01);
	for (let k = -2; k <= 2; k++) f.luce(0.9, () => f.caja(k * 0.34, 0.085, 0, 0.07, 0.03, 1.6, 0x5fd8ff, 0.01));
	for (const x of [-1, 1]) for (const z of [-1, 1]) f.caja(x * 0.92, 0.1, z * 0.92, 0.16, 0.14, 0.16, 0xffcf3a, 0.03);
	return f;
}
/** Un hilo de luz que sube desde cada puesto: se ve por encima de las paredes. */
export function hilo(): Forma { const f = new Forma(); f.luce(1, () => { f.tabla(0, 9, 0, 0.13, 13, 0.13, P(1)); f.tabla(0, 5.5, 0, 0.3, 6, 0.3, P(1)); }); return f; }
/** Olla de sancocho y engranaje del taller, para flotar sobre su puesto. */
export function olla(): Forma { const f = new Forma(); f.torno([[0, 0], [0.16, 0.005], [0.2, 0.05], [0.2, 0.2], [0.215, 0.21], [0.18, 0.215], [0, 0.2]], [METAL, METAL, METAL, METAL, METAL, 0xe8b04a, 0xe8b04a], 18); for (const s of [-1, 1]) f.caja(s * 0.23, 0.15, 0, 0.06, 0.03, 0.1, OSC, 0.01); f.bola(0.06, 0.215, 0.03, 0.045, 0xfff0b0, 0.6, 1, 8); f.bola(-0.07, 0.215, -0.04, 0.04, 0x6aa84a, 0.6, 1, 8); f.bola(-0.02, 0.215, 0.08, 0.035, 0xd8783a, 0.6, 1, 8); return f; }
export function engranaje(): Forma { const f = new Forma(); f.tubo(0, 0.16, -0.04, 0.04, 0.13, 0xf2c94c, 18); f.tubo(0, 0.16, -0.05, 0.05, 0.055, OSC, 12); for (let k = 0; k < 8; k++) f.en(0, 0.16, 0, 0, 0, (k / 8) * Math.PI * 2, () => f.caja(0, 0.15, 0, 0.06, 0.06, 0.08, 0xf2c94c, 0.012)); return f; }

/** Raspao: cono de papel, hielo de sabores y su leche condensada. Es lo que te da escudo. */
export function raspao(): Forma {
	const f = new Forma();
	f.torno([[0.015, 0], [0.15, 0.3], [0.165, 0.31], [0.13, 0.315]], [0xfff4de, 0xfff4de, 0x3fb8c9, 0x3fb8c9], 12);
	f.bola(0, 0.35, 0, 0.145, 0x2f8fe0, 1.02, 1, 14); f.bola(-0.05, 0.42, 0.02, 0.1, 0xe8436a, 1, 1, 12); f.bola(0.05, 0.44, -0.02, 0.085, 0xffc83a, 1, 1, 12);
	f.bola(0, 0.5, 0, 0.055, 0xfffaf0, 0.8, 1, 10);
	f.en(0.07, 0.46, 0.05, 0.25, 0, -0.35, () => f.tubo(0, 0.09, -0.01, 0.01, 0.016, 0xe0473c, 6));
	return f;
}

/** Manga y guante para la primera persona. */
export function brazoPropio(lado: number): Forma {
	const f = new Forma();
	f.torno([[0.084, 0.34], [0.078, 0.1], [0.064, -LARGO.antebrazo + 0.06]], CHAQ, 14, true);
	f.torno([[0.088, 0.06], [0.094, 0.05], [0.09, 0.01], [0.083, 0.005]], CREMA, 14);
	guante(f, lado);
	return f;
}

export interface Puntos { boca: [number, number, number]; der: [number, number, number]; izq: [number, number, number]; mira: [number, number, number]; cargador: [number, number, number] }
export const PUNTOS: Record<TipoArma, Puntos> = {
	metralleta: { boca: [0, 0.045, -0.56], der: [0, -0.055, 0.03], izq: [0, -0.02, -0.3], mira: [0, 0.142, 0.1], cargador: [0, -0.035, -0.115] },
	sniper: { boca: [0, 0.05, -0.98], der: [0, -0.05, 0.04], izq: [0, -0.02, -0.36], mira: [0, 0.165, 0.12], cargador: [0, -0.06, -0.13] },
	bazuca: { boca: [0, 0.06, -0.62], der: [0, -0.1, 0.0], izq: [0, -0.1, -0.27], mira: [-0.13, 0.17, 0.05], cargador: [0, 0.06, 0.5] },
	rifle: { boca: [0, 0.05, -0.8], der: [0, -0.055, 0.04], izq: [0, -0.015, -0.36], mira: [0, 0.15, 0.08], cargador: [0, -0.028, -0.14] },
	escopeta: { boca: [0, 0.055, -0.74], der: [0, -0.05, 0.06], izq: [0, -0.02, -0.36], mira: [0, 0.158, 0.1], cargador: [0, -0.02, -0.12] },
	pistola: { boca: [0, 0.055, -0.27], der: [0, -0.055, 0.03], izq: [-0.012, -0.075, 0.015], mira: [0, 0.113, 0.05], cargador: [0, -0.09, 0.035] }
};
// Paleta de las armas: 1 pintura, 2 metal oscuro, 3 acento.
export const PINTA: Record<TipoArma, [number, number, number]> = { metralleta: [0xf0682c, 0x35333f, 0xffd23f], sniper: [0x1fa39a, 0x33323f, 0xff5c8c], bazuca: [0xd23a2c, 0x3a3540, 0xffcf3a], rifle: [0x3f6fd8, 0x30303c, 0xffc23a], escopeta: [0x9a4fd0, 0x3a3340, 0x5fe0a0], pistola: [0xf2c230, 0x33313c, 0x26bebe] };

export function arma(t: TipoArma): Forma {
	const f = new Forma(), PI = P(1), OS = P(2), AC = P(3), ME = 0xa9adb8;
	if (t === 'metralleta') {
		f.caja(0, 0.035, -0.06, 0.062, 0.1, 0.32, PI, 0.014);
		f.caja(0, 0.088, -0.07, 0.044, 0.02, 0.36, OS, 0.006);
		f.caja(0, 0.03, -0.27, 0.07, 0.078, 0.17, PI, 0.018);
		for (const s of [-1, 1]) for (let k = 0; k < 4; k++) f.caja(s * 0.034, 0.045, -0.325 + k * 0.034, 0.008, 0.034, 0.018, AC, 0.003);
		f.tubo(0, 0.045, -0.47, -0.34, 0.017, ME, 10);
		f.tubo(0, 0.045, -0.56, -0.46, 0.03, OS, 12, 0.03, 0.014, 0x15131a);
		f.caja(0, -0.055, 0.045, 0.042, 0.13, 0.06, OS, 0.014, [1, 1.05], -0.012);
		f.caja(0, -0.034, -0.02, 0.016, 0.012, 0.085, OS, 0.004); f.caja(0, -0.012, -0.012, 0.012, 0.04, 0.012, ME, 0.004);
		// Culata plegable.
		for (const y of [0.062, 0.0]) f.caja(0, y, 0.19, 0.02, 0.018, 0.2, ME, 0.006);
		f.caja(0, 0.02, 0.29, 0.044, 0.125, 0.03, OS, 0.012);
		// Mira de anillo: por aquí se apunta.
		f.caja(0, 0.115, -0.2, 0.008, 0.046, 0.014, OS, 0.002);
		f.luce(1, () => f.bola(0, 0.142, -0.2, 0.0045, 0xffe27a, 1, 1, 8));
		f.caja(0, 0.108, 0.04, 0.036, 0.026, 0.024, OS, 0.004);
		for (const s of [-1, 1]) f.caja(s * 0.016, 0.138, 0.04, 0.005, 0.036, 0.014, OS, 0.002);
		f.caja(0, 0.155, 0.04, 0.036, 0.006, 0.014, OS, 0.002);
		f.caja(0.036, 0.05, -0.02, 0.008, 0.03, 0.09, 0x1b1922, 0.003); f.caja(0.036, 0.004, 0.06, 0.006, 0.018, 0.05, AC, 0.003); 
	} else if (t === 'sniper') {
		f.caja(0, 0.03, -0.08, 0.056, 0.085, 0.36, PI, 0.014);
		f.caja(0, 0.008, -0.33, 0.062, 0.062, 0.34, PI, 0.02, [0.85, 1]);
		f.caja(0, 0.0, 0.2, 0.052, 0.11, 0.28, PI, 0.022, [0.9, 0.95]);
		f.caja(0, 0.0, 0.345, 0.056, 0.135, 0.03, OS, 0.012);
		f.caja(0, 0.075, 0.2, 0.044, 0.035, 0.16, AC, 0.012);
		f.tubo(0, 0.05, -0.86, -0.25, 0.016, ME, 10);
		f.tubo(0, 0.05, -0.98, -0.84, 0.027, OS, 10, 0.027, 0.012, 0x15131a);
		for (const z of [-0.95, -0.915, -0.88]) f.caja(0, 0.05, z, 0.058, 0.014, 0.014, OS, 0.003);
		f.caja(0, -0.065, 0.055, 0.04, 0.13, 0.055, OS, 0.014, [1, 1.05], -0.015);
		f.caja(0, -0.034, -0.01, 0.014, 0.012, 0.085, OS, 0.004);
		// Lupa.
		f.tubo(0, 0.14, -0.12, 0.09, 0.024, OS, 14);
		f.tubo(0, 0.14, -0.24, -0.11, 0.04, OS, 16, 0.027, 0.034, 0x5ae0ff);
		f.tubo(0, 0.14, 0.08, 0.14, 0.031, OS, 14, 0.033);
		f.luce(0.55, () => f.tubo(0, 0.14, 0.136, 0.143, 0.025, 0x4fd0ee, 14));
		f.tubo(0, 0.166, -0.03, 0.0, 0.014, AC, 10); 
		for (const z of [-0.09, 0.05]) f.caja(0, 0.095, z, 0.032, 0.05, 0.026, OS, 0.006);
		// Cerrojo.
		f.en(0.03, 0.05, 0.06, 0, 0, -0.5, () => { f.caja(0.035, 0, 0, 0.06, 0.014, 0.014, ME, 0.005); f.bola(0.07, 0, 0, 0.017, AC, 1, 1, 10); });
		f.caja(0, -0.04, -0.13, 0.036, 0.07, 0.1, OS, 0.012);
	} else if (t === 'rifle') {
		// Rifle de marca: cuerpo recto, guardamano con ranuras y mira de punto.
		f.caja(0, 0.035, -0.09, 0.06, 0.095, 0.34, PI, 0.014);
		f.caja(0, 0.045, -0.4, 0.062, 0.07, 0.3, PI, 0.016);
		for (const s of [-1, 1]) for (let k = 0; k < 5; k++) f.caja(s * 0.031, 0.045, -0.5 + k * 0.05, 0.006, 0.022, 0.03, AC, 0.003);
		f.tubo(0, 0.05, -0.74, -0.54, 0.015, ME, 10);
		f.tubo(0, 0.05, -0.8, -0.72, 0.024, OS, 10, 0.024, 0.01, 0x15131a);
		f.caja(0, 0.1, -0.52, 0.012, 0.05, 0.02, OS, 0.003);
		f.caja(0, -0.055, 0.055, 0.04, 0.13, 0.056, OS, 0.014, [1, 1.05], -0.014);
		f.caja(0, -0.034, -0.01, 0.014, 0.012, 0.085, OS, 0.004);
		f.caja(0, 0.045, 0.13, 0.036, 0.036, 0.14, OS, 0.01); f.caja(0, 0.015, 0.25, 0.048, 0.12, 0.13, PI, 0.02, [0.9, 0.9]); f.caja(0, 0.012, 0.318, 0.052, 0.13, 0.02, OS, 0.008);
		f.caja(0, 0.09, -0.1, 0.03, 0.016, 0.3, OS, 0.004);
		// Mira de punto: un marco y su punto encendido.
		f.caja(0, 0.106, -0.05, 0.036, 0.02, 0.07, OS, 0.006);
		for (const s of [-1, 1]) f.caja(s * 0.027, 0.148, -0.05, 0.007, 0.07, 0.03, OS, 0.002);
		f.caja(0, 0.182, -0.05, 0.06, 0.007, 0.03, OS, 0.002);
		f.luce(1, () => f.bola(0, 0.15, -0.05, 0.0035, 0xff5040, 1, 1, 8));
		f.caja(0.033, 0.05, -0.03, 0.008, 0.03, 0.08, 0x1b1922, 0.003);
	} else if (t === 'escopeta') {
		// Dos cañones cortos y guardamano de madera pintada.
		for (const s of [-1, 1]) { f.tubo(s * 0.022, 0.06, -0.72, -0.12, 0.021, ME, 12, 0.021, 0.014, 0x15131a); f.tubo(s * 0.022, 0.06, -0.74, -0.7, 0.026, OS, 12, 0.026, 0.015, 0x15131a); }
		f.caja(0, 0.05, -0.02, 0.074, 0.1, 0.24, PI, 0.018);
		f.caja(0, 0.005, -0.36, 0.072, 0.058, 0.22, PI, 0.022, [0.9, 1]);
		for (let k = 0; k < 5; k++) f.caja(0, 0.003, -0.44 + k * 0.04, 0.076, 0.05, 0.01, P(1, 0.78), 0.004);
		f.en(0, 0.02, 0.1, -0.28, 0, 0, () => { f.caja(0, 0, 0.12, 0.05, 0.075, 0.26, PI, 0.022, [0.85, 1]); f.caja(0, -0.012, 0.255, 0.054, 0.115, 0.03, OS, 0.012); });
		f.caja(0, -0.03, 0.02, 0.014, 0.012, 0.085, OS, 0.004);
		f.caja(0, 0.1, -0.05, 0.012, 0.01, 0.2, OS, 0.003); f.luce(1, () => f.bola(0, 0.096, -0.7, 0.007, 0xffe27a, 1, 1, 8));
	} else if (t === 'pistola') {
		f.caja(0, 0.055, -0.1, 0.046, 0.058, 0.27, PI, 0.012);
		f.caja(0, 0.018, -0.085, 0.04, 0.03, 0.23, OS, 0.008);
		f.tubo(0, 0.055, -0.27, -0.22, 0.014, OS, 10, 0.014, 0.008, 0x15131a);
		for (const s of [-1, 1]) for (let k = 0; k < 4; k++) f.caja(s * 0.0235, 0.055, -0.0 - k * 0.013, 0.004, 0.044, 0.005, P(1, 0.7), 0.001);
		f.caja(0.0235, 0.066, -0.11, 0.004, 0.018, 0.06, 0x1b1922, 0.001);
		f.caja(0, -0.05, 0.022, 0.04, 0.13, 0.062, OS, 0.014, [1, 1.05], -0.016);
		for (const s of [-1, 1]) f.caja(s * 0.0205, -0.05, 0.022, 0.004, 0.08, 0.036, AC, 0.004);
		f.caja(0, -0.022, -0.05, 0.012, 0.01, 0.06, OS, 0.003); f.caja(0, 0.0, -0.078, 0.012, 0.04, 0.01, OS, 0.003);
		f.caja(0, 0.09, -0.215, 0.008, 0.014, 0.012, OS, 0.002); f.luce(1, () => f.bola(0, 0.097, -0.209, 0.0035, 0x7affd0, 1, 1, 6));
		for (const s of [-1, 1]) f.caja(s * 0.011, 0.091, 0.022, 0.007, 0.016, 0.012, OS, 0.002);
	} else {
		f.tubo(0, 0.06, -0.5, 0.42, 0.078, PI, 18);
		f.tubo(0, 0.06, -0.62, -0.48, 0.106, OS, 18, 0.084, 0.08, 0x18141c);
		f.tubo(0, 0.06, 0.4, 0.56, 0.082, OS, 18, 0.112, 0.085, 0x18141c);
		// Dientes pintados y ojos: la fama va por delante.
		for (const s of [-1, 1]) {
			for (let k = 0; k < 5; k++) f.en(s * 0.075, 0.026, -0.44 + k * 0.045, 0, 0, s * 0.42, () => f.caja(0, 0, 0, 0.014, 0.042, 0.03, CREMA, 0.003, [1, 0.25]));
			f.en(s * 0.068, 0.1, -0.36, 0, (s * -Math.PI) / 2, 0, () => { f.bola(0, 0, 0, 0.026, CREMA, 1, 0.5, 12); f.bola(0.006, -0.002, -0.009, 0.013, OSC, 1, 0.6, 10); });
			f.caja(s * 0.07, 0.133, -0.36, 0.018, 0.014, 0.066, OSC, 0.004);
		}
		for (const z of [-0.2, 0.12, 0.24]) f.tubo(0, 0.06, z, z + 0.035, 0.083, AC, 18);
		f.caja(0, 0.142, 0.0, 0.03, 0.014, 0.3, OS, 0.004);
		f.caja(0, -0.085, 0.02, 0.044, 0.14, 0.06, OS, 0.014, [1, 1.1]); f.caja(0, -0.085, -0.27, 0.044, 0.13, 0.055, OS, 0.014); f.caja(0, -0.03, -0.03, 0.016, 0.014, 0.1, OS, 0.004);
		f.caja(0, -0.02, 0.2, 0.11, 0.05, 0.16, OS, 0.02);
		// Mira plegable a la izquierda.
		f.caja(-0.1, 0.13, 0.02, 0.07, 0.014, 0.02, OS, 0.004);
		for (const [x, y, w, h] of [[-0.13, 0.205, 0.08, 0.008], [-0.13, 0.135, 0.08, 0.008], [-0.17, 0.17, 0.008, 0.078], [-0.09, 0.17, 0.008, 0.078]]) f.caja(x, y, 0.02, w, h, 0.012, OS, 0.002);
		f.luce(1, () => { f.caja(-0.13, 0.17, 0.02, 0.006, 0.026, 0.004, 0xff7a4a, 0.001); f.caja(-0.13, 0.17, 0.02, 0.026, 0.006, 0.004, 0xff7a4a, 0.001); });
	}
	return f;
}
/** El cargador va aparte para poder sacarlo al recargar; en la bazuca es el cohete. */
export function cargador(t: TipoArma): Forma {
	const f = new Forma();
	if (t === 'metralleta') { f.caja(0, -0.05, 0, 0.04, 0.14, 0.064, P(2), 0.01, [1, 1], 0.012); f.caja(0, -0.135, -0.018, 0.044, 0.05, 0.068, P(3), 0.012, [1, 1], 0.01); f.caja(0, 0.026, 0.012, 0.018, 0.02, 0.04, 0xe8b64a, 0.004); }
	else if (t === 'sniper') { f.caja(0, -0.04, 0, 0.034, 0.08, 0.09, P(2), 0.01); f.caja(0, -0.085, 0, 0.038, 0.02, 0.094, P(3), 0.006); }
	else if (t === 'rifle') { f.caja(0, -0.05, 0, 0.034, 0.13, 0.07, P(2), 0.01, [1, 1], 0.01); f.caja(0, -0.125, -0.012, 0.038, 0.03, 0.074, P(3), 0.01, [1, 1], 0.004); }
	else if (t === 'escopeta') for (const s of [-1, 1]) { f.tubo(s * 0.02, 0, -0.045, 0.02, 0.015, 0xd8412f, 10); f.tubo(s * 0.02, 0, 0.015, 0.03, 0.0165, 0xe8b64a, 10); }
	else if (t === 'pistola') { f.caja(0, -0.01, 0, 0.026, 0.1, 0.044, P(2, 0.8), 0.006, [1, 1], -0.012); f.caja(0, -0.064, 0.007, 0.038, 0.014, 0.06, P(3), 0.005); }
	else cohete(f);
	return f;
}
export function cohete(f = new Forma()): Forma {
	f.tubo(0, 0, -0.14, 0.16, 0.05, 0xe9e4d8, 14);
	f.en(0, 0, -0.14, -Math.PI / 2, 0, 0, () => f.torno([[0.05, 0], [0.066, 0.004], [0.06, 0.05], [0.036, 0.11], [0, 0.135]], P(3), 14, true));
	f.tubo(0, 0, 0.02, 0.05, 0.053, P(1), 14);
	f.tubo(0, 0, 0.15, 0.19, 0.036, 0x3a3540, 12, 0.046);
	for (let k = 0; k < 4; k++) f.en(0, 0, 0.12, 0, 0, (k * Math.PI) / 2 + 0.78, () => f.caja(0.07, 0, 0, 0.055, 0.01, 0.09, P(1), 0.003, [1, 1]));
	return f;
}

export function granada(): Forma {
	const f = new Forma();
	f.bola(0, 0, 0, 0.085, 0x3f8f5a, 1.12, 1, 12);
	f.torno([[0.088, -0.012], [0.094, 0], [0.088, 0.012]], 0xffcf3a, 14);
	f.tubo(0, 0, -0.02, 0.02, 0.02, OSC, 8);
	f.torno([[0.036, 0.085], [0.036, 0.12], [0, 0.125]], 0x3a3540, 10);
	f.caja(0.03, 0.09, 0, 0.02, 0.1, 0.028, 0xc9d0d8, 0.006);
	f.luce(1, () => f.bola(0, 0.128, 0, 0.014, 0xff5a40, 1, 1, 6));
	return f;
}
/** Bandera con asta; la tela lleva el color del equipo (paleta 1). El hueso 1 es la punta de la tela. */
export function bandera(): Forma {
	const f = new Forma();
	f.torno([[0.2, 0], [0.2, 0.05], [0.05, 0.09], [0.026, 0.12], [0.024, 2.3], [0, 2.31]], 0xd9d2c4, 12);
	f.bola(0, 2.34, 0, 0.055, 0xf2c230, 1, 1, 10);
	for (let k = 0; k < 6; k++) { const o = Math.sin(k * 1.05) * 0.05; f.en(0.09 + k * 0.16, 1.92 + Math.sin(k * 0.8) * 0.02, o, 0, Math.cos(k * 1.05) * -0.3, 0, () => { f.caja(0, 0, 0, 0.17, 0.62 - k * 0.012, 0.022, P(1), 0.006); if (k > 0 && k < 5) f.caja(0, 0, 0, 0.172, 0.16, 0.028, CREMA, 0.004); }); }
	return f;
}
/** La bola: una sandía con cara de pocos amigos, porque sí. */
export function bola(): Forma {
	const f = new Forma(), V = [0x2f8a4a, 0x8fd06a], r = 0.26;
	for (let k = 0; k < 12; k++) f.en(0, 0, 0, 0, (k / 12) * Math.PI * 2, 0, () => { const n = 8; for (let q = 0; q < n; q++) { const a = -Math.PI / 2 + (q / n) * Math.PI, b = a + Math.PI / n; f.i.push(...((s) => [s, s + 1, s + 2, s, s + 2, s + 3])(f.v.length / 12)); for (const [u, w] of [[a, 0], [a, 1], [b, 1], [b, 0]]) { const g = (w * Math.PI * 2) / 12, x = Math.cos(u) * Math.cos(g), y = Math.sin(u), z = Math.cos(u) * Math.sin(g); f.vert(x * r, y * r * 0.94, z * r, x, y, z, V[k % 2]); } } });
	for (const s of [-1, 1]) { f.bola(s * 0.09, 0.05, -0.225, 0.055, 0xfffaf0, 1.1, 0.5, 10); f.bola(s * 0.08, 0.045, -0.25, 0.027, OSC, 1.1, 0.5, 8); f.en(s * 0.09, 0.115, -0.225, 0, 0, s * -0.4, () => f.caja(0, 0, 0, 0.12, 0.022, 0.04, OSC, 0.006)); }
	f.caja(0, -0.07, -0.245, 0.14, 0.03, 0.03, OSC, 0.01);
	for (const s of [-1, 0, 1]) f.caja(s * 0.04, -0.066, -0.256, 0.022, 0.02, 0.016, CREMA, 0.003);
	f.en(0, 0.24, 0, 0.3, 0, 0.2, () => f.torno([[0.022, 0], [0.014, 0.1], [0, 0.11]], 0x6b4a2a, 8));
	return f;
}

/** Lo que se ve a lo lejos y no se toca: ciudad, puente, barcos y las grúas del puerto. */
export function lejania(): Forma {
	const f = new Forma(), edif = [0x6e6a94, 0x7d7299, 0x8c7a9c, 0x5f6694, 0x9a8096];
	// La ciudad, al otro lado de la bahía (sur y suroeste).
	let s = 11;
	const z = () => ((s = (s * 16807) % 2147483647) / 2147483647);
	for (let k = 0; k < 64; k++) {
		const a = -1.05 + (k / 64) * 1.45 + z() * 0.02, r = 300 + z() * 60, h = 14 + z() ** 2 * 74, w = 7 + z() * 9, x = Math.sin(a) * r, y = Math.cos(a) * r, c = edif[k % 5];
		f.caja(x, h / 2 - 2, y, w, h, w, c, 0.4, z() < 0.3 ? [0.5, 0.5] : [1, 1]);
		if (z() < 0.4) f.caja(x, h + 3, y, 0.7, 12, 0.7, c, 0.1);
		f.luce(0.55, () => { for (let q = 0; q < h / 5; q++) if (z() < 0.55) f.caja(x - Math.sin(a) * w * 0.52, 3 + q * 4.4, y - w * 0.52, w * 0.7, 0.8, 0.4, 0xffcf80, 0.05); });
	}
	// El puente en arco sobre la entrada del Canal.
	f.en(170, 0, 210, 0, -0.75, 0, () => {
		const c = 0x7a6f8c;
		f.caja(0, 22, 0, 240, 1.6, 6, c, 0.2);
		for (let k = 0; k < 26; k++) { const u = (k / 25) * 2 - 1, v = ((k + 1) / 25) * 2 - 1, y = (q: number) => 46 - q * q * 34, x0 = u * 62, x1 = v * 62; if (k < 25) f.en((x0 + x1) / 2, (y(u) + y(v)) / 2, 0, 0, 0, Math.atan2(y(v) - y(u), x1 - x0), () => f.caja(0, 0, 0, Math.hypot(x1 - x0, y(v) - y(u)) + 0.6, 2, 3, c, 0.2)); if (y(u) > 23) f.caja(x0, (y(u) + 22) / 2, 0, 0.6, y(u) - 22, 0.6, c, 0.1); }
		for (const x of [-100, -62, 62, 100]) f.caja(x, 10, 0, 3.4, 26, 5, 0x857a94, 0.3);
	});
	// Barcos esperando turno.
	for (const [x, y, r, l, c] of [[-70, 130, 0.25, 62, 0x9c3f3a], [55, 170, -0.2, 78, 0x3d4f78], [-150, 190, 0.5, 60, 0x40646c]] as const) f.en(x, -1.6, y, 0, r, 0, () => {
		f.caja(0, 3, 0, l, 8, 11, c, 0.8, [1.04, 1.1]);
		f.caja(l * 0.4, 12, 0, 7, 11, 9, 0xd9d2c6, 0.4); f.caja(l * 0.4, 18.4, 0, 9, 1.6, 12, 0xd9d2c6, 0.2);
		for (let k = 0; k < l / 7 - 2; k++) for (let q = 0; q < 2 + Math.floor(z() * 3); q++) f.caja(-l * 0.44 + k * 6.6, 8.6 + q * 2.7, 0, 6.1, 2.6, 9.6, [0xb8553f, 0xc98a3c, 0x4b7f8a, 0x57679a, 0xa85a78][Math.floor(z() * 5)], 0.1);
	});
	// Grúas pórtico detrás del patio.
	for (const [x, y, r] of [[-20, -44, 0], [14, -50, 0], [52, -12, Math.PI / 2], [-54, 4, Math.PI / 2]]) f.en(x, 0, y, 0, r, 0, () => {
		const c = 0xe2633a, c2 = 0xc9d0d8;
		for (const a of [-7, 7]) { for (const b of [-5, 5]) f.caja(a, 14, b, 1.1, 28, 1.1, c, 0.15); f.caja(a, 9, 0, 0.9, 1, 10, c, 0.1); f.caja(a, 27.5, 0, 1.2, 1.4, 11, c, 0.15); f.en(a, 18, 0, 0.55, 0, 0, () => f.caja(0, 0, 0, 0.5, 19, 0.5, c, 0.1)); }
		f.caja(0, 27.5, -5, 15, 1.4, 1.2, c, 0.15); f.caja(0, 27.5, 5, 15, 1.4, 1.2, c, 0.15);
		f.caja(0, 29.5, 12, 1.6, 1.8, 58, c2, 0.2); f.caja(0, 38, 0, 1.2, 17, 1.2, c, 0.15);
		for (const [z1, l] of [[20, 0.95], [-9, -0.75]]) f.en(0, 38, z1 / 2, l * 1.08, 0, 0, () => f.caja(0, 0, 0, 0.3, Math.hypot(z1, 17) * 1.02, 0.3, c2, 0.05));
		f.caja(0, 27, 18, 3, 2.4, 3.4, 0xf2c14a, 0.2); f.caja(0, 21, 18, 0.12, 10, 0.12, OSC, 0.02);
	});
	return f;
}

/** Detalles sin choque del patio. */
export function detalles(): Forma {
	const f = new Forma();
	// Ruedas del bus, luces y espejo.
	for (const x of [-3.02, 2.8]) for (const s of [-1, 1]) f.en(x, 0.5, s * 1.17, 0, s > 0 ? Math.PI : 0, 0, () => { f.tubo(0, 0, -0.14, 0.14, 0.5, 0x26232b, 20); f.tubo(0, 0, -0.17, -0.1, 0.27, 0xd8dbe2, 14); f.tubo(0, 0, -0.2, -0.15, 0.1, 0xf2c230, 10); });
	f.luce(1, () => { for (const s of [-1, 1]) { f.bola(6.19, 0.9, s * 0.72, 0.13, 0xfff0b8, 1, 1, 12); f.caja(-4.62, 0.95, s * 0.95, 0.04, 0.16, 0.26, 0xff4a4a, 0.01); } for (let k = 0; k < 12; k++) f.bola(-4.2 + k * 0.76, 3.04, 1.18, 0.05, [0xffd23f, 0xff5c8c, 0x4fe0d0][k % 3], 1, 1, 8); });
	for (const s of [-1, 1]) f.en(4.9, 2.35, s * 1.42, 0, 0, 0, () => f.caja(0, 0, 0, 0.08, 0.34, 0.2, 0xd8dbe2, 0.03));
	// Bolardos del muelle.
	for (let x = -24; x <= 24; x += 8) { f.en(x, 0.2, 21.8, 0, 0, 0, () => f.torno([[0.24, 0], [0.24, 0.06], [0.15, 0.1], [0.14, 0.34], [0.23, 0.4], [0.23, 0.47], [0.1, 0.52], [0, 0.53]], 0x3b3944, 14)); }
	// Postes de luz.
	for (const [x, z, r] of [[-27.4, -8, 1], [27.4, 2, -1], [0, -21.6, 0], [-27.4, 14, 1]]) { f.caja(x, 4.6, z, 0.2, 9.2, 0.2, 0x4a4754, 0.04); f.caja(x + r * 0.7, 9.1, z + (r ? 0 : 0.7), r ? 1.6 : 0.3, 0.14, r ? 0.3 : 1.6, 0x4a4754, 0.04); f.luce(1, () => f.caja(x + r * 1.1, 9, z + (r ? 0 : 1.1), r ? 0.7 : 0.24, 0.05, r ? 0.24 : 0.7, 0xffe6b0, 0.02)); }
	// Resortes del trampolín.
	f.en(23.6, 0, 3.6, 0, Math.PI / 4, 0, () => f.luce(0.8, () => f.torno([[0.86, 0.302], [0.9, 0.34], [0.8, 0.345], [0.62, 0.32], [0, 0.318]], [0xffffff, 0xff5c8c, 0x2fd0c8, 0xffe05a], 4)));
	return f;
}
