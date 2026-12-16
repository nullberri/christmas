// A blue BMW X3 (G01, M Sport) crosses Molino while the Prius waits at the
// stop line, then turns into the garage and takes the end bay to the left of
// Santa's sleigh. Garage coordinates. The nose points along local -x.
// A scene-level group like the Prius and the sleigh, in district coordinates,
// so it can follow them into the snow globe.
const x3=group(scene),x3Wheels=[],x3Axles=[-1.432,1.432];
const x3Lights=group(x3),x3Dark=group(x3),x3Brake=group(x3),x3Signal=group(x3);
x3.visible=false;
// Rear-axle route: down Molino's southbound lane, an S into the garage
// between the pillars, then straight into the bay against the wheel block.
const x3Legs=[];
{
 let at={x:-15+molinoLane,z:36,angle:-pi/2,d:0};
 const add=(length,radius=0)=>{
  const leg={...at,radius,end:at.d+length};
  x3Legs.push(leg);at={...along(leg,length),d:leg.end}
 };
 // Both arcs turn through the same angle, so the S ends heading into the
 // bay 8.15 m east of the lane, centred on x = -5.1.
 const swing=Math.acos(1-(-5.1-at.x)/10);
 add(47.2);add(5.5*swing,-5.5);add(4.5*swing,4.5);add(2.54)
}
const x3Length=x3Legs.at(-1).end;
// Time, distance and speed. It clears the junction while the Prius waits,
// swings into the garage as the Prius rounds the corner onto Molino, and
// creeps into the bay while the Prius passes behind it.
const x3Pace=[[27.4,0,7.5],[31,27,7],[34.7,x3Legs[0].end,4],[38.1,x3Legs[2].end,2.5],[40.1,x3Length,0]];
function x3Distance(e){
 for(let i=1;i<x3Pace.length;i++){
  const [t1,d1,v1]=x3Pace[i];
  if(e>=t1)continue;
  const [t0,d0,v0]=x3Pace[i-1],span=t1-t0,u=clamp((e-t0)/span);
  return mix(d0,d1,sm(u))+span*u*(1-u)*((1-u)*v0-u*v1)
 }
 return x3Length
}
function x3Pose(s){
 const legAt=d=>x3Legs.find(l=>d<=l.end)||x3Legs.at(-1);
 const leg=legAt(s),p=along(leg,s-leg.d);
 // Ease the steering in and out around each change of curvature.
 let bend=0;
 for(let k=-3;k<=3;k++){const q=legAt(s+k*.28);bend+=q.radius?1/q.radius:0}
 const rear=x3Axles[1];
 return {x:p.x-rear*cos(p.angle),z:p.z+rear*sin(p.angle),angle:p.angle,steer:Math.atan(2.864*bend/7)}
}

// Phytonic blue metallic. A deep base that lifts toward the moon, with
// the same rolling street highlights as the Prius lacquer.
const x3Paint=shader(vp,`
 varying vec3 P,N;uniform samplerCube env;uniform float warm;
 float sq(float x){return x*x;}
 void main(){
 vec3 v=normalize(cameraPosition-P),n=normalize(N);
 if(dot(n,v)<0.)n=-n;
 vec3 r=reflect(-v,n);
 float f=pow(1.-clamp(dot(v,n),0.,1.),4.);
 float side=1.-abs(n.y),sky=smoothstep(-.28,.77,r.y);
 float moon=max(0.,dot(n,normalize(vec3(-.49,.85,.39))));
 float bounce=max(0.,dot(n,normalize(vec3(.77,.2,.67))));
 vec3 c=vec3(.006,.03,.095)*(.5+.9*moon+.35*max(0.,n.y))+vec3(.016,.012,.008)*bounce*warm;
 c+=vec3(.006,.016,.04)*sky*(.4+.6*side);
 vec3 s=textureLod(env,r,1.7).rgb;
 c+=min(s,vec3(1.6,1.2,.9))*(.022+.085*f)*vec3(.45,.75,1.);
 float y=r.y+.1*r.x;
 float line=exp(-sq((y-.37)*9.))+.33*exp(-sq((y-.72)*5.));
 c+=vec3(.05,.105,.21)*line*(.6+.24*sin(P.x*.98+P.z));
 c+=vec3(.07,.12,.22)*f*.33;
 float street=P.x*.98+P.z*1.03+r.x*3.7+r.z*3.15;
 c+=vec3(.11,.07,.04)*pow(max(0.,cos(street)),18.)*exp(-sq((y-.19)*4.1))*(.32+.68*side)*warm;
 gl_FragColor=vec4(c,1.);}`,{env:{value:envRT.texture}},{side:T.DoubleSide});
