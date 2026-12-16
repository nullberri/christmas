// The optional second trip shares the continuous music with the globe.
const santaDuration=22;
const santaCues=[
 [0,'The globe fades away, leaving Santa’s sleigh.'],
 [2.25,'Santa skims over a Christmas train with his four reindeer.'],
 [5.6,'Santa leans over the right rail to watch the Prius turn below.'],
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
 uniform float amount;varying vec2 v;
 // Sink the village into a cold night rather than black, so the sleigh lifts
 // off in front of faint lit windows and a moonlit glow along the rooftops.
 void main(){
  float r=length((v-vec2(.5,.42))*vec2(1.,.62));
  float hold=.9+.06*smoothstep(.15,.7,r)+.03*smoothstep(.55,.95,v.y);
  gl_FragColor=vec4(.003,.012,.026,amount*hold);
 }`,
 {amount:{value:0}},{transparent:true,depthTest:false,depthWrite:false});
function aimAt(target,fov){
 setLens(fov);look.copy(target);eye.lookAt(look);eye.updateMatrixWorld();
 dome.position.copy(eye.position)
}
function santaIntro(t){
 photo(39,filmEnd);enterGlobe();
 const dim=step(t,0,1.16),zoom=step(t,.48,2.38);
 eye.position.lerp(V(-7.42+globeSlide,3.14,6.87),zoom);
 aimAt(look.clone().lerp(V(parkedSleigh.position.x,1.19,.88),zoom),50);
 renderWorld(buffer);
 renderer.autoClear=false;
 dimWorld.uniforms.amount.value=dim;quad.material=dimWorld;
 renderer.render(screen,orth);
 renderer.clearDepth();eye.layers.set(sleighLayer);
 renderer.render(scene,eye);eye.layers.set(0);renderer.autoClear=true;
 finishRender();
 fade(1-dim,()=>message(39));
 burst(mid,H*.51,(t-1.63)/1.28,150,290)
}

// The two pairs stay harnessed through the change of camera.
const flight=group(scene),rig=group(flight),cockpit=group(flight),rider=group(rig);
const flyingTeam=hitchTeam(rig,4.1,2.4,.82,.22);
flight.visible=false;

// A separate sky for the open sleigh. Sample by direction so stars and the
// moon stay put as the camera pitches over the train and banks into town.
const moonMap=new T.Texture(new Image());
const polarSky=mesh(flight,dome.geometry,shader(`
 varying vec3 ray;
 void main(){
  ray=position;
  // Ignore camera translation, including in the road reflection. Pin the
  // sky to the far plane so its shell never slices through distant towers.
  vec4 clip=projectionMatrix*vec4(mat3(modelViewMatrix)*ray,1.);
  gl_Position=clip.xyww;
 }`,`
 varying vec3 ray;
 uniform sampler2D grain,moonMap;
 uniform float rideTime;
 vec3 stars(vec2 p,float scale){
  vec2 uv=p*scale;
  vec4 seed=textureLod(grain,(floor(uv)+.5)/256.,0.);
  vec2 q=(fract(uv)-.17-.66*seed.xy);
  float d=dot(q,q);
  float flash=.74+.26*sin(3.*rideTime+seed.w*87.);
  float light=exp(-d*412.)+.17*exp(-d*52.);
  light+=.54*exp(-78.*min(abs(q.x),abs(q.y))-d*17.)*step(.984,seed.z);
  return mix(vec3(.49,.81,1.),vec3(1.,.77,.37),seed.w)*light*flash*smoothstep(.84,1.,seed.z);
 }
 void main(){
  vec3 d=normalize(ray);
  float x=atan(d.z,-d.x),y=d.y;
  vec3 sky=mix(vec3(.026,.083,.116),vec3(.002,.008,.032),smoothstep(-.084,.42,y));
  vec2 uv=vec2(x,asin(clamp(y,-1.,1.)));
  sky+=(stars(uv,28.)+.53*stars(uv,54.))*smoothstep(.02,.32,y);

  // Two translucent curtains, with a bright lower edge and long fine rays.
  for(int i=0;i<2;i++){
   float layer=float(i),t=rideTime*.16+layer*5.;
   float u=x+.042*sin(7.*x+t)+.063*y+.013*sin(16.*x-t);
   float base=.187+.071*sin(u*5.+t)+.029*sin(u*13.-t)+.075*layer;
   float h=y-base;
   vec3 folds=texture2D(grain,vec2(u*.45+.04*t,.035*t)).rgb;
   float thread=texture2D(grain,vec2(u*2.7-.08*t,.07*t)).a;
   float bands=(.24+.86*folds.g)*(.46+folds.b*.76+thread*.38);
   float glow=smoothstep(-.046,.022,h)*exp(-max(0.,h)*(6.8+7.*folds.r));
   vec3 tint=mix(vec3(.009,.24,.144),vec3(.083,.048,.228),smoothstep(.004,.21,h)+layer*.13);
   sky+=tint*glow*bands*(.67-.39*layer)*(.66+.34*sin(4.*u+.58*t));
  }
  // Project the baked lunar disc onto its own tangent plane. Keep the
  // halo in the sky so it passes behind the rooftops with the moon.
  vec3 center=vec3(-cos(.753)*cos(.322),sin(.322),-sin(.753)*cos(.322));
  vec3 east=normalize(cross(center,vec3(0.,1.,0.)));
  vec2 moon=vec2(dot(d,east),dot(d,cross(east,center)))/.052;
  float r=length(d-center)/.052;
  float edge=max(.006,fwidth(r));
  float lod=log2(float(textureSize(moonMap,0).x)*length(dFdy(moon))/2.08);
  sky+=vec3(.098,.157,.29)*exp(-r*.48)+vec3(.48,.34,.17)*exp(-abs(r-1.)*4.2);
  if(r<1.06){
   float dust=textureLod(moonMap,.5+moon/2.08,lod).r;
   vec3 light=mix(vec3(.073,.114,.19),vec3(2.06,1.72,1.14),dust*dust*dust);
   light+=vec3(.17,.15,.12)*smoothstep(.87,1.,r);
   sky=mix(sky,light,1.-smoothstep(1.-edge,1.+edge,r));
  }
  gl_FragColor=vec4(sky,1.);
 }`,{grain:{value:grain},moonMap:{value:moonMap},rideTime:{value:0}},{side:T.BackSide,depthWrite:false}));
// Draw after opaque scenery so hidden sky pixels skip the fragment shader.
polarSky.renderOrder=10;
polarSky.frustumCulled=false;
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
 const hands=new Batch();
 cockpitRail(hands);
 // Mittens face the viewer, with stitched stars and a sheepskin cuff.
 for(const s of [-1,1]){
  hands.sweep(0xbb102b,[[s*.197,-.51,-.058],[s*.19,-.451,-.368],[s*.138,-.337,-.474]],.087,velour,16,12,.059);
  const mitten=[.61,0,s*.169];
  hands.round(0xb6112a,s*.126,-.282,-.514,.055,.082,.056,mittenKnit,mitten);
  hands.round(0xcf1a2b,s*.083,-.26,-.525,.031,.05,.036,mittenKnit,[.64,0,-s*.42]);
  hands.tor(gilt,s*.129,-.212,-.528,.025,.005,metal,[0,s*.5,0],24);
  for(let i=0;i<14;i++){
   const a=i*tau/14;
   hands.round(fur,s*(.145+.059*cos(a)),-.334+.038*sin(a),-.464+.046*sin(a),.022,.024,.025,fleece)
  }
  // Project each stitch onto the turned ellipsoid so it stays on top
  // of the wool even at the edge of the cockpit.
  const turn=new T.Quaternion().setFromEuler(new T.Euler(...mitten));
  const center=V(s*.126,-.282,-.514);
  const stitch=(x,y)=>{
   const dir=V(-s*.22+x,.51+y,.86-.49*y).applyQuaternion(turn.clone().invert());
   const scale=V(.055,.082,.056);
   return dir.divide(scale).normalize().multiply(scale).multiplyScalar(1.042)
    .applyQuaternion(turn).add(center).toArray()
  };
  for(let i=0;i<6;i++){
   const a=i*pi/3+.28;
   const p=(r,angle=a)=>stitch(r*sin(angle),r*cos(angle));
   const ivory=0xffe7b7;
   hands.sweep(ivory,[p(.056),p(.24),p(.46)],.00185,velour,6,6);
   hands.egg(ivory,...p(.46),.0026);
   for(const d of [-1,1]){
    hands.rod(ivory,p(.25),p(.362,a+.35*d),.00151,velour);
    hands.rod(ivory,p(.164),p(.087,a+d*pi/6),.00135,velour)
   }
   hands.egg(ivory,...p(.37,a+pi/6),.0021)
  }
  hands.egg(gilt,...stitch(0,0),.0045,.0045,.0045,metal)
 }
 hands.done(cockpit).position.set(0,-.027,-.037)
}
// The camera looks straight down onto the gunwale during the turn.
// Run the same inlay around the corner, with the lamps on the inner face.
function cockpitRail(b){
 const ruby=0x780e21,brass=0xf3b34d,green=0x008367;
 b.box(ruby,-.043,-.497,-.66,1.375,.15,.089,enamel);
 b.box(ruby,.687,-.497,.31,.089,.15,2.03,enamel);
 b.box(0x4c0d1a,0,-.579,.31,1.4,.038,1.95,velour);
 function rail(x,z,dx,dz,count){
  const p=(u,v=0,h=0)=>[x+u*dx-v*dz,-.422+h,z+u*dz+v*dx];
  const len=count*.15;
  for(const s of [-1,1]){
   b.rod(brass,p(0,s*.037),p(len,s*.037),.007,metal,12);
   b.rod(0xd28739,p(0,s*.026),p(len,s*.026),.0015,metal)
  }
  for(let i=0;i<count;i++){
   const u=(i+.5)*.15;
   // Paired gold scrolls flank an enamel stud.
   for(const s of [-1,1]){
    const leaf=[p(u+s*.017,0),p(u+s*.042,.011*s),p(u+s*.061,.008*s),p(u+s*.065,-.002*s),p(u+s*.056,-.004*s)];
    b.sweep(brass,leaf,.0032,metal,6,19,.0007);
    b.egg(brass,...leaf.at(-1),.0017,.0017,.0017,metal);
    b.egg(brass,...p(u+s*.043,-s*.009),.0032,.0032,.0032,metal)
   }
   b.egg(brass,...p(u),.023,.008,.017,metal);
   b.round(green,...p(u,0,.005),.012,.008,.011,enamel);
   for(const s of [-1,1]){
    const lamp=p(u+s*.0375,.046,-.032);
    b.egg(brass,...lamp,.011,.011,.011,metal);
    b.egg(0xffbf51,...p(u+s*.0375,.053,-.032),.007,.007,.007,4.5)
   }
  }
 }
 rail(-.675,-.66,1,0,9);
 rail(.687,-.66,0,1,13);
 for(const [y,r,h] of [[-.432,.057,.018],[-.415,.05,.021],[-.399,.041,.012]]){
  b.cyl(brass,.687,y,-.66,r,h,r+.003,metal,24)
 }
 b.round(green,.687,-.394,-.66,.036,.029,.036,enamel);
 b.tor(brass,.687,-.392,-.66,.036,.004,metal,[pi/2,0,0],24)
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
   // Leave room for the inside pavement at the bend.
   if(x>-16){
    const back=h.clone();back.position.set(x+1.3,0,-13);roofs.add(back)
   }
  }
 }
 trims.box(snowWhite,20,.05,8.1,52,.22,6.6);
 trims.done(roofs)
}
// Setbacks, snowy parapets and copper caps break up the skyline. The
// second row fills gaps between roofs as the flight camera banks.
function skyline(parent,material=solid){
 const rng=variation(146);
 for(let row=0;row<2;row++){
  const b=new Batch();
  for(let i=-7;i<=7;i++){
   // Integral bay widths and 1.25 m floors match the facade shader.
   const z=i*6+row*3,x=-36-13*row-Math.floor(rng()*6);
   const h=1.25*Math.floor(5+row*7+rng()*9),w=rng()>.39?5:4;
   const tone=[0x385568,0x734238,0x324364,0x33565a][(i+7+row)%4];
   b.box(tone,x,h/2,z,w,h,w,cityWindows);
   const cornice=(y,size)=>{
    b.box(0x274052,x,y-.105,z,size+.27,.22,size+.27,cityTrim);
    b.box(snowWhite,x,y+.065,z,size+.36,.154,size+.36,cityTrim)
   };
   cornice(h,w);
   if(!row){
    cornice(3.75,w);
    // A low arcade on the far sidewalk, visible when Santa looks down.
    const front=x+w/2;
    b.box(0x163137,front,.99,z,.26,2.13,w,cityTrim);
    b.box(i%3?0xffc068:0xff9550,front+.15,1.18,z,.08,1.54,w-.68,cityLight);
    b.box(0x243444,front+.238,1.6,z,.096,.101,w-.43,cityTrim);
    for(let j=-2;j<=2;j++){
     b.box(0x1d2e38,front+.24,1.14,z+j*(w-.57)/4,.16,1.86,.12,cityTrim)
    }
    b.box(i%2?0xbb2136:0x177665,front+.5,2.12,z,1.17,.29,w,cityTrim,[0,0,-.2]);
    b.box(snowWhite,front+.5,2.28,z,1.21,.116,w+.12,cityTrim,[0,0,-.2]);
    for(let j=-3;j<=3;j++)b.bulb(front+1.11,1.92,z+j*w/7,.081,0xffb64b,1.45);
    b.spill(front+.34,.035,z,2.86,4.2,-.93);
    b.spill(front+1.2,.04,z,2.18,w*.6,.155);
    for(const s of [-1,1]){
     for(const edge of [-1,1])b.box(0x9b8072,x+edge*w*.5,h*.5,z+s*(w*.5-.048),.19,h,.19,cityTrim)
    }
   }
   const style=(i+7+row+(i%3===0?2:0))%4;
   if(style===0){
    b.cyl(0x326565,x,h+1.4,z,.68,2.8,w*.71,cityTrim,4,[0,pi/4,0]);
    b.cyl(0xffbb56,x,h+3.1,z,.53,.68,.53,cityLight,8);
    b.cyl(0x1e4046,x,h+3.95,z,.056,1.1,.82,cityTrim,8);
    b.cyl(gilt,x,h+4.84,z,.052,1.07,.089,cityTrim,6);
    b.bulb(x,h+5.46,z,.147,0xff7641,2.3)
   }else if(style===1){
    b.box(tone,x,h+1.25,z,3,2.5,3,cityWindows);
    cornice(h+2.5,3)
   }else if(style===2){
    b.box(tone,x,h+.625,z,w-1,1.25,w-1,cityWindows);
    cornice(h+1.25,w-1);
    b.cyl(0x4b3842,x,h+2.25,z,1.14,2.,1.14,cityTrim,10);
    b.cyl(snowWhite,x,h+3.56,z,.04,.74,1.38,cityTrim,10)
   }else{
    b.box(0x68382f,x-.83,h+.62,z+1,.87,1.36,.77,cityTrim);
    b.box(snowWhite,x-.83,h+1.33,z+1,.94,.17,.86,cityTrim)
   }
  }
  b.done(parent,material)
 }
}
// Keep the towers behind the entire street now visible past the fork.
skyline(group(roofs,-40,0,0));
// Line the far side of Molino in its own street coordinates.
const farBlock=group(roofs);
farBlock.rotation.y=-streetYaw;
farBlock.position.copy(streetOffset).negate().applyAxisAngle(upAxis,-streetYaw);
const northSkyline=group(farBlock,-42,0,-6);
northSkyline.rotation.y=pi;
skyline(northSkyline);
const molinoSkyline=group(scene);
molinoSkyline.visible=false;
const beyondGarage=group(molinoSkyline,-12,0,0);
beyondGarage.rotation.y=pi;
const molinoTowerMaterial=shader(solid.vertexShader,solid.fragmentShader,
 {...solid.uniforms,fixedTowerFaces:{value:1}},{side:T.DoubleSide});
skyline(beyondGarage,molinoTowerMaterial);
// Half-second marks from 2.25s. Once clear of the cottages the sleigh
// flies level along Mateo. Only Santa's head follows the car below.
const flyoverPath=new T.CatmullRomCurve3([
 V(30,9.1,11.85),V(24.8,9.39,12.41),V(19.6,10.82,14.56),
 V(14.4,12.62,17.63),V(9.1,13.38,19.13),V(3.4,15.05,17.2),
 V(-2.35,16.15,13.6),V(-7.8,16.25,9.55),V(-12.8,16.25,6.67),
 V(-17.4,16.25,5.53),V(-21.6,16.25,5.4),V(-25.7,16.25,5.4),
 V(-29.8,16.25,5.4),V(-33.9,16.25,5.4)
],false,'catmullrom');
function mateoFlyover(t){
 const u=t-2.25;
 // Replay the actual approach, indicator and steering, with the fork
 // reached at 5.9s. Santa is still in the sleigh during this pass.
 const elapsed=21.3+(t-5.9);
 photo(storyTime(elapsed),elapsed);
 santa.root.visible=sleigh.visible=false;
 const engine=christmasTrain(t);
 const progress=2*u/(flyoverPath.points.length-1);
 flyoverPath.getPoint(progress,eye.position);
 const {x,z}=eye.position;
 const crest=step(t,4.1,5.45);
 const railAngle=Math.atan2(engine.z-z,max(8,x-engine.x))*(1-step(t,3.26,4.16))
  +.075*step(t,2.76,3.44)*(1-step(t,3.55,4.28));
 const tangent=flyoverPath.getTangent(progress);
 const heading=mix(railAngle,Math.atan2(tangent.z,-tangent.x),crest);
 const pitch=mix(.26+.38*step(t,2.95,4.25),.075,crest);
 const roll=.042*sin(u*3)*(1-crest)-.125*sin(pi*step(t,4.15,5.96));
 const forward=(a,d)=>V(-cos(d)*cos(a),-sin(d),cos(d)*sin(a));
 rig.position.copy(eye.position);
 rig.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(rig.position,forward(heading,pitch).add(rig.position),upAxis));
 rig.rotateZ(roll);
 cockpit.position.copy(rig.position);cockpit.quaternion.copy(rig.quaternion);
 const handLift=-.045+.008*sin(t*4.32);
 cockpit.translateY(handLift);
 cockpit.translateZ(-.044);
 rig.rotateY(-pi/2);
 for(const {deer,side,front} of flyingTeam){
  deer.position.y-=front?2.05:2.91;
  deer.rotation.y=side*(.087+.055*sin(u*2.5))
 }
 tightenTraces(flyingTeam,-.609,-.239+handLift,.129);
 // Turn toward the intersection, lean beyond the rail, then hold the
 // Prius in frame for the last second while the sleigh keeps going.
 const turn=step(t,5.38,7.15),lean=step(t,5.68,6.78);
 const reach=.67*lean-.21*step(t,7.13,8.55);
 eye.position.add(V(reach,.12*lean+.072*sin(pi*lean),-.034*lean).applyQuaternion(cockpit.quaternion));
 const offset=vehicle.position.clone().sub(eye.position);
 const bearing=mix(heading,Math.atan2(offset.z,-offset.x),turn);
 const dip=mix(pitch,Math.atan2(-offset.y,Math.hypot(offset.x,offset.z))+.05,step(t,5.86,7.38));
 aimAt(forward(bearing,dip).add(eye.position),75-19*step(t,6.15,7.6));
 eye.rotateZ(roll-.066*sin(pi*lean));eye.updateMatrixWorld()
}

// In the reverse shot, a pocket park leaves the orbit across Molino open.
const landingPark=group(flight);
{
 const b=new Batch(),rng=variation(1225),pine=0x104634,wood=0x864126;
 b.box(snowWhite,-29,.04,-19,15.4,.226,32);
 b.box(0x443f44,-22.31,.088,-19,1.8,.15,31.8,masonry);
 for(let j=0;j<83;j++)for(let i=0;i<3;i++){
  const color=[0x87726a,0x806b67,0x817071,0x76696a][(i+j*3+j%3)%4];
  b.box(color,-22.91+i*.6,.162,-34.56+j*.38,.583,.024,.361,masonry)
 }
 // Scalloped garland and small lanterns at the curb.
 for(let i=0;i<=13;i++){
  const z=-3-i*2.4;
  b.cyl(ink,-20.04,.54,z,.067,.82,.093,metal,8);
  b.cyl(gilt,-20.04,.91,z,.11,.12,.11,metal,8);
  b.cyl(0xffb742,-20.04,1.04,z,.087,.2,undefined,2.8,8);
  b.cyl(ink,-20.04,1.19,z,.02,.13,.15,metal,8);
  b.bulb(-20.15,1.05,z,.094,0xffb042,2);
  b.spill(-20.04,.166,z,1.32,1.5,.26);
  if(!i)continue;
  const garland=[];
  for(let k=0;k<=12;k++){
   const p=[-20.04,.9-.36*sin(pi*k/12),z+k*.2];
   garland.push(p);
   b.bulb(p[0]-.079,p[1],p[2],.037,k%3?0xffd47b:0xff3925,1.6);
   if(k%3===1)b.egg(snowWhite,p[0],p[1]+.068,p[2],.09,.058,.17)
  }
  b.line(pine,garland,.081);
 }
 // Slatted benches face the street, with snow along the backrests.
 for(const z of [-7,-12.4,-17.45,-23.3,-28.4]){
  for(const s of [-1,1]){
   b.box(ink,-21.02,.41,z+s*.68,.39,.51,.085,metal);
   b.rod(ink,[-21.21,.36,z+s*.68],[-21.31,1.13,z+s*.68],.045,metal)
  }
  for(let j=0;j<3;j++){
   b.box(wood,-21.18+j*.166,.65,z,.15,.072,1.88,timber);
   b.box(wood,-21.21-j*.028,.79+j*.141,z,.066,.116,1.88,timber)
  }
  b.box(snowWhite,-21.27,1.16,z,.127,.072,1.93);
  b.spill(-21.05,.178,z,.92,1.7,-.8)
 }
 for(let i=0;i<90;i++){
  const z=-3-rng()*29;
  b.egg(snowWhite,-23.45-rng()*.28,.12,z,.38,.11+rng()*.13,.35+rng()*.49);
  b.egg(snowWhite,-20.09,.17,z,.18+rng()*.19,.09+rng()*.14,.37)
 }
 for(const [x,z,h] of [[-23.9,-6,3.6],[-24,-10.5,2.7],[-24,-15,2.21],[-24.8,-18.34,1.88],
  [-24.12,-17.54,1.13],[-24.45,-24.46,2.3],[-25.24,-23.93,1.33],[-25,-29,3.1],
  [-28.49,-24.25,1.36],[-28.32,-21.11,1.17]]){
  conifer(b,x,z,h,h>1.3);
  b.egg(snowWhite,x,.15,z,h*.38,.155,h*.41)
 }
 // Boot prints between the walkway and the snowman.
 for(let j=0;j<17;j++){
  const x=-23.64-j*.32,z=-20.62-j*.168+.37*sin(j*.45)+.094*(j%2?1:-1);
  // Heading of the walk between this print and the next.
  const angle=Math.atan2(.168-.1665*cos(j*.45),-.32);
  b.print(x,.157,z,.17,.085,1,angle)
 }
 b.done(landingPark);
 b.prints.done(landingPark,printMat);
 const snowman=group(landingPark,-26.68,.15,-21.04),frost=new Batch();
 snowman.rotation.y=-1.09;
 const coal=0x191622,wool=0xcc1531;
 frost.spill(0,.008,0,.87,.79,-.72);
 frost.round(snowWhite,0,.04,0,.64,.114,.54);
 frost.round(snowWhite,0,.36,0,.445,.41,.43);
 frost.round(snowWhite,0,.875,0,.337,.34,.332);
 frost.round(snowWhite,0,1.315,0,.288,.278,.282);
 for(const side of [-1,1]){
  frost.egg(coal,side*.102,1.36,.261,.032);
  frost.line(wood,[[side*.25,.9,0],[side*.47,1.02,.04],[side*.624,1.27,.09]],.028,timber);
  frost.rod(wood,[side*.553,1.155,.067],[side*.711,1.187,.073],.019,timber)
 }
 for(let j=-2;j<=2;j++)frost.egg(coal,j*.053,1.21+.011*j*j,.258-.003*j*j,.017);
 frost.rod(0xf56d16,[0,1.303,.26],[0,1.343,.51],.054,0,9,.005);
 for(const y of [.762,.907,1.036])frost.egg(coal,0,y,.337-1.52*(y-.875)**2,.036);
 frost.cyl(wool,0,1.11,0,.278,.123,.318,velour,20);
 frost.box(wool,.147,.969,.288,.107,.343,.052,velour,[.2,0,.19]);
 frost.round(pine,0,1.52,0,.287,.233,.284,velour);
 frost.cyl(wool,0,1.493,0,.299,.087,.3,velour,20);
 frost.egg(0xffeaca,0,1.765,0,.088);
 frost.done(snowman)
}

// Sample the same descent for the sleigh and the sparks left in its wake.
// No frame history is needed on a pause, a seek or a second trip.
function landingPose(t){
 const brake=1.18,remaining=max(0,11.55-t);
 const roll=remaining<brake?remaining*remaining/(2*brake):remaining-brake/2;
 const x=-14.27-.73*(1-step(t,8.6,11.22)),z=-14.68+8.55*roll;
 const y=9.3*(remaining/2.95)**1.7;
 const pitch=.44*(1-step(t,8.8,11.33));
 return {x,y,z,pitch}
}
const settleSleigh=(()=>{
 const contact=new Batch();
 for(const {deer} of flyingTeam){
  const {x,z}=deer.position;
  contact.spill(x,.004,z,1.14,.66,-.74);
  for(const end of [-1,1])for(const s of [-1,1]){
   contact.spill(x+end*.31,.005,z+s*.135,.24,.15,-.95)
  }
 }
 for(const side of [-1,1]){
  contact.spill(0,.003,side*.65,2.83,.19,-.94);
  contact.spill(-1.77,.004,side*.7,1.59,.93,.41)
 }
 const shadow=contact.patches.done(landingPark,spillMat);
 shadow.rotation.y=-pi/2;
 const strength=shadow.geometry.attributes.lit;
 const weights=strength.array.slice();
 strength.setUsage(T.DynamicDrawUsage);

 // The two curling gold trails break into short bouncing flecks as the
 // runners touch the paving. Draw them in depth, including the reflection.
 const count=320,geo=new T.BufferGeometry(),rng=variation(251225);
 const motes=Array.from({length:count},()=>[rng(),rng(),rng(),rng()]);
 const pos=new T.BufferAttribute(new Float32Array(3*count),3).setUsage(T.DynamicDrawUsage);
 const lum=new T.BufferAttribute(new Float32Array(count),1).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',pos);geo.setAttribute('lum',lum);
 const trail=new T.Points(geo,shader(`
  uniform float height;
  attribute float lum;
  varying float power;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   power=lum;
   gl_PointSize=clamp(height*(.17+.28*lum)/max(1.,-p.z),2.,54.);
   gl_Position=projectionMatrix*p;
  }`,`
  varying float power;
  void main(){
   vec2 st=gl_PointCoord-.5;
   float r=dot(st,st);
   float star=exp(-52.*min(abs(st.x),abs(st.y))-r*14.);
   float light=exp(-334.*r)*3.+exp(-22.*r)*.29+star*.53;
   gl_FragColor=vec4(vec3(1.,.51,.108)*power*light,1.);
  }`,{},{transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
 trail.frustumCulled=false;
 landingPark.add(trail);
 return (t,x,y,z)=>{
  shadow.position.set(x,0,z);
  const weight=1-step(y,0,1.05);
  for(let i=0;i<weights.length;i++)strength.setX(i,weights[i]*weight);
  strength.needsUpdate=true;
  for(let i=0;i<count;i++){
   const [a,b,c,d]=motes[i],side=i%2?1:-1;
   const age=mod(a+t*.97,1),born=t-age/.97;
   const p=landingPose(born),dust=1-step(p.y,0,.54);
   const runner=1.78-dust*3.14*b;
   const radius=(.04+age*(.39+.71*c))*(1.+dust);
   const dx=side*.65+radius*sin(tau*d+age*4.);
   const dy=.08+runner*sin(p.pitch)+radius*cos(tau*d+age*4.)+.22*age-.48*age*age;
   pos.setXYZ(i,p.x+dx,max(.036,p.y+dy)+dust*.36*sin(age*pi),p.z+runner*cos(p.pitch)+age*(c-.5)*1.8);
   lum.setX(i,(.26+.87*c*c)*(1-age)**1.7*(1-step(born,11.44,11.62))*(.73+.27*cos(b*19.+age*23.)))
  }
  pos.needsUpdate=lum.needsUpdate=true
 }
})();
// Molino runs along x = -15. The garage opens to the right at z = -17.
// Stop the runners in the street with the team spanning the open bay.
function molinoLanding(t,land){
 // Use the same exterior as the Prius approach, before the car gets here.
 const approachTime=21.5+extraDrive;
 photo(storyTime(approachTime),approachTime);
 // The X3 has not arrived yet when Santa parks.
 animateX3(0,false);
 // Track from across the street, behind the usual foreground cottages.
 vehicle.visible=westRow.visible=false;
 // The reverse angle removes the west anchor points with their houses.
 molinoLights.visible=false;
 uni.light.value=0;
 const u=t-8.6,{x,y,z,pitch}=landingPose(t);
 rig.position.set(x,y,z);
 rig.rotation.set(.05*sin(2*u)*(1-land),-pi/2,pitch,'YXZ');
 parkedSleigh.visible=true;parkedSleigh.userData.cap.visible=false;
 parkedSleigh.position.copy(rig.position);parkedSleigh.quaternion.copy(rig.quaternion);
 uni.focus.value.copy(rig.position);
 settleSleigh(t,x,y,z);
 streetMat.uniforms.forward.value.set(0,-1);
 const lower=step(t,8.6,11.65);
 // Lead the team through the orbit so the front antlers stay in frame.
 const azimuth=.38+.85*lower,radius=17+2.7*lower+1.55*sin(pi*lower);
 const center=z-3.13-1.14*sin(pi*lower);
 eye.position.set(x-radius*sin(azimuth),y*.7+4.35-.86*lower,center-radius*cos(azimuth));
 aimAt(V(x,y+1.42+.37*lower-1.4*pitch,center),63);
 tightenTraces(flyingTeam,-.91,1.35,.29)
}
function santaFlight(t){
 const pov=t<8.6,land=step(t,10.36,11.55);
 landingPark.visible=!pov;
 flight.visible=true;roofs.visible=cockpit.visible=pov;rider.visible=!pov;
 for(const [i,{deer,legs,front}] of flyingTeam.entries()){
  const phase=7.8*t+i*1.9;
  deer.rotation.y=0;
  deer.position.y=mix(1.03+.094*sin(phase)+(front&&!pov?.35:0),.772,land);
  deer.rotation.z=.072*cos(phase)*(1-land);
  // Swing the outstretched hooves underneath the body at touchdown.
  for(const {leg,s,end} of legs){
   const stride=.36*sin(phase+s*.66)+.14*s;
   leg.rotation.z=end*mix(stride,-Math.atan2(.43,.45),land)
  }
 }
 if(pov)mateoFlyover(t);
 else molinoLanding(t,land);
 rearPines.visible=!pov;
 // Molino's street coordinates are rotated relative to the train.
 polarSky.rotation.y=pov?0:streetYaw;
 polarSky.material.uniforms.rideTime.value=t;
 dome.visible=false;
 renderWorld(buffer);finishRender();
 dome.visible=true;
 rearPines.visible=westRow.visible=molinoLights.visible=true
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
 animateX3(0,false);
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
 trot(phase,step(walk,0,.61),-.58*press);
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
 finishRender()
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
