// Filma os moradores da cidade dentro do jogo de verdade (sem navegador: jsdom + @napi-rs/canvas, instalados fora do projeto), cada um ao lado de um herói:
//   NODE_PATH=<onde estão os dois> node ferramentas/filme-cidade.cjs <pasta> <faixa 0|1|h> <parte, ex.: 0/2>      (rode `node build.cjs` antes; h: quatro heróis andando)
//   depois: python3 -I ferramentas/filme-cidade.py <pasta> <pasta das folhas> [moradores]
// WEB=<pasta de outra cópia do projeto> filma aquela versão. Tira o mascote e os outros moradores da frente. Grava faixas empilhadas a 25 por segundo e um json por cena.
const fs=require('fs'),{JSDOM,VirtualConsole}=require('jsdom'),{createCanvas,Image:NImg,ImageData:NID,Path2D:NP,GlobalFonts}=require('@napi-rs/canvas')
const W=(process.env.WEB||require('path').join(__dirname,'..','..','..'))+'/src/web/';GlobalFonts.registerFromPath(W+'jersey-10.ttf','Jersey')
let html=fs.readFileSync(W+'dist-teste/completo.html','utf8')
const partes=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].filter(m=>!/type=/.test(m[1])).map(m=>m[2]);html=html.replace(/<script(?![^>]*type=)[\s\S]*?<\/script>/g,'')
console.log('partes',partes.length,'html',(html.length/1e6).toFixed(1)+' MB')
const erros=[],vc=new VirtualConsole();for(const k of ['error','warn','jsdomError'])vc.on(k,(...a)=>erros.push(k+': '+a.map(x=>x?.stack?.slice(0,300)||String(x).slice(0,300)).join(' ')))
const dom=new JSDOM(html,{url:'https://exemplo.test/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:vc}),w=dom.window
const [VW,VH,TOQUE]=process.env.TELA==='cel'?[844,390,1]:process.env.TELA==='pe'?[390,844,1]:[1280,720,0]
Object.defineProperty(w,'innerWidth',{value:VW});Object.defineProperty(w,'innerHeight',{value:VH});w.devicePixelRatio=1
w.Element.prototype.getBoundingClientRect=function(){return {x:0,y:0,left:0,top:0,right:VW,bottom:VH,width:VW,height:VH}}
for(const [k,v] of [['clientWidth',VW],['clientHeight',VH],['offsetWidth',VW],['offsetHeight',VH]])Object.defineProperty(w.HTMLElement.prototype,k,{get:()=>v,configurable:true})
const nat=el=>el?.__n||el
const P=w.HTMLCanvasElement.prototype
function base(c){if(!c.__n||c.__n.width!==c.width||c.__n.height!==c.height){c.__n=createCanvas(Math.max(1,c.width),Math.max(1,c.height));c.__x=null}return c.__n}
P.getContext=function(t){if(t!=='2d')return null;const c=this;base(c);if(c.__p)return c.__p
 const real=()=>{const b=base(c);return c.__x||(c.__x=b.getContext('2d'))}
 return c.__p=new Proxy({},{get(_,k){if(k==='canvas')return c;const x=real(),v=x[k];if(typeof v!=='function')return v===undefined&&k in _?_[k]:v
   if(k==='drawImage')return (i,...a)=>{const n=i.getContext?base(i):nat(i);if(!n||!n.width)return;return x.drawImage(n,...a)}
   if(k==='createPattern')return (i,r)=>x.createPattern(i.getContext?base(i):nat(i),r||'repeat')
   return v.bind(x)},set(_,k,v){const x=real();if(k in x)x[k]=v&&v.__n?v.__n:v;else _[k]=v;return true}})}
P.toDataURL=function(t){return 'data:image/png;base64,'+base(this).toBuffer('image/png').toString('base64')}
P.setPointerCapture=()=>{}
// imagens de verdade para tudo que vier em data:
const D=Object.getOwnPropertyDescriptor(w.HTMLImageElement.prototype,'src')
Object.defineProperty(w.HTMLImageElement.prototype,'src',{get(){return this.__s||''},set(v){this.__s=v;const n=this.__n=new NImg();this.__ok=new Promise(r=>{n.onload=()=>{r();this.dispatchEvent(new w.Event('load'))};n.onerror=()=>{r();this.dispatchEvent(new w.Event('error'))}});if(String(v).startsWith('data:'))n.src=v;else setTimeout(()=>this.dispatchEvent(new w.Event('error')))}})
for(const k of ['width','height','naturalWidth','naturalHeight'])Object.defineProperty(w.HTMLImageElement.prototype,k,{get(){return this.__n?this.__n[/idth/.test(k)?'width':'height']:0},set(){} ,configurable:true})
Object.defineProperty(w.HTMLImageElement.prototype,'complete',{get(){return !!this.__n?.width}});w.HTMLImageElement.prototype.decode=async function(){if(this.__n&&!this.__n.width)await this.__ok}
w.ImageData=NID;w.Path2D=NP;w.matchMedia=q=>({matches:TOQUE?/coarse|hover: none/.test(q):false,media:q,addEventListener(){},addListener(){},removeEventListener(){}})
w.fetch=async()=>{throw new Error('sem rede')};w.ResizeObserver=class{observe(){}disconnect(){}unobserve(){}};w.IntersectionObserver=w.ResizeObserver
w.HTMLDialogElement&&(w.HTMLDialogElement.prototype.showModal=function(){this.open=true},w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))},w.HTMLDialogElement.prototype.show=function(){this.open=true})
w.document.fonts={check:()=>true,load:async()=>[],ready:Promise.resolve(),add(){}};w.FontFace=class{load(){return Promise.resolve(this)}};w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=()=>{};w.Element.prototype.animate=()=>({finished:Promise.resolve(),cancel(){},onfinish:null});w.navigator.vibrate=()=>{}
w.addEventListener('error',e=>erros.push('erro: '+(e.error?.stack||e.message).slice(0,400)));w.addEventListener('unhandledrejection',e=>erros.push('rej '+e.reason))
process.on('unhandledRejection',e=>erros.push('rejeição: '+(e?.stack||e).toString().slice(0,300)))
const vm=require('vm'),ctx=dom.getInternalVMContext(),roda=(s,f='x')=>vm.runInContext(s,ctx,{filename:f})
const espera=ms=>new Promise(r=>setTimeout(r,ms))
const [,,S,FX,PT='0/1']=process.argv,FPS=25
const src=fs.readFileSync(W+'lateral-gente.js','utf8'),G=eval(src.slice(src.indexOf('GENTE=[')+6,src.indexOf(']\n const K=')+1)),RIT=+(src.match(/ANDA=(\d+)/)||[0,0])[1],CIC=+(src.match(/CICLO=([\d.]+)/)||[0,0])[1]
G.forEach((g,n)=>{g.n=n;if(!g.v&&g.ciclo)g.v=g.ciclo*(g.ritmo||RIT)/8;g.ciclo=g.ciclo||CIC;g.fase=(g.junto?20:n)*7.3})
const HER=['viking','arqueiro','cavaleiro','cleriga'],vistos=new Set()
;(async()=>{for(const [i,s] of partes.entries()){try{roda(s,'p'+i)}catch(e){}}
 for(let k=0;k<40&&!roda('typeof ready!=="undefined"&&ready');k++)await espera(200)
 w.document.body.removeAttribute('data-cover');await espera(500);for(const d of w.document.querySelectorAll('dialog'))d.open=false
 const ids=JSON.parse(roda('JSON.stringify(classes.map(c=>c.id))'));fs.mkdirSync(S,{recursive:true});roda('window.__t=1.8e12;Date.now=()=>window.__t;RPPets.desenha=()=>{};window.__so=null;{const l=LateralGente.lista;LateralGente.lista=o=>l(o).filter(q=>window.__so.includes(q.g.id))}')
 const [pi,pn]=PT.split('/').map(Number);let lista=G.filter(g=>g.f==FX&&!vistos.has(g.id)&&vistos.add(g.id)).filter((g,i)=>i%pn===pi)
 if(FX==='h')lista=[]
 for(const g of lista){roda(`window.__so=${JSON.stringify(g.junto?['tri','tratadora']:[g.id])}`)
  const hid=['viking','arch','glad','clerig'][g.n%4];roda(`selectClass(classes.findIndex(c=>c.id==='${ids.includes(hid)?hid:'viking'}'),false);paused=false`);await espera(150)
  const anda=Array.isArray(g.x),px=anda?g.x[1]:g.x,hx=px+(g.vira&&!anda?-1:1)*(anda?58:62),J=[]
  const poe=()=>roda(`(()=>{const z=Frontier.huntAt(p),f=Lateral.zonas.inicial.faixas[${FX}];p.step=null;p.path=[];path=[];p.moving=false;p.x=Lateral.origem(f)+${hx};p.y=(z.base+f.y0)*32+${g.y};p.gx=Math.floor(p.x/32);p.gy=Math.floor(p.y/32);p.flip=${!!(anda||!g.vira)}})()`)
  if(anda){const d=(g.x[1]-g.x[0])/g.v,volta=2*(d+g.pausa),h=t=>{let b=t-g.fase+(g.atraso||0);return b+Math.ceil((1.8e9-b)/volta)*volta};J.push(['chega',h(d)-2,5.2],['sai',h(d+g.pausa)-.6,2.4])}else J.push(['fica',1.8e9+3,5])
  for(const [nome,h0,seg] of J){
   roda(`window.__t=${h0*1000-400}`);poe();poe();roda("updateCamera(0,true)");for(let i=0;i<10;i++){roda("window.__t+=40;update(1/25);render()");poe()}roda("updateCamera(0,true)");await espera(60)
   const N=Math.round(seg*FPS),B=createCanvas(1032,150*N),x=B.getContext('2d');let cam
   for(let k=0;k<N;k++){roda('window.__t+=40;update(1/25)');poe();roda('render()');const c=w.document.querySelector('canvas#game')||roda('cv');cam=JSON.parse(roda('JSON.stringify([camera.x,camera.y,p.x,p.y])'));x.drawImage(c.__n,0,Math.round((cam[3]-cam[1])*2)-130,1032,150,0,150*k,1032,150)}
   fs.writeFileSync(`${S}/${g.id}-${nome}.png`,B.toBuffer('image/png'));fs.writeFileSync(`${S}/${g.id}-${nome}.json`,JSON.stringify({n:N,heroi:hid,cam,dy:0,hx:(cam[2]-cam[0])*2,mx:(cam[2]-(hx-px)-cam[0])*2,v:g.v,ciclo:g.ciclo,h0}))
  }}
 if(FX==='h')for(const hid of ['viking','arch','glad','clerig']){roda('window.__so=[]');roda(`selectClass(classes.findIndex(c=>c.id==='${hid}'),false);paused=false`);await espera(150)
  // o herói anda como o jogo o faz andar: passo a passo, com a velocidade dele
  roda(`(()=>{const z=Frontier.huntAt(p),f=Lateral.zonas.inicial.faixas[0];p.step=null;p.path=[];path=[];p.gx=Math.floor((Lateral.origem(f)+1100)/32);p.gy=z.base+f.y0+3;const q=center(p.gx,p.gy);p.x=q.x;p.y=q.y;p.flip=false})()`)
  for(let i=0;i<30;i++)roda('window.__t+=40;update(1/25);render()');await espera(30)
  const N=70,B=createCanvas(1032,150*N),x=B.getContext('2d'),R=[];roda('path=[1,2,3,4,5,6,7].map(i=>({gx:p.gx+i,gy:p.gy}))')
  for(let k=0;k<N;k++){roda('window.__t+=40;update(1/25);render()');const c=w.document.querySelector('canvas#game')||roda('cv'),m=JSON.parse(roda('JSON.stringify([camera.x,camera.y,p.x,p.y,+p.moving])'));R.push(m);x.drawImage(c.__n,0,Math.round((m[3]-m[1])*2)-130,1032,150,0,150*k,1032,150)}
  fs.writeFileSync(`${S}/${hid}.png`,B.toBuffer('image/png'));fs.writeFileSync(`${S}/${hid}.json`,JSON.stringify(R));console.log(hid,R[0],R[69])}
 console.log(S,FX,PT,[...new Set(erros)].filter(e=>!/sem rede|Not impl|Could not/.test(e)).slice(0,2).join('|').slice(0,300)||'ok');process.exit()})()
