const vehicle=group(scene),wheels=[];
const envRT=new T.WebGLCubeRenderTarget(256,{type:hdr?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
const probe=new T.CubeCamera(.2,70,envRT);
function lacquer(glass){
 return shader(vp,`
 varying vec3 P,N; uniform samplerCube env; uniform float glass,time; uniform vec3 focus;
 void main(){
 vec3 v=normalize(cameraPosition-P),n=normalize(N);vec3 r=reflect(-v,n);
 float f=pow(1.-abs(clamp(dot(v,n),-1.,1.)),4.);
 vec3 s=textureCube(env,normalize(r+vec3(.042*focus.x,0.,.19*sin(focus.x*.42))),2.).rgb;
 vec3 c=mix(vec3(.005,.006,.009),vec3(.008,.017,.021),glass);
 c+=min(s,vec3(1.31,.91,.52))*(.038+f*.16+glass*.034);
 float y=r.y+.11*r.x;
 float edge=pow(max(0.,1.-abs(y-.33)*6.),2.)+.28*pow(max(0.,1.-abs(y-.68)*3.),2.);
 c+=vec3(.11,.135,.16)*edge*(.75+.25*sin(P.x*2.));
 c+=vec3(.14,.18,.19)*f*.36+vec3(.019,.023,.032)*max(0.,r.y)*max(0.,n.y);
 c+=vec3(.9,.47,.13)*.029*pow(max(0.,cos(r.x*7.+P.x*1.44)),25.)*(.3+.7*abs(r.z));
 gl_FragColor=vec4(c,1.);}`,{env:{value:envRT.texture},glass:{value:glass?1:0}},{side:T.DoubleSide})
}
const black=lacquer(false),smoke=lacquer(true);
// Horizontal stations, hood / canopy, shoulder height, half width, glass half width.
const S=[
 [-2.305,.57,.55,.49,.39],[-2.286,.628,.571,.61,.45],[-2.23,.681,.59,.747,.53],[-2.1,.73,.63,.823,.63],[-1.91,.80,.715,.866,.697],
 [-1.64,.856,.80,.896,.746],[-1.39,.901,.835,.902,.783],[-1.13,.933,.853,.898,.807],
 [-1.03,.965,.854,.897,.798],[-.83,1.063,.852,.892,.759],[-.46,1.247,.869,.889,.714],[-.18,1.363,.88,.886,.683],
 [.10,1.419,.891,.89,.667],[.4,1.433,.902,.892,.661],[.65,1.418,.915,.894,.662],[.88,1.38,.93,.9,.67],
 [1.12,1.312,.947,.903,.69],[1.38,1.214,.961,.904,.71],[1.61,1.12,.975,.894,.734],
 [1.9,1.006,.945,.88,.76],[2.09,.955,.923,.838,.74],[2.22,.927,.899,.795,.706],[2.27,.895,.863,.685,.62]];
const centers=[-1.365,1.385];
function section(x){
 let i=0;while(i<S.length-2&&S[i+1][0]<x)i++;
 const a=S[i],b=S[i+1],j=S[max(i-1,0)],k=S[min(i+2,S.length-1)],h=b[0]-a[0],t=clamp((x-a[0])/h);
 let [,roof,belt,w,u]=a.map((v,n)=>mix(v,b[n],sm(t))+h*t*(1-t)*((1-t)*(b[n]-j[n])/(b[0]-j[0])-t*(k[n]-v)/(k[0]-a[0])));
 let dx=min(...centers.map(c=>abs(c-x))),lift=dx<.402?.349+sqrt(.402**2-dx**2):.14+.025*max(0,abs(x)-1.5);
 let flank=belt+.014*cos(x*4.5);
 let bottom=lift;
 const midY=(y)=>bottom+max(0,flank-bottom)*y;
 let edge=roof-min(.047,(roof-belt)*.29);
 return [[0,roof],[u*.54,roof-.009],[u*.89,edge+.012],[u,edge],[u+.021,edge-.014],
 [mix(u,w,.7),mix(edge,belt,.66)],[w-.034,belt+.02],[w-.023,belt],[w-.006,flank-.008],[w+.003,midY(.91)],
 [w+.009,midY(.76)],[w-.012,midY(.32)],[w-.024,midY(.16)],[w-.006,midY(.062)],[w-.012,bottom],[w-.101,bottom+.002],[0,.155]]
}
function surface(p,rows,mat){
 let geo=new T.BufferGeometry(),xyz=[],ids=[],n=rows[0].length;
 rows.forEach((row,i)=>row.forEach((v,j)=>{xyz.push(...v);let k=i*n+j;if(i*j)ids.push(k-n-1,k-n,k,k-n-1,k,k-1)}));
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setIndex(ids);geo.computeVertexNormals();return mesh(p,geo,mat)
}
let stations=S.map(x=>x[0]);
for(let x=-2.3;x<2.27;x+=.041)stations.push(x);
for(let p of centers)for(let s of [-1,1])for(let d of [.38,.39,.397,.401,.40199,.4021])stations.push(p+s*d);
stations.sort((a,b)=>a-b);
const trim=new Batch(), beams=new Batch(),tails=new Batch();
for(let side of [-1,1]){
 let point=(x,i,off=0,dy=0)=>{let a=section(x)[i];return [x,a[1]+dy,side*(a[0]+off)]};
 let surf=(xs,inds,mat,dz=0,dy=0)=>surface(vehicle,xs.map(x=>inds.map(i=>point(x,i,dz,dy))),mat);
 surf(stations,Array.from({length:17},(_,i)=>i),black);
 for(let [lo,hi] of [[-1.074,-.143],[.98,1.917]]){
  let xs=stations.filter(x=>x>=lo&&x<hi);surf(xs,[0,1,2],smoke,0,.0045);
  trim.line(0x151820,xs.map(x=>point(x,2,0,.004)),.009);
 }
 let glassAt=(x,y)=>{let k=section(x),t=clamp((y-k[7][1])/(k[4][1]-k[7][1]));return [x,y,side*(mix(k[7][0],k[4][0],t)+.014+.01*sin(pi*t))]};
 for(let [lo,hi,front] of [[-.922,.17,true],[.253,1.533,false]]){
  let xs=Array.from({length:29},(_,i)=>mix(lo,hi,i/28));
  let rows=xs.map(x=>{let q=section(x),b=q[7][1]+.018,top=q[4][1]-.032;
   if(front)b+=.057*clamp((-x-.66)/.262);
   else b+=.079*clamp((x-1.17)/.36)**1.5;
   return [0,.42,.77,1].map(t=>glassAt(x,mix(b,max(b+.006,top),t)))
  });
  surface(vehicle,rows,smoke);for(let j of [0,3])trim.line(0x151a20,rows.map(row=>row[j]),.012);
  for(let n of front?[0,6,28]:[0,21,28])trim.line(0x0c1016,rows[n],n===6?.01:.018);
 }
 for(let [x,dx] of [[-.859,-.048],[.207,.036],[1.514,.17]]){
  let k=section(x);let seq=[7,8,9,10,11,12,13].map((j,i)=>point(x+dx*i/6,j,.005));
  if(x>1)seq=seq.slice(0,4);trim.line(0x040708,seq,.006);
 }
 trim.line(0x32373d,[[-.91,.6,side*.903],[.24,.633,side*.902],[.92,.673,side*.908]],.006);
 trim.box(0x10141a,.046,.146,side*.87,1.87,.061,.032);
 trim.egg(0x0e0f11,.079,.766,.906*side,.107,.022,.022);trim.box(0x55555a,.079,.767,.928*side,.132,.009,.006);
 trim.rod(0x161a1e,[-.683,.88,side*.857],[-.612,.968,side*1.014],.04);
 mesh(vehicle,new RoundedBoxGeometry(.245,.123,.177,3,.052),black,-.638,.998,1.024*side);
 trim.box(0xb7b7b1,-.687,1.0,side*1.109,.107,.007,.005);
 for(let x of centers){
  let pts=[];for(let i=0;i<=32;i++){let a=i*pi/32;pts.push([x+.395*cos(a),.349+.395*sin(a),side*.903])}
  trim.line(0x14181d,pts,.022);trim.line(0x313135,pts.map(([x,y,z])=>[x,y+.012,z]),.006);
  const wp=group(vehicle,x,.349,.824*side);wheels.push(wp);let wheel=new Batch();
  wheel.cyl(0x101216,0,0,0,.347,.192,.347,0,42,[pi/2,0,0]);wheel.tor(0x101215,0,0,side*.064,.303,.045,0,null,48);
  wheel.cyl(0x29282b,0,0,side*.1,.25,.016,.25,0,40,[pi/2,0,0]);wheel.tor(0x868487,0,0,side*.11,.256,.009,-1,null,48);
  for(let i=0;i<10;i++){
   let a=tau*i/10,h=side*.122,b=a+(i%2?-.088:.088);
   let v=[.052*cos(a),.052*sin(a),h],u=[.244*cos(b),.244*sin(b),h];
   wheel.rod(0x111317,v,u,.029,0,6,.024);wheel.rod(0x9a9ca1,[v[0],v[1],side*.149],[u[0],u[1],side*.143],.011,-1,5,.014)
  }
  wheel.cyl(0x191a1c,0,0,side*.13,.061,.033,.061,0,20,[pi/2,0,0]);wheel.tor(0xc0bdb8,0,0,side*.15,.033,.005,-1);
  wheel.done(wp)
 }
 let sym=a=>a.map(([x,y,z])=>[x,y,z*side]);
 const led=sym([[-2.296,.556,.421],[-2.26,.567,.632],[-2.18,.59,.793],[-2.052,.639,.855],[-1.896,.714,.879],[-1.986,.702,.843]]);
 trim.line(0x080b0d,led,.039);beams.line(0xd7eeff,led.map(([x,y,z])=>[x-.012,y+.008,z+side*.036]),.012,4);
 beams.line(0xb4dfff,sym([[-2.212,.641,.77],[-2.122,.668,.806],[-1.967,.699,.864]]),.009,2);
 for(let i=1;i<4;i++)beams.bulb(led[i][0]-.04,led[i][1],led[i][2]+.04*side,.046,0xb8eaff,1.32);
 trim.line(0xff720b,sym([[-1.766,.421,.928],[-1.741,.517,.928]]),.011,1.8);
 tails.line(0xff0501,sym([[2.289,.822,0],[2.287,.823,.663],[2.223,.825,.811],[2.096,.839,.865],[1.871,.851,.898]]),.017,2.9);
 tails.bulb(2.234,.824,.82*side,.118,0xff1508,1.27);
}
for(let [x,off] of [[-2.305,-.003],[2.27,.004]]){
 let widths=x>0?[[.91,.28,.005],[.87,.667,.01],[.7,.719,.017],[.53,.72,.012],[.25,.695,.014],[.173,.625,.008]]:[[.585,.47,0],[.55,.55,0],[.41,.564,.003],[.19,.514,.009],[.16,.482,.015]];
 surface(vehicle,widths.map(([y,w,m])=>[-1,-.86,-.73,0,.73,.86,1].map(k=>[x+off+Math.sign(x)*(m-.053*k*k),y,k*w])),black)
}
const front=group(vehicle,-2.314,0,0);front.rotation.y=-pi/2;
const nose=new Batch();nose.box(0x070a0c,0,.284,.012,1.11,.172,.017);
for(let k=0;k<4;k++)nose.box(0x272c32,0,.207+.039*k,.025,1.052,.011,.014);
nose.line(0x9b9da1,[[-.55,.193,.031],[-.567,.219,.03],[-.496,.353,.03],[-.418,.373,.03],[.418,.373,.03],[.496,.353,.03],[.567,.219,.03],[.55,.193,.03],[-.55,.193,.031]],.018,-1);
nose.box(0x030509,0,.543,.009,1.09,.046,.022);
function badge(b,x,y,z,w,h){b.line(0xcfd1d2,Array.from({length:25},(_,i)=>[x+w*cos(tau*i/24),y+h*sin(tau*i/24),z]),.0039,-1)}
badge(nose,0,.597,.019,.056,.033);badge(nose,0,.597,.02,.014,.032);badge(nose,0,.61,.02,.041,.012);nose.done(front);
trim.box(0x080d10,2.276,.852,0,.018,.119,1.343);trim.box(0x121419,2.182,.942,0,.175,.031,1.62);
trim.done(vehicle);const headlights=group(vehicle);beams.done(headlights);tails.done(vehicle);
let plate=stamp(vehicle,'MONIQUE',.54,.137,2.287,.511,0,178,'#362117','Arial','#ffeac0');plate.rotation.y=pi/2;
