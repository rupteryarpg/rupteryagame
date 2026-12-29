// O jogo de verdade, no navegador, ligado ao banco local. Junta navegador.cjs e banco.cjs.
'use strict'
const {abrir}=require('./navegador.cjs'),{criar}=require('./banco.cjs')
// opcoes.atraso: ida e volta da rede em ms. opcoes.perda: fração de respostas que se perdem depois de processadas. rede.some(corpo): escolhe quais.
async function iniciar(opcoes={}){
 const rede={atraso:opcoes.atraso||0,perda:opcoes.perda||0},banco=await criar(opcoes),contas=[],trafego=[]
 async function responder(url,corpo,quem){
  const u=contas[quem]??=await banco.usuario(),rota=url.split('?')[0]
  if(rota==='/auth/v1/token')return {json:{access_token:'local',refresh_token:'local',expires_in:3600,user:{id:u.id}}}
  if(rota==='/auth/v1/logout')return {}
  const fn=rota.split('/rpc/')[1];if(!fn)return {status:404,json:{message:'rota '+rota}}
  const t0=performance.now(),{atraso=0,perda=0}=rede,espera=()=>atraso&&new Promise(ok=>setTimeout(ok,atraso*(.5+Math.random())/2))
  await espera()
  try{const json=await u.rpc(fn,corpo);await espera();if(corpo.op==='sync'&&Math.random()<perda||rede.some?.(corpo))return {status:504,json:{message:'timeout'}};trafego.push({fn,op:corpo.op,corpo:corpo.payload,json,ms:performance.now()-t0,quando:Date.now(),quem});return {json}}
  catch(e){trafego.push({fn,op:corpo.op,erro:e.message});return {status:400,json:{message:e.message}}}
 }
 const n=await abrir({responder,tela:opcoes.tela,preparar:opcoes.preparar})
 async function entrar(pagina,classe,nome='Aurora'){
  if(!await pagina.isVisible('#gate-access'))await pagina.click('.gate-login')
  if(await pagina.isVisible('#gate-jogar'))await pagina.click('#gate-jogar')
  await pagina.fill('#rp-email','a@b.co');await pagina.fill('#rp-pass','verificar');await pagina.press('#rp-pass','Enter')
  await pagina.waitForSelector('#rp-lobby',{timeout:15000})
  const i=await pagina.evaluate(c=>classes.findIndex(v=>v.id===c),classe)
  await pagina.click('.rp-class-card[data-index="'+i+'"]');await pagina.click('#rp-lobby-play')
  await pagina.waitForFunction(()=>RPWorld.live()||!document.querySelector('#rp-name').hidden,null,{polling:100}).catch(()=>{})
  if(await pagina.isVisible('#rp-name-input')){await pagina.fill('#rp-name-input',nome);await pagina.press('#rp-name-input','Enter')}
  for(let k=0;k<60&&!(await pagina.evaluate(()=>RPWorld.live()));k++)await pagina.waitForTimeout(100)
 }
 const personagem=async(quem,classe)=>(await banco.sql("select data->'characters'->$2 c from rp_pixel_private.world_accounts where user_id=$1",[contas[quem].id,classe]))[0]?.c
 // Põe o herói numa casa nos dois lados. Um pedido que já estava no caminho pode puxá-lo de volta: repete até jogo e servidor concordarem.
 async function por(pagina,x,y,quem=0){
  for(let k=0;k<8;k++){
   await banco.sql(`update rp_pixel_private.players set x=$2,y=$3,updated_at=now()-interval '1 minute' where user_id=$1`,[contas[quem].id,x*32+16,y*32+16])
   await pagina.evaluate(([x,y])=>{path=[];walkGoal=null;place(p,x,y)},[x,y]);await pagina.waitForTimeout(500)
   const [s]=await banco.sql('select x,y from rp_pixel_private.players where user_id=$1',[contas[quem].id]),[gx,gy]=await pagina.evaluate(()=>[p.gx,p.gy])
   if(Math.abs(s.x-x*32-16)<70&&Math.abs(s.y-y*32-16)<70&&Math.abs(gx-x)<3&&Math.abs(gy-y)<3)return
  }
  throw Error('não consegui posicionar em '+x+','+y)
 }
 return {...n,rede,banco,contas,trafego,entrar,por,personagem,fechar:async()=>{await n.fechar();await banco.fechar()}}
}
module.exports={iniciar}
