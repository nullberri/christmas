// The optional second trip shares the continuous music with the globe.
const santaDuration=22;
const santaCues=[
 [0,'The globe fades away, leaving Santa’s sleigh.'],
 [2.25,'Over the antlers of his four reindeer, Santa spots the Prius on Mateo Street.'],
 [8.6,'Santa lands on Molino Street outside the garage, well ahead of the Prius.'],
 [12,'Santa locks his parked sleigh. The lights blink twice.'],
 [14,'Santa and Rudolph head for the garage exit.'],
 [16.4,'Santa spots the Prius again and waves as it passes.'],
 [20.5,'Back inside the snow globe.']
];
const ride=$('ride');
let savedYaw=0;
function updateSleighTarget(t){
 const active=t>=34.7&&cos(yaw)>.55&&mode!=='paused'&&mode!=='seek';
 if(active===ride.hidden)ride.hidden=!active;
 if(!active)return;
 // Project the actual parked model, including the current globe rotation.
 const p=V(0,1.15,0).applyMatrix4(parkedSleigh.matrixWorld).project(eye);
 const x=(1+p.x)*W/2,y=(1-p.y)*H/2;
 const size=max(44,55*c.clientWidth/W);
 ride.style.left=100*x/W+'%';ride.style.top=100*y/H+'%';
 ride.style.width=ride.style.height=size+'px';
 star(x-5,y-18,6+4*sin(clock*3),.65+.3*sin(clock*3),.18)
}
function onSleigh(e){
 if(ride.hidden||santaStory||mode==='paused')return false;
 const b=ride.getBoundingClientRect();
 return e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom
}
function flyWithSanta(){
 if(santaStory||ride.hidden||mode==='paused')return;
 savedYaw=desiredYaw;yaw=desiredYaw;
 santaStory=true;resetView();lastCue='';taps.length=0;
 ride.hidden=$('again').hidden=true;$('pause').hidden=false;
 c.style.cursor='';
 lastT=stopped=0;
 startTime=now();mode='run';soundOn()
}
ride.onclick=flyWithSanta;
function endSantaStory(){
 santaStory=false;
 desiredYaw=yaw=savedYaw;
 flight.visible=false;restoreWalk();
 parkedSleigh.userData.cap.visible=true;
 parkedSleigh.rotation.y=pi/2+.14;
 lastCue=''
}

// Isolate the real sleigh on its own render layer as the village falls away.
const sleighLayer=2;
parkedSleigh.traverse(obj=>obj.layers.enable(sleighLayer));
const dimWorld=shader(quadVert,`
 uniform float amount;
 void main(){gl_FragColor=vec4(.001,.005,.006,amount);}`,
 {amount:{value:0}},{transparent:true,depthTest:false,depthWrite:false});
function aimAt(target,fov){
 setLens(fov);look.copy(target);eye.lookAt(look);eye.updateMatrixWorld();
 dome.position.copy(eye.position)
}
function santaIntro(t){
 photo(39,filmEnd);enterGlobe();
 const dim=step(t,0,1.16),zoom=step(t,.48,2.38);
 eye.position.lerp(V(-7.42,3.14,6.87),zoom);
 aimAt(look.clone().lerp(V(-1.7,1.19,.88),zoom),50);
 renderWorld(buffer);
 renderer.autoClear=false;
 dimWorld.uniforms.amount.value=dim;quad.material=dimWorld;
 renderer.render(screen,orth);
 renderer.clearDepth();eye.layers.set(sleighLayer);
 renderer.render(scene,eye);eye.layers.set(0);renderer.autoClear=true;
 finishRender();
 fade(1-dim,()=>{message(39);snow(clock,126)});
 burst(mid,H*.51,(t-1.63)/1.28,150,290)
}

