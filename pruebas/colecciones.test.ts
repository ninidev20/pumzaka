import { expect,test } from 'bun:test';
import { createHash } from 'node:crypto';
import { pinturaPara } from '../src/arte/pintas';
import { SOPORTES } from '../src/arte/colecciones';
import { ASPECTOS, TRAJES } from '../src/juego/aspectos';
import { personaje } from '../src/motor/modelos';
import { VITRINA, tuya } from '../src/nucleo/tienda';

const hash = (d:Uint8Array) => createHash('sha256').update(d).digest('hex');
test('cada colección tiene motivos y composiciones distintas para cada objeto, sin cambiar identificadores',()=>{
	for(const a of VITRINA){
		const diseños=SOPORTES.map(t=>{const l=pinturaPara(a.pinta,t);expect([l.w,l.h]).toEqual([128,64]);return hash(l.d);});
		expect(new Set(diseños).size).toBe(SOPORTES.length);
		expect(tuya('pinta',a.pinta,[a.id])).toBe(true);
		expect(tuya('carro',a.pinta,[a.id])).toBe(true);
	}
	expect(new Set(VITRINA.map(a=>hash(pinturaPara(a.pinta,'rifle').d))).size).toBe(10);
});
test('las ocho mudas del pase tienen mallas realmente distintas y nombres propios',()=>{
	const mallas=new Set<string>();
	for(const [id,nombre] of Object.entries(TRAJES)){
		const n=+id;
		const base=personaje(ASPECTOS[n].cabeza), traje=personaje(ASPECTOS[n].cabeza,n);
		expect(nombre.length).toBeGreaterThan(5);
		expect(traje.v).not.toEqual(base.v);
		expect(traje.i.length).toBeGreaterThan(100);
		expect(traje.v.every(Number.isFinite)).toBe(true);
		mallas.add(hash(new Uint8Array(new Float32Array(traje.v).buffer)));
		expect(tuya('gente',n,[`gente-${n}`])).toBe(true);
	}
	expect(mallas.size).toBe(8);
});
