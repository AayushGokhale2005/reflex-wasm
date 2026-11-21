import {arrangeWorkbench} from './layout.js';
import {validateModel} from './brain.js';
import {createBrainConsole} from './brain-console.js';
import {Renderer} from './renderer.js';
import {createRenderingConsole} from './rendering-console.js';
const $=id=>document.getElementById(id);
const workbench=arrangeWorkbench();
const STATES=['Balanced','Reacting','Stumbling','Falling','Down','Recovering'];
const DETAILS=['Center of mass inside foot support','Correcting the disturbance','Placing a corrective step','Posture control released','Waiting for recovery','Crouching, then extending'];
const BODY_NAMES=['Pelvis','Chest','Neck','Head','Left shoulder','Left elbow','Left hand','Right shoulder','Right elbow','Right hand','Left hip','Left knee','Left foot','Right hip','Right knee','Right foot'];
const DIRECTIONS={front:[0,0,-1],back:[0,0,1],left:[1,0,0],right:[-1,0,0],up:[0,1,0]};
const FIXED_DT=1/120;
let brainUI,renderUI;
let wasm,renderer,frame,stats,props,projectiles,injury,tick=0,paused=false,accumulator=0,last=performance.now(),fps=60,direction='front',selected=1;
let inspection=null,held=null,challengeTrial=null,seeking=false,automatedInput=false;
let inputs=[],samples=[],history=[],initial,queue=[],replaying=false,replayEnd=0,impact=null,previousState=-1,ready=false,lastShotTick=-1000,previousHits=0;
const options={scene:0,selected:1,com:true,support:true,joints:false,impact:null,props:new Float32Array(),projectiles:new Float32Array(),injury:new Float32Array(16),gun:false,gunAge:10};
const PROP_NAMES=['Rubber ball','Steel ball','Wood crate','Barrel','Traffic cone','Foam block'];const PROP_MASSES=[1.5,8,4,6,1,1.2];let propKind=0;
function config(){return {neural:brainUI?.enabled??false,autonomy:$('brain-autonomy').value,personality:+$('personality').value,gravity:+$('gravity').value,protective:$('protective').checked,persistent:$('persistent').checked,population:+$('population').value,gain:+$('gain').value,active:$('active').checked,recovery:$('auto').checked};}
function applyConfig(c){wasm._reflex_config(c.gain,c.active?1:0,c.recovery?1:0);wasm._reflex_lab(c.personality??0,c.gravity??9.81,c.protective===false?0:1,c.persistent?1:0);wasm._reflex_population(c.population??1);brainUI?.setEnabled(c.neural??false);if(c.autonomy)$('brain-autonomy').value=c.autonomy;}
function setLabFields(c){for(let id of ['personality','gravity','population'])$(id).value=c[id]??({personality:0,gravity:9.81,population:1}[id]);$('protective').checked=c.protective!==false;$('persistent').checked=!!c.persistent;instrumentValues();}
function instrumentValues(){$('gravity-value').textContent=(+$('gravity').value).toFixed(2)+' m/s²';$('gravity-dial').style.setProperty('--dial-angle',(-120+(+$('gravity').value-1)/19*240)+'deg');$('gravity-dial').setAttribute('aria-valuenow',$('gravity').value);$('gravity-dial').setAttribute('aria-valuetext',(+ $('gravity').value).toFixed(2)+' meters per second squared');$('grab-height-value').textContent=(+$('grab-height').value).toFixed(2)+' m';}
function log(message){const li=document.createElement('li'),time=document.createElement('time');time.textContent=(tick/120).toFixed(2)+'s';li.append(time,document.createTextNode(message));$('events').prepend(li);while($('events').children.length>30)$('events').lastChild.remove();}
function announce(message){$('announcement').textContent=message;}
function read(){const fi=wasm._reflex_fixtures()/4;options.fixtures=wasm.HEAPF32.subarray(fi,fi+wasm._reflex_fixture_count()*5);const ci=wasm._reflex_car()/4;options.car=wasm.HEAPF32.subarray(ci,ci+16);const fp=wasm._reflex_frame()/4;frame=wasm.HEAPF32.subarray(fp,fp+112);const ptr=wasm._reflex_stats()/4;stats=wasm.HEAPF32.subarray(ptr,ptr+32);const pp=wasm._reflex_props()/4;props=wasm.HEAPF32.subarray(pp,pp+wasm._reflex_prop_count()*12);options.props=props;const bp=wasm._reflex_projectiles()/4;projectiles=wasm.HEAPF32.subarray(bp,bp+wasm._reflex_projectile_count()*12);options.projectiles=projectiles;const hp=wasm._reflex_injury()/4;injury=wasm.HEAPF32.subarray(hp,hp+16);options.injury=injury;const op=wasm._reflex_others()/4;options.others=wasm.HEAPF32.subarray(op,op+(wasm._reflex_population_count()-1)*112);options.time=stats[1];}
function reset(){
 if(!ready)return;inspection=null;held=null;challengeTrial=null;$('scrub').disabled=true;$('leave-inspection').disabled=true;$('scrub-time').textContent='No recording selected';$('scrub').max=0;$('scrub').value=0;$('inspect-values').textContent='Capture a run, then scrub its physics ticks. The balance, contacts, injury, and impact instruments show the selected moment.';tick=0;accumulator=0;inputs=[];samples=[];history=[];queue=[];replaying=false;impact=null;previousState=-1;lastShotTick=-1000;previousHits=0;
 options.scene=+$('environment').value;initial={environment:options.scene,...config(),brain:brainUI?.model??null};wasm._reflex_reset(options.scene);applyConfig(initial);brainUI?.reset();if(initial.neural)wasm._reflex_goal(0,0);else wasm._reflex_goal_clear();read();$('events').replaceChildren();log('Experiment reset.');update();
}
function runInput(event,record=true){
 if(inspection&&!seeking&&!automatedInput){inspection=null;$('scrub').disabled=true;$('leave-inspection').disabled=true;}
 if(replaying&&!seeking&&!automatedInput)cancelReplay();
 if(record)inputs.push({...event,tick});
 if(event.type==='impulse'){
  const p=Array.from(frame.slice(event.body*7,event.body*7+3));wasm._reflex_impulse(event.body,...event.direction,event.magnitude);
  impact={point:p,direction:event.direction,at:tick,age:0};log(`${BODY_NAMES[event.body]} · ${event.magnitude} N·s`);announce(`Applied ${event.magnitude} newton seconds to ${BODY_NAMES[event.body]}.`);
 }else if(event.type==='config'){applyConfig(event);setLabFields(event);$('gain').value=event.gain;$('active').checked=event.active;$('auto').checked=event.recovery;$('gain-value').textContent=event.gain.toFixed(2)+'×';log('Controller settings changed.');}
 else if(event.type==='spawn'){const id=wasm._reflex_spawn(event.kind,...event.position,...event.velocity,event.scale,event.mass);log(id<0?'Object capacity reached.':`${PROP_NAMES[event.kind]} · ${event.mass} kg added.`);if(id<0)announce('The bench holds at most 24 objects. Clear objects to add more.');}
 else if(event.type==='shoot'){const ok=wasm._reflex_shoot(...event.origin,...event.direction,event.power);if(ok){lastShotTick=tick;log(`Shot fired · ${event.power} N·s`);}else log('Projectile limit reached.');}
 else if(event.type==='clear'){wasm._reflex_clear_props();log('Objects cleared.');}
 else if(event.type==='grab'){wasm._reflex_grab(event.body,...event.target);}
 else if(event.type==='release'){wasm._reflex_release();held=null;}
 else if(event.type==='brain'){brainUI.install(event.model);log('Neural model installed.');}
 else if(event.type==='goal'){wasm._reflex_goal(...event.target);log(`Goal assigned · ${event.target.map(n=>n.toFixed(1)).join(', ')} m`);}
 else if(event.type==='heal'){wasm._reflex_heal();log('All injuries healed.');}
 else if(event.type==='recover'){wasm._reflex_recover();log('Manual recovery requested.');}
 else if(event.type==='fixture'){const i=wasm._reflex_add_fixture(event.kind,...event.position,event.scale);log(i<0?'Structure limit reached.':'Structure added.');}
 else if(event.type==='vehicle'){wasm._reflex_vehicle(event.enabled?1:0,...event.position,event.yaw);log(event.enabled?'Sedan placed.':'Sedan removed.');}
 else if(event.type==='drive'){wasm._reflex_drive(event.throttle,event.steering,event.brake);}
 else if(event.type==='transform'){if(event.target==='fixture')wasm._reflex_edit_fixture(event.index,...event.position,event.scale);else if(event.target==='prop')wasm._reflex_edit_prop(event.index,...event.position);else if(event.target==='car')wasm._reflex_vehicle(1,...event.position,options.car[4]);else wasm._reflex_move_subject(...event.position);}
 else if(event.type==='delete'){if(event.target==='fixture')wasm._reflex_remove_fixture(event.index);else if(event.target==='prop')wasm._reflex_remove_prop(event.index);else if(event.target==='car')wasm._reflex_vehicle(0,0,.72,0,0);log('Object removed.');}
 read();
}
function push(){if(!ready)return;if(replaying)cancelReplay();runInput({type:'impulse',body:selected,direction:DIRECTIONS[direction],magnitude:+$('force').value});update();}
function cancelReplay(){replaying=false;queue=[];log('Replay stopped by a new input.');}
function drainQueue(){automatedInput=true;try{while(queue.length&&queue[0].tick<=tick)runInput(queue.shift(),true);}finally{automatedInput=false;}}
function step(){
 if(brainUI?.enabled&&!replaying&&!inspection&&!seeking&&brainUI.autonomy==='roam'&&tick%480===0){const phase=tick/480;runInput({type:'goal',target:[Math.sin(phase*2.399)*1.5,Math.cos(phase*2.399)*1.5]});}
 drainQueue();
 wasm._reflex_step();tick++;read();
 if(challengeTrial){challengeTrial.score+=Math.max(0,1-stats[5]*2)*(stats[0]<3?1:.15);if(tick>=1440){paused=true;const score=Math.round(challengeTrial.score/1440*100);$('challenge-stamp').textContent=score>=70?'TRIAL PASSED':'TRY AGAIN';$('challenge-result').textContent=`Score ${score}/100 · seed ${challengeTrial.seed} · ${Math.round(stats[9])} steps · ${Math.round(stats[23])} get-up attempts`;log(`Trial finished · ${score}/100`);challengeTrial=null;}}
 if(tick%12===0){const row=[tick,...stats.slice(0,12)];samples.push(row);if(samples.length>36000)samples.shift();history.push({balance:stats[5],speed:stats[6]});if(history.length>120)history.shift();}
 if(replaying&&tick>=replayEnd){drainQueue();replaying=false;paused=true;log('Replay complete.');announce('Replay complete.');}
}
function update(){
 if(!ready)return;workbench.sync({frame,props,fixtures:options.fixtures,car:options.car,state:STATES[Math.round(stats[0])]});options.selection=workbench.selection;if(inspection&&!seeking){$('scrub').value=tick;$('scrub-time').textContent=(tick/120).toFixed(2)+' / '+(inspection.ticks/120).toFixed(2)+' s';}const state=Math.round(stats[0]);$('state').textContent=STATES[state];$('state-detail').textContent=state===5?`Finding support · ${Math.round(stats[19]*100)}% upright`:state===4?(!$('active').checked?'Posture control is disabled':$('auto').checked?'Preparing another get-up attempt':'Waiting for manual recovery'):state===1&&stats[18]>.05?'Bracing the injured joint':DETAILS[state];
 if(state!==previousState){log(STATES[state]);announce(`Character is ${STATES[state].toLowerCase()}.`);previousState=state;}
 if(stats[21]>previousHits){log(`Projectile hit · ${BODY_NAMES[Math.round(stats[22])]||'character'}`);previousHits=stats[21];}
 $('force-gauge').textContent=stats[10].toFixed(0)+' N·s';$('force-needle').style.transform=`rotate(${Math.min(160,stats[10])/160*150}deg)`;
 $('last-hit').textContent=stats[22]>=0?BODY_NAMES[Math.round(stats[22])]:stats[22]===-2?'Object':stats[20]?'Miss':'No hits';$('hit-count').textContent=`${stats[21]} / ${stats[20]}`;$('injury-level').textContent=stats[18]<.05?'None':`${Math.round(stats[18]*100)}%`;$('recovery-attempts').textContent=stats[23];
 $('balance').textContent=stats[5].toFixed(3);$('velocity').textContent=stats[6].toFixed(2);$('contact').textContent=stats[8]===2?'Both feet':stats[8]===1?(stats[15]?'Left foot':'Right foot'):'No contact';$('steps').textContent=Math.round(stats[9]);
 const seconds=tick/120;$('clock').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+(seconds%60).toFixed(2).padStart(5,'0');$('fps').textContent=Math.round(fps)+' fps';
 $('object-count').textContent=`${wasm._reflex_prop_count()} / 24`;$('place-object').disabled=$('throw-object').disabled=wasm._reflex_prop_count()>=24;$('clear-objects').disabled=wasm._reflex_prop_count()===0;
 $('mobile-push').textContent=options.gun?`Fire at ${BODY_NAMES[selected].toLowerCase()} · ${$('shot-power').value} N·s`:$('tab-objects').getAttribute('aria-selected')==='true'?`Throw ${PROP_NAMES[propKind].toLowerCase()} · ${$('object-speed').value} m/s`:`Push ${BODY_NAMES[selected].toLowerCase()} · ${$('force').value} N·s`;$('pause').textContent=paused?'Resume':'Pause';$('step').disabled=!paused;$('recover').disabled=brainUI?.enabled||!(state===3||state===4)&&ready;drawChart();brainUI?.update();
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
 if(![5,6].includes(data?.version)||!['reflex-brain-v5','reflex-editor-v6'].includes(data?.engine)||!Number.isInteger(data.ticks)||data.ticks<0||data.ticks>432000)throw Error('Unsupported replay. Use a Reflex v5 neural lab replay of at most one hour. Older physics replays require the earlier release.');
 const validConfig=c=>c&&(c.neural===undefined||typeof c.neural==='boolean')&&(!c.autonomy||['stay','goal','roam'].includes(c.autonomy))&&Number.isFinite(c.gain)&&c.gain>=.1&&c.gain<=2&&typeof c.active==='boolean'&&typeof c.recovery==='boolean'&&Number.isInteger(c.personality)&&c.personality>=0&&c.personality<=3&&Number.isFinite(c.gravity)&&c.gravity>=1&&c.gravity<=20&&typeof c.protective==='boolean'&&typeof c.persistent==='boolean'&&Number.isInteger(c.population)&&c.population>=1&&c.population<=4;
 if(!validConfig(data.initial)||!Number.isInteger(data.initial.environment)||data.initial.environment<0||data.initial.environment>8)throw Error('Replay contains invalid initial settings.');
 if(data.initial.brain)validateModel(data.initial.brain);if(data.initial.neural&&!data.initial.brain)throw Error('Neural replay is missing its model.');
 if(!Array.isArray(data.inputs)||data.inputs.length>10000)throw Error('Replay input list is invalid.');
 let hasBrain=!!data.initial.brain;let lastTick=-1;for(let e of data.inputs){if(!Number.isInteger(e.tick)||e.tick<lastTick||e.tick>data.ticks||e.tick<0)throw Error('Replay ticks must be ordered within its duration.');lastTick=e.tick;
  if(e.type==='impulse'){if(!Number.isInteger(e.body)||e.body<0||e.body>15||!Number.isFinite(e.magnitude)||e.magnitude<0||e.magnitude>160||!Array.isArray(e.direction)||e.direction.length!==3||!e.direction.every(Number.isFinite)||Math.hypot(...e.direction)<1e-5)throw Error('Invalid impulse in replay.');}
  else if(e.type==='config'){if(e.neural&&!hasBrain)throw Error('Neural configuration is missing its model.');if(!validConfig(e))throw Error('Invalid controller settings in replay.');}
  else if(e.type==='spawn'){if(!Number.isInteger(e.kind)||e.kind<0||e.kind>5||!Array.isArray(e.position)||e.position.length!==3||!e.position.every(x=>Number.isFinite(x)&&Math.abs(x)<=6)||!Array.isArray(e.velocity)||e.velocity.length!==3||!e.velocity.every(Number.isFinite)||Math.hypot(...e.velocity)>20.001||!Number.isFinite(e.mass)||e.mass<.5||e.mass>20||!Number.isFinite(e.scale)||e.scale<.5||e.scale>1.8)throw Error('Invalid object in replay.');}
  else if(e.type==='shoot'){if(!Array.isArray(e.origin)||e.origin.length!==3||!e.origin.every(Number.isFinite)||Math.hypot(...e.origin)>80||!Array.isArray(e.direction)||e.direction.length!==3||!e.direction.every(Number.isFinite)||Math.hypot(...e.direction)<1e-5||!Number.isFinite(e.power)||e.power<5||e.power>95)throw Error('Invalid shot in replay.');}
  else if(e.type==='brain'){validateModel(e.model);hasBrain=true;}
  else if(e.type==='goal'){if(!Array.isArray(e.target)||e.target.length!==2||!e.target.every(x=>Number.isFinite(x)&&Math.abs(x)<=3))throw Error('Invalid neural goal.');}
  else if(e.type==='grab'){if(!Number.isInteger(e.body)||e.body<0||e.body>15||!Array.isArray(e.target)||e.target.length!==3||!e.target.every(Number.isFinite)||Math.hypot(...e.target)>10)throw Error('Invalid grab target.');}
  else if(e.type==='fixture'){if(!Number.isInteger(e.kind)||e.kind<0||e.kind>5||!Array.isArray(e.position)||e.position.length!==3||!e.position.every(x=>Number.isFinite(x)&&Math.abs(x)<=10)||!Number.isFinite(e.scale)||e.scale<.5||e.scale>2)throw Error('Invalid structure in replay.');}
  else if(e.type==='vehicle'){if(typeof e.enabled!=='boolean'||!Array.isArray(e.position)||e.position.length!==3||!e.position.every(x=>Number.isFinite(x)&&Math.abs(x)<=10)||!Number.isFinite(e.yaw))throw Error('Invalid vehicle in replay.');}
  else if(e.type==='drive'){if(![e.throttle,e.steering,e.brake].every(Number.isFinite)||Math.abs(e.throttle)>1||Math.abs(e.steering)>1||e.brake<0||e.brake>1)throw Error('Invalid driving input.');}
  else if(e.type==='transform'){if(!['fixture','prop','car','subject'].includes(e.target)||!Number.isInteger(e.index)||e.index<0||e.index>=32||!Array.isArray(e.position)||e.position.length!==3||!e.position.every(x=>Number.isFinite(x)&&Math.abs(x)<=10)||!Number.isFinite(e.scale)||e.scale<.5||e.scale>2)throw Error('Invalid transform in replay.');}
  else if(e.type==='delete'){if(!['fixture','prop','car'].includes(e.target)||!Number.isInteger(e.index)||e.index<0||e.index>=32)throw Error('Invalid deletion in replay.');}
  else if(!['recover','clear','heal','release'].includes(e.type))throw Error('Unknown replay input.');
 }return data;
}
function loadReplay(data){
 validReplay(data);if(data.initial.brain)brainUI.install(data.initial.brain);brainUI.setEnabled(data.initial.neural??false);setLabFields(data.initial);$('environment').value=data.initial.environment;$('gain').value=data.initial.gain;$('active').checked=data.initial.active;$('auto').checked=data.initial.recovery;reset();
 initial={...data.initial};applyConfig(initial);queue=data.inputs.map(e=>({...e}));replayEnd=data.ticks;replaying=replayEnd>0;paused=!replaying;drainQueue();log('Replay started.');$('gain-value').textContent=(+initial.gain).toFixed(2)+'×';
}
function choosePanel(name){workbench.choose('experiments');for(let key of ['objects','character','gun']){const on=key===name;$(key+'-panel').hidden=!on;$('tab-'+key).setAttribute('aria-selected',on?'true':'false');$('tab-'+key).tabIndex=on?0:-1;}options.gun=name==='gun';$('scene').classList.toggle('shooting',options.gun);$('viewport-help').textContent=options.gun?'Click / tap to shoot · Drag / arrows to orbit · Scroll / + − to zoom':'Drag / arrows to orbit · Scroll / + − to zoom · Click a joint to select';$('scene').setAttribute('aria-label',options.gun?'Interactive character shooting viewport. Click or tap to shoot, F to fire at selected region. Drag or arrow keys to orbit, scroll or plus and minus to zoom.':'Interactive 3D humanoid. Click a joint to select. Drag or arrow keys to orbit, scroll or plus and minus to zoom.');if(ready)update();}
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
for(let id of ['gain','active','auto','personality','gravity','protective','persistent','population'])$(id).oninput=()=>{if(!ready)return;if(replaying)cancelReplay();$('gain-value').textContent=(+$('gain').value).toFixed(2)+'×';instrumentValues();runInput({type:'config',...config()});update();};
$('environment').onchange=reset;$('recover').onclick=()=>{if(replaying)cancelReplay();runInput({type:'recover'});};
for(let [id,key] of [['show-com','com'],['show-support','support'],['show-joints','joints']])$(id).onchange=()=>options[key]=$(id).checked;
for(let button of document.querySelectorAll('[data-preset]'))button.onclick=()=>{if(!ready)return;reset();selectJoint(1);let magnitude={weak:12,medium:38,strong:90}[button.dataset.preset];$('force').value=magnitude;$('force').oninput();queue=[{tick:120,type:'impulse',body:1,direction:[0,0,-1],magnitude}];paused=false;log(`${button.textContent} scheduled at 1.00s.`);};
$('export').onclick=()=>{if(!ready)return;download(JSON.stringify({version:6,engine:'reflex-editor-v6',fixedHz:120,initial,ticks:tick,inputs},null,2),'application/json','reflex-replay.json');log('Replay saved.');};
$('csv').onclick=()=>{if(!ready)return;const header='tick,state,time,com_x,com_y,com_z,balance_error,speed,kinetic_energy,foot_contacts,steps,last_impulse,pose_error';download(header+'\n'+samples.map(row=>row.map((n,i)=>i===1?STATES[n]:n).join(',')).join('\n'),'text/csv','reflex-telemetry.csv');log('Telemetry exported at 10 Hz.');};
$('import').onclick=()=>$('replay-file').click();$('replay-file').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>2_000_000)throw Error('Replay is too large. Limit files to 2 MB.');loadReplay(JSON.parse(await file.text()));}catch(error){log(error.message);announce(error.message);}e.target.value='';};
$('camera').onclick=()=>{renderer.yaw=.48;renderer.pitch=.30;renderer.distance=5.5;renderer.target=[frame[0],frame[1],frame[2]];};
function closestJoint(x,y){let closest=38,index=-1;for(let i=0;i<16;i++){let p=renderer.project(Array.from(frame.slice(i*7,i*7+3)));if(!p)continue;let d=Math.hypot(x-p[0],y-p[1]);if(d<closest){closest=d;index=i;}}return index;}
function moveHeld(x,y){if(!held)return;let ray=renderer.ray(x,y);let t=Math.abs(ray.direction[1])>.03?(+$('grab-height').value-ray.origin[1])/ray.direction[1]:held.depth;if(t<0||t>15)t=held.depth;held.target=ray.origin.map((v,i)=>Math.max(i===1?.05:-3.4,Math.min(i===1?4:3.4,v+ray.direction[i]*t)));held.target[1]=+$('grab-height').value;runInput({type:'grab',body:held.body,target:held.target});}
let drag=null,transformDrag=null;$('scene').onpointerdown=e=>{if(!ready)return;const r=$('scene').getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(options.move&&workbench.selection){const row=workbench.selection,p=row.position;for(let axis=0;axis<3;axis++){const end=p.map((v,i)=>v+(i===axis?1.1:0)),q=renderer.project(end);if(q&&Math.hypot(x-q[0],y-q[1])<16){const start=renderer.project(p),dir=[q[0]-start[0],q[1]-start[1]];transformDrag={axis,row:structuredClone(row),start:[x,y],dir};$('scene').setPointerCapture(e.pointerId);return;}}}drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};if($('grab-mode').checked&&!options.gun){const body=closestJoint(x,y);if(body>=0){selectJoint(body);held={body,target:Array.from(frame.slice(body*7,body*7+3)),depth:renderer.distance};$('grab-height').value=held.target[1];instrumentValues();runInput({type:'grab',body,target:held.target});announce(`Holding ${BODY_NAMES[body]}.`);}}$('scene').setPointerCapture(e.pointerId);};
$('scene').onpointermove=e=>{if(transformDrag){const r=$('scene').getBoundingClientRect(),d=transformDrag,delta=[e.clientX-r.left-d.start[0],e.clientY-r.top-d.start[1]],amount=(delta[0]*d.dir[0]+delta[1]*d.dir[1])/(d.dir[0]**2+d.dir[1]**2)*1.1,position=[...d.row.position];position[d.axis]=Math.max(d.axis===1?0:-10,Math.min(10,position[d.axis]+amount));runInput({type:'transform',target:d.row.type,index:d.row.index??0,position,scale:d.row.scale});update();return;}if(!drag||!renderer)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>4)drag.moved=true;if(held){const r=$('scene').getBoundingClientRect();moveHeld(e.clientX-r.left,e.clientY-r.top);}else if(!$('grab-mode').checked||options.gun){renderer.yaw-=dx*.007;renderer.pitch=Math.max(.06,Math.min(1.25,renderer.pitch+dy*.006));}drag.x=e.clientX;drag.y=e.clientY;};
$('scene').onpointerup=e=>{if(transformDrag){transformDrag=null;return;}if(drag&&!drag.moved&&ready&&!$('grab-mode').checked){let rect=$('scene').getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top,index=closestJoint(x,y);if(options.gun){if(index>=0)selectJoint(index);fire(renderer.ray(x,y));}else if(index>=0){selectJoint(index);workbench.select('subject');}else pickObject(x,y);}if(held)runInput({type:'release'});drag=null;};$('scene').onpointercancel=()=>{transformDrag=null;if(held)runInput({type:'release'});drag=null;};
$('scene').addEventListener('wheel',e=>{e.preventDefault();if(renderer)renderer.distance=Math.max(2.5,Math.min(35,renderer.distance+e.deltaY*.009));},{passive:false});
window.addEventListener('keydown',e=>{if(held&&['Escape','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();if(e.key==='Escape')runInput({type:'release'});else{held.target[e.key.includes('Left')||e.key.includes('Right')?0:2]+=(e.key==='ArrowLeft'||e.key==='ArrowUp'?-.08:.08);runInput({type:'grab',body:held.body,target:held.target});}return;}if(document.activeElement===$('scene')&&renderer){if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')renderer.yaw-=.1;if(e.key==='ArrowRight')renderer.yaw+=.1;if(e.key==='ArrowUp')renderer.pitch=Math.min(1.25,renderer.pitch+.08);if(e.key==='ArrowDown')renderer.pitch=Math.max(.06,renderer.pitch-.08);if(e.key==='+'||e.key==='=')renderer.distance=Math.max(2.5,renderer.distance-.2);if(e.key==='-')renderer.distance=Math.min(10,renderer.distance+.2);return;}}if(e.code==='KeyF'&&ready&&options.gun&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName)&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();fire();return;}if(['INPUT','SELECT','TEXTAREA','BUTTON'].includes(document.activeElement.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;if(e.code==='Space'){e.preventDefault();if(options.gun)fire();else push();}else if(e.code==='KeyR')reset();else if(e.code==='KeyP'&&ready){paused=!paused;update();}});
$('scene').addEventListener('webglcontextlost',e=>{e.preventDefault();paused=true;$('error').hidden=false;$('error').textContent='The WebGL context was lost. Reload the page to restore rendering.';});
function captureRecording(){return {version:6,engine:'reflex-editor-v6',fixedHz:120,initial:structuredClone(initial),ticks:tick,inputs:structuredClone(inputs)};}
function seekRecording(at){if(!inspection)return;seeking=true;lastShotTick=-1000;previousHits=0;previousState=-1;impact=null;held=null;const data=inspection;wasm._reflex_reset(data.initial.environment);if(data.initial.brain)brainUI.install(data.initial.brain);applyConfig(data.initial);if(data.initial.neural)wasm._reflex_goal(0,0);else wasm._reflex_goal_clear();setLabFields(data.initial);tick=0;inputs=[];samples=[];history=[];queue=data.inputs.map(e=>({...e}));replaying=false;challengeTrial=null;while(tick<at)step();drainQueue();paused=true;replayEnd=data.ticks;replaying=at<data.ticks;read();options.scene=data.initial.environment;update();seeking=false;$('scrub-time').textContent=(tick/120).toFixed(2)+' / '+(data.ticks/120).toFixed(2)+' s';$('inspect-values').textContent=`${STATES[stats[0]]} · impact ${stats[10].toFixed(0)} N·s · injury ${Math.round(stats[18]*100)}% · contacts ${Math.round(stats[8])} · balance ${stats[5].toFixed(3)} m`;}
$('capture-replay').onclick=()=>{if(!ready)return;inspection=captureRecording();paused=true;$('scrub').max=inspection.ticks;$('scrub').value=tick;$('scrub').disabled=false;$('leave-inspection').disabled=false;seekRecording(tick);};
$('scrub').oninput=()=>seekRecording(+$('scrub').value);
$('leave-inspection').onclick=()=>{if(!inspection)return;seekRecording(inspection.ticks);inspection=null;replaying=false;$('scrub').disabled=true;$('leave-inspection').disabled=true;log('Returned to the end of the recorded run.');};
$('heal').onclick=()=>{if(ready){runInput({type:'heal'});update();}};
$('hold-selected').onclick=()=>{if(!ready)return;held={body:selected,target:Array.from(frame.slice(selected*7,selected*7+3)),depth:renderer.distance};$('grab-height').value=held.target[1];instrumentValues();runInput({type:'grab',body:selected,target:held.target});$('grab-mode').checked=true;$('scene').focus();announce(`Holding ${BODY_NAMES[selected]}. Use arrows to move or Escape to release.`);};
$('release').onclick=()=>{if(ready)runInput({type:'release'});};$('grab-mode').onchange=()=>{if(!$('grab-mode').checked&&ready)runInput({type:'release'});$('scene').classList.toggle('grabbing-enabled',$('grab-mode').checked);};
$('grab-height').oninput=()=>{instrumentValues();if(held){held.target[1]=+$('grab-height').value;runInput({type:'grab',body:held.body,target:held.target});}};
$('start-challenge').onclick=()=>{if(!ready)return;const kind=$('challenge').value,seed=Math.max(1,Math.min(2147483647,Math.floor(+$('seed').value)||42));$('seed').value=seed;let rng=seed>>>0;const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};$('environment').value=kind==='platform'?6:0;$('population').value=kind==='chain'?4:1;reset();challengeTrial={seed,score:0};queue=[{tick:120,type:'impulse',body:1,direction:kind==='chain'?[0,0,-1]:[random()-.5,0,-1],magnitude:kind==='platform'?90:kind==='chain'?120:35+Math.floor(random()*45)},{tick:600,type:'impulse',body:1,direction:[random()-.5,0,-1],magnitude:20+Math.floor(random()*25)}];$('challenge-stamp').textContent='TRIAL IN PROGRESS';$('challenge-result').textContent=`Running 12 seconds · seed ${seed}`;paused=false;};
let turningDial=false;
function turnDial(e){const r=$('gravity-dial').getBoundingClientRect(),angle=Math.max(-120,Math.min(120,Math.atan2(e.clientX-r.left-r.width/2,-(e.clientY-r.top-r.height/2))*180/Math.PI));$('gravity').value=(1+(angle+120)/240*19).toFixed(2);$('gravity').oninput();}
$('gravity-dial').onpointerdown=e=>{if(!ready)return;e.preventDefault();turningDial=true;$('gravity-dial').setPointerCapture(e.pointerId);turnDial(e);};$('gravity-dial').onpointermove=e=>{if(turningDial)turnDial(e);};$('gravity-dial').onpointerup=$('gravity-dial').onpointercancel=()=>turningDial=false;
$('gravity-dial').onkeydown=e=>{if(!ready||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();$('gravity').value=e.key==='Home'?1:e.key==='End'?20:Math.max(1,Math.min(20,+$('gravity').value+(['ArrowRight','ArrowUp'].includes(e.key)?.1:-.1)));$('gravity').oninput();};

function pickObject(x,y){
 const ray=renderer.ray(x,y);let best=Infinity,key=null;
 const test=(center,half,id)=>{let near=0,far=100;for(let a=0;a<3;a++){if(Math.abs(ray.direction[a])<1e-6){if(Math.abs(ray.origin[a]-center[a])>half[a])return;continue;}let t1=(center[a]-half[a]-ray.origin[a])/ray.direction[a],t2=(center[a]+half[a]-ray.origin[a])/ray.direction[a];near=Math.max(near,Math.min(t1,t2));far=Math.min(far,Math.max(t1,t2));if(near>far)return;}if(near<best){best=near;key=id;}};
 const dimensions=[[1,.72,1.6],[1,.6,1.6],[1.3,.6,1.1],[1.2,.45,.23],[1,.45,.55],[1.8,1.1,.16]];
 for(let i=0;i<options.fixtures.length;i+=5){let h=dimensions[options.fixtures[i]].map(n=>n*options.fixtures[i+4]),p=Array.from(options.fixtures.slice(i+1,i+4));p[1]+=h[1];test(p,h,'fixture-'+i/5);}
 if(options.car[0])test([options.car[1],options.car[2],options.car[3]],[1,1,2.2],'car');
 for(let i=0;i<props.length;i+=12)test(Array.from(props.slice(i+1,i+4)),Array.from(props.slice(i+4,i+7)),'prop-'+i/12);
 if(key)workbench.select(key);
}
let placementCount=0,driving=false;const driveKeys=new Set();
function sendDrive(){if(!ready)return;runInput({type:'drive',throttle:(driveKeys.has('KeyW')?1:0)-(driveKeys.has('KeyS')?1:0),steering:(driveKeys.has('KeyA')?1:0)-(driveKeys.has('KeyD')?1:0),brake:driveKeys.has('Space')?1:0});}
workbench.connect((action,data)=>{
 if(action==='selection'){options.selection=data;return;}if(!ready)return;
 if(action==='add'){
  const x=((placementCount%3)-1)*2.6,z=-4-Math.floor(placementCount/3)%2*3;placementCount++;
  if(data.category==='structures'){runInput({type:'fixture',kind:data.kind,position:[x,0,z],scale:1});update();workbench.select('fixture-'+(options.fixtures.length/5-1));}
  else if(data.category==='vehicles'){runInput({type:'vehicle',enabled:true,position:[0,.72,6],yaw:Math.PI});update();workbench.select('car');}
  else{runInput({type:'spawn',kind:data.kind,position:[1.5,1,1.5],velocity:[0,0,0],scale:1,mass:PROP_MASSES[data.kind]});update();workbench.select('prop-'+(props.length/12-1));}
 }else if(action==='test-fixture'){const heights=[1.44,1.0,1.2,.9,.9,2.2];runInput({type:'transform',target:'subject',index:0,position:[data.position[0],Math.min(5,data.position[1]+heights[data.kind]*data.scale+.7),data.position[2]+(data.kind===0?1.1*data.scale:0)],scale:1});paused=false;log('Drop test started on selected structure.');}
 else if(action==='transform'){runInput({type:'transform',target:data.type,index:data.index??0,position:data.position,scale:data.scale});update();}
 else if(action==='delete'){runInput({type:'delete',target:data.type,index:data.index??0});update();workbench.select('subject');}
 else if(action==='focus'){renderer.target=[...data.position];if(data.type==='fixture')renderer.target[1]+=.6;if(data.type==='subject')renderer.target[1]+=1;renderer.distance=data.type==='car'?7:data.type==='fixture'?7:4.8;}
 else if(action==='frame-all'){renderer.target=[0,.75,2];renderer.distance=16.8;renderer.pitch=.62;renderer.yaw=.42;}
 else if(action==='grid')options.grid=data;
 else if(action==='drive'){runInput({type:'drive',...data});paused=false;}
 else if(action==='drive-mode'){driving=data;driveKeys.clear();sendDrive();if(data){paused=false;$('scene').focus();}}
 else if(action==='impact'){
  if(!options.car[0])return;driveKeys.clear();runInput({type:'vehicle',enabled:true,position:[frame[0],.72,Math.min(9,frame[2]+6)],yaw:Math.PI});runInput({type:'drive',throttle:.8,steering:0,brake:0});queue.push({tick:tick+220,type:'drive',throttle:0,steering:0,brake:1});queue.sort((a,b)=>a.tick-b.tick);paused=false;log('Vehicle approach started.');$('car-status').textContent='Approaching the test subject. Brakes apply after 1.83 seconds.';
 }else if(action==='tool'){
  options.move=data==='move';$('grab-mode').checked=data==='grab';$('grab-mode').onchange();if(data==='gun')choosePanel('gun');else{options.gun=false;$('scene').classList.remove('shooting');if(data==='grab')workbench.choose('world');} $('scene').focus();
 }
});
window.addEventListener('keydown',e=>{
 if(['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;
 if(driving&&['KeyW','KeyA','KeyS','KeyD','Space'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();if(!driveKeys.has(e.code)){driveKeys.add(e.code);sendDrive();}return;}
 if(e.code==='KeyQ'||e.code==='KeyW'){e.preventDefault();workbench.setTool(e.code==='KeyW'?'move':'select');}
},true);
window.addEventListener('keyup',e=>{if(driveKeys.delete(e.code)){e.preventDefault();sendDrive();}});
window.addEventListener('blur',()=>{if(driveKeys.size){driveKeys.clear();sendDrive();}});

brainUI=createBrainConsole({getWasm:()=>wasm,onModel:model=>{if(ready){runInput({type:'brain',model});update();}},onConfig:()=>{if(ready){runInput({type:'config',...config()});if(brainUI.autonomy==='stay')runInput({type:'goal',target:[frame[0],frame[2]]});update();}},onGoal:target=>{if(ready)runInput({type:'goal',target:target.map(v=>Math.max(-3,Math.min(3,v)))});}});
instrumentValues();
function animate(now){
 let elapsed=Math.min((now-last)/1000,.1);last=now;if(elapsed>0)fps=fps*.95+.05/elapsed;
 if(ready){if(!paused&&!document.hidden){accumulator+=elapsed*+$('speed').value;let iterations=0;while(accumulator>=FIXED_DT&&iterations<24){step();accumulator-=FIXED_DT;iterations++;if(paused){accumulator=0;break;}}}
  if(impact)impact.age=(tick-impact.at)/120;options.impact=impact;options.gunAge=(tick-lastShotTick)/120;options.held=held;renderer.render(frame,stats,options);if(tick%12<3||paused)update();}
 requestAnimationFrame(animate);
}
document.addEventListener('visibilitychange',()=>{accumulator=0;last=performance.now();});
try{
 renderer=new Renderer($('scene'));renderUI=createRenderingConsole(()=>renderer);await renderer.loadAssets();const {default:createReflex}=await import('./wasm/reflex.mjs');wasm=await createReflex();ready=true;reset();for(let id of ['push','pause','mobile-push','place-object','throw-object','shoot'])$(id).disabled=false;
 // Small explicit API for browser integration tests and reproducible experiments.
 window.reflexLab={rendering:()=>renderer.pipeline.snapshot(),setRendering:patch=>renderUI.set(patch),renderFrame:()=>renderer.render(frame,stats,options),editor:workbench,worldInput:e=>{runInput(e);update();},snapshot:()=>({tick,state:STATES[stats[0]],positions:Array.from(frame),props:Array.from(props),projectiles:Array.from(projectiles),injury:Array.from(injury),others:Array.from(options.others),stats:Array.from(stats),fixtures:Array.from(options.fixtures),car:Array.from(options.car),inputs:structuredClone(inputs)}),reset,loadReplay,validateReplay:validReplay,advance:n=>{paused=true;for(let i=0;i<n;i++)step();update();},push,selectJoint,spawnObject,fire,captureRecording,seek:seekRecording,installBrain:model=>runInput({type:'brain',model}),showPanel:id=>workbench.reveal(id),brain:()=>({model:brainUI.model,enabled:brainUI.enabled,neurons:Array.from(wasm.HEAPF32.subarray(wasm._reflex_neurons()/4,wasm._reflex_neurons()/4+32))}),grab:(body,target)=>runInput({type:'grab',body,target}),release:()=>runInput({type:'release'})};
 requestAnimationFrame(animate);
}catch(error){$('error').hidden=false;$('error').textContent=error.message+' Serve the web directory over HTTP; see README.md for setup.';console.error(error);}
