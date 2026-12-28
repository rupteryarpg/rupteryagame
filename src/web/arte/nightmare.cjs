// node arte/nightmare.cjs /pasta/Rupterya-Nightmare
// Ferramenta offline. @napi-rs/canvas e Sharp só são necessários ao importar um pacote novo.
// Os arquivos originais ficam fora do repositório. O cliente continua lendo pesadelosKit.
'use strict'
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const {createCanvas,Image,loadImage}=require('@napi-rs/canvas'), sharp=require('sharp')
const origem=process.argv[2]
if(!origem)throw Error('Informe a pasta descompactada de Rupterya-Nightmare')
const ler=f=>fs.readFileSync(path.join(origem,f),'utf8')
const elenco=JSON.parse(ler('jogo/elenco.json'))
// golpes: ação do pacote de attack4, attack2 e attack3. comum: quadros do ataque comum e quadro do contato; de e ate cortam a espera parada das pontas.
const cfg=[
 {id:'q_carrasco',k:'algoz',width:60,recorte:60,golpes:[5,6,7],comum:{n:36,bate:18,de:380,ate:1332},fimQueda:2430},
 {id:'q_tecelao',k:'pesadelo',width:62,recorte:80,golpes:[7,6,5],comum:{n:48,bate:21,de:320,ate:1327},fimQueda:3200},
 {id:'q_acougueiro',k:'acougueiro',width:64,recorte:84,golpes:[7,5,6],comum:{n:36,bate:18,de:260,ate:1405},fimQueda:2700}
]
// Ponta e mão do taco em cada pose do Algoz, medidas na folha: x para a frente, y como no desenho (para cima é negativo). As da tesoura e da serra vêm do info.json do dono.
// No kit a altura sai positiva, como em todo chefe: é assim que naMao, em efeitos-chefes.js, a lê.
const taco={
 0:[32,-11,14,-27],1:[27,-9,12,-27],2:[26,-11,13,-27],3:[25,-12,13,-28],4:[27,-12,11,-28],5:[24,-10,12,-27],6:[26,-12,12,-29],7:[26,-14,13,-29],8:[28,-7,13,-25],9:[28,-7,13,-25],10:[29,-7,14,-26],24:[28,-7,13,-25],
 11:[25,-52,8,-34],12:[14,-61,4,-40],13:[-18,-68,-7,-52],14:[-17,-58,-5,-45],15:[51,-37,20,-37],16:[-19,-69,-7,-61],17:[-29,-66,-2,-66],18:[27,-68,16,-53],
 19:[28,-3,6,-16],20:[-29,-14,-10,-20],21:[23,-8,5,-22],22:[28,-57,14,-47],23:[10,-75,15,-53],25:[26,-3,17,-26],26:[27,-3,16,-21],
 32:[-26,-23,-15,-38],33:[-29,-31,-14,-40],34:[-26,-26,-14,-40],35:[-32,-34,-14,-42]
}
function pontos(k,id,info,anda){
 if(k==='algoz'){const [x,y,u,v]=taco[id];return {ponta:[x+anda,y],mao:[u+anda,v]}}
 if(k==='pesadelo'){
  const [u,v,graus]=info[id],z=graus*Math.PI/180
  return {ponta:[Math.round(-u+14*Math.cos(z))+anda,Math.round(v+14*Math.sin(z))],eixo:[anda-u,v]}
 }
 const [a,b,,,h,j]=info[id];return {lamina:[anda-a,b],escape:[anda-h,j]}
}
// Avanço do corpo dentro do golpe, em pixels para a frente. Corrida e troca de lugar são do jogo, então lá o corpo fica no centro.
function avancos(k,acao){
 const moves=ler('src/'+k+'/moves.js'),atlas=JSON.parse(ler('arte/'+k+'/atlas.json'))
 const lista=new Function('atlas',moves+'\nreturn moves')(atlas)[[2,0,1,3,4,5,6,7][acao.id]].list
 assert.deepEqual(lista.map(f=>f.id),acao.poses.map(p=>p.id))
 const fixo=k==='algoz'&&(acao.id===5||acao.id===7)||k==='acougueiro'&&acao.id>=5
 return lista.map(f=>fixo?0:-f.dx)
}
// Quadros por pose: cada pose começa no próprio milissegundo, por menor que seja (a tesoura fecha em 35 ms).
function porPose(acao,passo,de=0,ate=acao.duracaoMs){
 const q=[]
 for(const {inicio,ms} of acao.poses){
  const a=Math.max(inicio,de),b=Math.min(inicio+ms,ate)
  if(b<=a)continue
  const n=Math.max(1,Math.round((b-a)/passo))
  for(let i=0;i<n;i++)q.push(Math.round(a+(b-a)*i/n))
 }
 return q
}
const iguais=(passo,de,ate)=>Array.from({length:Math.round((ate-de)/passo)},(_,i)=>Math.round(de+i*passo))
// O motor em cada instante: a corrente anda em quatro fases e só brilha depois de pegar.
function motor(acao,t){
 if(acao.id===0)return [true,true]
 if(acao.id===6)return [t>260,t>700]
 if(acao.id===5||acao.id===7)return [t>=500&&t<660||t>=1208,t>=1480]
 return [false,false]
}
async function montar(ator,imagem,k,acao,atlas,info,q,recorte){
 // Desenha apenas a arte. O jogo já controla sombra, sentido, teleporte, posição e avisos.
 // Na queda usamos a cena do dono para preservar a arma solta e a dissolução em cinzas.
 const w=320,h=200,x=160,y=150,a=createCanvas(w,h),ctx=a.getContext('2d')
 const folhas=[],poses=[],indices=[],memo=new Map(),anda=acao.id===8?null:avancos(k,acao)
 let l=w,r=0,t=h,b=0
 q.forEach((ms,n)=>{
  ctx.clearRect(0,0,w,h)
  const i=acao.poses.findLastIndex(p=>p.inicio<=ms),id=acao.poses[i].id,dx=anda?anda[i]:0
  let chave=id+':'+dx
  if(acao.id===4){
   ator.desenhar(ctx,4,ms,x,y,{espelhar:true,efeitos:k==='pesadelo',avisos:false,repetir:false})
   chave=a.toDataURL()
  }else{
   const [u,v,W,H,X,Y]=atlas[id]
   ctx.save();ctx.translate(x+dx,y);ctx.scale(-1,1);ctx.imageSmoothingEnabled=false
   ctx.drawImage(imagem,u,v,W,H,-X,-Y,W,H)
   if(k==='acougueiro'){
    const [gira,brilha]=motor(acao,ms),fase=gira?n%4:0
    ator.corrente(ctx,id,fase/4,brilha);chave+=':'+fase+brilha
   }
   ctx.restore()
  }
  if(!memo.has(chave)){
   const data=ctx.getImageData(0,0,w,h)
   for(let j=3;j<data.data.length;j+=4)if(data.data[j]){
    const X=(j>>2)%w,Y=Math.floor((j>>2)/w)
    l=Math.min(l,X);r=Math.max(r,X);t=Math.min(t,Y);b=Math.max(b,Y)
   }
   memo.set(chave,folhas.length);folhas.push(data);poses.push([id,dx])
  }
  indices.push(memo.get(chave))
 })
 if(!(l>0&&r<w-1&&t>0&&b<h-1&&r>=l&&b>=t))throw Error('Recorte inválido')
 // O aviso de ruptura lê uma janela de 84 × 62 da primeira pose. As poses
 // estreitas ficam em coluna e centralizadas no recorte usado por cada arena.
 if(recorte){const sobra=recorte-(r-l+1);assert(sobra>=0);l-=Math.floor(sobra/2);r+=Math.ceil(sobra/2)}
 const W=r-l+1,H=b-t+1,cols=recorte?1:Math.min(8,folhas.length)
 const sheet=createCanvas(cols*W,H*Math.ceil(folhas.length/cols))
 folhas.forEach((im,i)=>sheet.getContext('2d').putImageData(im,i%cols*W-l,Math.floor(i/cols)*H-t,l,t,W,H))
 const uri=await sharp(sheet.toBuffer('image/png')).webp({lossless:true,effort:6}).toBuffer()
 const folha={n:q.length,seq:indices,cols,w:W,h:H,ax:x-l,foot:y-t,q,src:'data:image/webp;base64,'+uri.toString('base64')},pt={}
 if(acao.id!==4)for(const [id,dx] of poses)if(k!=='acougueiro'||info[id].length)for(const [nome,p] of Object.entries(pontos(k,id,info,dx)))
  (pt[nome]??=[]).push(p[0],-p[1])
 return {folha,pt,ordem:indices.map(i=>poses[i][0])}
}
async function main(){
 const fonte=ler('jogo/nightmare.js')
 // O módulo de cena do pacote original é executado apenas na importação. Confira sua versão.
 assert.equal(require('node:crypto').createHash('sha256').update(fonte).digest('hex'),'a47799d3aa8f01149cf896912763d8fd89f02c4f69dcea4269dcf9d3a1a020cd','Módulo de arte diferente do revisado')
 const env={window:{},Image,document:{createElement:()=>createCanvas(1,1)}}
 // Sombra, luz, fumaça, faísca e clarão ficam com o cliente. Da queda sobram o corpo, a arma solta e as cinzas.
 let isolado=fonte
 for(const f of ['oval','glow','spark','cloud','smoke','flashHinge'])isolado=isolado.replaceAll('function '+f+'(','function '+f+'(){}function sem_'+f+'(')
 isolado=isolado.replaceAll('g.filter=','g.semFiltro=')
  .replace('const disp=power>0?','const disp=faseFixa!==null?faseFixa*step:power>0?')
  .replaceAll('return {desenhar,acoes,','return {desenhar,corrente(c,id,fase,ligada){g=c;faseFixa=fase;try{chain(0,0,id,1,fase*430,ligada?1:0,ligada)}finally{g=null;faseFixa=null}},acoes,')
  .replaceAll('let g, m, halt=null, op={}','let g, m, halt=null, op={}, faseFixa=null')
 assert(isolado.includes('faseFixa*step')&&isolado.includes('corrente(c,id'))
 require('node:vm').runInNewContext(isolado,env)
 const kit={}
 for(const {id,k,width,recorte,golpes:[a4,a2,a3],comum,fimQueda} of cfg){
  const dados=elenco[k],atlas=JSON.parse(ler('arte/'+k+'/atlas.json')),info=k==='algoz'?null:JSON.parse(ler('arte/'+k+'/info.json'))
  assert.equal(dados.unidadesPorSegundo,1000)
  const imagem=await loadImage(path.join(origem,'arte',k,'atlas.png')),ator=await env.window.RupteryaNightmare.criar(k)
  const anims={},pontosDe={},fps={},clipes={idle:1,walk:2,attack:0,hurt:3,death:4,attack2:a2,attack3:a3,attack4:a4}
  if(k==='acougueiro')clipes.tonto=8
  let morre
  for(const [key,index] of Object.entries(clipes)){
   const base=dados.acoes[index===8?7:index],acao=index===8?{id:8,duracaoMs:base.paradaMs,poses:base.parada}:base,levou=acao.marcasMs?.hurt
   // Atordoado, ele cai de joelhos e fica: o jogo segura o último quadro até o efeito passar.
   const parado=acao.poses.at(-1).inicio
   const [bate]=acao.impactosMs||[],{n,bate:contato,de,ate}=comum
   const q=index===0?Array.from({length:n},(_,i)=>Math.round(i<contato?de+(bate-de)*i/contato:bate+(ate-bate)*(i-contato)/(n-contato)))
    :index===1?porPose(acao,40):index===2?acao.poses.map(p=>p.inicio)
    :index===3?porPose(acao,20,levou,parado+60):index===4?iguais(100/3,levou,fimQueda)
    :index===8?porPose(acao,40,0,600)
    // A Caçada vai da partida até uma volta da passada, que o jogo repete.
    :porPose(acao,40,0,index===7&&k==='acougueiro'?acao.partidaMs+8*acao.poses.at(-1).ms:Infinity)
   if(index===4)morre=Math.round((fimQueda-levou)/10)/100
   if(index===1)fps.idle=Math.round(q.length/acao.duracaoMs*1e5)/100
   if(index===2)fps.walk=Math.round(8/acao.duracaoMs*1e5)/100
   const {folha,pt,ordem}=await montar(ator,imagem,k,acao,atlas,info,q,index===1?recorte:0)
   // Só os golpes consultam o relógio do pacote (quadros, em golpes-pesadelos.js, e a cópia do Pesadelo).
   if(!key.startsWith('attack'))delete folha.q
   anims[key]=folha
   if(key!=='death'&&Object.keys(pt).length)pontosDe[key]=pt
   if(key.startsWith('attack')){
    assert.equal(Object.keys(pt).length,2)
    for(const v of Object.values(pt))assert.equal(v.length,2*(1+Math.max(...folha.seq)))
    // Nenhuma pose do dono se perde no caminho e cada contato começa no próprio milissegundo.
    for(const p of acao.poses)if(p.inicio>=q[0]&&p.inicio<q.at(-1)&&(index||p.inicio>=comum.de&&p.inicio<comum.ate))assert(ordem.includes(p.id),key+' perdeu a pose '+p.id)
    for(const m of acao.impactosMs)assert(q.includes(m),key+' sem o contato '+m)
   }
   if(key==='walk')assert.equal(new Set(ordem).size,8)
  }
  const {w,foot,ax}=anims.idle
  // A bota que apoia recua 5 px por pose: 40 px de chão por volta.
  kit[id]={w,foot,ax,height:foot,width,scale:1,mirror:false,four:false,lift:0,alto:foot,
   ciclo:40,fps,morre,sozinho:1,anims,pontos:pontosDe,ritmo:[[.82,comum.bate]]}
  console.log(id,foot+' px, queda '+morre+' s',Object.entries(anims).map(([a,v])=>a+' '+v.n+'/'+(1+Math.max(...v.seq))+' '+v.w+'x'+v.h).join(' · '))
 }
 fs.writeFileSync(path.join(__dirname,'../sprites-pesadelos.js'),
  '// Rupterya-Nightmare. Gerado por arte/nightmare.cjs. Não editar à mão.\n'+
  '// q é o milissegundo do pacote em cada quadro. seq aponta a pose física, compartilhada pelos quadros iguais.\n'+
  'const pesadelosKit='+JSON.stringify(kit)+';\n')
}
main().catch(e=>{console.error(e);process.exitCode=1})
