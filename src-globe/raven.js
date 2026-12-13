// Both sides of the garage-to-globe dissolve use the same raven model.
// Local +X points down the bill and the origin sits between the claws.
function makeRaven(parent){
 const bird=group(parent),body=group(bird,0,.307),head=group(body,.164,.202);
 const black=0x0a111c,blue=0x192b43,slate=0x364863;
 const b=new Batch();
 for(const s of [-1,1]){
  const z=.062*s;
  b.rod(black,[-.035,.24,z],[.018,.04,z],.027);
  for(let j=-1;j<=1;j++)b.line(black,[[.018,.05,z],[.115,.036,z+j*.032],[.123,-.014,z+j*.035]],.011);
  b.rod(black,[.01,.044,z],[-.083,.01,z],.013)
 }
 b.done(bird);
 const chest=new Batch();
 chest.egg(black,0,0,0,.267,.172,.151);
 chest.egg(black,.136,.086,0,.15,.172,.136);
 for(let i=-2;i<=2;i++){
  const z=i*.042;
  chest.rod(i%2?black:blue,[-.119,-.015,z*.52],[-.557+.028*abs(i),-.138,z],.062,0,7,.019)
 }
 chest.rod(0xa51022,[.082,.069,0],[.136,.15,0],.156,0,14,.14);
 chest.egg(gilt,.236,.086,.093,.032,.033,.029,-1);
 chest.done(body);
 const face=new Batch();
 face.egg(black,0,0,0,.151,.145,.133);
 face.rod(black,[.094,.018,0],[.307,-.007,0],.075,0,8,.022);
 face.rod(black,[.301,0,0],[.328,-.044,0],.023,0,7,.003);
 face.rod(slate,[.13,.063,0],[.304,.006,0],.017,0,6,.005);
 for(let s of [-1,1]){
  face.egg(0xffbf55,.062,.032,.115*s,.026,.026,.017,1.07);
  face.egg(0x05080e,.069,.034,.127*s,.016);
  face.egg(0xfff4e0,.073,.044,.136*s,.006,.006,.006,2)
 }
 face.done(head);
 const wings=[];
 for(let s of [-1,1]){
  const shoulder=group(body,.086,.055,s*.098);
  const folded=new Batch();
  folded.egg(blue,-.135,-.038,s*.023,.219,.128,.067);
  for(let i=0;i<5;i++){
   const y=.043-i*.036;
   folded.rod(i%2?black:blue,[-.085,y,.069*s],[-.47+i*.044,y-.056,.055*s],.032,0,7,.008)
  }
  const open=new Batch();
  open.rod(blue,[0,0,0],[-.028,.04,.28*s],.105,0,8,.147);
  for(let i=0;i<8;i++){
   const x=.072-i*.047;
   open.rod(i%2?black:blue,[x*.65,.03,.21*s],[x*1.35-.078,-.018,(.828-i*.045)*s],.066,0,6,.011)
  }
  wings.push({s,shoulder,folded:folded.done(shoulder),open:open.done(shoulder)})
 }
 return {bird,body,head,wings}
}
const lampRaven=makeRaven(inside),railRaven=makeRaven(district);
lampRaven.bird.position.set(-shopLampX,3.825,shopLampZ);
lampRaven.bird.rotation.y=-.35;
function ravenPose({body,head,wings},flight,beat,dip){
 body.position.y=.307-.076*dip+.006*sin(clock*3);
 body.rotation.z=.24-.32*flight-.15*dip;
 head.rotation.z=-body.rotation.z+.11*sin(clock*2.6);
 head.rotation.y=.48*sin(clock*1.4)+.21*sin(clock*3.1);
 for(const {s,shoulder,folded,open} of wings){
  shoulder.rotation.x=-s*flight*(.24+.94*sin(beat));
  open.visible=flight>.025;
  folded.visible=flight<.44;
  open.scale.z=max(.001,flight)
 }
}
function animateRavens(t){
 ravenPose(lampRaven,0,0,0);
 const {bird}=railRaven;
 bird.visible=t>24.8&&!santaStory;
 if(!bird.visible)return;
 // Brake above the hood, flare the wings, then settle on the top rail.
 const u=clamp((t-24.8)/2.79),remain=(1-u)**1.54;
 const fold=step(t,27.52,27.81),dip=sin(pi*step(t,27.59,27.84));
 bird.position.set(2.27-5.65*remain,1.724+2.62*remain+.13*sin(u*7*pi)*(1-u),-28.15+5.14*remain);
 bird.rotation.y=.71-1.22*step(t,27.4,27.83);
 ravenPose(railRaven,1-fold,21.4*(t-24.8),dip)
}
