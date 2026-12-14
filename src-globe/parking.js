// Rear-axle path. The same straight and circular segments set the steering,
// street edges, pedestrian positions and camera headings. Distances in metres.
const district=group(scene),parkedSleigh=group(scene);
const swingStart=16.83,chaseStart=19.55,globeFade=28.12,globePullback=29.68;
district.visible=parkedSleigh.visible=false;
const rearAxle=centers[1],corner=5.5,parkingRadius=4.5;
const legs=[];
let axle={x:rearAxle,z:0,angle:0,d:0};
function along(leg,d){
 const {x,z,angle:a,radius:r}=leg;
 if(!r)return {x:x-d*cos(a),z:z+d*sin(a),angle:a};
 const angle=a+d/r;
 return {x:x-r*(sin(angle)-sin(a)),z:z+r*(cos(a)-cos(angle)),angle}
}
function extend(length,radius=0){
 const end=axle.d+length;
 const leg={...axle,radius,end};
 legs.push(leg);
 axle={...along(leg,length),d:end};
 return end
}
function arc(radius,degrees){return extend(radius*degrees*pi/180,radius)}
const fork=extend(21.4),forkExit=arc(-5.5,-126); // Mateo
const bend=extend(8.5),bendExit=arc(18.5,64);
// Finish the left turn in the middle of Molino's right lane. The wider
// turning circle starts at the same curb; shorten the straight into the bay.
const molinoLane=1.75;
const molino=extend(6.5),molinoExit=arc(5.6+molinoLane/(1-cos(100*pi/180)),100);
const garageTurn=extend(12.5);
// As Molino comes into view, express the route in the original garage
// coordinates. The entrance, parking manoeuvre and final shot stay fixed.
const streetYaw=-pi/2-axle.angle;
const streetOffset=V(-15+molinoLane,0,-11.5).sub(V(axle.x,0,axle.z).applyAxisAngle(V(0,1,0),streetYaw));
const garageExit=arc(-corner,-90);
const bayOffset=.4,intoBay=extend(6.7+bayOffset-molinoLane),straighten=arc(parkingRadius,90);
const stopShort=.55,brakeDuration=1.25+stopShort/2,brakeStart=27.8-brakeDuration;
const tripLength=extend(3.5-rearAxle-stopShort);
function pathAt(d,offset=0){
 const leg=legs.find(l=>d<=l.end)||legs[legs.length-1];
 const p=along(leg,d-leg.d);
 p.x-=offset*sin(p.angle);p.z-=offset*cos(p.angle);
 return p
}
function driveToBay(d,inDistrict){
 let {x,z,angle}=pathAt(d),steer=0;
 if(inDistrict){
  const pos=V(x,0,z).applyAxisAngle(V(0,1,0),streetYaw).add(streetOffset);
  x=pos.x;z=pos.z;angle+=streetYaw
 }
 for(const leg of legs)if(leg.radius){
  steer+=Math.atan((rearAxle-centers[0])/leg.radius)*step(d,leg.d-.8,leg.d+.65)*(1-step(d,leg.end-.6,leg.end+.62))
 }
 return {x:x-rearAxle*cos(angle),z:z+rearAxle*sin(angle),angle,steer}
}
// Preserve the 6.55 -> 4 m/s garage deceleration and stop at the wheel block.
function garageProgress(t){
 const ramp=(start,span)=>{
  const dt=max(0,t-start),u=min(span,dt);
  return u*u/(2*span)+dt-u
 };
 return 6.55*(t-22)-2.55*ramp(22.5,2.1)-4*ramp(brakeStart,brakeDuration)
}
const entryScale=(tripLength-bayOffset-garageTurn)/garageProgress(27.8);
// Time, distance and speed at each bend. Ease off for the sharp turns and
// the wave, then pick up the original garage speed on Molino.
const pace=[
 [17.3,0,0],[18.9,5.6,7],[21.3,fork,5],[23.8,forkExit,5.1],
 [25.4,bend,4.9],[27,50,5.8],[29,bendExit,6.5],
 [30.15,molino,5],[32.05,molinoExit,5.8],[22+extraDrive,garageTurn,6.55*entryScale]
];
function tripDistance(elapsed){
 if(elapsed<=pace[0][0])return 0;
 for(let i=1;i<pace.length;i++){
  const [t1,d1,v1]=pace[i];
  if(elapsed>=t1)continue;
  const [t0,d0,v0]=pace[i-1],span=t1-t0,u=(elapsed-t0)/span;
  return mix(d0,d1,sm(u))+span*u*(1-u)*((1-u)*v0-u*v1)
 }
 const t=elapsed-extraDrive;
 if(t>=27.8)return tripLength;
 const d=garageTurn+entryScale*garageProgress(t);
 return d+bayOffset*step(d,garageExit,intoBay-bayOffset)
}
// Camera positions every half second from 23s. Pass between the pillars
// below the clearance bar before rising to see over the car into the end bay.
const bayZ=-25,globeShift=.88-bayZ,parkedLook=V(.25+bayOffset/2,2.15,bayZ);
// Keep the right-hand paint in view while we wait for the final tap.
const bayLook=parkedLook.clone().add(V(.13,0,0));
const parkedEye=V(-8.15+bayOffset/2,3.97,-10.31);
const aislePath=new T.CatmullRomCurve3([
 V(-18,2.55,-10),V(-16.74,2.55,-12.41),V(-14.57,2.53,-13.85),
 V(-12.45,2.48,-14.44),V(-10.39,2.52,-14.66),V(-8.32,2.94,-14.24),
 V(-6.61,3.68,-12.94),V(-5.53,4.22,-11.16),V(-5.38,4.55,-9.92),
 V(-5.89,4.54,-9.55),V(-6.57,4.39,-9.64),V(-7.22,4.19,-9.95),
 V(-7.68,4.04,-10.18),parkedEye
],false,'catmullrom');
function garageCamera(t,d,x,z){
 const approach=step(d,molinoExit,garageTurn);
 const b=.25*approach+.75*step(d,garageTurn+1,garageExit+2);
 const bearing=pi/2+b*1.12;
 const height=7.1-4.55*step(d,garageTurn-8,garageTurn+2);
 eye.position.set(x+cos(bearing)*10.4,height,z+sin(bearing)*10.4);
 look.set(x+.52*b,1.82+.46*b,z-(1-b)*1.1);
 if(t>23){
  const entry=step(t,23,23.8),follow=step(t,26,parkingStop);
  const camera=aislePath.getPoint(clamp((t-23)/6.5));
  eye.position.lerp(camera,entry);
  const target=bayLook.clone().lerp(parkedLook,step(t,parkingStop,globePullback));
  look.lerp(V(x,1.97,z).lerp(target,follow),entry)
 }
}

