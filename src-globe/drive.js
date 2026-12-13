// Between the storefront and the existing garage the village follows the
// rear axle path. Positive offsets are on the driver's right. After the fork
// the path is the middle of the right lane, not the road's centreline.
const laneWidth=3.2;
function roadOffset(d){return -laneWidth*.5*step(d,fork,forkExit)}
const streets=group(scene),shopFrame=new T.Matrix3();
const districtToShop=new T.Matrix3().set(
 cos(streetYaw),-sin(streetYaw),0,sin(streetYaw),cos(streetYaw),0,0,0,1
).multiply(new T.Matrix3().makeTranslation(-streetOffset.x,-streetOffset.z));
// The car starts steering before the centre of the T. Extend the approach
// tangent to the through street instead of bending the outer curb with it.
const junction=pathAt(molino);
const junctionZ=V(junction.x,0,junction.z).applyAxisAngle(V(0,1,0),streetYaw).add(streetOffset).z;
function placeOnStreet(obj,d,side,y=0){
 const p=pathAt(d,side);
 obj.position.set(p.x,y,p.z);
 obj.rotation.y=p.angle+(side<0?pi:0);
 return p
}
function buildStreets(){
 // Paint a distance mask once, leaving the wet paving, headlights and
 // reflections to the same shader used on the original straight street.
 const mask=make(80,80,16,()=>{
  g.translate(60,60);g.lineCap='round';g.lineJoin='round';
  function line(from,to,width,col){
   g.beginPath();
   for(let d=from;d<=to;d+=.25){
    const p=pathAt(d,roadOffset(d));
    g.lineTo(p.x,p.z)
   }
   g.strokeStyle=col;g.lineWidth=width;g.stroke()
  }
  line(-15,molino,2*laneWidth+.4,'#777');line(-15,molino,2*laneWidth,'white');
  // Mateo continues past the fork, and Molino continues north.
  g.beginPath();g.moveTo(-18,0);g.lineTo(-61,0);
  const {x,z,angle}=pathAt(molino,roadOffset(molino));
  g.moveTo(x,z);g.lineTo(x-7*cos(angle),z+7*sin(angle));g.stroke();
  const p=pathAt(molinoExit,-molinoLane);
  g.beginPath();g.lineWidth=7.2;
  g.moveTo(p.x-14*cos(p.angle),p.z+14*sin(p.angle));
  g.lineTo(p.x+24*cos(p.angle),p.z-24*sin(p.angle));g.stroke()
 });
 const tex=new T.CanvasTexture(mask);tex.flipY=false;
 streetMat.uniforms.routeMask.value=tex;
 const paving=new Batch();
 function sidewalk(d,side){
  // Extend the right sidewalk to the shop fronts; put the other curb
  // a full lane beyond the painted divider.
  const edge=roadOffset(d)+side*laneWidth;
  const width=2.44+(side>0?-roadOffset(d):0);
  return {...pathAt(d,edge+side*width/2),width,edge}
 }
 for(const side of [-1,1]){
  for(let d=side<0?7:18;d<molino;d+=.4){
   if(side<0&&d<forkExit-5)continue;
   const mid=sidewalk(d+.2,side),a=sidewalk(d,side),b=sidewalk(d+.4,side);
   const len=Math.hypot(a.x-b.x,a.z-b.z);
   paving.box(snowWhite,mid.x,.053,mid.z,len*1.11+.15,.21,mid.width,0,[0,mid.angle,0]);
   if(rand()<.42){
    const edge=pathAt(d,a.edge);
    paving.egg(snowWhite,edge.x,.133,edge.z,.17,.063,.18)
   }
  }
 }
 for(const side of [-1,1]){
  const p=sidewalk(molino,side);
  paving.box(snowWhite,p.x-1.13*cos(p.angle),.053,p.z+1.13*sin(p.angle),2.6,.21,p.width,0,[0,p.angle,0])
 }
 for(const d of [fork-1,bend-5,molino+.1]){
  for(let i=-3;i<=3;i++){
   const p=pathAt(d,roadOffset(d)+i*.86);
   paving.box(0xb3bec6,p.x,.008,p.z,1.18,.012,.47,0,[0,p.angle,0])
  }
 }
 for(let d=bend-3;d<molino-4;d+=3){
  const p=pathAt(d,roadOffset(d));
  paving.box(0xdccfb2,p.x,.008,p.z,1.22,.011,.094,0,[0,p.angle,0])
 }
 paving.done(streets);
 // Share the cottage meshes and trim between blocks.
 const facades=[0x892d2d,0x1a5148,0x2c415b,0x92462b].map((tone,i)=>{
  const house=new T.Group(),b=new Batch();
  b.interiorParent=house;
  cottage(b,0,0,5.7,4.6+i*.45,tone);b.done(house);
  return house
 });
 function house(i,d,s){
  const h=facades[i%4].clone();streets.add(h);
  placeOnStreet(h,d,s)
 }
 for(const [i,d] of [39,44.2,49.3,54.6,59.7,64.8].entries())house(i,d,5.95);
 for(const [i,d] of [30,38,48,57,63].entries())house(i+2,d,-10.8);
 const trim=new Batch();
 // Carry the shops and lights beyond the turn, leaving a sight line
 // around the snowy traffic island where the streets fork.
 for(let i=0;i<4;i++){
  const h=facades[i].clone();
  h.position.set(-36-i*5.9,0,-5.4);
  streets.add(h);
  lampPost(trim,-34-i*5.9,-3.7)
 }
 for(let i=0;i<5;i++){
  const h=facades[i%4].clone();
  h.position.set(-29-i*5.9,0,6.4);h.rotation.y=pi;
  streets.add(h);
  lampPost(trim,-26-i*5.9,4.5)
 }
 for(const x of [-35,-41,-47,-53])for(let j=0;j<26;j++){
  const u=j/25;
  trim.bulb(x,7.2-sin(pi*u),-5.5+12*u,.071,0xffb95c,1.58)
 }
 for(const [d,s] of [[18.7,4.1],[34,4.9],[40,5],[49,5],[56,4.95],[62,5],[68,5],[32,-6.7],[54,-6.7],[63,-6.7]]){
  const post=pathAt(d,s);
  lampPost(trim,post.x,post.z)
 }
 for(const [d,s] of [[21,5.45],[35.9,5.5],[41.6,5],[46.8,5.1],[52,5],[58,5],[64,5.2],[32,-7.15],[37,-8],[55,-8],[61,-7.15]]){
  const tree=pathAt(d,s);
  conifer(trim,tree.x,tree.z,3.1+rand()*1.8,true)
 }
 for(let i=0;i<9;i++)conifer(trim,-35+rand()*4,-7-i*2.5,5+rand()*4,i%3===0);
 // The junction uses the garage frame. Keep the far curb unbroken and
 // leave the west curb open where the incoming street meets it.
 const block=group(streets);
 block.rotation.y=-streetYaw;
 block.position.copy(streetOffset).negate().applyAxisAngle(V(0,1,0),-streetYaw);
 const curb=new Batch();
 curb.box(snowWhite,-10.15,.05,16,2.5,.22,38);
 curb.box(snowWhite,-19.85,.05,22.5,2.5,.22,25);
 curb.box(snowWhite,-19.85,.05,.55,2.5,.22,6.1);
 for(let side of [-1,1]){
  for(let i=side>0?0:3;i<6;i++){
   const h=facades[(i+side+4)%4].clone();
   h.position.set(-15+side*6.3,0,1+i*6);
   h.rotation.y=-side*pi/2;block.add(h);
   lampPost(curb,-15+side*5.3,2+i*6)
  }
 }
 for(let i=0;i<8;i++){
  curb.box(0xffdda2,-15,.012,13.9+3*i,.125,.015,1.54);
  curb.box(0xdce5e5,-18.08+.88*i,.012,junctionZ+5,.47,.015,1.28)
 }
 for(const z of [-1.5,4.8,11.9,18.4])conifer(curb,-9.5,z,4.1,true);
 curb.done(block);
 for(const d of [38,54]){
  let prev;
  for(let i=0;i<=40;i++){
   const p=pathAt(d,mix(-10,6,i/40)),y=(d===38?6.7:10.45)-1.5*sin(pi*i/40);
   if(prev)trim.rod(ink,prev,[p.x,y,p.z],.018);
   trim.bulb(p.x,y,p.z,.06,i%5?0xffcf75:0xff5439,1.4);
   prev=[p.x,y,p.z]
  }
 }
 trim.done(streets)
}
buildStreets();

