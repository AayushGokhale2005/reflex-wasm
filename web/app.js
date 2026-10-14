import {Renderer} from './renderer.js';
const $=id=>document.getElementById(id);
const STATES=['Balanced','Reacting','Stumbling','Falling','Down','Recovering'];
const DETAILS=['Center of mass inside foot support','Correcting the disturbance','Placing a corrective step','Posture control released','Waiting for recovery','Crouching, then extending'];
const BODY_NAMES=['Pelvis','Chest','Neck','Head','Left shoulder','Left elbow','Left hand','Right shoulder','Right elbow','Right hand','Left hip','Left knee','Left foot','Right hip','Right knee','Right foot'];
const DIRECTIONS={front:[0,0,-1],back:[0,0,1],left:[1,0,0],right:[-1,0,0],up:[0,1,0]};
const FIXED_DT=1/120;
let wasm,renderer,frame,stats,props,projectiles,injury,tick=0,paused=false,accumulator=0,last=performance.now(),fps=60,direction='front',selected=1;
let inputs=[],samples=[],history=[],initial,queue=[],replaying=false,replayEnd=0,impact=null,previousState=-1,ready=false,lastShotTick=-1000,previousHits=0;
const options={scene:0,selected:1,com:true,support:true,joints:false,impact:null,props:new Float32Array(),projectiles:new Float32Array(),injury:new Float32Array(16),gun:false,gunAge:10};
const PROP_NAMES=['Rubber ball','Steel ball','Wood crate','Barrel','Traffic cone','Foam block'];const PROP_MASSES=[1.5,8,4,6,1,1.2];let propKind=0;
function config(){return {gain:+$('gain').value,active:$('active').checked,recovery:$('auto').checked};}
function applyConfig(c){wasm._reflex_config(c.gain,c.active?1:0,c.recovery?1:0);}
function log(message){const li=document.createElement('li'),time=document.createElement('time');time.textContent=(tick/120).toFixed(2)+'s';li.append(time,document.createTextNode(message));$('events').prepend(li);while($('events').children.length>30)$('events').lastChild.remove();}
function announce(message){$('announcement').textContent=message;}
function read(){const fp=wasm._reflex_frame()/4;frame=wasm.HEAPF32.subarray(fp,fp+112);const ptr=wasm._reflex_stats()/4;stats=wasm.HEAPF32.subarray(ptr,ptr+32);const pp=wasm._reflex_props()/4;props=wasm.HEAPF32.subarray(pp,pp+wasm._reflex_prop_count()*12);options.props=props;const bp=wasm._reflex_projectiles()/4;projectiles=wasm.HEAPF32.subarray(bp,bp+wasm._reflex_projectile_count()*12);options.projectiles=projectiles;const hp=wasm._reflex_injury()/4;injury=wasm.HEAPF32.subarray(hp,hp+16);options.injury=injury;}
function reset(){
 if(!ready)return;tick=0;accumulator=0;inputs=[];samples=[];history=[];queue=[];replaying=false;impact=null;previousState=-1;lastShotTick=-1000;previousHits=0;
 options.scene=+$('environment').value;initial={environment:options.scene,...config()};wasm._reflex_reset(options.scene);applyConfig(initial);read();$('events').replaceChildren();log('Experiment reset.');update();
}
function runInput(event,record=true){
 if(record)inputs.push({...event,tick});
 if(event.type==='impulse'){
  const p=Array.from(frame.slice(event.body*7,event.body*7+3));wasm._reflex_impulse(event.body,...event.direction,event.magnitude);
  impact={point:p,direction:event.direction,at:tick,age:0};log(`${BODY_NAMES[event.body]} · ${event.magnitude} N·s`);announce(`Applied ${event.magnitude} newton seconds to ${BODY_NAMES[event.body]}.`);
 }else if(event.type==='config'){applyConfig(event);$('gain').value=event.gain;$('active').checked=event.active;$('auto').checked=event.recovery;$('gain-value').textContent=event.gain.toFixed(2)+'×';log('Controller settings changed.');}
 else if(event.type==='spawn'){const id=wasm._reflex_spawn(event.kind,...event.position,...event.velocity,event.scale,event.mass);log(id<0?'Object capacity reached.':`${PROP_NAMES[event.kind]} · ${event.mass} kg added.`);if(id<0)announce('The bench holds at most 24 objects. Clear objects to add more.');}
 else if(event.type==='shoot'){const ok=wasm._reflex_shoot(...event.origin,...event.direction,event.power);if(ok){lastShotTick=tick;log(`Shot fired · ${event.power} N·s`);}else log('Projectile limit reached.');}
 else if(event.type==='clear'){wasm._reflex_clear_props();log('Objects cleared.');}
 else if(event.type==='recover'){wasm._reflex_recover();log('Manual recovery requested.');}
 read();
}
function push(){if(!ready)return;if(replaying)cancelReplay();runInput({type:'impulse',body:selected,direction:DIRECTIONS[direction],magnitude:+$('force').value});update();}
function cancelReplay(){replaying=false;queue=[];log('Replay stopped by a new input.');}
function drainQueue(){while(queue.length&&queue[0].tick<=tick)runInput(queue.shift(),true);}
function step(){
 drainQueue();
 wasm._reflex_step();tick++;read();
 if(tick%12===0){const row=[tick,...stats.slice(0,12)];samples.push(row);if(samples.length>36000)samples.shift();history.push({balance:stats[5],speed:stats[6]});if(history.length>120)history.shift();}
 if(replaying&&tick>=replayEnd){drainQueue();replaying=false;paused=true;log('Replay complete.');announce('Replay complete.');}
}
function update(){
 if(!ready)return;const state=Math.round(stats[0]);$('state').textContent=STATES[state];$('state-detail').textContent=state===5?`Finding support · ${Math.round(stats[19]*100)}% upright`:state===4?(!$('active').checked?'Posture control is disabled':$('auto').checked?'Preparing another get-up attempt':'Waiting for manual recovery'):state===1&&stats[18]>.05?'Bracing the injured joint':DETAILS[state];
 if(state!==previousState){log(STATES[state]);announce(`Character is ${STATES[state].toLowerCase()}.`);previousState=state;}
 if(stats[21]>previousHits){log(`Projectile hit · ${BODY_NAMES[Math.round(stats[22])]||'character'}`);previousHits=stats[21];}
 $('last-hit').textContent=stats[22]>=0?BODY_NAMES[Math.round(stats[22])]:stats[22]===-2?'Object':stats[20]?'Miss':'No hits';$('hit-count').textContent=`${stats[21]} / ${stats[20]}`;$('injury-level').textContent=stats[18]<.05?'None':`${Math.round(stats[18]*100)}%`;$('recovery-attempts').textContent=stats[23];
 $('balance').textContent=stats[5].toFixed(3);$('velocity').textContent=stats[6].toFixed(2);$('contact').textContent=stats[8]===2?'Both feet':stats[8]===1?(stats[15]?'Left foot':'Right foot'):'No contact';$('steps').textContent=Math.round(stats[9]);
 const seconds=tick/120;$('clock').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+(seconds%60).toFixed(2).padStart(5,'0');$('fps').textContent=Math.round(fps)+' fps';
 $('object-count').textContent=`${wasm._reflex_prop_count()} / 24`;$('place-object').disabled=$('throw-object').disabled=wasm._reflex_prop_count()>=24;$('clear-objects').disabled=wasm._reflex_prop_count()===0;
 $('mobile-push').textContent=options.gun?`Fire at ${BODY_NAMES[selected].toLowerCase()} · ${$('shot-power').value} N·s`:$('tab-objects').getAttribute('aria-selected')==='true'?`Throw ${PROP_NAMES[propKind].toLowerCase()} · ${$('object-speed').value} m/s`:`Push ${BODY_NAMES[selected].toLowerCase()} · ${$('force').value} N·s`;$('pause').textContent=paused?'Resume':'Pause';$('step').disabled=!paused;$('recover').disabled=!(state===3||state===4)&&ready;drawChart();
}
function drawChart(){
 const canvas=$('chart'),ctx=canvas.getContext('2d'),ratio=Math.min(devicePixelRatio,2),width=canvas.clientWidth,height=90;canvas.width=Math.round(width*ratio);canvas.height=height*ratio;ctx.scale(ratio,ratio);ctx.clearRect(0,0,width,height);
 const balanceMax=Math.max(.2,...history.map(x=>x.balance))*1.15,speedMax=Math.max(1,...history.map(x=>x.speed))*1.15;$('chart-scale').textContent=`Last 12s · scales 0–${balanceMax.toFixed(2)} m / 0–${speedMax.toFixed(2)} m/s`;
 ctx.strokeStyle='#52624b';ctx.lineWidth=1;for(let y of [10,45,80]){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(width,y);ctx.stroke();}
 for(let [key,color,min] of [['balance','#e6b467',.2],['speed','#91c8c0',1]]){let max=Math.max(min,...history.map(x=>x[key]))*1.15;ctx.strokeStyle=color;ctx.lineWidth=1.6;ctx.beginPath();history.forEach((row,i)=>{let x=width*(120-history.length+i)/119,y=80-row[key]/max*70;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();}
}
function selectJoint(index){selected=index;options.selected=index;if(!$('body').querySelector(`option[value="${index}"]`)){let option=document.createElement('option');option.value=index;option.textContent=BODY_NAMES[index];$('body').append(option);}$('body').value=index;$('gun-target').value=index;announce(`Selected ${BODY_NAMES[index]}.`);}
function download(content,type,name){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function validReplay(data){
 if(data?.version!==3||data?.engine!=='reflex-reactive-v3'||!Number.isInteger(data.ticks)||data.ticks<0||data.ticks>432000)throw Error('Unsupported replay. Use a Reflex v3 reactive replay of at most one hour. Older physics replays require the earlier release.');
 const validConfig=c=>c&&Number.isFinite(c.gain)&&c.gain>=.1&&c.gain<=2&&typeof c.active==='boolean'&&typeof c.recovery==='boolean';
 if(!validConfig(data.initial)||!Number.isInteger(data.initial.environment)||data.initial.environment<0||data.initial.environment>3)throw Error('Replay contains invalid initial settings.');
 if(!Array.isArray(data.inputs)||data.inputs.length>10000)throw Error('Replay input list is invalid.');
 let lastTick=-1;for(let e of data.inputs){if(!Number.isInteger(e.tick)||e.tick<lastTick||e.tick>data.ticks||e.tick<0)throw Error('Replay ticks must be ordered within its duration.');lastTick=e.tick;
  if(e.type==='impulse'){if(!Number.isInteger(e.body)||e.body<0||e.body>15||!Number.isFinite(e.magnitude)||e.magnitude<0||e.magnitude>160||!Array.isArray(e.direction)||e.direction.length!==3||!e.direction.every(Number.isFinite)||Math.hypot(...e.direction)<1e-5)throw Error('Invalid impulse in replay.');}
  else if(e.type==='config'){if(!validConfig(e))throw Error('Invalid controller settings in replay.');}
  else if(e.type==='spawn'){if(!Number.isInteger(e.kind)||e.kind<0||e.kind>5||!Array.isArray(e.position)||e.position.length!==3||!e.position.every(x=>Number.isFinite(x)&&Math.abs(x)<=6)||!Array.isArray(e.velocity)||e.velocity.length!==3||!e.velocity.every(Number.isFinite)||Math.hypot(...e.velocity)>20.001||!Number.isFinite(e.mass)||e.mass<.5||e.mass>20||!Number.isFinite(e.scale)||e.scale<.5||e.scale>1.8)throw Error('Invalid object in replay.');}
  else if(e.type==='shoot'){if(!Array.isArray(e.origin)||e.origin.length!==3||!e.origin.every(Number.isFinite)||Math.hypot(...e.origin)>20||!Array.isArray(e.direction)||e.direction.length!==3||!e.direction.every(Number.isFinite)||Math.hypot(...e.direction)<1e-5||!Number.isFinite(e.power)||e.power<5||e.power>95)throw Error('Invalid shot in replay.');}
  else if(e.type!=='recover'&&e.type!=='clear')throw Error('Unknown replay input.');
 }return data;
}
function loadReplay(data){
 validReplay(data);$('environment').value=data.initial.environment;$('gain').value=data.initial.gain;$('active').checked=data.initial.active;$('auto').checked=data.initial.recovery;reset();
 initial={...data.initial};applyConfig(initial);queue=data.inputs.map(e=>({...e}));replayEnd=data.ticks;replaying=replayEnd>0;paused=!replaying;drainQueue();log('Replay started.');$('gain-value').textContent=(+initial.gain).toFixed(2)+'×';
}
function choosePanel(name){for(let key of ['objects','character','gun']){const on=key===name;$(key+'-panel').hidden=!on;$('tab-'+key).setAttribute('aria-selected',on?'true':'false');$('tab-'+key).tabIndex=on?0:-1;}options.gun=name==='gun';$('scene').classList.toggle('shooting',options.gun);$('viewport-help').textContent=options.gun?'Click / tap to shoot · Drag / arrows to orbit · Scroll / + − to zoom':'Drag / arrows to orbit · Scroll / + − to zoom · Click a joint to select';$('scene').setAttribute('aria-label',options.gun?'Interactive character shooting viewport. Click or tap to shoot, F to fire at selected region. Drag or arrow keys to orbit, scroll or plus and minus to zoom.':'Interactive 3D humanoid. Click a joint to select. Drag or arrow keys to orbit, scroll or plus and minus to zoom.');if(ready)update();}
$('tab-objects').onclick=()=>choosePanel('objects');$('tab-character').onclick=()=>choosePanel('character');$('tab-gun').onclick=()=>choosePanel('gun');
for(let key of ['objects','character','gun'])$('tab-'+key).onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const keys=['character','objects','gun'],next=keys[(keys.indexOf(key)+(e.key==='ArrowRight'?1:2))%3];choosePanel(next);$('tab-'+next).focus();}};
$('object-palette').onclick=e=>{const b=e.target.closest('button[data-kind]');if(!b)return;propKind=+b.dataset.kind;$('object-mass').value=PROP_MASSES[propKind];for(let x of $('object-palette').children){x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',x===b?'true':'false');}updateObjectValues();};
function updateObjectValues(){$('object-mass-value').textContent=(+$('object-mass').value).toFixed(1)+' kg';$('object-size-value').textContent=(+$('object-size').value).toFixed(2)+'×';$('object-speed-value').textContent=$('object-speed').value+' m/s';if(ready)update();}
for(let id of ['object-mass','object-size','object-speed'])$(id).oninput=updateObjectValues;
function spawnObject(throwing=false){
 if(!ready)return;if(replaying)cancelReplay();if(innerWidth<=720)$('scene').scrollIntoView({block:'center',behavior:'instant'});
 const target=Array.from(frame.slice(selected*7,selected*7+3)),location=$('object-location').value;
 const offset={front:[0,0,1.8],left:[-1.8,0,0],right:[1.8,0,0],above:[0,2.1,0]}[location];
 const position=target.map((x,i)=>x+offset[i]);if(!throwing&&location!=='above')position[1]=.65;
 const speed=+$('object-speed').value,length=Math.hypot(...offset),velocity=throwing?offset.map(x=>-x/length*speed):[0,0,0];
 runInput({type:'spawn',kind:propKind,position,velocity,scale:+$('object-size').value,mass:+$('object-mass').value});update();
}
function fire(ray=null){
 if(!ready)return;if(replaying)cancelReplay();if(innerWidth<=720)$('scene').scrollIntoView({block:'center',behavior:'instant'});
 if(!ray){const target=Array.from(frame.slice(selected*7,selected*7+3)),origin=renderer.muzzle();const delta=target.map((x,i)=>x-origin[i]),length=Math.hypot(...delta);ray={origin,direction:delta.map(x=>x/length)};}
 runInput({type:'shoot',origin:ray.origin,direction:ray.direction,power:+$('shot-power').value});update();
}
$('shoot').onclick=()=>fire();$('shot-power').oninput=()=>{$('shot-power-value').textContent=$('shot-power').value+' N·s';if(ready)update();};
$('place-object').onclick=()=>spawnObject(false);$('throw-object').onclick=()=>spawnObject(true);$('clear-objects').onclick=()=>{if(!ready)return;if(replaying)cancelReplay();runInput({type:'clear'});update();};
$('mobile-push').onclick=()=>{$('scene').scrollIntoView({block:'center',behavior:'instant'});if(options.gun)fire();else if($('tab-objects').getAttribute('aria-selected')==='true')spawnObject(true);else push();};$('mobile-settings').onclick=()=>document.querySelector('.controls').scrollIntoView({block:'start',behavior:'instant'});
$('reset').onclick=reset;$('push').onclick=push;$('body').onchange=e=>selectJoint(+e.target.value);$('gun-target').onchange=e=>selectJoint(+e.target.value);
$('force').oninput=()=>{$('force-value').textContent=$('force').value+' N·s';if(ready)update();};
$('directions').onclick=e=>{let b=e.target.closest('button[data-dir]');if(!b)return;direction=b.dataset.dir;for(let x of $('directions').children){x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',x===b?'true':'false');}};
$('pause').onclick=()=>{paused=!paused;accumulator=0;update();};$('step').onclick=()=>{if(ready&&paused){step();update();}};
for(let id of ['gain','active','auto'])$(id).oninput=()=>{if(!ready)return;if(replaying)cancelReplay();$('gain-value').textContent=(+$('gain').value).toFixed(2)+'×';runInput({type:'config',...config()});update();};
$('environment').onchange=reset;$('recover').onclick=()=>{if(replaying)cancelReplay();runInput({type:'recover'});};
for(let [id,key] of [['show-com','com'],['show-support','support'],['show-joints','joints']])$(id).onchange=()=>options[key]=$(id).checked;
for(let button of document.querySelectorAll('[data-preset]'))button.onclick=()=>{if(!ready)return;reset();selectJoint(1);let magnitude={weak:12,medium:38,strong:90}[button.dataset.preset];$('force').value=magnitude;$('force').oninput();queue=[{tick:120,type:'impulse',body:1,direction:[0,0,-1],magnitude}];paused=false;log(`${button.textContent} scheduled at 1.00s.`);};
$('export').onclick=()=>{if(!ready)return;download(JSON.stringify({version:3,engine:'reflex-reactive-v3',fixedHz:120,initial,ticks:tick,inputs},null,2),'application/json','reflex-replay.json');log('Replay saved.');};
$('csv').onclick=()=>{if(!ready)return;const header='tick,state,time,com_x,com_y,com_z,balance_error,speed,kinetic_energy,foot_contacts,steps,last_impulse,pose_error';download(header+'\n'+samples.map(row=>row.map((n,i)=>i===1?STATES[n]:n).join(',')).join('\n'),'text/csv','reflex-telemetry.csv');log('Telemetry exported at 10 Hz.');};
$('import').onclick=()=>$('replay-file').click();$('replay-file').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>2_000_000)throw Error('Replay is too large. Limit files to 2 MB.');loadReplay(JSON.parse(await file.text()));}catch(error){log(error.message);announce(error.message);}e.target.value='';};
$('camera').onclick=()=>{renderer.yaw=.48;renderer.pitch=.30;renderer.distance=4.8;renderer.target=[frame[0],.87,frame[2]];};
let drag=null;$('scene').onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};$('scene').setPointerCapture(e.pointerId);};
$('scene').onpointermove=e=>{if(!drag||!renderer)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>4)drag.moved=true;renderer.yaw-=dx*.007;renderer.pitch=Math.max(.06,Math.min(1.25,renderer.pitch+dy*.006));drag.x=e.clientX;drag.y=e.clientY;};
$('scene').onpointerup=e=>{if(drag&&!drag.moved&&ready){let rect=$('scene').getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;let closest=38,index=-1;for(let i=0;i<16;i++){let p=renderer.project(Array.from(frame.slice(i*7,i*7+3)));if(!p)continue;let d=Math.hypot(x-p[0],y-p[1]);if(d<closest){closest=d;index=i;}}if(options.gun){if(index>=0)selectJoint(index);fire(renderer.ray(x,y));}else if(index>=0)selectJoint(index);}drag=null;};$('scene').onpointercancel=()=>drag=null;
$('scene').addEventListener('wheel',e=>{e.preventDefault();if(renderer)renderer.distance=Math.max(2.5,Math.min(10,renderer.distance+e.deltaY*.004));},{passive:false});
window.addEventListener('keydown',e=>{if(document.activeElement===$('scene')&&renderer){if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')renderer.yaw-=.1;if(e.key==='ArrowRight')renderer.yaw+=.1;if(e.key==='ArrowUp')renderer.pitch=Math.min(1.25,renderer.pitch+.08);if(e.key==='ArrowDown')renderer.pitch=Math.max(.06,renderer.pitch-.08);if(e.key==='+'||e.key==='=')renderer.distance=Math.max(2.5,renderer.distance-.2);if(e.key==='-')renderer.distance=Math.min(10,renderer.distance+.2);return;}}if(e.code==='KeyF'&&ready&&options.gun&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName)&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();fire();return;}if(['INPUT','SELECT','TEXTAREA','BUTTON'].includes(document.activeElement.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;if(e.code==='Space'){e.preventDefault();if(options.gun)fire();else push();}else if(e.code==='KeyR')reset();else if(e.code==='KeyP'&&ready){paused=!paused;update();}});
$('scene').addEventListener('webglcontextlost',e=>{e.preventDefault();paused=true;$('error').hidden=false;$('error').textContent='The WebGL context was lost. Reload the page to restore rendering.';});
function animate(now){
 let elapsed=Math.min((now-last)/1000,.1);last=now;if(elapsed>0)fps=fps*.95+.05/elapsed;
 if(ready){if(!paused&&!document.hidden){accumulator+=elapsed*+$('speed').value;let iterations=0;while(accumulator>=FIXED_DT&&iterations<24){step();accumulator-=FIXED_DT;iterations++;if(paused){accumulator=0;break;}}}
  if(impact)impact.age=(tick-impact.at)/120;options.impact=impact;options.gunAge=(tick-lastShotTick)/120;renderer.render(frame,stats,options);if(tick%12<3||paused)update();}
 requestAnimationFrame(animate);
}
document.addEventListener('visibilitychange',()=>{accumulator=0;last=performance.now();});
try{
 renderer=new Renderer($('scene'));const {default:createReflex}=await import('./wasm/reflex.mjs');wasm=await createReflex();ready=true;reset();for(let id of ['push','pause','mobile-push','place-object','throw-object','shoot'])$(id).disabled=false;
 // Small explicit API for browser integration tests and reproducible experiments.
 window.reflexLab={snapshot:()=>({tick,state:STATES[stats[0]],positions:Array.from(frame),props:Array.from(props),projectiles:Array.from(projectiles),injury:Array.from(injury),stats:Array.from(stats),inputs:structuredClone(inputs)}),reset,loadReplay,validateReplay:validReplay,advance:n=>{paused=true;for(let i=0;i<n;i++)step();update();},push,selectJoint,spawnObject,fire};
 requestAnimationFrame(animate);
}catch(error){$('error').hidden=false;$('error').textContent=error.message+' Serve the web directory over HTTP; see README.md for setup.';console.error(error);}
