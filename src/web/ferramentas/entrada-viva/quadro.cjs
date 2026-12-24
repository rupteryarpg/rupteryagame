// uso: node quadro.cjs largura altura "t1,t2,..." saida [perto] [x,y,w,h]
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
(async()=>{const[,,w,h,ts,out,perto='0',vis]=process.argv;const srv=http.createServer((q,r)=>{const f=path.join(__dirname,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':f.endsWith('.webp')?'image/webp':f.endsWith('.js')?'text/javascript':'text/html'});r.end(d);});}).listen(0);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-background-networking','--disable-sync','--disable-component-update','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const g=await b.newPage();g.on('console',m=>console.log('>',m.text()));g.on('pageerror',e=>console.log('!',e.message));
await g.goto(`http://127.0.0.1:${srv.address().port}/teste.html`);
const VV=vis?vis.split(',').map(Number):null;await g.evaluate(async([w,h,perto,V])=>{const c=document.getElementById('c');c.width=w;c.height=h;window.d=await EntradaViva.monta(c,{pasta:'saida/',filme:true,mip:true,versao:'?'+Date.now(),retrato:perto>0,css:perto||undefined,vista:V||undefined});},[+w,+h,+perto,VV]);
const V=vis?vis.split(',').map(Number):null;
for(const t of ts.split(',')){const t0=Date.now();const u=await g.evaluate(t=>{d(t);return document.getElementById('c').toDataURL('image/jpeg',.93);},+t);fs.writeFileSync(`${out}_${+t}.jpg`,Buffer.from(u.split(',')[1],'base64'));if(process.env.V)console.log(t,Date.now()-t0,'ms');}
await b.close();srv.close();})().catch(e=>{console.error(e.message);process.exit(1);});
