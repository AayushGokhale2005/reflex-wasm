// An articulated crash-test mannequin, authored as reproducible WebGL geometry.
// All frames follow the simulated joints; no animation clips or model downloads.
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>mul(a,1/(Math.hypot(...a)||1));

// Elliptical lofts provide anatomical silhouettes instead of uniform cylinders.
function loft(profile,segments=28){
 const rings=profile.map(([y,rx,rz,z=0])=>Array.from({length:segments},(_,j)=>{let a=j*2*Math.PI/segments;return [rx*Math.cos(a),y,rz*Math.sin(a)+z];}));
 return surface(rings);
}
function surface(rings){
 const segments=rings[0].length;
 const normals=rings.map((ring,i)=>ring.map((point,j)=>{
  let tangent=sub(ring[(j+1)%segments],ring[(j+segments-1)%segments]);
  let axial=sub(rings[Math.min(i+1,rings.length-1)][j],rings[Math.max(0,i-1)][j]);
  return norm(cross(axial,tangent));
 }));
 let vertices=[];
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<segments;j++){
  let next=(j+1)%segments;
  for(let [a,b] of [[i,j],[i+1,j],[i+1,next],[i,j],[i+1,next],[i,next]])vertices.push(...rings[a][b],...normals[a][b]);
 }
 const center=ring=>mul(ring.reduce((a,p)=>add(a,p),[0,0,0]),1/segments);
 for(let [i,sign] of [[0,-1],[rings.length-1,1]]){
  const c=center(rings[i]),near=center(rings[i===0?1:i-1]),normal=norm(sub(c,near));
  for(let j=0;j<segments;j++){const a=rings[i][j],b=rings[i][(j+1)%segments];for(let p of (sign<0?[c,a,b]:[c,b,a]))vertices.push(...p,...normal);}
 }
 return vertices;
}

function nose(){
 const points=[[-1,-1,0],[1,-1,0],[.38,1,0],[-.38,1,0],[0,-.65,1.3],[0,.85,.25]];
 let out=[];for(let ids of [[0,1,4],[0,4,5],[0,5,3],[1,2,5],[1,5,4],[3,5,2]]){let [a,b,c]=ids.map(i=>points[i]),n=norm(cross(sub(b,a),sub(c,a)));for(let p of [a,b,c])out.push(...p,...n);}return out;
}
export const characterMeshes={
 torso:loft([[-.5,.68,.78],[-.34,.67,.83],[-.13,.80,.95],[.10,.94,1],[.27,1,.96],[.40,.92,.77],[.5,.57,.58]]),
 pelvis:loft([[-.5,.48,.62],[-.34,.80,.88],[-.04,1,1],[.30,.94,.9],[.5,.78,.74]]),
 head:loft([[-.5,.40,.58,.08],[-.40,.65,.82,.08],[-.23,.85,.94,.06],[.02,.98,1,0],[.25,1,.97,-.02],[.42,.73,.72,-.02],[.5,.08,.08,0]],32),
 upperArm:loft([[-.5,.65,.68],[-.36,.94,.96],[-.10,1,1],[.20,.82,.88],[.40,.67,.7],[.5,.56,.58]]),
 forearm:loft([[-.5,.78,.8],[-.29,1,1],[.04,.92,.9],[.32,.64,.63],[.5,.49,.5]]),
 thigh:loft([[-.5,.86,.9],[-.28,1,1],[.02,.94,.91],[.28,.79,.75],[.5,.59,.58]]),
 calf:loft([[-.5,.72,.75],[-.26,1,1],[.02,.94,.96],[.28,.64,.65],[.5,.46,.49]]),
 nose:nose()
};