// Molino continues past the garage along x = -15.
const crossRoad=group(scene),westRow=group(crossRoad),molinoLights=group(crossRoad);
crossRoad.visible=false;
function sideStreet(){
 const row=group(westRow,-21,0,-16);
 row.rotation.y=pi/2;
 for(let i=-1;i<=3;i++){
  const h=new Batch();
  cottage(h,i*6.2,0,6.08,4.95+rand()*1.62,[0x90342c,0x25433b,0x303e58][(i+3)%3],false,(i+1)%5);
  h.done(row)
 }
 // Repeat the block beyond the entrance, sharing its geometry. Keep the
 // west frontage with the foreground hidden for the reverse landing shot.
 const west=row.clone(),east=row.clone();
 west.position.z-=5*6.2;
 east.position.set(-9,0,-51);
 east.rotation.y=-pi/2;
 westRow.add(west);crossRoad.add(east);
 const b=new Batch();
 b.box(snowWhite,-20,.04,-36.25,2.9,.21,67.5);
 b.box(snowWhite,-8.75,.04,-5.22,5.3,.21,5.07);
 b.box(snowWhite,-10.2,.04,-10,2.4,.21,4.6);
 b.box(snowWhite,-10.2,.04,-45.75,2.4,.21,48.5);
 const foreground=new Batch();
 for(let i=1;i<6;i++){
  lampPost(foreground,-19.1,1-6.24*i);
  conifer(foreground,-20,-2-6.24*i,3.5+rand()*2,i%2===0)
 }
 for(let [x,z,h] of [[-7,-5.8,5.6],[-9.93,-6.73,4.51],[-10.2,-3.86,3.7]])conifer(b,x,z,h);
 lampPost(b,-8.1,-3.18);
 const strings=new Batch();
 for(let j=0;j<7;j++){
  const z=-6.5-j*8.6;
  for(let k=0;k<=36;k++){
   const u=k/36,x=-20.5+11*u,y=7.78-1.22*sin(u*pi);
   strings.bulb(x,y,z,.065,k%4===0?0xff7152:0xffcf62,1.35);
   if(k)strings.rod(ink,[x-11/36,7.78-1.22*sin((u-1/36)*pi),z],[x,y,z],.021)
  }
 }
 strings.done(molinoLights);
 // White corner markings and a dashed centre line beyond the junction.
 for(let z=-1;z>-70;z-=3){
  if(z!==-4)b.box(0xd5e4e8,-15,.007,z,.11,.01,1.46)
 }
 for(let i=0;i<6;i++)b.box(0xb3bec6,-18+i*1.19,.007,-3.55,.64,.01,1.12);
 for(let i=0;i<6;i++){
  const z=-31.4-i*6.2;
  lampPost(b,-10.95,z);
  lampPost(foreground,-19.1,z-3);
  conifer(b,-9.95,z-3,3.6+rand()*1.6,i%2===0);
  conifer(foreground,-20,z-6,3.6+rand()*1.6,i%2===1)
 }
 foreground.done(westRow);
 b.done(crossRoad)
}
sideStreet();