// The two pairs stay harnessed through the change of camera.
const flight=group(scene),rig=group(flight),cockpit=group(flight),rider=group(rig);
const flyingTeam=hitchTeam(rig,4.1,2.4,.82,.22);
flight.visible=false;
{
 const b=new Batch(),fur=0xffefd4;
 santaCoat(b,rider);
 for(const side of [-1,1]){
  const z=.29*side;
  b.rod(0xce1329,[0,.53,z],[.47,.35,z],.115,0,9,.086);
  b.egg(fur,.436,.365,z,.078,.119,.105);
  b.egg(red,.574,.33,z,.131,.113,.106);
 }
 b.done(rider);
 rider.position.set(-.34,.956,0);rider.rotation.y=pi;
 for(const animal of flyingTeam){
  const {deer,side:s}=animal;
  const tack=new Batch();
  tack.rod(0xa60920,[-.385,.154,0],[-.455,.298,0],.226,velour,24,.203);
  tack.rod(gilt,[-.385,.154,0],[-.394,.173,0],.23,metal,24,.227);
  tack.rod(gilt,[-.446,.279,0],[-.455,.298,0],.21,metal,24,.207);
  // Follow the barrel rather than cutting a cylinder through the fur.
  const girth=(x,r)=>Array.from({length:24},(_,i)=>{
   const a=i*tau/24;
   return [x,.273*r*cos(a)-.008,.23*r*sin(a)]
  });
  tack.loft(0x9e101f,[girth(.02,1),girth(-.126,1)],velour);
  for(const x of [.012,-.117])tack.loft(gilt,[girth(x+.008,1.008),girth(x-.008,1.008)],metal);
  for(const side of [-1,1]){
   tack.egg(gilt,-.427,.22,side*.207,.047,.047,.027,metal);
   tack.egg(gilt,-.071,.014,side*.232,.059,.059,.028,metal);
   tack.egg(0x1d554c,-.071,.014,side*.254,.034,.034,.017,enamel);
   tack.egg(gilt,-.24,.313,side*.058,.032,.034,.034,metal)
  }
  tack.bulb(-.427,.22,s*.225,.036,0xffbd41,1.15);
  tack.done(deer)
 }
 // Foreground brass rim, reins and fur cuffs in Santa's field of view.
 const hands=new Batch();
 hands.box(0x760c1a,0,-.497,-.673,1.45,.15,.089,enamel);
 hands.rod(gilt,[-.73,-.411,-.66],[.73,-.411,-.66],.017,metal,16);
 for(let j=-6;j<=6;j++){
  hands.egg(gilt,j*.052,-.448,-.624,.006,.006,.006,metal);
  hands.bulb(j*.052,-.448,-.618,.007,0xffba53,1.21)
 }
 // Mittens face the viewer, with stitched stars and a sheepskin cuff.
 for(const s of [-1,1]){
  hands.rod(0xbb102b,[s*.19,-.451,-.368],[s*.138,-.337,-.474],.068,velour,16,.059);
  const mitten=[.61,0,s*.169];
  hands.round(0xa51227,s*.126,-.282,-.514,.055,.082,.056,velour,mitten);
  hands.round(0xc61a2b,s*.083,-.26,-.525,.031,.05,.036,velour,[.64,0,-s*.42]);
  hands.tor(gilt,s*.129,-.212,-.528,.025,.005,metal,[0,s*.5,0],24);
  for(let i=0;i<14;i++){
   const a=i*tau/14;
   hands.round(fur,s*(.145+.059*cos(a)),-.334+.038*sin(a),-.464+.046*sin(a),.022,.024,.025,velour)
  }
  // Project each stitch onto the turned ellipsoid so it stays on top
  // of the wool even at the edge of the cockpit.
  const turn=new T.Quaternion().setFromEuler(new T.Euler(...mitten));
  const center=V(s*.126,-.282,-.514);
  const stitch=(x,y)=>{
   const dir=V(-s*.22+x,.51+y,.86-.49*y).applyQuaternion(turn.clone().invert());
   const scale=V(.055,.082,.056);
   return dir.divide(scale).normalize().multiply(scale).multiplyScalar(1.037)
    .applyQuaternion(turn).add(center).toArray()
  };
  for(let i=0;i<6;i++){
   const a=i*pi/3+.28;
   const p=(r,angle=a)=>stitch(r*sin(angle),r*cos(angle));
   hands.sweep(0xffdfa2,[p(0),p(.24),p(.46)],.00146,velour,5,6);
   for(let d of [-1,1])hands.rod(0xffdfa2,p(.21),p(.336,a+.39*d),.00121,velour)
  }
 }
 hands.done(cockpit).position.set(0,-.027,-.037)
}
// The original tracking shot only sees one side of Mateo. Fill in the
// opposite block for the view over the roofs.
const roofs=group(flight);
{
 let trims=new Batch();
 for(let i=0;i<4;i++){
  const h=new T.Group(),b=new Batch();
  cottage(b,0,0,6.08,4.4+i*.53,[0x89322b,0x165145,0x383855,0x7d4b29][i],false,i+1);b.done(h);
  for(let j=0;j<3;j++){
   const x=-16.8+6.2*(i+j*4);
   const home=h.clone();home.position.set(x,0,7.96);home.rotation.y=pi;roofs.add(home);
   lampPost(trims,x,5.44);
   conifer(trims,x+2.88,6.75,3.7+rand()*1.7,i%2===0);
   trims.done(roofs);trims=new Batch();
   const back=h.clone();back.position.set(x+1.3,0,-13);roofs.add(back)
  }
 }
 trims.box(snowWhite,20,.05,8.1,52,.22,6.6);
 trims.done(roofs)
}
// Setbacks, snowy parapets and copper caps break up the skyline. The
// second row fills gaps between roofs as the flight camera banks.
function skyline(parent){
 const rng=variation(146);
 for(let row=0;row<2;row++){
  const b=new Batch();
  for(let i=-7;i<=7;i++){
   const z=i*5.74+row*2.85,x=-36-13*row-rng()*6;
   const h=8+row*5+rng()*11,w=4.32+rng();
   const tone=[0x213945,0x452f32,0x243242,0x25413f][(i+7+row)%4];
   b.box(tone,x,h/2,z,w,h,w,cityWindows);
   b.box(snowWhite,x,h,z,w+.2,.21,w+.2);
   const style=(i+7+row)%4;
   if(style===0){
    b.cyl(0x244949,x,h+1.64,z,.13,3.31,w*.7,metal,4,[0,pi/4,0]);
    b.cyl(gilt,x,h+3.84,z,.042,1.31,.089,metal,6);
    b.bulb(x,h+4.56,z,.124,0xff5738,1.8)
   }else if(style===1){
    b.box(tone,x,h+1.23,z,w*.68,2.46,w*.68,cityWindows);
    b.box(snowWhite,x,h+2.47,z,w*.72,.21,w*.72)
   }else{
    b.box(0x412f2a,x-.83,h+.62,z+1,.87,1.36,.77,brick);
    b.box(snowWhite,x-.83,h+1.33,z+1,.94,.17,.86)
   }
  }
  b.done(parent)
 }
}
skyline(roofs);
const beyondGarage=group(crossRoad,-12,0,0);
beyondGarage.rotation.y=pi;
skyline(beyondGarage);
// The Prius is still approaching Lagree on Mateo. Stay above the roofs
// and bank away before cutting to the other side of the block.
function mateoFlyover(t){
 const u=t-2.25;
 photo(t,t);
 sleigh.visible=false;cornerHouse.visible=false;animateDrive(9,0,false);
 uni.district.value=3;
 const x=43-6.5*u,y=15.25+.31*sin(u*1.57),z=.46+.57*sin(u*.93);
 eye.position.set(x,y+2.16,z);
 const gaze=step(t,2.52,5.65)*(1-step(t,6.2,8.52));
 const bank=step(t,6.8,8.6);
 const dip=mix(.26+.12*bank,1.15,gaze);
 aimAt(V(x-12*cos(dip),eye.position.y-12*sin(dip),z-.5*gaze-7*bank),75);
 eye.rotateZ(.058*sin(u*1.48)-.15*sin(pi*bank));eye.updateMatrixWorld();
 cockpit.position.copy(eye.position);cockpit.quaternion.copy(eye.quaternion);
 cockpit.translateY(-.04*gaze+.008*sin(t*4.32));
 cockpit.translateZ(-.044);
 rig.position.copy(eye.position);rig.quaternion.copy(eye.quaternion);
 rig.rotateY(-pi/2);
 for(const {deer,side,front} of flyingTeam){
  deer.position.y-=(front?1.57:2.43)+.31*gaze;
  deer.rotation.y=side*(.087+.055*sin(u*2.5))
 }
 tightenTraces(flyingTeam,-.609,-.239-.04*gaze+.008*sin(t*4.32),.129)
}

