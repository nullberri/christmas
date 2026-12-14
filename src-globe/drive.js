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
  cottage(b,0,0,5.7,4.6+i*.45,tone,false,i);b.done(house);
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
 const person=walker(...palettes[i%4],.9+i%3*.06,['beanie','earmuffs','gift','flap','beret'][i%5],streets);
 return {d,side,when,dir,person}
});

function santaCoat(b,torso){
 const wool=0xfff2d7,coat=0xcc1329,leather=0x351c18;
 const ring=(y,r)=>Array.from({length:28},(_,i)=>[r*cos(tau*i/28),y,r*sin(tau*i/28)]);
 const profile=(col,points,finish)=>b.loft(col,points.map(p=>ring(...p)),finish);
 profile(coat,[[.68,.066],[.61,.223],[.507,.304],[.36,.355],[.205,.367],[.054,.397],[-.053,.401]],velour);
 profile(wool,[[.034,.389],[.021,.412],[-.054,.418],[-.094,.41],[-.105,.332]],velour);
 b.sweep(wool,[[.388,.012,0],[.367,.127,0],[.344,.316,0],[.306,.486,0]],.044,velour,9);
 profile(leather,[[.284,.357],[.274,.379],[.162,.393],[.151,.368]],timber);
 b.box(gilt,.394,.218,0,.036,.146,.194,metal);
 b.box(leather,.416,.218,0,.015,.086,.133);
 b.box(gilt,.429,.218,.032,.009,.016,.093,metal);
 for(let y of [.335,.445])b.round(gilt,.397-(y-.33)*.39,y,0,.024,.032,.032,metal);
 for(let i=0;i<24;i++){
  const a=tau*i/24;
  b.egg(wool,.384*cos(a),-.035,.384*sin(a),.052,.072,.052,velour)
 }
 // Gathered satchel with a cord around the neck and two small parcels.
 b.round(0x8e4421,-.414,.309,-.16,.313,.376,.287,velour);
 b.rod(0xa75626,[-.413,.579,-.16],[-.4,.82,-.19],.078,velour,16,.212);
 b.tor(gilt,-.415,.624,-.17,.157,.029,metal,[pi/2,0,0],20);
 for(let j=0;j<9;j++){
  const a=j*tau/9;
  b.rod(0x984a20,[-.41+.078*cos(a),.63,-.17+.078*sin(a)],[-.4+.177*cos(a),.81,-.19+.177*sin(a)],.028,velour,6,.06)
 }
 for(const z of [-.27,-.09]){
  b.box(z<-.2?red:0x147653,-.412,.847,z,.158,.187,.159);
  b.box(gilt,-.412,.847,z,.167,.198,.035,metal);
  b.box(gilt,-.412,.847,z,.037,.198,.169,metal)
 }
 const head=group(torso,0,.835,0),h=new Batch();
 torso.userData.head=head;
 h.round(wool,-.056,-.012,0,.246,.267,.264,velour);
 h.round(0xffbc8a,.04,.017,0,.222,.223,.232);
 h.round(wool,.166,-.193,0,.184,.219,.235,velour);
 for(let i=-3;i<=3;i++){
  const z=.066*i;
  h.round(i%2?0xf6e7ce:wool,.243-.009*i*i,-.261+.012*i*i,z,.105,.165-.005*i*i,.086,velour,[i*.071,0,0])
 }
 h.round(0x681d17,.342,-.139,0,.022,.046,.073);
 h.egg(0xf27061,.359,-.164,0,.006,.015,.038);
 for(const s of [-1,1]){
  h.round(0xe77659,.198,-.017,s*.147,.056,.051,.052);
  h.round(ink,.241,.055,s*.091,.027,.033,.024,enamel);
  h.egg(0xfffbe2,.265,.069,s*.083,.008,.009,.008,2);
  h.sweep(wool,[[.246,.105,s*.035],[.248,.13,s*.089],[.202,.108,s*.171]],.016,velour,7,7,.025);
  h.round(wool,.158,-.118,s*.19,.105,.14,.089,velour);
  h.sweep(wool,[[.315,-.072,s*.009],[.341,-.083,s*.074],[.324,-.105,s*.143],[.276,-.075,s*.205]],.053,velour,9,12,.008);
  h.tor(gilt,.272,.033,s*.097,.074,.008,metal,[0,pi/2,0],22);
  h.rod(gilt,[.27,.041,s*.164],[.04,.035,s*.236],.008,metal);
  h.egg(0xffbd86,.026,.02,s*.231,.052,.067,.036);
  for(let i=0;i<4;i++)h.egg(wool,-.129+i*.05,-.128,s*.201,.071,.103,.056,velour)
 }
 h.rod(gilt,[.278,.043,-.025],[.278,.043,.025],.008,metal);
 h.round(0xff9672,.29,-.012,0,.066,.058,.071);
 h.egg(0xffc799,.35,.002,.012,.008,.009,.016);
 // Curved cap, rolled brim and tufts around the pompom.
 h.sweep(coat,[[0,.168,0],[-.052,.332,-.006],[-.199,.445,-.046],[-.339,.428,-.093],[-.43,.29,-.131]],.283,velour,20,18,.032);
 h.round(wool,0,.199,0,.308,.091,.294,velour);
 for(let i=0;i<20;i++){
  const a=tau*i/20;
  h.egg(wool,.263*cos(a),.197,.255*sin(a),.051,.078,.055,velour)
 }
 h.round(wool,-.43,.28,-.131,.111,.112,.111,velour);
 for(let i=0;i<9;i++)h.egg(wool,-.43+.074*cos(i*2.4),.28+.068*sin(i*2.4),-.2,.043,.046,.04,velour);
 h.done(head)
}
const santa=walker(0xce1329,0xffefd4,0x9e1021,0xffbd8a,1.08,'santa',streets);
const companion=group(santa.root,1.33,0,.041),buck=group(companion,0,.436);
const hooves=[];
{
 const b=new Batch(),fur=0xc17a40,cream=0xffdfac,antlers=0x744022;
 b.round(fur,0,0,0,.362,.193,.166,velour);
 b.round(cream,.008,-.121,0,.248,.083,.116,velour);
 b.round(fur,.201,.097,0,.157,.267,.157,velour,[0,0,-.41]);
 b.round(cream,.297,.081,0,.101,.169,.126,velour,[0,0,-.44]);
 b.round(fur,-.348,.119,0,.063,.16,.07,velour,[0,0,.84]);
 b.round(cream,-.352,.092,0,.058,.143,.073,velour,[0,0,.91]);
 b.round(fur,.343,.331,0,.19,.168,.155,velour);
 b.round(cream,.484,.294,0,.133,.094,.111,velour);
 b.round(0xff1016,.592,.322,0,.068,.061,.071,2.4);
 b.egg(0xffddbf,.64,.355,.024,.013,.013,.013,3.2);
 b.bulb(.631,.328,.009,.049,0xff1c0c,1.32);
 for(const s of [-1,1]){
  const z=.099*s;
  for(let j=0;j<4;j++){
   const x=-.244+j*.068,y=.069+.037*(j%2);
   const side=.166*sqrt(1-(x/.362)**2-(y/.193)**2);
   b.egg(cream,x,y,side*s,.018,.016,.013,velour)
  }
  b.round(ink,.456,.376,z,.031,.041,.031,enamel);
  b.egg(0xffffff,.471,.391,z*1.23,.011,.011,.011,1.92);
  b.round(fur,.2,.431,z*1.55,.112,.051,.069,velour,[s*.14,s*.56,-.39]);
  b.round(0xf6bc90,.211,.435,z*1.74,.084,.029,.063,velour,[s*.14,s*.56,-.39]);
  b.sweep(antlers,[[.301,.436,z],[.235,.597,z*1.47],[.235,.682,z*1.76],[.293,.778,z*2.06]],.035,timber,8,10,.012);
  b.sweep(antlers,[[.238,.604,z*1.46],[.124,.668,z*1.82],[.086,.754,z*1.91]],.029,timber,7,7,.011);
  b.sweep(antlers,[[.245,.661,z*1.67],[.318,.689,z*1.6],[.356,.736,z*1.53]],.022,timber,7,7,.008);
  for(const front of [-1,1]){
   const l=new Batch();
   l.round(fur,0,-.044,0,.077,.127,.064,velour);
   l.rod(fur,[0,-.086,0],[-.016*front,-.213,0],.061,velour,10,.036);
   l.rod(fur,[-.016*front,-.213,0],[.008,-.319,0],.044,velour,10,.033);
   l.cyl(cream,.007,-.286,0,.039,.049,.038,velour,9);
   l.round(0x38231b,.014,-.337,0,.056,.047,.046,enamel);
   const leg=l.done(buck);
   leg.position.set(.222*front,-.057,z);
   hooves.push({leg,front,s})
  }
 }
 for(let i=0;i<4;i++)b.cyl(i%2?0xc31624:0x105041,.253+i*.014,.14+i*.033,0,.169,.038,.17,velour,22,[0,0,-.32]);
 b.tor(gilt,.445,.126,0,.024,.009,metal,[0,pi/2,0],14);
 b.round(gilt,.438,.068,0,.061,.061,.061,metal);
 b.tor(0x965326,.438,.066,0,.058,.005,metal,[pi/2,0,0],16);
 b.egg(ink,.491,.048,0,.009);
 for(const s of [-1,1]){
  b.box(red,.137,.036,s*.163,.094,.241,.039,velour,[0,0,-.39]);
  for(let i=0;i<2;i++)b.box(0xffde86,.091+.011*i,-.063+.024*i,s*.163,.096,.01,.042,velour,[0,0,-.39])
 }
 b.done(buck);
 footprint(companion,.72,.39);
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
