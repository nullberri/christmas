// Miniatures on the outer stretch of sidewalk. Local +X is forward.
const villagers=group(outside);
villagers.visible=false;
function santaBoot(knee,side){
 const b=new Batch(),leather=0x381a18,sole=0x180f12;
 // The ankle pivots independently of the shin. Rounded toe, stacked
 // sole and a narrow welt on the outside of each boot.
 const ring=(y,back,toe,width)=>Array.from({length:24},(_,i)=>{
  const a=i*tau/24;
  return [mix(back,toe,.5+.5*cos(a)),y,width*sin(a)*(1+.084*cos(a))]
 });
 const profile=(color,rows,finish)=>b.loft(color,rows.map(row=>ring(...row)),finish);
 profile(leather,[[.092,-.092,.094,.091],[.031,-.099,.105,.1],
  [-.006,-.107,.161,.103],[-.032,-.11,.219,.107],
  [-.059,-.111,.235,.112],[-.086,-.108,.232,.109]],polishedLeather);
 profile(sole,[[-.076,-.111,.236,.112],[-.087,-.118,.245,.118],
  [-.113,-.118,.245,.118],[-.123,-.112,.239,.112],[-.124,0,.001,.001]],0);
 profile(0x87543a,[[-.078,-.115,.239,.114],[-.085,-.118,.246,.119]],timber);
 b.cyl(0x221518,0,.029,0,.105,.063,.109,polishedLeather,20);
 const z=side*.108;
 b.box(gilt,.014,.029,z,.102,.074,.022,metal);
 b.box(leather,.014,.029,z*1.115,.07,.045,.011);
 b.box(gilt,.037,.029,z*1.18,.053,.011,.009,metal);
 return b.done(knee)
}
function walker(coat,scarf,cap,skin,size=1,style='beanie',parent=villagers){
 const santa=style==='santa',hair=[0x3a211d,0x8f5130,0x291d20,0x56261a][cap%4];
 const piping=style==='beret'||style==='earmuffs';
 const root=group(parent),hips=group(root),torso=group(hips);
 root.scale.setScalar(size);
 const boots=0x301c21,pants=0x1c2a40,cream=0xffefd4;
 const b=new Batch();
 if(santa){
  santaCoat(b,torso);
  santaSatchel(torso)
 }
 else{
  // Give the figures different coat lengths, hair and accessories.
  const hem=piping?-.12:-.055;
  b.cyl(coat,0,(.56+hem)*.5,0,.181,.56-hem,piping?.285:.232,velour,16);
  b.egg(coat,0,.535,0,.198,.129,.216,velour);
  if(piping)b.cyl(scarf,0,hem+.046,0,.283,.027,.283,velour);
  if(style==='flap'){
   for(let i=0;i<4;i++)b.cyl(coat,0,.055+.128*i,0,.232-.01*i,.107,.241-.01*i,velour)
  }
  for(let y of [.116,.247,.378])for(const z of piping?[-.066,.066]:[0]){
   b.egg(gilt,(piping?.251:.236)-y*.1,y,z,.022,.022,.022,metal)
  }
  b.egg(hair,-.052,.783,0,.184,.193,.195);
  b.egg(skin,.046,.79,0,.166,.19,.175);
  for(let s of [-1,1]){
   b.egg(ink,.194,.815,s*.067,.022,.027,.018);
   b.egg(cream,.211,.826,s*.069,.007);
   b.egg(0xe28665,.171,.757,s*.098,.023,.028,.031);
   if(piping)b.egg(hair,-.084,.726,s*.113,.133,.18,.083)
  }
  b.egg(skin,.211,.778,0,.039,.036,.034);
  b.line(0x7a3228,[[.201,.749,-.046],[.204,.736,0],[.201,.749,.046]],.0075);
  b.cyl(scarf,0,.624,0,.221,.136,.226,velour,18);
  b.cyl(scarf,0,.666,0,.232,.057,.232,velour,18,[0,0,-.073]);
  b.box(scarf,.206,.474,.09,.073,.315,.101,velour,[0,0,-.128]);
  for(let y of [.354,.398])b.box(cream,.224,y,.09,.076,.018,.104);
  for(let i=0;i<4;i++)b.box(scarf,.226,.296,.049+i*.026,.059,.051,.013,velour);
  if(style==='earmuffs'){
   b.egg(hair,-.035,.927,0,.213,.132,.2);
   b.tor(cap,-.035,.85,0,.219,.028,velour,[0,pi/2,0],22);
   for(let s of [-1,1]){
    b.egg(cream,0,.817,s*.196,.112,.118,.042,velour);
    b.egg(cap,0,.817,s*.226,.101,.105,.044,velour)
   }
  }else if(style==='beret'){
   b.put(ball6,cap,-.069,.952,-.017,.271,.123,.266,[.2,0,.14],velour);
   b.cyl(cap,0,.904,0,.222,.048,.222,velour);
   b.egg(gilt,.179,.933,.147,.032,.032,.032,metal)
  }else if(style==='flap'){
   b.egg(cap,-.031,.94,0,.222,.175,.222,velour);
   b.egg(cream,.177,.956,0,.081,.079,.193,velour);
   for(const s of [-1,1])b.egg(cap,-.036,.836,.184*s,.122,.159,.062,velour)
  }else{
   b.egg(cap,-.018,.931,0,.219,.188,.213,velour);
   b.cyl(cap,0,.91,0,.231,.091,undefined,velour);
   b.cyl(cream,0,.93,0,.234,.022);
   b.egg(cream,-.068,1.116,0,.081,.081,.081,velour)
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
  const leg=group(hips,0,0,(santa?.145:.108)*side),arm=group(torso,0,.528,(santa?.315:.218)*side);
  let l=new Batch();
  l.rod(santa?coat:pants,[0,0,0],[0,-.38,0],.105,santa?velour:0,santa?16:8,.09);
  if(santa)l.round(coat,0,-.38,0,.092,.095,.092,velour);
  else l.egg(pants,0,-.38,0,.094);
  l.done(leg);
  const knee=group(leg,0,-.38);
  let shin=new Batch();
  shin.cyl(santa?coat:pants,0,-.126,0,.09,.252,.078,santa?velour:0);
  shin.cyl(boots,0,santa?-.23:-.261,0,.104,santa?.161:.224,.098,santa?polishedLeather:timber);
  shin.cyl(santa?0x301b19:boots,0,-.161,0,.113,.058,.112,santa?polishedLeather:timber);
  const boot=santa?santaBoot(knee,side):null;
  if(santa){
   boot.position.y=-.31;
   shin.cyl(0x9c6135,0,-.186,0,.114,.007,.113,timber,20)
  }else{
   shin.egg(boots,.063,-.351,0,.17,.084,.107,enamel);
   shin.egg(0x1c1419,.063,-.401,0,.174,.032,.109)
  }
  shin.done(knee);
  let a=new Batch();
  a.egg(coat,0,0,0,.103,.103,.103,santa?knit:velour);
  a.rod(coat,[0,0,0],[.045,-.435,0],.105,santa?knit:velour,12,.081);
  a.cyl(scarf,.045,-.424,0,.09,.066);
  a.egg(cap,.065,-.512,0,.088,.115,.083,velour);
  a.egg(cap,.13,-.492,-side*.046,.048,.066,.041,velour);
  if(santa){
   a.cyl(cream,.036,-.395,0,.115,.119,.115,fleece);
   for(let i=0;i<10;i++)a.egg(cream,.036+.092*cos(tau*i/10),-.393,.092*sin(tau*i/10),.034,.068,.034,fleece)
  }
  a.done(arm);
  limbs.push({leg,knee,arm,side,boot})
 }
 const shadow=footprint(root,.64,.46);
 return {root,hips,torso,limbs,shadow,style}
}
function stroll(person,x,z,phase,dir=1,stride=1){
 const {root,hips,torso,limbs}=person;
 root.position.set(x,.161,z);
 root.rotation.y=dir>0?-.18:pi+.16;
 const swing=.29*stride*sin(phase);
 hips.position.y=.815*cos(swing);
 torso.rotation.z=-.045+.019*cos(phase*2);
 if(person.style==='santa'){
  hips.position.y=(.38+.31)*cos(swing)+.125;
  torso.userData.bag.rotation.set(.064*stride*sin(phase-.47),0,.048*stride*cos(phase*2-.73))
 }
 for(let {leg,knee,arm,side,boot} of limbs){
  const lift=max(0,side*cos(phase))*stride;
  leg.rotation.z=side*swing+.37*lift;
  knee.rotation.z=-.74*lift;
  if(boot)boot.rotation.z=-leg.rotation.z-knee.rotation.z-.093*lift*lift;
  arm.rotation.z=person.style==='gift'?1.16:-side*swing;
  arm.rotation.x=-side*.13
 }
}
const strollers=[
 // Start and end x, sidewalk z, start and stop times, clothing.
 [28.282,25.318,-2.6,.1,3.9,walker(0x14655d,0xffb52e,0xa52334,0xf3bd96,1.02)],
 // Start on opposite sides of the tree at x=16.51, already walking apart.
 [17.35,19.15,-2.27,0,6.8,walker(0xdb672d,0x362d56,0xe9ce8e,0xb87852,.94,'earmuffs')],
 // Keep the gift carrier walking behind the red coat through the camera turn.
 [15.25,12.65,-2.53,0,9.5,walker(0x1a5554,0xffad2a,0xa8192d,0xffc892,1.04,'gift')],
 [12.85,10.65,-2.16,0,9.5,walker(0x9d1236,0xb8e1df,0x137478,0xebae81,.93,'beret')],
 [9.782,6.818,-2.47,5.7,9.5,walker(0x36507c,0xf24134,0xf4b537,0x9c5832,1.02,'flap')]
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
 for(const [from,to,z,start,stop,p] of strollers){
  const time=max(start,min(t,stop)),mid=(start+stop)/2;
  const x=mix(from,to,(time-start)/(stop-start));
  // Split speed changes between cadence and stride length to keep boots planted.
  const pace=Math.sqrt(abs(to-from)/(stop-start)/.78);
  const stride=pace*(start?step(t,start,start+.28):1)*(1-step(t,stop-.28,stop));
  stroll(p,x,z,(time-mid)*5.6*pace+mid,Math.sign(to-from),stride)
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
// The close team faces local -X. The fur, tines and leather are part of
// the same batch as the animal, with the four existing leg pivots.
function flightDeer(b,hide,lead){
 const chestnut=0x7d3821,cream=0xffe1b3,hoof=0x291d20;
 b.round(hide,.006,0,0,.551,.25,.222,fur);
 b.round(cream,-.042,-.118,0,.382,.158,.174,fur);
 b.round(hide,.282,.01,0,.271,.246,.226,fur);
 b.round(hide,-.362,.132,0,.213,.342,.202,fur,[0,0,.43]);
 b.round(cream,-.476,.131,0,.124,.236,.152,fur,[0,0,.474]);
 b.round(hide,-.568,.463,0,.218,.191,.173,fur);
 b.round(cream,-.733,.419,0,.156,.108,.123,fur);
 b.round(lead?0xef181a:hoof,-.854,.442,0,.079,.072,.093,lead?2.1:enamel);
 if(lead)b.bulb(-.898,.455,0,.087,0xff260d,1.28);
 // A tapered cream brush and dark stripe down the back.
 b.round(cream,.474,.008,0,.093,.163,.158,fur);
 b.round(chestnut,.512,.138,0,.082,.158,.084,fur,[0,0,-.86]);
 b.round(cream,.54,.131,0,.072,.134,.077,fur,[0,0,-.85]);
 b.round(chestnut,.094,.215,0,.333,.041,.075,fur);
 for(const s of [-1,1]){
  b.round(hoof,-.672,.508,s*.148,.036,.046,.027,enamel);
  b.egg(0xfff6d6,-.688,.526,s*.17,.009,.009,.009,1.86);
  b.round(hide,-.428,.526,s*.203,.086,.059,.144,fur,[-s*.51,0,0]);
  b.round(cream,-.415,.524,s*.217,.079,.037,.116,fur,[-s*.51,0,0]);
  for(let j=0;j<5;j++){
   const x=.084+j*.068,angle=.52+(j%2)*.282;
   const r=sqrt(1-((x-.282)/.29)**2);
   b.egg(0xeab583,x,.013+.244*r*cos(angle),s*.225*r*sin(angle),.026,.016,.018,fur)
  }
  const antler=lead?0xbb7943:0xa5673c;
  const main=[[-.551,.549,.084*s],[-.503,.69,.136*s],[-.436,.778,.246*s],[-.363,.912,.324*s],[-.29,1.048,.289*s]];
  b.sweep(antler,main,.052,timber,8,12,.014);
  b.sweep(antler,[main[1],[-.548,.761,.119*s],[-.573,.856,.152*s]],.038,timber,7,6,.009);
  b.sweep(antler,[main[2],[-.44,.891,.206*s],[-.402,.992,.199*s]],.034,timber,7,6,.009);
  b.sweep(antler,[main[3],[-.298,.931,.403*s],[-.235,.996,.44*s]],.033,timber,7,6,.008);
  for(const p of [main[4],[-.573,.856,.152*s],[-.402,.992,.199*s],[-.235,.996,.44*s]])b.egg(antler,...p,.012)
 }
}
function reindeer(x,y,lead,parent,close=false,coat=0xaf683b){
  const deer=group(parent,x,y),b=new Batch(),hide=coat,antler=0xd5a26a;
 if(close)flightDeer(b,hide,lead);
 else{
 b.egg(hide,0,0,0,.548,.242,.208);
 b.rod(hide,[-.31,0,0],[-.527,.447,0],.205,0,8,.122);
 b.egg(hide,-.593,.436,0,.25,.164,.14);
 b.egg(lead?0xe33424:ink,-.822,.406,0,.079,.075,.085,lead?1.7:0);
 b.rod(0xffdeb4,[.43,.078,0],[.635,.216,0],.098,0,6,.015);
 b.rod(red,[-.43,.174,0],[-.48,.268,0],.19);
 }
 const legs=[];
 for(let s of [-1,1]){
  const z=s*.135;
  if(!close){
  b.line(antler,[[-.54,.52,z],[-.37,.735,z*1.5],[-.26,.956,z*1.8]],.046);
  b.rod(antler,[-.41,.702,z*1.45],[-.509,.947,z*1.7],.042);
  b.rod(antler,[-.33,.832,z*1.63],[-.137,.865,z*1.78],.039);
  }
  for(let end of [-1,1]){
   const l=new Batch();
   if(close){
    const knee=[end*.14,-.287,0],ankle=[end*.374,-.415,0];
    l.round(hide,end*.039,-.058,0,.116,.177,.101,fur,[0,0,end*.36]);
    l.rod(hide,[end*.058,-.093,0],knee,.095,fur,9,.059);
    l.egg(hide,...knee,.069);
    l.rod(hide,knee,ankle,.064,fur,9,.043);
    l.rod(0xffdbac,[end*.302,-.381,0],ankle,.054,fur,9,.049);
    l.round(0x291d1a,end*.424,-.45,0,.083,.067,.064,enamel,[0,0,end*.44])
   }else{
   l.line(hide,[[0,0,0],[end*.13,-.283,0],[end*.43,-.45,0]],.064);
   l.egg(ink,end*.43,-.45,0,.079);
   }
   const leg=l.done(deer);
   if(close)furCoat(leg);
   leg.position.set(end*.314,-.084,z);
   legs.push({leg,s,end})
  }
 }
 const body=b.done(deer);
 if(close)furCoat(body);
 return {deer,legs}
}
// Santa's close-up flight and landing show both partners in each pair.
function hitchTeam(parent,near,spacing,width,stagger){
 const team=[];
 for(const side of [-1,1]){
  let previous=null;
  for(const front of [false,true]){
   const x=-near-(front?spacing:0)+side*stagger;
   const hide=side>0?(front?0xb36635:0x996039):(front?0x874530:0xbe794d);
   const animal=reindeer(x,0,front&&side===1,parent,true,hide);
   animal.deer.position.z=side*width;
   const b=new Batch();
   b.cyl(0x913c22,0,.5,0,.012,1,.012,timber,8);
   for(let y of [.064,.92])b.cyl(gilt,0,y,0,.017,.028,.017,metal,8);
   const line=b.done(parent);
   // One brass crossbar per pair, pinned to the inner sides of the collars.
   let crossbar=null;
   if(side===1){
    const bar=new Batch();
    bar.cyl(0x6d2419,0,.5,0,.031,1,.031,timber,12);
    for(const y of [.18,.46,.54,.82])bar.cyl(gilt,0,y,0,.036,.032,.036,metal,12);
    bar.egg(gilt,0,.5,0,.049,.054,.049,metal);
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
