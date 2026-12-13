// Miniatures on the outer stretch of sidewalk. Local +X is forward.
const villagers=group(outside);
villagers.visible=false;
function walker(coat,scarf,cap,skin,size=1,style='beanie',parent=villagers){
 const root=group(parent),hips=group(root),torso=group(hips);
 root.scale.setScalar(size);
 const boots=0x301c21,pants=0x1c2a40,cream=0xffefd4;
 const b=new Batch();
 if(style==='santa')santaCoat(b,torso);
 else{
  b.cyl(coat,0,.27,0,.183,.63,.245,0,10);
  b.egg(coat,0,.55,0,.19,.128,.22);
  for(let y of [.14,.29,.44])b.egg(gilt,.227-.1*y,y,0,.023,.023,.023,-1);
  b.egg(boots,-.052,.783,0,.18,.193,.195);
  b.egg(skin,.046,.79,0,.166,.19,.175);
  for(let s of [-1,1]){
   b.egg(ink,.193,.815,s*.067,.022,.026,.018);
   b.egg(0xe28665,.171,.757,s*.098,.023,.028,.031);
  }
  b.egg(skin,.211,.778,0,.041,.038,.034);
  b.cyl(scarf,0,.626,0,.221,.127,.215);
  b.box(scarf,.188,.474,.09,.073,.32,.098,0,[0,0,-.13]);
  b.box(cream,.204,.36,.09,.076,.03,.101);
  if(style==='earmuffs'){
   b.egg(boots,-.035,.927,0,.213,.132,.2);
   b.tor(cap,-.035,.85,0,.219,.028,0,[0,pi/2,0]);
   for(let s of [-1,1])b.egg(cap,0,.817,s*.198,.107,.117,.052);
  }else{
   b.egg(cap,-.018,.931,0,.219,.188,.213);
   b.cyl(cap,0,.91,0,.231,.091);
   b.cyl(cream,0,.93,0,.234,.022);
   b.egg(cream,-.068,1.116,0,.081)
  }
  if(style==='gift'){
   b.box(red,.404,.416,0,.344,.341,.374);
   b.box(gilt,.404,.416,0,.36,.351,.071,-1);
   b.box(gilt,.404,.416,0,.071,.351,.39,-1);
   bow(b,.404,.603,0,.09)
  }
 }
 b.done(torso);
 const limbs=[];
 for(let side of [-1,1]){
  const santa=style==='santa';
  const leg=group(hips,0,0,(santa?.145:.108)*side),arm=group(torso,0,.528,(santa?.315:.218)*side);
  let l=new Batch();
  l.rod(santa?coat:pants,[0,0,0],[0,-.38,0],.105,0,8,.09);
  l.egg(santa?coat:pants,0,-.38,0,.094);
  l.done(leg);
  const knee=group(leg,0,-.38);
  let shin=new Batch();
  shin.cyl(santa?coat:pants,0,-.126,0,.09,.252,.078);
  shin.cyl(boots,0,-.261,0,.104,.224,.098);
  shin.egg(boots,.063,-.351,0,.17,.084,.107);
  shin.done(knee);
  let a=new Batch();
  a.egg(coat,0,0,0,.103);
  a.rod(coat,[0,0,0],[.045,-.435,0],.105,0,8,.081);
  a.cyl(scarf,.045,-.424,0,.09,.066);
  a.egg(cap,.065,-.512,0,.088,.115,.083);
  if(santa)a.cyl(cream,.036,-.395,0,.115,.12);
  a.done(arm);
  limbs.push({leg,knee,arm,side})
 }
 let shade=new Batch();
 shade.egg(0x8296b2,0,.001,0,.36,.008,.233);
 const shadow=shade.done(root);
 return {root,hips,torso,limbs,shadow,style}
}
function stroll(person,x,z,phase,dir=1,stride=1){
 const {root,hips,torso,limbs}=person;
 root.position.set(x,.161,z);
 root.rotation.y=dir>0?-.18:pi+.16;
 const swing=.29*stride*sin(phase);
 hips.position.y=.815*cos(swing);
 torso.rotation.z=-.045+.019*cos(phase*2);
 for(let {leg,knee,arm,side} of limbs){
  const lift=max(0,side*cos(phase))*stride;
  leg.rotation.z=side*swing+.37*lift;
  knee.rotation.z=-.74*lift;
  arm.rotation.z=person.style==='gift'?1.16:-side*swing;
  arm.rotation.x=-side*.13
 }
}
const strollers=[
 // Position at the middle of each walk, time, direction, clothing.
 [26.8,-2.6,2,-1,walker(0x14655d,0xffb52e,0xa52334,0xf3bd96,1.02)],
 [17.5,-2.35,4.9,1,walker(0xdb672d,0x362d56,0xe9ce8e,0xb87852,.94,'earmuffs')],
 [14.6,-2.51,5.6,-1,walker(0x1a5554,0xffad2a,0xa8192d,0xffc892,1.04,'gift')],
 [11.9,-2.35,6.4,-1,walker(0x9d1236,0xb8e1df,0x137478,0xebae81,.93,'earmuffs')],
 [8.3,-2.47,7.6,-1,walker(0x36507c,0xf24134,0xf4b537,0x9c5832,1.02)]
];
const skater=walker(0xd22032,0xffe9bc,0xb71a2f,0xffbd8f);
const partner=walker(0x126876,0xffac21,0x17334e,0xbd7752,1.04);
const ice=new Batch();
ice.egg(0x88cce6,21.91,.162,-2.58,.87,.012,.4,-1);
for(let i=0;i<3;i++)ice.egg(0xd2f8ff,21.65+i*.23,.175,-2.77+i*.16,.23,.005,.019);
ice.done(villagers);
const powder=new Batch();
for(let i=0;i<18;i++){
 const angle=i*2.4;
 powder.put(balls,snowWhite,cos(angle)*.74,.36+i%4*.13,sin(angle)*.54,.04,.05,.04)
}
const spray=powder.done(villagers);
spray.position.set(21.89,.19,-2.61);
function slip(t){
 // A planted boot shoots out, then the hips drop and the arms brace.
 const skid=step(t,2.12,2.62),drop=clamp((t-2.32)/.45)**2;
 const sit=step(t,2.79,3.2),reach=step(t,2.42,3.13);
 const rise=step(t,3.49,4.46),bend=reach*(1-rise);
 const impact=clamp((t-2.77)/.51),bounce=max(0,sin(impact*tau))*(1-impact);
 const {torso,hips,limbs,shadow}=skater;
 stroll(skater,21.46+.72*(min(t,2.12)-2.12)+.43*skid,-2.55,5.9*(t-2.12)+1.3,1,1-skid);
 hips.position.y=mix(hips.position.y,.164,drop*(1-rise))+.093*bounce;
 torso.rotation.z+=(.39*skid+.61*drop-.75*sit)*(1-rise)-.38*sin(pi*rise);
 shadow.scale.x=1+.94*drop*(1-rise);
 for(let {leg,knee,arm,side} of limbs){
  leg.rotation.z+=(skid*(side>0?1.74:.57)+drop*(side>0?.39:1.04)-sit*(side>0?.68:.17))*(1-rise);
  knee.rotation.z-=1.25*sin(pi*rise);
  leg.rotation.z+=.55*sin(pi*rise);
  arm.rotation.x-=side*skid*(1-sit)*1.06;
  arm.rotation.z+=(skid*(side>0?1.97:1.47)-drop*1.33-sit*(side>0?1.61:.49))*(1-rise)
 }
 stroll(partner,20.47+.72*(min(t,2.35)-2.12)+.33*reach,-2.26,6.1*(t-2.12),1,1-reach);
 partner.torso.rotation.z-=.82*bend;
 partner.hips.position.y-=.18*bend;
 for(let {arm,side,leg,knee} of partner.limbs){
  arm.rotation.z+=bend*(side<0?1.6:1.19);
  leg.rotation.z+=bend*(.6+side*.3);
  knee.rotation.z-=1.2*bend
 }
 spray.visible=impact>0&&impact<1;
 spray.scale.set(impact,4*impact*(1-impact),impact)
}
function animateVillage(t){
 villagers.visible=t>0&&t<29;
 if(!villagers.visible)return;
 for(let [x,z,when,dir,p] of strollers){
  const dt=max(-1.9,min(1.9,t-when));
  stroll(p,x+dir*.78*dt,z,dt*5.6+when,dir,1-step(abs(dt),1.62,1.9))
 }
 slip(t)
}

