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
    // Heavy overhead impacts must produce a physical fall and a get-up attempt around the load.
    Simulation dropped;dropped.reset();dropped.spawnProp(Crate,{0,3.3f,0},{},1,20);bool fell=false,gettingUp=false;
    for(int i=0;i<2400;i++){dropped.step();fell|=dropped.state==Falling;gettingUp|=dropped.state==Recovering;valid(dropped);}
    require(fell&&gettingUp&&dropped.recoveryAttempts>0,"heavy drop triggers fall and autonomous get-up");
    require(dropped.state==Balanced,"character gets up with dropped object still present");
    for(float power:{15.f,38.f,90.f}){
        Simulation shot;shot.reset();require(shot.shoot({0,1.43f,3},{0,0,-1},power),"fire projectile");
        advance(shot,12);require(shot.hitCount==1&&shot.lastHit>=0,"swept projectile reaches character");require(shot.injury[shot.lastHit]>0,"struck joint is hurt");
        advance(shot,1440);require(shot.state==Balanced,"shot reaction recovers balance");require(shot.projectiles.empty(),"projectile expires");valid(shot);
    }
    Simulation blocked;blocked.reset(1);blocked.clearProps();blocked.shoot({0,1.43f,-3},{0,0,1},90);advance(blocked,60);require(blocked.hitCount==0,"wall blocks gunshots");
    Simulation miss;miss.reset();miss.shoot({2,2,3},{0,0,1},38);advance(miss,360);require(miss.hitCount==0&&miss.state==Balanced&&miss.projectiles.empty(),"miss has no injury and expires");
    Simulation interrupted;interrupted.reset();interrupted.impulse(Chest,{0,0,-1},90);int ticks=0;while(interrupted.state!=Recovering&&ticks++<1200)interrupted.step();require(interrupted.state==Recovering,"get-up begins before interruption");
    interrupted.impulse(Chest,{1,0,0},90);require(interrupted.state==Falling,"severe new hit interrupts get-up physically");advance(interrupted,1800);require(interrupted.recoveryAttempts>=2&&interrupted.state==Balanced,"interrupted character tries again and stands");
    Simulation sa,sb;sa.reset();sb.reset();for(auto sim:{&sa,&sb})sim->shoot({0,1.43f,3},{0,0,-1},38);
    for(int i=0;i<600;i++){sa.step();sb.step();for(int j=0;j<Count;j++)require((sa.bodies[j].p-sb.bodies[j].p).length()==0&&sa.injury[j]==sb.injury[j],"shots and injury replay deterministically");}
    std::cout<<"PASS: stability, contact, weak/medium/severe impacts, recovery, passive ragdoll, 60 environment stress cases, deterministic replay, six prop shapes, projectile reactions, restitution, capacity\n";
}
