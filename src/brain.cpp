#include "reflex.h"
#include <algorithm>
namespace reflex {
void Simulation::observe(){
 Vec3 center=(bodies[LFoot].p+bodies[RFoot].p)*.5f;center.y=terrainHeight(center.x,center.z);
 auto bounded=[](float x){return std::isfinite(x)?std::clamp(x,-3.f,3.f):0.f;};
 for(int i=0;i<Count;i++){Vec3 d=bodies[i].p-(bodies[i].rest+center);Vec3 v=bodies[i].v*.2f;int k=i*6;observation[k]=bounded(d.x);observation[k+1]=bounded(d.y);observation[k+2]=bounded(d.z);observation[k+3]=bounded(v.x);observation[k+4]=bounded(v.y);observation[k+5]=bounded(v.z);observation[96+i]=injury[i];}
 observation[112]=goalTracking?bounded(goal.x-bodies[Pelvis].p.x):0;observation[113]=goalTracking?bounded(goal.z-bodies[Pelvis].p.z):0;observation[114]=bounded(telemetry.balanceError);observation[115]=bodies[LFoot].contact;observation[116]=bodies[RFoot].contact;observation[117]=gravity/20;observation[118]=bounded(telemetry.com.y-center.y);observation[119]=bounded(telemetry.speed*.2f);
}
void Simulation::think(){
 observe();int k=0;
 for(int h=0;h<hidden;h++){float sum=0;for(int i=0;i<observations;i++)sum+=brainWeights[k++]*observation[i];sum+=brainWeights[k++];neurons[h]=std::tanh(sum);}
 for(int a=0;a<actions;a++){float sum=0;for(int h=0;h<hidden;h++)sum+=brainWeights[k++]*neurons[h];sum+=brainWeights[k++];motors[a]=std::isfinite(sum)?std::tanh(sum):0;}
}
}
