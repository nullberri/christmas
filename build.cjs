const fs=require('fs'),es=require('esbuild');
const path=require('node:path'); const read=n=>fs.readFileSync(path.join(__dirname,'src-globe',n),'utf8');
let input=['hud.js','core.js','car.js','ornaments.js','town.js','village.js','glitter.js','direct.js','parking.js','x3.js','raven.js','drive.js','santa.js','train.js','run.js'].map(n=>read(n)).join('\n');
if(process.argv.includes('movie')){
 input=input.replace("label('TAP THE SEAL TO OPEN'","label(''").replace("if(!quiet)txt('Best with sound'","if(false)txt('Best with sound'").replace(/fade\(step\(t,30\.9,.*?;\n/,'').replace(/if\(t>36\)fade.*?;\n/,'');
 input=input.replace(/requestAnimationFrame\(update\)\s*\}\);/, '});');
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
for(let name of ['seal.jpg','windows.jpg','knit.jpg','moon.jpg','music.mp3','lock.mp3'])doc=doc.replace(name,'data:'+(name.endsWith('jpg')?'image/jpeg':'audio/mpeg')+';base64,'+fs.readFileSync(path.join(__dirname,'src-globe',name)).toString('base64'));
fs.mkdirSync('docs',{recursive:true});
if(!process.argv.includes('movie')){
 const icons=['favicon.ico','apple-touch-icon.png','gift-192.png','gift-512.png'];
 for(const icon of icons)fs.copyFileSync(path.join('src-globe','icons',icon),path.join('docs',icon));
 const manifest=read('manifest.webmanifest');
 fs.writeFileSync('docs/manifest.webmanifest',manifest);
 const demo={...JSON.parse(manifest),name:'Christmas Demo',short_name:'Christmas Demo',id:'./?Demo=true',start_url:'./?Demo=true'};
 fs.writeFileSync('docs/demo.webmanifest',JSON.stringify(demo,null,2)+'\n');
 const files=[...icons,'manifest.webmanifest','demo.webmanifest'];
 const template=read('sw.js');
 const hash=require('node:crypto').createHash('sha256').update(doc).update(template);
 for(const file of files)hash.update(fs.readFileSync(path.join('docs',file)));
 const build=hash.digest('hex').slice(0,16);
 doc=doc.replace('__BUILD__',build);
 const worker=template.replace('__BUILD__',build)
  .replace('__FILES__',JSON.stringify(['./',...files]));
 fs.writeFileSync('docs/sw.js',worker);
}
fs.writeFileSync(process.argv.includes('movie')?'render.html':'docs/index.html',doc);
console.log('bytes:',doc.length)