// Molino runs along x = -15. The garage opens to the right at z = -17.
// Stop the runners in the street with the team spanning the open bay.
function molinoLanding(t,land){
 // Use the same exterior as the Prius approach, before the car gets here.
 const approachTime=33.5;
 photo(storyTime(approachTime),approachTime);
 // Track from across the street, behind the usual foreground cottages.
 vehicle.visible=westRow.visible=false;
 // The reverse angle removes the west anchor points with their houses.
 molinoLights.visible=false;
 uni.light.value=0;
 const u=t-8.6,brake=1.18,remaining=max(0,11.55-t);
 const roll=remaining<brake?remaining*remaining/(2*brake):remaining-brake/2;
 const x=-14.27-.73*(1-step(t,8.6,11.22)),z=-14.68+8.55*roll;
 const y=9.3*(remaining/2.95)**1.7;
 const pitch=.44*(1-step(t,8.8,11.33));
 rig.position.set(x,y,z);
 rig.rotation.set(.05*sin(2*u)*(1-land),-pi/2,pitch,'YXZ');
 parkedSleigh.visible=true;parkedSleigh.userData.cap.visible=false;
 parkedSleigh.position.copy(rig.position);parkedSleigh.quaternion.copy(rig.quaternion);
 uni.focus.value.set(x,0,z);
 streetMat.uniforms.forward.value.set(0,-1);
 const lower=step(t,8.6,11.65);
 // Lead the team through the orbit so the front antlers stay in frame.
 const azimuth=.38+.85*lower,radius=17+2.7*lower+1.55*sin(pi*lower);
 const center=z-3.13-1.14*sin(pi*lower);
 eye.position.set(x-radius*sin(azimuth),y*.7+4.35-.86*lower,center-radius*cos(azimuth));
 aimAt(V(x,y+1.42+.37*lower-1.4*pitch,center),63);
 tightenTraces(flyingTeam,-.91,1.35,.29);
 burst(mid,H*.635,(t-11.4)/.94,92,161)
}
function santaFlight(t){
 const pov=t<8.6,land=step(t,10.36,11.55);
 flight.visible=true;roofs.visible=cockpit.visible=pov;rider.visible=!pov;
 for(const [i,{deer,legs,front}] of flyingTeam.entries()){
  const phase=7.8*t+i*1.9;
  deer.rotation.y=0;
  deer.position.y=mix(1.03+.094*sin(phase)+(front&&!pov?.35:0),.785,land);
  deer.rotation.z=.072*cos(phase)*(1-land);
  // Swing the outstretched hooves underneath the body at touchdown.
  for(const {leg,s,end} of legs){
   const stride=.36*sin(phase+s*.66)+.14*s;
   leg.rotation.z=end*mix(stride,-Math.atan2(.43,.45),land)
  }
 }
 if(pov)mateoFlyover(t);
 else molinoLanding(t,land);
 renderWorld(buffer);finishRender();
 westRow.visible=molinoLights.visible=true;
 snow(clock,80)
}

