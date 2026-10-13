#pragma once
#include <array>
#include <vector>
#include <cmath>

namespace reflex {
struct Vec3 {
    float x=0,y=0,z=0;
    Vec3 operator+(Vec3 b) const {return {x+b.x,y+b.y,z+b.z};}
    Vec3 operator-(Vec3 b) const {return {x-b.x,y-b.y,z-b.z};}
    Vec3 operator*(float s) const {return {x*s,y*s,z*s};}
    Vec3 operator/(float s) const {return *this*(1/s);}
    Vec3& operator+=(Vec3 b){*this=*this+b;return *this;}
    float dot(Vec3 b) const {return x*b.x+y*b.y+z*b.z;}
    float length() const {return std::sqrt(dot(*this));}
    Vec3 normalized() const {return *this/std::fmax(length(),1e-6f);}
};
enum State {Balanced, Reacting, Stumbling, Falling, Down, Recovering};
enum Joint {Pelvis, Chest, Neck, Head, LShoulder, LElbow, LHand, RShoulder, RElbow, RHand, LHip, LKnee, LFoot, RHip, RKnee, RFoot, Count};
struct Particle {Vec3 p,v,rest; float mass,radius; bool contact=false;};
struct Link {int a,b; float length,radius;};
struct Box {Vec3 center,half;};
enum PropKind {RubberBall, SteelBall, Crate, Barrel, Cone, FoamBlock, PropKindCount};
struct Prop {
    int kind;
    Vec3 p,v,half;
    float radius,mass,restitution,friction;
    bool contact=false;
};
struct Telemetry {Vec3 com; float speed=0,balanceError=0,energy=0,poseError=0; int contacts=0;};
class Simulation {
public:
    static constexpr float dt=1.f/120;
    std::array<Particle,Count> bodies;
    std::vector<Link> links;
    std::vector<Box> boxes;
    std::vector<Prop> props;
    static constexpr int maxProps=24;
    State state=Balanced;
    Telemetry telemetry;
    Vec3 anchor, impactDirection, impactPoint, propPosition, propVelocity;
    float time=0,stateTime=0,lastImpact=0,gain=1,settleTime=0;
    int environment=0,stepCount=0;
    bool active=true,autoRecover=true;
    void reset(int scene=0);
    void step();
    void impulse(int body,Vec3 direction,float magnitude);
    void recover();
    int spawnProp(int kind,Vec3 position,Vec3 velocity,float scale=1,float mass=0);
    void clearProps(){props.clear();}
    void solveProps();
    float terrainHeight(float x,float z) const;
private:
    Vec3 footAnchor[2],stepStart,stepEnd;
    float stepPhase=1;
    int steppingFoot=0;
    void transition(State next);
    void measure();
    void controller();
    void solveDistance(int a,int b,float distance,float stiffness);
    void collide(Particle& p);
    struct PropContact {int body,prop;Vec3 normal;float incoming;};
    std::vector<PropContact> propContacts;
    bool propSurface(const Prop& p,Vec3 point,float radius,Vec3& normal,float& depth) const;
    void collideProps();
    void reactToCollision(float magnitude,Vec3 direction,Vec3 point);
};
}
