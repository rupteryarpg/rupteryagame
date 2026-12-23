// Dois jogadores na mesma party, cada um no seu navegador, com rede de verdade (atraso, oscilação e perda).
// Mede o que um vê do outro: atraso e saltos do movimento, atraso das magias, golpes dos monstros contra o aliado.
// Uso: node servidor/teste/duo.cjs [segundos]   (RP_PG=postgres://… usa um PostgreSQL local em vez do PGlite)
'use strict'
const {iniciar}=require('./jogo.cjs'),P='rp_pixel_private.'
const pct=(l,q)=>{if(!l.length)return null;const s=[...l].sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.floor(s.length*q))]}
const espera=ms=>new Promise(ok=>setTimeout(ok,ms))
// Realtime do Supabase de mentira: canais, entrega em ordem, atraso e travadas como numa conexão TCP com perda.
function canais(rede){
 const salas=new Map(),abertos=new Set(),conta={enviadas:0,entregues:0}
 const demora=()=>rede.meia*(.7+Math.random()*.6)+(Math.random()<rede.falha?rede.trava*(.6+Math.random()*.8):0)
 // queda: fecha tudo e recusa quem tentar de novo, com o erro do Supabase quando passa do limite.
 return {conta,queda(v){rede.fora=v;if(v)for(const w of [...abertos])w.close({code:1011,reason:'tenant_events'})},liga(contexto){return contexto.routeWebSocket(/supabase\.co\/realtime/,ws=>{
  abertos.add(ws);const meus=new Set();let sobe=0,desce=0;const eu={manda:o=>{const t=Math.max(desce,Date.now()+demora());desce=t;setTimeout(()=>{try{ws.send(JSON.stringify(o))}catch{}},t-Date.now())}}
  ws.onMessage(m=>{const t=Math.max(sobe,Date.now()+demora());sobe=t;setTimeout(()=>{
   const o=JSON.parse(m)
   if(o.event==='phx_join'&&rede.fora)return eu.manda({topic:o.topic,event:'phx_reply',ref:o.ref,payload:{status:'error',response:{reason:'too_many_connections'}}})
   if(o.event==='phx_join'){if(!salas.has(o.topic))salas.set(o.topic,new Set());salas.get(o.topic).add(eu);meus.add(o.topic);return eu.manda({topic:o.topic,event:'phx_reply',ref:o.ref,payload:{status:'ok',response:{}}})}
   if(o.event==='heartbeat')return eu.manda({topic:o.topic,event:'phx_reply',ref:o.ref,payload:{status:'ok',response:{}}})
   if(o.event==='phx_leave')return salas.get(o.topic)?.delete(eu)
   if(o.event==='broadcast'){conta.enviadas++;for(const q of salas.get(o.topic)||[])if(q!==eu){conta.entregues++;q.manda({topic:o.topic,event:'broadcast',ref:null,payload:o.payload})}}
  },t-Date.now())})
  ws.onClose(()=>{abertos.delete(ws);for(const s of meus)salas.get(s)?.delete(eu)})
 })}}
}
async function duo({hunt=14,classes:[a,b]=['monk','mage'],niveis=60,rede={meia:35,falha:.035,trava:260},tempoReal=true}={}){
 const vivo=canais(rede),j=await iniciar({url:process.env.RP_PG,tela:{width:960,height:540},preparar:c=>tempoReal&&vivo.liga(c)}),{sql}=j.banco
 // Ida e volta por HTTP: meia rede em cada sentido, com as mesmas travadas.
 Object.defineProperty(j.rede,'atraso',{get:()=>2*(rede.meia+(Math.random()<rede.falha?rede.trava:0))})
 const v=j.pagina
 await j.entrar(v,a,'Rupttor');const o=await j.aba(1);await j.entrar(o,b,'Aliado')
 for(const [k,c] of [[0,a],[1,b]])await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$1::text],(data->'characters'->$1)||$3::jsonb),rev=rev+1 where user_id=$2`,[c,j.contas[k].id,JSON.stringify({level:niveis,hp:99999,mp:99999})])
 await sql(`update ${P}combate set ficha_ate='-infinity'`)
 const pid=(await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[j.contas[1].id]))[0].id
 for(const k of [0,1])await sql(`insert into ${P}party_members(user_id,party_id) values($1,$2)`,[j.contas[k].id,pid])
 for(const g of [v,o]){await g.evaluate(()=>{setInterval(()=>{if(!p)return;p.hp=p.maxhp;p.mp=p.maxmp},50)});await g.waitForTimeout(600);if(hunt){await g.evaluate(h=>Frontier.go(h),hunt);await g.waitForFunction(()=>!!Frontier.huntAt(p)?.id)}}
 await v.waitForFunction(()=>RPWorld.peerActors().length>0,null,{timeout:20000});await espera(1500)
 const AGORA='const agora=()=>performance.timeOrigin+performance.now();'
 // Quem joga: posição a cada quadro, cada golpe e cada ataque de monstro que é dele.
 await o.evaluate(`{${AGORA}const L=window.__L={pos:[],golpes:[],bichos:[],mon:[],dano:[],quadros:0};
  const c=RPArte.mob.comeca,w=RPArte.mob.aviso;
  RPArte.mob.comeca=function(m,b){if(!RPWorld.mirror(m))L.bichos.push([agora(),m.index,b.big?'forte':b.melee?'perto':'tiro']);return c.apply(this,arguments)};
  RPArte.mob.aviso=function(m,h){if(!RPWorld.mirror(m))L.bichos.push([agora(),m.index,'hab-'+h.skill.type]);return w.apply(this,arguments)};
  const d=damagePlayer;damagePlayer=function(){const h=p.hp;const r=d.apply(this,arguments);if(p.hp<h)L.dano.push([agora(),h-p.hp]);return r};
  let q=0,cd={...p.cd},n=p.nextAtk;const f=()=>{L.quadros++;L.pos.push([agora(),p.x,p.y]);if(p.nextAtk>n){L.golpes.push([agora(),'a',p.x,p.y])}n=p.nextAtk;for(const k of 'qerf'){if((p.cd[k]||0)>(cd[k]||0)+.5)L.golpes.push([agora(),k,p.x,p.y]);cd[k]=p.cd[k]||0}
   if(agora()-q>100){q=agora();for(const m of monsters)if(!m.dead&&!m.passive&&Math.abs(m.x-p.x)<500)L.mon.push([q,m.index,m.x,m.y,m.hp/m.maxhp])}requestAnimationFrame(f)};f()}`)
 // Quem olha: a mesma coisa, como aparece na tela dele.
 await v.evaluate(`{${AGORA}const L=window.__L={pos:[],golpes:[],bichos:[],mon:[],dano:[],quadros:0};
  const s=RPClassFX.cast;RPClassFX.cast=function(k,o,m){L.golpes.push([agora(),k,o.x,o.y,m?.index]);return s.apply(this,arguments)};
  const c=RPArte.mob.comeca,w=RPArte.mob.aviso;
  RPArte.mob.comeca=function(m,b){if(RPWorld.mirror(m)||b.visto)L.bichos.push([agora(),m.index,b.big?'forte':b.melee?'perto':'tiro']);return c.apply(this,arguments)};
  RPArte.mob.aviso=function(m,h){if(RPWorld.mirror(m)||h.visto)L.bichos.push([agora(),m.index,'hab-'+h.skill.type]);return w.apply(this,arguments)};
  const fl=float;float=function(x,y,t,cor){const q=RPWorld.peerActors()[0]?.v;if(q&&/^-\\d/.test(t)&&Math.hypot(x-q.rx,y+42-q.ry)<3)L.dano.push([agora(),-t]);return fl.apply(this,arguments)};
  let q=0;const f=()=>{L.quadros++;const e=RPWorld.peerActors()[0]?.v;if(e)L.pos.push([agora(),e.rx,e.ry]);
   if(agora()-q>100){q=agora();for(const m of monsters)if(!m.dead&&!m.passive&&Math.abs(m.x-p.x)<700)L.mon.push([q,m.index,m.x,m.y,m.hp/m.maxhp])}requestAnimationFrame(f)};f()}`)
 return {...j,v,o,vivo,rede}
}
const acha=(l,t)=>{let a=0,b=l.length-1;while(a<b){const m=a+b+1>>1;l[m][0]<=t?a=m:b=m-1}return l[a]}
function analisa(V,O,seg){
 const r={}
 // Atraso do movimento: o deslocamento no tempo que melhor encaixa as duas trilhas.
 let melhor=[1e9,0];for(let d=0;d<=900;d+=10){let s=0,n=0;for(let i=0;i<V.pos.length;i+=3){const [t,x,y]=V.pos[i],q=acha(O.pos,t-d);if(q&&Math.abs(q[0]-t+d)<80){s+=Math.min(200,Math.hypot(q[1]-x,q[2]-y));n++}}if(n&&s/n<melhor[0])melhor=[s/n,d]}
 r.atraso_movimento_ms=melhor[1];r.erro_posicao_px=+melhor[0].toFixed(1)
 // Fluidez: velocidade quadro a quadro. Salto: mais de 2,2× a velocidade máxima de quem anda. Engasgo: parado mais de 90 ms no meio do caminho.
 const vel=O.pos.slice(1).map((q,i)=>Math.hypot(q[1]-O.pos[i][1],q[2]-O.pos[i][2])/Math.max(1,q[0]-O.pos[i][0])*1000).filter(x=>x>20&&x<400),teto=Math.max(100,pct(vel,.9)||0)
 let saltos=0,engasgos=0,parado=0;for(let i=1;i<V.pos.length;i++){const a=V.pos[i-1],b=V.pos[i],dt=b[0]-a[0],d=Math.hypot(b[1]-a[1],b[2]-a[2]);if(d>teto*2.2*Math.max(16,dt)/1000+3)saltos++
  if(d<.05)parado+=dt;else{const q=acha(O.pos,b[0]-melhor[1]-parado/2),ant=acha(O.pos,q[0]-60);if(parado>90&&parado<700&&Math.hypot(q[1]-ant[1],q[2]-ant[2])>3)engasgos++;parado=0}}
 r.saltos_por_min=+(saltos*60/seg).toFixed(1);r.engasgos_por_min=+(engasgos*60/seg).toFixed(1)
 const casa=(de,ate,janela,mesmo)=>{const usados=new Set(),l=[];for(const e of de){const i=ate.findIndex((x,i)=>!usados.has(i)&&x[0]>=e[0]-60&&x[0]<e[0]+janela&&mesmo(e,x));if(i>=0){usados.add(i);l.push([ate[i][0]-e[0],e,ate[i]])}}return l}
 const fim=V.pos.at(-1)[0]-1500,g=O.golpes.filter(x=>x[0]<fim),c=casa(g,V.golpes,2600,(e,x)=>e[1]===x[1])
 r.magias=`${c.length} de ${g.length} vistas`;r.atraso_magia_ms=[.5,.95].map(q=>Math.round(pct(c.map(x=>x[0]),q)))
 r.magia_fora_do_lugar_px=[.5,.95].map(q=>Math.round(pct(c.map(([,e,x])=>Math.hypot(e[2]-x[2],e[3]-x[3])),q)))
 const b=O.bichos.filter(x=>x[0]<fim),bb=casa(b,V.bichos,1500,(e,x)=>e[1]===x[1]&&e[2]===x[2]),tipos={};for(const x of b)(tipos[x[2]]??=[0,0])[1]++;for(const [,x] of bb)tipos[x[2]][0]++
 r.ataques_de_monstro=`${bb.length} de ${b.length} vistos`;r.por_tipo=Object.fromEntries(Object.entries(tipos).map(([k,[a,t]])=>[k,a+'/'+t]));r.atraso_ataque_ms=[.5,.95].map(q=>pct(bb.map(x=>x[0]),q)).map(x=>x&&Math.round(x))
 const d=O.dano.filter(x=>x[0]<fim),dd=casa(d,V.dano,1500,(e,x)=>Math.round(e[1])===Math.round(x[1]));r.dano_no_aliado=`${dd.length} de ${d.length} vistos`
 // Monstros: onde está e quanta vida tem em cada tela, no mesmo instante.
 const porM=new Map();for(const q of O.mon){let l=porM.get(q[1]);if(!l)porM.set(q[1],l=[]);l.push(q)}
 const dp=[],dh=[];for(const q of V.mon){const l=porM.get(q[1]);if(!l)continue;const k=acha(l,q[0]);if(Math.abs(k[0]-q[0])<110){dp.push(Math.hypot(k[2]-q[2],k[3]-q[3]));dh.push(100*Math.abs(k[4]-q[4]))}}
 r.monstro_distancia_px=[.5,.95].map(x=>+(pct(dp,x)??0).toFixed(1));r.monstro_vida_dif_pct=[.5,.95].map(x=>+(pct(dh,x)??0).toFixed(1))
 r.quadros_por_s=[Math.round(O.quadros/seg),Math.round(V.quadros/seg)];return r
}
module.exports={duo,analisa,pct}
if(require.main===module)(async()=>{
 const seg=+process.argv[2]||40,op={hunt:+process.env.HUNT||14,tempoReal:process.env.SEM_CANAL!=='1',...(process.env.REDE?{rede:JSON.parse(process.env.REDE)}:{}),classes:(process.env.CLASSES||'monk,mage').split(',')},t=await duo(op)
 for(const g of [t.o,t.v])await g.evaluate(()=>RHUNT.ligar());await espera(4000);for(const g of [t.v,t.o])await g.evaluate(()=>{const L=__L;for(const k of ['pos','golpes','bichos','mon','dano'])L[k].length=0;L.quadros=0})
 const e0=t.vivo.conta.enviadas+t.vivo.conta.entregues,n0=t.trafego.length;await espera(seg*1000)
 const [V,O]=await Promise.all([t.v,t.o].map(g=>g.evaluate(()=>__L))),r=analisa(V,O,seg)
 r.mensagens_por_s=+((t.vivo.conta.enviadas+t.vivo.conta.entregues-e0)/seg).toFixed(1);r.pedidos_por_s=+((t.trafego.length-n0)/seg).toFixed(1)
 const s=t.trafego.slice(n0).filter(x=>x.op==='sync'&&x.json);r.resposta_kb=+(s.reduce((a,x)=>a+JSON.stringify(x.json).length,0)/Math.max(1,s.length)/1024).toFixed(1)
 r.quadro_da_party=await t.v.evaluate(()=>document.getElementById('rp-party-canal').textContent)
 if(process.env.FOTO)await t.v.screenshot({path:process.env.FOTO})
 console.log(JSON.stringify(r,null,1));if(t.erros.length)console.log('ERROS',[...new Set(t.erros)].slice(0,4).join('\n').slice(0,900));await t.fechar();process.exit(t.erros.length?1:0)
})().catch(e=>{console.error(e);process.exit(1)})
