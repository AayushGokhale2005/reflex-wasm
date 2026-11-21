#include "reflex.h"
#include <algorithm>

namespace reflex {
static float clamp(float x,float lo,float hi){return std::max(lo,std::min(x,hi));}
static Vec3 horizontal(Vec3 v){return {v.x,0,v.z};}
void Simulation::reset(int scene){
    environment=std::clamp(scene,0,8); time=0; stateTime=0; state=Balanced; lastImpact=0;
    projectiles.clear();injury.fill(0);shotCount=hitCount=recoveryAttempts=0;lastHit=-1;recoveryProgress=disturbance=0;
    goal={};goalTracking=false;brainTick=0;motors.fill(0);neurons.fill(0);grabbed=-1;settleTime=0; stepCount=0; stepPhase=1; anchor={}; impactDirection={};
    const Vec3 rest[Count]={{0,1.04f,0},{0,1.43f,0},{0,1.65f,0},{0,1.82f,0},
        {-.25f,1.48f,0},{-.38f,1.17f,0},{-.40f,.88f,.03f},
        {.25f,1.48f,0},{.38f,1.17f,0},{.40f,.88f,.03f},
        {-.14f,1.02f,0},{-.16f,.56f,.035f},{-.18f,.10f,.04f},
        {.14f,1.02f,0},{.16f,.56f,.035f},{.18f,.10f,.04f}};
    const float masses[Count]={12,18,2,5,2,2,1,2,2,1,4,6,2,4,6,2};
    for(int i=0;i<Count;i++) bodies[i]={rest[i],{},rest[i],masses[i],i==Head?.14f:(i==Pelvis||i==Chest?.16f:.075f),false};
    if(environment>=4&&environment<=7&&environment!=5)for(auto &b:bodies)b.p.y+=terrainHeight(b.p.x,b.p.z);
    bodies[LFoot].radius=bodies[RFoot].radius=.1f;
    bodies[LFoot].contact=bodies[RFoot].contact=true;
    links.clear();
    auto link=[&](int a,int b,float r){links.push_back({a,b,(rest[b]-rest[a]).length(),r});};
    link(Pelvis,Chest,.17f); link(Chest,Neck,.105f); link(Neck,Head,.09f);
    link(Chest,LShoulder,.11f); link(LShoulder,LElbow,.075f); link(LElbow,LHand,.06f);
    link(Chest,RShoulder,.11f); link(RShoulder,RElbow,.075f); link(RElbow,RHand,.06f);
    link(Pelvis,LHip,.12f); link(LHip,LKnee,.10f); link(LKnee,LFoot,.075f);
    link(Pelvis,RHip,.12f); link(RHip,RKnee,.10f); link(RKnee,RFoot,.075f);
    footAnchor[0]=rest[LFoot]; footAnchor[1]=rest[RFoot];
    fixtures.clear();car={};threat=0;response=0;rebuildFixtures();
    if(environment==8){addFixture(0,{-3,0,-1.8f});addFixture(1,{3.7f,0,-2.8f});addFixture(3,{-5.5f,0,3.5f});addFixture(4,{4.5f,0,3});setVehicle(true,{0,.72f,6},3.14159265f);}
    propPosition={-.95f,.22f,-.7f}; propVelocity={};
    props.clear();if(environment!=0)spawnProp(RubberBall,propPosition,{});
    measure();
}
float Simulation::terrainHeight(float x,float z) const {
    if(environment==2 && x> .85f && x<2.85f && std::abs(z)<.9f) return (x-.85f)*.3f;
    if(environment==4)return .5f+std::sin(time*.9f)*.12f*x;
    if(environment==6)return .18f+std::sin(time*4.f)*.055f;
    if(environment==7)return .5f+std::sin(time*1.4f)*.10f*z;
    float h=0;for(auto f:fixtures)if(f.kind==1){float dx=x-f.p.x,dz=z-f.p.z;if(std::abs(dx)<f.scale&&dz>-1.6f*f.scale&&dz<1.6f*f.scale)h=std::max(h,f.p.y+(dz/f.scale+1.6f)*.375f*f.scale);}
    return h;
}
void Simulation::transition(State next){if(state!=next){state=next;stateTime=0;settleTime=0;}}
void Simulation::measure(){
    telemetry={}; float mass=0;
    for(auto &b:bodies){telemetry.com+=b.p*b.mass;mass+=b.mass;telemetry.energy+=.5f*b.mass*b.v.dot(b.v);}
    telemetry.com=telemetry.com/mass;
    Vec3 v={};for(auto &b:bodies)v+=b.v*b.mass;
    telemetry.speed=(v/mass).length();
    const auto l=bodies[LFoot],r=bodies[RFoot];
    telemetry.contacts=(l.contact?1:0)+(r.contact?1:0);
    // Distance from COM projection to a capsule enclosing grounded feet.
    Vec3 a=horizontal(l.p), b=horizontal(r.p),c=horizontal(telemetry.com);
    if(!l.contact) a=b;
    if(!r.contact) b=a;
    Vec3 ab=b-a;float t=clamp((c-a).dot(ab)/std::max(ab.dot(ab),1e-6f),0,1);
    telemetry.balanceError=std::max(0.f,(c-(a+ab*t)).length()-.14f);
    if(!telemetry.contacts) telemetry.balanceError=std::max(.15f,telemetry.balanceError);
    for(auto &p:bodies) telemetry.poseError+=(p.p-(p.rest+anchor)).length()/Count;
}
void Simulation::impulse(int index,Vec3 direction,float magnitude){
    if(index<0||index>=Count||!std::isfinite(magnitude)||!std::isfinite(direction.length()))return;
    magnitude=clamp(magnitude,0,160);if(magnitude==0||direction.length()<1e-5f)return;
    disturbance=std::max(disturbance,std::min(1.f,magnitude/65.f));
    direction=direction.normalized();impactDirection=direction;impactPoint=bodies[index].p;lastImpact=magnitude;
    // An impact is shared with the adjoining skeleton; constraints transfer the rest.
    bodies[index].v+=direction*(magnitude*.65f/bodies[index].mass);
    int neighbours=0;for(auto l:links)if(l.a==index||l.b==index)neighbours++;
    for(auto l:links){int n=l.a==index?l.b:(l.b==index?l.a:-1);if(n>=0)bodies[n].v+=direction*(magnitude*.35f/(neighbours*bodies[n].mass));}
    if(state==Recovering){recoveryProgress=std::max(0.f,recoveryProgress-magnitude/200.f);if(magnitude>=65)transition(Falling);}
    else if(state!=Down){
        if(magnitude>=65||!active)transition(Falling);
        else if(magnitude>=23)transition(Stumbling);
        else transition(Reacting);
    }
}
void Simulation::recover(){
    if(state!=Down&&state!=Falling)return;
    chooseRecoverySupport();
    recoveryProgress=0;recoveryAttempts++;
    stepPhase=1;transition(Recovering);
}
void Simulation::chooseRecoverySupport(){
    Vec3 origin=horizontal(bodies[Pelvis].p),best=origin;float bestCost=1e9f;
    for(int ring=0;ring<4;ring++)for(int direction=0;direction<(ring?8:1);direction++){
        float angle=direction*3.14159265f/4;Vec3 candidate=origin+Vec3{std::cos(angle),0,std::sin(angle)}*(ring*.38f);
        candidate.x=clamp(candidate.x,-bounds()+.5f,bounds()-.5f);candidate.z=clamp(candidate.z,-bounds()+.5f,bounds()-.5f);
        float floor=supportHeight(candidate.x,candidate.z,bodies[Pelvis].p.y+.3f),cost=(candidate-origin).length()*.8f;
        if(car.enabled){Vec3 d=candidate-car.p;float x=std::cos(car.yaw)*d.x-std::sin(car.yaw)*d.z,z=std::sin(car.yaw)*d.x+std::cos(car.yaw)*d.z;if(std::abs(x)<1.05f&&std::abs(z)<2.3f)cost+=12;}
        for(int node:{Pelvis,Chest,Head,LFoot,RFoot})for(float height:{.35f,.65f,1.f}){
            Vec3 point=candidate+bodies[node].rest;point.y=floor+.1f+(point.y-.1f)*height;
            for(auto p:props){Vec3 normal;float depth;if(propSurface(p,point,bodies[node].radius+.06f,normal,depth))cost+=5+depth*15;}
            for(auto box:boxes){Vec3 d=point-box.center;if(std::abs(d.x)<box.half.x+.18f&&std::abs(d.y)<box.half.y+.18f&&std::abs(d.z)<box.half.z+.18f)cost+=8;}
        }
        if(cost<bestCost){bestCost=cost;best=candidate;}
    }
    anchor=best;footAnchor[0]=anchor+bodies[LFoot].rest;footAnchor[1]=anchor+bodies[RFoot].rest;
}
void Simulation::offset(Vec3 delta){for(auto &b:bodies)b.p+=delta;for(auto &f:footAnchor)f+=delta;anchor+=delta;measure();}
void Simulation::grab(int joint,Vec3 target){if(joint<0||joint>=Count||!std::isfinite(target.length()))return;grabbed=joint;grabTarget={clamp(target.x,-3.4f,3.4f),clamp(target.y,.05f,4.f),clamp(target.z,-3.4f,3.4f)};}
std::array<float,Simulation::actions> Simulation::advice() const {
 Simulation teacher=*this;teacher.neural=false;
 if(teacher.state>=Falling){teacher.state=Down;teacher.recover();teacher.recoveryProgress=std::clamp((teacher.bodies[Pelvis].p.y-teacher.terrainHeight(teacher.anchor.x,teacher.anchor.z)-.2f)/.84f,0.f,1.f);}
 else{teacher.footAnchor[0]=teacher.bodies[LFoot].p;teacher.footAnchor[1]=teacher.bodies[RFoot].p;teacher.footAnchor[0].y=teacher.footAnchor[1].y=.1f;}
 teacher.controller();return teacher.motors;
}
void Simulation::controller(){
    motors.fill(0);
    if(!active||state==Down)return;
    if(state==Falling){
        if(protective){
            Vec3 velocity=bodies[Head].v;Vec3 ahead=horizontal(velocity)*.12f;
            for(int hand:{LHand,RHand}){Vec3 target=bodies[Chest].p+ahead+Vec3{hand==LHand?-.28f:.28f,-.20f,.22f};
                if(bodies[Head].p.y<.65f)target=bodies[Head].p+Vec3{hand==LHand?-.18f:.18f,.08f,.15f};
                Vec3 a=(target-bodies[hand].p)*55-bodies[hand].v*5;if(a.length()>40)a=a.normalized()*40;bodies[hand].v+=a*dt;motors[hand*3]=a.x/100;motors[hand*3+1]=a.y/100;motors[hand*3+2]=a.z/100;
            }
            for(int knee:{LKnee,RKnee})bodies[knee].v+=(bodies[Pelvis].p+Vec3{knee==LKnee?-.17f:.17f,-.25f,.18f}-bodies[knee].p)*(dt*8);
        }return;
    }
    float strength=state==Stumbling?.48f:1.f;
    if(state==Recovering) strength=.3f+.7f*recoveryProgress;
    Vec3 comVel={};float mass=0;
    for(auto b:bodies){comVel+=b.v*b.mass;mass+=b.mass;}comVel=comVel/mass;
    if((state==Stumbling||(state==Reacting&&telemetry.balanceError>.035f)||(goalTracking&&horizontal(goal-bodies[Pelvis].p).length()>.25f))&&stepPhase>=1){
        Vec3 desired=horizontal(telemetry.com)+horizontal(comVel)*(personality==1?.38f:personality==0?.25f:.18f);
        // Step out from underneath a load resting on the upper body.
        for(auto p:props)if(p.mass>6&&p.p.y>bodies[Chest].p.y+.08f){
            Vec3 away=horizontal(telemetry.com-p.p);
            if(away.length()<p.radius+.25f){if(away.length()<.04f)away={0,0,1};desired+=away.normalized()*.26f;}
        }
        if(goalTracking&&horizontal(goal-bodies[Pelvis].p).length()>.25f){Vec3 travel=horizontal(goal-bodies[Pelvis].p);desired+=travel.normalized()*.22f;}
        Vec3 delta=desired-horizontal((footAnchor[0]+footAnchor[1])*.5f);
        if(delta.length()>.035f){
            steppingFoot=stepCount%2;if(persistent){float left=std::max({injury[LHip],injury[LKnee],injury[LFoot]}),right=std::max({injury[RHip],injury[RKnee],injury[RFoot]});if(std::abs(left-right)>.2f)steppingFoot=left>right?0:1;}stepStart=footAnchor[steppingFoot];
            stepEnd=stepStart+delta.normalized()*std::min(.42f,delta.length()+.06f);
            stepPhase=0;stepCount++;
        }
    }
    if(stepPhase<1){
        stepPhase=std::min(1.f,stepPhase+dt/((personality==1?.22f:personality==3?.46f:.30f)*(1+injury[steppingFoot==0?LKnee:RKnee]*.65f)));
        float s=stepPhase*stepPhase*(3-2*stepPhase);
        footAnchor[steppingFoot]=stepStart*(1-s)+stepEnd*s;
        footAnchor[steppingFoot].y=.1f+std::sin(stepPhase*3.14159265f)*.14f*(1-injury[steppingFoot==0?LKnee:RKnee]*.45f);
    }
    anchor=horizontal((footAnchor[0]+footAnchor[1])*.5f)-horizontal((bodies[LFoot].rest+bodies[RFoot].rest)*.5f);
    float floor=supportHeight(anchor.x,anchor.z,std::max(bodies[LFoot].p.y,bodies[RFoot].p.y)+.25f);
    // Capture-point correction follows measured motion, rather than a replayed lean.
    Vec3 correction=horizontal(telemetry.com)-(footAnchor[0]+footAnchor[1])*.5f;
    correction.y=0;correction+=horizontal(comVel)*.16f;
    if(correction.length()>.22f)correction=correction.normalized()*.22f;
    float compression=std::max(0.f,-impactDirection.y)*disturbance*.19f;
    if(state==Recovering){
        float pose=telemetry.poseError;
        float rate=.36f*clamp(1-pose*.6f,.25f,1.f)*clamp(1-telemetry.speed*.12f,.25f,1.f);
        recoveryProgress=clamp(recoveryProgress+dt*rate,0,1);
    }
    for(int i=0;i<Count;i++){
        auto &b=bodies[i];Vec3 target=b.rest+anchor;target.y+=floor;
        if(state!=Recovering){
            target+=correction*(-std::max(0.f,b.rest.y-.35f)*.5f);
            if(i!=LFoot&&i!=RFoot)target.y-=compression*std::min(1.f,b.rest.y);
            if((i==LHand||i==RHand)&&(disturbance>.08f||threat>.1f)){
                target.y+=std::max(disturbance,threat)*.35f;target+=impactDirection*(-disturbance*.15f);if(threat>.1f){target.z+=impactDirection.z*.25f;target.x+=impactDirection.x*.25f;}
            }
        }
        if(i==LFoot||i==RFoot){target=footAnchor[i==LFoot?0:1];target.y+=supportHeight(target.x,target.z,bodies[i].p.y+.24f);}
        if(state==Recovering){
            // Crouch then extend. Physical servos lift the body; no pose teleport.
            float height=.30f+.70f*recoveryProgress;
            if(i==LHand||i==RHand){target.x=anchor.x+(i==LHand?-.32f:.32f);target.z=anchor.z+.22f*(1-recoveryProgress);target.y=floor+.1f+(b.rest.y-.1f)*recoveryProgress;if(persistent&&injury[i]>.3f){target.y+=.25f*(1-recoveryProgress);target.x=anchor.x+(i==LHand?-.2f:.2f);}}
            if(i!=LFoot&&i!=RFoot&&i!=LHand&&i!=RHand)target.y=floor+.1f+(b.rest.y-.1f)*height;
        }
        if(persistent){float leg=std::max({injury[LHip],injury[LKnee],injury[LFoot],injury[RHip],injury[RKnee],injury[RFoot]});if(i==Pelvis||i==Chest)target.x+=(injury[LKnee]-injury[RKnee])*.12f;if(i==LKnee||i==RKnee)target.y-=injury[i]*.09f;strength*=i==Pelvis?1-leg*.06f:1;}
        const float temperament=personality==0?1.f:personality==1?1.3f:personality==2?1.65f:.62f;
        const float kp=(i==LFoot||i==RFoot?260.f:(i==Pelvis||i==Chest?140.f:75.f))*gain*strength*temperament*(1-injury[i]*.55f);
        const float kd=2*std::sqrt(kp)*.85f;
        Vec3 acceleration=(target-b.p)*kp-b.v*kd;
        acceleration.y+=gravity*strength;
        float limit=state==Recovering?65:95;if(acceleration.length()>limit)acceleration=acceleration.normalized()*limit;
        motors[i*3]=acceleration.x/100;motors[i*3+1]=acceleration.y/100;motors[i*3+2]=acceleration.z/100;
        b.v+=acceleration*dt;
    }
}
void Simulation::solveDistance(int a,int b,float distance,float stiffness){
    auto &p=bodies[a],&q=bodies[b];Vec3 d=q.p-p.p;float n=d.length();if(n<1e-7f)return;
    float w=1/p.mass+1/q.mass;Vec3 correction=d*((n-distance)/n*stiffness/w);
    p.p+=correction/p.mass;q.p+=correction*(-1/q.mass);
}
void Simulation::collide(Particle &b){
    float floor=terrainHeight(b.p.x,b.p.z)+b.radius;
    if(b.p.y<floor){b.p.y=floor;b.contact=true;}
    // Enclosed test area.
    b.p.x=clamp(b.p.x,-bounds()+b.radius,bounds()-b.radius);
    b.p.z=clamp(b.p.z,-bounds()+b.radius,bounds()-b.radius);
    for(auto box:boxes){
        Vec3 d=b.p-box.center;
        Vec3 penetration={box.half.x+b.radius-std::abs(d.x),box.half.y+b.radius-std::abs(d.y),box.half.z+b.radius-std::abs(d.z)};
        if(penetration.x>0&&penetration.y>0&&penetration.z>0){
            if(penetration.y<=penetration.x&&penetration.y<=penetration.z){b.p.y+=(d.y>=0?1:-1)*penetration.y;if(d.y>0)b.contact=true;}
            else if(penetration.x<penetration.z)b.p.x+=(d.x>=0?1:-1)*penetration.x;
            else b.p.z+=(d.z>=0?1:-1)*penetration.z;
        }
    }

}
int Simulation::spawnProp(int kind,Vec3 p,Vec3 v,float scale,float mass){
    if(kind<0||kind>=PropKindCount||props.size()>=maxProps||!std::isfinite(p.length())||!std::isfinite(v.length())||!std::isfinite(scale)||!std::isfinite(mass))return -1;
    scale=clamp(scale,.5f,1.8f);
    const Vec3 sizes[PropKindCount]={{.22f,.22f,.22f},{.18f,.18f,.18f},{.24f,.24f,.24f},{.22f,.3f,.22f},{.24f,.28f,.24f},{.32f,.18f,.24f}};
    const float masses[PropKindCount]={1.5f,8,4,6,1,1.2f};
    const float bounce[PropKindCount]={.72f,.22f,.12f,.16f,.08f,.04f};
    const float friction[PropKindCount]={.015f,.008f,.14f,.1f,.15f,.2f};
    Vec3 half=sizes[kind]*scale;
    p.x=clamp(p.x,-bounds()+half.x,bounds()-half.x);p.z=clamp(p.z,-bounds()+half.z,bounds()-half.z);
    p.y=clamp(p.y,terrainHeight(p.x,p.z)+half.y,6);
    if(v.length()>20)v=v.normalized()*20;
    props.push_back({kind,p,v,half,half.x,mass>0?clamp(mass,.5f,20.f):masses[kind],bounce[kind],friction[kind],false});
    return static_cast<int>(props.size())-1;
}
bool Simulation::propSurface(const Prop &p,Vec3 point,float radius,Vec3 &normal,float &depth) const {
    Vec3 d=point-p.p;
    if(p.kind==RubberBall||p.kind==SteelBall){
        float n=d.length();depth=p.radius+radius-n;normal=n>1e-6f?d/n:Vec3{0,1,0};return depth>0;
    }
    if(p.kind==Crate||p.kind==FoamBlock){
        Vec3 closest={clamp(d.x,-p.half.x,p.half.x),clamp(d.y,-p.half.y,p.half.y),clamp(d.z,-p.half.z,p.half.z)};
        Vec3 delta=d-closest;float n=delta.length();
        if(n>1e-6f){normal=delta/n;depth=radius-n;return depth>0;}
        Vec3 pen={p.half.x-std::abs(d.x),p.half.y-std::abs(d.y),p.half.z-std::abs(d.z)};
        if(pen.x<pen.y&&pen.x<pen.z){normal={d.x>=0?1.f:-1.f,0,0};depth=pen.x+radius;}
        else if(pen.y<pen.z){normal={0,d.y>=0?1.f:-1.f,0};depth=pen.y+radius;}
        else{normal={0,0,d.z>=0?1.f:-1.f};depth=pen.z+radius;}
        return true;
    }
    // Upright cylinder; cones use a tapered radius at the tested height.
    float radial=std::sqrt(d.x*d.x+d.z*d.z);
    float r=p.radius;
    if(p.kind==Cone)r*=clamp((p.half.y-d.y)/(2*p.half.y),0,1);
    float side=r+radius-radial,cap=p.half.y+radius-std::abs(d.y);
    depth=std::min(side,cap);if(depth<=0)return false;
    if(cap<side)normal={0,d.y>=0?1.f:-1.f,0};
    else normal=radial>1e-6f?Vec3{d.x/radial,0,d.z/radial}:Vec3{1,0,0};
    return true;
}
void Simulation::solveProps(){
    for(auto &p:props){
        float floor=terrainHeight(p.p.x,p.p.z)+p.half.y;
        if(p.p.y<=floor+.001f){p.p.y=std::max(p.p.y,floor);p.contact=true;}
        p.p.x=clamp(p.p.x,-bounds()+p.half.x,bounds()-p.half.x);
        p.p.z=clamp(p.p.z,-bounds()+p.half.z,bounds()-p.half.z);
        for(auto box:boxes){
            Vec3 d=p.p-box.center,pen={box.half.x+p.half.x-std::abs(d.x),box.half.y+p.half.y-std::abs(d.y),box.half.z+p.half.z-std::abs(d.z)};
            if(pen.x>0&&pen.y>0&&pen.z>0){
                if(pen.y<=pen.x&&pen.y<=pen.z){p.p.y+=(d.y>=0?1:-1)*pen.y;if(d.y>0)p.contact=true;}
                else if(pen.x<pen.z)p.p.x+=(d.x>=0?1:-1)*pen.x;
                else p.p.z+=(d.z>=0?1:-1)*pen.z;
            }
        }
    }
    for(size_t i=0;i<props.size();i++)for(size_t j=i+1;j<props.size();j++){
        auto &a=props[i],&b=props[j];Vec3 normal;float depth;
        // Pairwise prop collision uses conservative shape bounds; upright boxes remain axis-aligned.
        if(a.kind<=SteelBall&&b.kind<=SteelBall){
            if(!propSurface(a,b.p,b.radius,normal,depth))continue;
        }else{
            Vec3 d=b.p-a.p,pen={a.half.x+b.half.x-std::abs(d.x),a.half.y+b.half.y-std::abs(d.y),a.half.z+b.half.z-std::abs(d.z)};
            if(pen.x<=0||pen.y<=0||pen.z<=0)continue;
            depth=std::min({pen.x,pen.y,pen.z});
            if(depth==pen.y)normal={0,d.y>=0?1.f:-1.f,0};else if(depth==pen.x)normal={d.x>=0?1.f:-1.f,0,0};else normal={0,0,d.z>=0?1.f:-1.f};
        }
        float inv=1/a.mass+1/b.mass;
        a.p+=normal*(-depth/(a.mass*inv));b.p+=normal*(depth/(b.mass*inv));
    }
}
void Simulation::collideProps(){
    for(int i=0;i<Count;i++)for(size_t j=0;j<props.size();j++){
        auto &b=bodies[i];auto &p=props[j];Vec3 n;float depth;
        if(!propSurface(p,b.p,b.radius,n,depth))continue;
        bool recorded=false;for(auto c:propContacts)if(c.body==i&&c.prop==static_cast<int>(j)){recorded=true;break;}
        if(!recorded)propContacts.push_back({i,static_cast<int>(j),n,std::min(0.f,(b.v-p.v).dot(n))});
        float inv=1/b.mass+1/p.mass;
        b.p+=n*(depth/(b.mass*inv));p.p+=n*(-depth/(p.mass*inv));
    }
}
void Simulation::reactToCollision(float magnitude,Vec3 direction,Vec3 point){
    impactDirection=direction;impactPoint=point;lastImpact=magnitude;
    disturbance=std::max(disturbance,std::min(1.f,magnitude/65.f));
    if(state==Recovering){
        recoveryProgress=std::max(0.f,recoveryProgress-magnitude/230.f);
        if(magnitude>35){chooseRecoverySupport();if(magnitude>75)transition(Falling);}
        return;
    }
    if(state==Down||state==Falling)return;
    if(magnitude>=65)transition(Falling);
    else if(magnitude>=23)transition(Stumbling);
    else if(state==Balanced)transition(Reacting);
}
void Simulation::step(){
    time+=dt;stateTime+=dt;
    disturbance=std::max(0.f,disturbance-dt*.55f);
    for(auto &h:injury)h=std::max(0.f,h-dt*(persistent?0.f:.16f));
    updateVehicle();
    advanceProjectiles();
    measure();
    if(!active&&state!=Down)transition(Falling);
    if(neural){brainTick++;think();if(active)for(int i=0;i<Count;i++){Vec3 a={motors[i*3]*100,motors[i*3+1]*100,motors[i*3+2]*100};if(a.length()>100)a=a.normalized()*100;bodies[i].v+=a*dt;}}else controller();
    if(grabbed>=0){auto &b=bodies[grabbed];Vec3 a=(grabTarget-b.p)*180-b.v*18;if(a.length()>120)a=a.normalized()*120;b.v+=a*dt;if((grabTarget-b.p).length()>.3f&&state==Balanced)transition(Stumbling);}
    if(environment==4||environment==6||environment==7){for(auto &b:bodies)if(b.contact){float previous=environment==4?.5f+std::sin((time-dt)*.9f)*.12f*b.p.x:environment==6?.18f+std::sin((time-dt)*4.f)*.055f:.5f+std::sin((time-dt)*1.4f)*.10f*b.p.z;b.p.y+=terrainHeight(b.p.x,b.p.z)-previous;}}

    std::array<Vec3,Count> old;
    for(int i=0;i<Count;i++){
        auto &b=bodies[i];old[i]=b.p;b.contact=false;
        b.v.y-=gravity*dt;b.v=b.v*.9985f;b.p+=b.v*dt;
    }
    propContacts.clear();
    std::vector<Vec3> oldProps;
    for(auto &p:props){oldProps.push_back(p.p);p.contact=false;p.v.y-=gravity*dt;p.v=p.v*.999f;p.p+=p.v*dt;}
    for(int iteration=0;iteration<14;iteration++){
        for(auto l:links)solveDistance(l.a,l.b,l.length,1);
        // Torso cross-braces preserve a rigid chest/pelvis frame.
        auto brace=[&](int a,int b,float k){solveDistance(a,b,(bodies[a].rest-bodies[b].rest).length(),k);};
        brace(LShoulder,RShoulder,1);brace(LHip,RHip,1);
        brace(LShoulder,Pelvis,.85f);brace(RShoulder,Pelvis,.85f);
        brace(LHip,Chest,.85f);brace(RHip,Chest,.85f);
        // Bend limits stop knees/elbows folding beyond their anatomical range.
        const int limbs[4][3]={{LHip,LKnee,LFoot},{RHip,RKnee,RFoot},{LShoulder,LElbow,LHand},{RShoulder,RElbow,RHand}};
        for(auto &limb:limbs){float a=(bodies[limb[0]].rest-bodies[limb[1]].rest).length(),b=(bodies[limb[2]].rest-bodies[limb[1]].rest).length();
            float d=(bodies[limb[0]].p-bodies[limb[2]].p).length();float min=.38f*(a+b),max=.997f*(a+b);
            if(d<min)solveDistance(limb[0],limb[2],min,.8f);if(d>max)solveDistance(limb[0],limb[2],max,.8f);
        }
        // Self collision for non-neighbouring joints.
        for(int i=0;i<Count;i++)for(int j=i+1;j<Count;j++){
            bool adjacent=false;for(auto l:links)if((l.a==i&&l.b==j)||(l.a==j&&l.b==i)){adjacent=true;break;}
            float r=(bodies[i].radius+bodies[j].radius)*.7f;
            if(!adjacent&&(bodies[i].p-bodies[j].p).length()<r)solveDistance(i,j,r,.5f);
        }
        for(auto &b:bodies){collide(b);collideVehicle(b);}
        solveProps();collideVehicleProps();collideProps();
        // Capsule midpoints prevent long bones cutting through the floor.
        for(auto l:links){auto &a=bodies[l.a],&b=bodies[l.b];Vec3 mid=(a.p+b.p)*.5f;float depth=terrainHeight(mid.x,mid.z)+l.radius-mid.y;if(depth>0){a.p.y+=depth;b.p.y+=depth;}}
    }
    for(int i=0;i<Count;i++){
        auto &b=bodies[i];b.v=(b.p-old[i])/dt;
        if(b.p.y<=terrainHeight(b.p.x,b.p.z)+b.radius+.004f)b.contact=true;
        for(auto box:boxes)if(std::abs(b.p.x-box.center.x)<box.half.x+b.radius && std::abs(b.p.z-box.center.z)<box.half.z+b.radius && std::abs(b.p.y-(box.center.y+box.half.y+b.radius))<.004f)b.contact=true;
        if(b.contact){b.v.x*=environment==5?.995f:.83f;b.v.z*=environment==5?.995f:.83f;b.v.y=std::max(0.f,b.v.y)*.1f;}
    }
    for(size_t i=0;i<props.size();i++){
        auto &p=props[i];Vec3 integrated=p.v;p.v=(p.p-oldProps[i])/dt;
        if(p.contact){
            float floor=terrainHeight(p.p.x,p.p.z);
            Vec3 n=(environment==2&&floor>0)?Vec3{-.3f,1,0}.normalized():Vec3{0,1,0};
            float vn=integrated.dot(n);float desired=vn<-.65f?-vn*p.restitution:0;
            p.v+=n*(desired-p.v.dot(n));
            Vec3 tangent=p.v-n*p.v.dot(n);p.v=p.v-tangent*p.friction;
        }
        // Keep positional solver corrections from injecting unbounded energy.
        if(p.v.length()>30)p.v=p.v.normalized()*30;
    }
    float strongest=0;Vec3 collisionDirection={},collisionPoint={};
    for(auto c:propContacts){
        auto &b=bodies[c.body];auto &p=props[c.prop];
        float inv=1/b.mass+1/p.mass;
        float actual=(b.v-p.v).dot(c.normal),desired=-p.restitution*c.incoming;
        float j=std::max(0.f,(desired-actual)/inv);
        b.v+=c.normal*(j/b.mass);p.v+=c.normal*(-j/p.mass);
        float transferred=std::max(0.f,-c.incoming)*(1+p.restitution)/inv;
        // Downward loading is carried by the whole skeleton, not only the small head particle.
        float downwardMomentum=std::max(0.f,-c.normal.y)*p.mass*std::max(0.f,-c.incoming);
        transferred=std::max(transferred,downwardMomentum*.85f);
        if(transferred>strongest){strongest=transferred;collisionDirection=c.normal;collisionPoint=b.p;}
    }
    if(strongest>3)reactToCollision(strongest,collisionDirection,collisionPoint);
    if(!props.empty()){propPosition=props[0].p;propVelocity=props[0].v;}
    measure();
    if(neural){float floor=terrainHeight(bodies[Pelvis].p.x,bodies[Pelvis].p.z);recoveryProgress=clamp((bodies[Pelvis].p.y-floor-.2f)/.84f,0,1);float tilt=horizontal(bodies[Chest].p-bodies[Pelvis].p).length();transition(bodies[Pelvis].p.y-floor<.5f?Down:bodies[Pelvis].p.y-floor<.8f||tilt>.3f?Falling:telemetry.balanceError>.08f||telemetry.speed>.5f?Reacting:Balanced);return;}
    if(state==Balanced||state==Reacting||state==Stumbling){
        float tilt=horizontal(bodies[Chest].p-bodies[Pelvis].p).length();
        if(bodies[Pelvis].p.y-supportHeight(bodies[Pelvis].p.x,bodies[Pelvis].p.z,bodies[Pelvis].p.y)<.62f||tilt>.36f||telemetry.balanceError>.65f)transition(Falling);
        else if(state==Reacting&&stateTime>1.0f&&telemetry.speed<.3f)transition(Balanced);
        else if(state==Stumbling&&stateTime>1.4f&&telemetry.speed<.35f&&telemetry.balanceError<.12f)transition(Balanced);
    }else if(state==Falling){
        if(telemetry.energy<4&&bodies[Pelvis].p.y-supportHeight(bodies[Pelvis].p.x,bodies[Pelvis].p.z,bodies[Pelvis].p.y)<.5f)settleTime+=dt;else settleTime=0;
        if(settleTime>.35f)transition(Down);
    }else if(state==Down){if(autoRecover&&active&&stateTime>.65f)recover();}
    else if(state==Recovering){
        if(recoveryProgress>.92f&&bodies[Pelvis].p.y>terrainHeight(anchor.x,anchor.z)+.85f&&telemetry.speed<.45f)transition(Balanced);
        // If pinned or knocked off the support plan, find another foothold and keep trying.
        if(stateTime>6&&telemetry.poseError>.3f){chooseRecoverySupport();recoveryProgress=std::min(recoveryProgress,.45f);stateTime=0;recoveryAttempts++;}
        if(stateTime>9&&bodies[Pelvis].p.y-supportHeight(bodies[Pelvis].p.x,bodies[Pelvis].p.z,bodies[Pelvis].p.y)<.5f)transition(Down);
    }
}
}
