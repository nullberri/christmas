import prius from './src-globe/prius.json';
const vehicle=group(scene),wheels=[],centers=[-1.365,1.385];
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
// The BMW uses the same reflection probe, glass shader and surface helper.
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
const fascia=new T.MeshBasicMaterial({color:0x0b0e14,side:T.DoubleSide});

const runningLights=group(vehicle),braking=group(vehicle);
const rightSignal=group(vehicle),leftSignal=group(vehicle);
rightSignal.visible=leftSignal.visible=braking.visible=false;
{
 // art/prius.py exports one side, a wheel in hub space, and the asymmetric
 // details. Merge by finish and circuit so only moving parts need extra draws.
 const batches={body:new Batch(),wheel:new Batch(),running:new Batch(),brake:new Batch(),signal:new Batch()};
 const finishes={paint:lacquer(false),glass:lacquer(true),screen:lacquer(true,true)};
 for(const key in finishes)batches[key]=new Batch();
 for(const [part,finish,rgb,count,base64] of prius){
  // Six little-endian shorts per vertex, followed by the triangle list.
  const bytes=atob(base64),data=new Uint8Array(bytes.length);
  for(let i=0;i<bytes.length;i++)data[i]=bytes.charCodeAt(i);
  const vertices=new Int16Array(data.buffer,0,count*6);
  const indices=new Uint16Array(data.buffer,count*12);
  const coat=typeof finish==='string';
  const target=part==='unique'?'body':part;
  const b=batches[coat?finish:target],color=C(rgb);
  const mirror=part==='body'||part==='running'||part==='brake';
  for(const side of mirror?[1,-1]:[1]){
   const start=b.p.length/3;
   for(let i=0;i<vertices.length;i+=6){
    b.p.push(vertices[i]/10000,vertices[i+1]/10000,side*vertices[i+2]/10000);
    b.n.push(vertices[i+3]/32767,vertices[i+4]/32767,side*vertices[i+5]/32767);
    if(!coat){b.k.push(color.r,color.g,color.b);b.e.push(finish)}
   }
   for(let i=0;i<indices.length;i+=3){
    b.index.push(start+indices[i],start+indices[i+(side>0?1:2)],start+indices[i+(side>0?2:1)])
   }
  }
 }
 for(const [key,mat] of Object.entries(finishes)){
  const b=batches[key],geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
  geo.setIndex(b.index);mesh(vehicle,geo,mat)
 }
 batches.body.done(vehicle);
 let wheelGeometry;
 for(const side of [1,-1])for(const x of centers){
  const hub=group(vehicle,x,.349,.778*side);
  wheels.push(hub);
  const wheel=wheelGeometry?mesh(hub,wheelGeometry,solid):batches.wheel.done(hub);
  wheelGeometry=wheel.geometry;
  wheel.scale.z=side
 }
 const {running,signal,brake}=batches;
 for(const side of [-1,1]){
  running.bulb(-2.264,.666,side*.445,.046,0xc3e7ff,1.26);
  running.bulb(-2.182,.681,side*.663,.057,0xb8eaff,1.55);
  running.bulb(-2.135,.693,side*.727,.044,0xcbeaff,1.3);
  running.bulb(2.103,.957,side*.714,.078,0xff1508,1.12);
  brake.bulb(2.126,.95,side*.651,.099,0xff1006,1.4)
 }
 running.done(runningLights);
 brake.done(braking);
 signal.bulb(2.096,.926,.719,.092,0xff8208,1.7);
 signal.bulb(-2.14,.679,.728,.076,0xff8608,1.6);
 signal.bulb(-1.808,.478,.911,.05,0xff9008,1.22);
 signal.done(leftSignal);
 for(const child of leftSignal.children)rightSignal.add(child.clone());
 rightSignal.scale.z=-1
}
const plate=stamp(vehicle,'65Y AFM',.474,.129,2.312,.355,0,178,'#362117','Arial','#ffeac0');
plate.rotation.set(.106,pi/2,0,'YXZ');