// A miniature sleigh behind the roofline. Local -X points along the team.
const sleigh=group(outside);
sleigh.visible=false;
sleigh.scale.setScalar(.36);
{
 const b=new Batch(),fur=0xfff0d7,coat=0xe02927;
 b.egg(red,1.83,-.27,0,1.09,.34,.52);
 b.box(red,1.83,-.22,0,1.97,.32,.86);
 b.box(red,2.83,.01,0,.16,.8,1,0,[0,0,-.34]);
 for(let side of [-1,1]){
  const z=side*.46;
  b.line(gilt,[[.62,-.47,z],[.48,-.52,z],[.46,-.68,z],[.65,-.82,z],[3,-.82,z]],.056,-1);
  for(let x of [1.1,2.55])b.rod(gilt,[x,-.82,z],[x+.14,-.41,z],.064,-1);
  const rail=[[.61,.12,z],[.87,-.06,z],[1.24,-.13,z],[2.12,-.02,z],[2.6,.19,z],[2.95,.43,z]];
  b.line(red,rail.map(([x,y,z])=>[x,y-.14,z]),.155);
  b.line(gilt,rail,.058,-1)
 }
 // Sack, fur-trimmed coat, beard and bent cap.
 b.egg(0x9f572c,2.44,.16,0,.435,.49,.43);
 b.cyl(0x925329,2.52,.68,0,.22,.22,.075);
 b.egg(coat,1.73,.24,0,.53,.53,.46);
 b.egg(0xffbd8a,1.56,.75,0,.319,.33,.32);
 b.egg(fur,1.39,.58,0,.274,.3,.327);
 b.egg(0xffb98a,1.224,.785,0,.106);
 b.rod(coat,[1.56,.96,0],[1.78,1.29,0],.357,0,10,.13);
 b.rod(coat,[1.74,1.26,0],[2.08,1.1,0],.145,0,8,.039);
 b.egg(fur,2.08,1.1,0,.117);
 b.egg(fur,1.57,.975,0,.389,.101,.37);
 for(let s of [-1,1]){
  b.rod(coat,[1.65,.39,s*.33],[1.1,.27,s*.34],.16);
  b.egg(fur,1.12,.27,s*.34,.086,.17,.17);
  b.egg(ink,1,.29,s*.34,.143);
  b.line(0xbc8845,[[1,.29,s*.34],[.36,.13,s*.22],[-.97,.25,s*.16],[-1.86,.02,s*.16],[-2.84,.36,s*.16]],.029)
 }
 b.done(sleigh)
}
function reindeer(x,y,lead,parent){
 const deer=group(parent,x,y),b=new Batch(),hide=0xaf683b,antler=0xd5a26a;
 b.egg(hide,0,0,0,.548,.242,.208);
 b.rod(hide,[-.31,0,0],[-.527,.447,0],.205,0,8,.122);
 b.egg(hide,-.593,.436,0,.25,.164,.14);
 b.egg(lead?0xe33424:ink,-.822,.406,0,.079,.075,.085,lead?1.7:0);
 b.rod(0xffdeb4,[.43,.078,0],[.635,.216,0],.098,0,6,.015);
 b.rod(red,[-.43,.174,0],[-.48,.268,0],.19);
 const legs=[];
 for(let s of [-1,1]){
  const z=s*.135;
  b.line(antler,[[-.54,.52,z],[-.37,.735,z*1.5],[-.26,.956,z*1.8]],.046);
  b.rod(antler,[-.41,.702,z*1.45],[-.509,.947,z*1.7],.042);
  b.rod(antler,[-.33,.832,z*1.63],[-.137,.865,z*1.78],.039);
  for(let end of [-1,1]){
   const l=new Batch();
   l.line(hide,[[0,0,0],[end*.13,-.283,0],[end*.43,-.45,0]],.064);
   l.egg(ink,end*.43,-.45,0,.079);
   const leg=l.done(deer);
   leg.position.set(end*.314,-.084,z);
   legs.push({leg,s,end})
  }
 }
 b.done(deer);
 return {deer,legs}
}
// Santa's close-up flight and landing show both partners in each pair.
function hitchTeam(parent,near,spacing,width,stagger){
 const team=[];
 for(const side of [-1,1]){
  let previous=null;
  for(const front of [false,true]){
   const x=-near-(front?spacing:0)+side*stagger;
   const animal=reindeer(x,0,front&&side===1,parent);
   animal.deer.position.z=side*width;
   const b=new Batch();
   b.cyl(0xdda040,0,.5,0,.018,1,.018,-1,6);
   const line=b.done(parent);
   // One brass crossbar per pair, pinned to the inner sides of the collars.
   let crossbar=null;
   if(side===1){
    const bar=new Batch();
    bar.cyl(gilt,0,.5,0,.036,1,.036,-1,12);
    for(const y of [.08,.92]){
     bar.cyl(red,0,y,0,.045,.096,.045,0,12);
     for(const edge of [-.048,.048])bar.cyl(gilt,0,y+edge,0,.05,.014,.05,-1,12)
    }
    crossbar={mesh:bar.done(parent),partner:team.find(other=>other.front===front).deer}
   }
   team.push({...animal,front,side,previous,line,crossbar});
   previous=animal.deer
  }
 }
 return team
}
// Each trace runs from the hand or preceding harness to the moving collar.
const upAxis=V(0,1,0);
function fitHarnessLink(link,start,end){
 const dir=end.sub(start);
 link.position.copy(start);
 link.scale.y=dir.length();
 link.quaternion.setFromUnitVectors(upAxis,dir.normalize())
}
function tightenTraces(team,handX,handY,handWidth){
 const collar=(animal,z)=>V(-.42,.21,z).applyQuaternion(animal.quaternion).add(animal.position);
 for(const {deer,side,previous,line,crossbar} of team){
  const start=previous?collar(previous,side*.19):V(handX,handY,side*handWidth);
  fitHarnessLink(line,start,collar(deer,side*.19));
  if(crossbar)fitHarnessLink(crossbar.mesh,collar(crossbar.partner,.16),collar(deer,-.16))
 }
}
// In the distant side view, one silhouette represents each pair.
const team=[reindeer(-2.36,.12,true,sleigh),reindeer(-.55,0,false,sleigh)];
function sleighPass(t){
 sleigh.visible=t>=5.05&&t<sleighExit;
 if(!sleigh.visible)return;
 // Follow the tangent of a shallow arc behind the village treetops.
 const d=t-7.45;
 sleigh.position.set(17.9-8.45*d-.52*d*d,14.35-.25*d-.55*d*d,-12.68-4.45*d+.8*d*d);
 const vx=-8.45-1.04*d,vy=-.25-1.1*d,vz=-4.45+1.6*d;
 sleigh.rotation.set(.18*sin(2*d),Math.atan2(vz,-vx),Math.atan2(-vy,Math.hypot(vx,vz)),'YZX');
 for(let i=0;i<team.length;i++){
  const {deer,legs}=team[i],phase=t*7.8-i*1.1;
  deer.position.y=.12*(1-i)+.085*sin(phase);
  deer.rotation.z=.09*cos(phase);
  for(let {leg,s,end} of legs)leg.rotation.z=end*(.31*sin(phase+s*.64)+.14*s)
 }
}
