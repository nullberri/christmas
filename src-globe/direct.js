const streetMat=shader(vp,`
 varying vec3 P;uniform sampler2D mirrorMap,routeMask;uniform mat3 routeUV;uniform vec2 resolution,forward;uniform vec3 focus;uniform vec4 suvPose;uniform float end,light,district,suvShade,suvLight,sledX;
 `+snowGL+`
 float hash(vec2 p){vec3 h=fract(vec3(p.xyx)*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
 float noise(vec2 p){vec2 i=floor(p);vec2 t=smoothstep(0.,1.,fract(p));return mix(mix(hash(i),hash(i+vec2(1,0)),t.x),mix(hash(i+vec2(0,1)),hash(i+1.),t.x),t.y);}
 void main(){
 vec2 p=P.xz;
 if(end>.5&&length(p+vec2(0.,2.45))>8.47)discard;
 float n=noise(7.*p)+noise(64.*p)*.29;
 vec2 q=p*vec2(2.31,4.9);q.x+=.5*mod(floor(q.y),2.);
 // Fade the mortar to its average coverage when pavers get too small
 // to resolve. This keeps the low tracking shot from shimmering.
 vec2 dist=abs(fract(q)-.5);
 vec2 joints=smoothstep(.415,.5,dist);
 vec2 coverage=mix(joints,vec2(.085),smoothstep(.16,.8,fwidth(p)*vec2(2.31,4.9)));
 float seam=max(coverage.x,coverage.y);
 vec2 uv=gl_FragCoord.xy/resolution;uv.y=1.-uv.y;
 // Ripple the reflection gently and soften it with a short vertical streak.
 // Strong distortion of the sharp mirror image broke near objects such as
 // the number plate into jagged shards on the wet paving.
 uv+=(vec2(noise(p*23.),noise(p*3.7)*.6+n*.4)-vec2(.5,.6))*vec2(.007,.022)+seam*.003;
 vec2 px=1./resolution;
 vec3 a=texture2D(mirrorMap,uv).rgb*.3
  +(texture2D(mirrorMap,uv+vec2(0.,4.*px.y)).rgb+texture2D(mirrorMap,uv-vec2(0.,4.*px.y)).rgb)*.2
  +(texture2D(mirrorMap,uv+vec2(2.5*px.x,9.*px.y)).rgb+texture2D(mirrorMap,uv-vec2(2.5*px.x,9.*px.y)).rgb)*.15;
 // Each paver keeps its own tone and polish. Blend toward the average
 // where they shrink below a few pixels, like the mortar above.
 vec2 brick=floor(q);
 float resolve=1.-smoothstep(.12,.45,max(fwidth(q).x,fwidth(q).y));
 float tone=mix(1.,.8+.4*hash(brick),resolve),polish=mix(1.,.7+.6*hash(brick+17.3),resolve);
 vec3 col=vec3(.013,.021,.032)*(.45+n)*tone+a*(.15+.24*n)*polish;
 col*=1.-.52*seam;
 vec2 delta=p-focus.xz;
 vec2 car=vec2(dot(forward,delta),dot(vec2(-forward.y,forward.x),delta));
 bool garage=district==1.&&p.x>=-9.5&&p.x<6.5&&p.y< -8.&&p.y> -28.6;
 if(garage){
  vec2 slab=abs(fract((p+vec2(0.,1.))/3.4)-.5);
  float joint=smoothstep(.494,.5,max(slab.x,slab.y));
  // Dry concrete under cover. Diffuse pools follow the overhead fixtures.
  float pool=(.5+.5*cos((p.x+2.)*1.257))*(.5+.5*cos((p.y+16.8)*1.396));
  float grain=.79+.17*n+.18*noise(.83*p)+.08*noise(.31*p);
  // Worn, unsealed concrete: no reflections. Each pour cured a little
  // differently, tyres have polished nothing but left dark rubber along the
  // aisle, and grime and dust gather at the joints and toward the walls.
  vec2 pour=floor((p+vec2(0.,1.))/3.4);
  float cure=.9+.2*hash(pour);
  float drip=smoothstep(.7,.9,noise(p*1.7+3.1)+.25*noise(p*6.3))*(.5+.5*noise(p*13.));
  float rubber=smoothstep(.55,.95,noise(vec2(p.x*4.1,p.y*.22)))*(.45+.55*noise(p*.5));
  float sand=mix(.5,noise(p*29.)*.6+noise(p*67.)*.4,1.-smoothstep(.2,.7,fwidth(p.x)*29.));
  float fleck=step(.965,hash(floor(p*61.)))*(1.-smoothstep(.3,.8,fwidth(p.x)*61.));
  float edge=1.-smoothstep(.43,.5,max(slab.x,slab.y));
  float dust=(1.-edge)*.5+(1.-smoothstep(0.,2.5,min(p.y+28.6,6.-p.x)))*.6;
  col=(vec3(.088,.09,.092)*cure+vec3(.05,.043,.032)*pool*pool)*grain*(.86+.28*sand)*(1.-.2*joint);
  col*=1.-.3*drip-.2*rubber;
  col=mix(col,vec3(.1,.096,.088)*grain,.35*dust*(1.-joint));
  col+=vec3(.012)*fleck;
  col*=.36+.64*smoothstep(0.,1.4,min(p.y+28.6,6.-p.x));
 }
 // The focus follows the airborne sleigh during the descent. Its shadow
 // spreads and fades with altitude. The car always has zero clearance.
 float foot=length(car*vec2(.36,.78))/(1.+.37*focus.y);
 float contact=mix(.14+.86*smoothstep(.39,1.16,foot),1.,smoothstep(0.,2.58,focus.y));
 col*=contact;
 // The blue X3 that crosses Molino and parks to the left of the sleigh.
 vec2 sd=p-suvPose.xy,suv=vec2(dot(suvPose.zw,sd),dot(vec2(-suvPose.w,suvPose.z),sd));
 col*=mix(1.,garage?.29+.71*smoothstep(.57,1.21,length(suv*vec2(.4,.81))):.16+.84*smoothstep(.39,1.16,length(suv*vec2(.35,.75))),suvShade);
 float dx=car.x-2.15;
 float h=abs(abs(car.y)-.66);
 float beam=exp(-2.*h*h/max(.025,.14+dx*.3))*smoothstep(-.21,.57,dx)*exp(-abs(dx)*.59);
 col+=vec3(.49,.79,1.)*beam*light*(garage?.22:(.51+n)*(.78-.51*seam));
 col+=vec3(.55,.021,.005)*(garage?exp(-.8*car.y*car.y-abs(dx+3.)*1.6)*.05:exp(-4.*h*h-abs(dx+4.55)*2.)*.55)*light;
 float sx=suv.x-2.1,sh=abs(abs(suv.y)-.6);
 float suvBeam=exp(-2.*sh*sh/max(.025,.14+sx*.3))*smoothstep(-.21,.57,sx)*exp(-abs(sx)*.59);
 col+=vec3(.49,.79,1.)*suvBeam*suvLight*(garage?.22:(.51+n)*(.78-.51*seam));
 col+=vec3(.55,.021,.005)*(garage?exp(-.8*suv.y*suv.y-abs(suv.x+3.1)*1.6)*.05:exp(-4.*sh*sh-abs(suv.x+2.6)*2.)*.55)*suvLight;
 float snow;
 if(district==2.)snow=smoothstep(3.26,3.59,abs(p.y-.88)+.24*n);
 else{
  vec2 route=(routeUV*vec3(p,1.)).xy;
  vec3 mask=texture2D(routeMask,(route+vec2(84.,72.))/vec2(144.,88.)).rgb;
  snow=garage?0.:1.-smoothstep(.12,.88,mask.r+.18*(n-.65));
  // Grey slush and meltwater gather in the gutter along each curb.
  float slush=garage?0.:(1.-smoothstep(.62,.985,mask.r+.12*(noise(p*3.1)-.5)))*(1.-snow);
  vec3 melt=vec3(.052,.066,.082)*(.75+.5*noise(p*11.))+a*.34;
  col=mix(col,melt,slush*.8);
  vec3 paint=mask.g*vec3(.85,.46,.066)+mask.b*vec3(.54,.62,.68);
  col=col*(1.-.3*(mask.g+mask.b))+paint*contact*(.39+.29*n+.54*beam*light)*(1.-.38*seam);
 }
 float ripple=vnoise(p*2.1)+.45*vnoise(p*5.46+7.3);
 vec3 field=vec3(.113,.156,.218)*(.8+.096*n+.15*noise(p)+.065*ripple)*(.44+.56*smoothstep(0.,1.,1.-.2*(p.y-3.)));
 field+=sparkle(p,normalize(cameraPosition-P),1.)*(1.-end);
 col=mix(col,field,snow);
 if(district==1.||district==2.){
  vec2 sled=p-vec2(sledX,district==1.?-25.:.88);
  col*=.21+.79*smoothstep(.53,1.2,length(sled*vec2(.89,.45)));
 }
 gl_FragColor=vec4(col,1.);}`,{routeMask:{value:null},routeUV:{value:new T.Matrix3()},mirrorMap:{value:refRT.texture},resolution:{value:new T.Vector2()},forward:{value:new T.Vector2(-1,0)},
 suvPose:{value:new T.Vector4(0,0,1,0)},suvShade:{value:0},suvLight:{value:0},sledX:{value:-1.7}});
