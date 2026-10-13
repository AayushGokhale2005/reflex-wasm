import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {readFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const server=spawn('python3',['-m','http.server','8091','--directory','web'],{stdio:'ignore'});
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
try{
 await mkdir('test-results',{recursive:true});
 for(let i=0;i<30;i++){try{if((await fetch('http://127.0.0.1:8091')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 const page=await browser.newPage({viewport:{width:1440,height:1100},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8091');await page.waitForFunction(()=>!!window.reflexLab);
 await page.evaluate(()=>{reflexLab.reset();reflexLab.advance(1200);});assert.equal(await page.locator('#state').textContent(),'Balanced');assert.equal(await page.locator('#contact').textContent(),'Both feet');
 for(let [preset,expected] of [['weak','Reacting'],['medium','Stumbling'],['strong','Falling']]){
  await page.locator(`[data-preset="${preset}"]`).click();await page.evaluate(()=>reflexLab.advance(121));assert.equal(await page.locator('#state').textContent(),expected);await page.evaluate(()=>reflexLab.advance(1200));assert.equal(await page.locator('#state').textContent(),'Balanced');
 }
 await page.evaluate(()=>{reflexLab.reset();reflexLab.advance(100);reflexLab.push();reflexLab.advance(1000);});
 const original=await page.evaluate(()=>reflexLab.snapshot());const downloadPromise=page.waitForEvent('download');await page.locator('#export').click();const download=await downloadPromise;const data=JSON.parse(await readFile(await download.path(),'utf8'));
 await page.evaluate(d=>{reflexLab.loadReplay(d);reflexLab.advance(d.ticks);},data);const replay=await page.evaluate(()=>reflexLab.snapshot());assert.deepEqual(replay.positions,original.positions);
 // Inputs at the saved final tick (including zero-duration replays) must run.
 await page.evaluate(()=>{reflexLab.reset();reflexLab.advance(0);reflexLab.push();});
 const zeroOriginal=await page.evaluate(()=>reflexLab.snapshot());
 await page.evaluate(inputs=>reflexLab.loadReplay({version:1,engine:'reflex-pbd-v1',ticks:0,initial:{environment:0,gain:1,active:true,recovery:true},inputs}),zeroOriginal.inputs);
 assert.equal((await page.evaluate(()=>reflexLab.snapshot())).state,zeroOriginal.state);
 await page.evaluate(()=>{reflexLab.reset();reflexLab.advance(20);reflexLab.push();});
 const finalOriginal=await page.evaluate(()=>reflexLab.snapshot());
 await page.evaluate(inputs=>{reflexLab.loadReplay({version:1,engine:'reflex-pbd-v1',ticks:20,initial:{environment:0,gain:1,active:true,recovery:true},inputs});reflexLab.advance(20);},finalOriginal.inputs);
 const finalReplay=await page.evaluate(()=>reflexLab.snapshot());assert.equal(finalReplay.state,finalOriginal.state);assert.deepEqual(finalReplay.positions,finalOriginal.positions);
 const csvPromise=page.waitForEvent('download');await page.locator('#csv').click();const csv=await csvPromise;assert.ok((await readFile(await csv.path(),'utf8')).includes('kinetic_energy'));
 assert.equal(await page.evaluate(()=>{try{reflexLab.validateReplay({version:1});return false;}catch{return true;}}),true);
 for(let scene of ['1','2','3','0']){await page.locator('#environment').selectOption(scene);await page.evaluate(()=>reflexLab.advance(120));assert.equal(await page.evaluate(()=>document.querySelector('#scene').getContext('webgl').getError()),0);}
 await page.locator('#active').uncheck();await page.evaluate(()=>reflexLab.advance(720));assert.equal(await page.locator('#state').textContent(),'Down');await page.locator('#active').check();await page.locator('#recover').click();await page.evaluate(()=>reflexLab.advance(600));assert.equal(await page.locator('#state').textContent(),'Balanced');
 await page.evaluate(()=>{reflexLab.reset();reflexLab.advance(120);});await page.screenshot({path:'test-results/desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.locator('#mobile-settings').click();await page.locator('#mobile-push').click();assert.ok(await page.evaluate(()=>{const r=document.querySelector('#scene').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}));await page.evaluate(()=>{reflexLab.reset();reflexLab.advance(120);});await page.screenshot({path:'test-results/mobile.png',fullPage:true});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
 console.log('PASS: WebGL initialization, desktop/mobile layout, presets, passive ragdoll, recovery, all environments, JSON replay equality, CSV download, malformed replay rejection, no page errors');
}finally{await browser.close();server.kill();}
