import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import createReflex from '../web/wasm/reflex.mjs';
const binary=await readFile(new URL('../web/wasm/reflex.wasm',import.meta.url));
const a=await createReflex({wasmBinary:binary});const b=await createReflex({wasmBinary:binary});
function stats(m){const p=m._reflex_stats()/4;return Array.from(m.HEAPF32.slice(p,p+20));}
function frame(m){const p=m._reflex_frame()/4;return Array.from(m.HEAPF32.slice(p,p+112));}
a._reflex_reset(0);a._reflex_config(1,1,1);for(let i=0;i<1200;i++)a._reflex_step();
assert.equal(stats(a)[0],0);assert.equal(stats(a)[8],2);assert.ok(stats(a)[5]<.02);
for(const magnitude of [12,38,90]){
 a._reflex_reset(0);a._reflex_impulse(1,0,0,-1,magnitude);assert.equal(stats(a)[0],magnitude===12?1:magnitude===38?2:3);
 let visited=new Set();for(let i=0;i<1200;i++){a._reflex_step();visited.add(stats(a)[0]);}
 assert.equal(stats(a)[0],0);if(magnitude===90){assert.ok(visited.has(4));assert.ok(visited.has(5));}
}
a._reflex_reset(2);b._reflex_reset(2);for(let m of [a,b])m._reflex_impulse(3,1,.2,0,80);
for(let i=0;i<1000;i++){a._reflex_step();b._reflex_step();}assert.deepEqual(frame(a),frame(b));
console.log('PASS: actual WebAssembly ABI, balance, impact states, recovery, isolated instances, deterministic trajectories');
