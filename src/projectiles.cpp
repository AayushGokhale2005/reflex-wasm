#include "reflex.h"
#include <algorithm>
#include <limits>

namespace reflex {
// Earliest intersection of a swept projectile segment with a sphere.
static float sphereTime(Vec3 origin,Vec3 segment,Vec3 center,float radius){
    Vec3 offset=origin-center;float a=segment.dot(segment),c=offset.dot(offset)-radius*radius;
    if(c<=0)return 0;if(a<1e-10f)return 2;
    float b=offset.dot(segment),discriminant=b*b-a*c;
    if(discriminant<0)return 2;
    float t=(-b-std::sqrt(discriminant))/a;return t>=0&&t<=1?t:2;
}
static float boxTime(Vec3 p,Vec3 d,Vec3 center,Vec3 half){
    float entry=0,exit=1;const float origin[3]={p.x,p.y,p.z},delta[3]={d.x,d.y,d.z},c[3]={center.x,center.y,center.z},h[3]={half.x,half.y,half.z};
    for(int axis=0;axis<3;axis++){
        if(std::abs(delta[axis])<1e-8f){if(std::abs(origin[axis]-c[axis])>h[axis])return 2;continue;}
        float a=(c[axis]-h[axis]-origin[axis])/delta[axis],b=(c[axis]+h[axis]-origin[axis])/delta[axis];if(a>b)std::swap(a,b);
        entry=std::max(entry,a);exit=std::min(exit,b);if(entry>exit)return 2;
    }return entry;
}
bool Simulation::shoot(Vec3 origin,Vec3 direction,float power){
    if(projectiles.size()>=maxProjectiles||!std::isfinite(origin.length())||!std::isfinite(direction.length())||!std::isfinite(power)||direction.length()<1e-5f||origin.length()>80)return false;
    power=std::clamp(power,5.f,95.f);projectiles.push_back({origin,origin,direction.normalized()*55,power,0,-1,true});shotCount++;return true;
}
void Simulation::advanceProjectiles(){
    constexpr float radius=.018f;
    for(auto &shot:projectiles){
        shot.age+=dt;if(!shot.flying)continue;
        shot.previous=shot.p;Vec3 travel=shot.velocity*dt;float earliest=2;int body=-1,prop=-1;
        for(int i=0;i<Count;i++){float t=sphereTime(shot.p,travel,bodies[i].p,bodies[i].radius+radius);if(t<earliest){earliest=t;body=i;prop=-1;}}
        // A chain of overlapping spheres covers each bone, so thin fast shots cannot skip limbs.
        for(auto link:links){Vec3 a=bodies[link.a].p,b=bodies[link.b].p;int samples=std::max(2,static_cast<int>(std::ceil((b-a).length()/link.radius)));
            for(int i=1;i<samples;i++){float u=static_cast<float>(i)/samples;float t=sphereTime(shot.p,travel,a+(b-a)*u,link.radius+radius);if(t<earliest){earliest=t;body=u<.5f?link.a:link.b;prop=-1;}}
        }
        for(size_t i=0;i<props.size();i++){auto p=props[i];float t=p.kind<=SteelBall?sphereTime(shot.p,travel,p.p,p.radius+radius):boxTime(shot.p,travel,p.p,p.half+Vec3{radius,radius,radius});if(t<earliest){earliest=t;body=-1;prop=static_cast<int>(i);}}
        for(auto box:boxes){float t=boxTime(shot.p,travel,box.center,box.half+Vec3{radius,radius,radius});if(t<earliest){earliest=t;body=prop=-1;}}
        if(car.enabled){
            auto local=[&](Vec3 p){float c=std::cos(car.yaw),s=std::sin(car.yaw);return Vec3{c*p.x-s*p.z,p.y,s*p.x+c*p.z};};
            Vec3 p=local(shot.p-car.p),d=local(travel);
            for(auto box:{Box{{0,-.13f,0},{.88f,.30f,2.12f}},Box{{0,.40f,-.05f},{.75f,.30f,1.05f}}}){float t=boxTime(p,d,box.center,box.half+Vec3{radius,radius,radius});if(t<earliest){earliest=t;body=prop=-1;}}
        }
        // Heightfield terrain interception along the swept interval.
        for(int i=0;i<=32;i++){float t=i/32.f;Vec3 q=shot.p+travel*t;if(q.y<=terrainHeight(q.x,q.z)+radius&&t<earliest){earliest=t;body=prop=-1;break;}}
        if(earliest<=1){
            shot.p+=travel*earliest;shot.flying=false;shot.age=0;shot.hit=body;
            Vec3 direction=shot.velocity.normalized();
            if(body>=0){
                impulse(body,direction,shot.power);injury[body]=std::min(1.f,injury[body]+shot.power/100.f);lastHit=body;hitCount++;
                // Reflex guarding and asymmetric control follow the struck joint.
                if(body==Head||body==Chest)injury[Pelvis]=std::min(.6f,injury[Pelvis]+shot.power/350.f);
            }else if(prop>=0){props[prop].v+=direction*(shot.power/props[prop].mass);if(props[prop].v.length()>30)props[prop].v=props[prop].v.normalized()*30;lastHit=-2;}
            else lastHit=-1;
        }else{shot.p+=travel;if(shot.age>2||shot.p.length()>80){shot.flying=false;shot.age=.4f;lastHit=-1;}}
    }
    projectiles.erase(std::remove_if(projectiles.begin(),projectiles.end(),[](const Projectile& p){return !p.flying&&p.age>.3f;}),projectiles.end());
}
}
