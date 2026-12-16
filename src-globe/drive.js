// The axle follows the right lane. Positive offsets are to the driver's
// right, so the centre stripe stays half a lane to the left on every bend.
const laneWidth=3.2,divider=-laneWidth/2;
const streets=group(scene),shopFrame=new T.Matrix3();
const approachMarket=market.clone();
const districtToShop=new T.Matrix3().set(
 cos(streetYaw),-sin(streetYaw),0,sin(streetYaw),cos(streetYaw),0,0,0,1
).multiply(new T.Matrix3().makeTranslation(-streetOffset.x,-streetOffset.z));
// The car starts steering before the centre of the T. Extend the approach
// tangent to the through street instead of bending the outer curb with it.
const junction=pathAt(molino,divider);
const junctionZ=V(junction.x,0,junction.z).applyAxisAngle(V(0,1,0),streetYaw).add(streetOffset).z;
function placeOnStreet(obj,d,side,y=0){
 const p=pathAt(d,side);
 obj.position.set(p.x,y,p.z);
 obj.rotation.y=p.angle+(side<0?pi:0);
 return p
}
function buildStreets(){
 const laneX=-1.85,roadWidth=6.3;
 // Intersect each edge of Mateo with the same diagonal market curb seen
 // from Molino. In district coordinates Z = offset.z - sin(yaw)*x + cos(yaw)*z.
 function marketX(z,depth=3){
  return (streetOffset.z+cos(streetYaw)*z-marketZ-depth)/sin(streetYaw)
 }
 const stopX=marketX(4.8)+1.4;
 // Pack bare paving, amber centre lines and white paint into RGB. A
 // single mipmapped lookup keeps all markings under the same reflections,
 // headlamps and tyre shadows, even through the change of coordinates.
 const mask=make(144,88,16,()=>{
  const asphalt='#f00',amber='#ff0',white='#f0f';
  g.fillStyle='black';g.fillRect(0,0,144,88);
  g.translate(84,72);g.lineJoin='round';
  function stripe(x,z,X,Z,color,width,dashes=[]){
   g.beginPath();g.moveTo(x,z);g.lineTo(X,Z);
   g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dashes);g.stroke()
  }
  function bendStripe(start,end,offset,color,width,dashes=[]){
   g.beginPath();
   for(let d=start;d<end+.1;d+=.1){
    const p=pathAt(min(d,end),offset);
    g.lineTo(p.x,p.z)
   }
   g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dashes);g.stroke()
  }
  // Local -X follows traffic. A stop line only spans the approaching lane.
  function crossing(x,z,angle,half){
   g.save();g.translate(x,z);g.rotate(-angle);g.fillStyle=white;
   for(let i=-3;i<=3;i++)g.fillRect(-.57,i*half/3.65-.24,1.14,.48);
   g.fillRect(1.02,-half+.21,.21,half-.36);
   g.restore()
  }
  stripe(59,1.6,marketX(1.6,0),1.6,asphalt,6.6);
  bendStripe(fork,molino,divider,asphalt,6.6);
  const end=pathAt(molino,divider);
  stripe(end.x,end.z,end.x-7*cos(end.angle),end.z+7*sin(end.angle),asphalt,6.6);
  stripe(56,1.6,-18,1.6,amber,.14,[2.35,1.64]);
  stripe(-31,1.6,stopX+1.6,1.6,amber,.14,[2.35,1.64]);
  stripe(56,4.55,marketX(4.55)+.4,4.55,white,.084);
  stripe(56,-1.36,-19.8,-1.36,white,.084);
  stripe(-32,-1.36,marketX(-1.36)+.4,-1.36,white,.084);
  crossing(stopX,1.6,0,laneWidth);
  for(const off of [1.36,-4.56])bendStripe(off>0?fork:forkExit-4,molino,off,white,.084);
  bendStripe(forkExit-3,bend-6,divider,amber,.14);
  // Leave a gap before the Molino stop bar to avoid a clipped dash.
  bendStripe(bend-4,molino-2,divider,amber,.14,[2.05,1.5]);
  for(const d of [fork-1,bend-5,molino-.42]){
   const p=pathAt(d,divider);
   crossing(p.x,p.z,p.angle,laneWidth)
  }
  // Draw Molino, the garage apron and the transverse market street in
  // district coordinates. Keep the centre lines out of the junctions.
  const m=districtToShop.elements;
  g.transform(m[0],m[1],m[3],m[4],m[6],m[7]);
  stripe(-15,38,-15,marketZ,asphalt,7.36);
  stripe(-15,-17,-9.45,-17,asphalt,8.7);
  stripe(-44,marketZ,6,marketZ,asphalt,6.2);
  stripe(laneX,-4,laneX,32,asphalt,roadWidth);
  for(const [a,b] of [[36,junctionZ+6.6],[1.48,-2.55],[-4.55,-44.1]]){
   stripe(-15,a,-15,b,amber,.15,[2.16,1.45])
  }
  for(const [x,a,b] of [[-18.32,36,junctionZ+5],[-18.32,1.6,-46],[-11.68,36,-12],[-11.68,-22,-46]]){
   stripe(x,a,x,b,white,.091)
  }
  for(const [a,b] of [[-44,-35],[-19,-26],[-11,6]])stripe(a,marketZ,b,marketZ,amber,.14,[2.2,1.5]);
  crossing(-15,junctionZ+5.4,-pi/2,3.6);
  crossing(-15,-3.55,pi/2,3.6);
  crossing(-15,-45,-pi/2,3.6)
 });
 const tex=new T.CanvasTexture(mask);tex.flipY=false;tex.anisotropy=4;
 streetMat.uniforms.routeMask.value=tex;
 const paving=new Batch();
 // One outline per bank. The edges share vertices through the bends and
 // meet Molino in its own frame, including the skew of the incoming road.
 function bank(side){
  const shape=new T.Shape(),inner=[],outer=[];
  const edge=divider+side*laneWidth,back=side>0?5.1:-7.24;
  const start=side>0?fork:forkExit-4.44;
  for(let d=start;d<molino;d+=.35){
   inner.push(pathAt(d,edge));outer.push(pathAt(d,back))
  }
  inner.push(pathAt(molino,edge));outer.push(pathAt(molino,back));
  if(side>0){
   shape.moveTo(-17.52,-1.65);
   shape.lineTo(inner[0].x,-1.65)
  }else{
   // Return around the tip of the island onto the straight Mateo frontage.
   shape.moveTo(marketX(-1.6),-1.6);
   shape.lineTo(-31.66,-1.6);
   shape.quadraticCurveTo(-30.02,-1.6,inner[0].x,inner[0].z)
  }
  for(const p of inner.slice(1))shape.lineTo(p.x,p.z);
  const end=inner.at(-1),a=end.angle+streetYaw;
  const local=V(end.x,0,end.z).applyAxisAngle(V(0,1,0),streetYaw).add(streetOffset);
  const cornerZ=local.z+(local.x+18.6)*Math.tan(a);
  function shop(x,z){
   const v=new T.Vector3(x,z,1).applyMatrix3(districtToShop);
   return [v.x,v.y]
  }
  const join=side>0?15:-2.5;
  shape.lineTo(...shop(-19.85,cornerZ+1.25*Math.tan(a)));
  shape.quadraticCurveTo(...shop(-18.6,cornerZ),...shop(-18.6,cornerZ+side*1.25));
  shape.lineTo(...shop(-18.6,join));
  shape.lineTo(...shop(-21.1,join));
  for(const p of outer.reverse())shape.lineTo(p.x,p.z);
  if(side>0)shape.lineTo(-17.52,-5.1);
  else shape.lineTo(marketX(-6.8),-6.8);
  sidewalk(shape);
  // Low windrows taper along the curb, leaving the crossings clear.
  const rng=variation(84+side);
  for(let d=start+1;d<molino-1;d+=1.6+3*rng()){
   const p=pathAt(d,edge+.16*side);
   paving.put(ball6,snowWhite,p.x,.14,p.z,.53+rng()*.87,.06+.09*rng(),.2+.16*rng(),[0,p.angle,0])
  }
 }
 function sidewalk(shape){
  shape.closePath();
  const slab=new T.ExtrudeGeometry(shape,{depth:.21,bevelEnabled:false});
  paving.put(slab,snowWhite,0,.16,0,1,1,1,[pi/2,0,0])
 }
 bank(-1);bank(1);
 const south=new T.Shape();
 south.moveTo(-6,4.8);
 south.lineTo(marketX(4.8),4.8);
 south.lineTo(marketX(7.6),7.6);
 south.lineTo(-6,7.6);
 sidewalk(south);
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
 let trim=new Batch();
 // Carry the shops and lights beyond the turn, leaving a sight line
 // around the snowy traffic island where the streets fork.
 for(const z of [-5.4,6.4])for(let i=0;i<4;i++){
  const h=facades[i].clone();
  const x=(z>0?-29:-36)-i*5.9;
  h.position.set(x,0,z);h.rotation.y=z>0?pi:0;
  streets.add(h);
  lampPost(trim,x+(z>0?3:2),z>0?5.31:-3.7)
 }
 for(const x of [-35,-41,-47])for(let j=0;j<26;j++){
  const u=j/25;
  trim.bulb(x,7.2-sin(pi*u),-5.5+12*u,.071,0xffb95c,1.58)
 }
 trim.done(streets);trim=new Batch();
 for(const [d,s] of [[19.6,3.84],[34,4.9],[40,5],[49,5],[56,4.95],[62,5],[68,5],[32,-6.7],[54,-6.7],[63,-6.7]]){
  const post=pathAt(d,s);
  lampPost(trim,post.x,post.z)
 }
 for(const [d,s] of [[21,5.45],[35.9,5.5],[41.6,5],[46.8,5.1],[52,5],[58,5],[64,5.2],[32,-7.15],[37,-8],[55,-8],[61,-7.15]]){
  const tree=pathAt(d,s);
  conifer(trim,tree.x,tree.z,3.1+rand()*1.8,true)
 }
 trim.done(streets);trim=new Batch();
 for(let i=0;i<9;i++)conifer(trim,-35+rand()*4,-7-i*2.5,5+rand()*4,i%3===0);
 trim.done(streets);trim=new Batch();
 // The junction uses the garage frame. Keep the far curb unbroken and
 // leave the west curb open where the incoming street meets it.
 const block=group(streets);
 block.add(approachMarket);
 block.rotation.y=-streetYaw;
 block.position.copy(streetOffset).negate().applyAxisAngle(V(0,1,0),-streetYaw);
 const curb=new Batch();
 curb.box(snowWhite,-10.15,.05,16,2.5,.22,38);
 curb.box(snowWhite,-19.85,.05,25,2.5,.22,20);

 for(let side of [-1,1]){
  for(let i=side>0?0:3;i<6;i++){
   const h=facades[(i+side+4)%4].clone();
   h.position.set(-15+side*6.3,0,1+i*6);
   h.rotation.y=-side*pi/2;block.add(h);
   lampPost(curb,-15+side*5.3,2+i*6)
  }
 }
 for(const [z,h] of [[-1.5,4.1],[5.4,5.3],[17.6,3.6],[26,4.2]])conifer(curb,-9.5,z,h,h>4);
 winterMaple(curb,-10.4,11.7);
 // A narrow residential lane behind the east side of Molino. Offset
 // the doors from the nearer gables for the overhead view into the turn.
 const lane=group(block,laneX+roadWidth/2+1.95,0,0);
 lane.rotation.y=-pi/2;
 const walk=new Batch();
 walk.box(snowWhite,14,.05,.8,36,.22,2.3);
 walk.box(snowWhite,14,.05,roadWidth+2.38,36,.22,.86);
 for(const [i,style] of [3,1,0,2,3,0].entries()){
  const home=facades[style].clone(),x=-1+6*i;
  home.position.set(x,0,0);
  lane.add(home);
  lampPost(walk,x-1.6,1.56);
  if(i%2===0)conifer(walk,x+3,1,4.1+i*.26,true)
 }
 walk.done(lane);
 // Return frontage seen along the opposite sightline as Santa descends.
 for(let i=-2;i<=2;i++){
  const h=facades[(i+2)%4].clone();
  h.position.set(-15+i*5.76,0,40.4);h.rotation.y=pi;block.add(h)
 }
 curb.box(snowWhite,-15,.05,39.4,34,.22,2.7);
 curb.done(block);
 for(const d of [38,54]){
  const strand=d===38?trim:new Batch();
  let prev;
  for(let i=0;i<=40;i++){
   const p=pathAt(d,mix(-10,6,i/40)),y=(d===38?6.7:10.45)-1.5*sin(pi*i/40);
   if(prev)strand.rod(ink,prev,[p.x,y,p.z],.018);
   strand.bulb(p.x,y,p.z,.06,i%5?0xffcf75:0xff5439,1.4);
   prev=[p.x,y,p.z]
  }
  if(d===54){highStrand=group(streets);strand.done(highStrand)}
 }
 trim.done(streets)
}
let highStrand;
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
 [62,3.8,30.3,-1],[66.4,4,31.6,-1],[81.9,4.27,36.2,-1]
].map(([d,side,when,dir],i)=>{
 const palettes=[[0x17556b,0xffcb49,0xbc3125,0xe8a774],[0xab2543,0xfff1cd,0x156a58,0xad6d49],
  [0xe67c27,0x4c1f5f,0xffc567,0xffc399],[0x126553,0xffb233,0x921328,0xe19868]];
 const person=walker(...palettes[i%4],.9+i%3*.06,['beanie','earmuffs','gift','flap','beret'][i%5],streets);
 return {d,side,when,dir,person}
});

