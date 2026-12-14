// Two rows of four miniature sets baked with Cycles. All panes in one
// building share a draw call. Their trim and mullions sit in front in 3D.
const roomAtlas=new T.Texture(new Image());
roomAtlas.colorSpace=T.SRGBColorSpace;
roomAtlas.anisotropy=4;
const windowGlass=shader(`
 attribute vec3 paint;
 varying vec3 P,room,view;
 void main(){
  P=(modelMatrix*vec4(position,1.)).xyz;
  view=(cameraPosition-P)*mat3(modelMatrix);
  room=paint;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,`
 uniform sampler2D atlas;
 uniform float warm,time;
 varying vec3 P,room,view;
 `+fogGL+`
 void main(){
  vec3 v=normalize(view);
  vec2 uv=room.xy-.5;
  vec2 tile=vec2(mod(room.z,4.),1.-floor(room.z/4.));
  vec2 st=.5+.875*uv-.055*v.xy;
  vec3 interior=texture2D(atlas,(tile+st)*vec2(.25,.5)).rgb;
  float edge=max(abs(uv.x),abs(uv.y));
  float flicker=1.+.025*sin(time*3.+room.z+P.x);
  vec3 light=(interior*1.42+vec3(.044,.013,.003))*warm*flicker;
  light*=1.-.51*smoothstep(.38,.51,edge);
  float grazing=pow(1.-abs(v.z),3.);
  vec3 shine=vec3(.036,.078,.121)*(.16+grazing+max(0.,v.y));
  gl_FragColor=vec4(haze(mix(light,shine,.52*grazing)+shine,P),1.);
 }`,{atlas:{value:roomAtlas}});
function interior(b,x,y,z,w,h,room){
 const panes=b.panes??=new Batch();
 for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
  panes.p.push(x+w*(u-.5),y+h*(v-.5),z);
  panes.n.push(0,0,1);
  panes.k.push(u,v,room);
  panes.e.push(0)
 }
 const i=panes.e.length-4;
 panes.index.push(i,i+1,i+2,i,i+2,i+3)
}
function cascade(b,x,y,z,w){
 const count=Math.ceil(w*7.8);
 for(let i=0;i<=count;i++){
  let p=i/count,X=x+(p-.5)*w,Y=y-.174*sin(p*pi);
  b.put(balls,i%2?0x104326:0x18331e,X,Y,z,.117,.086,.098);
  if(i%2===0)b.bulb(X,Y-.03,z+.104,.039,0xffbf60,1.01);
  if(i%4===0)b.egg(red,X,Y-.078,z+.084,.051,.065,.051,-1)
 }
}
