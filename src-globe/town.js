const inside=group(scene),outside=group(scene),approach=group(outside),cornerHouse=group(approach);
const snowWhite=0xd5e9ff,gilt=0xe39a37,red=0x991126,ink=0x102323;
const goldWindow=0xffa23d;
function wreath(b,x,y,z,r){
 b.tor(0x125334,x,y,z,r,r*.201);
 for(let i=0;i<25;i++){
  let q=i*tau/25;
  b.put(balls,i%2?0x195038:0x0f351e,x+r*cos(q),y+r*sin(q),z,r*.24,r*.25,r*.24);
  if(i%3===0)b.bulb(x+r*cos(q),y+r*sin(q),z+.094,r*.144)
 }
 bow(b,x,y+r,z+.086,.62*r)
}
function bow(b,x,y,z,r){
 for(let s of [-1,1]){
  b.rod(red,[x,y,z],[x+s*r,y+.29*r,z],r*.144,-1,9,r*.53);
  b.box(red,x+s*.4*r,y-.68*r,z,r*.408,1.6*r,.053,0,[0,0,s*.42])
 }
 b.egg(0xdb1d2b,x,y,z+.037,r*.27,r*.32,r*.24,-1)
}
function conifer(b,x,z,h,rich=true){
 let y=.14;b.cyl(0x3b211a,x,y+.43,z,h*.045,.94);
 for(let i=0;i<8;i++){
  let t=i/8,rr=h*.228*(1-t*.92),cy=y+h*(.12+.103*i),hh=h*(.32-i*.015);
  b.cyl(i%2?0x074132:0x0d3229,x,cy+hh*.486,z,.009,hh,rr,0,11);
  b.cyl(0xdceefa,x,cy+hh*.63,z,.005,hh*.82,rr*.849,0,11);
  let ct=rich?14-i:6;
  for(let j=0;j<ct;j++){
   let a=tau*j/ct+i*1.8,dx=cos(a)*rr,dz=sin(a)*rr;
   let p=cy+rr*rand()*.18;
   b.rod(i%2?0x083927:0x0a503a,[x+dx*.53,p+rr*.35,z+dz*.53],[x+dx,p,z+dz],rr*.246,0,5,rr*.032);
   b.put(balls,snowWhite,x+dx*.788,p+.267*rr,z+dz*.788,rr*.246,rr*.097,rr*.21);
   if(rich){b.bulb(x+dx,p+.069,z+dz,h*.011,j%3===0?0xff922a:0xffd573,1.5);
    if(j%2===0)b.put(balls,j%4===0?0xa40e1f:gilt,x+dx*.998,p-.07,z+dz*.998,h*.016,h*.024,h*.016,null,-1)}
  }
 }
 if(rich){
  let top=y+h*1.058;
  for(let k=0;k<5;k++)b.rod(0xffc660,[x,top,z],[x+.05*h*sin(tau*k/5),top+.05*h*cos(tau*k/5),z],h*.022,2.5,4,.001);
  b.bulb(x,top,z+.08,h*.056,0xffbb47,2.5)
 }
}
function lampPost(b,x,z){
 let dark=0x112323;
 b.cyl(dark,x,1.58,z,.049,2.88,.066);b.cyl(dark,x,.409,z,.099,.65,.154);
 for(let y of [.21,.49,.68,2.77,2.93,3.49])b.cyl(gilt,x,y,z,y>2.8?.237:.107,.04,undefined,-1);
 b.cyl(0xffb23f,x,3.205,z,.21,.52,.154,3.75,6);
 b.cyl(dark,x,3.59,z,.066,.229,.321,0,6);b.cyl(snowWhite,x,3.644,z,.032,.158,.259,0,6);
 b.egg(gilt,x,3.757,z,.06,.095,.06,-1);
 for(let i=0;i<6;i++)b.rod(dark,[x+sin(i*pi/3)*.16,2.943,z+cos(i*pi/3)*.16],[x+sin(i*pi/3)*.214,3.484,z+cos(i*pi/3)*.214],.017);
 b.bulb(x,3.198,z+.238,.27,0xffa438,1.35);wreath(b,x,2.44,z+.041,.244)
}
function windowBay(b,x,y,z,w,h,hero){
 interior(b,x,y,z,w,h);let out=hero?0x12362f:0x422315;
 b.box(0x130f13,x,y,z,w+.19,h+.2,.17);b.box(goldWindow,x,y,z+.103,w,h,.072,1.06);
 for(let j=0;j<4;j++){
  b.box(j%2?0xff842c:0xffcb69,x+w*(-.375+j*.25),y,z+.142,w*.241,h-.07,.012,.72+.45*rand())
 }
 for(let s of [-1,1]){
  b.box(out,x+s*w*.5,y,z+.181,.083,h+.18,.14);b.box(gilt,x+s*(w*.5+.06),y,z+.193,.023,h+.22,.04,-1);
  b.box(out,x,y+s*h*.5,z+.18,w+.232,.082,.174);
 }
 b.box(out,x,y,z+.187,.051,h,.07);
 for(let s of [-.21,.23])b.box(out,x,y+h*s,z+.187,w,.043,.06);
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
function cottage(b,x,z,w,h,tone,hero=false){
 const trim=hero?0x0e312a:0x4c231c;
 let roofH=hero?1.43:1.15+rand()*1.31;
 b.box(tone,x,h/2,z-1.42,w,h,2.84);
 for(let i=0;i<h*4;i++){b.box(0x1e1e1a,x,.217+i*.25,z+.001,w*.984,.009,.009)}
 for(let s of [-1,1])for(let i=0;i<h*3;i++){b.box(i%2?trim:tone,x+s*(w*.5-.109),.2+i/3,z+.091,i%2?.322:.269,.31,.16)}
 for(let i=0;i<22;i++)b.box(tone,x,h+roofH*i/44,z-1.4,w*(1-i/22),roofH*(i+1)/22,2.8);
 for(let s of [-1,1]){
  const a=-s*Math.atan2(roofH,w*.5),l=Math.hypot(roofH,w*.5)+.52;
  let xx=x+s*w*.25;
  b.box(trim,xx,h+roofH*.5,z-1.42,l,.245,3.54,0,[0,0,a]);b.box(snowWhite,xx,h+roofH*.5+.162,z-1.42,l,.188,3.61,0,[0,0,a]);
  b.box(trim,x+s*(w/2-.085),h/2,z+.041,.177,h,.19);
  for(let j=0;j<l*5;j++){let t=j/l/5;
   b.bulb(x+s*t*(w/2+.33),h+roofH*(1-t)-t*.22-.079,z+.407,.042,0xffc15e,1.4)}
 }
 b.box(trim,x+w*.335,h+.58,z-1.1,.52,2.04,.65);
 b.box(snowWhite,x+w*.335,h+1.636,z-1.1,.641,.136,.73);
 for(let y of [.29,h*.52,h- .16])b.box(trim,x,y,z+.026,w+.04,.14,.215);
 for(let side of [-1,1]){
  windowBay(b,x+side*w*.306,h*.252+.144,z,w*(hero?.242:.221),h*.344,hero);
  windowBay(b,x+side*w*.259,h*.75,z,w*.194,h*.29,hero)
 }
 b.box(trim,x,1.425,z+.037,1.29,2.64,.152);b.box(hero?red:0x381b1a,x,1.37,z+.109,1.074,2.411,.113);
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
  if(rand()>.36)wreath(b,x,h-.12,z+.245,.306)
 }
}
function makeSet(){
 let b=new Batch();b.isCenter=true;cottage(b,0,-3.84,7.87,6.21,0x153f38,true);
 for(let s of [-1,1]){conifer(b,s*4.633,-3.27,s<0?5.29:4.65);lampPost(b,s*3.858,-1.93)}
 b.box(snowWhite,0,.05,-4.976,11.8,.222,6.67);
 for(let i=0;i<71;i++){let x=(rand()-.5)*11.75;b.egg(snowWhite,x,.114,-1.79+rand()*.29,.15+.39*rand(),.05+rand()*.129,.18+rand()*.19)}
 for(let [x,z] of [[-3.22,-2.81],[-2.622,-2.92],[3.12,-2.97]]){
  let w=.4+rand()*.241;b.box(x<0?red:0x1a724b,x,.16+w*.5,z,w,w,w);
  b.box(gilt,x,.16+w*.5,z,w*.16,w+.016,w+.017,-1);b.box(gilt,x,.16+w*.5,z,w+.013,w*.15,w+.012,-1);bow(b,x,.16+w,z,.115)
 }
 b.done(inside);
 inside.userData.nameplate=stamp(inside,'L A G R E E',4.35,.746,0,3.382,-3.463,135,'#ffdc84');
 let houses=new Batch();
 const tones=[0x8b4129,0x283e50,0x69513a,0x6c2224,0x155449];
 for(let i=-3;i<=8;i++){
  if(i===0)continue;
  let x=6.16*i+Math.sign(i)*1.31;
  houses.interiorParent=i===-3?cornerHouse:i<0?approach:outside;
  cottage(houses,x,-4.27-rand()*.41,6,4.57+rand()*1.64,tones[(i+5)%5]);
  if(i>=1||i===-2)conifer(houses,x+2.88,-3.49,3+rand()*2,i%2===1);
  lampPost(houses,x,-1.95);houses.done(houses.interiorParent);houses=new Batch()
 }
 houses.box(snowWhite,25,.05,-5.01,38.22,.22,6.716);houses.done(outside);houses=new Batch();
 houses.box(snowWhite,-11.7,.05,-5,11.64,.22,6.7);houses.done(approach);houses=new Batch();
 for(let j=0;j<18;j++){conifer(houses,-12+rand()*60,-7-rand()*3.6,6+rand()*6,false);houses.done(outside);houses=new Batch()}
 for(let j=0;j<10;j++){let x=8+j*4.41;conifer(houses,x,16.5+rand(),4.5+rand()*3.5,j%2===0);houses.done(approach);houses=new Batch()}
 
 for(let i=0;i<6;i++){
  let x=9.22+i*6.21,prev;
  for(let j=0;j<=32;j++){
   let t=j/32,z=mix(-4,5.3,t),y=6.87-1.44*sin(pi*t);if(prev)houses.rod(ink,prev,[x,y,z],.013);prev=[x,y,z];houses.bulb(x,y-.074,z,.067,0xffb345,1.4)
  }
 }
 houses.done(outside)
}
makeSet();
const back=group(inside,0,0,-6.73);back.rotation.y=pi;
{
 let b=new Batch();
 b.box(0x620b1b,0,3.2,.011,7.47,5.74,.1);
 for(let j of [-1,1]){
   b.box(gilt,0,3.2+j*2.79,.072,7.37,.063,.061,-1);
   b.box(gilt,j*3.62,3.2,.072,.063,5.6,.061,-1);
   for(let k=0;k<28;k++)b.bulb(j*3.443,.66+.191*k,.119,.072,0xffc674)
   for(let k=0;k<33;k++)b.bulb(-3.35+k*.206,3.2+j*2.58,.119,.068,0xffc674)
 }
 const outline=[];
 let prev;
 for(let k=0;k<=96;k++){
  let a=k*tau/96,pt=[2.72*sin(a)**3,3.583+.139*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)),.16];
  if(k<96)outline.push(new T.Vector2(pt[0],pt[1]));
  if(prev)b.rod(gilt,prev,pt,.022,1.61);
  b.bulb(...pt,.069,0xffb24e,1.51);prev=pt
 }
 b.done(back);
 // Fit the portrait inside the same heart as the gold lights, with the
 // kiss near the center and equal horizontal and vertical scale.
 const portrait=new T.TextureLoader().load('portrait.jpg');
 portrait.colorSpace=T.SRGBColorSpace;
 portrait.anisotropy=4;
 const heart=new T.ShapeGeometry(new T.Shape(outline));
 const {position,uv}=heart.attributes;
 for(let i=0;i<position.count;i++){
  uv.setXY(i,.555+position.getX(i)/6.2,.292+(position.getY(i)-3.2)*.75/6.2)
 }
 mesh(back,heart,new T.MeshBasicMaterial({map:portrait}),0,0,.122);
 for(let side of [-1,1]){
  let sideWall=group(inside,side*3.968,0,-5.25);sideWall.rotation.y=side*pi*.5;
  let trim=new Batch();
  for(let y of [1.586,4.552]){
   mesh(sideWall,new T.PlaneGeometry(1.68,1.88),paneMats[side>0?0:1],0,y,.024);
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
