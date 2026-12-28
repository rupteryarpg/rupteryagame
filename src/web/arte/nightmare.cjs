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
const cfg=[
 // Na última coluna, duração em quadros e contato do ataque comum no jogo.
 ['q_carrasco','algoz',60,46,[5,6,7],[18,9]],
 ['q_tecelao','pesadelo',62,38,[7,6,5],[16,7]],
 ['q_acougueiro','acougueiro',64,42,[7,5,6],[18,9]]
]
// Ponta e punho do facão, pontas das garras. Coordenadas da folha, relativas aos pés.
const faca={
 calm:[32,-7,13,-25],rise:[32,-8,13,-26],air:[32,-9,13,-27],
 guard:[22,-52,6,-35],wind:[-3,-69,20,-57],hit:[59,-42,35,-42],low:[51,-4,29,-19]
}
const garras={
 calm:[24,-12,-13,-17],rise:[24,-13,-13,-18],air:[24,-14,-13,-19],
 guard:[21,-31,12,-39],reach:[45,-34,32,-43],wind:[23,-62,-15,-24],
 hit:[47,-39,40,-47],low:[41,-8,34,-14],open:[31,-35,-35,-27],
 cast:[21,-66,-27,-64],high:[31,-66,-26,-20]
}
function pontos(k,id,box){
 const [,,w,h,ax,ay,tool]=box
 if(k==='acougueiro'){
  if(!tool)return {}
  return {lamina:[ax-tool[0],tool[1]-ay],escape:[ax-tool[4],tool[5]-ay]}
 }
 if(k==='pesadelo'){
  const [x,y,u,v]=garras[id]||[ax-1,13-h/2,ax-w+3,-23]
  return {garra:[x,Math.round(y)],outra:[u,v]}
 }
 const [x,y,u,v]=faca[id]||[ax-1,-7,ax-21,-24]
 return {ponta:[x,y],mao:[u,v]}
}
function tempos(acao,normal,limite){
 const {id,duracaoMs,impactosMs}=acao, fim=Math.round(duracaoMs*.024)
 if(id===0){
  const [n,bate]=normal, p=Math.round(impactosMs[0]*.024)
  return Array.from({length:n},(_,i)=>Math.round(i<bate?p*i/bate:p+(fim-p)*(i-bate)/(n-bate)))
 }
 return Array.from({length:limite||fim},(_,i)=>i)
}
async function montar(ator,imagem,k,acao,atlas,q){
 // Desenha apenas a arte. O jogo já controla sombra, sentido, teleporte, posição e avisos.
 // Na queda usamos a cena original para preservar a arma solta e a dissolução em cinzas.
 const unidades=elenco[k].unidadesPorSegundo
 const frames=(()=>{
  const w=288,h=184,x=144,y=136
  const a=createCanvas(w,h),ctx=a.getContext('2d')
  const folhas=[],poses=[],indices=[],memo=new Map()
  let l=w,r=0,t=h,b=0
  for(const i of q){
   ctx.clearRect(0,0,w,h)
   const morte=acao.id===4, stun=acao.id===8
   let id
   if(morte||stun){
    const o=ator.desenhar(ctx,stun?7:4,i*1000/24,x,y,{fixo:true,parado:true,
     espelhar:true,efeitos:morte&&k==='pesadelo',avisos:false,repetir:false,stunEm:stun?0:undefined})
    id=o.pose
   }else{
    id=acao.poses.findLast(p=>p.inicio<=(i+(unidades===1000?.5:0))*unidades/24+1e-6).id
    const [u,v,W,H,X,Y]=atlas[id]
    ctx.save();ctx.translate(x,y);ctx.scale(-1,1);ctx.imageSmoothingEnabled=false
    ctx.drawImage(imagem,u,v,W,H,-X,-Y,W,H)
    if(k==='acougueiro'&&(acao.id===0||acao.id>=5))ator.corrente(ctx,id,i,acao.id)
    ctx.restore()
   }
   const data=ctx.getImageData(0,0,w,h), key=morte||k==='acougueiro'?a.toDataURL():id
   if(!memo.has(key)){
    for(let j=3;j<data.data.length;j+=4)if(data.data[j]){
     const X=(j>>2)%w,Y=Math.floor((j>>2)/w)
     l=Math.min(l,X);r=Math.max(r,X);t=Math.min(t,Y);b=Math.max(b,Y)
    }
    memo.set(key,folhas.length);folhas.push(data);poses.push(id)
   }
   indices.push(memo.get(key))
  }
  if(!(l>0&&r<w-1&&t>0&&b<h-1&&r>=l&&b>=t))throw Error('Recorte inválido')
  // O aviso de ruptura lê uma janela de 84 × 62 da primeira pose. As poses
  // estreitas ficam em coluna e centralizadas no recorte usado por cada arena.
  const repouso=acao.id===1
  if(repouso){
   const recorte={algoz:60,pesadelo:80,acougueiro:84}[k]
   const sobra=Math.max(0,recorte-(r-l+1))
   l-=Math.floor(sobra/2);r+=Math.ceil(sobra/2)
  }
  const W=r-l+1,H=b-t+1,cols=repouso?1:Math.min(8,folhas.length)
  const sheet=createCanvas(cols*W,H*Math.ceil(folhas.length/cols))
  folhas.forEach((im,i)=>sheet.getContext("2d").putImageData(im,i%cols*W-l,Math.floor(i/cols)*H-t,l,t,W,H))
  return {n:q.length,seq:indices,cols,w:W,h:H,ax:x-l,foot:y-t,q,poses,png:sheet.toBuffer('image/png')}
 })()
 const {png,poses,...folha}=frames
 const uri=await sharp(png).webp({lossless:true}).toBuffer()
 folha.src='data:image/webp;base64,'+uri.toString('base64')
 const pt={}
 for(const id of poses)for(const [name,p] of Object.entries(pontos(k,id,atlas[id])))
  (pt[name]??=[]).push(...p)
 return {folha,pt,ordem:folha.seq.map(i=>poses[i])}
}
async function main(){
 const motor=ler('jogo/nightmare.js')
 // O módulo de cena do pacote original é executado apenas na importação. Confira sua versão.
 assert.equal(require('node:crypto').createHash('sha256').update(motor).digest('hex'),
  'a7bb9b9374ab4db1e16792993b9f29437709a815586ec938408b1b2308664993','Módulo de arte diferente do revisado')
 const env={window:{},Image,document:{createElement:()=>createCanvas(1,1)}}
 // A sombra do chão já é desenhada pelo cliente.
 const isolado=motor.replaceAll('function oval(x,y,w,h,c){','function oval(x,y,w,h,c){return;')
  // A função original em modo zoom desenha os dentes sem a fumaça da cena.
  .replaceAll('return {desenhar, acoes: moves', 'return {desenhar,corrente(c,id,t,a){m=a;toolFX(c,id,0,0,1,t,motor(t),true)}, acoes: moves')
 require('node:vm').runInNewContext(isolado,env)
 const kit={}
  for(const [id,k,width,ciclo,[a4,a2,a3],normal] of cfg){
   const dados=elenco[k], atlas=JSON.parse(ler('arte/'+k+'/atlas.json'))
   const imagem=await loadImage(path.join(origem,'arte',k,'atlas.png'))
   const ator=await env.window.RupteryaNightmare.criar(k)
   const anims={},pontos={},clipes={idle:1,walk:2,attack:0,hurt:3,death:4,attack2:a2,attack3:a3,attack4:a4}
   if(k==='acougueiro')clipes.tonto=8
   for(const [key,index] of Object.entries(clipes)){
    const acao=index===8?{id:8,duracaoMs:32000/24}:dados.acoes[index]
    // A perseguição é formada pela partida e um ciclo de oito poses por trecho.
    const q=tempos(acao,normal,index===7&&k==='acougueiro'?80:0)
    const {folha,pt,ordem}=await montar(ator,imagem,k,acao,atlas,q)
    anims[key]=folha
    if(key.startsWith('attack')){
     assert.equal(Object.keys(pt).length,2)
     for(const v of Object.values(pt))assert.equal(v.length,2*(1+Math.max(...folha.seq)))
     if(key==='attack')assert.equal(ordem[normal[1]],'hit')
    }
    if(key!=='death')pontos[key]=pt
    if(key==='walk')assert.equal(new Set(ordem).size,8)
   }
   const {w,foot,ax}=anims.idle,height=foot
   kit[id]={w,foot,ax,height,width,scale:1,mirror:false,four:false,lift:0,alto:height,
    ciclo,fps:{walk:24,idle:24},morre:2.8,sozinho:1,anims,pontos,ritmo:[[.82,normal[1]]]}
   console.log(id,height+' px',Object.values(anims).reduce((s,v)=>s+v.n,0)+' quadros')
  }
  fs.writeFileSync(path.join(__dirname,'../sprites-pesadelos.js'),
   '// Rupterya-Nightmare. Gerado por arte/nightmare.cjs. Não editar à mão.\n'+
   '// q marca o quadro a 24 Hz. seq aponta a pose física, compartilhada pelos quadros iguais.\n'+
   'const pesadelosKit='+JSON.stringify(kit)+';\n')

}
main().catch(e=>{console.error(e);process.exitCode=1})