const concrete=0x71828a,garageGreen=0x123f3b,parkingWhite=0xf7eac9;
function column(b,x,z,h){
 b.box(concrete,x,h/2,z,.74,h,.74);
 b.box(garageGreen,x,.91,z,.78,1.82,.78);
 for(let y of [.19,1.75,1.97])b.box(gilt,x,y,z,.81,.09,.81,-1);
 b.box(0x304144,x,h-.19,z,1.05,.38,1.05)
}
function garageExterior(){
 // The opening faces west. Local x runs along the building frontage.
 const face=group(district,-9.5,0,-17);
 face.rotation.y=-pi/2;
 const b=new Batch();
 for(let x of [-11.2,-4.73,4.73,8.54])column(b,x,0,10.5);
 for(let y of [5.94,10.4]){
  b.box(concrete,-1.3,y,-7.8,20.6,.49,16);
  b.box(0x394948,-1.3,y+.54,0,20.6,.96,.44);
  b.box(gilt,-1.3,y+.19,.26,20.6,.076,.06,-1);
  b.box(snowWhite,-1.3,y+1.04,0,20.8,.15,.6);
  for(let j=0;j<63;j++)b.bulb(-11.5+j*.33,y-.26,.21,.052,0xffb044,1.35)
 }
 for(let x of [-8.1,6.7]){
  b.box(garageGreen,x,1.1,0,x<0?5.8:3.31,2.2,.37);
  b.box(0xbabdb9,x,2.2,0,x<0?5.8:3.31,.14,.45);
  wreath(b,x,1.21,.27,.67)
 }
 for(let y of [5.45,9.89]){
  b.box(garageGreen,-1.3,y,-.02,20.62,.48,.48);
  for(let x of [-7.96,0,6.6])cascade(b,x,y+.23,.22,x===0?9.33:x<0?6.2:3.51)
 }
 // Clearance bar and two illuminated lane arrows under the upper deck.
 b.box(ink,0,4.92,.17,8.85,.27,.24);
 for(let j=-13;j<=13;j++)b.box(0xffbe47,j*.326,4.92,.3,.16,.261,.025,1.2,[0,0,-.45]);
 for(let x of [-2.1,2.1]){
  b.box(ink,x,4.47,.03,1.19,.86,.28);
  b.line(0x40ffae,[[x-.32,4.58,.2],[x,4.31,.2],[x+.32,4.58,.2]],.066,2.7);
  b.bulb(x,4.38,.22,.122,0x4fffb9,.5)
 }
 for(let x of [-4.73,4.73]){
  wreath(b,x,3.27,.42,.55);
  for(let i=0;i<11;i++)b.bulb(x,2.49+i*.28,.4,.046,0xffc765,1.4)
 }
 b.done(face);
 // Solid spandrels and lit strips make the upper parking level visible.
 const upper=new Batch();
 for(let x of [-5.6,0,5.7]){
  for(let z of [-28.15,-21.7,-12.3,-8.6]){
   upper.box(concrete,x,8.1,z,.61,4.02,.61);
   upper.box(0xffedc5,x,10.09,z+1.24,2.7,.07,.2,2.4)
  }
 }
 upper.box(0x425158,6.1,8.2,-18.2,.5,4.3,20.6);
 upper.done(district)
}
garageExterior();

