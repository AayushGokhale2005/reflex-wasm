#include "reflex.h"
#include <iostream>
#include <cstdlib>
#include <algorithm>
using namespace reflex;
static void require(bool ok,const char* msg){if(!ok){std::cerr<<"FAIL: "<<msg<<'\n';std::exit(1);}}
static void advance(Simulation &s,int ticks){for(int i=0;i<ticks;i++)s.step();}
static void valid(const Simulation &s){
    for(auto b:s.bodies){require(std::isfinite(b.p.length())&&std::isfinite(b.v.length()),"finite particle state");require(b.p.y>=b.radius-.03f,"floor penetration bounded");}
    for(auto l:s.links)require(std::abs((s.bodies[l.a].p-s.bodies[l.b].p).length()-l.length)<.09f,"bone length bounded");
}
int main(){
    Simulation s;s.reset();advance(s,1200);
    require(s.state==Balanced,"standing stability for ten seconds");require(s.telemetry.contacts==2,"standing feet grounded");require(s.telemetry.balanceError<.02f,"COM within standing support");valid(s);
    s.impulse(Chest,{0,0,-1},12);require(s.state==Reacting,"weak impulse reaction");advance(s,240);require(s.state==Balanced,"weak impulse returns to balance");
    s.reset();s.impulse(Chest,{0,0,-1},38);require(s.state==Stumbling,"medium impulse stumble");advance(s,360);require(s.stepCount>0,"stumble places a corrective step");require(s.state==Balanced,"stumble recovers balance");valid(s);
    s.reset();s.impulse(Chest,{0,0,-1},90);bool down=false,recovering=false;
    for(int i=0;i<1200;i++){s.step();down|=s.state==Down;recovering|=s.state==Recovering;valid(s);}
    require(down&&recovering&&s.state==Balanced,"strong impulse falls, settles, and recovers");
    s.reset();s.active=false;advance(s,720);require(s.state==Down,"passive ragdoll settles without control");
    s.active=true;s.autoRecover=false;s.recover();advance(s,600);require(s.state==Balanced,"manual physical recovery");
    for(int env=0;env<4;env++)for(int body:{Chest,Head,LHand,Pelvis,LKnee})for(Vec3 dir:{Vec3{1,0,0},Vec3{0,0,-1},Vec3{0,1,0}}){
        s.reset(env);s.impulse(body,dir,110);for(int i=0;i<600;i++){s.step();valid(s);}
    }
    Simulation a,b;a.reset(3);b.reset(3);a.impulse(LHand,{1,.2f,-.3f},38);b.impulse(LHand,{1,.2f,-.3f},38);
    for(int i=0;i<1000;i++){a.step();b.step();for(int j=0;j<Count;j++)require((a.bodies[j].p-b.bodies[j].p).length()==0,"repeatable fixed-step trajectory");}
    // Spawned objects carry physical momentum, collide with the character, and remain bounded.
    for(int env=0;env<4;env++)for(int kind=0;kind<PropKindCount;kind++){
        Simulation objectTest;objectTest.reset(env);objectTest.clearProps();
        require(objectTest.spawnProp(kind,{0,1.43f,1.8f},{0,0,-7})==0,"spawn each prop shape");
        float impact=0;
        for(int i=0;i<480;i++){objectTest.step();valid(objectTest);impact=std::max(impact,objectTest.lastImpact);
            for(auto p:objectTest.props){require(std::isfinite(p.p.length())&&std::isfinite(p.v.length()),"finite object state");require(p.p.y>=p.half.y-.03f,"object floor penetration bounded");}}
        if(env==0)require(impact>3,"projectile physically triggers a reaction");
    }
    Simulation bounce;bounce.reset();bounce.spawnProp(RubberBall,{2,2,0},{});bool touched=false;float rebound=0;
    for(int i=0;i<300;i++){bounce.step();touched|=bounce.props[0].contact;if(touched)rebound=std::max(rebound,bounce.props[0].p.y);}
    require(rebound>.7f,"rubber restitution produces a visible bounce");
    Simulation capacity;capacity.reset();for(int i=0;i<Simulation::maxProps;i++)require(capacity.spawnProp(i%6,{2,1+float(i)*.08f,2},{})==i,"bounded object pool allocation");
    require(capacity.spawnProp(0,{},{})==-1,"object pool capacity enforced");capacity.clearProps();require(capacity.props.empty(),"clear objects");
    Simulation pa,pb;pa.reset();pb.reset();for(auto sim:{&pa,&pb}){sim->spawnProp(Crate,{0,1.4f,1.8f},{0,0,-8});sim->spawnProp(SteelBall,{-2,2,0},{4,0,0});}
    for(int i=0;i<600;i++){pa.step();pb.step();for(int j=0;j<Count;j++)require((pa.bodies[j].p-pb.bodies[j].p).length()==0,"object input replay deterministic");for(size_t j=0;j<pa.props.size();j++)require((pa.props[j].p-pb.props[j].p).length()==0,"object trajectories deterministic");}
    std::cout<<"PASS: stability, contact, weak/medium/severe impacts, recovery, passive ragdoll, 60 environment stress cases, deterministic replay, six prop shapes, projectile reactions, restitution, capacity\n";
}
