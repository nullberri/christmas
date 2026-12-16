import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const V=(...a)=>new T.Vector3(...a), C=v=>new T.Color(v),cv=$('world');
const renderer=new T.WebGLRenderer({canvas:cv,alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
const hdr=renderer.extensions.has('EXT_color_buffer_float');
const scene=new T.Scene(),eye=new T.PerspectiveCamera(52,1,.055,180),mirror=eye.clone();
const uni={district:{value:0},time:{value:0},end:{value:0},warm:{value:1},height:{value:1000},light:{value:1},focus:{value:V()}};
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
// Shared by the sidewalk drifts and the open snowfields of the street.
// Random facets flash where they mirror the moon toward the camera and
// fade out before they shrink below a pixel.
const snowGL=`
float hash1(vec2 p){vec3 h=fract(vec3(p.xyx)*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
float vnoise(vec2 p){vec2 i=floor(p);vec2 t=smoothstep(0.,1.,fract(p));return mix(mix(hash1(i),hash1(i+vec2(1,0)),t.x),mix(hash1(i+vec2(0,1)),hash1(i+1.),t.x),t.y);}
vec3 sparkle(vec2 uv,vec3 view,float up){
 vec2 g=uv*36.,cell=floor(g);
 float h=hash1(cell);
 vec3 facet=normalize(vec3(hash1(cell+1.7)-.5,1.1,hash1(cell+3.1)-.5));
 float mirror=max(0.,dot(reflect(-view,facet),normalize(vec3(-.49,.85,.39))));
 float spot=smoothstep(.32,.04,length(fract(g)-.5-.3*(vec2(hash1(cell+5.),hash1(cell+9.))-.5)));
 float size=max(fwidth(g).x,fwidth(g).y);
 float lit=step(.86,h)*spot*(pow(mirror,9.)*2.4+.9*step(.975,h))*(1.-smoothstep(.22,.6,size));
 return vec3(.86,.93,1.)*lit*up;
}
`;
// Negative lit values select finishes, positive values are emissive.
// Keep the surface texture attached to the miniature when the camera moves.
const metal=-1,enamel=-2,timber=-3,powderSnow=-4,velour=-5,masonry=-6,siding=-7,brick=-8,cityWindows=-9,fur=-5.25;
const cityTrim=-9.25,cityLight=-9.4,knit=-10,mittenKnit=-11,fleece=-12,gravel=-6.25;
const woolMap=new T.Texture(new Image());
woolMap.wrapS=woolMap.wrapT=T.RepeatWrapping;
woolMap.anisotropy=4;
function grainMap(){
 const bytes=new Uint8Array(256*256*4);
 let state=10847;
 for(let i=0;i<bytes.length;i++){
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  bytes[i]=state>>>24
 }
 const tex=new T.DataTexture(bytes,256,256);
 tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true;
 return tex
}
const grain=grainMap();
// Keep occupancy fixed in the building, including at grazing angles. Mipmaps
// average the full lit area of each window as its width drops below a pixel.
function towerLights(){
 const rng=variation(318);
 const map=make(512,512,1,()=>{
  rect(0,0,512,512,'#000');
  for(let y=0;y<512;y+=16){
   // Each floor has its own mood: an office left on, a dark storey, or homes.
   const floor=rng(),office=floor>.9,dark=floor<.16,share=dark?.08:office?.94:.4+.3*rng();
   for(let x=0;x<512;x+=16){
    const lit=rng()<share,blue=!office&&rng()>.92;
    const level=office?.62+.2*rng():.23+.72*rng();
    const tone=office?[205,228,255]:blue?[98,185,255]:[255,86+100*rng(),24+83*rng()];
    const rgb=tone.map(c=>Math.round(c*level));
    rect(x+4,y+3,8,10,lit?'rgb('+rgb+')':'#050b11');
    if(lit&&!office){
     const blind=rng();
     if(blind<.3)rect(x+4,y+3,8,3+Math.floor(5*rng()),'#2a1a1288');
     else if(blind<.5)rect(x+4,y+10,8,3,'#18273961');
     else if(blind<.6)rect(x+7,y+6,3,7,'#0b0d1199')
    }
    if(office)rect(x+4,y+8,8,1,'#5e6b7a');
    rect(x+3,y+2,10,1,'#10151c')
   }
  }
 });
 const tex=new T.CanvasTexture(map);
 tex.flipY=false;
 tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.anisotropy=8;
 return tex
}
const solid=shader(`
 attribute vec3 paint; attribute float lit;
 varying vec3 P,N,K,L,NL; varying float E;
 uniform float shell;
 void main(){
  // Fur shells: copies of the coat pushed out along the normal, each one
  // keeping only the hairs that reach it. Everything else collapses away.
  vec3 pos=position;
  if(shell>0.){
   if(lit> -5.15||lit< -5.35){gl_Position=vec4(0.,0.,-2.,1.);return;}
   pos+=normal*shell*.024+vec3(.3,-.5,0.)*shell*shell*.016;
  }
  NL=normal;
  P=(modelMatrix*vec4(pos,1.)).xyz;
  N=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
  L=position;K=paint;E=lit;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,
 `varying vec3 P,N,K,L,NL; varying float E;
 uniform float warm,time,district,shell;
 uniform sampler2D grain,woolMap,towers;
 `+fogGL+snowGL+`
 // Cool skylight above and warm reflected lights below the horizon.
 vec3 studio(vec3 r){
  float y=r.y+.13*r.x;
  float strip=exp(-125.*abs(y-.26)*abs(y-.26));
  float window=exp(-36.*abs(y+.17)*abs(y+.17));
  float softbox=pow(max(0.,dot(r,normalize(vec3(-.64,.75,.21)))),28.);
  return vec3(.062,.083,.124)+vec3(.26,.41,.64)*max(0.,r.y)
   +vec3(.92,1.,1.1)*(strip*.89+softbox*2.4)
   +vec3(1.,.56,.21)*window*(.23+1.42*pow(.5+.5*cos(18.*r.x+5.*r.z),4.))*warm;
 }
 void main(){
  if(shell>0.){
   // One hair per cell, rooted where the cell meets the coat and thinning
   // toward its tip. Project on the face's dominant axis.
   vec3 a=abs(NL);
   vec2 q=(a.x>a.y&&a.x>a.z?L.yz:a.y>a.z?L.xz:L.xy)*170.;
   vec2 c=floor(q);
   vec2 f=fract(q)-.5-(vec2(hash1(c),hash1(c+7.1))-.5)*.45;
   float r=(.52-.42*shell)*step(.12,hash1(c+3.3))*step(shell,.55+.45*hash1(c+9.7));
   if(dot(f,f)>r*r)discard;
  }
  if(E>0.){
   vec3 emission=K*E*(E>9.?1.:warm);
   if(E<1.6)emission*=vec3(.92,.71,.48)*(.86+.14*sin(P.x*5.4+P.z*2.8)*cos(P.y*2.98));
   gl_FragColor=vec4(haze(emission,P),1.);return;
  }
  vec3 n=normalize(N),v=normalize(cameraPosition-P),r=reflect(-v,n);
  float rim=pow(1.-min(1.,abs(dot(v,n))),3.);
  float up=max(n.y,0.);
  float moon=max(0.,dot(n,normalize(vec3(-.49,.85,.39))));
  float bounce=max(0.,dot(n,normalize(vec3(.77,.2,.67))));
  float glow=.59+.21*cos(P.x*1.36+P.z*.63);
  vec3 sky=mix(vec3(.108,.132,.195),vec3(.245,.353,.517),n.y*.5+.5);
  vec3 key=vec3(.43,.53,.68)*moon;
  vec3 lamp=vec3(1.,.46,.157)*warm*glow*(.17+.7*bounce+.19*(1.-up));
  vec3 color=K*(sky+key+lamp);
  float base=.64+.36*smoothstep(0.,.61,P.y);
  if(E>-.5){
   color*=base;
   color+=vec3(.11,.16,.22)*rim*(.16+up)*(.18+K);
  }else if(E>-1.5){
   vec3 env=studio(r);
   color=K*(env*1.28+.21)+color*.34+(.16+.74*K)*rim*.43;
  }else if(E>-2.5){
   color=color*.84+studio(r)*(.048+.29*rim);
  }else if(E>-3.5){
   vec2 uv=vec2(L.x+L.z,L.y);
   float curl=.011*sin(uv.x*4.+uv.y*9.);
   vec2 grainUV=vec2(.046*uv.x,.45*(uv.y+curl));
   vec2 wood=texture2D(grain,grainUV).rg;
   color*=base*(.86+.21*wood.x+.11*wood.y);
  }else if(E>-4.5){
   vec2 uv=L.xz+L.y*vec2(.69,.45);
   float drift=texture2D(grain,uv*.008).r;
   vec2 crystals=texture2D(grain,uv*.41).gb;
   float dust=smoothstep(.83,.98,crystals.x)*max(0.,crystals.y-.5);
   // Soft wind-packed ripples catch the moon on one side of each rise.
   vec2 q=uv*2.1;
   float ripple=vnoise(q)+.45*vnoise(q*2.6+7.3);
   vec2 slope=vec2(vnoise(q+vec2(.1,0.))-vnoise(q-vec2(.1,0.)),vnoise(q+vec2(0.,.1))-vnoise(q-vec2(0.,.1)));
   float lean=dot(slope,vec2(-.78,.62))*2.2*up;
   color=K*(vec3(.104,.162,.267)+vec3(.18,.211,.285)*moon*(1.+lean)+lamp*.29);
   color*=.82+.2*drift+.13*crystals.x+.06*ripple;
   color+=dust*vec3(.67,.81,1.)*(up+.16);
   color+=sparkle(uv,v,up);
   color+=vec3(.024,.053,.078)*rim;
   if(P.y<.32)color*=.61+.39*smoothstep(-.08,.29,P.y);
  }else if(E>-5.5){
   vec2 uv=vec2(L.x+.54*L.z,L.y-.63*L.z);
   float nap=texture2D(grain,uv*1.45).r;
   color*=base*(.81+.28*nap);
   if(E< -5.15){
    // Shadowed roots under the shells, paler moonlit tips on top.
    color*=mix(.62,1.12,shell);
    color+=rim*K*.5*shell*(.5+.6*moon);
   }
   color+=rim*(K+.055)*(.39+.45*moon);
  }else if(E< -11.5){
   vec2 uv=vec2(L.x+.62*L.z,L.y-.53*L.z);
   vec2 tuft=texture2D(grain,uv*.61).rg;
   float fuzz=texture2D(grain,uv*2.3).b;
   color*=.64+.34*tuft.x+.24*tuft.y+.2*fuzz;
   color+=K*rim*(.18+.53*fuzz);
  }else if(E< -9.5){
   // The small foreground mittens face up and back toward the driver.
   vec2 uv=E< -10.5 ? vec2(L.x,.86*L.y-.51*L.z)*14. : L.xy*3.65;
   float stitch=texture2D(woolMap,uv).r;
   if(E> -10.5){
    // Blend around the coat and sleeves without stretching the weave at the sides.
    vec3 normal=abs(cross(dFdx(L),dFdy(L)));
    float side=smoothstep(.28,.72,normal.x/max(1.e-12,normal.x+normal.z));
    stitch=mix(stitch,texture2D(woolMap,L.zy*3.65).r,side);
   }
   float fibre=texture2D(grain,(uv+.47*L.z)*.34).g;
   color*=base*(.14+1.16*stitch+.16*fibre);
   color+=(K+vec3(.046,.025,.037))*(rim*.69+.103*stitch*moon);
  }else if(E< -8.5){
   float air=exp(-.029*max(0.,distance(cameraPosition,P)-20.));
   if(E> -9.2){
    // A continuous UV over each facade keeps the texture gradients valid.
    vec2 bays=vec2(L.x+L.z,L.y*.8);
    vec2 offset=floor(K.rg*512.+.5)+floor(n.xz*3.+.5);
    vec3 rooms=texture2D(towers,(bays+offset)/32.).rgb;
    // Even an anisotropic sample can alternate between adjacent lit and
    // unlit rooms on a sliver of side wall. Ease into reflected sky there.
    vec2 span=fwidth(bays);
    rooms=mix(rooms,vec3(.052,.043,.037),smoothstep(.18,.45,max(span.x,span.y)));
    color=color*(.65+.43*moon)+rooms*2.25*(1.-abs(n.y));
   }else if(E< -9.3)color=K*2.;
   vec3 mist=mix(vec3(.052,.076,.108),vec3(.016,.052,.089),smoothstep(1.,19.,P.y));
   // Low winter haze pools around the bases of the distant towers.
   air*=mix(.55,1.,max(smoothstep(1.5,14.,P.y),1.-smoothstep(20.,30.,distance(cameraPosition,P))));
   gl_FragColor=vec4(mix(mist,color,clamp(air,0.,1.)),1.);return;
  }else if(E< -6.15&&E> -6.35){
   // Track ballast: jittered stones with dark gaps, snow caught on the tops.
   vec2 g=L.xz*15.,c=floor(g),f=fract(g),id=c;
   float d1=8.,d2=8.;
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 o=vec2(i,j),r=o+vec2(hash1(c+o),hash1(c+o+19.1))-f;
    float d=dot(r,r);
    if(d<d1){d2=d1;d1=d;id=c+o;}else if(d<d2)d2=d;
   }
   float detail=1.-smoothstep(.25,.7,max(fwidth(g).x,fwidth(g).y));
   float gap=mix(.8,smoothstep(0.,.14,sqrt(d2)-sqrt(d1)),detail);
   float tone=mix(1.,.6+.7*hash1(id+5.),detail);
   color*=base*tone*(.42+.58*gap);
   vec3 frost=vec3(.2,.27,.4)*(.55+.6*moon)+lamp*.22;
   color=mix(color,frost,up*(.18+.6*step(.6,hash1(id+11.))*gap*detail));
  }else{
   vec2 uv=vec2(L.x+L.z,L.y);
   float grit=texture2D(grain,uv*.28).r;
   float variation=texture2D(grain,uv*.009).g;
   color*=base*(.75+.21*grit+.18*variation);
   if(E< -6.5){
    // Filter the joints as they approach a pixel in the distance.
    vec2 tile=uv*vec2(2.35,4.7);
    vec2 width=clamp(fwidth(tile),.002,1.);
    if(E< -7.5)tile.x+=.5*mod(floor(tile.y),2.);
    vec2 d=abs(fract(tile)-.5);
    vec2 seams=smoothstep(.45-width*.5,.45+width*.5,d)*(1.-smoothstep(.17,.67,width));
    if(E< -7.5)color=mix(color,vec3(.211,.17,.128),.39*max(seams.x,seams.y));
    else color*=1.+(.5-fract(tile.y))*.143*(1.-width.y)-.37*seams.y;
   }
  }
  gl_FragColor=vec4(haze(color,P),1.);
 }`,{grain:{value:grain},woolMap:{value:woolMap},towers:{value:towerLights()},shell:{value:0}}, {side:T.DoubleSide});
const furShells=[1,2,3,4,5,6,7,8].map(i=>shader(solid.vertexShader,solid.fragmentShader,
 {grain:solid.uniforms.grain,woolMap:solid.uniforms.woolMap,towers:solid.uniforms.towers,shell:{value:i/8}},{side:T.DoubleSide}));
function furCoat(obj){for(const m of furShells)obj.add(new T.Mesh(obj.geometry,m));return obj}
// Premultiplied layers let a warm pool and a soft dark footprint share
// a mesh. Ground effects can follow the character between snow and concrete.
const spillMat=shader(`
 attribute vec3 paint;attribute float lit;
 varying vec2 uvPatch;varying float amount,falloff;
 void main(){
  uvPatch=paint.xy;amount=lit;
  vec4 mv=modelViewMatrix*vec4(position,1.);
  falloff=1.-smoothstep(23.,52.,-mv.z);
  gl_Position=projectionMatrix*mv;
 }`,`
 varying vec2 uvPatch;varying float amount,falloff;
 uniform float warm;
 void main(){
  float r2=dot(uvPatch,uvPatch);
  float a=falloff*abs(amount)*pow(max(0.,1.-r2),3.);
  gl_FragColor=amount<0.?vec4(.006,.011,.024,1.)*a:vec4(1.,.432,.107,0.)*a*warm;
 }`,{},{transparent:true,premultipliedAlpha:true,depthWrite:false});
// Multiplies the snow below: a shaded floor, one wall in shadow and the
// other catching the moon, and a little pushed-up rim around the sole.
const printMat=shader(`
 attribute vec3 paint;attribute float lit;
 varying vec2 uvPatch,moonUV;varying float amount,falloff;
 void main(){
  uvPatch=paint.xy;amount=lit;
  float c=cos(paint.z),s=sin(paint.z);
  vec2 m=normalize(vec2(-.49,.39));
  moonUV=normalize(vec2(m.x*c-m.y*s,m.x*s+m.y*c));
  vec4 mv=modelViewMatrix*vec4(position,1.);
  falloff=1.-smoothstep(18.,40.,-mv.z);
  gl_Position=projectionMatrix*mv;
 }`,`
 varying vec2 uvPatch,moonUV;varying float amount,falloff;
 float ell(vec2 p,vec2 r){return (length(p/r)-1.)*min(r.x,r.y);}
 float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
 float sole(vec2 p){return smin(ell(p-vec2(-.55,0.),vec2(.42,.62)),ell(p-vec2(.3,.04),vec2(.66,.86)),.35);}
 void main(){
  vec2 p=uvPatch;
  float d=sole(p);
  vec2 e=vec2(.02,0.);
  vec2 g=normalize(vec2(sole(p+e.xy)-sole(p-e.xy),sole(p+e.yx)-sole(p-e.yx))+1e-5);
  float facing=dot(-g,moonUV);
  float inside=1.-smoothstep(-.02,.02,d);
  float wall=smoothstep(-.3,-.03,d);
  vec3 floorTone=vec3(.74,.79,.9)*(.95+.05*step(.5,fract(p.x*5.5))*step(-.1,p.x));
  vec3 shade=mix(vec3(.36,.44,.66),vec3(.98,.99,1.),smoothstep(-.3,.5,facing));
  vec3 m=mix(vec3(1.),mix(floorTone,shade,wall),inside);
  float rim=smoothstep(.0,.05,d)*(1.-smoothstep(.06,.24,d));
  m*=1.-rim*.22*max(0.,-dot(g,moonUV));
  float k=clamp(abs(amount),0.,1.)*falloff;
  gl_FragColor=vec4(mix(vec3(1.),m,k),1.);
 }`,{},{transparent:true,depthWrite:false,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor});
function footprint(parent,w,d){
 const b=new Batch();
 b.spill(0,.006,0,w,d,-.63);
 b.spill(.14,.006,.048,w*1.48,d*1.38,-.32);
 // A longer soft shadow leans away from the nearest street lamp.
 const cast=new Batch();
 cast.spill(.55,.008,0,.62,.5,-.66);
 cast.spill(1.05,.009,0,1.05,.62,-.4);
 const shadow=cast.patches.done(parent,spillMat);
 shadow.scale.set(w,1,w);shadow.visible=false;
 casters.push({parent,shadow,w});
 return b.patches.done(parent,spillMat)
}
// Lantern heads register here as their batches are placed in the scene.
const lampHeads=[],casters=[];
const castFrom=V(),castAt=V(),castQ=new T.Quaternion(),castE=new T.Euler();
function shown(o){for(;o;o=o.parent)if(!o.visible)return false;return true}
function castShadows(){
 const lamps=[];
 for(const {obj,points} of lampHeads){
  if(!shown(obj))continue;
  for(const p of points)lamps.push(castFrom.copy(p).applyMatrix4(obj.matrixWorld).clone())
 }
 for(const c of casters){
  c.shadow.visible=false;
  if(!lamps.length||!shown(c.parent))continue;
  c.parent.getWorldPosition(castAt);
  let best=null,dist=1e9;
  for(const l of lamps){const d=Math.hypot(l.x-castAt.x,l.z-castAt.z);if(d<dist){dist=d;best=l}}
  if(dist>7.2||dist<.05)continue;
  // Rotate the patch in world space, then express it in the caster's frame.
  const angle=Math.atan2(-(castAt.z-best.z),castAt.x-best.x);
  c.parent.getWorldQuaternion(castQ);castE.setFromQuaternion(castQ,'YXZ');
  c.shadow.rotation.set(0,angle-castE.y,0);
  const reach=.75+.42*dist;
  c.shadow.scale.set(c.w*reach,1,c.w*(.55+.08*dist));
  c.shadow.visible=true;
  // Each patch keeps its own strength; scale them together with distance.
  const lit=c.shadow.geometry.attributes.lit,fade=1-step(dist,4.6,7.2);
  lit.base??=Float32Array.from(lit.array);
  if(lit.fade!==fade){lit.fade=fade;for(let i=0;i<lit.array.length;i++)lit.array[i]=lit.base[i]*fade;lit.needsUpdate=true}
 }
}
const unitBox=new T.BoxGeometry(),ball6=new T.SphereGeometry(1,8,5),balls=new T.IcosahedronGeometry(1,0);
const cache=new Map();
function cached(key,f){if(!cache.has(key))cache.set(key,f());return cache.get(key)}
// Local random streams keep details on one model independent of the rest
// of the village and of the animated glitter.
function variation(seed){
 let s=(seed*65536)>>>0;
 return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
}
class Batch{
 constructor(){this.p=[];this.n=[];this.k=[];this.e=[];this.index=[];this.ox=this.oy=this.oz=0;this.lamps=[]}
 put(geo,col,x,y,z,w=1,h=1,d=1,rot=null,e=0){
  if(!e&&(col===0xd5e9ff||col===0xdceefa))e=powderSnow;
  let mat=new T.Matrix4().compose(V(x+this.ox,y+this.oy,z+this.oz),rot?.isQuaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...(rot||[0,0,0]))),V(w,h,d));
  let v=V(),nm=new T.Matrix3().getNormalMatrix(mat),k=C(col),a=geo.attributes,base=this.e.length;
  for(let i=0;i<a.position.count;i++){
   v.fromBufferAttribute(a.position,i).applyMatrix4(mat);this.p.push(v.x,v.y,v.z);
   v.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z);
   this.k.push(k.r,k.g,k.b);this.e.push(e)
  }
  let idx=geo.index?.array;if(idx)for(let i=0;i<idx.length;i++)this.index.push(base+idx[i]);else for(let i=0;i<a.position.count;i++)this.index.push(base+i)
 }
 // Join closed rings with shared, smooth normals (top ring first).
 loft(col,rings,e=0){
  const geo=new T.BufferGeometry(),n=rings[0].length,idx=[];
  geo.setAttribute('position',new T.Float32BufferAttribute(rings.flat(2),3));
  for(let row=1;row<rings.length;row++)for(let j=0;j<n;j++){
   const a=(row-1)*n+j,b=(row-1)*n+(j+1)%n;
   idx.push(a,b,a+n,b,b+n,a+n)
  }
  geo.setIndex(idx);geo.computeVertexNormals();
  this.put(geo,col,0,0,0,1,1,1,null,e)
 }
 // A continuous swept curve avoids seams at bends in antlers and trim.
 sweep(col,points,r,e=0,n=6,steps=points.length*2,endRadius=r){
  const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
  curve.arcLengthDivisions=steps*2;
  const {normals,binormals}=curve.computeFrenetFrames(steps,false);
  this.loft(col,curve.getSpacedPoints(steps).map((p,i)=>{
   const radius=mix(r,endRadius,i/steps);
   return Array.from({length:n},(_,j)=>{
    const a=j*tau/n;
    return p.clone().addScaledVector(normals[i],radius*cos(a)).addScaledVector(binormals[i],radius*sin(a)).toArray()
   })
  }),e)
 }
 box(col,x,y,z,w,h,d,e=0,r=null){this.put(unitBox,col,x,y,z,w,h,d,r,e)}
 round(col,x,y,z,w,h=w,d=w,e=0,rot=null){
  this.put(cached('round',()=>new T.SphereGeometry(1,16,11)),col,x,y,z,w,h,d,rot,e)
 }
 egg(col,x,y,z,w,h=w,d=w,e=0){this.put(ball6,col,x,y,z,w,h,d,null,e)}
 cyl(col,x,y,z,r,h,bt=r,e=0,n=16,rot=null){this.put(cached([r/bt,n].join(),()=>new T.CylinderGeometry(r/bt,1,1,n)),col,x,y,z,bt,h,bt,rot,e)}
 rod(col,a,b,r,e=0,n=6,r2=r){
  let p=V(...a),q=V(...b),dir=q.clone().sub(p),d=dir.length();if(d<.00001)return;
  let rot=new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize());p.lerp(q,.5);this.cyl(col,p.x,p.y,p.z,r2,d,r,e,n,rot)
 }
 line(col,points,r,e=0,n=6){for(let i=1;i<points.length;i++)this.rod(col,points[i-1],points[i],r,e,n)}
 tor(col,x,y,z,r,t,e=0,rot=null,n=36){let geo=cached('t'+[r,t,n],()=>new T.TorusGeometry(r,t,6,n));this.put(geo,col,x,y,z,1,1,1,rot,e)}
 spill(x,y,z,w,d,strength,angle=0){
  const layers=this.patches??=new Batch();
  const i=layers.e.length,c=cos(angle),s=sin(angle);
  for(const [u,v] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
   layers.p.push(x+u*w*c+v*d*s,y,z-u*w*s+v*d*c);layers.n.push(0,1,0);
   layers.k.push(u,v,0);layers.e.push(strength)
  }
  layers.index.push(i,i+1,i+2,i,i+2,i+3)
 }
 // A boot pressed into snow: a sole-shaped quad whose angle rides along so
 // the shader can light its walls from the moon.
 print(x,y,z,len,wid,strength,angle=0){
  const layers=this.prints??=new Batch();
  const i=layers.e.length,c=cos(angle),s=sin(angle);
  for(const [u,v] of [[-1.3,-1.6],[-1.3,1.6],[1.3,1.6],[1.3,-1.6]]){
   layers.p.push(x+u*len*c+v*wid*s,y,z-u*len*s+v*wid*c);layers.n.push(0,1,0);
   layers.k.push(u,v,angle);layers.e.push(strength)
  }
  layers.index.push(i,i+1,i+2,i,i+2,i+3)
 }
 // The same falloff stood upright: warm light bleeding onto a wall.
 wash(x,y,z,w,h,strength){
  const layers=this.patches??=new Batch();
  const i=layers.e.length;
  for(const [u,v] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
   layers.p.push(x+u*w,y+v*h,z);layers.n.push(0,0,1);
   layers.k.push(u,v,0);layers.e.push(strength)
  }
  layers.index.push(i,i+2,i+1,i,i+3,i+2)
 }
 bulb(x,y,z,r=.045,col=0xffbf60,b=1){this.lamps.push([x+this.ox,y+this.oy,z+this.oz,r,col,b])}
 done(parent,mat=solid){
  const geom=new T.BufferGeometry();
  // Keep the many shared street meshes compact on mobile. Signed normals
  // and linear RGB values need less storage than world positions.
  if(mat===solid){
   geom.setAttribute('normal',new T.Int8BufferAttribute(this.n.map(x=>Math.round(x*127)),3,true));
   geom.setAttribute('paint',new T.Uint16BufferAttribute(this.k.map(x=>Math.round(x*65535)),3,true));
  }
  for(let [name,array,n] of [['position',this.p,3],['normal',this.n,3],['paint',this.k,3],['lit',this.e,1]])if(!geom.hasAttribute(name))geom.setAttribute(name,new T.Float32BufferAttribute(array,n));
  geom.setIndex(this.index);let obj=mesh(parent,geom,mat);
  if(parent===outside){
   geom.computeBoundingBox();const bound=geom.boundingBox,extent=V();bound.getSize(extent);
   if(extent.x<9.1){obj.geometry.computeBoundingSphere()}
  }
  if(this.lamps.length)glints(parent,this.lamps);
  if(this.panes)this.panes.done(parent,windowGlass);
  if(this.patches)this.patches.done(parent,spillMat);
  if(this.heads)lampHeads.push({obj,points:this.heads});
  this.p=this.n=this.k=this.e=this.index=null;
  return obj
 }
}
function glints(p,ls){
 const geo=new T.BufferGeometry(),pos=[],size=[],colors=[],lum=[];
 for(let [x,y,z,r,col,a] of ls){pos.push(x,y,z);size.push(r);colors.push(...C(col).toArray());lum.push(a)}
 for(let [k,v,n] of [['position',pos,3],['radius',size,1],['tint',colors,3],['lum',lum,1]])geo.setAttribute(k,new T.Float32BufferAttribute(v,n));
 const mat=shader(`
 attribute float radius,lum;attribute vec3 tint; varying vec3 col;varying float flare;uniform float time,height,end,warm;
 void main(){vec4 mv=modelViewMatrix*vec4(position,1.);
 flare=smoothstep(1.3,2.6,lum);
 float tw=.82+.18*sin(3.8*time+position.x*77.+position.y*18.);
 float fall=mix(exp(-.04*max(0.,-mv.z-9.)),1.,end);
 col=tint*lum*tw*fall*warm;
 gl_PointSize=clamp(radius*height*projectionMatrix[1][1]*5./max(.1,-mv.z),3.,220.);
 gl_Position=projectionMatrix*mv;
 }`,`varying vec3 col;varying float flare;void main(){vec2 xy=gl_PointCoord-.5;float r=length(xy)*2.;
 // Brighter lanterns throw a fine four-point star through the lens.
 float q=.35*pow(max(0.,1.-r),3.)+4.2*exp(-150.*r*r)+(.047+.2*flare)*exp(-(45.+40.*flare)*min(abs(xy.x),abs(xy.y)))*pow(max(0.,1.-r),1.6);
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
// Reuse the bloom prefilter's alpha channel for local contact shading.
// Opposing depth samples cancel on a slope. Reject far silhouettes to
// avoid outlining the sky and weight the result less during a dissolve.
buffer.depthTexture=new T.DepthTexture(8,8);
const bright=shader(quadVert,`
 varying vec2 v;uniform sampler2D tex,depthMap;
 uniform vec2 clip;uniform float reach;
 float viewZ(vec2 uv){
  float d=texture2D(depthMap,uv).r;
  return clip.x/(1.-d*clip.y);
 }
 float horizon(vec2 uv,float z,float scale){
  float dz=z-viewZ(uv);
  return dz*inversesqrt(dz*dz+scale*scale)*(1.-smoothstep(.12,.72,abs(dz)));
 }
 float pairAO(vec2 dir,float z,float radius){
  vec2 offset=dir*radius/vec2(textureSize(tex,0));
  float span=z*radius/reach;
  return max(0.,horizon(v+offset,z,span)+horizon(v-offset,z,span)-.11);
 }
 void main(){
  vec3 a=texture2D(tex,v).rgb;
  float z=viewZ(v),ao=0.;
  if(z<65.){
   float radius=clamp(.146*reach/z,2.,21.);
   ao=pairAO(vec2(1.,0.),z,radius*.56)
     +pairAO(vec2(0.,1.),z,radius*.56)
     +pairAO(vec2(.707,.707),z,radius)
     +pairAO(vec2(-.707,.707),z,radius);
  }
  gl_FragColor=vec4(max(a-.54,vec3(0.)),min(.62,.138*ao));
 }`,{tex:{value:buffer.texture},depthMap:{value:buffer.depthTexture},
 clip:{value:new T.Vector2(eye.near,1-eye.near/eye.far)},reach:{value:1000}});
const film=shader(quadVert,`
 varying vec2 v;uniform sampler2D tex,bloom;
 uniform float contact;
 vec3 b(float layer){return textureLod(bloom,v,layer).rgb;}
 float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
 // Resolve high-contrast diagonal edges before tone mapping. Leave
 // flat areas, small lights and the separately composited type sharp.
 vec3 resolve(){
  vec2 px=1./vec2(textureSize(tex,0));
  vec3 c=texture2D(tex,v).rgb;
  vec3 n=texture2D(tex,v+vec2(0.,px.y)).rgb;
  vec3 s=texture2D(tex,v-vec2(0.,px.y)).rgb;
  vec3 e=texture2D(tex,v+vec2(px.x,0.)).rgb;
  vec3 w=texture2D(tex,v-vec2(px.x,0.)).rgb;
  float dx=luma(e-w),dy=luma(n-s);
  float edge=abs(dx)+abs(dy);
  float weight=smoothstep(.018,.161,edge/(.15+luma(c)));
  vec2 tangent=vec2(dy,-dx)/max(.001,max(abs(dx),abs(dy)));
  vec3 along=.5*(texture2D(tex,v+px*tangent*.62).rgb+texture2D(tex,v-px*tangent*.62).rgb);
  return mix(c,along,weight*.62);
 }
 void main(){
  vec3 a=resolve();
  float ao=textureLod(bloom,v,.52).a*contact;
  a*=1.-ao*vec3(1.,.96,.82);
  a+=b(1.4)*.224+b(2.6)*.235+b(3.9)*.215+b(5.2)*.237;
  a*=1.-.49*dot(v-.5,v-.5);a*=.94;
  a=(a*(2.51*a+.03))/(a*(2.43*a+.59)+.14);
  a=pow(clamp(a,0.,1.),vec3(.48));gl_FragColor=vec4(a,1.);
 }`,{tex:{value:buffer.texture},bloom:{value:blurRT.texture},contact:{value:1}});
const quad=mesh(screen,new T.PlaneGeometry(2,2),film);
let pix=1;
function resizeGL(){
 layout();let w=Math.min(960,Math.round(cv.clientWidth*min(2.2,devicePixelRatio)*pix)),h=Math.round(w*H/W);
 renderer.setSize(w,h,false);eye.aspect=w/h;eye.updateProjectionMatrix();
 buffer.setSize(w,h);refRT.setSize(w>>1,h>>1);blurRT.setSize(w>>1,h>>1);uni.height.value=h
}