function garageInterior(){
 const b=new Batch();
 // End wall and open bays looking out over the snowy village.
 b.box(0x34484b,6.18,2.95,-18.3,.52,5.9,20.6);
 b.box(garageGreen,5.9,1.13,-18.3,.07,2.26,20.6);
 b.box(gilt,5.84,2.26,-18.3,.09,.102,20.6,-1);
 b.box(0x4e5d64,-1.54,.48,-28.4,15.9,.95,.38);
 b.box(0x28373b,-1.54,5.37,-28.4,16,.84,.55);
 for(let x of [-7.54,-3.64,3.84,5.69]){
  column(b,x,-28.09,5.86);
  if(x!==5.69)wreath(b,x,3.1,-27.69,.48)
 }
 for(let y of [1,1.37,1.68])b.rod(0xb7b5a1,[-9.5,y,-28.15],[6.15,y,-28.15],.044,-1);
 for(let j=0;j<3;j++){
  const x=-5.6+j*5;
  cascade(b,x,5.16,-28.05,5.05);
  bow(b,x,5.1,-27.92,.31)
 }
 // Suspended lighting, concrete ribs and pipes over the drive aisle.
 for(let z of [-25.9,-21.3,-16.8,-12.4]){
  b.box(0x39494d,-1.6,5.51,z,15.9,.44,.58);
  for(let x of [-7,-2,3]){
   b.box(0x152325,x,5.26,z,2.72,.14,.43);
   b.box(0xffe4ae,x,5.164,z,2.61,.068,.34,2.48);
   b.bulb(x,5.11,z,.115,0xffdd96,.54)
  }
 }
 for(let x of [-4.58,.54,.77])b.rod(0x9c3227,[x,5.14,-28.45],[x,5.14,-12.41],.069,-1);
 for(let x of [-6.8,-3.4,0,3.4]){
  b.box(parkingWhite,x,.012,-25.19,.111,.018,6.31);
  b.box(parkingWhite,x,.013,-22.04,.49,.019,.11)
 }
 // The marked shoulder leaves no space for a fourth car on the right.
 for(let j=0;j<7;j++)b.box(0xe3aa42,4.6,.012,-22.69-j*.84,2.41,.017,.14,0,[0,.44,0]);
 for(let x of [-5.1,-1.7,1.7]){
  b.box(0xd7a242,x,.095,-27.14,1.86,.19,.26);
  for(let s of [-1,1])b.box(ink,x+s*.56,.098,-27.14,.28,.201,.27)
 }
 for(let z of [-20.6,-17,-13.4]){
  column(b,5.68,z,5.86);
  b.box(ink,5.26,3.54,z,.17,.32,1.72);
  b.box(0xffde91,5.14,3.52,z,.12,.18,1.51,2.25);
  b.bulb(5.04,3.51,z,.17)
 }
 // Facing the approaching camera, the chevrons point toward the open bay.
 const wall=group(district,5.82,0,-17);
 wall.rotation.y=-pi/2;
 const trim=new Batch();
 for(let x of [-1.8,1.8]){
  cascade(trim,x,4.16,0,3.46);
  wreath(trim,x,3.02,.1,.52);
  for(let j=-1;j<=1;j++){
   let mid=x+j*.72;
   trim.line(parkingWhite,[[mid+.19,1.62,.1],[mid-.17,1.24,.1],[mid+.19,.86,.1]],.095)
  }
 }
 trim.done(wall);
 for(let x of [-11.3,-5.7]){
  b.box(parkingWhite,x,.011,-17,1.86,.012,.27);
  for(let s of [-1,1])b.box(parkingWhite,x+.58,.012,-17+s*.34,1,.014,.245,0,[0,s*.78,0])
 }
 b.done(district);
 // Keep the garage backdrop behind the east-side cottages, clear of Molino.
 for(let j=0;j<=2;j++){
  const house=new Batch();
  cottage(house,j*6.24,-37.1,6,5+rand()*2,j%2?0x1c5347:0x87382f,false,j+1);
  conifer(house,j*6.24+2.87,-33.74,4.52+rand()*2.3);
  house.done(district)
 }
}
garageInterior();

