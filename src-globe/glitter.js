// Curve in world coordinates, projected with the same camera as the vehicle.
const magicCount=520;
const magicPos=new T.BufferAttribute(new Float32Array(magicCount*3),3).setUsage(T.DynamicDrawUsage);
const magicGeo=new T.BufferGeometry();magicGeo.setAttribute('position',magicPos);
const magicMat=shader(`
uniform float height; varying float power;
void main(){
 vec4 a=modelViewMatrix*vec4(position,1.);
 float f=1.-float(gl_VertexID)/520.;
 power=pow(f,1.6)*(.37+.63*fract(float(gl_VertexID)*.71834));
 gl_PointSize=clamp(height*(.05+.21*power)/max(.4,-a.z),1.8,68.);
 gl_Position=projectionMatrix*a;
}`,`varying float power;
void main(){
 float d=length(gl_PointCoord-.5);
 float f=exp(-1350.*d*d)*4.+exp(-75.*d*d)*.53+.18*max(0.,1.-d*2.);
 gl_FragColor=vec4(vec3(1.,.52,.094)*power*f,1.);
}`,{}, {transparent:true,blending:T.AdditiveBlending,depthWrite:false});
const magic=new T.Points(magicGeo,magicMat);magic.frustumCulled=false;scene.add(magic);
// The spark wakes inside the right lantern of the Lagree storefront,
// circles it briefly, then arcs into the sign for the reveal at 12 s.
const magicStart=9.6;
function route(t){
 const s=sm((t-magicStart)/.7),a=(t-magicStart)*4.1,r=.12+.5*s;
 const xx=shopLampX+r*cos(a),yy=3.205+.45*s+.09*sin(a*1.7),zz=shopLampZ+.26+r*sin(a);
 const k=step(t,10.35,11.98);
 return [mix(xx,0,k)-.6*sin(pi*k),mix(yy,3.38,k)+sin(pi*k)*.95,mix(zz,-3.38,k)+.7*sin(pi*k)]
}
function trace(t){
 magic.visible=t>magicStart&&t<13.12;if(!magic.visible)return;
 let p=magicPos.array;
 for(let k=0;k<magicCount;k++){
  let f=k/magicCount,v=t-f*1.1;
  if(v>12||v<magicStart){p[k*3]=0;p[k*3+1]=-200;p[k*3+2]=0;continue}
  let [x,y,z]=route(v),[r,b,a]=particles[k%440],g=f*min(1,(v-magicStart)/.5+.15);
  p[k*3]=x+(r-.5)*g*.91;p[k*3+1]=y+(b-.5)*g*.77-.28*f*f;p[k*3+2]=z+(a-.5)*g*.69
 }
 magicPos.needsUpdate=true
}
