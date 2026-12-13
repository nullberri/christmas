import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const V=(...a)=>new T.Vector3(...a), C=v=>new T.Color(v),cv=$('world');
const renderer=new T.WebGLRenderer({canvas:cv,alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
const hdr=renderer.extensions.has('EXT_color_buffer_float');
const scene=new T.Scene(),eye=new T.PerspectiveCamera(52,1,.055,180),mirror=eye.clone();
const uni={time:{value:0},end:{value:0},warm:{value:1},height:{value:1000},light:{value:1},focus:{value:V()}};
const group=(parent,x=0,y=0,z=0)=>{const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o};
function mesh(p,geo,m,x=0,y=0,z=0){let o=new T.Mesh(geo,m);o.position.set(x,y,z);p.add(o);return o}
function shader(v,f,vars={},opts={}){return new T.ShaderMaterial({uniforms:{...uni,...vars},vertexShader:v,fragmentShader:f,...opts})}
const vp=`
varying vec3 P,N; varying vec2 U;
void main(){U=uv;P=(modelMatrix*vec4(position,1.)).xyz;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
const fogGL=`
uniform float end;
vec3 haze(vec3 col,vec3 p){float d=distance(cameraPosition,p);return mix(col,vec3(.014,.060,.075),min(.99,1.-exp(-.00125*max(0.,d-7.)*max(0.,d-7.)))*(1.-end));}
`;
const solid=shader(`
 attribute vec3 paint; attribute float lit;
 varying vec3 P,N,K; varying float E;
 void main(){P=(modelMatrix*vec4(position,1.)).xyz;N=normalize(mat3(modelMatrix)*normal);K=paint;E=lit;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
 `varying vec3 P,N,K; varying float E;
 uniform float warm,time;
 `+fogGL+`
 void main(){
 vec3 n=normalize(N); vec3 v=normalize(cameraPosition-P);
 float rim=pow(1.-abs(clamp(dot(v,n),-1.,1.)),3.);
 float up=max(0.,n.y);
 float key=max(0.,dot(n,normalize(vec3(-.52,.87,.5))));
 float glow=pow(max(0.,sin(P.x*2.3+.12)*.5+.5),2.);
 vec3 lamp=vec3(1.,.42,.106)*(.33+glow*.77)*max(0.,.9-n.y*.7)*warm;
 vec3 lit=K*(vec3(.21,.31,.48)*(.68+up*.43)+key*vec3(.5,.6,.7)+lamp);
 if(E<0.){vec3 r=reflect(-v,n);lit=K*(.26+pow(.5+.5*sin(r.y*15.+r.x*4.),6.)*.89+.63*rim)+lit*.45;}
 if(E>0.)lit=K*E*(E>9.?1.:warm);
 if(E>0.&&E<1.6){float win=.8+.2*sin(P.x*5.4+P.z*2.8)*cos(P.y*2.98);lit*=win*vec3(.92,.71,.48);}
 if(E==0.)lit*=.76+.24*smoothstep(0.,.84,P.y);
 if(E<-.1&&max(K.r,max(K.g,K.b))<.69)lit*=.61;
 if(E==0.&&K.b>.75)lit*=.57;
 if(E==0.&&P.z< -3.14){
  float seam=abs(fract(P.x*22.+.3*sin(3.*P.y))-.5);
  lit*=.90+.10*smoothstep(.04,.11,seam)+.06*cos(P.y*102.+sin(P.x*32.));
 }
 if(P.y<.31&&K.b>.45)lit*=mix(.33,1.,smoothstep(0.,.91,abs(P.z+3.62)));
 
 gl_FragColor=vec4(haze(lit,P),1.);}`,{}, {side:T.DoubleSide});
const unitBox=new T.BoxGeometry(),ball6=new T.SphereGeometry(1,8,5),balls=new T.IcosahedronGeometry(1,0);
const cache=new Map();
function cached(key,f){if(!cache.has(key))cache.set(key,f());return cache.get(key)}
class Batch{
 constructor(){this.p=[];this.n=[];this.k=[];this.e=[];this.index=[];this.ox=this.oy=this.oz=0;this.lamps=[]}
 put(geo,col,x,y,z,w=1,h=1,d=1,rot=null,e=0){
  let mat=new T.Matrix4().compose(V(x+this.ox,y+this.oy,z+this.oz),rot?.isQuaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...(rot||[0,0,0]))),V(w,h,d));
  let v=V(),nm=new T.Matrix3().getNormalMatrix(mat),k=C(col),a=geo.attributes,base=this.e.length;
  for(let i=0;i<a.position.count;i++){
   v.fromBufferAttribute(a.position,i).applyMatrix4(mat);this.p.push(v.x,v.y,v.z);
   v.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z);
   this.k.push(k.r,k.g,k.b);this.e.push(e)
  }
  let idx=geo.index?.array;if(idx)for(let i=0;i<idx.length;i++)this.index.push(base+idx[i]);else for(let i=0;i<a.position.count;i++)this.index.push(base+i)
 }
 box(col,x,y,z,w,h,d,e=0,r=null){this.put(unitBox,col,x,y,z,w,h,d,r,e)}
 egg(col,x,y,z,w,h=w,d=w,e=0){this.put(ball6,col,x,y,z,w,h,d,null,e)}
 cyl(col,x,y,z,r,h,bt=r,e=0,n=16,rot=null){this.put(cached([r/bt,n].join(),()=>new T.CylinderGeometry(r/bt,1,1,n)),col,x,y,z,bt,h,bt,rot,e)}
 rod(col,a,b,r,e=0,n=6,r2=r){
  let p=V(...a),q=V(...b),dir=q.clone().sub(p),d=dir.length();if(d<.00001)return;
  let rot=new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize());p.lerp(q,.5);this.cyl(col,p.x,p.y,p.z,r2,d,r,e,n,rot)
 }
 line(col,points,r,e=0,n=6){for(let i=1;i<points.length;i++)this.rod(col,points[i-1],points[i],r,e,n)}
 tor(col,x,y,z,r,t,e=0,rot=null,n=36){let geo=cached('t'+[r,t,n],()=>new T.TorusGeometry(r,t,6,n));this.put(geo,col,x,y,z,1,1,1,rot,e)}
 bulb(x,y,z,r=.045,col=0xffbf60,b=1){this.lamps.push([x+this.ox,y+this.oy,z+this.oz,r,col,b])}
 done(parent,mat=solid){
  const geom=new T.BufferGeometry();for(let [name,array,n] of [['position',this.p,3],['normal',this.n,3],['paint',this.k,3],['lit',this.e,1]])geom.setAttribute(name,new T.Float32BufferAttribute(array,n));
  geom.setIndex(this.index);let obj=mesh(parent,geom,mat);
  if(parent===outside){
   geom.computeBoundingBox();const bound=geom.boundingBox,extent=V();bound.getSize(extent);
   if(extent.x<9.1){obj.geometry.computeBoundingSphere()}
  }
  if(this.lamps.length)glints(parent,this.lamps);
  this.p=this.n=this.k=this.e=this.index=null;
  return obj
 }
}
function glints(p,ls){
 const geo=new T.BufferGeometry(),pos=[],size=[],colors=[],lum=[];
 for(let [x,y,z,r,col,a] of ls){pos.push(x,y,z);size.push(r);colors.push(...C(col).toArray());lum.push(a)}
 for(let [k,v,n] of [['position',pos,3],['radius',size,1],['tint',colors,3],['lum',lum,1]])geo.setAttribute(k,new T.Float32BufferAttribute(v,n));
 const mat=shader(`
 attribute float radius,lum;attribute vec3 tint; varying vec3 col;uniform float time,height,end,warm;
 void main(){vec4 mv=modelViewMatrix*vec4(position,1.);
 float tw=.82+.18*sin(3.8*time+position.x*77.+position.y*18.);
 float fall=mix(exp(-.04*max(0.,-mv.z-9.)),1.,end);
 col=tint*lum*tw*fall*warm;
 gl_PointSize=clamp(radius*height*projectionMatrix[1][1]*5./max(.1,-mv.z),3.,220.);
 gl_Position=projectionMatrix*mv;
 }`,`varying vec3 col;void main(){vec2 xy=gl_PointCoord-.5;float r=length(xy)*2.;
 float q=.35*pow(max(0.,1.-r),3.)+4.2*exp(-150.*r*r)+.047*exp(-45.*min(abs(xy.x),abs(xy.y)))*max(0.,1.-r);
 gl_FragColor=vec4(col*q,1.);}`,{},{transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 let a=new T.Points(geo,mat);a.renderOrder=3;p.add(a);return a
}
function stamp(p,text,w,h,x,y,z,size=112,col='#ffe5ac',font='Georgia',bg=null){
 let can=document.createElement('canvas');can.width=1024;can.height=Math.max(64,Math.round(1024*h/w));let ctx=can.getContext('2d');
 if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,can.width,can.height)}
 ctx.fillStyle=col;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=size+'px '+font;ctx.fillText(text,512,can.height*.525,996);
 let tex=new T.CanvasTexture(can);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 return mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),x,y,z)
}
const dome=mesh(scene,new T.SphereGeometry(104,32,16),shader(vp,`
 varying vec3 P; uniform float time,end;
 float rand(vec2 a){return fract(sin(dot(a,vec2(34.53,73.23)))*737.331);}
 void main(){vec3 d=normalize(P-cameraPosition);float v=d.y;
 vec3 c=mix(vec3(.009,.039,.047),vec3(.001,.006,.014),smoothstep(-.15,.45,v));
 float w=.15+.07*sin(d.x*6.+d.z*4.+time*.12)+.04*sin(d.x*14.+time*.23);
 c+=vec3(.001,.037,.027)*exp(-abs(v-w)*9.);
 vec2 uv=d.xy/(abs(d.z)+1.)*98.; vec2 id=floor(uv);
 c+=vec3(.82,.75,.53)*step(.945,rand(id))*pow(max(0.,1.-length(fract(uv)-.5)*9.),4.);
 gl_FragColor=vec4(c,1.);}`,{}, {side:T.BackSide,depthWrite:false}));dome.renderOrder=-10;