// A separate pivot lets the parcel bag lag slightly behind each step.
function santaSatchel(torso){
 const bag=group(torso,-.36,.61,-.14),b=new Batch();
 const cloth=0x923122,thread=0xf1b760,cord=0xc07932;
 // y, radius and depth of the gathers at the drawstring.
 const profile=[[.211,.208,.137],[.193,.206,.137],[.165,.183,.115],[.062,.102,.093],[.019,.129,.095],
  [-.052,.205,.118],[-.169,.291,.053],[-.305,.337,.026],[-.458,.328,.018],
  [-.56,.281,.024],[-.639,.18,.048],[-.654,.014,0]];
 function surface(y,a,pad=0){
  const i=max(1,profile.findIndex(p=>p[0]<=y));
  const [y0,r0,f0]=profile[i-1],[y1,r1,f1]=profile[i];
  const t=clamp((y-y0)/(y1-y0)),fold=mix(f0,f1,t);
  const r=mix(r0,r1,t)*(1+fold*(cos(9*a+3*y)+.35*sin(5*a-y)))+pad;
  return [-.085-.047*y+r*cos(a),y+.061*fold*sin(7*a),-.051+.91*r*sin(a)]
 }
 const ring=(y,pad)=>Array.from({length:54},(_,i)=>surface(y,i*tau/54,pad));
 b.loft(cloth,profile.map(([y])=>ring(y)),velour);
 b.loft(0x601922,[ring(.211,0),ring(.201,-.018),ring(.165,-.021),ring(.066,-.018)],velour);
 b.round(0x431c1a,-.084,.106,-.05,.098,.021,.087);
 b.sweep(0x52221b,[[-.07,.056,-.069],[.11,.109,-.098],[.32,.032,-.115],[.45,-.074,-.094]],.041,timber,9);
 for(const a of [-2.81,-.73]){
  const seam=profile.slice(4,-1).map(([y])=>surface(y,a,y<-.62?-.028:.003));
  b.sweep(0x54191c,seam,.011,velour,6,20);
  const edge=a+(a<-1?.067:-.067);
  for(let j=0;j<18;j++){
   const y=-.063-.031*j;
   b.rod(thread,surface(y,edge,.008),surface(y-.017,edge,.008),.0037,0,5)
  }
 }
 // Embroider a matching snow crystal directly on the curved side panel.
 const stitch=(u,v)=>surface(v-.34,-1.77+u*3.16,.009);
 for(let i=0;i<6;i++){
  const a=i*pi/3;
  const point=(r,off=0)=>stitch(r*sin(a+off),r*cos(a+off));
  b.sweep(thread,[point(0),point(.071),point(.128),point(.173)],.009,velour,6,9);
  for(const side of [-1,1]){
   b.rod(thread,point(.097),point(.142,.35*side),.007,velour);
   b.rod(thread,point(.069),point(.044,side*pi/6),.007,velour)
  }
  b.egg(gilt,...point(.178),.014,.014,.014,metal);
  b.egg(thread,...point(.128,pi/6),.009)
 }
 b.egg(gilt,...stitch(0,0),.023,.023,.022,metal);
 // Twisted cord and two weighted tassels fall from the gathered neck.
 for(const s of [-1,1]){
  const loop=Array.from({length:81},(_,i)=>{
   const a=tau*i/80,r=.125+s*.007*sin(18*a);
   return [-.085+r*cos(a),.046+s*.008*cos(18*a),-.05+.94*r*sin(a)]
  });
  b.line(s>0?thread:cord,loop,.011,0,5);
  const tip=[-.204+s*.044,-.064+s*.024,-.236];
  b.sweep(thread,[[-.15,.046,-.144],[-.187,.022,-.189],tip],.011,velour);
  b.egg(gilt,...tip,.023,.022,.023,metal);
  b.cyl(cord,tip[0],tip[1]-.039,tip[2],.013,.061,.033,velour,9)
 }
 for(const s of [-1,1]){
  const box=group(bag,-.09+s*.029,.263+s*.014,-.05+s*.076);
  box.rotation.set(-s*.21,s*.27,-s*.13);
  const parcel=new Batch();
  present(parcel,0,0,0,.136,s<0?0xc11325:0x116d58,s<0?gilt:0xffe6b4);
  parcel.done(box)
 }
 b.done(bag);
 torso.userData.bag=bag
}
function santaCoat(b,torso){
 const wool=0xfff2d7,coat=0xcc1329,leather=0x351c18;
 const ring=(y,r)=>Array.from({length:28},(_,i)=>[r*cos(tau*i/28),y,r*sin(tau*i/28)]);
 const profile=(col,points,finish)=>b.loft(col,points.map(p=>ring(...p)),finish);
 profile(coat,[[.68,.066],[.61,.223],[.507,.304],[.36,.355],[.205,.367],[.054,.397],[-.053,.401]],knit);
 profile(wool,[[.034,.389],[.021,.412],[-.054,.418],[-.094,.41],[-.105,.332]],fleece);
 b.sweep(wool,[[.388,.012,0],[.367,.127,0],[.344,.316,0],[.306,.486,0]],.044,velour,9);
 profile(leather,[[.284,.357],[.274,.379],[.162,.393],[.151,.368]],polishedLeather);
 for(const s of [-1,1]){
  for(let i=0;i<17;i++){
   const a=s*(.29+i*.097);
   for(const [y,r] of [[.262,.38],[.173,.392]]){
    b.rod(0xb06a35,[r*cos(a),y,r*sin(a)],[r*cos(a+.052*s),y,r*sin(a+.052*s)],.0037,0,4)
   }
  }
  b.box(0x572a1d,.33,.22,s*.204,.033,.14,.057,polishedLeather,[0,-s*.55,-.11]);
  b.egg(gilt,.347,.224,s*.214,.011,.011,.011,metal)
 }
 b.box(gilt,.394,.218,0,.036,.146,.194,metal);
 b.box(leather,.416,.218,0,.015,.086,.133);
 b.box(gilt,.429,.218,.032,.009,.016,.093,metal);
 for(let y of [.335,.445])b.round(gilt,.397-(y-.33)*.39,y,0,.024,.032,.032,metal);
 for(let i=0;i<24;i++){
  const a=tau*i/24;
  b.egg(wool,.384*cos(a),-.035,.384*sin(a),.052,.072,.052,fleece)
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
 h.sweep(coat,[[0,.168,0],[-.052,.332,-.006],[-.199,.445,-.046],[-.339,.428,-.093],[-.43,.29,-.131]],.283,knit,20,18,.032);
 h.round(wool,0,.199,0,.308,.091,.294,fleece);
 for(let i=0;i<20;i++){
  const a=tau*i/20;
  h.egg(wool,.263*cos(a),.197,.255*sin(a),.051,.078,.055,fleece)
 }
 h.round(wool,-.43,.28,-.131,.111,.112,.111,velour);
 for(let i=0;i<9;i++)h.egg(wool,-.43+.074*cos(i*2.4),.28+.068*sin(i*2.4),-.2,.043,.046,.04,velour);
 h.done(head)
}
const santa=walker(0xce1329,0xffefd4,0x9e1021,0xffbd8a,1.08,'santa',streets);
const companion=group(santa.root,1.33,0,.041),buck=group(companion,0,.436);
const hooves=[],buckHead=group(buck,.246,.224),tail=group(buck,-.295,.057);
const leadHand=santa.limbs.find(l=>l.side<0).arm;
let rein;
{
 const b=new Batch(),fur=0xc17a40,cream=0xffdfac,antlers=0x744022;
 const brush=new Batch();
 brush.round(fur,-.053,.062,0,.063,.16,.07,velour,[0,0,.84]);
 brush.round(cream,-.057,.035,0,.058,.143,.073,velour,[0,0,.91]);
 brush.done(tail);
 const head=new Batch();
 head.ox=-buckHead.position.x;head.oy=-buckHead.position.y;
 head.round(fur,.343,.331,0,.19,.168,.155,velour);
 head.round(cream,.484,.294,0,.133,.094,.111,velour);
 head.round(0xff1016,.592,.322,0,.068,.061,.071,2.4);
 head.egg(0xffddbf,.64,.355,.024,.013,.013,.013,3.2);
 head.bulb(.631,.328,.009,.049,0xff1c0c,1.32);
 for(const s of [-1,1]){
  const z=.099*s;
  head.round(ink,.456,.376,z,.031,.041,.031,enamel);
  head.egg(0xffffff,.471,.391,z*1.23,.011,.011,.011,1.92);
  head.round(fur,.2,.431,z*1.55,.112,.051,.069,velour,[s*.14,s*.56,-.39]);
  head.round(0xf6bc90,.211,.435,z*1.74,.084,.029,.063,velour,[s*.14,s*.56,-.39]);
  head.sweep(antlers,[[.301,.436,z],[.235,.597,z*1.47],[.235,.682,z*1.76],[.293,.778,z*2.06]],.035,timber,8,10,.012);
  head.sweep(antlers,[[.238,.604,z*1.46],[.124,.668,z*1.82],[.086,.754,z*1.91]],.029,timber,7,7,.011);
  head.sweep(antlers,[[.245,.661,z*1.67],[.318,.689,z*1.6],[.356,.736,z*1.53]],.022,timber,7,7,.008)
 }
 head.done(buckHead);
 b.round(fur,0,0,0,.362,.193,.166,velour);
 b.round(cream,.008,-.121,0,.248,.083,.116,velour);
 b.round(fur,.201,.097,0,.157,.267,.157,velour,[0,0,-.41]);
 b.round(cream,.297,.081,0,.101,.169,.126,velour,[0,0,-.44]);
 for(const s of [-1,1]){
  const z=.099*s;
  for(let j=0;j<4;j++){
   const x=-.244+j*.068,y=.069+.037*(j%2);
   const side=.166*sqrt(1-(x/.362)**2-(y/.193)**2);
   b.egg(cream,x,y,side*s,.018,.016,.013,velour)
  }
  for(const front of [-1,1]){
   const l=new Batch();
   l.round(fur,0,-.044,0,.077,.127,.064,velour);
   l.rod(fur,[0,-.086,0],[-.016*front,-.213,0],.061,velour,10,.036);
   const joint=[-.016*front,-.213,0],ankle=[.004-.004*front,-.264,0];
   l.egg(fur,...joint,.043);
   l.rod(fur,joint,ankle,.043,velour,10,.038);
   l.rod(cream,ankle,[.008,-.319,0],.04,velour,10,.035);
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
 b.tor(gilt,.12,.18,-.071,.036,.01,metal,[0,0,.4],16);
 b.done(buck);
 footprint(companion,.72,.39);
 const lead=new Batch();
 lead.sweep(0xb01523,[[0,0,0],[.085,.315,0],[.086,.636,0],[0,1,0]],.019,velour,8,14);
 lead.rod(gilt,[.014,.953,0],[0,1,0],.022,metal);
 rein=lead.done(santa.root)
}
function trot(phase,stride,glance){
 const beat=phase*1.3,swing=.49*stride*sin(beat);
 // Alternate diagonal pairs. The stance pair supports the body while
 // the other pair clears the ground on its way forward.
 buck.position.y=.442-.337*(1-cos(swing));
 buckHead.rotation.set(-.08*glance,-.59*glance,.058*stride*cos(beat*2-.6)+.115*glance);
 tail.rotation.set(0,.28*sin(beat),.21*cos(beat*2+.3)*stride-.22*glance);
 for(const {leg,front,s} of hooves){
  leg.rotation.z=front*s*swing;
  // The hoof centre is slightly forward of the ankle. Compensate for
  // that offset and the oval sole as the foot rolls through the stride.
  const tilt=sin(leg.rotation.z);
  leg.position.y=-.057-.014*tilt+.009*tilt*tilt+.064*stride*max(0,front*s*cos(beat))
 }
 // Follow both ends through the torso sway and the turn out of the bay.
 const anchor=(part,p)=>santa.root.worldToLocal(part.localToWorld(p));
 fitHarnessLink(rein,anchor(leadHand,V(.06,-.546,0)),anchor(buck,V(.12,.18,-.071)))
}
function santaDistance(t){return 45.8-.83*(t-26)}
// Boot prints press into the sidewalk only where Santa has already walked.
const bootPrints=(()=>{
 const b=new Batch(),marks=[];
 for(let i=0;i<30;i++){
  const d=45.4+i*.47,side=i%2?1:-1,p=pathAt(d,3.78);
  const x=p.x+side*.1*sin(p.angle),z=p.z+side*.1*cos(p.angle);
  // Santa walks toward the garage, against the path's direction.
  b.print(x,.168,z,.17,.085,1,p.angle+pi);
  marks.push(d)
 }
 const mesh=b.prints.done(streets,printMat),lit=mesh.geometry.attributes.lit;
 const base=Float32Array.from(lit.array);lit.array.fill(0);
 return {marks,lit,base}
})();
function pressPrints(t){
 const {marks,lit,base}=bootPrints,here=santaDistance(t);
 for(let i=0;i<marks.length;i++){
  const k=step(marks[i]-here,.25,.6);
  for(let j=i*4;j<i*4+4;j++)lit.array[j]=base[j]*k
 }
 lit.needsUpdate=true
}
function santaWalk(t){
 pressPrints(t);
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
 trot(phase,1,step(t,24.74,25.66)*(1-step(t,26.35,27.1)))
}
function animateDrive(elapsed,d,inDistrict){
 streets.visible=elapsed>=9&&d<garageExit;
 if(!streets.visible)return;
 approachMarket.visible=!inDistrict;
 streets.rotation.y=inDistrict?streetYaw:0;
 if(inDistrict)streets.position.copy(streetOffset);else streets.position.set(0,0,0);
 for(const {d:at,side,when,dir,person} of walkers){
  const dt=max(-2.6,min(2.6,elapsed-when)),position=at+.74*dir*dt;
  person.root.visible=abs(position-d)<24&&(elapsed>=16.8||at>16);
  if(!person.root.visible)continue;
  const p=pathAt(position,side<0?side+divider:side);
  stroll(person,p.x,p.z,dt*5.41+at,dir,1-step(abs(dt),2.2,2.6));
  person.root.rotation.y=p.angle+(dir>0?pi:0)
 }
 santa.root.visible=d>21&&d<66;
 if(santa.root.visible)santaWalk(elapsed)
}
