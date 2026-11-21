// GLSL ES 1.00: portable raster shading, packed shadow maps and software BVH rays.
export const surfaceVertex=`
attribute vec3 position;attribute vec3 normal;
uniform mat4 model,vp,lightVP;uniform mat3 normalMatrix;
varying vec3 world,local,n;varying vec4 shadowPosition;
void main(){vec4 p=model*vec4(position,1.);world=p.xyz;local=position;n=normalize(normalMatrix*normal);shadowPosition=lightVP*vec4(world+n*.018,1.);gl_Position=vp*p;}`;
export const surfaceFragment=`
precision highp float;
varying vec3 world,local,n;varying vec4 shadowPosition;
uniform vec4 color;uniform float grid,material,roughness,metallic,giEnabled,rayEnabled,shadowEnabled,fogEnabled,shaderMode,exposure,quality,unlitOverlay;
uniform vec3 eye,sunDirection,sunColor,skyColor,fogColor,probeMin,probeMax;uniform float sunPower,skyPower,shadowTexel,nodeCount,hasFloat;
uniform sampler2D metal,shadowMap,probeMap,sceneData;
const float PI=3.14159265;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 sky(vec3 d){float u=max(0.,d.y);return (skyColor*(.25+.75*u)+(1.-u)*vec3(.12,.11,.10))*skyPower;}
vec4 datum(float index,float column){return texture2D(sceneData,vec2((column+.5)/8.,(index+.5)/1024.));}
vec3 rotateY(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z);}
vec2 sphereRay(vec3 ro,vec3 rd,vec3 c,float r){vec3 oc=ro-c;float b=dot(oc,rd),h=b*b-dot(oc,oc)+r*r;if(h<0.)return vec2(-1.);float t=-b-sqrt(h);if(t<.005)t=-b+sqrt(h);return vec2(t,0.);}
vec2 boundsRay(vec3 ro,vec3 rd,vec3 lo,vec3 hi){vec3 safe=vec3(rd.x>=0.?max(rd.x,.000001):min(rd.x,-.000001),rd.y>=0.?max(rd.y,.000001):min(rd.y,-.000001),rd.z>=0.?max(rd.z,.000001):min(rd.z,-.000001));vec3 a=(lo-ro)/safe,b=(hi-ro)/safe;return vec2(max(max(min(a.x,b.x),min(a.y,b.y)),min(a.z,b.z)),min(min(max(a.x,b.x),max(a.y,b.y)),max(a.z,b.z)));}
bool planeClip(vec3 p,vec3 d,vec3 normal,float offset,inout float near,inout float far,inout vec3 nearN,inout vec3 farN){float den=dot(normal,d),dist=offset-dot(normal,p);if(abs(den)<.000001)return dist>=0.;float t=dist/den;if(den<0.){if(t>near){near=t;nearN=normal;}}else if(t<far){far=t;farN=normal;}return near<=far;}
float boxRay(vec3 ro,vec3 rd,vec3 c,vec3 halfSize,float yaw,float shapeType,out vec3 hitNormal){vec3 p=rotateY(ro-c,yaw),d=rotateY(rd,yaw);float near=-100000.,far=100000.;vec3 a=vec3(0.,1.,0.),b=a;bool ok=true;
 ok=ok&&planeClip(p,d,vec3(1.,0.,0.),halfSize.x,near,far,a,b);ok=ok&&planeClip(p,d,vec3(-1.,0.,0.),halfSize.x,near,far,a,b);ok=ok&&planeClip(p,d,vec3(0.,1.,0.),halfSize.y,near,far,a,b);ok=ok&&planeClip(p,d,vec3(0.,-1.,0.),halfSize.y,near,far,a,b);ok=ok&&planeClip(p,d,vec3(0.,0.,1.),halfSize.z,near,far,a,b);ok=ok&&planeClip(p,d,vec3(0.,0.,-1.),halfSize.z,near,far,a,b);if(shapeType>3.5)ok=ok&&planeClip(p,d,shapeType>4.5?vec3(-.3,1.,0.):vec3(0.,1.,-.375),0.,near,far,a,b);hitNormal=normalize(rotateY(near>.005?a:b,-yaw));return ok&&far>.005?(near>.005?near:far):-1.;}
float capsuleRay(vec3 ro,vec3 rd,vec3 a,vec3 b,float radius,out vec3 hitNormal){vec3 ba=b-a,oa=ro-a;float baba=dot(ba,ba),bard=dot(ba,rd),baoa=dot(ba,oa),rdoa=dot(rd,oa),A=baba-bard*bard,B=baba*rdoa-baoa*bard,C=baba*dot(oa,oa)-baoa*baoa-radius*radius*baba,h=B*B-A*C;
 if(h>=0.&&abs(A)>.000001){float t=(-B-sqrt(h))/A,y=baoa+t*bard;if(t>.005&&y>0.&&y<baba){hitNormal=normalize(oa+t*rd-ba*y/baba);return t;}}
 float t=sphereRay(ro,rd,a,radius).x,u=sphereRay(ro,rd,b,radius).x;if(t<.005||(u>.005&&u<t)){t=u;hitNormal=normalize(ro+rd*t-b);}else hitNormal=normalize(ro+rd*t-a);return t;}
struct Hit{float t;vec3 normal;vec3 albedo;float rough;};
Hit trace(vec3 ro,vec3 rd,float maxDistance){Hit hit;hit.t=maxDistance;hit.normal=vec3(0.,1.,0.);hit.albedo=vec3(0.);hit.rough=1.;float index=0.;
 for(int step=0;step<1024;step++){if(index>=nodeCount)break;vec4 low=datum(index,0.),high=datum(index,1.);vec2 interval=boundsRay(ro,rd,low.xyz,high.xyz);if(interval.y<max(0.,interval.x)||interval.x>hit.t){index=high.w;continue;}
  if(low.w>.5){vec4 a=datum(index,2.),b=datum(index,3.),surface=datum(index,4.);vec3 normal;float distance=-1.;if(low.w<1.5){distance=sphereRay(ro,rd,a.xyz,a.w).x;normal=normalize(ro+rd*distance-a.xyz);}else if(low.w<2.5||low.w>3.5)distance=boxRay(ro,rd,a.xyz,b.xyz,a.w,low.w,normal);else distance=capsuleRay(ro,rd,a.xyz,b.xyz,a.w,normal);
   if(distance>.005&&distance<hit.t){hit.t=distance;hit.normal=normal;hit.albedo=surface.rgb;hit.rough=surface.a;}}
  index+=1.;
 }return hit;}
vec3 probe(vec3 cell,vec3 normal){vec2 uv=vec2((cell.x*4.+.5)/20.,(cell.y*5.+cell.z+.5)/15.);vec3 l0=texture2D(probeMap,uv).rgb,lx=texture2D(probeMap,uv+vec2(1./20.,0.)).rgb,ly=texture2D(probeMap,uv+vec2(2./20.,0.)).rgb,lz=texture2D(probeMap,uv+vec2(3./20.,0.)).rgb;if(hasFloat<.5){l0=(l0-.5)*4.;lx=(lx-.5)*4.;ly=(ly-.5)*4.;lz=(lz-.5)*4.;}return max(vec3(.005),l0+2.*(lx*normal.x+ly*normal.y+lz*normal.z));}
vec3 irradiance(vec3 at,vec3 normal){if(giEnabled<.5)return vec3(.025);
 vec3 cell=clamp((at-probeMin)/(probeMax-probeMin),0.,.9999)*vec3(4.,2.,4.); // Y probes at .22, 1.5 and 4.5 meters.
 cell.y=at.y<1.5?clamp((at.y-.22)/1.28,0.,1.):1.+clamp((at.y-1.5)/3.,0.,.9999);
 vec3 base=floor(cell),f=fract(cell);if(quality<.5)return probe(min(vec3(4.,2.,4.),floor(cell+.5)),normal);
 vec3 e1,e2;float a,b,c;
 if(f.x>=f.y&&f.x>=f.z){e1=vec3(1.,0.,0.);a=f.x;if(f.y>=f.z){e2=vec3(0.,1.,0.);b=f.y;c=f.z;}else{e2=vec3(0.,0.,1.);b=f.z;c=f.y;}}
 else if(f.y>=f.z){e1=vec3(0.,1.,0.);a=f.y;if(f.x>=f.z){e2=vec3(1.,0.,0.);b=f.x;c=f.z;}else{e2=vec3(0.,0.,1.);b=f.z;c=f.x;}}
 else{e1=vec3(0.,0.,1.);a=f.z;if(f.x>=f.y){e2=vec3(1.,0.,0.);b=f.x;c=f.y;}else{e2=vec3(0.,1.,0.);b=f.y;c=f.x;}}
 return probe(base,normal)*(1.-a)+probe(base+e1,normal)*(a-b)+probe(base+e1+e2,normal)*(b-c)+probe(base+vec3(1.),normal)*c;}
float unpackDepth(vec4 encodedDepth){return dot(encodedDepth,vec4(1.,1./255.,1./65025.,1./16581375.));}
float rasterShadow(){vec3 p=shadowPosition.xyz/shadowPosition.w*.5+.5;if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.)return 1.;float visible=0.,bias=.00065+.001*(1.-max(0.,dot(normalize(n),sunDirection)));
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float depth=unpackDepth(texture2D(shadowMap,p.xy+vec2(float(x),float(y))*shadowTexel));visible+=p.z-bias<=depth?1.:0.;}return visible/9.;}
float visibility(vec3 at,vec3 normal){if(shadowEnabled<.5)return 1.;if(rayEnabled<.5)return rasterShadow();vec3 origin=at+normal*.035;Hit h=trace(origin,sunDirection,60.);if(quality<1.5)return h.t<59.99?0.:1.;vec3 jitter=normalize(sunDirection+vec3(.012,0.,-.009));Hit b=trace(origin,jitter,60.);return (float(h.t>59.99)+float(b.t>59.99))*.5;}
vec3 fresnel(float cosine,vec3 f0){return f0+(1.-f0)*pow(1.-cosine,5.);}
vec3 shade(vec3 albedo,vec3 normal,vec3 view,float rough,float metalness){float nl=max(0.,dot(normal,sunDirection)),nv=max(.001,dot(normal,view));vec3 halfVector=normalize(view+sunDirection);float nh=max(0.,dot(normal,halfVector)),vh=max(0.,dot(view,halfVector));float a=rough*rough,a2=a*a,D=a2/(PI*pow(nh*nh*(a2-1.)+1.,2.)+.0001),k=pow(rough+1.,2.)/8.;float G=nv/(nv*(1.-k)+k)*nl/(nl*(1.-k)+k);vec3 F=fresnel(vh,mix(vec3(.04),albedo,metalness));vec3 brdf=(1.-F)*(1.-metalness)*albedo/PI+D*G*F/(4.*nv*max(nl,.001)+.0001);
 float shadow=visibility(world,normal);vec3 diffuse=irradiance(world,normal)*albedo*(1.-metalness);vec3 reflection=sky(reflect(-view,normal));
 if(rayEnabled>.5&&rough<.68){Hit h=trace(world+normal*.04,normalize(reflect(-view,normal)),45.);if(h.t<44.99){vec3 point=world+normal*.04+normalize(reflect(-view,normal))*h.t;float lit=max(0.,dot(h.normal,sunDirection));Hit blocker=trace(point+h.normal*.035,sunDirection,60.);reflection=h.albedo*(irradiance(point,h.normal)+sunColor*sunPower*lit*(blocker.t>59.99?1.:0.)/PI);}}
 vec3 envF=fresnel(nv,mix(vec3(.04),albedo,metalness));return brdf*sunColor*sunPower*nl*shadow+diffuse+reflection*envF*(1.-rough*.75);}
void main(){vec3 normal=normalize(n),view=normalize(eye-world),albedo=color.rgb;float rough=roughness,metalness=metallic;
 if(material>1.5&&material<2.5)albedo*=.9+.13*texture2D(metal,local.xy*.5+.5).rgb;
 if(material>.5&&material<1.5){albedo*=.94+.06*noise(local.xy*80.);rough=.78;}
 if(material>2.5&&material<3.5){albedo*=.87+.13*sin(local.y*65.+noise(local.xy*4.)*8.);rough=.85;}
 if(material>3.5&&material<4.5)albedo*=.95+.05*noise(local.xy*70.);
 if(material>4.5&&material<5.5)albedo*=.84+.16*noise(local.xy*110.);
 if(material>5.5){albedo*=.97+.03*noise(world.xz*40.);rough=.9;}
 if(grid>.5){vec2 q=abs(fract(world.xz*2.+.5)-.5);float line=1.-smoothstep(.007,.018,min(q.x,q.y));albedo=mix(albedo,vec3(.51,.56,.63),line*.24);}
 if(shaderMode>.5&&shaderMode<1.5){albedo=vec3(.52,.56,.61);rough=.8;metalness=0.;}
 vec3 radiance;if(shaderMode>1.5&&shaderMode<2.5)radiance=normal*.5+.5;else if(shaderMode>2.5||unlitOverlay>.5)radiance=albedo;else radiance=shade(albedo,normal,view,max(.065,rough),metalness);
 if(fogEnabled>.5&&shaderMode<1.5&&unlitOverlay<.5){float distance=length(eye-world),heightFactor=exp(-max(0.,world.y)*.22),fog=(1.-exp(-distance*.012*heightFactor))*.55;radiance=mix(radiance,fogColor,fog);}
 // Reversible HDR compression allows a portable RGBA8 scene target.
 gl_FragColor=vec4(max(vec3(0.),radiance)/(vec3(1.)+max(vec3(0.),radiance)),color.a);
}`;
export const shadowVertex=`attribute vec3 position;uniform mat4 model,lightVP;void main(){gl_Position=lightVP*model*vec4(position,1.);}`;
export const shadowFragment=`precision highp float;void main(){vec4 v=fract(gl_FragCoord.z*vec4(1.,255.,65025.,16581375.));v-=v.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=v;}`;
export const quadVertex=`attribute vec2 position;varying vec2 uv;void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}`;
export const postFragment=`precision highp float;varying vec2 uv;uniform sampler2D scene,bloom;uniform vec2 texel;uniform float exposure,bloomPower,debugView;
vec3 decode(vec3 c){return c/max(vec3(.004),1.-c);}float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture2D(scene,uv).rgb;vec3 n=texture2D(scene,uv+vec2(0.,texel.y)).rgb,s=texture2D(scene,uv-vec2(0.,texel.y)).rgb,e=texture2D(scene,uv+vec2(texel.x,0.)).rgb,w=texture2D(scene,uv-vec2(texel.x,0.)).rgb;float contrast=max(max(luma(n),luma(s)),max(luma(e),luma(w)))-min(min(luma(n),luma(s)),min(luma(e),luma(w)));if(contrast>max(.02,luma(c)*.08))c=mix(c,(n+s+e+w)*.25,.35);
 c=decode(c);if(debugView<.5){c+=texture2D(bloom,uv).rgb*bloomPower*2.;c=pow(film(c*exposure),vec3(1./2.2));float vignette=1.-.10*pow(length((uv-.5)*1.3),2.);c*=vignette;}gl_FragColor=vec4(c,1.);}`;
export const bloomFragment=`precision highp float;varying vec2 uv;uniform sampler2D source;uniform vec2 direction;uniform float extract;
void main(){vec3 c=texture2D(source,uv).rgb*.227027;c+=texture2D(source,uv+direction*1.384615).rgb*.316216;c+=texture2D(source,uv-direction*1.384615).rgb*.316216;c+=texture2D(source,uv+direction*3.230769).rgb*.070270;c+=texture2D(source,uv-direction*3.230769).rgb*.070270;if(extract>.5){c=c/max(vec3(.004),1.-c);c=max(vec3(0.),c-.85)/(1.+c);}gl_FragColor=vec4(c,1.);}`;