const makeRT=(mip=false)=>new T.WebGLRenderTarget(8,8,{type:hdr?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:mip,minFilter:mip?T.LinearMipmapLinearFilter:T.LinearFilter,depthBuffer:true});
const buffer=makeRT(),refRT=makeRT(),blurRT=makeRT(true),screen=new T.Scene(),orth=new T.OrthographicCamera(-1,1,1,-1,0,2);
const quadVert='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const bright=shader(quadVert,`varying vec2 v;uniform sampler2D tex;
 void main(){vec3 a=texture2D(tex,v).rgb;gl_FragColor=vec4(max(a-.52,vec3(0.)),1.);}`,{tex:{value:buffer.texture}});
const film=shader(quadVert,`
 varying vec2 v;uniform sampler2D tex,bloom;uniform float end;
 vec3 b(float layer){return textureLod(bloom,v,layer).rgb;}
 void main(){vec3 a=texture2D(tex,v).rgb;
 a+=b(1.4)*.26+b(2.6)*.25+b(3.9)*.245+b(5.2)*.24;
 a*=1.-.49*dot(v-.5,v-.5);a*=.92;
 a=(a*(2.51*a+.03))/(a*(2.43*a+.59)+.14);
 a=pow(clamp(a,0.,1.),vec3(.48));gl_FragColor=vec4(a,1.);}`,{tex:{value:buffer.texture},bloom:{value:blurRT.texture}});
const quad=mesh(screen,new T.PlaneGeometry(2,2),film);
let pix=1;
function resizeGL(){
 layout();let w=Math.min(960,Math.round(cv.clientWidth*min(2.2,devicePixelRatio)*pix)),h=Math.round(w*H/W);
 renderer.setSize(w,h,false);eye.aspect=w/h;eye.updateProjectionMatrix();
 buffer.setSize(w,h);refRT.setSize(w>>1,h>>1);blurRT.setSize(w>>1,h>>1);uni.height.value=h
}
