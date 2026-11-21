#include "reflex.h"
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <limits>
using namespace reflex;
static void check(bool x,const char* why){if(!x){std::cerr<<why<<'\n';std::exit(1);}}
static void finite(const Simulation &s){for(auto b:s.bodies)check(std::isfinite(b.p.length())&&std::isfinite(b.v.length()),"nonfinite character");check(std::isfinite(s.car.p.length()),"nonfinite car");}
int main(){
 Simulation a,b;a.reset(8);b.reset(8);check(a.car.enabled&&a.fixtures.size()==4,"test yard defaults");
 check(a.addFixture(8,{})==-1,"reject invalid structure kind");check(a.addFixture(0,{std::numeric_limits<float>::quiet_NaN(),0,0})==-1,"reject invalid structure coordinate");
 auto n=a.boxes.size();int fixture=a.addFixture(0,{6,0,0});check(a.boxes.size()==n+8,"stairs need eight colliders");check(a.editFixture(fixture,{7,0,0},1.5f),"edit structure");check(a.fixtures.back().p.x==7,"structure transform");a.removeFixture(fixture);check(a.boxes.size()==n,"deleting structure removes colliders");
 a.reset(8);a.drive(.8f,0,0);b.drive(.8f,0,0);bool anticipate=false,hit=false,down=false,recover=false;
 for(int tick=0;tick<1800;tick++){
  if(tick==220){a.drive(0,0,1);b.drive(0,0,1);}a.step();b.step();finite(a);
  anticipate|=a.threat>.1f;hit|=a.car.hits>0;down|=a.state==Down;recover|=a.state==Recovering;
  check((a.car.p-b.car.p).length()==0,"car replay differs");for(int j=0;j<Count;j++)check((a.bodies[j].p-b.bodies[j].p).length()==0,"character replay differs");
 }
 check(anticipate&&hit&&down&&recover,"vehicle must trigger brace, hit, settle, recovery");check(a.state==Balanced,"vehicle impact should recover once car stops");check(std::abs(a.car.speed)<.01f,"brake stops car");check(a.car.p.y<.8f,"car must not support itself");
 a.reset(8);a.drive(.8f,.6f,0);for(int i=0;i<180;i++)a.step();check(std::abs(a.car.yaw-3.14159265f)>.1f,"steering must turn car");
 a.reset(8);a.setVehicle(false,{},0);a.placeSubject({-3,2.14f,-.7f});bool settled=false,retried=false;
 for(int i=0;i<2400;i++){a.step();finite(a);settled|=a.state==Down;retried|=a.state==Recovering;}
 check(settled&&retried,"stair fall must settle and attempt recovery on raised surface");
 std::cout<<"PASS: world colliders, transforms, deterministic vehicle impacts, anticipation, braking, steering, elevated-surface recovery\n";
}
