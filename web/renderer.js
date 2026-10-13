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
export class Renderer {
 constructor(canvas){
  this.canvas=canvas;this.gl=canvas.getContext('webgl',{antialias:true,alpha:false});if(!this.gl)throw Error('WebGL is unavailable. Enable hardware acceleration or try another browser.');
  const gl=this.gl;
  const vertex=`attribute vec3 position;attribute vec3 normal;uniform mat4 model;uniform mat4 vp;varying vec3 world;varying vec3 n;void main(){vec4 p=model*vec4(position,1.);world=p.xyz;n=normalize(mat3(model)*normal);gl_Position=vp*p;}`;
  const fragment=`precision highp float;varying vec3 world;varying vec3 n;uniform vec4 color;uniform float grid;void main(){float light=.62+.38*max(dot(normalize(n),normalize(vec3(-.4,1.,.5))),0.);vec3 c=color.rgb*light;if(grid>0.){vec2 q=abs(fract(world.xz*2.+.5)-.5);float line=1.-smoothstep(.007,.018,min(q.x,q.y));c=mix(c,vec3(.69,.72,.68),line*.38);float major=1.-smoothstep(.012,.025,min(abs(world.x),abs(world.z)));c=mix(c,vec3(.57,.62,.57),major*.35);}gl_FragColor=vec4(c,color.a);}`;
  const compile=(kind,source)=>{let s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  this.program=gl.createProgram();gl.attachShader(this.program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(this.program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(this.program);if(!gl.getProgramParameter(this.program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(this.program));gl.useProgram(this.program);
  this.loc={};for(let x of ['model','vp','color','grid'])this.loc[x]=gl.getUniformLocation(this.program,x);
  this.pos=gl.getAttribLocation(this.program,'position');this.normal=gl.getAttribLocation(this.program,'normal');gl.enableVertexAttribArray(this.pos);gl.enableVertexAttribArray(this.normal);
  this.meshes={};for(let [name,data] of Object.entries({sphere:sphere(),cylinder:cylinder(),cube:cube()})){let buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);this.meshes[name]={buffer,count:data.length/6};}
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);this.yaw=.48;this.pitch=.30;this.distance=4.8;this.target=[0,.87,0];
 }
 draw(mesh,m,color,grid=0){let gl=this.gl,x=this.meshes[mesh];gl.bindBuffer(gl.ARRAY_BUFFER,x.buffer);gl.vertexAttribPointer(this.pos,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(this.normal,3,gl.FLOAT,false,24,12);gl.uniformMatrix4fv(this.loc.model,false,m);gl.uniform4fv(this.loc.color,color);gl.uniform1f(this.loc.grid,grid);gl.drawArrays(gl.TRIANGLES,0,x.count);}
 ball(p,r,c){this.draw('sphere',model(p,[r,r,r]),c);}
 line(a,b,r,c,flat=false){let d=sub(b,a),length=Math.hypot(...d);if(length<1e-5)return;let y=norm(d),x=norm(cross(Math.abs(y[1])>.95?[1,0,0]:[0,1,0],y)),z=cross(x,y);let p=mul(add(a,b),.5);let matrix=new Float32Array([...mul(x,r),0,...mul(y,length),0,...mul(z,r),0,...p,1]);if(flat)for(let i of [1,5,9])matrix[i]*=.04;this.draw('cylinder',matrix,c);}
 project(p){let v=this.vp;if(!v)return null;let q=[...p,1],r=[0,0,0,0];for(let i=0;i<4;i++)for(let j=0;j<4;j++)r[i]+=v[j*4+i]*q[j];if(r[3]<=0)return null;return [(r[0]/r[3]+1)*this.canvas.clientWidth/2,(1-r[1]/r[3])*this.canvas.clientHeight/2];}
 render(frame,stats,options){
  let c=this.canvas,gl=this.gl,w=Math.round(c.clientWidth*Math.min(devicePixelRatio,2)),h=Math.round(c.clientHeight*Math.min(devicePixelRatio,2));if(c.width!==w||c.height!==h){c.width=w;c.height=h;}gl.viewport(0,0,w,h);gl.clearColor(.91,.925,.895,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  this.eye=add(this.target,[Math.sin(this.yaw)*Math.cos(this.pitch)*this.distance,Math.sin(this.pitch)*this.distance,Math.cos(this.yaw)*Math.cos(this.pitch)*this.distance]);
  this.vp=multiply(perspective(.68,w/h,.05,50),lookAt(this.eye,this.target));gl.uniformMatrix4fv(this.loc.vp,false,this.vp);
  this.draw('cube',model([0,-.085,0],[3.6,.085,3.6]),[.85,.88,.83,1],1);
  const p=i=>Array.from(frame.slice(i*7,i*7+3));
  if(options.scene===1)this.draw('cube',model([0,.8,-1.25],[1.7,.8,.12]),[.67,.71,.66,1]);
  if(options.scene===2){ // Wedge matches C++ terrain height exactly.
   let data=[];let pts=[[.85,0,-.9],[2.85,0,-.9],[2.85,.6,-.9],[.85,0,.9],[2.85,0,.9],[2.85,.6,.9]];
   for(let [ids,n] of [[[0,2,5,0,5,3],[-.3,1,0]],[[0,1,2],[0,0,-1]],[[3,5,4],[0,0,1]],[[1,4,5,1,5,2],[1,0,0]]])for(let i of ids)data.push(...pts[i],...norm(n));
   if(!this.meshes.ramp){let buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);this.meshes.ramp={buffer,count:data.length/6};}this.draw('ramp',model([0,0,0],[1,1,1]),[.68,.72,.66,1]);
  }
  if(options.scene===3)for(let i=0;i<4;i++)this.draw('cube',model([1.15+i*.35,(i+1)*.09,0],[.175,(i+1)*.09,.9]),[.67,.72,.65,1]);
  if(options.scene!==0)this.ball(Array.from(stats.slice(12,15)),.22,[.67,.40,.23,1]);
  // Contact shadows: transparent flattened geometry, no texture dependencies.
  gl.depthMask(false);for(let i=0;i<16;i++){let b=p(i);this.draw('sphere',model([b[0],.006,b[2]],[.16+b[1]*.08,.001,.16+b[1]*.08]),[.22,.29,.22,.045]);}gl.depthMask(true);
  if(options.support){let l=p(12),r=p(15);l[1]=r[1]=.012;let col=[.47,.62,.24,.35];gl.depthMask(false);if(stats[15]&&stats[16])this.line(l,r,.14,col,true);for(let [point,contact] of [[l,stats[15]],[r,stats[16]]])if(contact)this.draw('sphere',model(point,[.14,.009,.14]),col);gl.depthMask(true);}
  let body=[.24,.34,.27,1],joint=[.38,.47,.38,1];
  for(let [a,b,r] of LINKS)this.line(p(a),p(b),r,body);
  for(let i=0;i<16;i++){let r=frame[i*7+3];this.ball(p(i),r,i===options.selected?[.79,.50,.20,1]:joint);}
  // A small face marker establishes character orientation (+Z).
  let forward=norm(cross(sub(p(7),p(4)),sub(p(1),p(0))));let face=add(p(3),mul(forward,.135));this.ball(face,.037,[.16,.22,.17,1]);
  for(let i of [12,15])this.draw('cube',model(add(p(i),[0,-.025,.045]),[.105,.075,.16]),body);
  if(options.com){let com=Array.from(stats.slice(2,5)),ground=[com[0],.02,com[2]];this.line(ground,com,.009,[.77,.40,.13,.8]);this.ball(com,.055,[.86,.48,.17,1]);this.ball(ground,.035,[.86,.48,.17,1]);}
  if(options.joints)for(let [a,b] of LINKS)this.line(p(a),p(b),.012,[.89,.91,.77,1]);
  if(options.impact&&options.impact.age<1.5){let {point,direction,age}=options.impact,tip=add(point,mul(direction,.65));this.line(point,tip,.018,[.80,.26,.14,1-age/1.5]);this.ball(tip,.04,[.80,.26,.14,1-age/1.5]);}
 }
}
export {LINKS};