function parkedWagon(){
 const b=new Batch(),paint=0x386877,glass=0x112134;
 function panel(color,y,w,h,d,r,z=0){
  b.put(new RoundedBoxGeometry(w,h,d,2,r),color,0,y,z,1,1,1,null,-1)
 }
 panel(paint,.69,1.94,.86,4.58,.21);
 panel(paint,1.27,1.78,.96,3.24,.24,.48);
 panel(glass,1.34,1.8,.59,3.25,.144,.48);
 panel(ink,.32,1.94,.226,4.64,.089);
 panel(0xb0b5b6,.27,1.14,.143,4.66,.049);
 b.box(0xeee2bf,0,.68,2.313,.53,.155,.04);
 for(let s of [-1,1]){
  b.box(red,s*.67,.89,2.275,.45,.186,.08,-1);
  b.box(paint,s*.895,1.34,.29,.045,.66,.114);
  b.box(ink,s*.64,1.77,.48,.084,.083,2.41);
  for(let z of [-1.4,1.39]){
   b.cyl(ink,s*.89,.355,z,.36,.23,.36,0,16,[0,0,pi/2]);
   b.cyl(0x818790,s*1.01,.355,z,.224,.022,.224,-1,12,[0,0,pi/2])
  }
 }
 const wagon=b.done(district);
 wagon.position.set(-5.1,0,-25);
 for(let z of [-24,-17,-11]){
  const upper=wagon.clone();upper.position.set(-6.6,6.2,z);upper.rotation.y=-pi/2;district.add(upper)
 }
}
parkedWagon();

