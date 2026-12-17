import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// A blue BMW X3 (G01, M Sport) crosses Molino while the Prius waits at the
// stop line, then turns into the garage and takes the end bay to the left of
// Santa's sleigh. Garage coordinates. The nose points along local -x.
// A scene-level group like the Prius and the sleigh, in district coordinates,
// so it can follow them into the snow globe.
const x3=group(scene),x3Wheels=[],x3Axles=[-1.432,1.432],x3TireRadius=.365;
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
 vec3 c=vec3(.006,.033,.116)*(.42+.97*moon+.33*max(0.,n.y))+vec3(.012,.01,.008)*bounce*warm;
 c+=vec3(.006,.023,.071)*sky*(.4+.6*side);
 vec3 s=textureLod(env,r,1.32).rgb;
 c+=min(s,vec3(1.6,1.2,.9))*(.038+.11*f)*vec3(.65,.83,1.);
 float y=r.y+.1*r.x;
 float line=exp(-sq((y-.37)*9.))+.33*exp(-sq((y-.72)*5.));
 c+=vec3(.069,.139,.272)*line*(.6+.24*sin(P.x*.98+P.z));
 c+=vec3(.094,.154,.27)*f*.45;
 c+=vec3(.27,.38,.51)*pow(max(0.,dot(r,normalize(vec3(-.49,.85,.39)))),82.);
 c*=.52+.48*smoothstep(.18,.68,P.y);
 float street=P.x*.98+P.z*1.03+r.x*3.7+r.z*3.15;
 c+=vec3(.11,.07,.04)*pow(max(0.,cos(street)),18.)*exp(-sq((y-.19)*4.1))*(.32+.68*side)*warm;
 gl_FragColor=vec4(c,1.);}`,{env:{value:envRT.texture}},{side:T.DoubleSide});
const x3Glass=lacquer(true),x3Screen=lacquer(true,true);

// Model coordinates are metres. Keep the construction meshes local and
// combine the fixed trim, running lights and each switched circuit once.
{
const trim=new Batch(),on=new Batch(),off=new Batch(),stop=new Batch(),signal=new Batch();
const satin=0x939ba8,black=0x080b11,rubber=0x101217;
const range=(a,b,n)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n));
const pair=[-1,1];
const scratch=new T.Group();
function panel(batch,col,rows,e=0){
 const obj=surface(scratch,rows,solid);
 batch.put(obj.geometry,col,0,0,0,1,1,1,null,e);
 scratch.remove(obj)
}
// A set of cross sections above the shoulder. Each gives the station,
// crown height, shoulder height, half width and outer edge of the roof.
const sections=[
 [-2.30,.975,.947,.879,.70],[-2.25,.999,.95,.898,.712],[-2.12,1.023,.955,.914,.725],
 [-1.89,1.047,.965,.925,.74],[-1.46,1.073,.979,.93,.763],[-1.15,1.089,.991,.923,.778],
 [-1.01,1.102,.995,.921,.78],[-.93,1.138,.997,.92,.775],[-.67,1.301,1,.918,.738],
 [-.35,1.491,1.005,.916,.698],[-.14,1.593,1.01,.915,.672],[-.012,1.623,1.012,.914,.659],
 [.31,1.645,1.017,.912,.659],[.93,1.65,1.027,.918,.658],[1.43,1.64,1.042,.93,.653],
 [1.84,1.621,1.059,.925,.643],[1.98,1.606,1.066,.918,.635],[2.038,1.566,1.07,.915,.636],
 [2.133,1.41,1.079,.91,.667],[2.251,1.193,1.093,.898,.712],[2.295,1.15,1.097,.887,.718],
 [2.34,1.125,1.098,.875,.72]];
function section(x){
 let i=0;while(i<sections.length-2&&sections[i+1][0]<x)i++;
 const a=sections[i],b=sections[i+1],j=sections[max(i-1,0)],k=sections[min(i+2,sections.length-1)];
 const h=b[0]-a[0],t=clamp((x-a[0])/h);
 return a.map((v,n)=>mix(v,b[n],sm(t))+h*t*(1-t)*((1-t)*(b[n]-j[n])/(b[0]-j[0])-t*(k[n]-v)/(k[0]-a[0])))
}
// Centreline of each bumper and hatch, from the hood shut line down.
// The same profile and corner radius locate every lens, inlet and seam.
const nose=[
 [.947,-2.30,.879],[.922,-2.316,.89],[.866,-2.323,.9],[.787,-2.32,.904],
 [.703,-2.316,.902],[.634,-2.328,.9],[.593,-2.347,.901],[.538,-2.353,.9],
 [.493,-2.349,.896],[.445,-2.34,.89],[.395,-2.333,.884],[.342,-2.334,.879],
 [.307,-2.351,.872],[.27,-2.345,.866],[.26,-2.337,.859],
 [.249,-2.323,.85],[.216,-2.24,.81]];
const tail=[
 [1.098,2.34,.875],[1.075,2.352,.889],[1.035,2.349,.898],[.997,2.342,.9],
 [.962,2.312,.9],[.89,2.303,.899],[.786,2.31,.893],[.702,2.32,.89],
 [.633,2.323,.885],[.593,2.306,.882],[.572,2.337,.887],[.539,2.382,.89],
 [.479,2.393,.889],[.413,2.378,.88],[.364,2.344,.87],[.296,2.319,.846],
 [.223,2.265,.803]];
function profile(end,y){
 let i=1;while(i<end.length-1&&y<end[i][0])i++;
 const [a,x,w]=end[i-1],[b,u,v]=end[i],t=clamp((y-a)/(b-a));
 return [mix(x,u,t),mix(w,v,t)]
}
const corner=(z,w)=>.058*z*z+.199*(z/w)**6;
function face(end,y,z,d=0){
 const [x,w]=profile(end,y),s=end===nose?-1:1;
 // Stamp the plate recess into the hatch. At the front, project the
 // intake shoulders while tucking in the chin above the splitter.
 const inset=s>0?.036*(1-step(abs(z),.24,.43))*step(y,.654,.769)*(1-step(y,.925,.99))
  :step(abs(z),.419,.635)*(1-step(abs(z),.788,.91))*(
   .024*(1-step(y,.32,.41))-.037*step(y,.31,.49)*(1-step(y,.57,.693)));
 return [x+s*(d-corner(z,w)-inset),y,z]
}
const archR=.423,tireR=x3TireRadius;
function flank(x,y){
 const [,,belt,w]=section(x),h=belt-y;
 // Crease through the handles, recessed lower doors and sill return.
 return w+.013*step(h,0,.052)-.018*step(h,.064,.132)+.015*step(h,.13,.31)
  -.048*(1-step(y,.315,.50))+.029*(1-step(y,.276,.352))-.043*(1-step(y,.209,.26))
}
function sidePoint(x,y,s,d=0){
 let z=flank(x,y),a=x;
 if(x< -1.87||x>1.89){
  const end=x<0?nose:tail,limit=x<0?-1.87:1.89,t=clamp((x-limit)/(end[0][1]-limit));
  const [,w]=profile(end,y);
  a=mix(limit,face(end,y,w)[0],t);
  // Keep the tangent at the bumper corner as it rounds onto the flank.
  const outer=flank(limit,y),slope=-abs(a-limit)/(.116*w+1.194/w);
  z=mix(outer,w,sm(t))-slope*t*t*(1-t)
 }
 return [a,y,s*(z+d)]
}
// A small crown, paired bonnet swages fading into the cowl, then a
// convex glasshouse. At each end the top rows turn around the corners.
function crown(x){
 const [,y,belt,w,u]=section(x),span=y-belt;
 const f=step(x,-2.3,-2.05)*(1-step(x,-1.1,-.955)),r=step(x,-.97,-.55)*(1-step(x,2.1,2.3));
 const height=min(span*.45,.048),edge=y-height,base=belt+min(.058,span*.24);
 const zGlass=w-mix(.028,.062,r);
 const top=[[0,y],[u*.32,y-.1*height],[u*.47,y-.18*height+.012*f],
  [u*.54,y-.24*height+.013*f],[u*.61,y-.32*height-.004*f],[u*.84,y-.49*height],
  [u*.955,y-.74*height],[u,edge],[u+.02,edge-min(.021,.07*span)],
  [mix(u,zGlass,.5)+.022*r,mix(edge,base,.5)],[zGlass,base],
  [mix(zGlass,w,.6),mix(base,belt,.63)],[w,belt]];
 const fade=clamp((-x-1.87)/.43)-clamp((x-1.89)/.45);
 return top.map(([z,h],i)=>i===12?sidePoint(x,h,1):[x+corner(z,w)*fade,h,z])
}
function glassEdge(x,y,s,lift=.006){
 const a=crown(x);
 let i=8;while(i<12&&y<a[i][1])i++;
 const [u,v,w]=a[i-1],[j,k,l]=a[i],f=clamp((v-y)/(v-k));
 return [mix(u,j,f),y,s*(mix(w,l,f)+lift)]
}
const ring=(points,dy=0)=>points.slice(1).reverse().concat(points.map(([x,y,z])=>[x,y,-z])).map(([x,y,z])=>[x,y+dy,z]);
const sorted=xs=>xs.sort((a,b)=>a-b).filter((x,i)=>!i||x-xs[i-1]>.0001);
const stations=sorted([...sections.map(row=>row[0]),...range(-2.3,2.34,52)]);
const flankStations=sorted([...stations.filter(x=>x< -1.87||x>1.89),...range(-.96,.96,16),
 ...x3Axles.flatMap(c=>range(0,pi,36).map(a=>c+archR*cos(a)))]);
surface(x3,stations.map(x=>ring(crown(x))),x3Paint);
for(const end of [nose,tail]){
 const rows=end.map(([y,,w])=>range(-1,1,44).map(t=>face(end,y,w*t)));
 // Shared outer corners. The extra row covers the gentle crown above
 // the shut line without drawing a flat cap across the whole car.
 const lip=ring(crown(end[0][1])).reverse();
 rows.unshift(rows[0].map(([x,y,z])=>{
  let i=1;while(i<lip.length-1&&lip[i][2]<z)i++;
  const a=lip[i-1],b=lip[i],t=clamp((z-a[2])/(b[2]-a[2]));
  return [mix(a[0],b[0],t),mix(a[1],b[1],t),z]
 }));
 surface(x3,rows,x3Paint);
 trim.sweep(black,rows[1],.004,0,5,32)
}
for(const s of pair){
 const rows=flankStations.map(x=>{
  const [,,h]=section(x),end=x<0?nose:tail;
  const f=x<0?clamp((-x-1.87)/.43):clamp((x-1.89)/.45);
  const d=min(...x3Axles.map(c=>abs(c-x)));
  const arch=d<=archR+1e-6?tireR+sqrt(max(0,archR**2-d*d)):.21;
  // One row for each point in both bumper profiles, including the
  // sharp crease immediately above the side skirt.
  const base=[h,h-.035,h-.059,h-.08,h-.127,h-.193,.698,.566,.494,.422,.356,.316,.29,.27,.251,.231,.21];
  return base.map((y,i)=>sidePoint(x,max(i?mix(y,end[i][0],f):h,arch+.0002*(16-i)),s))
 });
 const side=surface(x3,rows,x3Paint);
 // Differentiate the uncut door at fixed height so the moving cutout
 // cannot bend the reflections into a fan over the tire.
 const norm=side.geometry.attributes.normal;
 rows.forEach((row,i)=>row.forEach(([x,y],j)=>{
  if(x< -1.87||x>1.89)return;
  const h=.002;
  const n=V(flank(x-h,y)-flank(x+h,y),flank(x,y-h)-flank(x,y+h),s*2*h).normalize();
  norm.setXYZ(i*row.length+j,-s*n.x,-s*n.y,-s*n.z)
 }));
 for(const c of x3Axles){
  // Give the rolled fender its own concentric loops. A rectangular
  // door grid undersamples the narrow highlight at the top of the arch.
  const loops=[-.155,-.1,-.05,...range(0,pi,36),pi+.05,pi+.1,pi+.155].map(t=>{
   const a=max(0,min(pi,t));
   return [[-.006,.004],[0,.023],[.01,.031],[.032,.03],[.054,.015],[.079,.004],[.092,-.002]]
    .map(([dr,d])=>sidePoint(c+(archR+dr)*cos(a),tireR+(archR+dr)*sin(a)-abs(a-t),s,d))
  });
  surface(x3,loops,x3Paint);
  const arch=loops.map(row=>row[0]);
  surface(x3,arch.map(([x,y,z])=>[[x,y,z],[x,y,s*.55],[c,.216,s*.55]]),fascia);
  trim.sweep(rubber,arch.map(([x,y,z])=>[x,y,z-s*.005]),.009,0,4,36)
 }
}
trim.box(black,.02,.208,0,4.05,.037,1.28);

// Glazing follows the actual crown, including its sweep into the D pillars.
for(const [lo,hi,material] of [[-.972,-.107,x3Screen],[2.022,2.257,x3Glass]]){
 const rows=[lo,...stations.filter(x=>x>lo+.004&&x<hi-.004),hi]
  .map(x=>ring(crown(x).slice(0,8),.005));
 surface(x3,rows,material);
 for(const row of [rows[0],rows.at(-1)])trim.sweep(black,row,.011,0,5,22);
 for(const s of pair)trim.sweep(black,rows.map(r=>r[s>0?0:r.length-1]),.009,0,5,21)
}
// The rear window turns up sharply above the shoulder. Its upper edge
// starts to drop well before the spoiler, leaving a substantial D pillar.
function windowBounds(x){
 const p=crown(x),lo=p[10][1]+.009+.066*step(x,1.68,1.952);
 const hi=min(p[7][1]-.039,lo+.67*(x+.844),1.543-.08*step(x,1.47,1.75)-max(0,x-1.74)*1.45);
 return [lo,max(lo,hi)]
}
for(const s of pair){
 const rows=[-.844,...range(-.8,1.83,41),1.875,1.917,1.938,1.949,1.952].map(x=>{
  const [a,b]=windowBounds(x);
  return range(a,b,5).map(y=>glassEdge(x,y,s,.009))
 });
 surface(x3,rows,x3Glass);
 const surround=rows.map(r=>r[0]).concat(rows.slice().reverse().map(r=>r.at(-1)),[rows[0][0]]);
 trim.sweep(black,surround,.014,enamel,6,91);
 trim.sweep(satin,surround.map(([x,y,z])=>[x,y,s*.012+z]),.004,metal,5,93);
 for(const [a,b,slant] of [[.189,.323,.044],[1.319,1.386,-.089],[1.389,1.422,-.089]]){
  const points=range(a,b,3).map(x=>range(0,1,5).map(t=>{
   const u=x+slant*t,[low,high]=windowBounds(u);
   return glassEdge(u,mix(low,high,t),s,.016)
  }));
  panel(trim,black,points,enamel);
  trim.sweep(0x404656,points[0],.003,metal,4,6)
 }
 // Shut lines, recessed pulls and the vent behind the front wheel.
 for(const path of [[[-.931,1.052],[-.94,.883],[-.946,.68],[-.911,.276]],
  [[.263,1.073],[.274,.92],[.308,.635],[.322,.276]],
  [[1.356,1.104],[1.314,.935],[1.232,.823],[1.069,.676],[.998,.558],[.961,.317]]]){
  const line=[glassEdge(...path[0],s,.003)];
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[u,v]=path[i];
   for(const t of range(0,1,Math.ceil((b-v)/.023)).slice(1)){
    const x=mix(a,u,t),y=mix(b,v,t);
    const radius=Math.hypot(x-x3Axles[1],max(0,y-tireR));
    const lift=.003+.03*(1-step(radius,archR+.029,archR+.08));
    line.push(y>section(x)[2]?glassEdge(x,y,s,.002):sidePoint(x,y,s,lift))
   }
  }
  trim.sweep(0x121929,line,.0037,0,5,28)
 }
 for(const x of [.028,1.125]){
  const y=section(x)[2]-.046,[,,z]=sidePoint(x,y,s);
  trim.egg(0x0b1829,x,y-.008,z,.088,.031,.011);
  trim.round(0x214679,x,y+.004,z+.012*s,.092,.021,.023,enamel);
  trim.rod(satin,[x-.068,y+.009,z+s*.028],[x+.071,y+.009,z+s*.028],.004,metal,5)
 }
 const vent=[[-.914,.71],[-.839,.719],[-.803,.473],[-.81,.419]];
 panel(trim,0x0d141c,[[[-.917,.716],[-.839,.719]],[[-.881,.559],[-.821,.569]],[[-.81,.419],[-.803,.473]]]
  .map(r=>r.map(([x,y])=>sidePoint(x,y,s,.013))));
 trim.sweep(satin,vent.map(([x,y])=>sidePoint(x,y,s,.017)),.009,metal,5,12,.003);
 for(const [i,col] of [0x5eb7eb,0x164699,0xbf1d29,0xd6dce2].entries()){
  const [x,y,z]=sidePoint(-.89+.013*i,.795,s,.005);
  trim.box(col,x,y,z,i===3?.021:.012,.021,.007,metal,[0,0,-.26])
 }
 const sill=range(-.994,.997,19).map(x=>sidePoint(x,.262,s,.007));
 trim.sweep(0x141923,sill,.026,0,6,24);
 trim.sweep(0x717887,sill.map(([x,y,z])=>[x,y+.013,z+s*.023]),.008,metal,5,24);
 // Mirror foot, black lower housing, silver cap, reflector and repeater.
 trim.rod(black,glassEdge(-.721,1.109,s),[-.675,1.124,s*1.031],.032,enamel,7,.024);
 trim.round(black,-.671,1.156,s*1.018,.083,.059,.127,enamel);
 trim.round(0x8d97a6,-.683,1.18,s*1.022,.075,.063,.121,metal);
 trim.round(0x314252,-.604,1.167,s*1.021,.014,.049,.098,metal);
 const blinker=[[-.75,1.154,s*.962],[-.759,1.155,s*1.035],[-.732,1.152,s*1.111],[-.686,1.151,s*1.145]];
 trim.sweep(satin,blinker,.005,metal,5,10);
 if(s<0)signal.sweep(0xff9015,blinker,.008,4,5,10);
 const rail=range(.005,1.966,22).map(x=>{
  const [a,y,z]=crown(x)[5];
  return [a,y+.008+.034*step(x,0,.247)*(1-step(x,1.735,1.966)),s*(z+.023)]
 });
 trim.sweep(0x191d26,rail,.019,enamel,7,32);
 trim.sweep(0x3b414c,rail.map(([x,y,z])=>[x,y+.014,z]),.005,metal,5,28);
 trim.sweep(black,range(-2.3,-.978,29).map(x=>{
  const [a,b,z]=crown(x)[6];return [a,b+.002,s*z]
 }),.0035,0,5,32)
}
// Panoramic roof, shark fin, projecting roof spoiler and stop strip.
const roof=range(.032,1.49,18).map(x=>ring(crown(x).slice(0,6),.004));
surface(x3,roof,x3Glass);
for(const r of [roof[0],roof[10],roof.at(-1)])trim.sweep(black,r,.006,0,4,12);
for(const s of pair){
 surface(x3,[[1.593,1.629,.026],[1.73,1.622,.032],[1.696,1.714,.008],[1.661,1.686,.006],[1.593,1.629,.026]]
  .map(([x,y,z])=>[[x,y,0],[x,y,s*z]]),x3Paint);
 surface(x3,[[1.593,1.629,.026],[1.661,1.686,.006],[1.696,1.714,.008],[1.73,1.622,.032]]
  .map(([x,y,z])=>[[x,y,s*z],[1.68,1.63,s*.03]]),x3Paint)
}
const spoiler=range(-1,1,26).map(t=>{
 const z=.674*t,x=2.195-.064*t*t,y=1.612-.042*t*t;
 return [[1.878,y+.009,z],[2.017,y+.005,z],[x-.012,y,z],[x,y-.01,z],[x-.003,y-.033,z],[x-.02,y-.041,z]]
});
surface(x3,spoiler,x3Paint);
panel(trim,black,spoiler.map(r=>[r.at(-1),[2.016,r[5][1]-.023,r[0][2]]]));
const stopLine=spoiler.slice(8,19).map(r=>r[4]);
trim.sweep(0x74060d,stopLine,.009,enamel,5,10);
stop.sweep(0xff1006,stopLine,.011,3,5,10);

// Turn the tire, bead and alloy barrel from their cross sections. The
// steering knuckle carries the caliper, only the rim and tire spin.
for(const s of pair)for(const c of x3Axles){
 const knuckle=group(x3,c,tireR,.804*s),wheel=group(knuckle);
 x3Wheels.push({wheel,knuckle,front:c<0});
 const b=new Batch();
 const disk=(color,z,r,h,finish=0,n=36)=>b.cyl(color,0,0,s*z,r,h,r,finish,n,[pi/2,0,0]);
 const lathe=(col,profile,e=0,count=48)=>panel(b,col,range(0,s*tau,count)
  .map(a=>profile.map(([r,z])=>[cos(a)*r,sin(a)*r,s*z])),e);
 lathe(0x18191d,[[.232,-.117],[.324,-.118],[.353,-.106],[.364,-.084],[.365,.082],
  [.361,.095],[.347,.113],[.317,.124],[.291,.124],[.268,.116],[.253,.111]]);
 lathe(0x26272b,[[.315,.124],[.312,.126],[.308,.124]],0,44);
 lathe(0x171a21,[[.26,.117],[.238,.12],[.232,.095],[.232,-.081]],enamel);
 disk(0x090b10,-.083,.246,.01);
 disk(0x515560,.036,.198,.018,metal);
 disk(0x252731,.05,.104,.02);
 const caliper=new Batch();
 caliper.egg(0x10459d,c<0?.167:-.167,0,.063*s,.041,.084,.022,enamel);
 caliper.done(knuckle);
 lathe(0xbac1cc,[[.262,.115],[.258,.124],[.251,.124],[.245,.115]],metal);
 for(const a of range(.25,tau+.25,5).slice(0,5)){
  const v=(r,t,z)=>[r*cos(a)-t*sin(a),r*sin(a)+t*cos(a),z*s];
  for(const d of pair){
   // Each fork swells at the hub, breaks at the rim and has a bright
   // cut edge down one side and a darker pocket down the other.
   const fork=[[.033,.012,.019,.131],[.088,.018,.021,.141],[.181,.042,.02,.138],
    [.229,.058,.024,.128],[.248,.065,.022,.114]];
   panel(b,0x555c68,fork.map(([r,t,w,z])=>[
    v(r,d*(t-w),.08),v(r,d*(t-w),z-.008),v(r,d*(t+w),z-.007),v(r,d*(t+w),.075)
   ]),metal);
   panel(b,0xc0c4ca,fork.map(([r,t,w,z])=>[
    v(r,d*(t-w*.93),z-.007),v(r,d*(t-w*.59),z),v(r,d*(t+w*.22),z-.001),v(r,d*(t+w*.55),z-.007)
   ]),metal)
  }
  const [x,y,z]=v(.05,0,.14);
  b.cyl(0x151a20,x,y,z,.009,.009,.009,0,6,[pi/2,0,0])
 }
 disk(0x757d88,.123,.066,.026,metal,24);
 disk(0x090b10,.14,.038,.008,enamel,24);
 b.done(wheel)
}

// Fit inlaid parts to the actual stamping. Each column specifies its
// lateral position, lower edge and upper edge in the straight-on view.
function strip(batch,col,at,columns,d,e=0,n=2){
 const rows=[];
 for(let i=1;i<columns.length;i++){
  const a=columns[i-1],b=columns[i];
  const steps=Math.ceil((b[0]-a[0])/.035);
  for(let j=i===1?0:1;j<=steps;j++){
   const [z,l,h]=a.map((v,k)=>mix(v,b[k],j/steps));
   rows.push(range(l,h,n).map(y=>at(z,y,d)))
  }
 }
 panel(batch,col,rows,e);
 return rows.map(r=>r[0]).concat(rows.slice().reverse().map(r=>r.at(-1)),[rows[0][0]])
}
for(const s of pair){
 const front=(z,y,d)=>face(nose,y,s*z,d);
 const line=(points,d)=>points.map(([z,y])=>front(z,y,d));
 // Kidney grilles. The outside edge sweeps up and out. Give the
 // polished surround a dark gasket and the vanes a machined leading edge.
 const kidney=[[.027,.713,.854],[.037,.679,.885],[.058,.657,.9],[.09,.65,.906],
  [.279,.651,.908],[.328,.66,.904],[.355,.675,.898],[.384,.711,.883],
  [.409,.791,.858],[.411,.823,.843]];
 const surround=strip(trim,0x04060b,front,kidney,.012,0,7);
 trim.sweep(black,surround,.019,0,5,36);
 trim.sweep(0xbec6d2,surround.map(([x,y,z])=>[x-.014,y,z]),.012,metal,6,40);
 for(let k=0;k<9;k++){
  const z=.057+.038*k,lo=.66+.056*step(z,.272,.367),hi=.9-.021*step(z,.3,.376);
  const vane=range(lo,hi,6).map(y=>front(z+.012*step(y,lo,hi),y,.023+.008*sin(pi*(y-lo)/(hi-lo))));
  trim.sweep(0x303540,vane,.011,metal,5,5);
  trim.sweep(0x858b99,vane.map(([x,y,z])=>[x-.009,y,z-s*.003]),.005,metal,4,5)
 }
 // A single tapered lens over two projectors and their angular light
 // guides. The brow and indicator follow the sweep onto the front wing.
 const lens=[[.452,.824,.859],[.47,.8,.887],[.509,.78,.894],[.586,.766,.901],
  [.71,.772,.912],[.79,.797,.917],[.837,.823,.914],[.878,.862,.903],[.897,.881,.888]];
 const seal=strip(trim,0x141d2e,front,lens,.012,enamel,5);
 trim.sweep(black,seal,.008,0,5,43);
 const bottom=line([[.469,.82],[.512,.785],[.59,.772],[.705,.779],[.779,.8],[.833,.84]],.022);
 trim.sweep(0x8793a0,bottom,.005,metal,5,19);
 for(const z of [.562,.702]){
  const h=z>.65?.837:.828;
  const lensRows=range(-1,1,9).map(t=>{
   const a=.039*sqrt(max(0,1-t*t));
   return range(-a,a,4).map(y=>front(z+.045*t,h+y,.023+.008*(1-t*t)*(1-(y/.04)**2)))
  });
  panel(trim,0x3d516a,lensRows,metal);
  const led=line([[-.059,.03],[-.054,-.012],[-.034,-.04],[.032,-.04],[.054,-.013],[.064,.032]]
   .map(([o,y])=>[z+o,y+h]),.032);
  trim.sweep(0x43546c,led.map(([x,y,z])=>[x+.01,y,z]),.011,metal,5,11);
  on.sweep(0xe1eeff,led,.008,2.65,5,12);
  off.sweep(0xbdc9d6,led,.008,metal,5,12);
  on.egg(0xcde2ff,...front(z,h,.034),.005,.011,.013,2.4)
 }
 const brow=line([[.475,.874],[.563,.882],[.676,.891],[.762,.899],[.796,.897],[.842,.88]],.026);
 on.sweep(0xe6f4ff,brow,.007,2.65,5,24,.004);
 off.sweep(0xb4becb,brow,.007,metal,5,24,.004);
 const indicator=line([[.801,.818],[.836,.848],[.854,.878]],.024);
 trim.sweep(0x78442b,indicator,.007,enamel,5,8);
 if(s<0){
  signal.sweep(0xff8005,indicator,.01,4.2,5,9);
  signal.bulb(...front(.836,.853,.039),.071,0xff8206,1.85)
 }
 // Recesses either side of the central apron. A bright L wraps the
 // outboard edge of the inset, below the narrow fog lamp.
 const inlet=[[.519,.369,.406],[.56,.354,.488],[.606,.339,.567],[.644,.335,.596],
  [.737,.338,.604],[.812,.35,.599],[.837,.379,.577],[.844,.457,.546]];
 const bezel=[[.47,.312,.367],[.5,.299,.452],[.56,.297,.569],[.621,.294,.634],
  [.735,.3,.647],[.816,.306,.638],[.863,.356,.596],[.874,.446,.539]];
 strip(trim,0x212739,front,bezel,.007,enamel,10);
 const lip=strip(trim,black,front,inlet,.015,0,8);
 trim.sweep(0x11161f,lip,.009,enamel,5,32);
 for(const y of [.373,.406,.439,.472]){
  trim.sweep(0x333943,range(.6+(y-.373)*.3,.808,9).map(z=>front(z,y,.023)),.005,0,4,9)
 }
 trim.sweep(0xa0a7b2,line([[.589,.494],[.686,.499],[.79,.5],[.81,.483],[.816,.374]],.031),.011,metal,6,19);
 const fog=line([[.654,.544],[.703,.546],[.76,.549],[.801,.548]],.019);
 trim.sweep(0x78818a,fog,.014,metal,6,9);
 on.sweep(0xfff4d8,fog.map(([x,y,z])=>[x-.013,y,z]),.006,1.72,5,10);
 const skirt=line([[.477,.293],[.58,.292],[.69,.299],[.776,.308],[.836,.317],[.863,.351]],.013);
 trim.sweep(0x343b49,skirt,.01,metal,5,16);
 strip(trim,0x142d5a,front,[[.531,.35,.357],[.558,.339,.424],[.579,.337,.447],[.611,.334,.381],[.656,.332,.334]],.025,enamel,5)
}
{
 const front=(z,y,d)=>face(nose,y,z,d);
 const half=[[0,.325,.589],[.31,.326,.589],[.375,.342,.582],[.427,.382,.56],[.463,.493,.531]];
 const inlet=strip(trim,0x07090c,front,half.slice(1).reverse().map(([z,y,h])=>[-z,y,h]).concat(half),.013,0,10);
 trim.sweep(0x242831,inlet,.012,enamel,5,46);
 // Staggered mesh in the lower air dam.
 for(let j=0;j<4;j++){
  const y=.358+.031*j,w=.356+.017*j;
  for(const sign of pair){
   const zigzag=range(-w,w,37).map((z,i)=>front(z,y+sign*((i+j)%4<2?.016:.005),.023));
   panel(trim,0x333740,zigzag.map(([x,h,z])=>[[x,h-.0025,z],[x,h+.0025,z]]))
  }
 }
 trim.box(0x0b0d12,-2.377,.532,0,.03,.133,.478);
 trim.box(0x434651,-2.395,.534,0,.009,.112,.45);
 trim.box(0x181c22,-2.366,.389,0,.02,.087,.136,enamel);
 const splitter=range(-.85,.85,46).map(z=>front(z,.257+.03*step(abs(z),.46,.81),.01));
 trim.sweep(0x181b23,splitter,.023,0,6,44)
}

// Wrap a continuous pair of L-shaped tail lamps around the quarter
// panels. Beyond the corner, measure along the side of the body.
for(const s of pair){
 const rear=(z,y,d)=>{
  const [,w]=profile(tail,y),arc=z/.9;
  const side=step(z,.69,.918);
  const [x,,u]=arc<=1?face(tail,y,w*arc):sidePoint(2.34-(z-.9)*1.91,y,1);
  return [x+d*(1-side),y,s*(u+d*side)]
 };
 const path=(a,d)=>a.map(([z,y])=>rear(z,y,d));
 const shape=[[.337,.978,.988],[.36,.941,1.013],[.487,.918,1.025],[.558,.878,1.034],
  [.615,.859,1.039],[.739,.855,1.048],[.817,.858,1.052],[.879,.876,1.053],
  [.92,.899,1.048],[.993,.946,1.032],[1.042,.993,1.005]];
 const perimeter=strip(trim,0x640411,rear,shape,.012,enamel,7);
 trim.sweep(0x320612,perimeter,.006,0,5,56);
 const core=[[.41,.965,.992],[.513,.952,1.001],[.62,.92,1.004],[.826,.923,1.01],
  [.908,.937,1.012],[.975,.978,1.009]];
 strip(trim,0x260917,rear,core,.019,enamel,3);
 const upper=path([[.373,.995],[.49,1.004],[.602,1.012],[.719,1.018],[.809,1.022],
  [.883,1.022],[.92,1.021],[.997,1.008]],.026);
 const lower=path([[.391,.961],[.49,.951],[.542,.936],[.604,.902],[.649,.893],[.745,.893],
  [.822,.896],[.882,.914],[.913,.93],[.957,.959],[1.011,.994]],.027);
 for(const [batch,col,e] of [[on,0xff1006,2.16],[off,0xbf1120,enamel]]){
  batch.sweep(col,upper,.009,e,5,30);
  batch.sweep(col,lower,.013,e,6,33,.007)
 }
 const stopBand=[[.563,.951,.982],[.62,.934,.984],[.773,.934,.987],[.873,.94,.991],[.917,.956,.995],[.956,.981,.996]];
 strip(stop,0xff0c04,rear,stopBand,.029,2.78,3);
 stop.bulb(...rear(.72,.951,.044),.092,0xff1708,1.12);
 const repeater=path([[.398,.981],[.56,.984],[.712,.99],[.853,.994],[.89,.994],[.941,.995]],.033);
 trim.sweep(0x70212b,repeater,.006,enamel,5,28);
 if(s<0){
  signal.sweep(0xff8906,repeater,.012,4.4,5,29);
  signal.bulb(...rear(.715,.991,.042),.084,0xff8c0d,1.75)
 }
 const seam=path([[.653,1.094],[.661,1.045],[.662,.995],[.663,.918],[.665,.856],[.663,.714],
  [.647,.649],[.585,.614],[.5,.603],[.32,.598],[0,.598]],.006);
 trim.sweep(black,seam,.004,0,5,37);
 trim.sweep(black,path([[.661,1.04],[.662,.998],[.665,.92],[.666,.864]],.038),.003,0,5,9);
 const reflector=[[.684,.619,.632],[.706,.615,.642],[.804,.628,.647],[.849,.643,.653]];
 strip(trim,0x33050b,rear,reflector,.006,0);
 strip(trim,0xb40d14,rear,reflector,.011,enamel);
 const diffuser=[[0,.227,.361],[.371,.23,.36],[.464,.231,.384],[.529,.237,.406],
  [.735,.246,.41],[.8,.26,.394],[.84,.274,.355],[.865,.305,.324]];
 const edge=strip(trim,0x24272c,rear,diffuser,.014,0,5);
 trim.sweep(0x1a1c24,edge,.009,0,5,43);
 trim.sweep(0x434750,path([[0,.322],[.26,.324],[.409,.338],[.471,.356]],.025),.007,metal,5,18);
 const z=.621*s;
 trim.cyl(black,2.254,.303,z,.077,.143,.077,0,20,[0,0,pi/2]);
 trim.cyl(satin,2.307,.303,z,.056,.067,.06,metal,20,[0,0,pi/2]);
 trim.cyl(0x040508,2.34,.303,z,.046,.006,.046,0,20,[0,0,pi/2]);
 trim.tor(0xb9bec6,2.34,.303,z,.051,.006,metal,[0,pi/2,0],20)
}
trim.box(black,2.284,.846,0,.021,.176,.364);
trim.box(0x10131b,2.306,.947,0,.04,.023,.397);
trim.egg(black,2.272,1.209,-.115,.027,.029,.044);
trim.sweep(black,[[2.27,1.212,-.115],[2.264,1.232,.057],[2.255,1.224,.33]],.012,0,6,13);
trim.rod(0x171b20,[2.276,1.207,-.115],[2.271,1.234,.083],.016,enamel,6,.01);
const plate=stamp(x3,'9XMS325',.307,.146,2.298,.844,0,247,'#1d2c63','Arial','#efece4');
plate.rotation.y=pi/2;plate.material.color.setScalar(.52);
const state=stamp(x3,'California',.166,.037,2.3,.899,0,174,'#b8212b','Georgia');
state.rotation.y=pi/2;state.material.color.setScalar(.55);
for(const [text,z,w] of [['X3',.514,.127],['sDrive30i',-.506,.223]]){
 const tag=stamp(x3,text,w,.049,...face(tail,.757,z,.008),text==='X3'?364:191,'#d8dce5','Arial');
 tag.rotation.y=pi/2-Math.sign(z)*.146;tag.material.color.setScalar(.73)
}
// One shared roundel texture for the nose, tailgate and four centre caps.
const can=document.createElement('canvas');can.width=can.height=128;
const g=can.getContext('2d');
for(const [r,col] of [[64,'#d7dce1'],[59,'#080a0f'],[42,'#e8ebef']]){
 g.fillStyle=col;g.beginPath();g.arc(64,64,r,0,tau);g.fill()
}
for(const a of [0,pi]){
 g.fillStyle='#247ad6';g.beginPath();g.moveTo(64,64);g.arc(64,64,40,a,a+pi/2);g.fill()
}
g.fillStyle='#fff';g.textAlign='center';g.font='bold 17px Arial';
for(const [i,ch] of [...'BMW'].entries()){
 g.save();g.translate(64,64);g.rotate((i-1)*.68);g.fillText(ch,0,-44);g.restore()
}
const tex=new T.CanvasTexture(can);tex.colorSpace=T.SRGBColorSpace;
const badge=new T.MeshBasicMaterial({map:tex,color:0xcdcdcd,transparent:true});
function roundel(p,r,x,y,z,yaw,tilt=0){
 mesh(p,new T.CircleGeometry(r,24),badge,x,y,z).rotation.set(tilt,yaw,0,'YXZ')
}
roundel(x3,.044,2.355,1.045,0,pi/2);
roundel(x3,.044,-2.247,1.003,0,-pi/2,-1.21);
for(const {wheel,knuckle} of x3Wheels){
 const s=Math.sign(knuckle.position.z);
 roundel(wheel,.032,0,0,s*.146,s===1?0:pi)
}
trim.done(x3);on.done(x3Lights);off.done(x3Dark);stop.done(x3Brake);signal.done(x3Signal);
// All fixed surfaces were built in car space. Draw each finish once,
// keeping the articulated wheels and switched lamps independent.
for(const mat of [x3Paint,x3Glass,fascia]){
 const parts=x3.children.filter(o=>o.material===mat);
 mesh(x3,mergeGeometries(parts.map(o=>o.geometry)),mat);
 x3.remove(...parts)
}
}
x3Lights.visible=true;x3Dark.visible=x3Brake.visible=x3Signal.visible=false;
function animateX3(elapsed,shown){
 const u=streetMat.uniforms;
 x3.visible=shown&&elapsed>=x3Pace[0][0];
 if(!x3.visible){u.suvShade.value=u.suvLight.value=0;return}
 const s=x3Distance(elapsed),p=x3Pose(s);
 x3.position.set(p.x,.005,p.z);x3.rotation.y=p.angle;
 for(const {wheel,knuckle,front} of x3Wheels){wheel.rotation.z=s/x3TireRadius;knuckle.rotation.y=front?p.steer:0}
 // Brakes on for the garage turn. Lights off a beat after it stops.
 const lit=elapsed<x3Pace.at(-1)[0]+.75;
 x3Lights.visible=lit;x3Dark.visible=!lit;
 x3Brake.visible=lit&&elapsed>32.7;
 x3Signal.visible=lit&&elapsed>32.1&&elapsed<37.6&&mod(elapsed+.21,.65)<.34;
 u.suvPose.value.set(p.x,p.z,-cos(p.angle),sin(p.angle));
 u.suvShade.value=1;u.suvLight.value=lit?1:0
}