function driveCamera(t,elapsed,d,pose,swing,inDistrict){
 const {x,z,angle}=pose;
 if(d>=molinoExit){
  garageCamera(t,d,x,z);
  return
 }
 // Rise over the fork, then move to the opposite curb for the wave.
 const turn=step(d,fork-5,forkExit+3);
 const bearing=mix(Math.atan2(15.04,2.68),.19,swing)+126*pi/180*turn;
 const radius=mix(Math.hypot(15.04,2.68),10.4,swing);
 const height=mix(4.782,6.4,swing)+5.8*sin(pi*turn);
 eye.position.set(x+cos(bearing)*radius,height,z+sin(bearing)*radius);
 look.set(x-1.02*swing*cos(angle),mix(4.285,1.82,swing),z-1.07*(1-swing)+1.02*swing*sin(angle));
 const follow=step(d,forkExit+1,bend+2);
 if(follow>0){
  const left=step(d,molino-1,molinoExit);
  const rise=step(d,molino-10,molino)*(1-step(d,molino+3,molinoExit));
  const a=inDistrict?mix(-pathAt(min(d,molino)).angle-streetYaw,pi/2,left):-angle;
  eye.position.lerp(V(x+cos(a)*10.4,7.1+12.4*rise,z+sin(a)*10.4),follow);
  look.lerp(V(x-1.1*cos(angle)+2.25*rise,1.82,z+1.1*sin(angle)+.49*rise),follow)
 }
 const wave=step(d,forkExit-1,bend+.2)*(1-step(d,46.5,bendExit-4));
 if(wave>0){
  const p=pathAt(santaDistance(elapsed)-.58,3.64),a=p.angle;
  eye.position.lerp(V(p.x+4.4*cos(a)+6.9*sin(a),2.7,p.z-4.4*sin(a)+6.9*cos(a)),wave);
  look.lerp(V(p.x,1.32,p.z),wave)
 }
}

