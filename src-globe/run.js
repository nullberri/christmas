function show(elapsed){
 const t=storyTime(elapsed);
 g.clearRect(0,0,W,H);
 if(santaStory){showSanta(elapsed);return}
 if(t<0){updateEnvelope();intro(-1)}
 else{
  paint(t,elapsed);
  updateSleighTarget(t);
  // Ease the title shading above the rooftops to let the distant sleigh show through.
  const sky=step(t,4.51,5.8)*(1-step(t,sleighExit,9.9))
   +.82*step(elapsed,17.8,18.7)*(1-step(elapsed,17+extraDrive,18.1+extraDrive));
  // The shading only sits behind captions, so the scene keeps its light between them.
  if(textShading)fade(captionShade(t)*(1-step(cameraZoom,1.08,1.55)),()=>rect(0,0,W,H*.411,lin(0,H*.411,`rgba(0,16,16,${.933-.61*sky})`,`rgba(0,23,22,${.91-.19*sky})`,'#001617bd','#00151600')));
  if(t>0){
   fade(1-step(cameraZoom,1.08,1.55),()=>message(t));
   // A small pop at the lantern as the spark steps out of it.
   if(t>=magicStart&&t<magicStart+.9){
    let pos=V(shopLampX,3.205,shopLampZ+.26).project(eye);
    burst((pos.x+1)*W/2,(1-pos.y)*H/2,(t-magicStart)/.9,60,70)
   }
   if(t>=12&&t<14.2){
    let pos=V(0,3.38,-3.42).project(eye);
    burst((pos.x+1)*W/2,(1-pos.y)*H/2,(t-12)/2.2,191,244)
   }
   burst(mid,H*.56,(t-globePullback+.28)/1.9,214,350);
   if(t<1.6)fade(1-step(t,.6,1.58),()=>intro(t));
   for(let i of [1.25,12])fade(.36*exp(-abs(t-i)*8),()=>rect(0,0,W,H,'#ffdfab'));
   if(textShading&&t<30)fade(1-step(t,28,30),()=>rect(0,H*.777,W,.225*H,lin(H*.777,H,'#01101500','#02171b8c','#001919eb')));
   fade(step(t,30.9,31.7)*(1-step(t,33.45,34.31)),()=>label('SWIPE TO TURN  ·  PINCH TO ZOOM',H*.874,mid,11,'#ffdfa3',1.94));
   if(t>36&&cameraZoom<1.1)fade(step(t,36.3,37.1)*(1-step(abs(desiredYaw),.1,1)),()=>label('SWIPE TO TURN  ·  PINCH TO ZOOM',H*.875,mid,10,'#ffdfa3',1.8));
  }
 }
 for(let q of taps)burst(q.x,q.y,(clock-q.t)/1.1,53,97);
 while(taps.length&&clock-taps[0].t>1.15)taps.shift()
}
// Only the demo allows seeking. Scrubbing changes the picture without
// seeking the independent music loop or playing every skipped sound effect.
const seek=$('seek');
function updateTimeline(t){
 const end=santaStory?santaDuration:filmEnd;
 const format=value=>'0:'+Math.floor(value).toString().padStart(2,'0');
 t=max(0,t);
 if(+seek.max!==end){
  seek.max=end;$('duration').textContent=format(end);
  seek.setAttribute('aria-label',santaStory?'Santa demo time':'Demo time')
 }
 if(mode!=='seek')seek.value=t;
 const label=format(t);
 if($('elapsed').textContent!==label)$('elapsed').textContent=label
}
function setupTimeline(){
 let paused=false,preview=0;
 updateTimeline(0);$('timeline').hidden=false;
 seek.oninput=()=>{
  if(mode!=='seek'){
   paused=mode==='paused';mode='seek';
   resetView();desiredYaw=yaw=0;lastCue='';taps.length=0;carLockedAt=-Infinity;
   for(const id of ['open','giftContinue','resume','again','pause','ride'])$(id).hidden=true
  }
  lastT=stopped=seek.valueAsNumber;
  nextGift=giftStops.filter(t=>t<lastT).length;
  updateTimeline(lastT);
  if(!preview)preview=requestAnimationFrame(()=>{preview=0;show(lastT)})
 };
 function finish(){
  if(mode!=='seek')return;
  cancelAnimationFrame(preview);preview=0;
  live(lastT,santaStory?santaCues:descriptions);
  if(paused&&lastT<+seek.max){
   mode='paused';$('resume').hidden=false;show(lastT)
  }else start()
 }
 seek.onchange=seek.onpointerup=seek.onpointercancel=seek.onblur=finish
}
Promise.all([load(seal,'seal.jpg'),load(roomAtlas.image,'windows.jpg'),load(woolMap.image,'knit.jpg'),load(moonMap.image,'moon.jpg')]).then(()=>{
 roomAtlas.needsUpdate=woolMap.needsUpdate=moonMap.needsUpdate=true;
 prepare();show(-1);$('load').hidden=true;
 if(demo)setupTimeline();
 requestAnimationFrame(update)
});
if('serviceWorker' in navigator && isSecureContext && location.protocol!=='file:'){
 const workers=navigator.serviceWorker;
 const build=document.querySelector('meta[name="card-build"]').content;
 let registration,checking=false,reloading=false;
 function compareBuild(){
  workers.controller?.postMessage({checkCardBuild:build})
 }
 workers.addEventListener('controllerchange',compareBuild);
 workers.addEventListener('message',event=>{
  if(event.source!==workers.controller||!event.data?.cardBuild||event.data.cardBuild===build)return;
  // Once the seal has been opened, keep the whole story, gift stops and
  // interactive finale together. The next launch uses the installed copy.
  if(reloading||document.hidden||mode!=='ready')return;
  reloading=true;
  location.reload()
 });
 async function checkForUpdate(){
  if(document.hidden||checking||reloading)return;
  // Another window may have updated the worker while this one was asleep.
  compareBuild();
  checking=true;
  try{
   registration??=await workers.register('./sw.js',{updateViaCache:'none'});
   if(registration.active&&!registration.installing)await registration.update()
  }catch(error){
   // Keep the last complete installation available until we reconnect.
   if(navigator.onLine)console.warn('Card update unavailable',error)
  }finally{checking=false}
 }
 document.addEventListener('visibilitychange',checkForUpdate);
 window.addEventListener('online',checkForUpdate);
 window.addEventListener('pageshow',event=>{if(event.persisted)checkForUpdate()});
 checkForUpdate()
}
