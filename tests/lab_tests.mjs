import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import createReflex from '../web/wasm/reflex.mjs';
const wasmBinary=await readFile(new URL('../web/wasm/reflex.wasm',import.meta.url));
const a=await createReflex({wasmBinary}),b=await createReflex({wasmBinary});
const frame=m=>Array.from(m.HEAPF32.slice(m._reflex_frame()/4,m._reflex_frame()/4+112));
const hurt=m=>Array.from(m.HEAPF32.slice(m._reflex_injury()/4,m._reflex_injury()/4+16));
const advance=(m,n)=>{for(let i=0;i<n;i++)m._reflex_step();};
const setup=(m,scene=0,personality=0,protective=1,persistent=0,population=1)=>{m._reflex_reset(scene);m._reflex_config(1,1,1);m._reflex_lab(personality,9.81,protective,persistent);m._reflex_population(population);};
setup(a);setup(b);a._reflex_grab(6,-.4,2,.03);advance(a,90);advance(b,90);assert.ok(frame(a)[6*7+1]>frame(b)[6*7+1]+.3,'A spring grab must lift the held hand');a._reflex_release();advance(a,1200);assert.ok(frame(a).every(Number.isFinite));
setup(a,0,0,1,1);a._reflex_shoot(0,1.43,3,0,0,-1,40);advance(a,20);const injured=hurt(a);assert.ok(Math.max(...injured)>0);advance(a,1600);assert.deepEqual(hurt(a),injured,'Persistent injuries must remain until healing');a._reflex_heal();assert.equal(Math.max(...hurt(a)),0);
setup(a,0,0,1,1);a._reflex_shoot(-.16,.56,3,0,0,-1,40);advance(a,20);assert.ok(hurt(a)[11]>.3);a._reflex_impulse(1,0,0,-1,90);advance(a,1800);assert.equal(a.HEAPF32[a._reflex_stats()/4],0,'An injured leg must still permit adaptive recovery');
setup(a,0,1);setup(b,0,3);for(const m of [a,b])m._reflex_impulse(1,0,0,-1,38);advance(a,90);advance(b,90);assert.notDeepEqual(frame(a),frame(b),'Personality must change simulated response');
setup(a,0,0,1);setup(b,0,0,0);for(const m of [a,b])m._reflex_impulse(1,0,0,-1,90);advance(a,65);advance(b,65);assert.notDeepEqual(frame(a),frame(b),'Protective reflexes must affect the fall');
for(let scene=4;scene<=7;scene++){setup(a,scene);advance(a,1200);assert.ok(frame(a).every(Number.isFinite));assert.ok(Math.min(...frame(a).filter((_,i)=>i%7===1))>-.4,'Terrain must support the ragdoll');}
setup(a,0,0,1,0,4);setup(b,0,0,1,0,4);for(const m of [a,b])m._reflex_impulse(1,0,0,-1,120);advance(a,400);advance(b,400);assert.deepEqual(frame(a),frame(b));const op=a._reflex_others()/4;const other=Array.from(a.HEAPF32.slice(op,op+336));assert.ok(other.every(Number.isFinite));assert.ok(Math.abs(other[2]+.72)>.05,'Contact must transfer motion to the rear mannequin');
setup(a);setup(b);a._reflex_lab(0,1,1,0);b._reflex_lab(0,20,1,0);for(const m of [a,b])m._reflex_config(1,0,0);advance(a,30);advance(b,30);assert.ok(frame(a)[1]>frame(b)[1], 'Gravity instrument must change physical acceleration');
console.log('PASS: grab/release, persistent injuries/healing, personalities, protective reflexes, four terrain modes, deterministic four-body contacts, gravity');
