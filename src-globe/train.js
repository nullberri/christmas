// A bend behind Mateo Street. Distances along the rails are also used for
// the couplings, wheel rotation and the positions where steam was released.
const christmasTrain=(()=>{
 const line=group(roofs),radius=56,railHeight=2.34;
 const iron=0x17212a,scarlet=0xd21626,green=0x065344,brass=0xffbb47;
 function onTrack(point,s){
  const a=s/radius;
  point.set(11+radius*sin(a),railHeight,19+radius*(1-cos(a)))
 }
 function place(obj,s){
  onTrack(obj.position,s);
  obj.rotation.y=-s/radius
 }
 const forest=new Batch(),rng=variation(2512);
 const litPines=rearPines.clone();
 litPines.position.set(-10,0,8);
 line.add(litPines);
 forest.box(snowWhite,10,.05,36,88,.22,49);
 for(let i=0;i<13;i++){
  const x=-33+i*6.5;
  forest.round(snowWhite,x,-1,51+rng()*12,16+rng()*6,6+rng()*7,12,powderSnow)
 }
 for(let i=0;i<36;i++){
  const x=-26+i*2.15,z=28+(i%2)*6+rng()*4+.01*(x-11)**2;
  conifer(forest,x,z,5+rng()*7,false)
 }
 for(let i=0;i<15;i++)conifer(forest,-24+rng()*20,10+rng()*8,4+rng()*6,false);
 for(let i=0;i<23;i++){
  const x=-22+i*3.1;
  conifer(forest,x,13+rng()*1.5,2.1+rng()*(x<5?6:2),false)
 }
 for(let i=0;i<17;i++){
  const x=-34+i*1.39;
  conifer(forest,x,17+rng()*5,4+rng()*6,i%6===0)
 }
 forest.done(line);
 // A snow-capped embankment, sleepers and two continuous rails.
 const bed=new Batch();
 function strip(color,width,top,bottom,offset,finish){
  bed.loft(color,Array.from({length:51},(_,i)=>{
   const a=(i*2-50)/radius;
   const point=(d,y)=>[11+(radius-offset-d)*sin(a),y,19+radius-(radius-offset-d)*cos(a)];
   return [point(-width,bottom),point(-width,top),point(width,top),point(width,bottom)]
  }),finish)
 }
 strip(0x594450,2.68,1.8,0,0,masonry);
 strip(snowWhite,2.8,1.96,1.72,0,powderSnow);
 strip(0x5a524c,1.69,2.01,1.95,0,gravel);
 for(const d of [-1,1])strip(0xa8b7c0,.083,railHeight,2.12,d,metal);
 for(let s=-49;s<50;s+=.74){
  const a=s/radius;
  bed.box(0x291b18,11+radius*sin(a),2.08,19+radius*(1-cos(a)),.32,.15,3.08,timber,[0,-a,0]);
  // Snow lingers on most sleepers between the rails and at their ends.
  const k=mod(s*7.31,1),cap=.6+.9*abs(sin(s*3.7));
  if(k<.7)bed.box(snowWhite,11+radius*sin(a),2.165,19+radius*(1-cos(a)),.27,.03,cap,powderSnow,[0,-a,0])
 }
 bed.done(line);
 // Face the portal down the tangent so the last coach can emerge on
 // the curve. The track ends inside the mountain, behind the dark bore.
 const tunnel=group(line),stone=new Batch();
 place(tunnel,-34);
 const arch=new T.Shape();
 arch.moveTo(-5,-2.4);arch.lineTo(-2.7,-2.4);
 arch.lineTo(-2.7,3.35);arch.absarc(0,3.35,2.7,pi,0,true);
 arch.lineTo(2.7,-2.4);arch.lineTo(5,-2.4);
 arch.lineTo(5,7.8);arch.lineTo(-5,7.8);arch.closePath();
 stone.put(new T.ExtrudeGeometry(arch,{depth:11,bevelEnabled:false,curveSegments:12}),
  0x754639,-11,0,0,1,1,1,[0,pi/2,0],brick);
 stone.box(0x080c10,-9.8,3,0,.4,7,6);
 stone.box(snowWhite,-2,7.86,0,4.8,.47,10.6);
 for(const side of [-1,1]){
  stone.round(snowWhite,-8,-2,side*9,10,10,6,powderSnow);
  for(let i=0;i<6;i++)stone.box(0xb59979,.1,2.97-i*.8,side*3.12,.51,.765,.84,masonry);
  stone.box(iron,.35,3.42,side*4.16,.64,1.48,.73,metal);
  stone.box(0xffb444,.68,3.42,side*4.16,.36,1.11,.56,3);
  stone.bulb(.92,3.42,side*4.16,.31,0xffb74a,3.2)
 }
 for(let i=0;i<13;i++){
  const a=(i+.5)*pi/13;
  stone.box(i===6?brass:0xc6aa86,.1,3.35+3.12*sin(a),3.12*cos(a),
   .55,i===6?1.2:.86,.71,masonry,[pi/2-a,0,0]);
  stone.bulb(.44,3.35+2.78*sin(a),2.78*cos(a),.079,0xffcb64,1.9)
 }
 stone.round(snowWhite,-19,-2,0,10,16,13,powderSnow);
 stone.round(snowWhite,-8,7.8,0,6,1.28,6,powderSnow);
 stone.done(tunnel);
 const ridge=new Batch();
 for(let i=-2;i<=2;i++)conifer(ridge,-6+cos(i),i*3.3,6+3*cos(i*2),false);
 ridge.done(group(tunnel,0,8,0));
 const engine=group(line),loco=new Batch();
 const along=[0,0,-pi/2],across=[pi/2,0,0];
 function chassis(b,length){
  b.box(iron,0,1.08,0,length,.44,1.59,metal);
  b.box(scarlet,0,1.31,0,length+.12,.21,2.74,enamel);
  b.box(brass,0,1.45,0,length+.14,.08,2.76,metal);
  b.box(iron,-length*.5-.31,.93,0,.88,.23,.26,metal);
  b.spill(0,-.32,0,length*.81,2,-.9)
 }
 chassis(loco,7.34);
 loco.cyl(green,.81,2.39,0,1.03,5.08,undefined,enamel,24,along);
 for(const x of [-1.54,-.44,.94,2.23,3.31])loco.cyl(brass,x,2.39,0,1.07,.112,undefined,metal,24,along);
 loco.cyl(iron,3.44,2.39,0,.99,.21,undefined,metal,24,along);
 loco.cyl(brass,3.61,2.48,0,.53,.19,undefined,metal,20,along);
 loco.cyl(0xffecac,3.72,2.48,0,.386,.08,undefined,3.4,28,along);
 loco.bulb(3.85,2.48,0,.198,0xffcb61,2.4);
 loco.tor(iron,3.74,2.48,0,.418,.034,metal,[0,pi/2,0],28);
 const garland=new Batch(),front=group(engine,3.61,2.46,0);
 front.rotation.y=pi/2;
 wreath(garland,0,0,0,.773);garland.done(front);
 loco.spill(5.32,-.31,0,4.45,2.88,.99);
 const plowTip=j=>[4.67-.12*abs(j),.19,j*.36];
 for(let j=-4;j<=4;j++)loco.rod(scarlet,[3.64,1.22,j*.32],plowTip(j),.086,enamel);
 loco.line(scarlet,[plowTip(-4),plowTip(0),plowTip(4)],.132,enamel,10);
 for(const j of [-4,0,4])loco.egg(brass,...plowTip(j),.145,.145,.145,metal);
 // Flared stack and brass steam dome.
 loco.cyl(iron,2.58,3.84,0,.36,1.16,.42,metal,28);
 loco.cyl(iron,2.58,4.54,0,.67,.66,.34,metal,28);
 loco.cyl(brass,2.58,4.88,0,.69,.15,undefined,metal,28);
 loco.cyl(0x110f15,2.58,4.96,0,.56,.04,undefined,0,28);
 loco.tor(brass,2.58,4.96,0,.616,.045,metal,across,32);
 for(const [y,r] of [[3.43,.45],[3.51,.421],[4.26,.372]]){
  loco.tor(brass,2.58,y,0,r,.04,metal,across,24)
 }
 for(let j=0;j<12;j++){
  const a=j*pi/6;
  loco.egg(brass,3.524,2.39+.94*cos(a),.94*sin(a),.056,.056,.056,metal)
 }
 loco.cyl(brass,.29,3.65,0,.44,.67,undefined,metal);
 loco.round(brass,.29,3.96,0,.44,.3,.44,metal);
 loco.tor(green,.29,3.84,0,.44,.064,enamel,across,24);
 loco.box(scarlet,-2.58,2.76,0,2.24,2.6,2.82,enamel);
 loco.box(green,-2.58,4.16,0,2.64,.24,3.24,enamel);
 loco.put(new RoundedBoxGeometry(2.64,.21,3.24,2,.103),snowWhite,-2.58,4.31,0);
 loco.box(brass,-1.25,4.104,0,.068,.082,3.19,metal);
 loco.box(green,-1.445,3.96,0,.14,.092,2.83,enamel);
 loco.box(scarlet,-2.58,4.41,0,1.02,.18,1.58,enamel);
 loco.box(snowWhite,-2.58,4.533,0,1.08,.084,1.62);
 for(const side of [-1,1]){
  loco.box(brass,-2.58,3.15,side*1.42,1.62,1.31,.09,metal);
  for(const dx of [-.36,.36])loco.box(0xffaf42,-2.58+dx,3.15,side*1.48,.6,1.07,.05,2.9);
  for(let j=0;j<11;j++)loco.bulb(-3.74+.23*j,4.09,side*1.65,.075,0xffda83,2.2);
  loco.box(brass,-1.44,3.49,side*.89,.081,.94,.837,metal);
  loco.box(0xffbf57,-1.39,3.49,side*.89,.054,.779,.674,2.1);
  loco.box(green,-1.354,3.49,side*.89,.045,.782,.056);
  loco.box(green,-1.35,3.6,side*.89,.045,.054,.686);
  loco.rod(brass,[-1.48,2,side*1.17],[3.2,2,side*1.17],.065,metal);
  for(let j=0;j<10;j++)loco.egg(brass,3.51-j*.54,1.52,side*1.284,.049,.049,.049,metal)
 }
 loco.done(engine);
 const wheels=new Batch(),wheelRadius=.646;
 for(const side of [-1,1]){
  wheels.cyl(iron,0,0,side,wheelRadius,.32,undefined,metal,18,across);
  wheels.cyl(scarlet,0,0,side*1.18,.56,.07,undefined,enamel,18,across);
  for(let j=0;j<4;j++)wheels.box(brass,0,0,side*1.23,1.06,.081,.06,metal,[0,0,j*pi/4]);
  wheels.cyl(brass,0,0,side*1.28,.21,.15,undefined,metal,10,across)
 }
 const axle=wheels.done(engine);
 const drivers=[axle,axle.clone(),axle.clone()];
 drivers.forEach((wheel,i)=>{engine.add(wheel);wheel.position.set(-2.18+2*i,wheelRadius,0)});
 const rods=new Batch();
 for(const side of [-1,1])rods.box(0xffdd90,-.18,0,side*1.36,4.22,.16,.13,metal);
 const linkage=rods.done(engine);
 const coach=group(line),car=new Batch();
 chassis(car,8.3);
 car.box(scarlet,0,2.67,0,8.12,2.35,2.79,enamel);
 car.box(green,0,3.98,0,8.42,.37,3.13,enamel);
 car.put(new RoundedBoxGeometry(8.39,.2,3.13,2,.095),snowWhite,0,4.17,0);
 // Lantern roof. Warm panes between the ribs, with brass sills, snowy
 // shoulders and a pair of ventilators under the flight path.
 car.box(green,0,4.33,0,7.29,.31,1.43,enamel);
 car.box(brass,0,4.484,0,7.33,.047,1.467,metal);
 for(let i=-2;i<=2;i++){
  const x=i*1.055;
  car.box(green,x,4.51,0,1.062,.046,1.381,enamel);
  for(const side of [-1,1]){
   car.box(i%2?0xffcc8e:0xffb77a,x,4.539,side*.304,.905,.028,.51,1.24);
   car.box(green,x,4.566,side*.305,.05,.046,.54,enamel)
  }
  car.box(snowWhite,x+.504,4.565,0,.081,.073,1.42)
 }
 car.box(green,0,4.551,0,5.26,.084,.087,enamel);
 for(const side of [-1,1]){
  car.box(snowWhite,side*3.133,4.535,0,1.016,.105,1.45);
  car.cyl(green,side*3.12,4.55,0,.226,.13,.27,enamel,12);
  car.cyl(brass,side*3.12,4.623,0,.219,.063,.256,metal,12);
  car.egg(snowWhite,side*3.12,4.65,0,.203,.044,.208);
  car.box(brass,0,4.36,side*.72,7.23,.069,.062,metal);
  car.box(snowWhite,0,4.562,side*.677,5.27,.098,.121);
  for(const dx of [-.62,.62])car.cyl(iron,side*2.61+dx,.57,0,.57,2.36,undefined,metal,10,across);
  car.box(brass,0,2.23,side*1.41,8.12,.11,.08,metal);
  for(const x of [-2.62,0,2.62]){
   const swag=Array.from({length:9},(_,i)=>[x-1.31+i*.3275,2.2-.5*sin(pi*i/8),side*1.49]);
   car.line(green,swag,.103);
   for(const [x,y,z] of swag)car.bulb(x,y,z+side*.12,.062,0xffcd55,2)
  }
  for(let i=-3;i<=3;i++){
   car.box(i%2?0xffad44:0xffce72,i*1.11,3,side*1.41,.85,1.18,.09,2.1);
   car.box(green,i*1.11,3,side*1.47,.066,1.2,.06);
   car.bulb(i*1.11,2.87,side*1.49,.121,0xffb544,1.52)
  }
  // Carry the lights up to the snowy eaves for the overhead pass.
  car.box(brass,0,4.216,side*1.54,8.41,.08,.085,metal);
  for(let i=-14;i<=14;i++)car.bulb(.29*i,4.29,side*1.58,.066,i%3?0xffdf89:0xff3526,2.4)
 }
 car.done(coach);
 const cars=[coach,coach.clone(),coach.clone()];
 line.add(...cars);
 // Billboards keep the edge of a plume in view after its centre leaves
 // the frame. Each puff has its own billowing outline and warm underside.
 const steam=shader(`
  attribute vec3 origin;
  attribute float size,age;
  varying vec2 st;
  varying float alpha,life,seed;
  void main(){
   vec4 center=modelViewMatrix*vec4(origin,1.);
   st=position.xy;
   life=age;
   seed=float(gl_InstanceID);
   center.xy+=st*size;
   alpha=smoothstep(1.8,8.,-center.z)*smoothstep(0.,.018,age)*(1.-smoothstep(.21,1.,age));
   gl_Position=projectionMatrix*center;
  }`,`
  uniform sampler2D grain;
  varying vec2 st;
  varying float alpha,life,seed;
  void main(){
   vec2 uv=st*.012+vec2(seed*.19,life*.021);
   float eddy=texture2D(grain,uv).r*.54+texture2D(grain,uv*2.9).g*.32+texture2D(grain,uv*7.).b*.14;
   float radius=length(st)+.63*(eddy-.5);
   float density=(1.-smoothstep(.09,.89,radius))*(1.-smoothstep(.82,1.,length(st)));
   vec3 light=mix(vec3(.33,.42,.6),vec3(.89,.76,.55),smoothstep(-.63,.72,st.y+.24));
   light+=vec3(.51,.22,.048)*exp(-life*11.);
   gl_FragColor=vec4(light*(.69+eddy*.53),alpha*.49*density);
  }`,{grain:{value:grain}},{transparent:true,depthWrite:false});
 const count=30,cloud=new T.InstancedBufferGeometry(),p=V();
 const quad=new T.PlaneGeometry(2,2);
 cloud.setAttribute('position',quad.attributes.position);
 cloud.setIndex(quad.index);
 cloud.instanceCount=count;
 for(const [name,n] of [['origin',3],['size',1],['age',1]]){
  cloud.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(n*count),n).setUsage(T.DynamicDrawUsage))
 }
 const puffs=new T.Mesh(cloud,steam);
 puffs.frustumCulled=false;
 line.add(puffs);
 return t=>{
  const speed=4.65,s=-1+(t-4.15)*speed;
  place(engine,s);
  cars.forEach((car,i)=>place(car,s-8.46-i*8.85));
  const spin=-s/wheelRadius;
  for(const wheel of drivers)wheel.rotation.z=spin;
  linkage.position.set(.32*cos(spin),wheelRadius+.32*sin(spin),0);
  const {origin,size,age}=cloud.attributes;
  for(let i=0;i<count;i++){
   const u=mod(t*7-i,count)/count;
   onTrack(p,s+2.58-u*21);
   // A crosswind carries the plume clear of the tunnel as it rises.
   origin.setXYZ(i,p.x,p.y+4.98+8.4*u+.92*sin(i*7)*u,p.z+u*(-10.5+1.48*sin(i*5)));
   size.setX(i,(.62+u*3.5)*(.99+.23*sin(i*2.3)));
   age.setX(i,u)
  }
  origin.needsUpdate=size.needsUpdate=age.needsUpdate=true;
  return engine.position
 }
})();
