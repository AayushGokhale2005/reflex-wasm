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
 await page.goto('http://127.0.0.1:8091');await page.waitForFunction(()=>!!window.reflexLab);await page.locator('#tab-character').click();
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
 await page.evaluate(inputs=>reflexLab.loadReplay({version:5,engine:'reflex-brain-v5',ticks:0,initial:{environment:0,gain:1,active:true,recovery:true,personality:0,gravity:9.81,protective:true,persistent:false,population:1},inputs}),zeroOriginal.inputs);
 assert.equal((await page.evaluate(()=>reflexLab.snapshot())).state,zeroOriginal.state);
 await page.evaluate(()=>{reflexLab.reset();reflexLab.advance(20);reflexLab.push();});
 const finalOriginal=await page.evaluate(()=>reflexLab.snapshot());
 await page.evaluate(inputs=>{reflexLab.loadReplay({version:5,engine:'reflex-brain-v5',ticks:20,initial:{environment:0,gain:1,active:true,recovery:true,personality:0,gravity:9.81,protective:true,persistent:false,population:1},inputs});reflexLab.advance(20);},finalOriginal.inputs);
 const finalReplay=await page.evaluate(()=>reflexLab.snapshot());assert.equal(finalReplay.state,finalOriginal.state);assert.deepEqual(finalReplay.positions,finalOriginal.positions);
 const csvPromise=page.waitForEvent('download');await page.locator('#csv').click();const csv=await csvPromise;assert.ok((await readFile(await csv.path(),'utf8')).includes('kinetic_energy'));
 assert.equal(await page.evaluate(()=>{try{reflexLab.validateReplay({version:1});return false;}catch{return true;}}),true);
 for(let scene of ['1','2','3','4','5','6','7','0']){await page.locator('#environment').selectOption(scene);await page.evaluate(()=>reflexLab.advance(120));assert.equal(await page.evaluate(()=>document.querySelector('#scene').getContext('webgl').getError()),0);}
 await page.locator('#active').uncheck();await page.evaluate(()=>reflexLab.advance(720));assert.equal(await page.locator('#state').textContent(),'Down');await page.locator('#active').check();await page.locator('#recover').click();await page.evaluate(()=>reflexLab.advance(600));assert.equal(await page.locator('#state').textContent(),'Balanced');
 await page.locator('#tab-objects').click();
 for(let kind=0;kind<6;kind++){await page.locator(`[data-kind="${kind}"]`).click();await page.locator('#place-object').click();}
 assert.equal((await page.evaluate(()=>reflexLab.snapshot())).props.length,72);
 await page.locator('#clear-objects').click();assert.equal((await page.evaluate(()=>reflexLab.snapshot())).props.length,0);
 await page.locator('[data-kind="1"]').click();await page.locator('#throw-object').click();await page.evaluate(()=>reflexLab.advance(300));assert.ok((await page.evaluate(()=>reflexLab.snapshot())).stats[10]>3);
 const objectOriginal=await page.evaluate(()=>reflexLab.snapshot());const objectDownloadPromise=page.waitForEvent('download');await page.locator('#export').click();const objectDownload=await objectDownloadPromise;const objectData=JSON.parse(await readFile(await objectDownload.path(),'utf8'));
 await page.evaluate(d=>{reflexLab.loadReplay(d);reflexLab.advance(d.ticks);},objectData);const objectReplay=await page.evaluate(()=>reflexLab.snapshot());assert.deepEqual(objectReplay.positions,objectOriginal.positions);assert.deepEqual(objectReplay.props,objectOriginal.props);
 await page.locator('#tab-gun').click();
 for(let power of [15,40,90]){
  await page.evaluate(()=>{reflexLab.reset();reflexLab.advance(0);});await page.locator('#tab-gun').click();await page.keyboard.press('f');await page.evaluate(()=>reflexLab.advance(20));assert.equal((await page.evaluate(()=>reflexLab.snapshot())).stats[21],1);
 await page.evaluate(()=>{reflexLab.reset();reflexLab.advance(0);});const sceneBounds=await page.locator('#scene').boundingBox();await page.locator('#scene').click({position:{x:sceneBounds.width/2,y:sceneBounds.height/2}});await page.evaluate(()=>reflexLab.advance(20));assert.equal((await page.evaluate(()=>reflexLab.snapshot())).stats[21],1);
 await page.evaluate(()=>{reflexLab.reset();reflexLab.advance(0);});await page.locator('#shot-power').press('Home');for(let i=5;i<power;i+=5)await page.locator('#shot-power').press('ArrowRight');await page.locator('#shoot').click();await page.evaluate(()=>reflexLab.advance(20));
  assert.equal((await page.evaluate(()=>reflexLab.snapshot())).stats[21],1);assert.ok((await page.evaluate(()=>reflexLab.snapshot())).stats[18]>0);await page.evaluate(()=>reflexLab.advance(1600));assert.equal(await page.locator('#state').textContent(),'Balanced');
 }
 await page.evaluate(()=>{reflexLab.reset();reflexLab.advance(0);});await page.locator('#tab-gun').click();await page.keyboard.press('f');await page.evaluate(()=>reflexLab.advance(20));assert.equal((await page.evaluate(()=>reflexLab.snapshot())).stats[21],1);
 await page.evaluate(()=>{reflexLab.reset();reflexLab.advance(0);});const sceneBounds=await page.locator('#scene').boundingBox();await page.locator('#scene').click({position:{x:sceneBounds.width/2,y:sceneBounds.height/2}});await page.evaluate(()=>reflexLab.advance(20));assert.equal((await page.evaluate(()=>reflexLab.snapshot())).stats[21],1);
 await page.evaluate(()=>{reflexLab.reset();reflexLab.advance(0);});await page.locator('#shot-power').press('Home');for(let i=5;i<40;i+=5)await page.locator('#shot-power').press('ArrowRight');await page.locator('#shoot').click();await page.evaluate(()=>reflexLab.advance(180));
 const shotOriginal=await page.evaluate(()=>reflexLab.snapshot());const shotSavePromise=page.waitForEvent('download');await page.locator('#export').click();const shotSave=await shotSavePromise;const shotReplay=JSON.parse(await readFile(await shotSave.path(),'utf8'));
 await page.evaluate(d=>{reflexLab.loadReplay(d);reflexLab.advance(d.ticks);},shotReplay);const shotReplayed=await page.evaluate(()=>reflexLab.snapshot());assert.deepEqual(shotReplayed.positions,shotOriginal.positions);assert.deepEqual(shotReplayed.injury,shotOriginal.injury);
 await page.screenshot({path:'test-results/gun-desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.locator('#mobile-settings').click();await page.locator('#mobile-push').click();await page.evaluate(()=>reflexLab.advance(20));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:'test-results/gun-mobile.png',fullPage:true});
 await page.setViewportSize({width:1440,height:1100});await page.locator('#tab-objects').click();
 await page.evaluate(()=>{reflexLab.reset();reflexLab.advance(0);});
 // Place six specimens around the bench for material and object coverage.
 const positions=[[-1.35,.25,.6],[-.7,.2,1.2],[.8,.24,.6],[1.4,.3,-.4],[-1.2,.28,-.7],[.65,.18,-1]];
 for(let kind=0;kind<6;kind++)await page.evaluate(({kind,position})=>{reflexLab.loadReplay({version:5,engine:'reflex-brain-v5',ticks:0,initial:{environment:0,gain:1,active:true,recovery:true,personality:0,gravity:9.81,protective:true,persistent:false,population:1},inputs:[...reflexLab.snapshot().inputs,{tick:0,type:'spawn',kind,position,velocity:[0,0,0],scale:1,mass:4}]});},{kind,position:positions[kind]});
 await page.screenshot({path:'test-results/objects-desktop.png',fullPage:true});
 await page.evaluate(()=>{reflexLab.reset();reflexLab.advance(120);});await page.screenshot({path:'test-results/desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.locator('#mobile-settings').click();await page.locator('#mobile-push').click();assert.ok(await page.evaluate(()=>{const r=document.querySelector('#scene').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}));await page.evaluate(()=>{reflexLab.reset();reflexLab.advance(120);});await page.screenshot({path:'test-results/mobile.png',fullPage:true});await page.screenshot({path:'test-results/mobile-viewport.png'});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
 console.log('PASS: WebGL initialization, desktop/mobile layout, presets, passive ragdoll, recovery, all environments, JSON replay equality, CSV download, malformed replay rejection, no page errors');
}finally{await browser.close();server.kill();}
