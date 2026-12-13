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
function route(t){
 let u=clamp((t-.3)/10.93),x=37.5*(1-u)**1.56,k=step(t,8.71,11.98);
 let a=t*2.04;
 let xx=x-2.5+1.05*cos(a),yy=1.69+.636*sin(a),zz=1.51*sin(a+.93);
 return [mix(xx,0,k)+1.6*sin(pi*k)*sin(2*pi*k),mix(yy,3.38,k)+sin(pi*k)*1.25,mix(zz,-3.38,k)]
}
function trace(t){
 magic.visible=t>1.18&&t<13.12;if(!magic.visible)return;
 let p=magicPos.array;
 for(let k=0;k<magicCount;k++){
  let f=k/magicCount,v=t-f*1.1;
  if(v>12||v<1.18){p[k*3]=0;p[k*3+1]=-200;p[k*3+2]=0;continue}
  let [x,y,z]=route(v),[r,b,a]=particles[k%440];
  p[k*3]=x+(r-.5)*f*.91;p[k*3+1]=y+(b-.5)*f*.77-.28*f*f;p[k*3+2]=z+(a-.5)*f*.69
 }
 magicPos.needsUpdate=true
}