// The passing walkers use the same joint rig as the couple by the ice.
const walkers=[
 [8.8,2.48,18.1,1],[11.3,2.7,18.9,1],[15.4,2.5,20,-1],
 [32.3,-3.87,23,1],[36.3,3.85,24,-1],[39.2,4.25,24,-1],
 [49.2,4.05,26.8,-1],[54.1,4.12,27.4,-1],[57,-3.84,28,1],
 [62,3.8,29,-1],[66.4,4,29.6,-1],[81.9,4.27,32.2,-1]
].map(([d,side,when,dir],i)=>{
 const palettes=[[0x17556b,0xffcb49,0xbc3125,0xe8a774],[0xab2543,0xfff1cd,0x156a58,0xad6d49],
  [0xe67c27,0x4c1f5f,0xffc567,0xffc399],[0x126553,0xffb233,0x921328,0xe19868]];
 const person=walker(...palettes[i%4],.9+i%3*.06,['beanie','earmuffs','gift'][i%3],streets);
 return {d,side,when,dir,person}
});

function santaCoat(b,torso){
 const wool=0xfff4dd,coat=0xce1329,leather=0x381c18;
 b.egg(coat,0,.26,0,.362,.454,.361);
 b.cyl(coat,0,.123,0,.338,.32,.378);
 b.cyl(wool,0,-.036,0,.388,.115);
 b.box(wool,.354,.115,0,.046,.245,.085);
 b.cyl(leather,0,.237,0,.371,.123);
 b.box(gilt,.383,.236,0,.045,.145,.19,-1);
 b.box(leather,.414,.236,0,.017,.081,.122);
 b.egg(0x915027,-.359,.326,-.16,.313,.389,.302);
 b.rod(0x904117,[-.38,.58,-.16],[-.34,.82,-.19],.079,0,10,.212);
 b.rod(gilt,[-.373,.63,-.16],[-.36,.682,-.164],.142,-1);
 for(const z of [-.27,-.09]){
  b.box(z<-.2?red:0x147653,-.412,.847,z,.158,.187,.159);
  b.box(gilt,-.412,.847,z,.167,.198,.035,-1)
 }
 const head=group(torso,0,.835,0),h=new Batch();
 torso.userData.head=head;
 h.egg(wool,-.05,-.005,0,.245,.255,.263);
 h.egg(0xffbc8a,.04,.017,0,.222,.222,.232);
 h.egg(wool,.179,-.184,0,.195,.216,.242);
 for(let i=-2;i<=2;i++)h.egg(wool,.26,-.255+.025*i*i,.093*i,.103,.154,.093);
 h.egg(0x701d15,.347,-.126,0,.047,.061,.073);
 for(const s of [-1,1]){
  h.egg(ink,.243,.065,s*.091,.026,.034,.024);
  h.egg(wool,.235,.118,s*.096,.027,.023,.066);
  h.egg(0xff8b71,.207,-.016,s*.139,.055,.049,.054);
  h.egg(wool,.321,-.078,s*.087,.071,.053,.116);
  h.tor(gilt,.261,.038,s*.092,.074,.009,-1,[0,pi/2,0],16)
 }
 h.egg(0xff9476,.289,-.007,0,.069,.062,.073);
 h.rod(coat,[0,.17,0],[-.16,.484,-.02],.281,0,12,.116);
 h.rod(coat,[-.14,.456,-.02],[-.4,.272,-.116],.129,0,9,.032);
 h.egg(wool,-.411,.257,-.116,.112);
 h.egg(wool,0,.199,0,.307,.1,.298);
 h.done(head)
}
const santa=walker(0xce1329,0xffefd4,0x9e1021,0xffbd8a,1.08,'santa',streets);
const companion=group(santa.root,1.33,0,.041),buck=group(companion,0,.436);
const hooves=[];
{
 const b=new Batch(),fur=0xc17a40,cream=0xffdfac,antlers=0x744022;
 b.egg(fur,0,0,0,.362,.192,.166);
 b.egg(cream,.19,.035,0,.144,.175,.152);
 b.rod(fur,[.182,.03,0],[.324,.313,0],.147,0,10,.098);
 b.rod(cream,[-.28,.04,0],[-.461,.22,0],.083,0,8,.012);
 b.egg(fur,.343,.331,0,.19,.167,.154);
 b.egg(cream,.491,.294,0,.122,.091,.103);
 b.egg(0xff1016,.592,.322,0,.067,.063,.067,2.4);
 b.bulb(.631,.328,.009,.047,0xff1c0c,1.3);
 for(const s of [-1,1]){
  const z=.099*s;
  b.egg(ink,.456,.376,z,.028,.038,.027);
  b.egg(0xffffff,.471,.392,z*1.18,.011);
  b.rod(fur,[.263,.4,z],[.147,.5,z*2],.066,0,7,.016);
  b.line(antlers,[[.3,.442,z],[.218,.64,z*1.47],[.263,.759,z*1.73]],.028);
  b.line(antlers,[[.22,.606,z*1.39],[.112,.658,z*1.57],[.086,.748,z*1.67]],.026);
  b.rod(antlers,[.231,.67,z*1.54],[.335,.696,z*1.6],.022);
  for(const front of [-1,1]){
   const l=new Batch();
   l.rod(fur,[0,0,0],[0,-.34,0],.058,0,8,.036);
   l.egg(0x38231b,.012,-.337,0,.057,.046,.046);
   const leg=l.done(buck);
   leg.position.set(.222*front,-.057,z);
   hooves.push({leg,front,s})
  }
 }
 for(let i=0;i<4;i++)b.cyl(i%2?0xc31624:0x105041,.253+i*.015,.14+i*.03,0,.166,.032);
 b.egg(gilt,.435,.107,0,.059,.062,.059,-1);
 b.box(red,.136,.027,.159,.088,.254,.046,0,[0,0,-.39]);
 b.done(buck);
 const shadow=new Batch();
 shadow.egg(0x8296b2,0,.001,0,.402,.008,.178);shadow.done(companion);
 const lead=new Batch();
 lead.line(0xb01523,[[0,0,0],[.305,-.173,.07],[.6,-.277,.158],[.871,-.335,.286],[1.108,-.348,.398]],.022);
 lead.done(santa.root).position.set(.427,.955,-.4)
}
function santaDistance(t){return 45.8-.83*(t-26)}
function santaWalk(t){
 const d=santaDistance(t),phase=(t-26)*5.55;
 const p=pathAt(d,3.78),wave=step(t,24.15,24.95)*(1-step(t,26.68,27.34));
 stroll(santa,p.x,p.z,phase,1,.76);
 santa.root.rotation.y=p.angle;
 santa.torso.userData.head.rotation.y=-.21-1.28*step(t,24.55,26.75);
 for(const {arm,side} of santa.limbs){
  if(side<0){arm.rotation.z=.85;arm.rotation.x=.23}
  else{
   arm.rotation.x=mix(arm.rotation.x,-2.76,wave);
   arm.rotation.z=mix(arm.rotation.z,-.77+.39*sin(10*(t-25)),wave)
  }
 }
 buck.position.y=.437+.016*cos(phase*2.6);
 buck.rotation.z=.044*sin(phase*1.3);
 for(const {leg,front,s} of hooves)leg.rotation.z=front*s*.49*sin(phase*1.3)
}
function animateDrive(elapsed,d,inDistrict){
 streets.visible=elapsed>=9&&d<garageExit;
 if(!streets.visible)return;
 streets.rotation.y=inDistrict?streetYaw:0;
 if(inDistrict)streets.position.copy(streetOffset);else streets.position.set(0,0,0);
 for(const {d:at,side,when,dir,person} of walkers){
  const dt=max(-2.6,min(2.6,elapsed-when)),position=at+.74*dir*dt;
  person.root.visible=abs(position-d)<24&&(elapsed>=16.8||at>16);
  if(!person.root.visible)continue;
  const p=pathAt(position,side<0?side+roadOffset(position):side);
  stroll(person,p.x,p.z,dt*5.41+at,dir,1-step(abs(dt),2.2,2.6));
  person.root.rotation.y=p.angle+(dir>0?pi:0)
 }
 santa.root.visible=d>21&&d<66;
 if(santa.root.visible)santaWalk(elapsed)
}
