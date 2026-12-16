const inside=group(scene),outside=group(scene),approach=group(outside),cornerHouse=group(approach),rearPines=group(approach);
const snowWhite=0xd5e9ff,gilt=0xe39a37,red=0x991126,ink=0x102323;
const goldWindow=0xffa23d;
function wreath(b,x,y,z,r){
 for(let i=0;i<26;i++){
  const a=i*tau/26,X=x+r*cos(a),Y=y+r*sin(a);
  b.put(balls,i%2?0x195338:0x103d26,X,Y,z,r*.247,r*.29,r*.249,[0,0,a-.42]);
  if(i%2===0)b.put(balls,0x297446,X+r*.088*cos(a),Y+r*.088*sin(a),z+r*.139,r*.142,r*.227,r*.129,[0,0,a+.73]);
  if(i%3===0)b.bulb(X,Y,z+r*.284,r*.144);
  if(i%5===0)b.put(balls,0xbc1624,X,Y,z+r*.246,r*.122,r*.115,r*.108,null,enamel)
 }
 bow(b,x,y+r,z+r*.29,.62*r)
}
function bow(b,x,y,z,r,color=0xb30c26){
 const loop=cached('ribbonLoop',()=>{
  const path=new T.Shape();
  path.moveTo(.08,0);path.bezierCurveTo(.86,.92,1.16,.76,1,.019);
  path.bezierCurveTo(.96,-.28,.37,.06,.11,-.077);
  return new T.ExtrudeGeometry(path,{depth:.168,curveSegments:5,bevelEnabled:false})
 });
 const tail=cached('ribbonTail',()=>{
  const path=new T.Shape();
  path.moveTo(0,0);path.lineTo(.22,.04);path.lineTo(.84,-1.29);
  path.lineTo(.51,-1.18);path.lineTo(.377,-1.45);path.lineTo(-.09,-.14);
  return new T.ExtrudeGeometry(path,{depth:.067,bevelEnabled:false})
 });
 for(let s of [-1,1]){
  b.put(loop,color,x,y,z,r*s,r,r,null,velour);
  b.put(tail,color,x,y,z-.115*r,r*s,r,r,null,velour);
  b.rod(0xf85942,[x+s*r*.095,y+r*.044,z+.173*r],[x+s*r*.85,y+r*.421,z+.173*r],r*.018,0,4,r*.034);
  b.rod(0x6e0c26,[x+s*r*.164,y,z+.171*r],[x+s*r*.835,y+r*.161,z+.171*r],r*.029,0,4,r*.056)
 }
 b.egg(0xd81933,x,y,z+.157*r,r*.244,r*.24,r*.23,enamel)
}
function present(b,x,y,z,w,color,tie=gilt){
 b.box(color,x,y,z,w,w,w,timber);
 b.box(color,x,y+.416*w,z,w*1.051,w*.188,w*1.051,enamel);
 b.box(tie,x,y,z,w*.163,w*1.037,w*1.065,metal);
 b.box(tie,x,y,z,w*1.065,w*1.037,w*.163,metal);
 bow(b,x,y+.552*w,z,w*.242)
}
function treeTop(b,x,y,z,r){
 const star=new T.Shape();
 for(let i=0;i<10;i++){
  const a=i*pi/5,len=i%2?.445:1;
  star[i?'lineTo':'moveTo'](len*sin(a),len*cos(a))
 }
 star.closePath();
 b.put(cached('treeStar',()=>new T.ExtrudeGeometry(star,{depth:.12,bevelThickness:.085,bevelSize:.046,bevelSegments:1})),
  0xffc353,x,y,z,r,r,r,null,2.12);
 b.bulb(x,y,z+r*.26,r*.95,0xffb642,2.35)
}
// Build the needles and snow over the same irregular branch profile.
// The edge hangs at the branch tips and rises between them. Fewer radial
// samples and no ornaments are needed on the distant forest.
function conifer(b,x,z,h,rich=true){
 const rng=variation(13.7*x+z*3.5+h);
 const width=h*(.186+rng()*.057),tiers=rich?7:5;
 const greens=[0x0c4936,0x09503e,0x144838,0x103f35];
 const green=greens[Math.floor(rng()*greens.length)];
 const baubles=[0xc2152c,0xffbd49,0xd62529,rich&&rng()>.5?0x13767c:0xfada8a];
 b.cyl(0x4b281b,x,.14+h*.149,z,h*.026,h*.307,h*.038,timber,9);
 b.spill(x,.166,z,width*1.57,width*1.47,-.74);
 b.spill(x,.166,z,width*.63,width*.64,-.66);
 const phase=tau*rng();
 for(let i=0;i<tiers;i++){
  const t=i/tiers,top=i===tiers-1;
  const rr=width*(1-.944*t)*(.96+.092*rng()),base=.14+h*(.116+.784*t);
  const tierH=h*(top?(.104+.784/tiers):1.97/tiers);
  const count=Math.round((rich?14:10)-7*t),segments=rich?4:3;
  const start=phase+i*2.26,tip=Array.from({length:count},()=>.86+.23*rng());
  const ring=(radius,lift,flute,droop)=>Array.from({length:count*segments},(_,j)=>{
   const a=start+tau*j/(segments*count),u=j/segments;
   const weight=.5+.5*cos(tau*u);
   const reach=tip[Math.round(u)%count];
   const distance=rr*radius*(1-flute+flute*weight*reach);
   const y=base+lift*tierH-droop*rr*weight*reach;
   return [x+cos(a)*distance,y,z+sin(a)*distance]
  });
  b.loft(i%2?green:0x09372b,[
   ring(.083,.94,0,0),ring(.73,.26,.16,.04),ring(1.054,.073,.285,.133),
   ring(.67,.053,.17,.067),ring(.019,.129,0,0)
  ]);
  const cover=rich?.92:.97;
  b.loft(i%2?snowWhite:0xe5f2ff,[
   ring(.002,1,0,0),ring(.34,.57,.11,.025),ring(.8,.272,.213,.074),
   ring(cover,.198,.238,.126),ring(cover*.947,.151,.23,.133),ring(.46,.21,.14,.09)
  ],powderSnow);
  if(!rich)continue;
  for(let j=0;j<count;j++){
   const a=start+tau*j/count;
   const dx=rr*cos(a),dz=rr*sin(a);
   const y=base+tierH*.073-.133*rr*tip[j];
   const edge=1.054*(.715+.285*tip[j]);
   const X=x+dx*edge,Z=z+dz*edge;
   b.bulb(X,y+.039,Z,h*(.008+.004*rng()),j%3?0xffd77d:0xff9135,1.58);
   if(j%2===0||top)continue;
   const size=h*(.013+.006*rng());
   const col=baubles[(j+i*3)%4];
   b.cyl(gilt,X,y-.23*size,Z,size*.35,size*.81,undefined,metal,5);
   b.egg(col,X,y-size*1.56,Z,size,size*(j%3?1:1.39),size,col===0xffbd49?metal:enamel)
  }
 }
 if(rich)treeTop(b,x,.14+h*1.048,z,h*.061)
}
function lampPost(b,x,z){
 let dark=0x112323;
 // A bright core under the lantern fades into a wide warm pool. The lower
 // layer reaches the road; the sidewalk slab hides it under the curb.
 b.spill(x,.164,z,1.6,1.4,.29);
 b.spill(x,.165,z,3.1,2.8,.12);
 b.spill(x,.012,z,3.4,3.1,.15);
 b.spill(x,.164,z,.46,.4,-.76);
 (b.heads??=[]).push(V(x+b.ox,3.2+b.oy,z+b.oz));
 b.cyl(dark,x,1.58,z,.049,2.88,.066);b.cyl(dark,x,.409,z,.099,.65,.154);
 for(let y of [.21,.49,.68,2.77,2.93,3.49])b.cyl(gilt,x,y,z,y>2.8?.237:.107,.04,undefined,-1);
 b.cyl(0xffb23f,x,3.205,z,.21,.52,.154,3.75,6);
 b.cyl(dark,x,3.59,z,.066,.229,.321,0,6);b.cyl(snowWhite,x,3.644,z,.032,.158,.259,0,6);
 b.egg(gilt,x,3.757,z,.06,.095,.06,-1);
 for(let i=0;i<6;i++)b.rod(dark,[x+sin(i*pi/3)*.16,2.943,z+cos(i*pi/3)*.16],[x+sin(i*pi/3)*.214,3.484,z+cos(i*pi/3)*.214],.017);
 b.bulb(x,3.198,z+.238,.27,0xffa438,1.35);wreath(b,x,2.44,z+.041,.244)
}
function windowBay(b,x,y,z,w,h,hero,room=1){
 interior(b,x,y,z+.151,w,h,room);
 const out=hero?0x12362f:0x422315;
 b.box(0x130f13,x,y,z,w+.19,h+.2,.17);
 for(let s of [-1,1]){
  b.box(out,x+s*w*.5,y,z+.181,.083,h+.18,.14);b.box(gilt,x+s*(w*.5+.06),y,z+.193,.023,h+.22,.04,-1);
  b.box(out,x,y+s*h*.5,z+.18,w+.232,.082,.174);
 }
 b.box(out,x,y,z+.187,.051,h,.07);
 for(let s of [-.37,.35])b.box(out,x,y+h*s,z+.187,w,.043,.06);
 b.box(snowWhite,x,y-h*.5+.045,z+.263,w+.251,.083,.205);
 if(hero){
  let r=w*.52;
  for(let i=0;i<=20;i++){
   let a=i*pi/20;
   let X=x+r*cos(a),Y=y+h*.5+sin(a)*r*.37;
   b.rod(out,[X,y+h*.5,z+.044],[X,Y+.06,z+.044],r*.089);
   b.bulb(X,Y+.045,z+.209,.031)
  }
 }
}
// The same footprint can carry different rooflines and shop fronts.
function rooftop(b,x,z,w,h,trim,tone,style){
 const rng=variation(x+3*h+tone*.0001);
 const rise=style<0?1.43:[1.08,2.22,2.03,1.52,1.84][style]+.31*rng();
 const flat=style===0?.31*w:style===3?.154*w:0;
 const gable=cached('gable'+flat/w,()=>{
  const shape=new T.Shape();
  shape.moveTo(-.5,0);shape.lineTo(.5,0);shape.lineTo(flat/w,1);
  if(flat)shape.lineTo(-flat/w,1);
  shape.closePath();
  return new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false})
 });
 b.put(gable,style===2?0xcb9d67:tone,x,h,z-2.84,w,rise,2.84,null,siding);
 const run=w*.5-flat,slope=Math.atan2(rise,run),length=Math.hypot(rise,run);
 function pitch(cx,cy,len,a){
  const rot=[0,0,a];
  b.box(trim,cx,cy,z-1.42,len,.239,3.55,timber,rot);
  b.box(snowWhite,cx,cy+.16,z-1.42,len+.043,.177,3.63,0,rot);
  b.box(0xb06c32,cx,cy-.047,z+.369,len,.042,.047,metal,rot);
  const count=Math.ceil(len*4.65);
  for(let j=0;j<count;j++){
   const u=((j+.5)/count-.5)*len;
   const X=cx+u*cos(a),Y=cy+u*sin(a);
   b.bulb(X,Y-.089,z+.411,.045,j%6===0&&style===0?0xff7354:0xffc15e,1.47);
   if(rng()<.36){
    const icicle=.094+.193*rng();
    b.cyl(0xb6e3f3,X,Y-.116-icicle*.5,z+.349,.039,icicle,.004,enamel,5)
   }
   if(j%3===0)b.put(ball6,snowWhite,X,Y+.151,z+.318,.26,.097+.044*rng(),.13,rot)
  }
 }
 if(flat)pitch(x,h+rise,flat*2+.089,0);
 for(const s of [-1,1]){
  pitch(x+s*(flat+run*.5+.082*cos(slope)),h+rise*.5-.082*sin(slope),length+.37,-s*slope);
  b.box(trim,x+s*(w/2-.079),h/2,z+.041,.171,h,.183,timber);
  if(style===2||style===4){
   for(let j=1;j<3;j++){
    const height=rise*(1-j*.31);
    b.box(trim,x+s*w*.155*j,h+height*.5,z+.046,.135,height,.14,timber)
   }
   b.rod(trim,[x+s*.43,h,z+.089],[x+s*1.42,h+rise*.494,z+.089],.071,timber,4)
  }
 }
 // The dormer is an illuminated clock or a cross-mullioned attic window.
 if(style>=0){
  const y=h+rise*.421,r=style===2?.443:.323;
  b.cyl(trim,x,y,z+.088,r+.071,.232,r+.071,timber,24,[pi/2,0,0]);
  b.cyl(0xffbf65,x,y,z+.212,r,.026,r,1.41,24,[pi/2,0,0]);
  b.tor(gilt,x,y,z+.232,r,.035,metal,null,22);
  if(style===2){
   for(let j=0;j<12;j++){
    const a=j*pi/6;
    b.box(trim,x+.35*sin(a),y+.35*cos(a),z+.237,.025,.076,.02,0,[0,0,-a])
   }
   b.line(ink,[[x-.175,y+.124,z+.247],[x,y,z+.247],[x+.26,y+.148,z+.247]],.025)
  }else{
   b.box(trim,x,y,z+.24,.044,.63,.057);
   b.box(trim,x,y,z+.24,.63,.044,.057)
  }
 }
 const chimneyX=x+w*(style===1||style===3?-.32:.335);
 const summit=h+max(1.59,rise+.42-(flat?.03:.62));
 b.box(0x783626,chimneyX,(h+summit)/2,z-1.04,.514,summit-h,.62,brick);
 b.box(0x391c16,chimneyX,summit-.14,z-1.04,.641,.148,.71);
 b.box(snowWhite,chimneyX,summit-.041,z-1.04,.665,.115,.76);
 for(const s of [-1,1]){
  b.cyl(0x6d372a,chimneyX+s*.139,summit+.115,z-1.04,.093,.26,.122,timber,9);
  b.cyl(0x251b1a,chimneyX+s*.139,summit+.245,z-1.04,.117,.062,.117,0,9)
 }
}
function awning(b,x,y,z,w,tone){
 const n=11;
 for(let j=0;j<n;j++){
  const X=x+((j+.5)/n-.5)*w,col=j%2?0xffe8b9:tone;
  b.box(col,X,y-.094,z+.408,w/n+.001,.065,.72,velour,[.36,0,0]);
  b.box(col,X,y-.282,z+.732,w/n,.156,.064,velour);
  b.egg(col,X,y-.351,z+.732,w/n*.495,.067,.031,velour)
 }
 b.box(snowWhite,x,y+.052,z+.209,w+.037,.09,.344,0,[.32,0,0]);
 b.rod(gilt,[x-w*.5,y-.229,z+.778],[x+w*.5,y-.229,z+.778],.019,metal)
}
function balcony(b,x,y,z,w,trim){
 b.box(trim,x,y,z+.33,w,.154,.624,timber);
 b.box(snowWhite,x,y+.094,z+.349,w+.022,.07,.638);
 for(let i=0;i<=12;i++)b.box(trim,x+w*(i/12-.5),y+.339,z+.615,.045,.544,.045,timber);
 b.box(gilt,x,y+.641,z+.61,w+.096,.048,.068,metal);
 cascade(b,x,y+.638,z+.65,w)
}
function cottage(b,x,z,w,h,tone,hero=false,style=0){
 if(hero)style=-1;
 const trim=hero?0x0e312a:[0x45261a,0x22413e,0x482620,0x1b2936,0x53241b][style];
 const accent=[0xbd1827,0x9a1e28,0x215041,0x18554b,0xb33a2a][style];
 b.box(tone,x,h/2,z-1.42,w,h,2.84,style===3?brick:siding);
 for(const s of [-1,1])b.spill(x+s*w*.306,.163,z+.53,w*.31,1.44,.21);
 for(const s of [-1,1])b.spill(x+s*w*.306,.164,z+.9,w*.42,2.3,.07);
 b.spill(x,.163,z+.08,w*.75,.71,-.69);
 rooftop(b,x,z,w,h,trim,tone,style);
 if(style===0||style===3){
  for(const s of [-1,1])for(let i=0;i<h*2.5;i++){
   b.box(i%2?0xab7f5a:0xc39667,x+s*(w*.5-.129),.2+i*.395,z+.091,i%2?.338:.269,.38,.16,masonry)
  }
 }
 for(let y of [.29,h*.52,h- .16])b.box(trim,x,y,z+.026,w+.04,.14,.215);
 const rooms=hero?[6,0,5,7]:[
  [4,7,5,1],[2,3,0,5],[6,0,7,1],[5,4,7,0],[3,6,1,5],[7,2,5,6]
 ][style];
 for(let side of [-1,1]){
  windowBay(b,x+side*w*.306,h*.252+.144,z,w*(hero?.242:.221),h*.344,hero,rooms[side<0?0:1]);
  windowBay(b,x+side*w*.259,h*.75,z,w*.194,h*.29,hero,rooms[side<0?2:3]);
  // Lamplit rooms warm the siding around their frames.
  b.wash(x+side*w*.306,h*.252+.144,z+.012,w*.26,h*.3,.15);
  b.wash(x+side*w*.259,h*.75,z+.012,w*.23,h*.26,.12)
 }
 if(!hero){
  for(const s of [-1,1]){
   const X=x+s*w*.306;
   if(style===0||style===4)awning(b,X,h*.441+.206,z,w*.307,style===0?accent:0x17614d);
   if(style===1||style===4)for(const dir of [-1,1]){
    const sx=x+s*w*.259+dir*w*.144;
    b.box(accent,sx,h*.75,z+.091,w*.061,h*.31,.102,siding);
    for(const a of [-1,1])b.box(trim,sx,h*(.75+.108*a),z+.16,w*.064,.081,.061)
   }
   if(style===2||style===3)balcony(b,x+s*w*.259,h*.589,z,w*.276,trim);
   if(style===1||style===2)b.box(trim,x+s*w*.144,h*.5,z+.07,.127,h,.129,timber)
  }
 }
 b.box(trim,x,1.425,z+.037,1.29,2.64,.152);b.box(hero?red:accent,x,1.37,z+.109,1.074,2.411,.113,timber);
 for(const s of [-1,1]){
  b.box(trim,x+s*.229,.781,z+.171,.414,.66,.027,timber);
  b.box(hero?red:accent,x+s*.229,.781,z+.192,.334,.57,.029,timber);
  b.box(gilt,x+s*.452,1.821,z+.189,.033,1.232,.038,metal)
 }
 b.box(trim,x,1.972,z+.215,.878,.045,.047);
 if(!hero&&style%2===1)wreath(b,x,1.831,z+.263,.315);
 b.box(0xffaf49,x,1.824,z+.172,.81,1.11,.045,1.03);
 b.box(trim,x,1.825,z+.206,.065,1.12,.051);
 b.egg(gilt,x+.361,1.14,z+.238,.054,.054,.054,-1);
 b.box(snowWhite,x,.168,z+.286,1.64,.234,.821);
 if(hero){
  wreath(b,x,1.64,z+.279,.35);
  windowBay(b,x,h*.75,z,1.064,h*.29,true);
  for(let s of [-1,1])for(let k of [.097,.462]){
   let xx=x+w*k*s;
   b.box(0x1a5244,xx,1.72,z+.23,.205,3.19,.23);
   for(let y of [.31,.51,2.92,3.09])b.box(gilt,xx,y,z+.225,.27,.071,.31,-1)
  }
  for(let s of [-1,1]){
    cascade(b,w*.306*s,2.827,z+.324,w*.253);
    cascade(b,w*.259*s,3.981,z+.289,w*.231);
    for(let i=0;i<6;i++)b.bulb(s*(2.28+i*.149),3.38,z+.372,i===2?.074:.026);
    for(let i=0;i<4;i++)b.box(gilt,s*(.077+i*.015)*w,3.719,z+.359,.06,.064,.073,-1)
  }
  b.box(0x092920,x,3.38,z+.235,w,.779,.184);
  for(let y of [3.027,3.737])b.box(gilt,x,y,z+.349,w,.044,.091,-1);
  b.box(snowWhite,x,3.82,z+.247,w+.13,.095,.49);
  for(let s of [-1,1]){
   bow(b,s*3.43,3.28,z+.466,.395);
   for(let i=0;i<33;i++){let t=i/32,xx=s*t*w/2,yy=5.854-.318*sin(t*pi);
    b.put(balls,i%2?0x193620:0x0a592b,xx,yy,z+.292,.175,.153,.158);b.bulb(xx,yy,z+.465,.052)}
  }
  bow(b,0,5.796,z+.41,.648);wreath(b,0,6.705,z+.179,.331)
 } else {
  for(let s of [-1,1])cascade(b,x+s*w*.31,h*.45+.18,z+.28,w*.247);
  if(style%2===0)wreath(b,x,h*.746,z+.245,.339)
 }
}
const shopLampX=2.94,shopLampZ=-1.93;
function makeSet(){
 let b=new Batch();cottage(b,0,-3.84,7.87,6.21,0x153f38,true);
 for(let s of [-1,1]){conifer(b,s*4.633,-3.27,s<0?5.29:4.65);lampPost(b,s*shopLampX,shopLampZ)}
 b.box(snowWhite,0,.05,-4.976,11.8,.222,6.67);
 for(let i=0;i<71;i++){let x=(rand()-.5)*11.75;b.egg(snowWhite,x,.114,-1.79+rand()*.29,.15+.39*rand(),.05+rand()*.129,.18+rand()*.19)}
 for(let [x,z] of [[-3.22,-2.81],[-2.622,-2.92],[3.12,-2.97]]){
  const w=.4+rand()*.241;
  present(b,x,.16+w*.5,z,w,x<0?red:0x1a724b)
 }
 b.done(inside);
 inside.userData.nameplate=stamp(inside,'L A G R E E',4.35,.746,0,3.382,-3.463,135,'#ffdc84');
 let houses=new Batch();
 const tones=[0x8b4129,0x283e50,0x69513a,0x6c2224,0x155449];
 for(let i=-3;i<=8;i++){
  if(i===0)continue;
  let x=6.16*i+Math.sign(i)*1.31;
  const parent=i===-3?cornerHouse:i<0?approach:outside;
  cottage(houses,x,-4.27-rand()*.41,6,4.57+rand()*1.64,tones[(i+5)%5],false,(i+4)%5);
  if(i>=1||i===-2)conifer(houses,x+2.88,-3.49,3+rand()*2,i%2===1);
  lampPost(houses,i===-2?x-1.48:x,-1.95);houses.done(parent);houses=new Batch()
 }
 houses.box(snowWhite,25,.05,-5.01,38.22,.22,6.716);houses.done(outside);houses=new Batch();
 houses.box(snowWhite,-11.7,.05,-5,11.64,.22,6.7);houses.done(approach);houses=new Batch();
 for(let j=0;j<18;j++){conifer(houses,-12+rand()*60,-7-rand()*3.6,6+rand()*6,false);houses.done(outside);houses=new Batch()}
 for(let j=0;j<10;j++){let x=8+j*4.41;conifer(houses,x,16.5+rand(),4.5+rand()*3.5,j%2===0);houses.done(rearPines);houses=new Batch()}
 
 for(let i=0;i<6;i++){
  let x=9.22+i*6.21,prev;
  for(let j=0;j<=32;j++){
   let t=j/32,z=mix(-4,5.3,t),y=6.87-1.44*sin(pi*t);if(prev)houses.rod(ink,prev,[x,y,z],.013);prev=[x,y,z];houses.bulb(x,y-.074,z,.067,0xffb345,1.4)
  }
 }
 houses.done(outside)
}
makeSet();
// The near verge of the opening street: a windrow along the curb and low
// lantern bollards whose pools break up the open snow in the low shots.
(function nearVerge(){
 const b=new Batch(),rng=variation(4471);
 // A slightly greyer white so the mounds sit in the shaded street snow.
 for(let x=-16;x<40;x+=.8+1.3*rng()){
  const w=.3+.4*rng();
  if(x>-3&&x<11)continue;
  b.egg(0x9fb3cc,x,.0,4.1+.4*rng(),w,.13+.17*rng(),w*(.6+.4*rng()),powderSnow)
 }
 // Keep clear of the low camera at the start and of the broadside at 7.5s.
 for(const x of [-14,-6.5,9,16.6,24.5,32.5]){
  const z=5.35;
  b.cyl(0x112323,x,.2,z,.045,.4,.07,metal,8);
  b.cyl(gilt,x,.03,z,.1,.06,undefined,metal,8);
  b.cyl(0xffb23f,x,.44,z,.06,.1,undefined,2.6,8);
  b.cyl(snowWhite,x,.515,z,.085,.05,undefined,powderSnow,8);
  b.bulb(x,.44,z,.07,0xffb54a,1.6);
  b.spill(x,.012,z,1.6,1.4,.42);
  b.spill(x,.013,z,.32,.28,-.5)
 }
 b.done(outside)
})();
const back=group(inside,0,0,-6.73);back.rotation.y=pi;
{
 // Continue the cottage siding around the rear, with a lit upstairs
 // landing, a pair of glazed doors and garlands under the eaves.
 const b=new Batch();
 const trim=0x0e312a;
 for(let i=1;i<25;i++)b.box(trim,0,.25*i,-.046,7.8,.014,.016);
 for(const side of [-1,1]){
  b.box(trim,3.82*side,3.12,0,.2,6.2,.15);
  for(const y of [1.64,4.51]){
   windowBay(b,side*2.36,y,0,1.61,1.83,false,(side<0?0:2)+(y>3?1:0));
   cascade(b,side*2.36,y+1.04,.23,1.96)
  }
  windowBay(b,side*.395,1.49,.02,.63,2.18,false,7);
  b.egg(gilt,side*.136,1.35,.267,.063,.063,.06,-1);
  for(let k=0;k<29;k++){
   const u=k/28,y=6.13+u*1.16;
   b.bulb(side*3.82*(1-u),y,.108,.047,0xffc765,1.55)
  }
 }
 windowBay(b,0,4.68,0,1.06,1.46,true,5);
 b.box(trim,0,2.87,.17,2.04,.17,.66);
 b.box(snowWhite,0,3,.18,2.1,.12,.71);
 b.box(snowWhite,0,.22,.32,2.31,.21,.91);
 for(let x of [-1.12,1.12]){
  b.cyl(gilt,x,2.09,.18,.137,.34,.137,-1,6);
  b.cyl(0xffc377,x,2.1,.18,.145,.25,.145,2,6);
  b.bulb(x,2.1,.33,.195)
 }
 wreath(b,0,1.92,.27,.38);bow(b,0,6.04,.25,.57);
 cascade(b,0,3.56,.21,7.65);
 b.done(back);
 for(let side of [-1,1]){
  let sideWall=group(inside,side*3.968,0,-5.25);sideWall.rotation.y=side*pi*.5;
  let trim=new Batch();
  for(let y of [1.586,4.552]){
   interior(trim,0,y,.024,1.68,1.88,(side>0?4:6)+(y>3?1:0));
   for(let j of [-1,0,1]){
    trim.box(ink,.846*j,y,.056,.063,1.967,.097);
    trim.box(ink,0,y+.95*j,.056,1.772,.067,.115)
   }
   cascade(trim,0,y+.973,.12,1.76)
  }
  trim.done(sideWall)
 }
}
const reveal=group(inside,0,3.387,-3.40);const ribbon=new Batch();
 ribbon.box(red,0,0,0,4.326,.39,.039);
 for(let i of [-1,1])ribbon.box(gilt,0,.178*i,.025,4.31,.012,.012,-1);
 bow(ribbon,0,0,.09,.433);ribbon.done(reveal);
