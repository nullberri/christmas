function pane(which){
 const canvas=make(384,512,1,()=>{
  rect(0,0,384,512,lin(0,512,'#723213','#db7d15','#fcb74a','#ed9030','#611a0a'));
  for(let y=66;y<411;y+=98){
   rect(0,y,384,6,'#82300c60');
   for(let i=0;i<26;i++){let x=rand()*384;let h=10+rand()*39;rect(x,y-h,12,h,'#9d320e65');glow(x,y-h,30,.3)}
  }
  glow(185,210,252,.65);
  for(let s of [0,1]){
   at(384*s,0,s?-1:1,()=>{
    for(let j=0;j<9;j++){
     let x=18+j*13;
     path('M0 0 L'+x+' 0 Q'+x+' 98 45 224 Q63 364 '+(x*.65)+' 512 H0Z',lin(0,512,'#4d0712','#a3150c','#521115'))
    }
    for(let j=0;j<6;j++){let x=27+j*16;path('M'+x+' 0 Q'+x+' 100 '+(14+j*6)+' 222 Q'+(17+j*7)+' 357 '+(26+j*9)+' 512',null,'#f0491c66',4)}
    path('M0 233 Q20 230 51 217',null,'#fdd366',8)
   },1)
  }
  rect(187,0,4,90,'#5e2407');oval(189,91,16,19,'#ffeb97');glow(189,91,106,.9);
  for(let i=0;i<18;i++){let x=16+i*21,y=16+31*sin(i/17*pi);oval(x,y,17,18,'#234126');glow(x,y+9,22,.88);oval(x,y+9,3,3,'#ffdd6e')}
  if(which===0){
   for(let i=0;i<6;i++){let w=31+i*15,y=145+i*54;
    path('M191 '+(y-39)+' L'+(191-w)+' '+(y+77)+' Q191 '+(y+96)+' '+(191+w)+' '+(y+77)+'Z',lin(y-39,y+77,'#0a2d1b','#294924','#103524'));
    for(let n=0;n<8;n++){let x=mix(191-w*.81,191+w*.81,n/7),yy=y+49+12*sin(n/7*pi);glow(x,yy,18,1);oval(x,yy,4.1,4.1,n%3?'#ffdc7e':'#cf1418')}
   }
   star(191,108,31)
  }else{
   for(let i=0;i<6;i++){let x=43+i*48,h=45+rand()*120;rect(x,455-h,44,h,i%2?'#5e1f18':'#3c3e19');rect(x+18,455-h,7,h,'#d59432');rect(x,459-h,44,7,'#e4bd56');glow(x+22,456-h,26,.83)}
   for(let j=0;j<4;j++){let x=75+65*j,y=146+rand()*70;rect(x,0,2,y,'#dfb044');star(x,y,29)}
  }
  for(let j=0;j<32;j++){let x=rand()*384,y=rand()*512;glow(x,y,19+rand()*20,.47);oval(x,y,2,2,'#ffe08a')}
  rect(0,0,384,512,hor(0,384,'#3a0d0499','#ffd5850c','#ffe47918','#39120999'))
 });
 let map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return new T.MeshBasicMaterial({map})
}
const paneMats=[pane(0),pane(1)];
function interior(b,x,y,z,w,h){
 let parent=b.interiorParent||(b.isCenter?inside:outside);
 mesh(parent,new T.PlaneGeometry(w-.038,h-.065),paneMats[x>0?0:1],x,y,z+.171);
}
function cascade(b,x,y,z,w){
 for(let i=0;i<=40;i++){
  let p=i/40,X=x+(p-.5)*w,Y=y-.174*sin(p*pi);
  b.put(balls,i%2?0x104326:0x18331e,X,Y,z,.117,.086,.098);
  if(i%3===0)b.bulb(X,Y-.03,z+.104,.039,0xffbf60,1.01);
  if(i%7===0)b.egg(red,X,Y-.078,z+.084,.051,.065,.051,-1)
 }
}
