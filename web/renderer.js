import {characterMeshes,drawCharacter} from './character.js';
// Dependency-free WebGL renderer. Physics arrives only through Wasm buffers.
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>mul(a,1/(Math.hypot(...a)||1));
function multiply(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o;}
function perspective(fov,aspect,near,far){let f=1/Math.tan(fov/2);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);}
function lookAt(eye,target){let z=norm(sub(eye,target)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);}
function model(p,s){return new Float32Array([s[0],0,0,0,0,s[1],0,0,0,0,s[2],0,...p,1]);}
const LINKS=[[0,1,.17],[1,2,.105],[2,3,.09],[1,4,.11],[4,5,.075],[5,6,.06],[1,7,.11],[7,8,.075],[8,9,.06],[0,10,.12],[10,11,.1],[11,12,.075],[0,13,.12],[13,14,.1],[14,15,.075]];
function sphere(){let v=[];const point=(i,j)=>[Math.sin(i*Math.PI/14)*Math.cos(j*2*Math.PI/20),Math.cos(i*Math.PI/14),Math.sin(i*Math.PI/14)*Math.sin(j*2*Math.PI/20)];for(let i=0;i<14;i++)for(let j=0;j<20;j++){let a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);for(let p of [a,b,c,a,c,d])v.push(...p,...p);}return v;}
function cylinder(){let v=[];for(let j=0;j<20;j++){let a=j*2*Math.PI/20,b=(j+1)*2*Math.PI/20;let n=[Math.cos(a),0,Math.sin(a)],m=[Math.cos(b),0,Math.sin(b)];for(let [p,q] of [[[n[0],-.5,n[2]],n],[[m[0],-.5,m[2]],m],[[m[0],.5,m[2]],m],[[n[0],-.5,n[2]],n],[[m[0],.5,m[2]],m],[[n[0],.5,n[2]],n]])v.push(...p,...q);}return v;}
function cube(){let v=[];for(let [n,u,w] of [[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]]){let p=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];for(let [a,b] of p)v.push(...add(n,add(mul(u,a),mul(w,b))),...n);}return v;}
function solidCylinder(top=1,bottom=1){
 let v=[];
 for(let j=0;j<32;j++){
  let a=j*Math.PI/16,b=(j+1)*Math.PI/16;
  let p=[Math.cos(a)*bottom,-.5,Math.sin(a)*bottom],q=[Math.cos(b)*bottom,-.5,Math.sin(b)*bottom],r=[Math.cos(b)*top,.5,Math.sin(b)*top],t=[Math.cos(a)*top,.5,Math.sin(a)*top];
  let n=norm([Math.cos(a),bottom-top,Math.sin(a)]),m=norm([Math.cos(b),bottom-top,Math.sin(b)]);
  for(let [x,y] of [[p,n],[q,m],[r,m],[p,n],[r,m],[t,n]])v.push(...x,...y);
  for(let x of [[0,-.5,0],q,p])v.push(...x,0,-1,0);
  if(top>0)for(let x of [[0,.5,0],t,r])v.push(...x,0,1,0);
 }return v;
}
export class Renderer {
 constructor(canvas){
  this.canvas=canvas;this.gl=canvas.getContext('webgl',{antialias:true,alpha:false});if(!this.gl)throw Error('WebGL is unavailable. Enable hardware acceleration or try another browser.');
  const gl=this.gl;
  const vertex=`attribute vec3 position;attribute vec3 normal;uniform mat4 model;uniform mat4 vp;uniform mat3 normalMatrix;varying vec3 world;varying vec3 local;varying vec3 n;void main(){vec4 p=model*vec4(position,1.);world=p.xyz;local=position;n=normalize(normalMatrix*normal);gl_Position=vp*p;}`;
  const fragment=`precision highp float;varying vec3 world;varying vec3 local;varying vec3 n;uniform vec4 color;uniform float grid;uniform float material;uniform vec3 eye;uniform sampler2D metal;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  void main(){vec3 normal=normalize(n),lightDir=normalize(vec3(-.4,1.,.5)),view=normalize(eye-world);float diffuse=.52+.48*max(dot(normal,lightDir),0.);vec3 c=color.rgb;float shine=.035,gloss=30.;
   if(material>1.5&&material<2.5){vec3 tex=texture2D(metal,local.xy*.5+.5).rgb;c*=.77+.3*tex;shine=.55;gloss=70.;}
   if(material>.5&&material<1.5){c*=.93+.07*noise(local.xy*80.);float seam=smoothstep(.94,.99,abs(sin(local.y*11.)));c=mix(c,c*.58,seam*.25);shine=.07;gloss=12.;}
   if(material>2.5&&material<3.5){float grain=sin(local.y*65.+noise(local.xy*4.)*8.);c*=.8+.2*grain;shine=.05;gloss=8.;}
   if(material>3.5&&material<4.5){c*=.93+.07*noise(local.xy*70.);shine=.16;gloss=45.;}
   if(material>4.5&&material<5.5){c*=.8+.2*noise(local.xy*110.);shine=.012;}
   if(material>5.5)c*=.94+.06*noise(world.xz*40.);
   c*=diffuse;float spec=pow(max(dot(normal,normalize(lightDir+view)),0.),gloss);c+=shine*spec;
   if(grid>0.){vec2 q=abs(fract(world.xz*2.+.5)-.5);float line=1.-smoothstep(.007,.018,min(q.x,q.y));c=mix(c,vec3(.51,.56,.63),line*.38);float major=1.-smoothstep(.012,.025,min(abs(world.x),abs(world.z)));c=mix(c,vec3(.57,.63,.71),major*.35);}
   gl_FragColor=vec4(c,color.a);}`;
  const compile=(kind,source)=>{let s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  this.program=gl.createProgram();gl.attachShader(this.program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(this.program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(this.program);if(!gl.getProgramParameter(this.program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(this.program));gl.useProgram(this.program);
  this.loc={};for(let x of ['model','vp','color','grid','material','eye','metal','normalMatrix'])this.loc[x]=gl.getUniformLocation(this.program,x);
  this.pos=gl.getAttribLocation(this.program,'position');this.normal=gl.getAttribLocation(this.program,'normal');gl.enableVertexAttribArray(this.pos);gl.enableVertexAttribArray(this.normal);
  this.meshes={};for(let [name,data] of Object.entries({sphere:sphere(),cylinder:cylinder(),cube:cube(),drum:solidCylinder(),cone:solidCylinder(0,1),coneBand:solidCylinder(.46,.70),...characterMeshes})){let buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);this.meshes[name]={buffer,count:data.length/6};}
  this.texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([195,195,183,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const image=new Image();image.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,this.texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);};image.src='assets/brushed-aluminum.webp';
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);this.yaw=.42;this.pitch=.62;this.distance=16.8;this.target=[0,.75,2];this.assets={};
 }
 async loadAssets(){
  for(const name of ["sedan","stairs","ramp","platform","barrier","table","wall"]){const response=await fetch(`assets/models/${name}.json`);if(!response.ok)throw Error(`Could not load ${name} mesh.`);const asset=await response.json();this.assets[name]=asset;for(const part of asset.parts){const buffer=this.gl.createBuffer();this.gl.bindBuffer(this.gl.ARRAY_BUFFER,buffer);this.gl.bufferData(this.gl.ARRAY_BUFFER,new Float32Array(part.vertices),this.gl.STATIC_DRAW);this.meshes[part.name]={buffer,count:part.vertices.length/6};delete part.vertices;}}
 }
 asset(name,p,scale=1,yaw=0,car=null){
  const asset=this.assets[name];if(!asset)return;const cy=Math.cos(yaw),sy=Math.sin(yaw);let base=new Float32Array([cy*scale,0,-sy*scale,0,0,scale,0,0,sy*scale,0,cy*scale,0,...p,1]);
  if(car){let cp=Math.cos(car[8]),sp=Math.sin(car[8]),cr=Math.cos(car[9]),sr=Math.sin(car[9]);base=multiply(base,new Float32Array([cr,sr,0,0,-sr*cp,cr*cp,sp,0,sr*sp,-cr*sp,cp,0,0,0,0,1]));}
  for(const part of asset.parts){let matrix=base;if(part.pivot&&car){const pivot=part.pivot,roll=car[7],steer=part.front?car[6]*.48:0,c=Math.cos(roll),s=Math.sin(roll),cs=Math.cos(steer),ss=Math.sin(steer);const shift=model(pivot,[1,1,1]),unshift=model(pivot.map(v=>-v),[1,1,1]);const rotation=new Float32Array([cs,0,-ss,0,ss*s,c,cs*s,0,ss*c,-s,cs*c,0,0,0,0,1]);matrix=multiply(base,multiply(shift,multiply(rotation,unshift)));}this.draw(part.name,matrix,part.color,0,part.metallic>.4?2:0);}
 }
 updateMesh(name,data){const gl=this.gl,mesh=this.meshes[name],vertices=new Float32Array(data);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);if(mesh.count!==data.length/6){gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.DYNAMIC_DRAW);mesh.count=data.length/6;}else gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices);}
 draw(mesh,m,color,grid=0,material=0){let gl=this.gl,x=this.meshes[mesh];gl.bindBuffer(gl.ARRAY_BUFFER,x.buffer);gl.vertexAttribPointer(this.pos,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(this.normal,3,gl.FLOAT,false,24,12);gl.uniformMatrix4fv(this.loc.model,false,m);gl.uniform4fv(this.loc.color,color);gl.uniform1f(this.loc.grid,grid);gl.uniform1f(this.loc.material,material);let nm=[];for(let c=0;c<3;c++){const d=m[c*4]**2+m[c*4+1]**2+m[c*4+2]**2||1;nm.push(m[c*4]/d,m[c*4+1]/d,m[c*4+2]/d);}gl.uniformMatrix3fv(this.loc.normalMatrix,false,nm);gl.drawArrays(gl.TRIANGLES,0,x.count);}
 ball(p,r,c,material=0){this.draw('sphere',model(p,[r,r,r]),c,0,material);}
 line(a,b,r,c,flat=false){let d=sub(b,a),length=Math.hypot(...d);if(length<1e-5)return;let y=norm(d),x=norm(cross(Math.abs(y[1])>.95?[1,0,0]:[0,1,0],y)),z=cross(x,y);let p=mul(add(a,b),.5);let matrix=new Float32Array([...mul(x,r),0,...mul(y,length),0,...mul(z,r),0,...p,1]);if(flat)for(let i of [1,5,9])matrix[i]*=.04;this.draw('cylinder',matrix,c);}
 project(p){let v=this.vp;if(!v)return null;let q=[...p,1],r=[0,0,0,0];for(let i=0;i<4;i++)for(let j=0;j<4;j++)r[i]+=v[j*4+i]*q[j];if(r[3]<=0)return null;return [(r[0]/r[3]+1)*this.canvas.clientWidth/2,(1-r[1]/r[3])*this.canvas.clientHeight/2];}
 cameraBasis(){this.eye=add(this.target,[Math.sin(this.yaw)*Math.cos(this.pitch)*this.distance,Math.sin(this.pitch)*this.distance,Math.cos(this.yaw)*Math.cos(this.pitch)*this.distance]);const forward=norm(sub(this.target,this.eye)),right=norm(cross(forward,[0,1,0])),up=cross(right,forward);return {forward,right,up};}
 muzzle(){if(!this.eye)return [0,1.4,3];const {forward,right,up}=this.cameraBasis();return add(this.eye,add(mul(forward,.72),add(mul(right,.16*Math.min(1.8,this.canvas.clientWidth/this.canvas.clientHeight)),mul(up,-.19))));}
 ray(x,y){const {forward,right,up}=this.cameraBasis(),h=this.canvas.clientHeight,w=this.canvas.clientWidth,tan=Math.tan(.34);const dir=norm(add(forward,add(mul(right,(2*x/w-1)*tan*w/h),mul(up,(1-2*y/h)*tan))));return {origin:Array.from(this.eye),direction:dir};}
 drawGun(age){
  const {forward,right,up}=this.cameraBasis(),muzzle=this.muzzle(),kick=age<.18?.065*Math.exp(-age*24):0;
  const base=add(muzzle,mul(forward,-.28-kick));
  const part=(offset,scale,color,material=2)=>{let p=add(base,add(mul(right,offset[0]),add(mul(up,offset[1]),mul(forward,offset[2]))));this.draw('cube',new Float32Array([...mul(right,scale[0]),0,...mul(up,scale[1]),0,...mul(forward,scale[2]),0,...p,1]),color,0,material);};
  part([0,.018,0],[.058,.055,.18],[.25,.29,.24,1]);
  part([0,-.12,-.105],[.048,.105,.055],[.17,.21,.15,1],1);
  part([0,.016,.205],[.032,.032,.085],[.46,.49,.44,1]);
  part([0,.079,-.13],[.01,.015,.018],[.16,.21,.13,1]);part([0,.079,.13],[.01,.015,.018],[.16,.21,.13,1]);
  if(age<.055){this.ball(muzzle,.032,[1,.80,.29,1]);this.line(muzzle,add(muzzle,mul(forward,.11)),.015,[1,.70,.21,.75]);}
 }
 render(frame,stats,options){
  let c=this.canvas,gl=this.gl,w=Math.round(c.clientWidth*Math.min(devicePixelRatio,2)),h=Math.round(c.clientHeight*Math.min(devicePixelRatio,2));if(c.width!==w||c.height!==h){c.width=w;c.height=h;}gl.viewport(0,0,w,h);gl.clearColor(.205,.235,.275,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  this.eye=add(this.target,[Math.sin(this.yaw)*Math.cos(this.pitch)*this.distance,Math.sin(this.pitch)*this.distance,Math.cos(this.yaw)*Math.cos(this.pitch)*this.distance]);
  this.vp=multiply(perspective(.68,w/h,.05,100),lookAt(this.eye,this.target));gl.uniformMatrix4fv(this.loc.vp,false,this.vp);gl.uniform3fv(this.loc.eye,this.eye);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.texture);gl.uniform1i(this.loc.metal,0);
  const yard=options.scene===8;const groundSize=yard?12:3.6;this.draw('cube',model([0,-.085,0],[groundSize,.085,groundSize]),[.34,.38,.42,1],options.grid===false?0:1,6);
  if(yard){this.draw('cube',model([0,.002,0],[1.7,.003,11.9]),[.24,.27,.30,1],0,6);for(let z=-11;z<12;z+=2)this.draw('cube',model([0,.008,z],[.035,.004,.45]),[.67,.67,.58,1]);for(let x of [-1.76,1.76])this.draw('cube',model([x,.006,0],[.025,.004,11.8]),[.68,.57,.32,1]);}
  const names=['stairs','ramp','platform','barrier','table','wall'];for(let i=0;i<(options.fixtures?.length||0);i+=5)this.asset(names[options.fixtures[i]],Array.from(options.fixtures.slice(i+1,i+4)),options.fixtures[i+4]);
  if(options.car?.[0])this.asset('sedan',[options.car[1],options.car[2]-.72,options.car[3]],1,options.car[4],options.car);
  const p=i=>Array.from(frame.slice(i*7,i*7+3));
  const floor=(x,z)=>options.scene===4?.5+Math.sin(options.time*.9)*.12*x:options.scene===6?.18+Math.sin(options.time*4)*.055:options.scene===7?.5+Math.sin(options.time*1.4)*.10*z:options.scene===2&&x>.85&&x<2.85&&Math.abs(z)<.9?(x-.85)*.3:0;
  if(options.scene===1)this.draw('cube',model([0,.8,-1.25],[1.7,.8,.12]),[.67,.71,.66,1]);
  if(options.scene===2){ // Wedge matches C++ terrain height exactly.
   let data=[];let pts=[[.85,0,-.9],[2.85,0,-.9],[2.85,.6,-.9],[.85,0,.9],[2.85,0,.9],[2.85,.6,.9]];
   for(let [ids,n] of [[[0,2,5,0,5,3],[-.3,1,0]],[[0,1,2],[0,0,-1]],[[3,5,4],[0,0,1]],[[1,4,5,1,5,2],[1,0,0]]])for(let i of ids)data.push(...pts[i],...norm(n));
   if(!this.meshes.ramp){let buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);this.meshes.ramp={buffer,count:data.length/6};}this.draw('ramp',model([0,0,0],[1,1,1]),[.68,.72,.66,1]);
  }
  if(options.scene>=4&&options.scene<=7){let sy=options.scene===4?Math.sin(options.time*.9)*.12:0,sz=options.scene===7?Math.sin(options.time*1.4)*.10:0,height=options.scene===5?0:options.scene===6?.18+Math.sin(options.time*4)*.055:.5;let data=[];const corners=[[-3.6,-3.6],[3.6,-3.6],[3.6,3.6],[-3.6,3.6]];for(let index of [0,2,1,0,3,2]){let [x,z]=corners[index];data.push(x,height+sy*x+sz*z,z,...norm([-sy,1,-sz]));}if(!this.meshes.platform){let buffer=gl.createBuffer();this.meshes.platform={buffer,count:0};}this.updateMesh('platform',data);this.draw('platform',model([0,0,0],[1,1,1]),options.scene===5?[.57,.68,.68,1]:[.55,.60,.51,1],1,2);}
  if(options.scene===3)for(let i=0;i<4;i++)this.draw('cube',model([1.15+i*.35,(i+1)*.09,0],[.175,(i+1)*.09,.9]),[.67,.72,.65,1]);
  for(let i=0;i<options.props.length;i+=12){
   let kind=options.props[i],pos=Array.from(options.props.slice(i+1,i+4)),half=Array.from(options.props.slice(i+4,i+7)),r=options.props[i+7];
   if(kind===0)this.ball(pos,r,[.61,.25,.13,1],1);
   if(kind===1)this.ball(pos,r,[.67,.71,.69,1],2);
   if(kind===2){this.draw('cube',model(pos,half),[.61,.40,.19,1],0,3);for(let z of [-1,1]){this.draw('cube',model(add(pos,[0,0,z*(half[2]+.003)]),[half[0],half[1]*.12,.015]),[.37,.25,.13,1],0,3);for(let x of [-1,1])this.draw('cube',model(add(pos,[x*half[0]*.82,0,z*(half[2]+.006)]),[half[0]*.10,half[1],.018]),[.47,.31,.16,1],0,3);}}
   if(kind===3){this.draw('drum',model(pos,[r,half[1]*2,r]),[.25,.37,.36,1],0,2);for(let h of [-.85,-.35,.35,.85])this.draw('drum',model(add(pos,[0,h*half[1],0]),[r*1.035,half[1]*.065,r*1.035]),[.52,.57,.53,1],0,2);}
   if(kind===4){this.draw('cone',model(pos,[r,half[1]*2,r]),[.86,.37,.09,1],0,4);this.draw('coneBand',model(add(pos,[0,-half[1]*.16,0]),[r*1.015,half[1]*.48,r*1.015]),[.93,.92,.78,1],0,4);this.draw('cube',model(add(pos,[0,-half[1]+.025,0]),[r,.025,r]),[.29,.31,.25,1],0,1);}
   if(kind===5)this.draw('cube',model(pos,half),[.71,.59,.29,1],0,5);
   gl.depthMask(false);this.draw('sphere',model([pos[0],.008,pos[2]],[half[0]*1.15,.002,half[2]*1.15]),[.2,.27,.18,.14]);gl.depthMask(true);
  }
  // Contact shadows: transparent flattened geometry, no texture dependencies.
  gl.depthMask(false);for(let i=0;i<16;i++){let b=p(i);this.draw('sphere',model([b[0],floor(b[0],b[2])+.006,b[2]],[.16+b[1]*.08,.001,.16+b[1]*.08]),[.22,.29,.22,.045]);}gl.depthMask(true);
  if(options.support){let l=p(12),r=p(15);l[1]=floor(l[0],l[2])+.012;r[1]=floor(r[0],r[2])+.012;let col=[.47,.62,.24,.35];gl.depthMask(false);if(stats[15]&&stats[16])this.line(l,r,.14,col,true);for(let [point,contact] of [[l,stats[15]],[r,stats[16]]])if(contact)this.draw('sphere',model(point,[.14,.009,.14]),col);gl.depthMask(true);}
  drawCharacter(this,frame,options);
  for(let i=0;i<(options.others?.length||0);i+=112){drawCharacter(this,options.others.subarray(i,i+112),{...options,selected:-1,injury:new Float32Array(16)});}
  if(options.held){this.ball(options.held.target,.08,[.85,.50,.19,.7]);this.line(p(options.held.body),options.held.target,.012,[.85,.50,.19,1]);}
  if(options.com){let com=Array.from(stats.slice(2,5)),ground=[com[0],floor(com[0],com[2])+.02,com[2]];this.line(ground,com,.009,[.77,.40,.13,.8]);this.ball(com,.055,[.86,.48,.17,1]);this.ball(ground,.035,[.86,.48,.17,1]);}
  if(options.joints){gl.disable(gl.DEPTH_TEST);for(let [a,b] of LINKS)this.line(p(a),p(b),.009,[.92,.89,.70,.85]);gl.enable(gl.DEPTH_TEST);}
  if(options.impact&&options.impact.age<1.5){let {point,direction,age}=options.impact,tip=add(point,mul(direction,.65));this.line(point,tip,.018,[.80,.26,.14,1-age/1.5]);this.ball(tip,.04,[.80,.26,.14,1-age/1.5]);}
  for(let i=0;i<options.projectiles.length;i+=12){let q=options.projectiles,pos=Array.from(q.slice(i,i+3)),previous=Array.from(q.slice(i+3,i+6));if(q[i+8]){this.line(previous,pos,.009,[1,.79,.28,1]);this.ball(pos,.017,[1,.88,.42,1]);}else{const alpha=Math.max(0,1-q[i+7]/.3);this.ball(pos,.035,[.83,.50,.20,alpha]);}}
  if(options.selection&&options.selection.type!=='subject'){
   const p=options.selection.position;let half=options.selection.type==='car'?[.98,.8,2.25]:options.selection.type==='prop'?[.35,.35,.35]:[1.1*options.selection.scale,1.5*options.selection.scale,1.7*options.selection.scale];
   let center=options.selection.type==='fixture'?add(p,[0,half[1]/2,0]):options.selection.type==='car'?add(p,[0,.1,0]):p;half[1]*=options.selection.type==='fixture'?.5:1;
   const corners=[];for(let x of [-1,1])for(let y of [-1,1])for(let z of [-1,1])corners.push(add(center,[x*half[0],y*half[1],z*half[2]]));
   for(let i=0;i<8;i++)for(let j=i+1;j<8;j++)if([1,2,4].includes(i^j))this.line(corners[i],corners[j],.008,[.90,.63,.28,.8]);
  }
  if(options.move&&options.selection){const p=options.selection.position;gl.disable(gl.DEPTH_TEST);for(const [axis,color]of [[[1,0,0],[.9,.35,.32,1]],[[0,1,0],[.42,.82,.48,1]],[[0,0,1],[.36,.62,1,1]]]){const end=add(p,mul(axis,1.1));this.line(p,end,.018,color);this.ball(end,.055,color);}gl.enable(gl.DEPTH_TEST);}
  if(options.gun){gl.clear(gl.DEPTH_BUFFER_BIT);this.drawGun(options.gunAge);}

 }
}
export {LINKS};