const x3Glass=lacquer(true),x3Screen=lacquer(true,true);

// Stations: x, top of hood / roof / tailgate, beltline, half width, top half width.
const X3S=[
 [-2.3,.84,.78,.78,.56],[-2.28,.92,.86,.86,.62],[-2.22,.965,.905,.905,.68],[-2.1,.99,.93,.93,.71],
 [-1.9,1.005,.945,.94,.72],[-1.6,1.025,.96,.945,.73],[-1.2,1.05,.975,.945,.72],[-.95,1.075,.99,.94,.7],
 [-.75,1.19,1,.935,.68],[-.45,1.36,.99,.93,.66],[-.15,1.53,1,.93,.645],[.1,1.615,1.01,.93,.635],
 [.5,1.64,1.02,.932,.63],[1,1.64,1.03,.936,.63],[1.5,1.63,1.04,.94,.62],[1.85,1.605,1.05,.94,.6],
 [2.05,1.575,1.055,.93,.58],[2.17,1.43,1.06,.91,.6],[2.27,1.22,1.06,.89,.64],[2.33,1.09,1.02,.87,.66],
 [2.39,.98,.93,.84,.66],[2.41,.86,.82,.8,.62]];
function x3Section(x){
 let i=0;while(i<X3S.length-2&&X3S[i+1][0]<x)i++;
 const a=X3S[i],b=X3S[i+1],j=X3S[max(i-1,0)],k=X3S[min(i+2,X3S.length-1)],h=b[0]-a[0],t=clamp((x-a[0])/h);
 const [,top,belt,w,u]=a.map((v,n)=>mix(v,b[n],sm(t))+h*t*(1-t)*((1-t)*(b[n]-j[n])/(b[0]-j[0])-t*(k[n]-v)/(k[0]-a[0])));
 const dx=min(...x3Axles.map(c=>abs(c-x)));
 const bottom=dx<.44?.365+sqrt(.44*.44-dx*dx):.235;
 const y3=top-.045,y5=min(belt+.03,y3-.006),y4=(y3+y5)/2;
 const y6=min(belt+.005,y5-.004),y7=min(belt-.05,y6-.02),y8=min(belt-.13,y7-.04),y9=y8-.07;
 const g=max(u+.02,w-.075);
 // A slight tumblehome toward the sill and a sculpted line above it.
 const flank=y=>w-.004-.036*clamp((y9-y)/(y9-.235))**1.7+.011*Math.exp(-(((y-.46)/.045)**2));
 const panel=t=>{const y=max(mix(y9,.235,t),bottom+.002*(1-t));return [flank(y),y]};
 return [[0,top],[u*.55,top-.008],[u*.88,top-.022],[u,y3],[mix(u,g,.5)+.012,y4],[g,y5],[w-.025,y6],[w,y7],[w+.004,y8],
  panel(0),panel(.25),panel(.5),panel(.72),panel(.88),panel(1),[w-.1,bottom+.004],[0,.22]]
}
// The skin's half width at a given height, from the glass down to the sill.
function x3SkinZ(x,y,from=3,to=15){
 const s=x3Section(x);
 for(let i=from;i<to;i++){
  const [z0,y0]=s[i],[z1,y1]=s[i+1];
  if(y<=y0&&y>=y1)return mix(z0,z1,(y0-y)/(y0-y1||1))
 }
 return y>s[from][1]?s[from][0]:s[to][0]
}
let x3Stations=X3S.map(s=>s[0]);
for(let x=-2.28;x<2.41;x+=.035)x3Stations.push(x);
for(const c of x3Axles)for(const s of [-1,1])for(const d of [.41,.425,.435,.4395,.44,.4405])x3Stations.push(c+s*d);
x3Stations=[...new Set(x3Stations)].sort((a,b)=>a-b);
function x3Ring(x,from=0,to=16,dy=0){
 const half=x3Section(x).slice(from,to+1).map(([z,y])=>[x,y+dy,z]);
 return from?half.map(([a,b,c])=>[a,b,-c]).reverse().concat(half):half.slice(1).reverse().concat(half.map(([a,b,c])=>[a,b,-c]))
}
surface(x3,x3Stations.map(x=>x3Ring(x)),x3Paint);
// Flat bumper faces close both ends of the loft.
for(const [x,out] of [[X3S[0][0],-1],[X3S.at(-1)[0],1]]){
 const ring=x3Ring(x);
 const cap=surface(x3,[ring,ring.map(([a,b])=>[a+out*.003,b,0])],x3Paint);
 const normal=cap.geometry.attributes.normal;
 for(let i=0;i<normal.count;i++)normal.setXYZ(i,out,0,0)
}
// Windshield and rear glass lie on the skin between the roof edges.
const glassBand=(lo,hi,n)=>Array.from({length:n},(_,i)=>mix(lo,hi,i/(n-1)));
surface(x3,glassBand(-.93,.08,26).map(x=>x3Ring(x,0,3,.007)),x3Screen);
surface(x3,glassBand(2.08,2.315,10).map(x=>x3Ring(x,0,3,.006)),x3Glass);
const x3Trim=new Batch();
const skin=(x,y,side,lift=.004)=>[x,y,side*(x3SkinZ(x,y)+lift)];
for(const side of [-1,1]){
 // Side glass from the A pillar to the rear quarter, framed in gloss black.
 const xa=-.8,xd=2.01;
 const rows=glassBand(xa,xd,44).map(x=>{
  const s=x3Section(x),lo=s[5][1]+.012,hi=s[3][1]-.03;
  const top=max(lo,min(hi,lo+(x-xa)*.62,lo+(xd-x)*2.1));
  return [0,.34,.67,1].map(t=>skin(x,mix(lo,top,t),side,.007))
 });
 surface(x3,rows,x3Glass);
 x3Trim.line(0x0b0d11,rows.map(r=>r[0]),.011);
 x3Trim.line(0x0b0d11,rows.map(r=>r[3]),.013);
 // B pillar and the slim divider ahead of the quarter glass.
 for(const [lo,hi] of [[.2,.33],[1.41,1.445]]){
  surface(x3,glassBand(lo,hi,4).map(x=>{
   const s=x3Section(x),y0=s[5][1]+.005,y1=s[3][1]-.02;
   return [0,.5,1].map(t=>skin(x,mix(y0,y1,t),side,.011))
  }),fascia)
 }
 // Panel gaps run from the beltline to the sill and around the rear arch.
 for(const path of [[[-.93,.93],[-.95,.62],[-.99,.36]],[[.265,.97],[.27,.6],[.275,.27]],
  [[1.31,.99],[1.24,.78],[1.07,.64],[1.0,.52]]]){
  x3Trim.sweep(0x05070a,path.map(([x,y])=>skin(x,y,side,.003)),.005,0,5,16)
 }
 // Door handles, mirror, side gill, sill trim and roof rail.
 for(const x of [-.36,.69]){
  const [a,b,c]=skin(x,.915,side,.014);
  mesh(x3,new RoundedBoxGeometry(.17,.034,.03,2,.012),x3Paint,a,b,c);
  x3Trim.box(0x05070a,a,b-.024,c-side*.006,.15,.008,.012)
 }
 const mirror=mesh(x3,new RoundedBoxGeometry(.24,.13,.2,3,.055),x3Paint,-.64,1.1,side*1.04);
 mirror.rotation.y=side*.08;
 x3Trim.box(0x0b0d11,-.7,1.04,side*.955,.2,.08,.1);
 x3Trim.box(0x0b0d11,-.6,1.065,side*1.12,.2,.03,.03);
 x3Trim.sweep(0x07080b,[skin(-.93,.6,side,.004),skin(-.84,.66,side,.004),skin(-.78,.71,side,.004)],.019,0,6,8);
 x3Trim.sweep(0xaab0b6,[skin(-.92,.63,side,.012),skin(-.8,.7,side,.012)],.004,metal,5,6);
 x3Trim.sweep(0x16191e,glassBand(-.95,.97,12).map(x=>skin(x,.265,side,.006)),.02,0,6,24);
 const rail=glassBand(.16,1.9,18).map(x=>{const s=x3Section(x);return [x,s[0][1]-.006+.052,side*s[3][0]*.83]});
 x3Trim.sweep(0x15171b,rail,.017,metal,7,36);
 for(const p of [rail[0],rail.at(-1)])x3Trim.box(0x15171b,p[0],p[1]-.03,p[2],.09,.05,.035,metal);
 // Wheel arches with dark liners behind the lip.
 for(const c of x3Axles){
  const arch=Array.from({length:41},(_,i)=>{
   const a=pi*i/40,X=c+.44*cos(a),Y=.365+.44*sin(a);
   return [X,Y,side*(x3SkinZ(X,max(.24,Y),6,15)+.002)]
  });
  surface(x3,arch.map(([a,b,z])=>[[a,b,z],[a,b,z-.24*side]]),fascia);
  x3Trim.sweep(0x0c0f14,arch,.012,0,6,50)
 }
}
// Black roof spine pieces: antenna fin and rear spoiler lip.
{
 const s=x3Section(1.92);
 x3Trim.round(0x101216,1.9,s[0][1]+.035,0,.1,.04,.024,enamel);
 const lip=mesh(x3,new RoundedBoxGeometry(.13,.03,1.12,2,.012),x3Paint,2.08,1.575,0);
 lip.rotation.z=-.12
}
// Kidney grille, lamps and M Sport intakes on the nose.
// Where the nose meets a given height, read from the first stations.
function noseX(y){
 const tops=X3S.slice(0,5);
 if(y<=tops[0][1])return tops[0][0];
 for(let i=1;i<tops.length;i++)if(y<=tops[i][1])return mix(tops[i-1][0],tops[i][0],(y-tops[i-1][1])/(tops[i][1]-tops[i-1][1]));
 return tops.at(-1)[0]
}
for(const s of [-1,1]){
 const z0=.168*s,w=.13,h=.138,y0=.72;
 const outline=Array.from({length:33},(_,i)=>{
  const a=tau*i/32,c=cos(a),q=sin(a);
  const y=y0+h*Math.sign(q)*Math.abs(q)**.55,z=z0+w*Math.sign(c)*Math.abs(c)**.6;
  return [noseX(y)-.02,y,z]
 });
 for(let k=-4;k<=4;k++){
  const z=z0+k*w/4.6,span=h*Math.sqrt(1-(k/5)**2)*.94;
  x3Trim.rod(0x737a83,[noseX(y0+span)-.014,y0+span,z],[noseX(y0-span)-.014,y0-span,z],.0075,metal,5)
 }
 x3Trim.box(0x050608,noseX(y0)-.006,y0,z0,.02,2*h,2*w);
 x3Trim.sweep(0xd6dbe0,outline,.012,metal,6,48);
 // Headlamp: a smoked capsule with two hexagonal light rings.
 const lamp=[[noseX(.83)+.012,.83,.335*s],[-2.278,.835,.58*s],[-2.236,.842,.8*s],[-2.13,.852,.905*s]];
 x3Trim.sweep(0x0a0e13,lamp,.06,enamel,10,20,.034);
 x3Trim.sweep(0x0a0e13,lamp.map(([x,y,z])=>[x+.01,y+.052,z]),.012,0,6,16);
 const front=(z,a,b)=>mix(a[0],b[0],(z-abs(a[2]))/(abs(b[2])-abs(a[2])))-.055;
 for(const [z,x] of [[.49,front(.49,lamp[0],lamp[1])],[.67,front(.67,lamp[1],lamp[2])]]){
  for(const [layer,col,e] of [[x3Lights,0xeaf4ff,3.4],[x3Dark,0x7f8c97,metal]]){
   const b=new Batch();
   b.tor(col,x,.833,z*s,.05,.01,e,[0,pi/2,0],6);
   b.done(layer)
  }
 }
 const brow=new Batch(),browOff=new Batch();
 for(const [b,col,e] of [[brow,0xf2f8ff,3],[browOff,0x8996a1,metal]]){
  b.line(col,lamp.slice(0,3).map(([x,y,z])=>[x-.034,y+.04,z]),.007,e)
 }
 brow.done(x3Lights);browOff.done(x3Dark);
 // Hexagonal side intakes and a deep lower opening.
 x3Trim.box(0x07080a,-2.292,.45,.6*s,.03,.17,.27,0,[s*.12,0,0]);
 for(const y of [.4,.45,.5])x3Trim.box(0x2b3036,-2.304,y,.6*s,.006,.008,.24);
 x3Trim.box(0x2b3036,-2.3,.32,.6*s,.02,.03,.3,metal)
}
x3Trim.box(0x07080a,-2.293,.39,0,.025,.13,.72);
x3Trim.box(0x15181c,-2.296,.26,0,.03,.05,1.38);
// Tail: wraparound L lamps, roundel, badges, plate, diffuser and twin tips.
for(const s of [-1,1]){
 // Smoked lens on the tailgate shoulder, wrapping the corner into the flank.
 const outline=[[.37,.93],[.62,.905],[.8,.885],[.865,.89],[.865,1.005],[.6,1.012],[.37,.995]];
 const shape=new T.Shape();
 outline.forEach(([z,y],i)=>i?shape.lineTo(-z*s,y):shape.moveTo(-z*s,y));
 const lensGeo=new T.ExtrudeGeometry(shape,{depth:.05,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:1});
 x3Trim.put(lensGeo,0x4a060a,2.372,0,0,1,1,1,[0,pi/2,0],enamel);
 const wrap=new T.Shape();
 [[2.16,.95],[2.37,.89],[2.37,1.01],[2.16,1.008]].forEach(([x,y],i)=>i?wrap.lineTo(x,y):wrap.moveTo(x,y));
 const wrapGeo=new T.ExtrudeGeometry(wrap,{depth:.04,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:1});
 x3Trim.put(wrapGeo,0x4a060a,0,0,s>0?.888:-.928,1,1,1,null,enamel);
 x3Trim.round(0x4a060a,2.385,.95,.895*s,.045,.06,.045,enamel);
 // The lit L: a bar along the top and down the inner end, carried round the corner.
 const bar=[[2.429,.99,.39*s],[2.429,.995,.62*s],[2.428,.992,.84*s],[2.395,.99,.915*s],[2.3,.99,.935*s],[2.19,.99,.94*s]];
 const leg=[[2.429,.99,.39*s],[2.429,.94,.39*s]];
 for(const [layer,col,e] of [[x3Lights,0xff1206,2.8],[x3Dark,0x8a141a,enamel]]){
  const b=new Batch();
  b.sweep(col,bar,.011,e,6,24);b.line(col,leg,.011,e);
  b.line(col,[[2.429,.935,.42*s],[2.429,.915,.78*s]],.007,e);
  b.done(layer)
 }
 const glow=new Batch();
 glow.box(0x8a0a08,2.427,.95,.62*s,.003,.07,.44,1.1);
 glow.done(x3Lights);
 const brake=new Batch();
 brake.box(0xff1206,2.428,.955,.62*s,.003,.085,.46,3.2);
 brake.bulb(2.44,.96,.62*s,.13,0xff1508,1.3);
 brake.done(x3Brake);
 x3Trim.box(0x7a0b10,2.413,.43,.78*s,.012,.03,.12,enamel);
 x3Trim.cyl(0xd5d9de,2.405,.3,.6*s,.047,.06,.047,metal,16,[0,0,pi/2]);
 x3Trim.cyl(0x050608,2.43,.3,.6*s,.034,.012,.034,0,14,[0,0,pi/2])
}
x3Trim.box(0x0b0d10,2.412,.3,0,.02,.13,1.42);
x3Trim.box(0x05070a,2.41,.64,0,.02,.19,.36);
x3Trim.rod(0x0d0f12,[2.255,1.2,-.3],[2.255,1.2,.1],.008);
{
 const brake=new Batch();
 brake.box(0xff1006,2.12,1.56,0,.02,.012,.34,4);
 brake.done(x3Brake)
}
function x3Roundel(x,y,z,r,yaw=pi/2,tilt=0){
 const can=document.createElement('canvas');can.width=can.height=128;
 const g=can.getContext('2d');
 g.fillStyle='#e9edf2';g.beginPath();g.arc(64,64,63,0,tau);g.fill();
 g.fillStyle='#111';g.beginPath();g.arc(64,64,58,0,tau);g.fill();
 for(let i=0;i<4;i++){
  g.fillStyle=i%2?'#f4f6f8':'#2c7ad6';g.beginPath();g.moveTo(64,64);g.arc(64,64,36,i*pi/2,(i+1)*pi/2);g.fill()
 }
 g.strokeStyle='#c8ccd2';g.lineWidth=3;g.beginPath();g.arc(64,64,37,0,tau);g.stroke();
 const tex=new T.CanvasTexture(can);tex.colorSpace=T.SRGBColorSpace;
 const badge=mesh(x3,new T.CircleGeometry(r,24),new T.MeshBasicMaterial({map:tex,color:0x8c8c8c,transparent:true}),x,y,z);
 badge.rotation.set(tilt,yaw,0,'YXZ');
 return badge
}
x3Roundel(2.4,.975,0,.042,pi/2,.2);
x3Roundel(noseX(.935)-.008,.935,0,.036,-pi/2,-.6);
const x3Plate=stamp(x3,'9XMS325',.3,.15,2.424,.625,0,260,'#1d2c63','Arial','#efece4');
x3Plate.rotation.y=pi/2;x3Plate.material.color.setScalar(.55);
const x3State=stamp(x3,'California',.17,.04,2.426,.68,0,170,'#b8212b','Georgia');
x3State.rotation.y=pi/2;x3State.material.color.setScalar(.6);
for(const [text,z,w] of [['X3',.47,.13],['sDrive30i',-.5,.2]]){
 const tag=stamp(x3,text,w,.05,2.416,.83,z,text==='X3'?200:120,'#c8ccd2','Arial');
 tag.rotation.y=pi/2;tag.material.color.setScalar(.7)
}
// Right indicators front, rear and on the mirror.
{
 const b=new Batch();
 b.bulb(-2.19,.845,-.86,.07,0xff8a10,1.8);
 b.egg(0xff8a10,-2.2,.845,-.86,.03,.02,.04,4);
 b.line(0xff8a10,[[2.43,.965,-.45],[2.43,.965,-.8]],.01,4.4);
 b.bulb(2.44,.965,-.62,.09,0xff8a10,1.8);
 b.box(0xff9a20,-.62,1.075,-1.14,.12,.012,.012,4);
 b.done(x3Signal)
}
// 20 inch double-spoke wheels, bicolour: dark grey with a machined face.
for(const side of [-1,1])for(const c of x3Axles){
 const wp=group(x3,c,.365,.8*side);x3Wheels.push({wheel:wp,front:c<0});
 const b=new Batch();
 const disk=(col,z,r,depth,finish=0,n=36)=>b.cyl(col,0,0,z*side,r,depth,r,finish,n,[pi/2,0,0]);
 const bead=(col,z,r,t,finish=0)=>b.tor(col,0,0,z*side,r,t,finish,null,44);
 disk(0x111317,0,.365,.245,0,48);
 bead(0x181a1f,.11,.322,.034);
 disk(0x0b0d11,.1,.262,.02);
 disk(0x6b7077,.04,.19,.02,metal,28);
 disk(0x1d2026,.118,.17,.012);
 bead(0xb9bec4,.124,.258,.008,metal);
 bead(0x2c3036,.121,.243,.012,enamel);
 for(let i=0;i<5;i++){
  const a=tau*i/5+.3;
  const radial=(r,q,z)=>[r*cos(q),r*sin(q),side*z];
  for(const d of [-1,1]){
   const p=a+d*.13,q=a+d*.29;
   b.rod(0x2a2e35,radial(.05,p,.12),radial(.25,q,.112),.026,0,7,.017);
   b.rod(0xc9ced4,radial(.06,p,.143),radial(.248,q,.128),.01,metal,5,.006)
  }
 }
 disk(0x16191e,.132,.055,.02,enamel,20);
 b.egg(0x2c7ad6,0,0,.146*side,.026,.026,.006,enamel);
 b.done(wp)
}
x3Trim.done(x3);
x3Lights.visible=true;x3Dark.visible=x3Brake.visible=x3Signal.visible=false;
function animateX3(elapsed,shown){
 const u=streetMat.uniforms;
 x3.visible=shown&&elapsed>=x3Pace[0][0];
 if(!x3.visible){u.suvShade.value=u.suvLight.value=0;return}
 const s=x3Distance(elapsed),p=x3Pose(s);
 x3.position.set(p.x,.005,p.z);x3.rotation.y=p.angle;
 for(const {wheel,front} of x3Wheels){wheel.rotation.z=s/.365;wheel.rotation.y=front?p.steer:0}
 // Brakes on for the garage turn. Lights off a beat after it stops.
 const lit=elapsed<x3Pace.at(-1)[0]+.75;
 x3Lights.visible=lit;x3Dark.visible=!lit;
 x3Brake.visible=lit&&elapsed>32.7;
 x3Signal.visible=lit&&elapsed>32.1&&elapsed<37.6&&mod(elapsed+.21,.65)<.34;
 u.suvPose.value.set(p.x,p.z,-cos(p.angle),sin(p.angle));
 u.suvShade.value=1;u.suvLight.value=lit?1:0
}
