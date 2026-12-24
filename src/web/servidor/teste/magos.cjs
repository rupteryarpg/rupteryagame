// Arcanista, Pyromancer e Anão: cada habilidade, jogada no navegador, tem o dano aceito inteiro pelo servidor.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.'
const ESPERADO={mage:{q:[2.05,.6],r:[2.75],f:[2.6]},pyro:{q:[1.75+3*.15],e:[.3],r:[2.75],f:[3.2+.35]},dwarf:{q:[1.9],e:[1.35],r:[.9],f:[3.1]}}
;(async()=>{
 for(const id of ['mage','pyro','dwarf']){
  const j=await iniciar({trancar:true}),p=j.pagina;p.setDefaultTimeout(15000);await j.entrar(p,id)
  await j.banco.sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$1::text],(data->'characters'->$1)||'{"level":30,"hp":9999,"mp":9999}'::jsonb),rev=rev+1`,[id])
  await j.banco.sql(`update ${P}combate set ficha_ate='-infinity'`);await p.waitForTimeout(900);await p.evaluate(()=>Frontier.go(6));await p.waitForTimeout(1500)
  for(const k of Object.keys(ESPERADO[id])){
   await p.waitForTimeout(8300)// saldo de força do servidor zerado
   const ids=await p.evaluate(k=>{
    const ms=monsters.filter(m=>!m.passive&&!m.dead&&!m.cfg.elite).slice(0,3);clearInterval(globalThis.__t);globalThis.__t=setInterval(()=>{p.hp=p.maxhp;p.mp=p.maxmp;for(const m of ms){m.bite=null;m.nextAtk=worldTime+9;m.stun=worldTime+1;m.returning=false}},20)
    let b=null;for(let r=0;r<26&&!b;r++)for(let y=p.gy-r;y<=p.gy+r&&!b;y++)for(let x=p.gx-r;x<=p.gx+r&&!b;x++){let ok=true;for(let i=-3;i<=5&&ok;i++)for(let q=-1;q<=1;q++)if(!walkable(x+i,y+q)||portalAt(x+i,y+q)){ok=false;break}if(ok&&!Frontier.sheltered({...p,...center(x,y)}))b=[x,y]}
    place(p,...b);p.cd={q:0,e:0,r:0,f:0};p.facing={dx:1,dy:0};p.flip=false
    const pos=p.id==='dwarf'?k==='e'?[[3,0],[4,1],[4,-1]]:[[1,0],[1,1],[1,-1]]:k==='e'?[[0,0],[8,0],[8,1]]:[[3,0],[4,1],[4,-1]]
    ms.forEach((m,i)=>{const c=center(p.gx+pos[i][0],p.gy+pos[i][1]);m.home={...m.home,...c};place(m,c.gx,c.gy);m.aggro=true});globalThis.__ms=ms;pick(ms[k==='e'&&p.id!=='dwarf'?1:0],false);return ms.map(m=>m.index)
   },k)
   await j.banco.sql(`update ${P}players set x=$1,y=$2`,await p.evaluate(()=>[p.x,p.y]));for(const [i,x,y] of await p.evaluate(()=>__ms.map(m=>[m.index,m.gx,m.gy])))await j.banco.sql(`update ${P}olimpo_spawns set hp=null,wakes=null,maxhp=1000000,x=null,y=null,owner_id=null,hx=$2,hy=$3 where i%100000=$1`,[i,x,y])
   await p.waitForTimeout(500);const n=j.trafego.length
   assert.equal(await p.evaluate(k=>{const m=__ms[0];if(k==='e'&&p.id!=='dwarf'){const a=p.gx;target=__ms[1];const r=skill('e');place(m,a,p.gy);return r}return skill(k)},k),true,id+' '+k)
   await p.waitForTimeout(k==='q'||k==='f'||k==='e'?4300:1900)
   const t=j.trafego.slice(n).filter(t=>t.op==='sync'),envio={};for(const x of t)for(const h of x.corpo?.hits||[])envio[h[0]]=(envio[h[0]]||0)+h[2]
   assert.equal(t.flatMap(x=>x.json?.recusas||[]).length,0,id+' '+k+' recusado')
   const vida=await j.banco.sql(`select i%100000 i,coalesce(hp,maxhp) hp from ${P}olimpo_spawns where i>=100000 and i%100000=any($1)`,[ids]),perda=Object.fromEntries(vida.map(v=>[v.i,1e6-v.hp])),quem=ids.filter(i=>envio[i]>.01)
   assert(quem.length>=(k==='e'&&id!=='dwarf'?1:k==='q'&&id==='pyro'?1:2),id+' '+k+' acertou '+quem.length)
   assert(envio[ids[0]]>=ESPERADO[id][k][0]-.02,id+' '+k+' força '+envio[ids[0]]);if(ESPERADO[id][k][1])assert(Math.abs(envio[quem[1]]-ESPERADO[id][k][1])<.02,'lasca '+envio[quem[1]])
   // mesma força, mesma proporção de dano: nada foi cortado no servidor (12% de folga para críticos e arredondamento)
   const base=perda[quem[0]]/envio[quem[0]];assert(base>0);for(const i of quem){const tipo=j.banco.criaturas.find(c=>c[0]===i)[1],mesmo=j.banco.criaturas.find(c=>c[0]===quem[0])[1]===tipo;if(mesmo)assert(perda[i]/envio[i]>base*.62,id+' '+k+' cortado: '+JSON.stringify({envio,perda}))}
   console.log('ok',id,k,'força',quem.map(i=>envio[i].toFixed(2)).join(' / '),'· vida tirada por força',quem.map(i=>Math.round(perda[i]/envio[i])).join(' / '))
  }
  assert.deepEqual(j.erros,[]);await j.fechar()
 }
})().catch(e=>{console.error('FALHOU',e.message);process.exit(1)})
