const streetMat=shader(vp,`
 varying vec3 P;uniform sampler2D mirrorMap;uniform vec2 resolution;uniform vec3 focus;uniform float end,light;
 float hash(vec2 p){vec3 h=fract(vec3(p.xyx)*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
 float noise(vec2 p){vec2 i=floor(p);vec2 t=smoothstep(0.,1.,fract(p));return mix(mix(hash(i),hash(i+vec2(1,0)),t.x),mix(hash(i+vec2(0,1)),hash(i+1.),t.x),t.y);}
 void main(){
 vec2 p=P.xz;
 if(end>.5&&length(p+vec2(0.,2.45))>8.47)discard;
 float n=noise(7.*p)+noise(64.*p)*.29;
 vec2 q=p*vec2(2.31,4.9);q.x+=.5*mod(floor(q.y),2.);
 vec2 dist=abs(fract(q)-.5);float seam=smoothstep(.415,.5,max(dist.x,dist.y));
 vec2 uv=gl_FragCoord.xy/resolution;uv.y=1.-uv.y;
 uv+=(vec2(noise(p*23.),n)-vec2(.5,.6))*vec2(.012,.035)+seam*.004;
 vec3 a=texture2D(mirrorMap,uv).rgb;
 vec3 col=vec3(.013,.021,.032)*(.45+n)+a*(.15+.24*n);
 col*=1.-.52*seam;
 float foot=length((p-focus.xz)*vec2(.36,.78));
 col*=.14+.86*smoothstep(.39,1.16,foot);
 float dx=focus.x-p.x-2.15;
 float h=abs(abs(p.y-focus.z)-.66);
 float beam=exp(-2.*h*h/max(.025,.14+dx*.3))*smoothstep(-.21,.57,dx)*exp(-abs(dx)*.59);
 col+=vec3(.49,.79,1.)*beam*light*(.51+n)*(.78-.51*seam);
 col+=vec3(.55,.021,.005)*exp(-4.*h*h-abs(dx+4.55)*2.)*.55;
 col=mix(col,vec3(.113,.156,.218)*(.83+.096*n+.15*noise(p))*(.44+.56*smoothstep(0.,1.,1.-.2*(p.y-3.))),max(smoothstep(3.03,3.31,p.y+.33*n),smoothstep(1.43,1.72,-p.y+.23*n)));
 gl_FragColor=vec4(col,1.);}`,{mirrorMap:{value:refRT.texture},resolution:{value:new T.Vector2()}});
const road=mesh(scene,new T.PlaneGeometry(104,38),streetMat,11,0,0);road.rotation.x=-pi/2;
const globe=group(scene,0,4.25,-2.45),R=9.7;
const glass=mesh(globe,new T.SphereGeometry(R,80,55,0,tau,0,2.043),shader(vp,`
 varying vec3 P,N;uniform float end;
 void main(){
 vec3 n=normalize(N);vec3 v=normalize(cameraPosition-P);float d=max(0.,dot(v,n));
 float a=pow(1.-d,2.31);vec3 r=reflect(-v,n);
 float flare=exp(-380.*pow(r.x+.43,2.)-17.*pow(r.y-.87,2.)-11.*pow(r.z+.27,2.));
 float strip=exp(-200.*pow(r.x-.86,2.)-4.*pow(r.y-.45,2.)-32.*pow(r.z+.24,2.));
 vec3 h=vec3(.98,.85,.61)*a*.58+vec3(.73,.95,1.)*(flare*.47+.19*strip+.011);
 gl_FragColor=vec4(h*end,1.);
 }`,{}, {transparent:true,blending:T.AdditiveBlending,depthWrite:false}));glass.renderOrder=7;
