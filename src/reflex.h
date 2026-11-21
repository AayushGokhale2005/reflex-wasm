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
struct Fixture {int kind;Vec3 p;float scale=1;};
struct Vehicle {
    bool enabled=false;
    Vec3 p{0,.72f,6},v;
    float yaw=0,speed=0,steering=0,throttle=0,brake=0,wheel=0,pitch=0,roll=0;
    int hits=0;
};
enum PropKind {RubberBall, SteelBall, Crate, Barrel, Cone, FoamBlock, PropKindCount};
struct Prop {
    int kind;
    Vec3 p,v,half;
    float radius,mass,restitution,friction;
    bool contact=false;
};
struct Projectile {Vec3 p,previous,velocity;float power=0,age=0;int hit=-1;bool flying=true;};
struct Telemetry {Vec3 com; float speed=0,balanceError=0,energy=0,poseError=0; int contacts=0;};
class Simulation {
public:
    static constexpr float dt=1.f/120;
    std::array<Particle,Count> bodies;
    std::vector<Link> links;
    std::vector<Box> boxes;
    std::vector<Fixture> fixtures;
    Vehicle car;
    bool vehicleFollower=false;
    float threat=0;
    int response=0;
    std::vector<Prop> props;
    std::vector<Projectile> projectiles;
    std::array<float,Count> injury{};
    static constexpr int maxProjectiles=64;
    static constexpr int maxProps=24;
    State state=Balanced;
    Telemetry telemetry;
    Vec3 anchor, impactDirection, impactPoint, propPosition, propVelocity;
    float time=0,stateTime=0,lastImpact=0,gain=1,settleTime=0;
    int environment=0,stepCount=0,shotCount=0,hitCount=0,lastHit=-1,recoveryAttempts=0;
    float recoveryProgress=0,disturbance=0;
    bool active=true,autoRecover=true,protective=true,persistent=false;
    int personality=0,grabbed=-1;
    float gravity=9.81f;
    static constexpr int observations=120,hidden=32,actions=48,weightCount=hidden*(observations+1)+actions*(hidden+1);
    std::array<float,weightCount> brainWeights{};
    std::array<float,observations> observation{};
    std::array<float,actions> motors{};
    std::array<float,hidden> neurons{};
    bool neural=false,goalTracking=false;
    int brainTick=0;
    Vec3 goal;
    void observe();
    void think();
    std::array<float,actions> advice() const;
    Vec3 grabTarget;
    void offset(Vec3 delta);
    void placeSubject(Vec3 base);
    void grab(int joint,Vec3 target);
    void release(){grabbed=-1;}
    void reset(int scene=0);
    void step();
    void impulse(int body,Vec3 direction,float magnitude);
    void recover();
    int spawnProp(int kind,Vec3 position,Vec3 velocity,float scale=1,float mass=0);
    void clearProps(){props.clear();}
    int addFixture(int kind,Vec3 p,float scale=1);
    bool editFixture(int index,Vec3 p,float scale);
    void removeFixture(int index);
    void rebuildFixtures();
    void setVehicle(bool enabled,Vec3 p,float yaw);
    void drive(float throttle,float steering,float brake);
    void updateVehicle();
    void collideVehicle(Particle& b);
    void collideVehicleProps();
    float supportHeight(float x,float z,float ceiling,bool vehicleSurface=true) const;
    float bounds() const {return environment==8?12.f:3.6f;}
    void solveProps();
    bool shoot(Vec3 origin,Vec3 direction,float power);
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
    void chooseRecoverySupport();
    void advanceProjectiles();
};
}
