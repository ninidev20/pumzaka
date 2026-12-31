import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
mkdirSync('/tmp/pum-skin-fotos',{recursive:true});
import {chromium} from 'playwright-core';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
	const p=await browser.newPage({viewport:{width:600,height:800},deviceScaleFactor:1});
	const errores=[];p.on('pageerror',e=>errores.push(String(e)));
	await p.goto((process.env.VIVO || 'http://127.0.0.1:4179')+'/#prueba',{waitUntil:'commit'});
	await p.waitForFunction(()=>window.pumzaka?.pantalla==='menu',null,{timeout:20000});
	await p.evaluate(()=>{const j=window.pumzaka;j.armario='personaje'; j.probar({aspecto:0});});
	await p.addStyleTag({content:".armario{visibility:hidden !important}"});
	await p.waitForTimeout(350);await p.screenshot({path:'/tmp/pum-skin-fotos/limpia-base.png'});
	for(let n=16;n<=23;n++){
		await p.evaluate(n=>window.pumzaka.probar({aspecto:n}),n);
		await p.waitForTimeout(150);
		await p.screenshot({path:'/tmp/pum-skin-fotos/limpia-'+n+'.png'});
	}
	assert.equal(await p.evaluate(()=>window.pumzaka.esc.trajes.size),8);
	for(const [i,t] of ['metralleta','sniper','bazuca','rifle','escopeta','pistola'].entries()){
		await p.evaluate(([i,t])=>{const j=window.pumzaka; j.armario='armas';j.verArma=t; j.probar({gala:j.ajustes.gala.map((x,k)=>k===i?10:0)});},[i,t]);
		await p.waitForTimeout(150);
		await p.screenshot({path:'/tmp/pum-skin-fotos/limpia-arma-'+t+'.png'});
	}
	assert.equal(await p.evaluate(()=>window.pumzaka.gl.getError()),0);
	assert.deepEqual(errores,[]);
	console.log('8 trajes + 6 armas, cero errores WebGL o JS');
	await p.close();
} finally {await browser.close();}