let stand=new Batch();
for(let [y,r,t,d,col,e] of [[-.166,8.6,.21,8.6,snowWhite,0],[-.246,8.74,.34,8.75,gilt,-1],[-.539,8.62,.282,8.39,0x62101a,-1],[-1.305,8.4,1.36,8.71,0x780715,-1],[-2.08,8.77,.193,8.85,gilt,-1],[-2.419,8.84,.512,9.167,0x4b0a12,-1],[-2.75,9.153,.224,9.168,gilt,-1]]){
 stand.cyl(col,0,y-4.25,0,r,t,d,e,80)
}
for(let i=0;i<104;i++)stand.bulb(8.674*sin(tau*i/104),-4.91,8.674*cos(tau*i/104),.051,0xffb451,.79);
stand.done(globe);
for(let i=0;i<2;i++){
 let plaque=stamp(globe,i?'M E R R Y   C H R I S T M A S':'M O N I Q U E',i?9.47:7.38,1.078,0,-5.588,0,i?69:104);
 plaque.geometry.dispose();plaque.geometry=new T.PlaneGeometry(i?9.47:7.38,1.078,48,3);
 let pos=plaque.geometry.attributes.position;
 for(let j=0;j<pos.count;j++){let a=pos.getX(j)/8.59,r=8.627-.224*pos.getY(j);pos.setX(j,r*sin(a));pos.setZ(j,r*cos(a))}
 plaque.rotation.y=i*pi
}
function flurry(count,kind){
 let geo=new T.BufferGeometry(),xyz=[];
 for(let j=0;j<count;j++)xyz.push(rand(),rand(),rand());geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 let mat=shader(`
 varying float opacity,phase;uniform float time,end,height,kind;uniform vec3 focus;
 void main(){vec3 p=position;
 float u=fract(p.y-time*(.025+.039*fract(p.z*61.)));
 vec3 x=vec3(fract(p.x-focus.x/25.)*25.-12.5+focus.x,16.*u-.34,p.z*21.-8.2);
 x.x+=.42*sin(1.04*time+p.x*83.)+.39*sin(u*6.+p.z*77.);
 if(kind>0.)x=vec3((p.x-.5)*98.,(p.y-.39)*87.,-16.-p.z*30.);
 vec4 pos=viewMatrix*vec4(x,1.);
 float d=length(x-vec3(0.,4.25,-2.45));
 phase=fract(p.z*64.);
 float a=mix(1.,1.-smoothstep(8.4,9.3,d),end);
 opacity=a*min(1.,-pos.z*.21)*(.19+.71*phase)*(.82+.18*cos(time*2.+p.y*85.));
 if(kind>0.)opacity=end*.128*(.3+.7*phase);
 gl_PointSize=kind>0.?max(2.,height*phase*.086):clamp(height*(.006+.028*phase)/max(.1,-pos.z),1.,18.);
 gl_Position=projectionMatrix*pos;
 }`,`varying float opacity,phase;uniform float kind;
 void main(){float d=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.1,1.,d));
 vec3 col=vec3(.99,.96,.85);if(kind>0.){a=.7*(1.-smoothstep(.7,1.,d));col=mix(vec3(.38,.07,.01),vec3(.98,.56,.08),phase);}
 gl_FragColor=vec4(col*opacity*a,1.);}`,{kind:{value:kind}},{blending:T.AdditiveBlending,transparent:true,depthWrite:false});
 let pts=new T.Points(geo,mat);pts.frustumCulled=false;scene.add(pts);return pts
}
const flakes=flurry(2920,0),farDust=flurry(214,1);
const origin=V(0,4.25,-2.45),look=V();
let yaw=0,desiredYaw=0,drag=null;
c.addEventListener('pointerdown',e=>{drag=[e.clientX,desiredYaw];c.setPointerCapture(e.pointerId)});
c.addEventListener('pointermove',e=>{if(drag)desiredYaw=drag[1]+(drag[0]-e.clientX)*(lastT>30?pi/(c.clientWidth*.57):.002)});
c.addEventListener('pointerup',()=>{drag=null;if(lastT<31)desiredYaw=0;else desiredYaw=Math.round(desiredYaw/pi)*pi});
c.addEventListener('pointercancel',()=>{drag=null;desiredYaw=0});
function photo(t){
 // An eased dolly approach, chase, low front three-quarter view, storefront and crane.
 let u=clamp((t-.3)/10.93),x=37.5*(1-u)**1.56;
 let dx,dz,cy,tx,ty,tz,fov=50;
 const q=(a,b)=>step(t,a,b);
 if(t<4.51){
  let a=q(.6,4.61);
  // Hold the higher angle until the couple clears the roof of the car.
  dx=mix(8.74,7.86,a);dz=mix(4.84,3.39,a);cy=mix(4.55,1.28,q(2.6,4.61));ty=mix(2.31,1.81,a);tx=.62;tz=0
 }else if(t<9){
  let a=q(4,9.95);dx=mix(-8.39,-7.25,a);dz=mix(7.13,9.86,a);cy=mix(1.07,2.36,a);ty=mix(2.22,2.492,a);tx=-.355;tz=.04;fov=51
 }else if(t<18){
  let a=q(8.85,16.83);dx=mix(-7.25,2.68,a);dz=mix(9.86,15.04,a)+1.03*sin(a*pi);cy=mix(2.36,4.782,a);ty=mix(2.492,4.285,a);tx=-.355*(1-a);tz=-a*1.07;
 }else if(t<28.4){
  let a=q(18,22.52),b=q(22.5,28.4);
  dx=2.68-9.25*a-.62*b;dz=15.04-8.27*a+7.24*b;cy=4.782-3.28*a+1.16*b;ty=4.285-2.076*a+.948*b;tx=-2.43*a+1.99*b;tz=-1.07+.27*a
 }else{
  let a=q(28.4,33.3);
  dx=mix(-7.19,0,a);dz=mix(14.01,-2.45+53.8,a);cy=mix(2.662,7.3,a);
  tx=mix(-.44,0,a);ty=mix(3.157,6.254,a);tz=mix(-.8,-2.45,a)
 }
 let widthFix=(.4614/eye.aspect);eye.fov=2*Math.atan(Math.tan(fov*pi/360)*max(1,widthFix))*180/pi;
 eye.updateProjectionMatrix();
 const s=q(28.78,30.14),zoom=q(28.4,33.3);
 uni.end.value=s;uni.time.value=clock;uni.focus.value.set(x,0,0);
 uni.warm.value=1-.65*q(10.28,11.48)+.65*q(11.69,12.17);
 let blink=exp(-(((t-21.369)*18)**2))+exp(-(((t-21.618)*18)**2));
 uni.light.value=1-q(20.5,21.05)+blink;headlights.visible=uni.light.value>.22;
 reveal.scale.x=max(.0001,1-q(11.73,12.18));reveal.visible=t<12.18;inside.userData.nameplate.visible=t>11.97;
 vehicle.position.set(x,.005,0);
 animateVillage(t);
 sleighPass(t);
 for(let w of wheels)w.rotation.z=-x/.349;
 vehicle.rotation.z=.003*sin(x*2)-.009*q(9,10.6)*(1-q(10.6,11.66));
 sign.visible=t>17.9;sign.position.y=-3.3*(1-q(18.39,20.18));board.rotation.y=pi*(1-q(21.97,22.75))+.18*sin((t-22.75)*12)*q(22.7,22.82)*(1-q(22.82,23.64));
 globe.visible=s>.01;outside.visible=s<.6;outside.position.y=-16*step(s,0,.6);
 if(t<.3){desiredYaw=0;yaw=0}
 yaw+=(desiredYaw-yaw)*.12;
 let a=zoom*(.158*sin((t-31)*.57))+Math.max(-.23,Math.min(.23,yaw))*(1-zoom)+zoom*yaw;
 let v=V(dx-tx,cy-ty,dz-tz).applyAxisAngle(V(0,1,0),a);
 look.set(x+tx,ty,tz);eye.position.copy(look).add(v);eye.lookAt(look);eye.updateMatrixWorld();
 dome.position.copy(eye.position)
}
function paint(t){
 photo(t);trace(t);
 const weight=uni.height.value;
 streetMat.uniforms.resolution.value.set(buffer.width,buffer.height);
 mirror.copy(eye);mirror.position.y*=-1;mirror.lookAt(look.x,-look.y,look.z);
 road.visible=globe.visible=flakes.visible=false;uni.height.value=weight*.5;
 renderer.setRenderTarget(refRT);renderer.render(scene,mirror);
 road.visible=flakes.visible=true;globe.visible=uni.end.value>.01;uni.height.value=weight;
 renderer.setRenderTarget(buffer);renderer.render(scene,eye);
 quad.material=bright;renderer.setRenderTarget(blurRT);renderer.render(screen,orth);
 quad.material=film;renderer.setRenderTarget(null);renderer.render(screen,orth)
}
function prepare(){
 resizeGL();new ResizeObserver(resizeGL).observe($('film'));vehicle.visible=globe.visible=road.visible=flakes.visible=false;
 probe.position.set(0,1.09,0);probe.update(renderer,scene);
 vehicle.visible=road.visible=flakes.visible=true;paint(0);
}
