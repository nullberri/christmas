const $=id=>document.getElementById(id), c=$('hud'), music=$('music'), seal=new Image();
const W=430,mid=215,pi=Math.PI, tau=pi*2,{sin,cos,pow,abs,min,max,sqrt,exp}=Math;
let g=c.getContext('2d',{alpha:true}),H=932,dpr=2,mode='ready',startTime=0,stopped=0,clock=0,quiet=false;
let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function layout(){
 const r=c.getBoundingClientRect();H=Math.round(W*r.height/r.width);dpr=min(2.6,Math.max(1.4,r.width*devicePixelRatio/W));c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);g.setTransform(c.width/W,0,0,c.height/H,0,0);
}
layout();
let seed=20231225;function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const particles=Array.from({length:450},()=>Array.from({length:6},rand)),clamp=x=>min(1,max(0,x)),sm=x=>(x=clamp(x),x*x*(3-2*x)),step=(t,a,b)=>sm((t-a)/(b-a)),mix=(a,b,p)=>a+(b-a)*p,mod=(a,b)=>(a%b+b)%b;
function at(x,y,scale,fn,sy=scale,ang=0){g.save();g.translate(x,y);g.rotate(ang);g.scale(scale,sy);fn();g.restore()}
function fade(a,fn){if(a<=0)return;g.save();g.globalAlpha*=min(a,1);fn();g.restore()}
function stops(v,colors){colors.forEach((a,i)=>v.addColorStop(i/(colors.length-1),a));return v}
function lin(y,h,...cs){return stops(g.createLinearGradient(0,y,0,h),cs)}
function hor(x,w,...cs){return stops(g.createLinearGradient(x,0,w,0),cs)}
function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
function oval(x,y,w,h,col,st,l=1){g.beginPath();g.ellipse(x,y,w,h,0,0,tau);if(col){g.fillStyle=col;g.fill()}if(st){g.strokeStyle=st;g.lineWidth=l;g.stroke()}}
function path(d,fill,st,w=1){let p=new Path2D(d);if(fill){g.fillStyle=fill;g.fill(p)}if(st){g.strokeStyle=st;g.lineWidth=w;g.stroke(p)}return p}
function txt(s,y,size,style='',color='#fff5e4',x=mid,width=391){
 g.font=style+' '+size+'px Georgia, "Times New Roman", serif';g.textBaseline='middle';g.textAlign='center';g.fillStyle=color==='gold'?lin(y-size*.48,y+size*.54,'#ffe3a8','#fff6d6','#e4ae5f','#ffedc0'):color;
 halo(size,()=>g.strokeText(s,x,y,width));g.fillText(s,x,y,width)
}
// A soft dark edge that blurs out into the scene, so text reads over bright
// frames without shading the picture. The blur is in device pixels.
function halo(size,draw){
 g.save();g.lineJoin='round';g.lineWidth=size*.1;g.strokeStyle='rgba(0,12,12,.42)';
 g.shadowColor='rgba(0,10,10,.78)';g.shadowBlur=size*.42*dpr;draw();g.restore()
}
function label(s,y,x=mid,size=11,col='#f7d3a1',gap=2.6){
 g.fillStyle=col;g.font='500 '+size+'px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';let w=g.measureText(s).width+gap*(s.length-1),p=x-w/2;
 for(let ch of s){let ww=g.measureText(ch).width;halo(size*1.6,()=>g.strokeText(ch,p+ww/2,y));g.fillText(ch,p+ww/2,y);p+=ww+gap}
}
function make(w,h,m,fn){let prev=g,can=document.createElement('canvas');can.width=w*m;can.height=h*m;g=can.getContext('2d');g.scale(m,m);fn();g=prev;return can}
const lights=['#fff3ba','#ffaf49','#9deeff','#ff3822','#fffcf7'].map(col=>make(128,128,1,()=>{
 let a=g.createRadialGradient(64,64,0,64,64,64);
 for(let [p,v] of [[0,'ff'],[.07,'b0'],[.22,'53'],[.53,'1c'],[1,'00']])a.addColorStop(p,col+v);
 rect(0,0,128,128,a)
}));
function glow(x,y,r,alpha=1,n=0){let o=g.globalAlpha;g.globalAlpha*=clamp(alpha);g.drawImage(lights[n],x-r,y-r,2*r,2*r);g.globalAlpha=o}
function star(x,y,r,a=1,rot=0){if(r<=0||a<=0)return;glow(x,y,r*2.9,a*.7,1);at(x,y,r,()=>{g.globalAlpha*=a;path('M0 -1 Q.03 -.07 .7 0 Q.03 .07 0 1 Q-.03 .07 -.7 0 Q-.03 -.07 0 -1','#ffefba')},r,rot)}
function rule(y,w=83){rect(mid-w,y,w*2,.8,hor(mid-w,mid+w,'#efbc6c00','#fad193','#efbc6c00'));star(mid,y,11)}
function title(t,a,b,draw){let op=step(t,a,a+.65)*(1-step(t,b-.55,b));fade(op,()=>at(0,(1-op)*12,1,draw))}
function snow(t,amount,speed=0,wind=0){
 let op=g.globalAlpha;
 for(let j=0;j<amount;j++){
  let [a,b,d,u,w,v]=particles[j],z=.32+1.25*d**3,r=.45+2.45*d**5;
  let x=mod(a*550+z*(12*t-speed)+sin(t*1.3+u*28)*14*z,550)-60,y=mod(b*(H+80)+t*49*z+8*sin(v*19+t*.86),H+80)-40;
  g.globalAlpha=op*(.21+.48*w)*(.86+.14*sin(t*2+v*25))*(y<H*.33?.59:1);
  if(d>.93)glow(x,y,3.6*r,.86,4);
  else if(wind>1) {g.strokeStyle='#f4feff';g.lineWidth=r;g.beginPath();g.moveTo(x,y);g.lineTo(x+wind*z,y-2*z);g.stroke()}
  else oval(x,y,r,r,'#fffcf5')
 }g.globalAlpha=op
}
function burst(x,y,p,n=130,r=200){
 if(p<0||p>=1)return;
 fade((1-p)**1.3,()=>{for(let [a,b,d,h] of particles.slice(0,n)){let rad=(.15+b)*r*(1-(1-p)**3);let xx=x+rad*cos(a*tau),yy=y+rad*sin(a*tau)+100*p*p;glow(xx,yy,3+d*9,.98,1);if(h>.84)star(xx,yy,7*d,1,p*3);else oval(xx,yy,d*1.4,d*1.4,'#fff8d3')}})
}
function comet(p,route,tail=.23){
 if(p<0||p>1+tail)return;
 for(let [a,b,d,h,k] of particles.slice(0,170)){let v=p-a*tail;if(v<0||v>1)continue;
 let [x,y]=route(v);glow(x+(b-.5)*a*59,y+(d-.5)*a*75,k*9+1,1-a,h>.5?1:0)}
 if(p<1){let [x,y]=route(p);glow(x,y,66,1,1);star(x,y,20,1,2*p)}
}
const opensAt=new Date('2026-12-24T08:00:00').getTime(); // Local time on the viewer’s device.
function secondsLeft(){return demo?0:max(0,Math.ceil((opensAt-Date.now())/1000))}
let remaining,units;
function updateEnvelope(){
 const seconds=secondsLeft();
 if(seconds===remaining)return;
 const locked=seconds>0;
 if(remaining===undefined||locked!==(remaining>0)){
  $('open').disabled=locked;
  $('countdown').hidden=!locked;
  $('spoken').textContent=locked?'Monique’s envelope opens December 24 at 8 AM.':'A Christmas surprise for Monique. Tap the seal to open.'
 }
 remaining=seconds;
 if(locked){
  units=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];
  const [d,h,m,s]=units;
  $('countdown').textContent=`${d} days, ${h} hours, ${m} minutes, ${s} seconds remaining`
 }
}
function intro(t){
 const h=W*seal.height/seal.width,w=H>h?H*seal.width/seal.height:W,hh=max(H,h);
 let x=mid+(0.52-.5)*w,y=H*.5+hh*.148;
 g.drawImage(seal,(W-w)/2,(H-hh)/2,w,hh);
 if(textShading)rect(0,H*.737,W,H*.263,lin(H*.737,H,'#05131300','#011313db','#011516'));
 snow(clock,113);
 let u=t<0?0:step(t,0,1.15);
 fade(1-u,()=>{
  label('A CHRISTMAS SURPRISE',H*.146);txt('for',H*.206,32,'italic');
  txt('Monique',H*.279,89,'','gold');rule(H*.359);
  glow(x,y,76,.22+.11*sin(clock*2.6),1);star(x+30,y-39,12+6*sin(clock*2.6),.97);
  if(t<0&&remaining>0){
   label('OPENS DECEMBER 24 AT 8 AM',H*.814,mid,12,'#fff2d8',2.15);
   ['DAYS','HOURS','MINUTES','SECONDS'].forEach((name,i)=>{
    const cx=mid+(i-1.5)*88;
    txt(String(units[i]).padStart(2,'0'),H*.875,38,'','gold',cx);
    label(name,H*.922,cx,10,'#f5d8aa',1.5)
   });
   return
  }
  oval(x,y,54+mod(clock,2.4)*7,54+mod(clock,2.4)*7,null,'rgba(255,222,136,'+((1-mod(clock,2.4)/2.4)*.58)+')',1.15);
  label('TAP THE SEAL TO OPEN',H*.879,mid,12,'#fff2d8',2.15);
  if(!quiet)txt('Best with sound',H*.921,16,'italic','#f5d8aa')
 });
 if(t>=0){burst(x,y,t/1.78,280,566);glow(x,y,830*u,u*.83,1);
 comet(t/1.27,q=>[x+120*sin(2*pi*q),y-q*H*.56])}
}
const signOff=demo?'Love you, Monique.':'Love you stinker.';
const sleighExit=8.94;
// Hold the original title and camera timeline during the extended drive.
const extraDrive=16,filmEnd=39+extraDrive;
function storyTime(elapsed){return elapsed-min(extraDrive,max(0,elapsed-18))}
// Front bumper crosses the garage threshold at x = -9.5.
const parkingCue=22.85;
// The shading behind the captions, in story time. Off while trying the scene without it.
const textShading=false;
// It fades exactly with the text. Back-to-back captions share one stretch, so it
// does not flicker between them, and it starts under the opening seal.
function captionShade(t){
 let k=0;
 for(const [a,b] of [[-1,sleighExit],[11.9,18],[18.08,21.84],[parkingCue,99999]])k=max(k,step(t,a,a+.65)*(1-step(t,b-.55,b)));
 return k
}
function message(t){
 title(t,1.62,4.78,()=>{txt('This Christmas…',H*.209,46,'italic','gold');rule(H*.278)});
 title(t,4.83,sleighExit,()=>{txt('Who needs',H*.161,46);txt('a sleigh?',H*.236,74,'italic','gold')});
 title(t,11.9,18,()=>{txt('Lagree Pilates',H*.163,61,'','gold');rule(H*.226);fade(step(t,12.45,13.3),()=>txt('Your classes are on me.',H*.274,30,'italic'))});
 title(t,18.08,21.84,()=>{txt('And the real',H*.153,42);txt('Christmas miracle?',H*.23,47,'italic','gold')});
 title(t,parkingCue,28.45,()=>{txt('Parking.',H*.164,79,'','gold');rule(H*.23);fade(step(t,parkingCue+.75,parkingCue+1.55),()=>txt('That’s on me, too.',H*.28,34,'italic'))});
 title(t,28.65,33.38,()=>{txt('My favorite place',H*.161,42);txt('in the world?',H*.23,54,'italic','gold')});
 title(t,33.37,99999,()=>{txt('Right next to you.',H*.122,31,'italic');rule(H*.169);
 fade(step(t,34.4,35.25),()=>{txt('Merry Christmas,',H*.219,42,'','gold');txt('Monique.',H*.285,56,'italic','gold');txt(signOff,H*.829,32,'italic')})});
 if(t>29.5){
  let y=H*.535-min(122,H*.117);
  function heart(p){let a=p*tau;return[mid+39*sin(a)**3,y-2.34*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))]}
  let q=clamp((t-30.4)/2.7);
  fade(1-step(t,33.3,34.6),()=>{for(let i=0;i<145*q;i++){let [x,yy]=heart(i/145);glow(x,yy,5,.63,1);oval(x,yy,1.25,1.25,'#fff3ae')}});
  comet((t-30.4)/2.7,heart,.18)
 }
}
const taps=[];
const descriptions=[
 [0,'A golden seal opens.'],[2,'This Christmas… A walker slips. Their partner reaches down.'],
 [5,'Who needs a sleigh? Santa flies above a black 2023 Prius in the snowy village.'],
 [12,'Lagree Pilates. Your classes are on me.'],
 [18,'The Prius passes more pedestrians and turns right off Mateo.'],
 [23.8,'Santa waves at the car as he walks a tiny red-nosed reindeer on a leash.'],
 [30.2,'The Prius stops at Molino while a blue BMW X3 drives past and turns into the garage.'],
 [18.08+extraDrive,'And the real Christmas miracle? A left onto Molino.'],
 [parkingCue+extraDrive,'Parking. That’s on me, too. A right into the garage, then an end spot beside Santa’s sleigh.'],
 [28.7+extraDrive,'My favorite place in the world?'],[33.4+extraDrive,'Right next to you.'],[34.7+extraDrive,`Merry Christmas, Monique. ${signOff} Swipe to turn the globe. Pinch to zoom.`]
];
// The story waits at each gift. The ambient clock keeps snow and lights moving.
const parkingStop=27.85,carLockTime=parkingStop+extraDrive,sleighLockTime=12.96;
const giftStops=[16.75,carLockTime];
let audioContext,masterGain,lockSound,usePlayer=false,carLockedAt=-Infinity;
// This clock continues through gift holds, but freezes with a manual pause.
function effectTime(){return audioContext?.currentTime??now()}
// The recording has two chirps 240 ms apart. Both vehicles blink in time.
function lockFlash(age){return age>=0&&(age<.13||(age>=.24&&age<.37))}
function lockChirp(){
 if(!lockSound||quiet)return;
 const sound=audioContext.createBufferSource();
 sound.buffer=lockSound;sound.connect(masterGain);sound.start()
}
let santaStory=false;
let nextGift=0,prev=0,lastCue='',lastT=0,perfFrames=0,perfTime=0;
function live(t,cues){let line=cues.filter(item=>t>=item[0]).pop()?.[1];if(line&&line!==lastCue){$('spoken').textContent=line;lastCue=line}}
function now(){return performance.now()*.001}
function update(ms){
 const dt=Math.min(.08,(ms-prev)*.001);
 if(ms-prev<(mode==='run'?15:32)){requestAnimationFrame(update);return}
 prev=ms;
 if(mode==='run'&&lastT>1.9&&lastT<24+extraDrive&&dt>0&&pix>.65){perfFrames++;perfTime+=dt;if(perfFrames===40){if(perfTime>1.72){pix*=.8;resizeGL()}perfTime=0;perfFrames=0}}
 if(mode!=='paused'&&mode!=='seek'){
  clock+=reduced?.4*dt:dt;
  let t=mode==='ready'?-1:mode==='done'?filmEnd:mode==='gift'?stopped:now()-startTime;
  if(mode==='run'){
   // Trigger once on crossing the cue, even if a frame was skipped.
   if(santaStory&&lastT<sleighLockTime&&t>=sleighLockTime)lockChirp();
   if(!santaStory&&nextGift<giftStops.length&&t>=giftStops[nextGift]){
    t=giftStops[nextGift++];
    if(t===carLockTime){carLockedAt=effectTime();lockChirp()}
    waitForTap(t,true)
   }
   if(t>=(santaStory?santaDuration:filmEnd)){
    if(santaStory)endSantaStory();
    mode='done';t=filmEnd;$('again').hidden=false;$('pause').hidden=true
   }
   live(t,santaStory?santaCues:descriptions)
  }
  lastT=t;show(t);
  if(demo)updateTimeline(t)
 }
 requestAnimationFrame(update)
}
async function decodeClip(url){
 const response=await fetch(url);
 return audioContext.decodeAudioData(await response.arrayBuffer())
}
function playFallback(){
 usePlayer=true;
 if(document.hidden||mode==='paused')return;
 // Keep the lock cue available if only the longer score failed to decode.
 audioContext?.resume().catch(()=>{});
 if(music.paused)music.play().catch(()=>{})
}
function soundOn(){
 if(usePlayer||!window.AudioContext){playFallback();return}
 if(!audioContext){
  try{
   // Decode once. At 32 kHz the two-minute stereo buffer takes about 29 MiB.
   // A looping buffer stays on the audio clock even during a long gift hold.
   try{audioContext=new AudioContext({sampleRate:32000})}
   catch{audioContext=new AudioContext()}
   masterGain=audioContext.createGain();
   masterGain.gain.value=quiet?0:1;
   masterGain.connect(audioContext.destination)
  }catch{playFallback();return}
  decodeClip('lock.mp3').then(buffer=>{lockSound=buffer}).catch(()=>{});
  decodeClip(music.src).then(buffer=>{
   const track=audioContext.createBufferSource();
   track.buffer=buffer;
   track.loop=true;
   track.connect(masterGain);
   track.start()
  }).catch(playFallback)
 }
 audioContext.resume().catch(()=>{})
}
function pauseAudio(){
 music.pause();audioContext?.suspend().catch(()=>{})
}
function start(){
 if(mode==='run'||(mode==='ready'&&secondsLeft()>0))return;
 if(mode!=='paused')resetView();
 if(mode==='ready'||mode==='done'){
  nextGift=0;stopped=0;clock=2;carLockedAt=-Infinity;lastCue='';desiredYaw=0;yaw=0
 }
 startTime=now()-stopped;mode='run';$('open').hidden=$('again').hidden=$('resume').hidden=$('giftContinue').hidden=true;$('pause').hidden=false;
 soundOn()
}
function waitForTap(t,atGift=false){
 if(mode!=='run')return;
 stopped=t;mode=atGift?'gift':'paused';$('pause').hidden=true;
 if(!atGift)pauseAudio();
 const button=$(atGift?'giftContinue':'resume');
 button.hidden=false;
 button.focus({preventScroll:true})
}
$('open').onclick=$('again').onclick=$('resume').onclick=start;
$('giftContinue').onclick=e=>{if(!e.detail||!pinched)start()};
$('pause').onclick=()=>waitForTap(lastT);
// Demo and the regular card share the same preference on this device.
const muteKey='christmas-snowglobe.muted';
function applyMute(){
 music.muted=quiet;
 if(masterGain)masterGain.gain.setTargetAtTime(quiet?0:1,audioContext.currentTime,.008);
 $('sound').setAttribute('aria-label',quiet?'Turn music on':'Mute music');
 $('sound').setAttribute('aria-pressed',quiet);
 $('wave').setAttribute('d',quiet?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8M19 5q7 7 0 14');
}
try{quiet=localStorage.getItem(muteKey)==='true'}catch{ /* Storage may be disabled. */ }
applyMute();
$('sound').onclick=()=>{
 quiet=!quiet;
 applyMute();
 try{localStorage.setItem(muteKey,String(quiet))}catch{ /* Keep the choice for this session. */ }
 if(!quiet&&mode!=='ready'&&mode!=='paused')soundOn()
};
c.addEventListener('pointerdown',e=>{if(!e.isPrimary||santaStory||onSleigh(e))return;let box=c.getBoundingClientRect();taps.push({x:(e.clientX-box.left)*W/box.width,y:(e.clientY-box.top)*H/box.height,t:clock});if(taps.length>6)taps.shift()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  if(mode==='run')waitForTap(lastT);
  else pauseAudio()
 }else if(mode==='gift'||mode==='done')soundOn()
});
function load(im,url){return new Promise((yes,no)=>{im.onload=yes;im.onerror=no;im.src=url})}
