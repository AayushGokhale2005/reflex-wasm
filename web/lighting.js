// Scene-space lighting geometry. The ray tracer uses these documented render proxies,
// not screen-space depth: a visible reflection can include objects outside the view.
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),norm=a=>mul(a,1/(Math.hypot(...a)||1));
const rotate=(p,y)=>[Math.cos(y)*p[0]-Math.sin(y)*p[2],p[1],Math.sin(y)*p[0]+Math.cos(y)*p[2]];
const LINKS=[[0,1,.17],[1,2,.105],[2,3,.09],[1,4,.11],[4,5,.075],[5,6,.06],[1,7,.11],[7,8,.075],[8,9,.06],[0,10,.12],[10,11,.1],[11,12,.075],[0,13,.12],[13,14,.1],[14,15,.075]];
const GOLDEN=Math.PI*(3-Math.sqrt(5));
const DIRECTIONS=Array.from({length:40},(_,i)=>{const y=1-2*(i+.5)/40,r=Math.sqrt(1-y*y);return [Math.cos(i*GOLDEN)*r,y,Math.sin(i*GOLDEN)*r];});
export const LIGHTING_DEFAULTS=Object.freeze({gi:true,rayTracing:false,shadows:true,fog:true,bloom:.18,exposure:1,quality:'balanced',shader:'pbr',environment:'studio',sunAzimuth:-40,sunElevation:48,sunPower:3});
export const LIGHT_PRESETS={studio:{sunAzimuth:-40,sunElevation:48,sunPower:3,sky:[.40,.56,.78],sun:[1,.92,.79],fogColor:[.25,.32,.42],skyPower:.65},sunset:{sunAzimuth:65,sunElevation:18,sunPower:4,sky:[.31,.38,.60],sun:[1,.57,.28],fogColor:[.34,.25,.28],skyPower:.45},night:{sunAzimuth:-65,sunElevation:55,sunPower:.7,sky:[.11,.18,.36],sun:[.55,.70,1],fogColor:[.035,.065,.12],skyPower:.22}};
export function validateLighting(input={}){
 const out={...LIGHTING_DEFAULTS};for(const key of ['gi','rayTracing','shadows','fog'])if(typeof input[key]==='boolean')out[key]=input[key];
 for(const [key,min,max]of [['bloom',0,.8],['exposure',.3,2.5],['sunAzimuth',-180,180],['sunElevation',8,85],['sunPower',0,6]])if(Number.isFinite(input[key]))out[key]=Math.max(min,Math.min(max,input[key]));
 for(const [key,values]of [['quality',['balanced','high']],['shader',['pbr','clay','normals','unlit']],['environment',Object.keys(LIGHT_PRESETS)]])if(values.includes(input[key]))out[key]=input[key];return out;
}
function sphereHit(o,d,c,r,max=1e4){const q=sub(o,c),b=dot(q,d),h=b*b-dot(q,q)+r*r;if(h<0)return null;const root=Math.sqrt(h);let t=-b-root;if(t<.005)t=-b+root;if(t<.005||t>=max)return null;return {t,normal:norm(sub(add(o,mul(d,t)),c))};}
function boxHit(o,d,c,h,yaw=0,max=1e4,wedge=false){
 const p=rotate(sub(o,c),yaw),v=rotate(d,yaw);let near=-Infinity,far=Infinity,n=[0,1,0],exitNormal=n;
 // A clipped convex wedge uses an additional inclined top plane.
 const planes=[[1,0,0,h[0]],[-1,0,0,h[0]],[0,1,0,h[1]],[0,-1,0,h[1]],[0,0,1,h[2]],[0,0,-1,h[2]]];if(wedge)planes.push(wedge===2?[-.3,1,0,0]:[0,1,-.375,0]);
 for(const plane of planes){const normal=plane.slice(0,3),den=dot(normal,v),dist=plane[3]-dot(normal,p);if(Math.abs(den)<1e-8){if(dist<0)return null;continue;}const t=dist/den;if(den<0){if(t>near){near=t;n=normal;}}else if(t<far){far=t;exitNormal=normal;}if(near>far)return null;}
 if(far<.005)return null;const t=near>.005?near:far;if(t>=max)return null;return {t,normal:norm(rotate(near>.005?n:exitNormal,-yaw))};
}
function capsuleHit(o,d,a,b,r,max){
 const ba=sub(b,a),oa=sub(o,a),baba=dot(ba,ba),bard=dot(ba,d),baoa=dot(ba,oa),rdoa=dot(d,oa),oaoa=dot(oa,oa),A=baba-bard*bard,B=baba*rdoa-baoa*bard,C=baba*oaoa-baoa*baoa-r*r*baba;
 const h=B*B-A*C;if(h>=0&&Math.abs(A)>1e-8){const t=(-B-Math.sqrt(h))/A,y=baoa+t*bard;if(t>.005&&t<max&&y>0&&y<baba)return {t,normal:norm(sub(add(oa,mul(d,t)),mul(ba,y/baba)))};}
 const x=sphereHit(o,d,a,r,max),y=sphereHit(o,d,b,r,x?.t??max);return y||x;
}
export class LightScene{
 constructor(){this.primitives=[];this.nodes=[];this.data=new Float32Array(1024*8*4);this.probes=new Float32Array(20*15*4);this.probeCursor=0;this.probeReady=false;this.pendingProbes=0;this.probeBounds={min:[-10,.22,-10],max:[10,4.5,10]};}
 build(frame,options){
  const p=[];const box=(c,h,color,rough=.8,yaw=0,type=2)=>p.push({type,a:c,b:h,extra:yaw,color,rough});const sphere=(c,r,color,rough=.7)=>p.push({type:1,a:c,b:[r,r,r],extra:r,color,rough});
  const yard=options.scene===8,extent=yard?12:3.6;
  box([0,-.085,0],[extent,.085,extent],[.32,.36,.40]);
  if(yard)box([0,.003,0],[1.7,.003,11.9],[.18,.21,.24]);
  if(options.scene===1)box([0,.8,-1.25],[1.7,.8,.12],[.48,.52,.50]);
  if(options.scene===2)box([1.85,.3,0],[1,.3,.9],[.48,.52,.5],.9,0,5);
  if(options.scene===3)for(let i=0;i<4;i++)box([1.15+i*.35,(i+1)*.09,0],[.175,(i+1)*.09,.9],[.45,.5,.46]);
  if(options.scene>=4&&options.scene<=7){let height=options.scene===5?0:options.scene===6?.18+Math.sin(options.time*4)*.055:.5;box([0,height-.03,0],[3.6,.03,3.6],[.35,.42,.43],.35);}
  for(let i=0;i<(options.fixtures?.length||0);i+=5){const kind=options.fixtures[i],at=Array.from(options.fixtures.slice(i+1,i+4)),s=options.fixtures[i+4];const piece=(c,h,color=[.42,.46,.49],rough=.9,type=2)=>box(add(at,mul(c,s)),mul(h,s),color,rough,0,type);
   if(kind===0)for(let step=0;step<8;step++)piece([0,(step+1)*.09,-1.4+step*.4],[1,(step+1)*.09,.2]);
   if(kind===1)piece([0,.6,0],[1,.6,1.6],[.42,.46,.49],.9,4);
   if(kind===2)piece([0,.6,0],[1.3,.6,1.1]);if(kind===3)piece([0,.45,0],[1.2,.45,.23]);if(kind===5)piece([0,1.1,0],[1.8,1.1,.16]);
   if(kind===4){piece([0,.83,0],[1,.07,.55],[.44,.28,.14]);for(const x of [-.85,.85])for(const z of [-.4,.4])piece([x,.4,z],[.055,.4,.055],[.21,.27,.3],.5);}
  }
  if(options.car?.[0]){const c=options.car,yaw=c[4],base=[c[1],c[2]-.72,c[3]],part=(at,h,color,rough)=>box(add(base,rotate(at,-yaw)),h,color,rough,yaw);part([0,.62,0],[.88,.25,2.12],[.16,.29,.36],.28);part([0,1.18,-.05],[.75,.30,1.05],[.075,.14,.19],.15);part([0,1.49,-.13],[.75,.035,.66],[.16,.29,.36],.28);for(const x of [-.87,.87])for(const z of [-1.35,1.35])sphere(add(base,rotate([x,.34,z],-yaw)),.34,[.035,.04,.05],.85);}
  const character=f=>{const pos=i=>Array.from(f.slice(i*7,i*7+3));for(let i=0;i<16;i++)sphere(pos(i),Math.max(.065,f[i*7+3]),[.66,.49,.26],.55);for(const [a,b,r]of LINKS)p.push({type:3,a:pos(a),b:pos(b),extra:r,color:[.60,.45,.25],rough:.65});};character(frame);for(let i=0;i<(options.others?.length||0);i+=112)character(options.others.subarray(i,i+112));
  const colors=[[.61,.25,.13],[.67,.71,.69],[.61,.40,.19],[.25,.37,.36],[.86,.37,.09],[.71,.59,.29]];
  for(let i=0;i<(options.props?.length||0);i+=12){const q=options.props,kind=q[i],at=Array.from(q.slice(i+1,i+4));if(kind<2)sphere(at,q[i+7],colors[kind],kind===1?.16:.8);else box(at,Array.from(q.slice(i+4,i+7)),colors[kind],kind===3?.35:.85);}
  for(const shape of p){if(shape.type===3){shape.min=shape.a.map((v,i)=>Math.min(v,shape.b[i])-shape.extra);shape.max=shape.a.map((v,i)=>Math.max(v,shape.b[i])+shape.extra);}else{let h=shape.b;if(shape.type!==1){const c=Math.abs(Math.cos(shape.extra)),s=Math.abs(Math.sin(shape.extra));h=[c*h[0]+s*h[2],h[1],s*h[0]+c*h[2]];}shape.min=sub(shape.a,h);shape.max=add(shape.a,h);}}
  this.primitives=p;this.nodes=[];
  const build=list=>{const node={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity],shape:null,escape:0};for(const q of list)for(let a=0;a<3;a++){node.min[a]=Math.min(node.min[a],q.min[a]);node.max[a]=Math.max(node.max[a],q.max[a]);}const index=this.nodes.length;this.nodes.push(node);if(list.length===1)node.shape=list[0];else{const ext=sub(node.max,node.min),axis=ext.indexOf(Math.max(...ext));list.sort((a,b)=>(a.min[axis]+a.max[axis])-(b.min[axis]+b.max[axis]));const middle=list.length>>1;build(list.slice(0,middle));build(list.slice(middle));}node.escape=this.nodes.length;return index;};build([...p]);
  if(this.nodes.length>1024)throw Error('Lighting scene exceeds its 1024-node budget.');
  for(let i=0;i<this.nodes.length;i++){const node=this.nodes[i],q=node.shape,k=i*32;this.data.set([...node.min,q?.type??0,...node.max,node.escape],k);if(q){this.data.set([...q.a,q.extra,...q.b,0,...q.color,q.rough],k+8);}}
  const nextBounds=yard?{min:[-10,.22,-10],max:[10,4.5,10]}:{min:[-3.5,.22,-3.5],max:[3.5,4.5,3.5]};if(this.probeBounds.max[0]!==nextBounds.max[0])this.probeReady=false;this.probeBounds=nextBounds;
 }
 hit(o,d,max=80){let best=null,index=0;while(index<this.nodes.length){const node=this.nodes[index];let near=0,far=best?.t??max;for(let a=0;a<3;a++){if(Math.abs(d[a])<1e-8){if(o[a]<node.min[a]||o[a]>node.max[a]){far=-1;break;}}else{const t0=(node.min[a]-o[a])/d[a],t1=(node.max[a]-o[a])/d[a];near=Math.max(near,Math.min(t0,t1));far=Math.min(far,Math.max(t0,t1));}}if(near>far){index=node.escape;continue;}const q=node.shape;if(q){const limit=best?.t??max;let h=q.type===1?sphereHit(o,d,q.a,q.extra,limit):q.type===3?capsuleHit(o,d,q.a,q.b,q.extra,limit):boxHit(o,d,q.a,q.b,q.extra,limit,q.type===4?1:q.type===5?2:0);if(h)best={...h,color:q.color,rough:q.rough,point:add(o,mul(d,h.t))};}index++;}return best;}
 sky(d,settings){const preset=LIGHT_PRESETS[settings.environment];const up=Math.max(0,d[1]);return preset.sky.map((c,i)=>(c*(.25+.75*up)+(1-up)*[.12,.11,.10][i]) * preset.skyPower);}
 sun(settings){const az=settings.sunAzimuth*Math.PI/180,el=settings.sunElevation*Math.PI/180;return [Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)];}
 updateProbes(settings,full=false){const sun=this.sun(settings),preset=LIGHT_PRESETS[settings.environment],count=!this.probeReady||full?75:this.pendingProbes>0?10:5;this.pendingProbes=Math.max(0,this.pendingProbes-count);
  for(let sample=0;sample<count;sample++){const index=this.probeCursor++%75,x=index%5,z=Math.floor(index/5)%5,y=Math.floor(index/25),at=[this.probeBounds.min[0]+(this.probeBounds.max[0]-this.probeBounds.min[0])*x/4,[.22,1.5,4.5][y],this.probeBounds.min[2]+(this.probeBounds.max[2]-this.probeBounds.min[2])*z/4],coeff=Array.from({length:4},()=>[0,0,0]);
   for(const d of DIRECTIONS){const h=this.hit(at,d);let radiance;
    if(h){const origin=add(h.point,mul(h.normal,.025)),noL=Math.max(0,dot(h.normal,sun)),visible=noL>0&&!this.hit(origin,sun,60)?1:0;const skyRay=norm(add(h.normal,[.13,.35,.07])),skyOpen=!this.hit(origin,skyRay,30);const bounce=this.sky(h.normal,settings);radiance=h.color.map((c,i)=>c*(preset.sun[i]*settings.sunPower*noL*visible/Math.PI+(skyOpen?bounce[i]*.7:0)));}
    else radiance=this.sky(d,settings);
    for(let channel=0;channel<3;channel++){coeff[0][channel]+=radiance[channel]/DIRECTIONS.length;for(let axis=0;axis<3;axis++)coeff[axis+1][channel]+=radiance[channel]*d[axis]/DIRECTIONS.length;}
   }
   const row=y*5+z;for(let c=0;c<4;c++)this.probes.set([...coeff[c],1],(row*20+x*4+c)*4);
  }this.probeReady=true;
 }
}