const road=mesh(scene,new T.PlaneGeometry(172,118),streetMat,1,0,-14);road.rotation.x=-pi/2;
const globe=group(scene,0,4.25,-2.45),R=9.7;
const glass=mesh(globe,new T.SphereGeometry(R,80,55,0,tau,0,2.043),shader(vp,`
 varying vec3 P,N;uniform float end;
 void main(){
 vec3 n=normalize(N);vec3 v=normalize(cameraPosition-P);float d=max(0.,dot(v,n));
 float a=pow(max(0.,1.-d),3.8);vec3 r=reflect(-v,n);
 float flare=exp(-380.*pow(r.x+.43,2.)-17.*pow(r.y-.87,2.)-11.*pow(r.z+.27,2.));
 float strip=exp(-200.*pow(r.x-.86,2.)-4.*pow(r.y-.45,2.)-32.*pow(r.z+.24,2.));
 // A thin reflected rim with a second highlight just inside the glass.
 float edge=exp(-320.*(d-.164)*(d-.164));
 vec3 h=mix(vec3(.43,.7,.92),vec3(1.,.78,.39),.5-.5*n.y)*(a*.49+.092*edge)
  +vec3(.73,.95,1.)*(flare*.56+.24*strip+.006);
 gl_FragColor=vec4(h*end,1.);
 }`,{}, {transparent:true,blending:T.AdditiveBlending,depthWrite:false}));glass.renderOrder=7;
