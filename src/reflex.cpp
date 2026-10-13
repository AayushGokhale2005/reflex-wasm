#include "reflex.h"
#include <algorithm>

namespace reflex {
static float clamp(float x,float lo,float hi){return std::max(lo,std::min(x,hi));}
static Vec3 horizontal(Vec3 v){return {v.x,0,v.z};}
void Simulation::reset(int scene){
    environment=std::clamp(scene,0,3); time=0; stateTime=0; state=Balanced; lastImpact=0;
    settleTime=0; stepCount=0; stepPhase=1; anchor={}; impactDirection={};
    const Vec3 rest[Count]={{0,1.04f,0},{0,1.43f,0},{0,1.65f,0},{0,1.82f,0},
        {-.25f,1.48f,0},{-.38f,1.17f,0},{-.40f,.88f,.03f},
        {.25f,1.48f,0},{.38f,1.17f,0},{.40f,.88f,.03f},
        {-.14f,1.02f,0},{-.16f,.56f,.035f},{-.18f,.10f,.04f},
        {.14f,1.02f,0},{.16f,.56f,.035f},{.18f,.10f,.04f}};
    const float masses[Count]={12,18,2,5,2,2,1,2,2,1,4,6,2,4,6,2};
    for(int i=0;i<Count;i++) bodies[i]={rest[i],{},rest[i],masses[i],i==Head?.14f:(i==Pelvis||i==Chest?.16f:.075f),false};
    bodies[LFoot].radius=bodies[RFoot].radius=.1f;
    links.clear();
    auto link=[&](int a,int b,float r){links.push_back({a,b,(rest[b]-rest[a]).length(),r});};
    link(Pelvis,Chest,.17f); link(Chest,Neck,.105f); link(Neck,Head,.09f);
    link(Chest,LShoulder,.11f); link(LShoulder,LElbow,.075f); link(LElbow,LHand,.06f);
    link(Chest,RShoulder,.11f); link(RShoulder,RElbow,.075f); link(RElbow,RHand,.06f);
    link(Pelvis,LHip,.12f); link(LHip,LKnee,.10f); link(LKnee,LFoot,.075f);
    link(Pelvis,RHip,.12f); link(RHip,RKnee,.10f); link(RKnee,RFoot,.075f);
    footAnchor[0]=rest[LFoot]; footAnchor[1]=rest[RFoot];
    boxes.clear();
    if(environment==1) boxes.push_back({{0,.8f,-1.25f},{1.7f,.8f,.12f}});
    if(environment==3) for(int i=0;i<4;i++) boxes.push_back({{1.15f+i*.35f,(i+1)*.09f,0},{.175f,(i+1)*.09f,.9f}});
    propPosition={-.95f,.22f,-.7f}; propVelocity={};
    measure();
}
float Simulation::terrainHeight(float x,float z) const {
    if(environment==2 && x> .85f && x<2.85f && std::abs(z)<.9f) return (x-.85f)*.3f;
    return 0;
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
    direction=direction.normalized();impactDirection=direction;impactPoint=bodies[index].p;lastImpact=magnitude;
    // An impact is shared with the adjoining skeleton; constraints transfer the rest.
    bodies[index].v+=direction*(magnitude*.65f/bodies[index].mass);
    int neighbours=0;for(auto l:links)if(l.a==index||l.b==index)neighbours++;
    for(auto l:links){int n=l.a==index?l.b:(l.b==index?l.a:-1);if(n>=0)bodies[n].v+=direction*(magnitude*.35f/(neighbours*bodies[n].mass));}
    if(state!=Down&&state!=Recovering){
        if(magnitude>=65||!active)transition(Falling);
        else if(magnitude>=23)transition(Stumbling);
        else transition(Reacting);
    }
}
void Simulation::recover(){
    if(state!=Down&&state!=Falling)return;
    anchor=horizontal(bodies[Pelvis].p);
    // Recovery targets start at the grounded pelvis location, never reset the bodies.
    footAnchor[0]=anchor+bodies[LFoot].rest;footAnchor[1]=anchor+bodies[RFoot].rest;
    stepPhase=1;transition(Recovering);
}
void Simulation::controller(){
    if(!active||state==Falling||state==Down)return;
    float strength=state==Stumbling?.48f:1.f;
    if(state==Recovering) strength=.15f+.85f*clamp(stateTime/2.0f,0,1);
    Vec3 comVel={};float mass=0;
    for(auto b:bodies){comVel+=b.v*b.mass;mass+=b.mass;}comVel=comVel/mass;
    if(state==Stumbling&&stepPhase>=1 && stateTime<2.5f){
        Vec3 desired=horizontal(telemetry.com)+horizontal(comVel)*.25f;
        Vec3 delta=desired-horizontal((footAnchor[0]+footAnchor[1])*.5f);
        if(delta.length()>.035f){
            steppingFoot=stepCount%2;stepStart=footAnchor[steppingFoot];
            stepEnd=stepStart+delta.normalized()*std::min(.42f,delta.length()+.06f);
            stepPhase=0;stepCount++;
        }
    }
    if(stepPhase<1){
        stepPhase=std::min(1.f,stepPhase+dt/.30f);
        float s=stepPhase*stepPhase*(3-2*stepPhase);
        footAnchor[steppingFoot]=stepStart*(1-s)+stepEnd*s;
        footAnchor[steppingFoot].y=.1f+std::sin(stepPhase*3.14159265f)*.14f;
    }
    anchor=horizontal((footAnchor[0]+footAnchor[1])*.5f)-horizontal((bodies[LFoot].rest+bodies[RFoot].rest)*.5f);
    float floor=terrainHeight(anchor.x,anchor.z);
    float lean=state==Reacting?std::exp(-stateTime*3)*std::min(lastImpact*.006f,.12f):0;
    for(int i=0;i<Count;i++){
        auto &b=bodies[i];Vec3 target=b.rest+anchor;target.y+=floor;
        target+=impactDirection*(lean*std::max(0.f,b.rest.y-.5f));
        if(i==LFoot||i==RFoot){target=footAnchor[i==LFoot?0:1];target.y+=terrainHeight(target.x,target.z);}
        if(state==Recovering){
            // Crouch then extend. Physical servos lift the body; no pose teleport.
            float height=.25f+.75f*clamp(stateTime/2.f,0,1);
            if(i!=LFoot&&i!=RFoot)target.y=floor+.1f+(b.rest.y-.1f)*height;
        }
        const float kp=(i==LFoot||i==RFoot?260.f:(i==Pelvis||i==Chest?140.f:75.f))*gain*strength;
        const float kd=2*std::sqrt(kp)*.85f;
        Vec3 acceleration=(target-b.p)*kp-b.v*kd;
        acceleration.y+=9.81f*strength;
        float limit=state==Recovering?65:95;if(acceleration.length()>limit)acceleration=acceleration.normalized()*limit;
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
    b.p.x=clamp(b.p.x,-3.6f+b.radius,3.6f-b.radius);
    b.p.z=clamp(b.p.z,-3.6f+b.radius,3.6f-b.radius);
    for(auto box:boxes){
        Vec3 d=b.p-box.center;
        Vec3 penetration={box.half.x+b.radius-std::abs(d.x),box.half.y+b.radius-std::abs(d.y),box.half.z+b.radius-std::abs(d.z)};
        if(penetration.x>0&&penetration.y>0&&penetration.z>0){
            if(penetration.y<=penetration.x&&penetration.y<=penetration.z){b.p.y+=(d.y>=0?1:-1)*penetration.y;if(d.y>0)b.contact=true;}
            else if(penetration.x<penetration.z)b.p.x+=(d.x>=0?1:-1)*penetration.x;
            else b.p.z+=(d.z>=0?1:-1)*penetration.z;
        }
    }
    if(environment!=0){
        Vec3 d=b.p-propPosition;float n=d.length(),r=b.radius+.22f;
        if(n<r&&n>1e-6f){Vec3 correction=d*((r-n)/n);b.p+=correction*.5f;propPosition+=correction*-.5f;propVelocity+=correction*(-.2f/dt);}
    }
}
void Simulation::step(){
    time+=dt;stateTime+=dt;
    measure();
    if(!active&&state!=Down)transition(Falling);
    controller();
    std::array<Vec3,Count> old;
    for(int i=0;i<Count;i++){
        auto &b=bodies[i];old[i]=b.p;b.contact=false;
        b.v.y-=9.81f*dt;b.v=b.v*.9985f;b.p+=b.v*dt;
    }
    propVelocity.y-=9.81f*dt;propVelocity=propVelocity*.99f;propPosition+=propVelocity*dt;
    if(propPosition.y<.22f){propPosition.y=.22f;propVelocity.y=0;propVelocity.x*=.97f;propVelocity.z*=.97f;}
    propPosition.x=clamp(propPosition.x,-3.3f,3.3f);propPosition.z=clamp(propPosition.z,-3.3f,3.3f);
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
        for(auto &b:bodies)collide(b);
        // Capsule midpoints prevent long bones cutting through the floor.
        for(auto l:links){auto &a=bodies[l.a],&b=bodies[l.b];Vec3 mid=(a.p+b.p)*.5f;float depth=terrainHeight(mid.x,mid.z)+l.radius-mid.y;if(depth>0){a.p.y+=depth;b.p.y+=depth;}}
    }
    for(int i=0;i<Count;i++){
        auto &b=bodies[i];b.v=(b.p-old[i])/dt;
        if(b.p.y<=terrainHeight(b.p.x,b.p.z)+b.radius+.004f)b.contact=true;
        for(auto box:boxes)if(std::abs(b.p.x-box.center.x)<box.half.x+b.radius && std::abs(b.p.z-box.center.z)<box.half.z+b.radius && std::abs(b.p.y-(box.center.y+box.half.y+b.radius))<.004f)b.contact=true;
        if(b.contact){b.v.x*=.83f;b.v.z*=.83f;b.v.y=std::max(0.f,b.v.y)*.1f;}
    }
    measure();
    if(state==Balanced||state==Reacting||state==Stumbling){
        float tilt=horizontal(bodies[Chest].p-bodies[Pelvis].p).length();
        if(bodies[Pelvis].p.y<.62f||tilt>.36f||telemetry.balanceError>.65f)transition(Falling);
        else if(state==Reacting&&stateTime>1.0f&&telemetry.speed<.3f)transition(Balanced);
        else if(state==Stumbling&&stateTime>1.4f&&telemetry.speed<.35f&&telemetry.balanceError<.12f)transition(Balanced);
    }else if(state==Falling){
        if(telemetry.energy<4&&bodies[Pelvis].p.y<.5f)settleTime+=dt;else settleTime=0;
        if(settleTime>.6f)transition(Down);
    }else if(state==Down){if(autoRecover&&active&&stateTime>1.3f)recover();}
    else if(state==Recovering){
        if(stateTime>2.5f&&bodies[Pelvis].p.y>.85f&&telemetry.speed<.4f)transition(Balanced);
        if(stateTime>7)transition(Down);
    }
}
}
