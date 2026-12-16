const vehicle=group(scene),wheels=[];
const envRT=new T.WebGLCubeRenderTarget(256,{type:hdr?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
const probe=new T.CubeCamera(.2,70,envRT);
function lacquer(glass,windshield=false){
 return shader(vp,`
 varying vec3 P,N; uniform samplerCube env; uniform float glass,windshield; uniform vec3 focus;
 float sq(float x){return x*x;}
 void main(){
 vec3 v=normalize(cameraPosition-P),n=normalize(N);vec3 r=reflect(-v,n);
 float f=pow(1.-abs(clamp(dot(v,n),-1.,1.)),4.);
 // Let the reflected street travel across the paint without folding
 // the cube directions all the way over at the far end of Mateo.
 vec3 ray=normalize(r+vec3(.14*sin(focus.x*.97),.015*sin(focus.z),.134*cos(focus.x*.97)));
 vec3 s=textureLod(env,ray,1.45+.69*glass).rgb;
 vec3 c=mix(vec3(.004,.0055,.009),vec3(.005,.014,.024),glass);
 float sky=smoothstep(-.28,.77,r.y);
 float side=1.-abs(n.y);
 c+=vec3(.009,.017,.028)*sky*(.32+.68*side);
 c+=min(s,vec3(1.76,1.24,.84))*(.029+.086*f+.022*glass)*vec3(.78,.89,1.);
 // Long highlights roll across the crown and the shoulder of the doors.
 float y=r.y+.1*r.x;
 float line=exp(-sq((y-.37)*9.))+.33*exp(-sq((y-.72)*5.));
 c+=vec3(.086,.125,.175)*line*(.61+.22*sin(P.x*.98+P.z))*(1.-.6*glass);
 c+=vec3(.124,.172,.226)*f*.37+vec3(.013,.024,.036)*max(0.,r.y)*max(0.,n.y);
 float street=P.x*.98+P.z*1.03+r.x*3.7+r.z*3.15;
 float lamp=pow(max(0.,cos(street)),18.)*exp(-sq((y-.19)*4.1));
 c+=vec3(.182,.099,.042)*lamp*(.32+.68*side);
 if(glass>.5){
  c=c*vec3(.59,.81,.95)+vec3(.001,.002,.004);
  c+=vec3(.008,.013,.019)*smoothstep(.88,1.38,P.y);
  // A soft row of warm transom lights crosses the blue smoked glass.
  float band=r.y-.48+.16*r.x+.035*sin(street);
  float bays=smoothstep(.08,.61,cos(2.74*street));
  c+=vec3(.052,.033,.018)*exp(-sq(band*7.))*(.32+.68*bays);
  c+=vec3(.041,.058,.088)*exp(-sq((r.y-.91+.082*r.x)*14.));
 }
 // The dashboard shades the lower glass. Keep the warm street reflections
 // softer here so the highlight on the hood stops at the windshield seal.
 if(windshield>.5){
  float shade=smoothstep(.97,1.34,P.y);
  c=c*vec3(.43,.58,.66)*(.42+.58*shade)+vec3(.002,.009,.016)*(.6+shade);
 }
 gl_FragColor=vec4(c,1.);}`,{env:{value:envRT.texture},glass:{value:glass?1:0},windshield:{value:windshield?1:0}},{side:T.DoubleSide})
}
const black=lacquer(false),smoke=lacquer(true);
// Horizontal stations, hood / canopy, shoulder height, half width, glass half width.
const S=[
 [-2.305,.62,.56,.49,.39],[-2.286,.668,.588,.61,.45],[-2.23,.71,.62,.747,.53],[-2.1,.771,.667,.823,.63],[-1.91,.831,.731,.866,.697],
 [-1.64,.898,.796,.896,.746],[-1.39,.948,.836,.902,.783],[-1.25,.974,.854,.9,.798],[-1.13,1.008,.867,.898,.807],
 [-1.03,1.049,.874,.897,.798],[-.83,1.131,.878,.892,.759],[-.46,1.278,.893,.889,.714],[-.18,1.365,.905,.886,.683],
 [.10,1.418,.922,.89,.667],[.4,1.433,.94,.892,.661],[.65,1.418,.953,.894,.662],[.88,1.387,.968,.9,.67],
 [1.12,1.342,.985,.903,.69],[1.38,1.278,1.002,.904,.71],[1.61,1.217,1.018,.9,.734],
 [1.82,1.164,1.03,.893,.752],[2.04,1.118,1.035,.891,.752],[2.24,1.098,1.03,.89,.742]];
const centers=[-1.365,1.385];
// The painted flank is one continuous surface. Cutting out a wheel well
// changes its lower boundary, not the shape of the shoulder above it.
function flankWidth(w,flank,y){
 const t=clamp((y-.14)/(flank-.14));
 return w-.012+.021*step(t,.12,.76)-.014*step(t,.76,1)
  -.012*Math.exp(-(((t-.17)/.092)**2))+.012*Math.exp(-(((t-.06)/.056)**2))
}
function section(x){
 let i=0;while(i<S.length-2&&S[i+1][0]<x)i++;
 const a=S[i],b=S[i+1],j=S[max(i-1,0)],k=S[min(i+2,S.length-1)],h=b[0]-a[0],t=clamp((x-a[0])/h);
 let [,roof,belt,w,u]=a.map((v,n)=>mix(v,b[n],sm(t))+h*t*(1-t)*((1-t)*(b[n]-j[n])/(b[0]-j[0])-t*(k[n]-v)/(k[0]-a[0])));
 let dx=min(...centers.map(c=>abs(c-x))),lift=dx<.402?.349+sqrt(.402**2-dx**2):.14+.025*max(0,abs(x)-1.5);
 let flank=belt-.012;
 let bottom=lift;
 const panel=t=>{
  // Keep each character line level up to the cut. Feeding the arch
  // height into every row would warp the reflections at both jambs.
  const y=max(mix(.14,flank,t),bottom+.002*t);
  return [flankWidth(w,flank,y),y]
 };
 let edge=roof-min(.047,(roof-belt)*.38);
 return [[0,roof],[u*.54,roof-.009],[u*.89,edge+.012],[u,edge],[u+.021,edge-.014],
 [mix(u,w,.7),mix(edge,belt,.66)],[w-.034,belt+.02],[w-.023,belt],panel(.986),panel(.91),
 panel(.76),panel(.32),panel(.16),panel(.062),panel(0),[w-.101,bottom+.002],[0,.155]]
}
function surface(p,rows,mat){
 let geo=new T.BufferGeometry(),xyz=[],normals=[],ids=[],n=rows[0].length;
 // Follow the two surface tangents so uneven station spacing doesn't
 // introduce triangular highlights in the black paint.
 rows.forEach((row,i)=>row.forEach((v,j)=>{
  xyz.push(...v);let k=i*n+j;if(i*j)ids.push(k-n-1,k-n,k,k-n-1,k,k-1);
  let along=V(...(rows[i+1]||row)[j]).sub(V(...(rows[i-1]||row)[j]));
  let across=V(...(row[j+1]||v)).sub(V(...(row[j-1]||v)));
  normals.push(along.cross(across))
 }));
 // Where a row pinches to a point the tangents vanish and the normal would
 // be zero. The shader turns that into NaN, which the floor reflection
 // smears into a dark speck, so borrow the neighbouring normals there.
 normals=normals.map((v,k)=>{
  if(v.lengthSq()>1e-12)return v.clone().normalize();
  let i=Math.floor(k/n),j=k%n,sum=V(0,0,0);
  for(let [di,dj] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[-1,1],[1,-1]]){
   let q=normals[(i+di)*n+j+dj];
   if(j+dj>=0&&j+dj<n&&q&&q.lengthSq()>1e-12)sum.add(q.clone().normalize())
  }
  return sum.lengthSq()>1e-12?sum.normalize():V(0,1,0)
 }).flatMap(v=>v.toArray());
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 geo.setIndex(ids);return mesh(p,geo,mat)
}
let stations=S.map(x=>x[0]);
for(let x=-2.3;x<2.24;x+=.041)stations.push(x);
for(let p of centers)for(let s of [-1,1])for(let d of [.38,.39,.397,.401,.40199,.4021])stations.push(p+s*d);
// Densify the rounded bumper where the lamp wraps around the nose.
for(let i=1;i<38;i++)stations.push(-2.305+i*.006);
stations=[...new Set(stations)].sort((a,b)=>a-b);
// Rear centerline from the hatch lip down to the diffuser. Wrap each
// contour around the corners and blend it into the rear quarter panels.
const rearProfile=[
 [2.24,1.058,.763],[2.226,1.022,.775],[2.208,.953,.784],[2.203,.889,.789],
 [2.216,.71,.796],[2.236,.66,.799],[2.272,.57,.805],[2.29,.444,.806],
 [2.286,.353,.801],[2.27,.265,.793],[2.245,.194,.78],[2.205,.17,.735]
];
function rearArc(z,w){let a=z/w;return .04*a*a+.08*a**10}
function rearPoint(y,z,offset=0){
 let i=1;while(i<rearProfile.length-1&&y<rearProfile[i][1])i++;
 let [x1,y1,w1]=rearProfile[i-1],[x2,y2,w2]=rearProfile[i],f=clamp((y-y1)/(y2-y1));
 return [mix(x1,x2,f)-rearArc(z,mix(w1,w2,f))+offset,y,z]
}
function bodyPoint(x,i){
 let [z,y]=section(x)[i];
 if(x<=1.82){
  let tuck=step(-x,1.8,2.305)*step(.52-y,0,.38);
  return [x+.033*tuck,y+.022*tuck,z-.029*tuck*min(1,z/.4)]
 }
 let t=(x-1.82)/.42;
 if(i<4)return [x-t*rearArc(z,.763),y,z];
 if(i===16)return [x-.035*t,.155,0];
 let [end,h,w]=rearProfile[i-4];
 return [mix(1.82,end-rearArc(w,w),t),mix(y,h,sm(t)),mix(z,w,t*t)]
}
// Share vertices along the center of the hood, roof and glass.
function bodySurface(xs,count,mat,dy=0){
 return surface(vehicle,xs.map(x=>{
  let half=Array.from({length:count},(_,i)=>bodyPoint(x,i));
  return half.slice(1).reverse().concat(half.map(([a,b,c])=>[a,b,-c])).map(([a,b,c])=>[a,b+dy,c])
 }),mat)
}
const shell=bodySurface(stations,17,black);
// A tangent along a nearly vertical arch can be almost parallel to the
// cross section. Differentiate the uncut panel at fixed height instead.
function flankAt(x,y){
 const s=section(x),belt=s[7][1];
 return flankWidth(s[7][0]+.023,belt-.012,y)
}
for(const [row,x] of stations.entries()){
 if(x< -1.9||x>1.82)continue;
 const normal=shell.geometry.attributes.normal;
 for(let i=9;i<=14;i++){
  const y=section(x)[i][1],eps=.002;
  const dx=flankAt(x+eps,y)-flankAt(x-eps,y);
  const dy=flankAt(x,y+eps)-flankAt(x,y-eps);
  for(const side of [-1,1]){
   const n=V(-dx,-dy,2*eps*side).normalize();
   const idx=row*33+16-side*i;
   const weight=step(x,-1.9,-1.8)*(1-step(x,1.79,1.82));
   n.lerp(V().fromBufferAttribute(normal,idx),1-weight).normalize();
   normal.setXYZ(idx,n.x,n.y,n.z)
  }
 }
}
const lip=Array.from({length:5},(_,i)=>bodyPoint(2.24,i));
const rearRows=rearProfile.map(([x,y,w])=>Array.from({length:41},(_,i)=>rearPoint(y,w*(1-i/20))));
rearRows.unshift(rearRows[0].map(([x,y,z])=>{
 let i=1;while(i<4&&abs(z)>lip[i][2])i++;
 let [a,b,c]=lip[i-1],[d,e,f]=lip[i],u=clamp((abs(z)-c)/(f-c));
 return [mix(a,d,u),mix(b,e,u),z]
}));
const rearShell=surface(vehicle,rearRows,black);
// Match normals across the shared rear corners.
for(let side of [-1,1])rearProfile.forEach((_,i)=>{
 const a=shell.geometry.attributes.normal,b=rearShell.geometry.attributes.normal;
 let j=a.count-17-side*(4+i),k=(i+1)*rearRows[0].length+(side>0?0:rearRows[0].length-1);
 let normal=V().fromBufferAttribute(a,j).add(V().fromBufferAttribute(b,k)).normalize();
 a.setXYZ(j,...normal.toArray());b.setXYZ(k,...normal.toArray())
});
const fascia=new T.MeshBasicMaterial({color:0x0b0e14,side:T.DoubleSide});
const trim=new Batch(), beams=new Batch(),tails=new Batch();
{
 let xs=stations.filter(x=>x>=.98&&x<2.055);bodySurface(xs,3,smoke,.0045);
 for(let x of [xs[0],xs.at(-1)]){
  const edge=[2,1,0,1,2].map((i,j)=>{
   let [a,b,c]=bodyPoint(x,i);return [a,b+.005,j<2?-c:c]
  });
  trim.line(0x0c1016,edge,.009)
 }
 for(let side of [-1,1])trim.line(0x151820,xs.map(x=>{let [a,b,c]=bodyPoint(x,2);return [a,b+.004,c*side]}),.009)
}
// Bow the base of the glass forward between the two hood creases.
const hoodEnd=-1.13;
function windshieldRow(center,edge,lift){
 return Array.from({length:25},(_,i)=>{
  let u=1-i/12,x=mix(center,edge,u*u),s=section(x),z=s[2][0]*u;
  let j=abs(z)<s[1][0]?0:1,[a,b]=s[j],[c,d]=s[j+1];
  return [x,mix(b,d,(abs(z)-a)/(c-a))+lift,z]
 })
}
const cowl=windshieldRow(-1.29,hoodEnd,.008);
const windshieldRows=Array.from({length:33},(_,i)=>{
 let t=i/32;
 return windshieldRow(mix(-1.234,-.176,t),mix(hoodEnd+.035,-.135,t),.007)
});
surface(vehicle,[cowl,windshieldRows[0]],new T.MeshBasicMaterial({color:0x080c10,side:T.DoubleSide}));
surface(vehicle,windshieldRows,lacquer(true,true));
trim.line(0x080b10,cowl,.009);
trim.line(0x10151c,windshieldRows.at(-1),.008);
for(let i of [0,24])trim.line(0x10151c,[cowl[i],...windshieldRows.map(row=>row[i])],.01);
for(let side of [-1,1]){
 let point=(x,i,off=0,dy=0)=>{let a=section(x)[i];return [x,a[1]+dy,side*(a[0]+off)]};
 let glassAt=(x,y)=>{let k=section(x),t=clamp((y-k[7][1])/(k[4][1]-k[7][1]));return [x,y,side*(mix(k[7][0],k[4][0],t)+.014+.01*sin(pi*t))]};
 for(let [lo,hi,front] of [[-1.056,.17,true],[.253,1.533,false]]){
  let xs=Array.from({length:29},(_,i)=>mix(lo,hi,i/28));
  let rows=xs.map(x=>{let q=section(x),b=q[7][1]+.018,top=q[4][1]-.032;
   if(front)b+=.06*clamp((-x-.66)/.396);
   else b+=.079*clamp((x-1.17)/.36)**1.5;
   return [0,.42,.77,1].map(t=>glassAt(x,mix(b,max(b+.006,top),t)))
  });
  surface(vehicle,rows,smoke);for(let j of [0,3])trim.line(0x151a20,rows.map(row=>row[j]),.012);
  for(let n of front?[0,6,28]:[0,21,28])trim.line(0x0c1016,rows[n],n===6?.01:.018);
 }
 // Panel gaps follow the sill and meet the wheel opening instead of
 // ending midway through a reflection on the rear door.
 for(let [x,dx] of [[-.859,-.048],[.207,.036]]){
  const seq=[7,8,9,10,11,12,13,14].map((j,i)=>point(x+dx*i/7,j,.004));
  trim.line(0x040708,seq,.0055)
 }
 const panel=(x,y,lift=.004)=>[x,y,side*(flankAt(x,y)+lift)];
 const doorEdge=[[1.494,.985],[1.442,.919],[1.313,.862],[1.157,.784],[1.055,.673],[.958,.518],[.93,.32],[.918,.158]];
 trim.sweep(0x040708,doorEdge.map(([x,y])=>panel(x,y)),.0055,0,5,18);
 trim.sweep(0x32373d,[panel(-.91,.6),panel(.24,.633),panel(.92,.673)],.004,metal,5,12);
 trim.box(0x10141a,.046,.146,side*.879,1.87,.061,.032);
 trim.egg(0x0e0f11,...panel(.079,.766),.107,.022,.018);
 trim.box(0x55555a,...panel(.079,.767,.022),.132,.009,.006,metal);
 trim.line(0x111418,[[1.385,.997,side*.883],[1.503,1.008,side*.884]],.012);
 trim.rod(0x161a1e,[-.683,.88,side*.857],[-.612,.968,side*1.014],.04);
 mesh(vehicle,new RoundedBoxGeometry(.245,.123,.177,3,.052),black,-.638,.998,1.024*side);
 trim.box(0xb7b7b1,-.687,1.0,side*1.109,.107,.007,.005);
 for(let x of centers){
  const arch=[[x+.402,.159]];
  for(let i=0;i<=44;i++){
   const a=pi*i/44;arch.push([x+.402*cos(a),.349+.402*sin(a)])
  }
  arch.push([x-.402,.159]);
  const lip=arch.map(([X,Y])=>[X,Y,side*(flankAt(X,Y)+.001)]);
  surface(vehicle,lip.map(([a,b,c])=>[[a,b,c],[a,b,c-.207*side]]),fascia);
  trim.sweep(0x131820,lip,.016,0,7,58);
  trim.sweep(0x373b42,lip.slice(1,-1).map(([X,Y,Z])=>[X,Y+.007,Z+side*.013]),.004,metal,5,46);
  const wp=group(vehicle,x,.349,.778*side);wheels.push(wp);
  const wheel=new Batch();
  const disk=(col,z,r,depth,finish=0,n=36)=>wheel.cyl(col,0,0,z*side,r,depth,r,finish,n,[pi/2,0,0]);
  const bead=(col,z,r,t,finish=0)=>wheel.tor(col,0,0,z*side,r,t,finish,null,44);
  disk(0x121419,0,.347,.166,0,48);
  bead(0x181b20,.072,.307,.041);
  bead(0x262930,.107,.301,.006);
  bead(0x0e1013,.105,.273,.011);
  disk(0x0c1015,.097,.258,.019);
  disk(0x454952,.103,.201,.012,metal);
  disk(0x191a20,.111,.154,.014);
  bead(0x868a91,.113,.252,.009,metal);
  bead(0x393b43,.111,.233,.012,enamel);
  // Five pairs of swept spokes, machined on the outer face.
  for(let i=0;i<5;i++){
   const a=tau*i/5+.17;
   const radial=(r,b,z)=>[r*cos(b),r*sin(b),side*z];
   for(const d of [-1,1]){
    const p=a+d*.184,q=a+d*.394+.066;
    wheel.rod(0x252932,radial(.044,p,.114),radial(.242,q,.107),.029,0,7,.019);
    wheel.rod(0x969ba2,radial(.056,p,.138),radial(.242,q,.122),.011,metal,5,.007)
   }
   wheel.egg(0x9b9a9a,...radial(.047,a,.141),.008,.008,.008,metal)
  }
  disk(0x171b21,.127,.063,.024,enamel,20);
  bead(0x939393,.141,.03,.004,metal);
  wheel.done(wp)
 }
 let sym=a=>a.map(([x,y,z])=>[x,y,z*side]);
 // Each lens is a strip of the actual fender. Interpolate between
 // adjacent rows on the skin and offset by millimetres along its normal.
 const onSkin=(x,k,lift)=>{
  const i=Math.floor(k),f=k-i;
  const sample=(u,j)=>V(...bodyPoint(u,j));
  const at=u=>sample(u,i).lerp(sample(u,i+1),f);
  const along=at(min(-1.8,x+.002)).sub(at(max(-2.305,x-.002)));
  const across=sample(x,i+1).sub(sample(x,i));
  const p=at(x).addScaledVector(across.cross(along).normalize(),lift);
  return [p.x,p.y,p.z*side]
 };
 const lensX=stations.filter(x=>x<=-1.88);
 const lampPath=(x,t,lift)=>{
  const edge=step(x,-2.24,-1.84);
  return onSkin(x,mix(4.18+edge,8.38-2.74*edge,t),lift)
 };
 surface(vehicle,lensX.map(x=>[0,.2,.43,.67,.9,1].map(t=>lampPath(x,t,.0025))),fascia);
 const running=lensX.map(x=>lampPath(x,.79,.007));
 const hook=lensX.filter(x=>x> -2.25).map(x=>lampPath(x,.14,.006));
 for(const [line,r] of [[running,.009],[hook,.0055]]){
  trim.line(0x658298,line,r,metal);
  beams.line(0xcdeaff,line,r+.001,3.6)
 }
 for(const x of [-2.293,-2.242,-2.154]){
  const p=lampPath(x,.49,.009);
  beams.bulb(...p,.054,0xb8eaff,1.51)
 }
 const marker=[[-1.813,.407],[-1.793,.505]].map(([x,y])=>[x,y,side*(flankAt(x,y)-.002)]);
 trim.rod(0x421c0e,...marker,.013);
 beams.rod(0xff720b,...marker.map(([x,y,z])=>[x,y,z+side*.005]),.01,1.8);
 // Hood shut line and raised outer crease.
 let hood=stations.filter(x=>x>=-2.23&&x<=hoodEnd).map(x=>point(x,2,0,.003));
 trim.line(0x090d12,hood,.005);
 trim.line(0x373d45,hood.map(([x,y,z])=>[x,y+.004,z-side*.021]),.004,-1);
 const rearLine=(y,start,end)=>Array.from({length:17},(_,i)=>rearPoint(y,side*mix(start,end,i/16),.01));
 let lens=rearLine(.947,0,.78).concat(sym([[2.036,.952,.829],[1.965,.966,.865]]));
 trim.line(0x520d13,lens,.018);
 tails.line(0xff0501,lens.map(([x,y,z])=>[x+.013,y,z+side*.004]),.012,2.6);
 tails.bulb(2.13,.95,.749*side,.083,0xff1508,1.12);
 trim.rod(0x080a10,lens.at(-1),[1.906,.756,side*.895],.027,0,7,.002);
 trim.line(0x030509,[rearPoint(.891,.604*side,.006),rearPoint(.744,.601*side,.006),
  rearPoint(.718,.591*side,.006),...rearLine(.71,.563,0)],.006);
 trim.line(0x751017,rearLine(.282,.508,.718),.012);
}
surface(vehicle,Array.from({length:16},(_,i)=>{
 let [x,y,z]=bodyPoint(-2.305,i);
 return [[x,y,-z],[-2.312,y,0],[x,y,z]]
}),black);
const front=group(vehicle,-2.314,0,0);front.rotation.y=-pi/2;
const nose=new Batch();
mesh(front,new RoundedBoxGeometry(1.13,.184,.183,3,.047),black,0,.275,-.079);
for(let k=0;k<4;k++)nose.box(0x272c32,0,.219+.039*k,.016,1.037-.04*k,.009,.011);
nose.line(0x727982,[[-.512,.196,.016],[-.543,.209,.016],[-.54,.238,.016],[-.473,.348,.016],[-.418,.361,.016],[.418,.361,.016],[.473,.348,.016],[.54,.238,.016],[.543,.209,.016],[.512,.196,.016]],.012,-1);
nose.line(0xa6abb0,[[-.512,.196,.015],[-.42,.187,.018],[.42,.187,.018],[.512,.196,.015]],.016,-1);
nose.box(0x030509,0,.543,.009,1.09,.046,.022);
function badge(b,x,y,z,w,h){b.line(0xcfd1d2,Array.from({length:25},(_,i)=>[x+w*cos(tau*i/24),y+h*sin(tau*i/24),z]),.0039,-1)}
badge(nose,0,.597,.019,.056,.033);badge(nose,0,.597,.02,.014,.032);badge(nose,0,.61,.02,.041,.012);nose.done(front);
// Smoked tail panel and the sculpted lower insert around the plate.
function rearInsert(rows){
 return surface(vehicle,rows.map(([y,w])=>Array.from({length:41},(_,i)=>rearPoint(y,w*(1-i/20),.006))),fascia)
}
rearInsert([[1.058,.763],[1.022,.775],[.953,.784],[.889,.789]]);
for(let side of [-1,1]){
 surface(vehicle,[
  [rearPoint(1.058,.763,.006),[2.074,1.053,.799],[2.007,1.018,.846],[1.958,.97,.865]],
  [rearPoint(1.022,.775,.006),[2.066,1.014,.816],[2.002,.997,.856],[1.948,.963,.871]],
  [rearPoint(.953,.784,.006),[2.044,.948,.831],[1.989,.94,.865],[1.938,.94,.878]],
  [rearPoint(.889,.789,.006),[2.038,.889,.844],[1.973,.89,.877],[1.929,.886,.887]]
 ].map(row=>row.map(([x,y,z])=>[x,y,side*z])),fascia)
}
rearInsert([[.46,.353],[.444,.405],[.353,.479],[.302,.526],[.296,.694],[.265,.753],[.228,.765],[.213,.743]]);
trim.line(0x464c50,Array.from({length:33},(_,i)=>rearPoint(.21,.75*(i/16-1),.008)),.008,-1);
trim.done(vehicle);
const runningLights=group(vehicle);beams.done(runningLights);tails.done(runningLights);
const plate=stamp(vehicle,'65Y AFM',.51,.135,2.296,.34,0,178,'#362117','Arial','#ffeac0');
plate.rotation.set(.12,pi/2,0,'YXZ');
stamp(vehicle,'P   R   I   U   S',.55,.065,2.218,.823,0,86,'#73787f','Arial').rotation.y=pi/2;

function indicator(side){
 const lamps=group(vehicle),b=new Batch();
 b.line(0xff8108,Array.from({length:10},(_,i)=>rearPoint(.906,side*(.554+.025*i),.017)),.014,4.6);
 b.bulb(2.142,.909,.748*side,.098,0xff8208,1.7);
 b.bulb(-1.8,.47,(flankAt(-1.8,.47)+.019)*side,.051,0xff9008,1.22);
 b.done(lamps);lamps.visible=false;
 return lamps
}
const rightSignal=indicator(-1),leftSignal=indicator(1),braking=group(vehicle);
braking.visible=false;
const brakeStrip=new Batch();
brakeStrip.box(0xff0801,1.91,1.15,0,.055,.021,.73,4);
brakeStrip.bulb(1.94,1.157,0,.116,0xff1809,1.5);
brakeStrip.done(braking);
