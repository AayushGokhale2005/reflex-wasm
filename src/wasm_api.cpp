#include "reflex.h"
#include <algorithm>
#ifdef __EMSCRIPTEN__
#include <emscripten/emscripten.h>
#define API EMSCRIPTEN_KEEPALIVE
#else
#define API
#endif
static reflex::Simulation sim;
static float frame[reflex::Count*7];
static float stats[32];
static float projectileFrame[reflex::Simulation::maxProjectiles*12];
static float hurtFrame[reflex::Count];
static float propFrame[reflex::Simulation::maxProps*12];
extern "C" {
API void reflex_reset(int scene){sim.reset(scene);}
API void reflex_step(){sim.step();}
API void reflex_impulse(int body,float x,float y,float z,float magnitude){sim.impulse(body,{x,y,z},magnitude);}
API void reflex_config(float gain,int active,int recovery){sim.gain=std::fmax(.1f,std::fmin(gain,2.f));sim.active=active!=0;sim.autoRecover=recovery!=0;}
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
    return stats;
}
}
