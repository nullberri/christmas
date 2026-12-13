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
   +.82*step(elapsed,17.8,18.7)*(1-step(elapsed,29,30.1));
  rect(0,0,W,H*.411,lin(0,H*.411,`rgba(0,16,16,${.933-.61*sky})`,`rgba(0,23,22,${.91-.19*sky})`,'#001617bd','#00151600'));
  if(t>0){
   message(t);
   if(t>=12&&t<14.2){
    let pos=V(0,3.38,-3.42).project(eye);
    burst((pos.x+1)*W/2,(1-pos.y)*H/2,(t-12)/2.2,191,244)
   }
   burst(mid,H*.56,(t-globePullback+.28)/1.9,214,350);
   if(t<1.6)fade(1-step(t,.6,1.58),()=>intro(t));
   for(let i of [1.25,12])fade(.36*exp(-abs(t-i)*8),()=>rect(0,0,W,H,'#ffdfab'));
   fade(1-step(t,22.6,23.55)+step(t,globeFade,globePullback),()=>snow(clock,126));
   if(t<30)fade(1-step(t,28,30),()=>rect(0,H*.777,W,.225*H,lin(H*.777,H,'#01101500','#02171b8c','#001919eb')));
   fade(step(t,30.9,31.7)*(1-step(t,33.45,34.31)),()=>label('SWIPE TO TURN THE GLOBE',H*.874,mid,11,'#ffdfa3',1.94));
   if(t>36)fade(step(t,36.3,37.1)*(1-step(abs(desiredYaw),.1,1)),()=>label('SWIPE TO TURN THE GLOBE',H*.875,mid,10,'#ffdfa3',1.8));
  }
 }
 for(let q of taps)burst(q.x,q.y,(clock-q.t)/1.1,53,97);
 while(taps.length&&clock-taps[0].t>1.15)taps.shift()
}
load(seal,'seal.jpg').then(()=>{prepare();show(-1);$('load').hidden=true;requestAnimationFrame(update)});
if('serviceWorker' in navigator && isSecureContext && location.protocol!=='file:'){
 navigator.serviceWorker.register('./sw.js').catch(err=>console.warn('Offline card unavailable',err))
}
