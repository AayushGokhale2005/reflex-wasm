import createReflex from './wasm/reflex.mjs';
import {createWeights,random,fitBatch,packModel,validateModel} from './brain.js';
let cancelled=false,busy=false;
const yieldTask=()=>new Promise(resolve=>setTimeout(resolve,0));
const buffer=(m,fn,n)=>m.HEAPF32.subarray(m[fn]()/4,m[fn]()/4+n);
function setup(m,scene,goal){m._reflex_brain_mode(0);m._reflex_reset(scene);m._reflex_config(1,1,1);m._reflex_population(1);m._reflex_lab(0,9.81,1,0);m._reflex_goal(...goal);}
function goalFor(task,episode){return task==='walk'?[episode%2?-.9:.9,.5]:[0,0];}
function disturb(m,task,t,episode){if(t===120&&task!=='walk')m._reflex_impulse(1,episode%2?1:0,0,-1,task==='recover'?90:12+episode%3*8);}
function evaluate(m,weights,task,seed){m.HEAPF32.set(weights,m._reflex_brain_weights()/4);let reward=0,upright=0,distance=0;for(let episode=0;episode<3;episode++){const goal=goalFor(task,episode);setup(m,episode===2?6:0,goal);m._reflex_brain_mode(1);for(let t=0;t<600;t++){disturb(m,task,t,episode+seed%3);m._reflex_step();const s=buffer(m,'_reflex_stats',32),p=buffer(m,'_reflex_frame',112);const floor=episode===2?.18+Math.sin(s[1]*4)*.055:0;const height=Math.max(0,Math.min(1,(p[1]-floor-.2)/.84)),d=Math.hypot(goal[0]-p[0],goal[1]-p[2]);const a=buffer(m,'_reflex_motors',48);let effort=0;for(let v of a)effort+=v*v/48;reward+=height*2-Math.min(1,s[5])*.8-Math.min(3,s[6])*.08-effort*.1-(task==='walk'?d*.4:0);upright+=height>.85?1:0;distance+=d;}}return {reward:reward/1800,upright:upright/1800,distance:distance/1800};}
self.onmessage=async ({data})=>{if(data.type==='stop'){cancelled=true;return;}if(busy)return;busy=true;cancelled=false;try{const m=await createReflex(),seed=Math.max(1,data.seed|0),rng=random(seed),task=['balance','recover','walk'].includes(data.task)?data.task:'balance';let weights=data.model&&!data.fresh?Float32Array.from(validateModel(data.model).weights):createWeights(rng);if(data.type==='evaluate'){const result=evaluate(m,weights,task,seed);self.postMessage({type:'evaluation',...result});return;}
 if(data.warmup){const samples=[];for(let episode=0;episode<12&&!cancelled;episode++){setup(m,episode%4===3?6:0,goalFor(task,episode));for(let t=0;t<960;t++){disturb(m,task,t,episode);const x=Float32Array.from(buffer(m,'_reflex_observe',120));m._reflex_step();if(t%4===0)samples.push({x,y:Float32Array.from(buffer(m,'_reflex_motors',48))});}self.postMessage({type:'progress',phase:'Gathering teacher examples',completed:episode+1,total:12});await yieldTask();}
 // Adam updates on genuine backpropagation gradients, using fitBatch delta estimates.
 const first=new Float64Array(weights.length),second=new Float64Array(weights.length);let loss=0;
 for(let epoch=1;epoch<=450&&!cancelled;epoch++){const before=weights.slice();loss=fitBatch(weights,samples,rng,64,1);for(let k=0;k<weights.length;k++){const gradient=before[k]-weights[k];first[k]=.9*first[k]+.1*gradient;second[k]=.999*second[k]+.001*gradient*gradient;weights[k]=before[k]-.002*(first[k]/(1-.9**epoch))/(Math.sqrt(second[k]/(1-.999**epoch))+1e-8);}if(epoch%15===0){self.postMessage({type:'progress',phase:'Learning motor examples',completed:epoch,total:450,loss});await yieldTask();}}
 }
 if(data.warmup&&!cancelled){
  const corrections=[];const first=new Float64Array(weights.length),second=new Float64Array(weights.length);let update=0;
  for(let round=0;round<4&&!cancelled;round++){
   m.HEAPF32.set(weights,m._reflex_brain_weights()/4);
   for(let episode=0;episode<6&&!cancelled;episode++){setup(m,episode%3===2?6:0,goalFor(task,episode));m._reflex_brain_mode(1);for(let t=0;t<600;t++){disturb(m,task,t,episode);if(t%4===0)corrections.push({x:Float32Array.from(buffer(m,'_reflex_observe',120)),y:Float32Array.from(buffer(m,'_reflex_advice',48))});m._reflex_step();}await yieldTask();}
   for(let epoch=0;epoch<160&&!cancelled;epoch++){update++;const before=weights.slice(),loss=fitBatch(weights,corrections,rng,64,1);for(let k=0;k<weights.length;k++){let g=before[k]-weights[k];first[k]=.9*first[k]+.1*g;second[k]=.999*second[k]+.001*g*g;weights[k]=before[k]-.001*(first[k]/(1-.9**update))/(Math.sqrt(second[k]/(1-.999**update))+1e-8);}if(epoch%20===0){self.postMessage({type:'progress',phase:'Learning from its own mistakes',completed:round*160+epoch,total:640,loss});await yieldTask();}}
  }
 }
 let best=evaluate(m,weights,task,seed);self.postMessage({type:'baseline',...best});let completed=0;const generations=Math.max(1,Math.min(100,data.generations|0));
 for(let generation=0;generation<generations&&!cancelled;generation++){const scale=.025/(1+generation*.08);let next=weights,result=best;for(let candidate=0;candidate<8&&!cancelled;candidate++){const trial=weights.slice();for(let k=0;k<trial.length;k++)if(rng()<.08)trial[k]+=(rng()-.5)*scale;const score=evaluate(m,trial,task,seed);if(score.reward>result.reward){next=trial;result=score;}await yieldTask();}weights=next;best=result;completed=generation+1;self.postMessage({type:'progress',phase:'Reward-based search',completed,total:generations,...best});await yieldTask();}
 self.postMessage({type:'complete',cancelled,model:packModel(weights,{seed,task,generations:completed,warmup:!!data.warmup,evaluation:best}),...best});
 }catch(error){self.postMessage({type:'error',message:error.message});}finally{busy=false;}};