const garageWalk=group(scene),indicators=group(garageWalk);
garageWalk.visible=false;
const remote=group(santa.limbs.find(l=>l.side===1).arm,.063,-.589,0);
remote.visible=false;
{
 const fob=new Batch();
 fob.box(ink,0,0,0,.106,.166,.091);
 fob.box(gilt,0,-.042,.047,.069,.052,.016,-1);
 fob.tor(gilt,0,.092,0,.041,.009,-1);
 fob.done(remote);
 const blink=new Batch();
 for(const s of [-1,1]){
  blink.egg(0xff9d18,-1.45+s*.7,1.29,-23.24,.102,.078,.064,4);
  blink.bulb(-1.45+s*.7,1.29,-23.16,.29,0xff941c,2.9)
 }
 blink.done(indicators)
}
function garageLock(t){
 photo(parkingStop,parkingStop+extraDrive);
 vehicle.visible=false;uni.focus.value.set(-100,0,-25);
 parkedSleigh.userData.cap.visible=false;
 garageWalk.visible=true;
 if(santa.root.parent!==garageWalk)garageWalk.add(santa.root);
 santa.root.visible=remote.visible=true;
 const press=step(t,12.25,12.88)*(1-step(t,13.58,14.03));
 const turn=step(t,13.55,14.55),walk=max(0,t-14.04),phase=walk*5.98;
 const x=.33-1.42*walk*step(walk,0,.66),z=-21.65+.71*walk;
 stroll(santa,x,z,phase,1,step(walk,0,.61));
 santa.root.position.y=.004;
 santa.root.rotation.y=pi+.6*(1-turn)-.45*turn;
 santa.torso.userData.head.rotation.y=.44*(1-turn)-.21*turn;
 for(const {arm,side} of santa.limbs){
  if(side>0){arm.rotation.z+=1.52*press;arm.rotation.x-=.26*press}
  else{arm.rotation.z=.85;arm.rotation.x=.23}
 }
 buck.position.y=.437+.016*cos(phase*2.6);
 for(const {leg,front,s} of hooves)leg.rotation.z=front*s*.49*sin(phase*1.3);
 const flash=t-sleighLockTime;
 indicators.visible=lockFlash(flash);
 const follow=step(t,13.85,16.46);
 eye.position.set(.95-6.46*follow,2.07,-14.52+1.28*follow);
 aimAt(V(mix(-.79,x-.84,follow),1.39,z-.64*(1-follow)),55);
 renderWorld(buffer);finishRender();
 // A small brass padlock snaps shut with the fob.
 const pop=step(flash,-.08,.14)*(1-step(flash,.83,1.22));
 if(pop>0){
  const p=V(-1.69,3.06,-24.65).project(eye);
  at((1+p.x)*mid,(1-p.y)*H/2,pop,()=>{
   glow(0,0,59,.81,1);
   const lift=-7*(1-step(flash,.04,.26));
   at(0,lift,1,()=>path('M-8 1 V-6 A8 8 0 0 1 8 -6 V1',null,'#ffe297',3.8));
   path('M-13 -2 H13 V16 H-13 Z','#ffdb83');
   oval(0,5,2.8,2.8,'#442011');rect(-1.3,5,2.6,6,'#442011');
   for(const s of [-1,1])at(0,0,s,()=>path('M19 -4 Q25 2 19 8 M24 -8 Q34 2 24 12',null,'#ffdf91',1.8),1)
  })
 }
}
function restoreWalk(){
 vehicle.visible=true;garageWalk.visible=remote.visible=false;
 if(santa.root.parent!==streets)streets.add(santa.root)
}
function streetWave(t){
 // Revisit the same pass from a lower angle at the opposite curb.
 const elapsed=24.12+(t-16.4)*.78;
 photo(storyTime(elapsed),elapsed);
 const p=pathAt(santaDistance(elapsed)-.66,3.71),a=p.angle;
 const dolly=step(t,16.4,21.25);
 const back=mix(5.36,2.32,dolly),across=mix(7.16,6.58,dolly);
 eye.position.set(p.x+back*cos(a)+across*sin(a),mix(3.45,1.86,dolly),p.z-back*sin(a)+across*cos(a));
 aimAt(V(p.x,1.24,p.z),53);
 const blend=step(t,20.46,santaDuration);
 if(blend===0)renderWorld(buffer);
 else{
  garageView.setSize(buffer.width,buffer.height);
  renderWorld(garageView);
  desiredYaw=yaw=savedYaw;
  photo(39,filmEnd);enterGlobe();renderWorld(buffer);
  renderer.autoClear=false;
  dissolve.uniforms.opacity.value=1-blend;quad.material=dissolve;
  renderer.render(screen,orth);renderer.autoClear=true;
  fade(blend,()=>message(39))
 }
 finishRender();snow(clock,110)
}
function showSanta(t){
 streetMat.uniforms.resolution.value.set(buffer.width,buffer.height);
 flight.visible=false;parkedSleigh.rotation.set(0,pi/2+.14,0);
 parkedSleigh.userData.cap.visible=true;
 if(t<12||t>=16.4)restoreWalk();
 if(t<2.25)santaIntro(t);
 else{
  desiredYaw=yaw=0;
  if(t<12)santaFlight(t);
  else if(t<16.4)garageLock(t);
  else streetWave(t)
 }
 fade(step(t,1.98,2.25)*(1-step(t,2.25,2.68)),()=>rect(0,0,W,H,'#fff0cd'));
 for(const cut of [8.6,12,16.4])fade(.48*(1-step(abs(t-cut),0,.19)),()=>rect(0,0,W,H,'#061718'))
}
