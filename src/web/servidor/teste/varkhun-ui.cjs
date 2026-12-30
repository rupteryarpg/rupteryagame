// A batalha do Varkhun no jogo aberto (varkhun.js): o botão GvG abre o teste com os 30 bots, todos entram com o mesmo preparo, a tela e o servidor contam a mesma
// coisa, o Salto livra, o fim mostra quem venceu e a saída devolve o herói como era. CELULAR=1 e EM_PE=1 trocam a tela; FOTO=pasta guarda os retratos.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),P='rp_pixel_private.',J=JSON.stringify
const CEL=!!process.env.CELULAR,PE=!!process.env.EM_PE,tela=CEL?PE?{width:390,height:844,celular:true,escala:2}:{width:844,height:390,celular:true,escala:2}:{width:1366,height:768},FOTO=process.env.FOTO,nome=CEL?PE?'pe':'deitado':'pc'
const caso=t=>console.log('ok · '+t)
;(async()=>{
 const j=await iniciar({trancar:true,tela}),{banco:b,pagina:p}=j,sql=(q,v)=>b.sql(q,v);p.setDefaultTimeout(30000)
 const foto=async n=>{if(FOTO)await p.screenshot({path:`${FOTO}/${nome}-${n}.png`,timeout:60000})},ms=()=>p.evaluate(()=>{const e=RPVarkhun.estado();return e?performance.now()-e.zero:null})
 const teste=m=>sql(`update ${P}cat_config set valor=jsonb_set(valor,'{teste}',valor->'teste'||$1::jsonb) where chave='varkhun'`,[J(m)])
 const ate=(f,a,t=30000)=>p.waitForFunction(f,a,{polling:40,timeout:t}),toca=id=>p.evaluate(id=>document.getElementById(id).click(),id)
 try{
  await j.entrar(p,'glad','Rupttor')
  // Sem o teste ligado, o botão abre a janela de sempre, com o cartão do Varkhun em cima.
  await p.evaluate(()=>RPVarkhun.status());await toca('gv-open');await ate(()=>document.querySelector('#gv-janela[open] #vk-cartao')&&/dia e a hora/.test(document.getElementById('vk-cartao').textContent))
  assert(await p.evaluate(()=>/GvG 5×5/.test(document.getElementById('gv-janela').textContent)));await foto('janela');await p.evaluate(()=>document.getElementById('gv-janela').close());caso('sem horário, a janela da GvG diz que o dia ainda vai ser marcado e a GvG 5×5 continua lá')
  // Um herói forte e um fraco entram iguais.
  await sql(`update ${P}players set level=7 where user_id=$1`,[j.contas[0].id]);const antes=await p.evaluate(()=>({level:p.level,maxhp:p.maxhp,maxmp:p.maxmp,atk:p.rpg.atk,graus:p.graus,z:Frontier.huntAt(p).key}))
  await teste({ligado:true,todos:true,direto:true,preparoSeg:4});await p.evaluate(()=>RPVarkhun.status());await toca('gv-open');await ate(()=>RPVarkhun.active()&&RPVarkhun.estado().versao>=0)
  assert(!(await p.evaluate(()=>document.getElementById('gv-janela')?.open)),'abriu direto, sem janela');const e=await p.evaluate(()=>{const e=RPVarkhun.estado();return {z:Frontier.huntAt(p).key,level:p.level,maxmp:p.maxmp,atk:p.rpg.atk,speed:p.c.speed,robos:e.carga.bots.length,guildas:e.guildas,tropa:e.tropa.size,pontos:RPGrau.pontos()}})
  assert.equal(e.z,'varkhun_arena');assert.equal(e.level,100);assert.equal(e.maxmp,600);assert.equal(e.speed,132);assert.equal(e.robos,30);assert.equal(e.guildas.length,4);assert.equal(e.tropa,10);assert.equal(e.pontos,0);assert(e.atk>antes.atk)
  const forte=await p.evaluate(()=>{const g=p.graus;const a=p.rpg.atk;p.level=200;p.graus={q:10,e:10,r:10,f:10};return new Promise(ok=>setTimeout(()=>ok([a,p.rpg.atk,p.level,RPGrau.fator('q')]),200))});assert.equal(forte[0],forte[1]);assert.deepEqual(forte.slice(2),[100,1]);await p.evaluate(a=>{Object.assign(RPVarkhun.estado().guarda,{level:a.level,graus:a.graus})},antes)
  caso('o botão GvG já abre a batalha com 30 bots em 4 guildas, e nível, habilidade e equipamento de fora não contam lá dentro')
  // A beira do chefe não é casa de pisar, e poção não vale.
  assert(await p.evaluate(()=>{const e=RPVarkhun.estado(),y=e.z.base+23;return !canStep(p,8,y,0,-1)&&walkable(8,y-1)&&RPCombat.clear({gx:8,gy:y},{gx:8,gy:y-1})}));const potes=await p.evaluate(()=>{const n=p.pots;p.hp=1;potion('pocoes');return [n,p.pots]});assert.equal(potes[0],potes[1])
  // Os painéis cabem na tela e não ficam um em cima do outro.
  await ate(()=>performance.now()-RPVarkhun.estado().zero>3300);await p.evaluate(()=>{const e=RPVarkhun.estado();place(p,8,e.z.base+27)})
  const caixas=await p.evaluate(()=>{const q=s=>{const e=document.querySelector(s);if(!e||!e.checkVisibility())return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)};return {tela:[innerWidth,innerHeight],lado:q('#vk-lado'),fase:q('#vk-fase'),salto:q('#vk-salto'),sair:q('#vk-sair'),chefe:q('#rp-chefe'),atk:q('#mobileAttack'),bolsa:q('#kt-hud'),direcional:q('#rp-stick')||q('.rp-stick')}})
  const bate=(a,c)=>a&&c&&Math.min(a[2],c[2])-Math.max(a[0],c[0])>2&&Math.min(a[3],c[3])-Math.max(a[1],c[1])>2
  for(const k of ['lado','fase','salto','sair']){const c=caixas[k];assert(c&&c[0]>=0&&c[1]>=0&&c[2]<=caixas.tela[0]&&c[3]<=caixas.tela[1],k+' fora da tela '+J(caixas))}
  for(const [a,c] of [['lado','fase'],['lado','salto'],['lado','chefe'],['fase','chefe'],['fase','sair'],['salto','atk'],['salto','sair'],['salto','bolsa'],['lado','direcional'],['sair','bolsa']])assert(!bate(caixas[a],caixas[c]),a+' em cima de '+c+' '+J(caixas));await foto('salva')
  caso('ranking, aviso da fase, Salto e saída cabem na tela sem cobrir uns aos outros')
  // O ranking é o do servidor, em ordem.
  const L=await p.evaluate(()=>{const e=RPVarkhun.estado(),x=[...document.querySelectorAll('#vk-lista>div')].map(d=>({n:d.children[2].textContent,v:+d.children[3].textContent.replace(/\D/g,''),y:+/([\d.]+)px/.exec(d.style.transform)[1]})).sort((a,b)=>a.y-b.y);return {x,placar:Object.fromEntries(e.guildas.map((g,i)=>[g,e.placar[i]]))}})
  assert.equal(L.x.length,4);L.x.forEach((g,i)=>{assert.equal(g.v,L.placar[g.n]);assert(!i||L.x[i-1].v>=g.v,'fora de ordem '+J(L))});assert(L.x.every(g=>g.v>0));caso('o ranking ao vivo mostra as 4 guildas na ordem do dano contado pelo servidor')
  // Na casa vermelha o Salto livra; quem fica parado leva o golpe na mesma hora e o servidor confirma.
  await ate(()=>{const e=RPVarkhun.estado(),m=RPVarkhun.regras.momento(performance.now()-e.zero,e.fase2);return m.passo==='sopro'&&m.falta<1500});
  const pulo=await p.evaluate(()=>{const e=RPVarkhun.estado(),R=RPVarkhun.regras,m=R.momento(performance.now()-e.zero,e.fase2),x=[...Array(17).keys()].find(x=>x>3&&R.perigo(1,m.ciclo,x,2));place(p,x,e.z.base+25);RPVarkhun.salta();return {seguro:!R.perigo(1,m.ciclo,p.gx,p.gy-e.z.base-23),moveu:p.gx!==x,espera:e.saltoEm>performance.now()-e.zero}});assert(pulo.seguro&&pulo.moveu&&pulo.espera,J(pulo));await foto('sopro')
  await ate(()=>{const e=RPVarkhun.estado(),m=RPVarkhun.regras.momento(performance.now()-e.zero,e.fase2);return m.passo==='onda'&&m.falta<700});const hp0=await p.evaluate(()=>{const e=RPVarkhun.estado();for(const m of e.bichos.values())m.morde=1e9;place(p,8,e.z.base+27);path=[];return e.hp});await ate(()=>RPVarkhun.regras.momento(performance.now()-RPVarkhun.estado().zero,null).passo==='livre');await p.waitForTimeout(1300)
  const [l]=await sql(`select hp::float8 hp,quedas,impacto from ${P}varkhun_lutadores where id=$1`,[j.contas[0].id]);assert(l.impacto>=3&&(l.quedas>0||l.hp<=hp0-30),J([l,hp0]));caso('o Salto sai da casa vermelha e entra em recarga; parado nela, o golpe tira vida também no servidor')
  // Bater: a força da tecla vira dano no placar.
  await ate(()=>!RPVarkhun.caido());await p.evaluate(()=>{const e=RPVarkhun.estado();settle(p);place(p,8,e.z.base+23);pick(e.chefe,false);emBriga=e.chefe});await ate(()=>RPVarkhun.estado().meu>40);await foto('selos');caso('na beira dourada o herói bate sozinho e o dano dele aparece no servidor')
  // Fim: a nossa guilda na frente e o chefe caindo.
  await sql(`update ${P}varkhun_equipes set dano=case when ordem=0 then 379000 else 200 end where batalha_id=(select id from ${P}varkhun_batalhas where teste and fim is null)`);await ate(()=>RPVarkhun.estado()?.fim);await p.waitForTimeout(1500);await foto('queda');await ate(()=>document.querySelector('#vk-fim[open]'))
  const f=await p.evaluate(()=>document.getElementById('vk-fim').textContent);assert(/Sua guilda venceu/.test(f)&&/\+10% de dano/.test(f)&&/pedidos por segundo/.test(f),f);assert(await p.evaluate(()=>{const r=document.getElementById('vk-fim').getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight+1}));await foto('fim')
  await p.evaluate(()=>[...document.querySelectorAll('#vk-fim button')].find(b=>b.textContent==='Lutar de novo').click());await ate(()=>RPVarkhun.active()&&!RPVarkhun.estado().fim&&RPVarkhun.estado().versao>=0);caso('o resultado mostra quem venceu, o prêmio e a capacidade, e dá para lutar de novo na hora')
  // Sair: volta para a cidade com o herói de antes, e o mundo segue.
  await toca('vk-sair');await toca('vk-sair');await ate(()=>!RPVarkhun.active());await p.waitForTimeout(1500);const d=await p.evaluate(()=>({level:p.level,maxhp:p.maxhp,maxmp:p.maxmp,atk:p.rpg.atk,z:Frontier.huntAt(p).key,vivo:RPWorld.live(),classe:document.body.className.includes('rp-varkhun'),resto:['vk-lado','vk-fase','vk-salto','vk-fim'].filter(i=>document.getElementById(i)),mapas:Frontier.special.length}))
  assert.equal(d.z,'inicial');assert(d.vivo&&!d.classe&&!d.resto.length,J(d));assert(d.level===antes.level||d.level===7,J(d));assert.equal(d.atk,await p.evaluate(()=>rupteryaRPG.stats().atk));if(d.level===antes.level)assert.deepEqual([d.maxhp,d.maxmp],[antes.maxhp,antes.maxmp])
  const n=j.trafego.filter(t=>t.fn==='rp_jogo'&&t.op==='sync').length;await p.waitForTimeout(1200);assert(j.trafego.filter(t=>t.fn==='rp_jogo'&&t.op==='sync').length>n,'o mundo parou');assert.equal((await sql(`select count(*)::int n from ${P}varkhun_batalhas where teste and fim is null`))[0].n,0,'a batalha de teste fecha com quem abriu');caso('sair devolve o herói como era, na cidade, com o mundo andando')
  // Prêmio: o ícone e a ficha do jogo com os mesmos 10% do servidor.
  const [g]=await sql(`insert into ${P}guildas(nome,chave,lider) values('Rúptil','rúptil',$1) returning id`,[j.contas[0].id]);await sql(`insert into ${P}guilda_membros(guilda_id,user_id,cargo) values($1,$2,'lider')`,[g.id,j.contas[0].id]);await sql(`insert into ${P}varkhun_bonus(user_id,guilda_id,ate) values($1,$2,now()+interval '47 hours')`,[j.contas[0].id,g.id])
  const a=await p.evaluate(()=>({d:p.rpg.def,m:p.rpg.mdef,x:p.rpg.star.power}));await p.evaluate(()=>RPVarkhun.status());await ate(()=>document.getElementById('vk-bonus')&&!document.getElementById('vk-bonus').hidden);const z=await p.evaluate(()=>({d:p.rpg.def,m:p.rpg.mdef,x:p.rpg.star.power}));assert(Math.abs(z.d-a.d*1.1)<1e-6&&Math.abs(z.m-a.m*1.1)<1e-6&&Math.abs(z.x-a.x*1.1)<1e-6,J([a,z]));await foto('bonus');caso('o bônus aparece ao lado do herói e entra na ficha dele')
  assert.deepEqual(j.erros,[]);console.log('Batalha do Varkhun na tela ('+nome+'): tudo certo')
 }catch(e){await foto('erro').catch(()=>{});console.log('tempo',await ms().catch(()=>null),J(j.erros).slice(0,600));throw e}finally{await j.fechar()}
})().catch(e=>{console.error(e);process.exit(1)})
