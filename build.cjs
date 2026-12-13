const fs=require('fs'),es=require('esbuild');
const path=require('node:path'); const read=n=>fs.readFileSync(path.join(__dirname,'src-globe',n),'utf8');
let input=['hud.js','core.js','car.js','ornaments.js','town.js','village.js','glitter.js','direct.js','parking.js','run.js'].map(n=>read(n)).join('\n');
if(process.argv.includes('movie')){
 input=input.replace("label('TAP THE SEAL TO OPEN'","label(''").replace("if(!quiet)txt('Best with sound'","if(false)txt('Best with sound'").replace(/fade\(step\(t,30\.9,.*?;\n/,'').replace(/if\(t>36\)fade.*?;\n/,'');
 input=input.replace('requestAnimationFrame(update)});', '});');
 input+=`
 const combined=document.createElement("canvas");combined.width=860;combined.height=1864;
 const dest=combined.getContext("2d");
 window.frameForPreview=t=>{
 clock=t+2;mode="paused";lastT=t;
 desiredYaw=yaw=0;
 show(t);
 dest.drawImage(cv,0,0,860,1864);dest.drawImage(c,0,0,860,1864);
 return combined.toDataURL("image/jpeg",.94).split(",")[1]
 }
 `;
}
const result=es.buildSync({stdin:{contents:input,resolveDir:__dirname},bundle:true,minify:true,write:false,target:'safari16',legalComments:'none'});
let doc=read('layout.html').replace('/* JS */',()=> '/* '+fs.readFileSync('THREE-LICENSE.txt','utf8')+' */\n'+result.outputFiles[0].text.replaceAll('</script','<\\/script'));
for(let name of ['seal.jpg','portrait.jpg','music.mp3'])doc=doc.replace(name,'data:'+(name.endsWith('jpg')?'image/jpeg':'audio/mpeg')+';base64,'+fs.readFileSync(path.join(__dirname,'src-globe',name)).toString('base64'));
fs.mkdirSync('docs',{recursive:true}); fs.writeFileSync(process.argv.includes('movie')?'render.html':'docs/index.html',doc);
console.log('bytes:',doc.length)


