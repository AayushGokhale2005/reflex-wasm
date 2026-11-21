import assert from 'node:assert/strict';
import createReflex from '../web/wasm/reflex.mjs';
import {LightScene,LIGHTING_DEFAULTS,validateLighting} from '../web/lighting.js';
const wasm=await createReflex();wasm._reflex_reset(0);const pointer=wasm._reflex_frame()/4,frame=new Float32Array(wasm.HEAPF32.subarray(pointer,pointer+112));
const options={scene:0,fixtures:new Float32Array(),props:new Float32Array(),others:new Float32Array(),car:new Float32Array(16),time:0};
const scene=new LightScene();scene.build(frame,options);assert.equal(LIGHTING_DEFAULTS.gi,true);assert.equal(LIGHTING_DEFAULTS.rayTracing,false);
assert.equal(scene.hit([2,3,2],[0,-1,0]).t,3);assert.deepEqual(scene.hit([2,3,2],[0,-1,0]).normal,[0,1,0]);assert.equal(scene.hit([2,3,2],[0,1,0]),null);
options.fixtures=new Float32Array([0,2,0,0,1]);scene.build(frame,options);assert.ok(Math.abs(scene.hit([2,4,1.35],[0,-1,0]).t-2.56)<1e-6,'stair tread intersection');
options.fixtures=new Float32Array([1,2,0,0,1]);scene.build(frame,options);assert.ok(Math.abs(scene.hit([2,4,.8],[0,-1,0]).t-3.1)<1e-6,'ramp plane intersection');
options.fixtures=new Float32Array();options.scene=2;scene.build(frame,options);assert.ok(Math.abs(scene.hit([2.5,4,0],[0,-1,0]).t-3.505)<1e-6,'legacy ramp orientation');
options.scene=8;options.car=new Float32Array([1,0,.72,6,Math.PI]);scene.build(frame,options);assert.ok(Math.abs(scene.hit([0,4,6],[0,-1,0]).t-2.475)<1e-5,'vehicle roof intersection');
assert.ok(scene.nodes.length<1024);for(let i=0;i<scene.nodes.length;i++){const n=scene.nodes[i];assert.ok(n.escape>i&&n.escape<=scene.nodes.length);assert.ok(n.min.every((v,a)=>v<=n.max[a]));}
scene.updateProbes(LIGHTING_DEFAULTS,true);assert.equal(scene.probeReady,true);assert.ok(scene.probes.every(Number.isFinite));const day=Array.from(scene.probes);scene.updateProbes(validateLighting({...LIGHTING_DEFAULTS,environment:'night',sunPower:.2}),true);assert.notDeepEqual(Array.from(scene.probes),day,'GI must respond to scene lighting');assert.ok(scene.probes.some(v=>v>0&&v<1));
const safe=validateLighting({exposure:100,gi:'yes',rayTracing:true,sunPower:NaN,quality:'invalid',shader:'bad',environment:'bad'});assert.equal(safe.exposure,2.5);assert.equal(safe.gi,true);assert.equal(safe.rayTracing,true);assert.equal(safe.sunPower,3);assert.equal(safe.shader,'pbr');assert.equal(safe.quality,'balanced');assert.equal(safe.environment,'studio');
assert.deepEqual(new Float32Array(wasm.HEAPF32.subarray(pointer,pointer+112)),frame,'lighting must not mutate physics');
console.log('PASS: scene-space BVH rays, ground/stair/ramp/car intersections, signed irradiance probes, lighting response, preference validation, physics isolation');
