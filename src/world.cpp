#include "reflex.h"
#include <algorithm>
namespace reflex {
static float limit(float x,float a,float b){return std::clamp(x,a,b);}
static Vec3 local(Vec3 d,float yaw){float c=std::cos(yaw),s=std::sin(yaw);return {c*d.x-s*d.z,d.y,s*d.x+c*d.z};}
static Vec3 world(Vec3 d,float yaw){return local(d,-yaw);}
void Simulation::rebuildFixtures(){
 boxes.clear();
 if(environment==1)boxes.push_back({{0,.8f,-1.25f},{1.7f,.8f,.12f}});
 if(environment==3)for(int i=0;i<4;i++)boxes.push_back({{1.15f+i*.35f,(i+1)*.09f,0},{.175f,(i+1)*.09f,.9f}});
 for(auto f:fixtures){auto box=[&](Vec3 p,Vec3 half){boxes.push_back({f.p+p*f.scale,half*f.scale});};
  if(f.kind==0)for(int i=0;i<8;i++)box({0,(i+1)*.09f,-1.4f+i*.4f},{1.0f,(i+1)*.09f,.2f});
  if(f.kind==2)box({0,.6f,0},{1.3f,.6f,1.1f});
  if(f.kind==3)box({0,.45f,0},{1.2f,.45f,.23f});
  if(f.kind==4){box({0,.83f,0},{1,.07f,.55f});for(float x:{-.85f,.85f})for(float z:{-.4f,.4f})box({x,.4f,z},{.055f,.4f,.055f});}
  if(f.kind==5)box({0,1.1f,0},{1.8f,1.1f,.16f});
 }
}
int Simulation::addFixture(int kind,Vec3 p,float scale){
 if(kind<0||kind>5||fixtures.size()>=32||!std::isfinite(p.length())||!std::isfinite(scale))return -1;
 fixtures.push_back({kind,{limit(p.x,-10,10),limit(p.y,0,4),limit(p.z,-10,10)},limit(scale,.5f,2.f)});rebuildFixtures();return int(fixtures.size())-1;
}
bool Simulation::editFixture(int index,Vec3 p,float scale){
 if(index<0||index>=int(fixtures.size())||!std::isfinite(p.length())||!std::isfinite(scale))return false;
 fixtures[index].p={limit(p.x,-10,10),limit(p.y,0,4),limit(p.z,-10,10)};fixtures[index].scale=limit(scale,.5f,2.f);rebuildFixtures();return true;
}
void Simulation::removeFixture(int i){if(i>=0&&i<int(fixtures.size())){fixtures.erase(fixtures.begin()+i);rebuildFixtures();}}
float Simulation::supportHeight(float x,float z,float ceiling,bool vehicleSurface) const {
 float h=terrainHeight(x,z);for(auto box:boxes){float top=box.center.y+box.half.y;if(std::abs(x-box.center.x)<box.half.x&&std::abs(z-box.center.z)<box.half.z&&top<=ceiling)h=std::max(h,top);}
 if(car.enabled&&vehicleSurface){Vec3 d=local({x-car.p.x,0,z-car.p.z},car.yaw);float top=car.p.y+(std::abs(d.z+.05f)<1.05f?.7f:.17f);if(std::abs(d.x)<.85f&&std::abs(d.z)<2.12f&&top<=ceiling)h=std::max(h,top);}
 return h;
}
void Simulation::placeSubject(Vec3 base){
 if(!std::isfinite(base.length()))return;
 base={limit(base.x,-10,10),limit(base.y,0,5),limit(base.z,-10,10)};
 Vec3 current=bodies[Pelvis].p-bodies[Pelvis].rest;offset(base-current);
 anchor={base.x,0,base.z};for(int i=0;i<2;i++){footAnchor[i]=bodies[i?RFoot:LFoot].rest+anchor;}
 for(auto &b:bodies)b.v={};stepPhase=1;
 if(base.y>.25f)transition(Falling);
}
void Simulation::setVehicle(bool enabled,Vec3 p,float yaw){
 if(!std::isfinite(p.length())||!std::isfinite(yaw))return;
 car={};car.enabled=enabled;car.p={limit(p.x,-9,9),std::max(.72f,p.y),limit(p.z,-9,9)};car.yaw=yaw;
}
void Simulation::drive(float throttle,float steer,float brake){
 if(!std::isfinite(throttle)||!std::isfinite(steer)||!std::isfinite(brake))return;
 car.throttle=limit(throttle,-1,1);car.steering=limit(steer,-1,1);car.brake=limit(brake,0,1);
}
void Simulation::updateVehicle(){
 threat=0;response=state==Recovering?5:state>=Falling?4:0;
 if(!car.enabled)return;
 if(!vehicleFollower){
 float previousSpeed=car.speed;
 float drag=.12f*car.speed+.016f*car.speed*std::abs(car.speed);
 car.speed+=(car.throttle*5.8f-drag)*dt;
 float braking=(car.brake*13.f+(std::abs(car.throttle)<.01f?.25f:0))*dt;
 car.speed=std::copysign(std::max(0.f,std::abs(car.speed)-braking),car.speed);
 car.speed=limit(car.speed,-7,18);
 car.yaw+=car.speed/2.7f*std::tan(car.steering*.48f)*dt;
 Vec3 forward={std::sin(car.yaw),0,std::cos(car.yaw)};
 car.v=forward*car.speed;car.p+=car.v*dt;
 float floor=terrainHeight(car.p.x,car.p.z);
 // Four support probes give the chassis a spring response on the ramp and stairs.
 float front=0,rear=0;for(float x:{-.7f,.7f}){
  Vec3 a=car.p+world({x,0,1.35f},car.yaw),b=car.p+world({x,0,-1.35f},car.yaw);
  front+=supportHeight(a.x,a.z,car.p.y+.4f,false)*.5f;rear+=supportHeight(b.x,b.z,car.p.y+.4f,false)*.5f;
 }
 float desired=.72f+std::max(floor,(front+rear)*.5f);
 // Vertical spring velocity is stored separately from horizontal velocity.
 car.v.y=(desired-car.p.y)*8;car.p.y+=car.v.y*dt;
 car.pitch+=(std::atan2(front-rear,2.7f)-(car.speed-previousSpeed)*.012f/dt-car.pitch)*dt*6;
 car.pitch=limit(car.pitch,-.35f,.35f);car.roll+=(-car.steering*car.speed*.012f-car.roll)*dt*6;
 car.wheel+=car.speed/.34f*dt;
 float wall=bounds()-2.3f;
 if(std::abs(car.p.x)>wall||std::abs(car.p.z)>wall){car.p.x=limit(car.p.x,-wall,wall);car.p.z=limit(car.p.z,-wall,wall);car.speed*=-.15f;}
 // Solid world faces stop the sedan. Traversable stair/ramp/platform tops use probes.
 for(auto f:fixtures)if(f.kind==3||f.kind==5){Vec3 d=car.p-f.p;float hx=f.kind==3?1.2f:1.8f,hz=f.kind==3?.23f:.16f;
  if(std::abs(d.x)<hx*f.scale+.8f&&std::abs(d.z)<hz*f.scale+1.7f){car.p+=forward*(-car.speed*dt*1.2f);car.speed*=-.1f;}}
 }
 Vec3 forward={std::sin(car.yaw),0,std::cos(car.yaw)};
 Vec3 delta=bodies[Pelvis].p-car.p;delta.y=0;float along=delta.dot(forward)*(car.speed>=0?1:-1),side=std::abs(local(delta,car.yaw).x);
 if(active&&protective&&std::abs(car.speed)>1&&along>1.6f&&along<6&&side<1.4f){threat=limit((6-along)/4,0,1);if(state<Falling){response=1;disturbance=std::max(disturbance,threat*.5f);impactDirection=forward;}}
}
void Simulation::collideVehicleProps(){
 if(!car.enabled)return;
 for(auto &p:props)for(auto box:{Box{{0,-.13f,0},{.88f,.30f,2.12f}},Box{{0,.40f,-.05f},{.75f,.30f,1.05f}}}){
  Vec3 d=local(p.p-car.p,car.yaw)-box.center,pen={box.half.x+p.half.x-std::abs(d.x),box.half.y+p.half.y-std::abs(d.y),box.half.z+p.half.z-std::abs(d.z)};
  float depth=std::min({pen.x,pen.y,pen.z});if(depth<=0)continue;
  Vec3 n=depth==pen.y?Vec3{0,d.y>=0?1.f:-1.f,0}:depth==pen.x?Vec3{d.x>=0?1.f:-1.f,0,0}:Vec3{0,0,d.z>=0?1.f:-1.f};n=world(n,car.yaw);p.p+=n*depth;if(n.y>.5f)p.contact=true;
  float closing=(p.v-car.v).dot(n);if(closing<0){float j=-(1+p.restitution)*closing/(1/p.mass+1/1350.f);p.v+=n*(j/p.mass);car.speed-=j*n.dot({std::sin(car.yaw),0,std::cos(car.yaw)})/1350.f;}
 }
}
void Simulation::collideVehicle(Particle &b){
 if(!car.enabled)return;
 // Hood, boot/chassis and roof volumes, in the vehicle's local frame.
 for(auto box:{Box{{0,-.13f,0},{.88f,.30f,2.12f}},Box{{0,.40f,-.05f},{.75f,.30f,1.05f}}}){
  Vec3 d=local(b.p-car.p,car.yaw)-box.center;
  Vec3 closest={limit(d.x,-box.half.x,box.half.x),limit(d.y,-box.half.y,box.half.y),limit(d.z,-box.half.z,box.half.z)};
  Vec3 n=d-closest;float len=n.length(),depth=b.radius-len;
  if(depth<=0)continue;
  if(len>1e-5f)n=n/len;
  else{Vec3 pen={box.half.x-std::abs(d.x),box.half.y-std::abs(d.y),box.half.z-std::abs(d.z)};
   float low=std::min({pen.x,pen.y,pen.z});depth=b.radius+low;
   n=low==pen.y?Vec3{0,d.y>=0?1.f:-1.f,0}:low==pen.x?Vec3{d.x>=0?1.f:-1.f,0,0}:Vec3{0,0,d.z>=0?1.f:-1.f};}
  n=world(n,car.yaw);b.p+=n*depth;if(n.y>.5f)b.contact=true;
  float incoming=(b.v-car.v).dot(n);
  if(incoming<-.35f){float j=-(1.08f)*incoming/(1/b.mass+1/1350.f);b.v+=n*(j/b.mass);
   Vec3 f={std::sin(car.yaw),0,std::cos(car.yaw)};car.speed-=j*n.dot(f)/1350.f;
   if(j>8){if(response!=2)car.hits++;response=2;reactToCollision(std::min(160.f,j),n,b.p);injury[&b-bodies.data()]=std::max(injury[&b-bodies.data()],std::min(.8f,j/180));}
  }
 }
}
}
