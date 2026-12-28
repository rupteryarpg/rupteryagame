// NODE_PATH=<@napi-rs/canvas e sharp> node arte/nightmare.cjs /pasta/Rupterya-Nightmare
// Ferramenta offline: transforma o pacote do dono (segunda versão, 28/12/2026: taco, tesoura e motosserra) em sprites-pesadelos.js. Os originais ficam fora do repositório.
// O pacote conta em milissegundos; o jogo, em quadros a 24 por segundo (`q`). A arte olha para a esquerda; aqui ela vira para a direita.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createCanvas,Image,loadImage}=require('@napi-rs/canvas'),sharp=require('sharp')
const origem=process.argv[2];if(!origem)throw Error('Informe a pasta descompactada de Rupterya-Nightmare')
const ler=f=>fs.readFileSync(path.join(origem,f),'utf8'),elenco=JSON.parse(ler('jogo/elenco.json')),q24=ms=>Math.ceil(ms*.024)
// nome no jogo, no pacote, largura do corpo, casas do pacote de cada habilidade [attack4, attack2, attack3], quadros do ataque comum e em qual deles a arma encosta.
const cfg=[['q_carrasco','algoz',60,[5,6,7],[18,9]],['q_tecelao','pesadelo',62,[7,6,5],[16,7]],['q_acougueiro','acougueiro',64,[7,5,6],[18,9]]]
const CICLO=40 // px de chão por volta completa da passada (oito poses de 5 px)
const CORTE={algoz:60,pesadelo:80,acougueiro:84} // o aviso da ruptura recorta a primeira pose do repouso nesta largura
// ─── pontos da arma: px à frente e px acima do pé (efeitos-chefes.js, naMao) ───
const juntas={pesadelo:JSON.parse(ler('arte/pesadelo/info.json')),acougueiro:JSON.parse(ler('arte/acougueiro/info.json'))},TACO=new Set(['fff3bb','ffda79','ffb64a','e6923a'])
// O taco pela cor da madeira: a ponta é o extremo mais longe do peito, a mão é o outro.
function taco(dados,l,[u,v,w,h,ax,ay],pal){
 const P=[];for(let y=v;y<v+h;y++)for(let x=u;x<u+w;x++){const i=(y*l+x)*4;if(dados[i+3]&&pal.has([dados[i],dados[i+1],dados[i+2]].map(n=>n.toString(16).padStart(2,'0')).join('')))P.push([ax-(x-u),ay-(y-v)])}
 let a=P[0],b=P[0],d=-1;for(const p of P)for(const q of P){const e=(p[0]-q[0])**2+(p[1]-q[1])**2;if(e>d){d=e;a=p;b=q}}
 const longe=([x,y])=>Math.hypot(x+2,y-42);return d<64?{}:longe(a)>=longe(b)?{ponta:a,mao:b}:{ponta:b,mao:a}
}
function pontos(k,id,extra){
 if(k==='algoz')return extra[id];const j=juntas[k][id];if(!j?.length)return null
 if(k==='acougueiro')return {lamina:[-j[0],-j[1]],escape:[-j[4],-j[5]]}
 const z=j[2]*Math.PI/180;return {garra:[Math.round(14*Math.cos(z)-j[0]),Math.round(-j[1]-14*Math.sin(z))],outra:[-j[0],-j[1]]}
}
function tempos(acao,[n,bate],limite){
 const fim=q24(acao.duracaoMs);if(acao.id)return Array.from({length:limite||fim},(_,i)=>i)
 const p=q24(acao.impactosMs[0]);return Array.from({length:n},(_,i)=>Math.round(i<bate?p*i/bate:p+(fim-1-p)*(i-bate)/(n-1-bate)))
}
async function montar(ator,imagem,k,acao,atlas,q){
 const w=300,h=190,x=150,y=140,a=createCanvas(w,h),ctx=a.getContext('2d'),folhas=[],poses=[],seq=[],memo=new Map(),queda=acao.id===4,stun=acao.id===8;let l=w,r=0,t=h,b=0
 for(const i of q){
  ctx.clearRect(0,0,w,h);const ms=i*1000/24;let id
  // Na queda e no atordoamento vale a cena do pacote, com a arma solta e as cinzas; no resto, só a pose, porque sombra, lugar e avisos são do jogo.
  if(queda||stun)id=ator.desenhar(ctx,stun?7:4,ms,x,y,{fixo:true,espelhar:true,efeitos:queda&&k==='pesadelo'&&ms>=acao.marcasMs.ash,avisos:false,repetir:false,stunEm:stun?0:undefined}).pose
  else{
   id=acao.poses.findLast(p=>p.inicio<=ms+.5).id;const [u,v,W,H,X,Y]=atlas[id]
   ctx.save();ctx.translate(x,y);ctx.scale(-1,1);ctx.imageSmoothingEnabled=false;ctx.drawImage(imagem,u,v,W,H,-X,-Y,W,H);if(k==='acougueiro')ator.corrente(ctx,id,ms,acao.id);ctx.restore()
  }
  const im=ctx.getImageData(0,0,w,h),chave=Buffer.from(im.data.buffer).toString('base64')
  if(!memo.has(chave)){for(let j=3;j<im.data.length;j+=4)if(im.data[j]){const X=(j>>2)%w,Y=Math.floor((j>>2)/w);l=Math.min(l,X);r=Math.max(r,X);t=Math.min(t,Y);b=Math.max(b,Y)}memo.set(chave,folhas.length);folhas.push(im);poses.push(id)}
  seq.push(memo.get(chave))
 }
 assert(l>0&&r<w-1&&t>0&&b<h-1,'recorte '+k+' '+acao.id)
 const repouso=acao.id===1;if(repouso){const s=Math.max(0,CORTE[k]-(r-l+1));l-=Math.floor(s/2);r+=Math.ceil(s/2)}
 const W=r-l+1,H=b-t+1,cols=repouso?1:Math.min(8,folhas.length),folha=createCanvas(cols*W,H*Math.ceil(folhas.length/cols));folhas.forEach((im,i)=>folha.getContext('2d').putImageData(im,i%cols*W-l,Math.floor(i/cols)*H-t,l,t,W,H))
 return {folha:{n:q.length,seq,cols,w:W,h:H,ax:x-l,foot:y-t,q,src:'data:image/webp;base64,'+(await sharp(folha.toBuffer('image/png')).webp({lossless:true,effort:6}).toBuffer()).toString('base64')},poses}
}
async function main(){
 const motor=ler('jogo/nightmare.js')
 // O módulo do pacote só roda aqui, na importação. Confira a versão nova antes de trocar esta soma.
 assert.equal(require('node:crypto').createHash('sha256').update(motor).digest('hex'),'a47799d3aa8f01149cf896912763d8fd89f02c4f69dcea4269dcf9d3a1a020cd','Módulo de arte diferente do revisado')
 const fim='return {desenhar,acoes,unidadesPorSegundo:1000}';assert.equal(motor.split(fim).length,4)
 // Sem a sombra do chão, que é do jogo; e a corrente da serra sozinha, sem fumaça nem brilho.
 const isolado=motor.replaceAll('function oval(x,y,w,h,col,c=g){','function oval(x,y,w,h,col,c=g){return;').replaceAll(fim,"const corrente=(c,id,t,a)=>{g=c;m=ordem[a];halt=null;chain(0,0,id,1,t,powerAt(m,t,moves[m].marks),false);g=null};return {desenhar,corrente,acoes}")
 const env={window:{},Image,document:{createElement:()=>createCanvas(1,1)}};require('node:vm').runInNewContext(isolado,env)
 const kit={}
 for(const [id,k,width,[a4,a2,a3],normal] of cfg){
  const dados=elenco[k],atlas=JSON.parse(ler('arte/'+k+'/atlas.json')),imagem=await loadImage(path.join(origem,'arte',k,'atlas.png')),ator=await env.window.RupteryaNightmare.criar(k),anims={},pts={}
  let extra={};if(k==='algoz'){const c=createCanvas(imagem.width,imagem.height),g=c.getContext('2d');g.drawImage(imagem,0,0);const D=g.getImageData(0,0,c.width,c.height).data;for(const n in atlas)extra[n]=taco(D,c.width,atlas[n],TACO)}
  const clipes={idle:1,walk:2,attack:0,hurt:3,death:4,attack2:a2,attack3:a3,attack4:a4};if(k==='acougueiro')clipes.tonto=8
  for(const [chave,n] of Object.entries(clipes)){
   const acao=n===8?{id:8,duracaoMs:32000/24}:dados.acoes[n],q=tempos(acao,normal,n===7&&k==='acougueiro'?80:0),{folha,poses}=await montar(ator,imagem,k,acao,atlas,q);anims[chave]=folha
   if(chave==='death'||chave==='tonto')continue
   const P={};let ult=null;for(const o of poses){const v=pontos(k,o,extra);ult=v?.ponta||v?.lamina||v?.garra?v:ult;for(const [nome,p] of Object.entries(ult||{}))(P[nome]??=[]).push(...p)}
   assert.equal(Object.keys(P).length,2,id+' '+chave);for(const v of Object.values(P))assert.equal(v.length,2*(1+Math.max(...folha.seq)));pts[chave]=P
  }
  const {w,foot,ax}=anims.idle
  kit[id]={w,foot,ax,height:foot,width,scale:1,mirror:false,four:false,lift:0,alto:foot,ciclo:CICLO,fps:{walk:24,idle:24},morre:2.8,sozinho:1,anims,pontos:pts,ritmo:[[.82,normal[1]]]}
  console.log(id,foot+' px',Object.values(anims).reduce((s,v)=>s+v.n,0)+' quadros',Object.entries(anims).map(([a,v])=>a+' '+(1+Math.max(...v.seq))).join(', '))
 }
 fs.writeFileSync(path.join(__dirname,'../sprites-pesadelos.js'),'// Rupterya-Nightmare. Gerado por arte/nightmare.cjs. Não editar à mão.\n// q marca o quadro a 24 Hz. seq aponta a pose física, compartilhada pelos quadros iguais.\nconst pesadelosKit='+JSON.stringify(kit)+';\n')
}
main().catch(e=>{console.error(e);process.exitCode=1})