export function drawCharacter(renderer,frame,options){
 const p=i=>Array.from(frame.slice(i*7,i*7+3));
 let up=norm(sub(p(2),p(0))),right=norm(sub(p(7),p(4))),front=norm(cross(right,up));
 if(Math.hypot(...front)<.2)front=[0,0,1];right=norm(cross(up,front));
 const shell=[.72,.57,.37,1],rubber=[.18,.21,.16,1],metal=[.56,.59,.52,1],sole=[.15,.18,.13,1];
 const color=(base,indices)=>{
  let injury=Math.max(...indices.map(i=>options.injury[i]||0));
  let selected=indices.includes(options.selected)? .14:0;
  return base.map((v,i)=>i===3?1:v*(1-injury*.65-selected)+[.59,.23,.14][i]*injury*.65+[.93,.69,.31][i]*selected);
 };
 const matrix=(center,axes,scale)=>new Float32Array([...mul(axes[0],scale[0]),0,...mul(axes[1],scale[1]),0,...mul(axes[2],scale[2]),0,...center,1]);
 const draw=(mesh,center,axes,scale,c,material=0)=>renderer.draw(mesh,matrix(center,axes,scale),c,0,material);
 const bodyAxes=[right,up,front];
 const offset=(center,x,y,z,axes=bodyAxes)=>add(center,add(mul(axes[0],x),add(mul(axes[1],y),mul(axes[2],z))));
 const frameFor=(a,b)=>{
  let y=norm(sub(b,a)),z=sub(front,mul(y,dot(front,y)));
  if(Math.hypot(...z)<.2)z=sub(right,mul(y,dot(right,y)));
  z=norm(z);return [norm(cross(y,z)),y,z];
 };
 const segment=(mesh,a,b,rx,rz,c)=>{const axes=frameFor(a,b);draw(mesh,mul(add(a,b),.5),axes,[rx,Math.hypot(...sub(b,a)),rz],c);};
 const joint=(center,axes,scale,c=rubber)=>draw('sphere',center,axes,scale,c);

 const torsoA=offset(p(0),0,.025,0),torsoB=offset(p(2),0,-.035,0),chest=p(1);
 const lowerUp=norm(sub(chest,torsoA)),upperUp=norm(sub(torsoB,chest));
 const frameAt=u=>{
  const t=Math.max(0,Math.min(1,(u-.4)/.5)),weight=t*t*(3-2*t)*.76;
  const y=norm(add(mul(lowerUp,1-weight),mul(upperUp,weight)));
  let z=norm(sub(front,mul(y,dot(front,y))));if(Math.hypot(...z)<.2)z=frameFor(torsoA,torsoB)[2];
  return [norm(cross(y,z)),y,z];
 };
 const profile=[[0,.175,.120],[.12,.177,.128],[.32,.200,.145],[.50,.236,.156],[.65,.265,.156],[.78,.258,.147],[.91,.197,.112],[1,.076,.072]];
 const rings=profile.map(([u,rx,rz])=>{
  const center=u<=.65?add(torsoA,mul(sub(chest,torsoA),u/.65)):add(chest,mul(sub(torsoB,chest),(u-.65)/.35)),axes=frameAt(u);
  return Array.from({length:28},(_,j)=>offset(center,rx*Math.cos(j*Math.PI/14),0,rz*Math.sin(j*Math.PI/14),axes));
 });
 renderer.updateMesh('torso',surface(rings));
 draw('torso',[0,0,0],[[1,0,0],[0,1,0],[0,0,1]],[1,1,1],color(shell,[0,1]));
 const chestAxes=frameAt(.65);
 draw('pelvis',offset(p(0),0,-.045,0),bodyAxes,[.218,.22,.137],color(shell,[0,10,13]));
 // Flexible waist seal and collar distinguish the shell from the inner skeleton.
 draw('drum',offset(p(0),0,.07,0),bodyAxes,[.165,.038,.126],rubber,1);
 segment('drum',offset(p(2),0,-.09,0),offset(p(2),0,.03,0),.055,.053,rubber);
 const headAxes=frameFor(p(2),p(3));
 draw('head',p(3),headAxes,[.123,.30,.118],color(shell,[3]));
 draw('nose',offset(p(3),0,-.006,.111,headAxes),headAxes,[.018,.031,.028],color(shell,[3]));
 for(let sign of [-1,1]){
  joint(offset(p(3),sign*.126,-.005,-.006,headAxes),headAxes,[.013,.031,.023],color(shell,[3]));
  draw('cube',offset(p(3),sign*.044,.031,.119,headAxes),headAxes,[.023,.0055,.0035],rubber);
  draw('cube',offset(p(3),sign*.044,.049,.118,headAxes),headAxes,[.026,.003,.004],color(shell,[3]));
 }
 draw('cube',offset(p(3),0,-.059,.117,headAxes),headAxes,[.026,.0028,.0028],rubber);
 // Rectangular calibration marks are physical paint, not UI status dots.
 draw('cube',offset(p(1),0,.008,.159,chestAxes),chestAxes,[.055,.044,.003],rubber);
 draw('cube',offset(p(1),0,.008,.163,chestAxes),chestAxes,[.037,.004,.0015],[.87,.79,.6,1]);
 draw('cube',offset(p(1),0,.008,.163,chestAxes),chestAxes,[.004,.028,.0015],[.87,.79,.6,1]);

 for(let [shoulder,elbow,hand,sign] of [[4,5,6,-1],[7,8,9,1]]){
  const upperAxes=frameFor(p(shoulder),p(elbow)),lowerAxes=frameFor(p(elbow),p(hand));
  joint(offset(p(shoulder),0,.015,0),upperAxes,[.093,.108,.087],color(shell,[shoulder]));
  segment('upperArm',p(shoulder),p(elbow),.081,.077,color(shell,[shoulder,elbow]));
  joint(p(elbow),lowerAxes,[.054,.06,.053],color(rubber,[elbow]));
  segment('forearm',p(elbow),p(hand),.064,.06,color(shell,[elbow,hand]));
  joint(p(hand),lowerAxes,[.035,.028,.033],rubber);
  const handAxes=lowerAxes,handCenter=offset(p(hand),0,.041,0,handAxes);
  joint(handCenter,handAxes,[.044,.055,.025],color(shell,[hand]));
  for(let [x,length] of [[-.030,.038],[-.010,.049],[.011,.046],[.030,.033]]){
   let base=offset(handCenter,x,.039,.001,handAxes),tip=offset(base,0,length,.012,handAxes);
   segment('forearm',base,tip,.0085,.009,color(shell,[hand]));joint(tip,handAxes,[.007,.009,.007],color(shell,[hand]));
  }
  const thumbA=offset(handCenter,sign*.034,-.01,.006,handAxes),thumbB=offset(handCenter,sign*.055,.025,.025,handAxes);
  segment('forearm',thumbA,thumbB,.012,.010,color(shell,[hand]));joint(thumbB,handAxes,[.01,.011,.01],color(shell,[hand]));
  // Small metal hinge pins sit inside the elbow shell.
  joint(offset(p(elbow),-sign*.052,0,0,upperAxes),upperAxes,[.007,.017,.017],metal);
 }
 for(let [hip,knee,foot,sign] of [[10,11,12,-1],[13,14,15,1]]){
  const upperAxes=frameFor(p(hip),p(knee)),lowerAxes=frameFor(p(knee),p(foot));
  joint(p(hip),upperAxes,[.074,.076,.078],rubber);
  segment('thigh',p(hip),p(knee),.108,.10,color(shell,[hip,knee]));
  joint(p(knee),lowerAxes,[.064,.066,.064],color(rubber,[knee]));
  segment('calf',p(knee),p(foot),.081,.075,color(shell,[knee,foot]));
  joint(offset(p(knee),-sign*.061,0,0,upperAxes),upperAxes,[.007,.018,.018],metal);
  // Orient the boots with the body heading and lower leg, rather than world axes.
  const bootUp=mul(lowerAxes[1],-1),bootFront=lowerAxes[2],bootRight=norm(cross(bootUp,bootFront)),axes=[bootRight,bootUp,bootFront];
  const boot=offset(p(foot),0,-.024,.042,axes);
  joint(offset(boot,0,.005,.017,axes),axes,[.10,.072,.158],color(sole,[foot]));
  draw('cube',offset(boot,0,-.044,.017,axes),axes,[.095,.016,.145],sole);
  joint(offset(p(foot),0,.05,-.018,axes),axes,[.05,.068,.061],color(rubber,[foot]));
  for(let h of [0,.021,.042])draw('cube',offset(boot,0,.060,h+.016,axes),axes,[.036,.003,.004],[.57,.61,.50,1]);
 }
}