let stand=new Batch();
for(let [y,r,t,d,col,e] of [[-.166,8.6,.21,8.6,snowWhite,0],[-.246,8.74,.34,8.75,gilt,-1],[-.539,8.62,.282,8.39,0x62101a,-1],[-1.305,8.4,1.36,8.71,0x780715,-1],[-2.08,8.77,.193,8.85,gilt,-1],[-2.402,8.84,.462,9.127,0x4b0a12,enamel],[-2.75,9.145,.236,9.168,gilt,-1]]){
 stand.cyl(col,0,y-4.25,0,r,t,d,e,80)
}
for(let i=0;i<104;i++)stand.bulb(8.674*sin(tau*i/104),-4.91,8.674*cos(tau*i/104),.051,0xffb451,.79);
for(const [y,r,t] of [[-.123,8.709,.071],[-.424,8.656,.054],[-1.891,8.693,.027],[-2.629,9.104,.055]]){
 stand.tor(gilt,0,y-4.25,0,r,t,metal,[pi/2,0,0],112)
}
for(let i=0;i<32;i++){
 const a=i*pi/16;
 if(abs(sin(a))<.54)continue;
 const X=8.61*sin(a),Z=8.61*cos(a);
 stand.put(balls,gilt,X,-5.588,Z,.109,i%2?.229:.127,.079,[0,a,0],metal)
}
stand.done(globe);
for(let i=0;i<2;i++){
 let plaque=stamp(globe,i?'M E R R Y   C H R I S T M A S':'M O N I Q U E',i?9.47:7.38,1.078,0,-5.588,0,i?69:104);
 plaque.geometry.dispose();plaque.geometry=new T.PlaneGeometry(i?9.47:7.38,1.078,48,3);
 let pos=plaque.geometry.attributes.position;
 for(let j=0;j<pos.count;j++){let a=pos.getX(j)/8.59,r=8.627-.224*pos.getY(j);pos.setX(j,r*sin(a));pos.setZ(j,r*cos(a))}
 plaque.rotation.y=i*pi
}
function flurry(count,kind){
 let geo=new T.BufferGeometry(),xyz=[];
 for(let j=0;j<count;j++)xyz.push(rand(),rand(),rand());geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 let mat=shader(`
 varying float opacity,phase;uniform float time,end,height,kind,district;uniform vec3 focus;
 void main(){vec3 p=position;
 float u=fract(p.y-time*(.025+.039*fract(p.z*61.)));
 vec3 x=vec3(fract(p.x-focus.x/25.)*25.-12.5+focus.x,16.*u-.34,p.z*21.-8.2);
 if(district==1.||district==3.)x.z=fract(p.z-focus.z/21.)*21.-8.2+focus.z;
 x.x+=.42*sin(1.04*time+p.x*83.)+.39*sin(u*6.+p.z*77.);
 if(kind>0.)x=vec3((p.x-.5)*98.,(p.y-.39)*87.,-16.-p.z*30.);
 vec4 pos=viewMatrix*vec4(x,1.);
 float d=length(x-vec3(0.,4.25,-2.45));
 phase=fract(p.z*64.);
 float a=district==2.?end*(1.-smoothstep(8.4,9.3,d)):1.;
 opacity=a*min(1.,-pos.z*.21)*(.19+.71*phase)*(.82+.18*cos(time*2.+p.y*85.));
 // Show distant snow through the open bays, keeping the covered aisle clear.
 float size=1.;
 if(district==1.){
  if(x.x> -9.5&&x.z< -8.&&x.z> -28.6)opacity=0.;
  if(x.z< -28.6)size=2.6;
 }
 if(kind>0.)opacity=end*.084*(.3+.7*phase);
 gl_PointSize=kind>0.?max(2.,height*phase*.086):clamp(size*height*(.006+.028*phase)/max(.1,-pos.z),1.,18.);
 gl_Position=projectionMatrix*pos;
 }`,`varying float opacity,phase;uniform float kind;
 void main(){float d=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.1,1.,d));
 vec3 col=vec3(.99,.96,.85);
 if(kind>0.){a=.71*(1.-smoothstep(.42,1.,d));col=mix(vec3(.38,.07,.01),vec3(.98,.56,.08),phase);}
 gl_FragColor=vec4(col*opacity*a,1.);}`,{kind:{value:kind}},{blending:T.AdditiveBlending,transparent:true,depthWrite:false});
 let pts=new T.Points(geo,mat);pts.frustumCulled=false;scene.add(pts);return pts
}
const flakes=flurry(2920,0),farDust=flurry(214,1);
const origin=V(0,4.25,-2.45),look=V();
let yaw=0,desiredYaw=0,drag=null;
const touches=new Map();
let cameraZoom=1,cropX=0,cropY=0,pinched=false,pinchSpan=0,pinchZoom=1;
function resetView(){
 touches.clear();pinched=false;drag=null;cameraZoom=1;cropX=cropY=0
}
function span(){
 const [a,b]=touches.values();
 return max(1,Math.hypot(b.clientX-a.clientX,b.clientY-a.clientY))
}
function changeZoom(factor,x,y){
 // Keep the detail between the fingertips at the same screen position.
 const rect=c.getBoundingClientRect(),next=min(2.65,max(1,factor));
 const delta=1/cameraZoom-1/next,limit=1-1/next;
 cropX=max(0,min(limit,cropX+delta*(x-rect.left)/rect.width));
 cropY=max(0,min(limit,cropY+delta*(y-rect.top)/rect.height));
 cameraZoom=next;
 if(mode==='paused')show(lastT)
}
function pointDown(e){
 if(santaStory||touches.size>=2)return;
 if(!touches.size)pinched=false;
 touches.set(e.pointerId,e);
 e.currentTarget.setPointerCapture(e.pointerId);
 if(touches.size===2){
  pinched=true;drag=null;pinchSpan=span();pinchZoom=cameraZoom;
  taps.length=0
 }else if(e.currentTarget===c){
  drag={x:e.clientX,y:e.clientY,yaw:desiredYaw,tap:onSleigh(e)}
 }
}
function pointMove(e){
 if(e.isPrimary)c.style.cursor=onSleigh(e)?'pointer':'';
 if(!touches.has(e.pointerId))return;
 touches.set(e.pointerId,e);
 if(touches.size===2){
  const [a,b]=touches.values();
  changeZoom(pinchZoom*span()/pinchSpan,(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);
  return
 }
 if(!drag)return;
 const dx=e.clientX-drag.x;
 if(drag.tap&&Math.hypot(dx,e.clientY-drag.y)<9)return;
 drag.tap=false;
 desiredYaw=drag.yaw+dx*(lastT>30+extraDrive?pi/(c.clientWidth*.57):.002)
}
function pointEnd(e){
 if(!touches.delete(e.pointerId)||!drag)return;
 const tap=e.type==='pointerup'&&drag.tap&&onSleigh(e)&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9;
 drag=null;
 if(tap)flyWithSanta();
 else desiredYaw=lastT<31+extraDrive?0:Math.round(desiredYaw/pi)*pi
}
for(const surface of [c,$('giftContinue')]){
 surface.addEventListener('pointerdown',pointDown);
 surface.addEventListener('pointermove',pointMove);
 for(const event of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(event,pointEnd);
 surface.addEventListener('wheel',e=>{
  if(santaStory)return;
  e.preventDefault();
  changeZoom(cameraZoom*exp(-e.deltaY*(e.ctrlKey?.01:.0015)),e.clientX,e.clientY)
 },{passive:false})
}
function setLens(fov){
 eye.fov=2*Math.atan(Math.tan(fov*pi/360)*max(1,.4614/eye.aspect))*180/pi;
 if(cameraZoom>1){
  const {width:w,height:h}=buffer;
  eye.setViewOffset(w,h,w*cropX,h*cropY,w/cameraZoom,h/cameraZoom)
 }else eye.clearViewOffset()
}
function photo(t,elapsed,streetFrame){
 // An eased dolly approach, chase, low front three-quarter view, storefront and crane.
 let u=clamp((t-.3)/10.93),x=37.5*(1-u)**1.56;
 const travel=tripDistance(elapsed),driving=t>=swingStart&&t<globePullback,finale=t>=globePullback;
 const swing=step(elapsed,swingStart,chaseStart);
 const inDistrict=streetFrame??(travel>=bendExit-3);
 const pose=driveToBay(travel,inDistrict);
 if(t>=17.3)x=pose.x;
 const z=pose.z;
 let dx,dz,cy,tx,ty,tz,fov=50;
 const q=(a,b)=>step(t,a,b);
 if(t<swingStart){
  // Hold the rear view through the slip, then orbit the moving car.
  // Widen the radius at broadside to fit the entire Prius in portrait.
  const rear=q(.6,4.61),front=q(4,9.95),orbit=q(3.12,6.35);
  const rx=mix(8.74,7.86,rear),rz=mix(4.84,3.39,rear);
  const fx=mix(-8.39,-7.25,front),fz=mix(7.13,9.86,front);
  const angle=mix(Math.atan2(rz,rx),Math.atan2(fz,fx),orbit);
  const pullBack=q(2.83,4)*(1-q(4.1,5.42));
  const radius=mix(Math.hypot(rx,rz),Math.hypot(fx,fz),orbit)+2.9*sin(pi*orbit)+.92*pullBack;
  const arrival=q(8.65,9.72),shop=q(8.85,swingStart);
  dx=mix(radius*cos(angle),mix(-7.25,2.68,shop),arrival);
  dz=mix(radius*sin(angle),mix(9.86,15.04,shop)+1.03*sin(shop*pi),arrival);
  const height=mix(4.55,1.28,q(2.6,4.61)),target=mix(2.31,1.81,rear);
  cy=mix(mix(height,mix(1.07,2.36,front),orbit),mix(2.36,4.782,shop),arrival);
  ty=mix(mix(target,mix(2.22,2.492,front),orbit),mix(2.492,4.285,shop),arrival);
  tx=mix(.62,-.24,orbit)*(1-shop)-.15*pullBack+.21*q(8.8,11)*(1-q(11.4,14));
  tz=mix(.04*orbit,-1.07*shop,arrival);
  fov=50+orbit*(1-arrival)
 }else if(driving){
  const widen=q(25.45,parkingStop)*(1-q(parkingStop,globePullback));
  fov=mix(50,54,swing)+3.5*widen;
  driveCamera(t,elapsed,travel,pose,swing,inDistrict)
 }else{
  // Start the crane move at the exact end of the garage camera path.
  const a=q(globePullback,33.3);
  fov=mix(54,50,a);
  eye.position.copy(parkedEye).lerp(V(-globeSlide,7.3,53.8-2.45-globeShift),a);
  look.copy(parkedLook).lerp(V(-globeSlide,6.254,-2.45-globeShift),a)
 }
 setLens(fov);
 const zoom=q(globePullback,33.3);
 uni.end.value=0;uni.time.value=clock;uni.focus.value.set(x,0,z);
 uni.district.value=inDistrict?1:t>=9?3:0;
 streetMat.uniforms.routeUV.value.copy(inDistrict?districtToShop:shopFrame);
 streetMat.uniforms.forward.value.set(-cos(pose.angle),sin(pose.angle));
 uni.warm.value=1-.65*q(10.28,11.48)+.65*q(11.69,12.17);
 const lightsOn=t<parkingStop;
 uni.light.value=lightsOn?1:0;
 runningLights.visible=lightsOn;
 plate.material.color.setScalar(lightsOn?.78:.32);
 const globeHouse=t>=globeFade;
 reveal.scale.x=globeHouse?1:max(.0001,1-q(11.73,12.18));
 reveal.visible=t<12.18||globeHouse;
 inside.userData.nameplate.visible=t>11.97&&!globeHouse;
 animateRavens(t);
 vehicle.position.set(x,.005,z);
 vehicle.rotation.y=pose.angle;
 approach.visible=!inDistrict;cornerHouse.visible=t<9;
 crossRoad.visible=district.visible=inDistrict&&!finale;
 // Keep the skyline in the same street frame on both sides of the handoff.
 // It can come into view naturally as the camera rises toward Molino.
 molinoSkyline.visible=!finale&&(inDistrict||!santaStory);
 molinoSkyline.rotation.y=inDistrict?0:-streetYaw;
 if(inDistrict)molinoSkyline.position.set(0,0,0);
 else molinoSkyline.position.copy(streetOffset).negate().applyAxisAngle(upAxis,-streetYaw);
 animateX3(elapsed,district.visible||finale);
 // The camera rises through the high light strand while the Prius waits at
 // Molino. The strand is out of shot from 18.5 s on, so hide it meanwhile.
 highStrand.visible=elapsed<20||elapsed>=40;
 inside.visible=travel<31||finale;
 animateDrive(elapsed,travel,inDistrict);
 parkedSleigh.visible=district.visible||finale;
 parkedSleigh.position.set(-1.7,0,bayZ);streetMat.uniforms.sledX.value=-1.7;
 animateVillage(t);
 sleighPass(t);
 for(let w of wheels){
  w.rotation.z=(travel-(t<17.3?x:0))/.349;
  w.rotation.y=w.position.x<0?pose.steer:0
 }
 vehicle.rotation.z=.003*sin(x*2)*(1-q(27,27.8))-.009*q(9,10.6)*(1-q(10.6,11.66))
  +.012*q(17.3,17.9)*(1-step(elapsed,18.45,19))-.012*q(brakeStart,27.62)*(1-q(27.71,28.1));
 // The lock flashes keep going while the parked gift waits for a tap.
 const locked=t>=parkingStop&&t<globePullback&&lockFlash(effectTime()-carLockedAt);
 const blink=lightsOn&&mod(elapsed,.65)<.34;
 rightSignal.visible=locked||blink&&((travel>fork-7&&travel<forkExit)||(travel>garageTurn-6&&travel<garageExit));
 leftSignal.visible=locked||blink&&((travel>molino-6&&travel<molinoExit)||(t>=24.24&&t<26.68));
 braking.visible=lightsOn&&(t>=brakeStart||elapsed>yieldStop-1.6&&elapsed<yieldGo+.15);
 globe.visible=false;outside.visible=!inDistrict;
 if(t<.3){desiredYaw=0;yaw=0}
 yaw+=(desiredYaw-yaw)*.12;
 let a=zoom*(.158*sin((t-31)*.57))+Math.max(-.23,Math.min(.23,yaw))*(1-zoom)+zoom*yaw;
 if(t<swingStart){
  eye.position.set(x+dx,cy,dz);look.set(x+tx,ty,tz)
 }
 // Allow extra distance when a drag reveals the side of the car early.
 const dragRoom=.21*(1-q(3.2,5.6))*(min(0,a)/.23)**2;
 eye.position.sub(look).multiplyScalar(1+dragRoom).applyAxisAngle(V(0,1,0),a*(1-.64*swing*(1-zoom))).add(look);
 if(driving&&travel>=molinoExit)eye.position.x=max(-18.36,eye.position.x);
 eye.lookAt(look);eye.updateMatrixWorld();
 dome.position.copy(eye.position)
}
// Move the camera and the parked models together. This preserves their
// screen coordinates, including any drag, as the garage becomes the globe.
// The parked row sits left of the globe's house, so the camera and the
// vehicles also move right together. The vehicles keep their place on
// screen and land centered in the globe.
const globeSlide=1.5;
function enterGlobe(){
 for(const p of [eye.position,look,dome.position,vehicle.position,parkedSleigh.position,x3.position,uni.focus.value]){p.z+=globeShift;p.x+=globeSlide}
 const u=streetMat.uniforms;
 u.suvPose.value.x+=globeSlide;u.suvPose.value.y+=globeShift;u.sledX.value+=globeSlide;
 eye.updateMatrixWorld();
 district.visible=crossRoad.visible=molinoSkyline.visible=false;
 inside.visible=globe.visible=true;
 uni.district.value=2;uni.end.value=1
}
// Layer 1 lets us draw the parked models once after blending the scenery. Keep
// them in each floor reflection, even during the dissolve.
const pairLayer=1,garageView=makeRT();
let x3Shown=false;
const dissolve=shader(quadVert,`
 varying vec2 v;uniform sampler2D garage;uniform float opacity;
 void main(){gl_FragColor=vec4(texture2D(garage,v).rgb,opacity);}`,
 {garage:{value:garageView.texture},opacity:{value:1}},
 {transparent:true,depthTest:false,depthWrite:false});
function renderWorld(target,backgroundOnly=false){
 const weight=uni.height.value;
 mirror.copy(eye);mirror.position.y*=-1;mirror.lookAt(look.x,-look.y,look.z);
 farDust.visible=false;
 road.visible=globe.visible=flakes.visible=false;uni.height.value=weight*.5;
 renderer.setRenderTarget(refRT);renderer.render(scene,mirror);
 road.visible=flakes.visible=true;farDust.visible=globe.visible=uni.end.value>.01;uni.height.value=weight;
 if(backgroundOnly){
  x3Shown=x3.visible;
  vehicle.visible=parkedSleigh.visible=x3.visible=false;
  if(globe.visible)glass.visible=flakes.visible=false
 }
 renderer.setRenderTarget(target);renderer.render(scene,eye);
 if(backgroundOnly){vehicle.visible=parkedSleigh.visible=glass.visible=flakes.visible=true;x3.visible=x3Shown}
}
// The paint reflects a cube captured around the car. Capture it again when
// the car reaches Molino and its garage, and again on the way back.
let probeZone=0;
function refreshProbe(){
 // Both cars sample this cube. Neither may draw into it during a refresh.
 const shown=[vehicle.visible,x3.visible,globe.visible,road.visible,flakes.visible];
 vehicle.visible=x3.visible=globe.visible=road.visible=flakes.visible=false;
 vehicle.getWorldPosition(probe.position);probe.position.y+=1.09;
 probe.update(renderer,scene);
 [vehicle.visible,x3.visible,globe.visible,road.visible,flakes.visible]=shown
}
const molinoEye=V(),molinoLook=V();
function aimMolino(){
 eye.lookAt(look);eye.updateMatrixWorld();dome.position.copy(eye.position)
}
function paint(t,elapsed=t){
 const travel=tripDistance(elapsed),priorYaw=yaw;
 const streetBlend=step(travel,bendExit-5.8,bendExit-.2);
 const blendingStreet=t>=swingStart&&t<globeFade&&streetBlend>0&&streetBlend<1;
 photo(t,elapsed,blendingStreet?true:undefined);trace(t);
 const zone=uni.district.value===1?1:uni.district.value===2?probeZone:0;
 if(zone!==probeZone){probeZone=zone;scene.updateMatrixWorld();refreshProbe()}
 streetMat.uniforms.resolution.value.set(buffer.width,buffer.height);
 if(blendingStreet){
  // Ease the surrounding buildings and lighting between the two street
  // frames as the camera rises toward Molino, before the car pauses.
  garageView.setSize(buffer.width,buffer.height);
  // Match the camera in both passes so neither the car nor rooflines
  // drift sideways while the backgrounds blend.
  molinoEye.copy(eye.position);molinoLook.copy(look);
  yaw=priorYaw;photo(t,elapsed,false);
  molinoEye.lerp(eye.position.applyAxisAngle(upAxis,streetYaw).add(streetOffset),1-streetBlend);
  molinoLook.lerp(look.applyAxisAngle(upAxis,streetYaw).add(streetOffset),1-streetBlend);
  eye.position.copy(molinoEye).sub(streetOffset).applyAxisAngle(upAxis,-streetYaw);
  look.copy(molinoLook).sub(streetOffset).applyAxisAngle(upAxis,-streetYaw);
  aimMolino();renderWorld(garageView);
  yaw=priorYaw;photo(t,elapsed,true);
  eye.position.copy(molinoEye);look.copy(molinoLook);
  aimMolino();renderWorld(buffer);
  renderer.autoClear=false;
  dissolve.uniforms.opacity.value=1-streetBlend;quad.material=dissolve;
  renderer.render(screen,orth);renderer.autoClear=true;
  finishRender(streetBlend);
  return
 }
 const blend=step(t,globeFade,globePullback);
 if(blend>0&&blend<1){
  garageView.setSize(buffer.width,buffer.height);
  renderWorld(garageView,true);
  enterGlobe();
  renderWorld(buffer,true);
  // Preserve the incoming depth buffer for the tires, runners and snow.
  renderer.autoClear=false;
  dissolve.uniforms.opacity.value=1-blend;
  quad.material=dissolve;renderer.render(screen,orth);
  uni.end.value=blend;
  eye.layers.set(pairLayer);renderer.render(scene,eye);eye.layers.set(0);
  renderer.autoClear=true
 }else{
  if(blend===1)enterGlobe();
  renderWorld(buffer)
 }
 finishRender(blend)
}
function finishRender(blend=0){
 bright.uniforms.reach.value=.5*buffer.height*eye.projectionMatrix.elements[5];
 film.uniforms.contact.value=1-4*blend*(1-blend);
 quad.material=bright;renderer.setRenderTarget(blurRT);renderer.render(screen,orth);
 quad.material=film;renderer.setRenderTarget(null);renderer.render(screen,orth)
}
function prepare(){
 for(const object of [vehicle,parkedSleigh,x3,glass,flakes])object.traverse(child=>child.layers.enable(pairLayer));
 resizeGL();new ResizeObserver(()=>{
  resizeGL();
  if(mode==='paused')show(lastT)
 }).observe($('film'));vehicle.visible=globe.visible=road.visible=flakes.visible=false;
 probe.position.set(0,1.09,0);probe.update(renderer,scene);
 vehicle.visible=road.visible=flakes.visible=true;paint(0);
}