// Full-size parked sleigh. The forward scrolls and curled runners face the aisle.
function makeParkedSleigh(){
 parkedSleigh.rotation.y=pi/2+.14;
 const b=new Batch(),ruby=0xb80f25,brass=0xffb747,velvet=0x670c1e,cream=0xffedc9;
 const rim=[[-1.69,1.27],[-1.52,1.17],[-1.32,1.02],[-1.02,.93],[-.65,.9],[-.32,.94],[.1,1.11],[.42,1.35],[.75,1.54],[1.15,1.63],[1.55,1.67],[1.78,1.79]];
 const shape=new T.Shape();
 shape.moveTo(...rim[0]);
 for(let p of rim.slice(1))shape.lineTo(...p);
 shape.lineTo(1.56,.71);shape.quadraticCurveTo(1.46,.44,1.13,.44);
 shape.lineTo(-1.07,.44);shape.quadraticCurveTo(-1.55,.45,-1.69,1.27);
 const sideWall=new T.ExtrudeGeometry(shape,{depth:.068,bevelThickness:.022,bevelSize:.026,bevelSegments:2});
 b.box(velvet,0,.52,0,2.64,.21,1.47);
 b.box(ruby,-1.475,.86,0,.146,.817,1.48,enamel,[0,0,.367]);
 b.box(ruby,1.56,1.109,0,.195,1.25,1.51,enamel,[0,0,-.202]);
 // Padded bench, tufting and piping under the fur roll.
 b.put(new RoundedBoxGeometry(1.13,.38,1.42,2,.112),velvet,-.31,.774,0,1,1,1,null,velour);
 b.put(new RoundedBoxGeometry(.242,.944,1.426,2,.079),velvet,.169,1.136,0,1,1,1,[0,0,-.174],velour);
 for(let j=0;j<2;j++)for(let k=-2;k<=2;k++){
  const y=1.115+.251*j,z=.251*k;
  b.round(0x891328,.045+.044*j,y,z,.081,.158,.156,velour);
  b.egg(brass,-.034+.044*j,y,z,.021,.031,.031,metal)
 }
 for(let i=-7;i<=7;i++)b.round(cream,.251,1.582,i*.101,.097,.092,.084,velour);
 b.rod(cream,[.266,1.591,-.742],[.266,1.591,.742],.093);
 for(let s of [-1,1]){
  const z=s*.75;
  b.put(sideWall,ruby,0,0,z-.034,1,1,1,null,enamel);
  const face=.818*s;
  b.sweep(brass,rim.map(([x,y])=>[x,y,z]),.061,metal,12,44);
  b.sweep(brass,[[-1.53,.82,face],[-1.295,.561,face],[-.88,.512,face],[1.18,.512,face],[1.44,.648,face]],.028,metal);
  // Scrollwork follows the change in height from the footwell to the back.
  for(const side of [-1,1]){
   const dx=side===1?.512:.855;
   const filigree=[[.08,.12],[.38,.16],[.78,.015],[1,.073],[1.06,.19],[.939,.246],[.857,.156]];
   const pts=filigree.map(([a,h])=>[.85+side*a*dx,.827+h+side*a*.187,face]);
   b.sweep(brass,pts,.019,metal,6,21,.01);
   b.egg(brass,...pts.at(-1),.034,.034,.034,metal)
  }
  for(let j=0;j<3;j++){
   const x=-.397-j*.378;
   b.put(balls,brass,x,.673,face,.064,.087,.026,null,metal)
  }
  for(let x of [-1.04,1.03])b.rod(brass,[x,.075,z*.87],[x*.84,.54,z*.87],.078,-1);
  const runner=[[1.87,.07,z*.87],[-1.54,.07,z*.87]];
  for(let i=0;i<=40;i++){
   const a=i*.139,r=.473-.052*a;
   runner.push([-1.54-r*sin(a),.543-r*cos(a),z*.87])
  }
  b.sweep(brass,runner,.066,metal,12,74);
  b.egg(brass,...runner[runner.length-1],.115,.115,.115,-1);
  for(let i=0;i<rim.length;i++){
   const [x,y]=rim[i];b.bulb(x,y-.076,z*1.12,.043,0xffbf55,1.32)
  }
  b.tor(brass,.89,1.055,face,.26,.015,metal);
  b.egg(0x156356,.89,1.055,face,.101,.101,.045,enamel);
  for(let k=0;k<8;k++){
   let a=k*pi/4;
   b.rod(brass,[.89+.061*cos(a),1.055+.061*sin(a),face],[.89+.327*cos(a),1.055+.327*sin(a),face],.042,metal,6,.006)
  }
 }
 b.rod(brass,[-1.66,1.272,-.81],[-1.66,1.272,.81],.055,-1);
 b.rod(brass,[1.76,1.78,-.84],[1.76,1.78,.84],.055,-1);
 const frontTrim=group(parkedSleigh,-1.66,.937,0);
 frontTrim.rotation.y=-pi/2;
 const greenery=new Batch();
 wreath(greenery,0,0,0,.294);
 for(const side of [-1,1]){
  const x=side*.693;
  greenery.box(brass,x,-.012,-.097,.048,.659,.042,metal,[.367,0,0]);
  greenery.cyl(0x3a1313,x,.169,.037,.094,.301,.096,metal,8);
  greenery.cyl(0xffbf59,x,.173,.043,.099,.211,.092,2.58,8);
  greenery.cyl(brass,x,.329,.052,.041,.104,.138,metal,8);
  greenery.egg(brass,x,.397,.052,.039,.061,.039,metal);
  greenery.bulb(x,.181,.153,.13,0xffb74d,1.18)
 }
 greenery.done(frontTrim);
 // Oversized sack, Santa's cap on the seat and ribboned parcels.
 const folds=[[2.481,.327,.172],[2.419,.297,.145],[2.22,.142,.08],[2.11,.324,.121],
  [1.877,.507,.049],[1.538,.606,.034],[1.256,.487,.01],[1.07,.134,0]];
 b.loft(0x89152a,folds.map(([y,r,pucker])=>Array.from({length:56},(_,i)=>{
  const a=i*tau/56,rad=r*(1+pucker*cos(a*11));
  return [1.083+rad*cos(a)+(y-1.5)*.074,y+.11*pucker*sin(7*a),.152+rad*sin(a)]
 })),velour);
 b.round(0x4b0d1d,1.152,2.423,.152,.326,.054,.326,velour);
 for(let i=0;i<2;i++)b.tor(brass,1.139,2.186+.052*i,.152,.19,.032,metal,[pi/2,0,0]);
 bow(b,1.139,2.228,.321,.159);
 for(let [x,y,z,w,col] of [[.78,1.788,-.43,.535,0x11684b],[1.298,1.934,-.39,.426,0xc24a23],[.68,2.234,-.35,.349,0xe99e35]]){
  present(b,x,y,z,w,col,cream)
 }
 b.done(parkedSleigh);
 const cap=new Batch();
 cap.round(cream,-.415,1.052,-.184,.329,.107,.32,velour);
 for(let i=0;i<20;i++){
  const a=i*tau/20;
  cap.egg(cream,-.415+.281*cos(a),1.051,-.184+.271*sin(a),.063,.087,.068,velour)
 }
 cap.sweep(0xdc1228,[[-.415,1.076,-.184],[-.328,1.319,-.184],[-.208,1.43,-.246],[-.074,1.291,-.45]],.273,velour,18,14,.03);
 cap.round(cream,-.074,1.291,-.45,.118,.118,.118,velour);
 parkedSleigh.userData.cap=cap.done(parkedSleigh)
}
makeParkedSleigh();
