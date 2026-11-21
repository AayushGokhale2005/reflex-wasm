#include "reflex.h"
#include <algorithm>
#ifdef __EMSCRIPTEN__
#include <emscripten/emscripten.h>
#define API EMSCRIPTEN_KEEPALIVE
#else
#define API
#endif
static reflex::Simulation sim;
static std::array<reflex::Simulation,3> companions;
static int population=1;
static float others[3*reflex::Count*7];
static void contacts(reflex::Simulation &a,reflex::Simulation &b){
 for(auto &p:a.bodies)for(auto &q:b.bodies){auto d=q.p-p.p;float n=d.length(),r=p.radius+q.radius;if(n>=r||n<1e-6f)continue;auto normal=d/n;float inv=1/p.mass+1/q.mass;auto correction=normal*((r-n)/inv);p.p+=correction*(-1/p.mass);q.p+=correction/q.mass;
 float speed=(p.v-q.v).dot(normal);if(speed>0){float j=speed*1.1f/inv;p.v+=normal*(-j/p.mass);q.v+=normal*(j/q.mass);if(j>2){a.impulse(reflex::Chest,normal*-1,std::min(50.f,j));b.impulse(reflex::Chest,normal,std::min(50.f,j));}}
 }
}
static float adviceFrame[48];
static float frame[reflex::Count*7];
static float stats[32];
static float projectileFrame[reflex::Simulation::maxProjectiles*12];
static float hurtFrame[reflex::Count];
static float propFrame[reflex::Simulation::maxProps*12];
static float fixtureFrame[32*5],carFrame[16];
extern "C" {
API int reflex_add_fixture(int kind,float x,float y,float z,float scale){return sim.addFixture(kind,{x,y,z},scale);}
API void reflex_edit_fixture(int i,float x,float y,float z,float scale){sim.editFixture(i,{x,y,z},scale);}
API void reflex_remove_fixture(int i){sim.removeFixture(i);}
API int reflex_fixture_count(){return sim.fixtures.size();}
API float* reflex_fixtures(){for(size_t i=0;i<sim.fixtures.size();i++){auto f=sim.fixtures[i];int k=i*5;fixtureFrame[k]=f.kind;fixtureFrame[k+1]=f.p.x;fixtureFrame[k+2]=f.p.y;fixtureFrame[k+3]=f.p.z;fixtureFrame[k+4]=f.scale;}return fixtureFrame;}
API void reflex_vehicle(int enabled,float x,float y,float z,float yaw){sim.setVehicle(enabled!=0,{x,y,z},yaw);}
API void reflex_drive(float throttle,float steering,float brake){sim.drive(throttle,steering,brake);}
API float* reflex_car(){auto c=sim.car;carFrame[0]=c.enabled;carFrame[1]=c.p.x;carFrame[2]=c.p.y;carFrame[3]=c.p.z;carFrame[4]=c.yaw;carFrame[5]=c.speed;carFrame[6]=c.steering;carFrame[7]=c.wheel;carFrame[8]=c.pitch;carFrame[9]=c.roll;carFrame[10]=c.hits;carFrame[11]=sim.threat;return carFrame;}
API void reflex_move_subject(float x,float y,float z){sim.placeSubject({x,y,z});}
API void reflex_edit_prop(int i,float x,float y,float z){if(i>=0&&i<int(sim.props.size())&&std::isfinite(x)&&std::isfinite(y)&&std::isfinite(z)){auto &p=sim.props[i];p.p={std::clamp(x,-10.f,10.f),std::clamp(y,p.half.y,6.f),std::clamp(z,-10.f,10.f)};p.v={};}}
API void reflex_remove_prop(int i){if(i>=0&&i<int(sim.props.size()))sim.props.erase(sim.props.begin()+i);}
API float* reflex_brain_weights(){return sim.brainWeights.data();}
API int reflex_brain_weight_count(){return sim.weightCount;}
API void reflex_brain_mode(int enabled){sim.neural=enabled!=0;sim.brainTick=0;sim.motors.fill(0);}
API void reflex_goal_clear(){sim.goalTracking=false;sim.goal={};}
API void reflex_goal(float x,float z){sim.goalTracking=true;sim.goal={std::isfinite(x)?std::clamp(x,-3.f,3.f):0,0,std::isfinite(z)?std::clamp(z,-3.f,3.f):0};}
API float* reflex_observe(){sim.observe();return sim.observation.data();}
API float* reflex_motors(){return sim.motors.data();}
API float* reflex_advice(){auto a=sim.advice();std::copy(a.begin(),a.end(),adviceFrame);return adviceFrame;}
API float* reflex_neurons(){return sim.neurons.data();}
API void reflex_reset(int scene){sim.reset(scene);for(int i=0;i<3;i++){companions[i].reset(scene);companions[i].offset({0,0,-(i+1)*.72f});}}
API void reflex_population(int count){population=std::clamp(count,1,4);}
API int reflex_population_count(){return population;}
API void reflex_lab(int personality,float gravity,int protective,int persistent){for(auto *s:{&sim,&companions[0],&companions[1],&companions[2]}){s->personality=std::clamp(personality,0,3);s->gravity=std::clamp(gravity,1.f,20.f);s->protective=protective!=0;s->persistent=persistent!=0;}}
API void reflex_heal(){sim.injury.fill(0);for(auto &s:companions)s.injury.fill(0);}
API void reflex_grab(int joint,float x,float y,float z){sim.grab(joint,{x,y,z});}
API void reflex_release(){sim.release();}
API float* reflex_others(){for(int j=0;j<population-1;j++)for(int i=0;i<reflex::Count;i++){auto b=companions[j].bodies[i];int k=j*112+i*7;others[k]=b.p.x;others[k+1]=b.p.y;others[k+2]=b.p.z;others[k+3]=b.radius;others[k+4]=b.v.x;others[k+5]=b.v.y;others[k+6]=b.v.z;}return others;}
API void reflex_step(){sim.step();for(int i=0;i<population-1;i++){companions[i].fixtures=sim.fixtures;companions[i].rebuildFixtures();companions[i].car=sim.car;companions[i].vehicleFollower=true;companions[i].step();}for(int i=0;i<population;i++)for(int j=i+1;j<population;j++)contacts(i==0?sim:companions[i-1],j==0?sim:companions[j-1]);}
API void reflex_impulse(int body,float x,float y,float z,float magnitude){sim.impulse(body,{x,y,z},magnitude);}
API void reflex_config(float gain,int active,int recovery){sim.gain=std::fmax(.1f,std::fmin(gain,2.f));sim.active=active!=0;sim.autoRecover=recovery!=0;for(auto &s:companions){s.gain=sim.gain;s.active=sim.active;s.autoRecover=sim.autoRecover;}}
API int reflex_spawn(int kind,float x,float y,float z,float vx,float vy,float vz,float scale,float mass){return sim.spawnProp(kind,{x,y,z},{vx,vy,vz},scale,mass);}
API void reflex_clear_props(){sim.clearProps();}
API int reflex_prop_count(){return static_cast<int>(sim.props.size());}
API float* reflex_props(){for(size_t i=0;i<sim.props.size();i++){auto p=sim.props[i];size_t k=i*12;propFrame[k]=p.kind;propFrame[k+1]=p.p.x;propFrame[k+2]=p.p.y;propFrame[k+3]=p.p.z;propFrame[k+4]=p.half.x;propFrame[k+5]=p.half.y;propFrame[k+6]=p.half.z;propFrame[k+7]=p.radius;propFrame[k+8]=p.mass;propFrame[k+9]=p.v.x;propFrame[k+10]=p.v.y;propFrame[k+11]=p.v.z;}return propFrame;}
API int reflex_shoot(float x,float y,float z,float dx,float dy,float dz,float power){return sim.shoot({x,y,z},{dx,dy,dz},power)?1:0;}
API int reflex_projectile_count(){return static_cast<int>(sim.projectiles.size());}
API float* reflex_projectiles(){for(size_t i=0;i<sim.projectiles.size();i++){auto p=sim.projectiles[i];int k=i*12;projectileFrame[k]=p.p.x;projectileFrame[k+1]=p.p.y;projectileFrame[k+2]=p.p.z;projectileFrame[k+3]=p.previous.x;projectileFrame[k+4]=p.previous.y;projectileFrame[k+5]=p.previous.z;projectileFrame[k+6]=p.power;projectileFrame[k+7]=p.age;projectileFrame[k+8]=p.flying;projectileFrame[k+9]=p.hit;}return projectileFrame;}
API float* reflex_injury(){for(int i=0;i<reflex::Count;i++)hurtFrame[i]=sim.injury[i];return hurtFrame;}
API void reflex_recover(){sim.recover();}
API float* reflex_frame(){
    for(int i=0;i<reflex::Count;i++){auto b=sim.bodies[i];int k=i*7;frame[k]=b.p.x;frame[k+1]=b.p.y;frame[k+2]=b.p.z;frame[k+3]=b.radius;frame[k+4]=b.v.x;frame[k+5]=b.v.y;frame[k+6]=b.v.z;}return frame;
}
API float* reflex_stats(){
    auto t=sim.telemetry;
    stats[0]=sim.state;stats[1]=sim.time;stats[2]=t.com.x;stats[3]=t.com.y;stats[4]=t.com.z;
    stats[5]=t.balanceError;stats[6]=t.speed;stats[7]=t.energy;stats[8]=t.contacts;stats[9]=sim.stepCount;
    stats[10]=sim.lastImpact;stats[11]=t.poseError;stats[12]=sim.propPosition.x;stats[13]=sim.propPosition.y;stats[14]=sim.propPosition.z;
    stats[15]=sim.bodies[reflex::LFoot].contact;stats[16]=sim.bodies[reflex::RFoot].contact;stats[17]=sim.props.size();
    stats[18]=0;for(float h:sim.injury)stats[18]=std::max(stats[18],h);
    stats[19]=sim.recoveryProgress;stats[20]=sim.shotCount;stats[21]=sim.hitCount;stats[22]=sim.lastHit;stats[23]=sim.recoveryAttempts;
    stats[24]=sim.car.speed;stats[25]=sim.car.hits;stats[26]=sim.threat;stats[27]=sim.response;stats[28]=sim.fixtures.size();
    return stats;
}
}
