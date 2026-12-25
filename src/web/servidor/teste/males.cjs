// Efeitos negativos no herói (males.js): cada um acende o ícone, conta o tempo, explica ao passar o mouse e apaga quando acaba.
// Na sala da Medusa os efeitos vêm da luta de verdade. FOTO=pasta guarda as telas; CEL=1 roda no celular.
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),FOTO=process.env.FOTO,CEL=!!process.env.CEL
;(async()=>{const j=await iniciar({tela:CEL?{width:844,height:390,celular:true,escala:1}:{width:1280,height:720,escala:1}}),p=j.pagina;try{
 const foto=n=>FOTO&&p.screenshot({path:`${FOTO}/${CEL?'cel-':''}${n}.png`}),ids=()=>p.evaluate(()=>document.getElementById('rp-males')?.hidden!==false?[]:[...document.querySelectorAll('#rp-males .rp-mal')].map(b=>b.dataset.mal))
 await j.entrar(p,'glad','Males');await p.waitForTimeout(1500)
 await p.evaluate(()=>{window.__dano=damagePlayer;window.damagePlayer=damagePlayer=()=>{};Frontier.go(5)});await p.waitForTimeout(2500)
 assert.deepEqual(await ids(),[],'sem efeito, nada na tela')
 // Armadura Quebrada: ícone, contagem e texto.
 await p.evaluate(()=>{p.fragilAte=0;RPCombat.fragilizar()});await p.waitForTimeout(250);assert.deepEqual(await ids(),['armadura'])
 const b=p.locator('#rp-males [data-mal=armadura]');if(CEL)await b.tap();else await b.hover();await p.waitForTimeout(150)
 const t=await p.locator('#rp-mal-dica').innerText();assert(/Armadura Quebrada[\s\S]*Defesa física −30%[\s\S]*Laser do Ciclope[\s\S]*Acaba em [3-6] s/.test(t),t);await foto('armadura')
 // Todos juntos: nenhum cobre a caveira, a barra de XP nem um botão da tela, e a explicação cabe na tela.
 await p.evaluate(()=>{window.__v=setInterval(()=>{p.fragilAte=worldTime+4.2;p.slowUntil=worldTime+1;p.presoAte=worldTime+2;p.chao={ate:worldTime+1,kind:'fire',dano:148}},50)});await p.waitForTimeout(400)
 assert.deepEqual((await ids()).sort(),['armadura','chao','lento','pedra'])
 const cobre=()=> p.evaluate(()=>{const r=[];for(const m of document.querySelectorAll('#rp-males .rp-mal')){const q=m.getBoundingClientRect();if(q.left<0||q.top<0||q.right>innerWidth||q.bottom>innerHeight)r.push('fora da tela');
  for(const e of document.querySelectorAll('button,.xp,.area-tag,.rp-player,#target:not([hidden])')){if(e.closest('#rp-males')||!e.offsetParent&&getComputedStyle(e).position!=='fixed')continue;const c=e.getBoundingClientRect();if(c.width&&c.left<q.right-1&&c.right>q.left+1&&c.top<q.bottom-1&&c.bottom>q.top+1&&getComputedStyle(e).visibility!=='hidden')r.push(m.dataset.mal+' × '+(e.id||e.className||e.textContent))}}return r})
 for(const [w,h] of CEL?[[667,375],[740,360],[932,430],[390,844],[360,640],[768,1024],[844,390]]:[[1920,1080],[1024,640],[1280,720]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(1200);assert.deepEqual(await cobre(),[],w+'x'+h);await foto('todos-'+w)}
 for(const m of ['pedra','armadura','lento','chao']){const b=p.locator(`#rp-males [data-mal=${m}]`);if(CEL)await b.tap();else await b.hover();await p.waitForTimeout(200);const q=await p.evaluate(()=>{const r=document.getElementById('rp-mal-dica').getBoundingClientRect();return [r.left>=0,r.top>=0,r.right<=innerWidth,r.bottom<=innerHeight]});assert(q.every(Boolean),m+' com a explicação fora da tela');await foto('junto-'+m)}
 await p.evaluate(()=>{clearInterval(__v);p.fragilAte=p.slowUntil=p.presoAte=0;p.chao=null});await p.waitForTimeout(300);assert.deepEqual(await ids(),[],'acabou, some')
 if(!CEL){
  // Medusa de verdade: parado perto dela, de frente. As poças envenenam e deixam lento; o olhar petrifica.
  await j.banco.sql(`update rp_pixel_private.cat_config set valor=valor||'{"sempre":true}' where chave='salas'`);await j.banco.sql(`update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters','glad','level'],'120'),rev=rev+1`)
  await p.evaluate(()=>{window.damagePlayer=damagePlayer=__dano;p.level=120;setInterval(()=>{if(!p.dead)p.maxhp=p.hp=1e6},30);Frontier.go(-1)});await p.waitForTimeout(1200);await p.evaluate(()=>Salas.open('w_medusa'));await p.waitForSelector('#sl-solo:enabled');await p.click('#sl-solo');await p.waitForFunction(()=>Salas.active())
  await p.evaluate(()=>{const m=Salas.boss();place(p,m.gx-2,m.gy);path=[];pick(m,true);window.__vi={};setInterval(()=>{for(const b of document.querySelectorAll('#rp-males .rp-mal'))__vi[b.dataset.mal]=b.getAttribute('aria-label')},100)})
  const quero=['chao','lento','pedra'],vi={};for(let i=0;i<450&&!quero.every(k=>vi[k]);i++){await p.waitForTimeout(200);Object.assign(vi,await p.evaluate(()=>__vi));if(FOTO&&(await ids()).length>1&&!vi.f){vi.f=1;await foto('medusa')}}
  console.log("na luta com a Medusa:",vi,await p.evaluate(()=>[p.dead,Salas.active(),Salas.boss()?.hp,p.gx-Salas.boss()?.gx]));assert(quero.every(k=>vi[k]),'faltou '+quero.filter(k=>!vi[k]));assert(/^Envenenado\. −[\d.]+ de vida a cada 0,7 s$/.test(vi.chao),vi.chao)
 }
 assert.deepEqual(j.erros,[]);console.log('Efeitos negativos OK')
}finally{await j.fechar()}process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})
