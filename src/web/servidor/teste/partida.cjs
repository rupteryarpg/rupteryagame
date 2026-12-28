// O jogo publicado, num Chromium, contra as regras do servidor num banco local.
// Confere que tela e servidor fazem a mesma conta e que o jogador consegue jogar do começo ao fim.
'use strict'
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs')
const P='rp_pixel_private.',casos=[],caso=(n,f)=>casos.push([n,f]),VIDA_SALA=37240*require('../../salas.json').vidaX
let j,p
const sql=(q,v)=>j.banco.sql(q,v),ate=async(fn,arg,ms=15000)=>{for(const fim=Date.now()+ms;Date.now()<fim;){if(await p.evaluate(fn,arg))return;await p.waitForTimeout(120)}throw Error('esperou demais: '+fn)}
// Põe o herói perto de um monstro, com o caminho livre para o golpe e fora de área segura (casos do elfo e das hunts).
// longe: só a 3 casas na horizontal e sem elite (o tiro de longe do arqueiro).
const PERTO=`globalThis.__perto=(tipo,longe)=>{for(const m of monsters.filter(m=>!m.passive&&!m.dead&&(!tipo||m.id===tipo)&&(!longe||!m.elite)).sort((a,b)=>tileDistance(a,p)-tileDistance(b,p)).slice(0,8))for(const [dx,dy] of longe?[[-3,0],[3,0],[-3,1],[3,1],[-3,-1],[3,-1]]:[[-3,0],[3,0],[0,3],[0,-3],[-2,0],[2,0]]){if(!walkable(m.gx+dx,m.gy+dy))continue;place(p,m.gx+dx,m.gy+dy);if(RPCombat.clear(p,m)&&!Frontier.sheltered(p)){pick(m,true);return m}}return null}`
const tela=()=>p.evaluate(()=>{const q=p;return {level:q.level,xp:q.xp,gold:q.gold,kills:q.kills,pots:q.pots,bag:rupteryaRPG.bag(),equipment:rupteryaRPG.equipment()}})
// Peça com marca (encaixe de jóia) aparece no jogo como "id@marca"; no banco, a marca fica em starKeys.
const semMarca=v=>typeof v==='string'?v.split('@')[0]:v
const igual=async(classe='glad')=>{await p.waitForTimeout(450);const a=await tela(),c=await j.personagem(0,classe);for(const k of ['level','xp','gold','kills','pots'])assert.deepEqual(a[k],c[k],k)
 assert.deepEqual(a.bag.map(semMarca),c.bag,'bag');assert.deepEqual(Object.fromEntries(Object.entries(a.equipment).map(([k,v])=>[k,semMarca(v)])),c.equipment)}
const mudar=async o=>{await sql(`update ${P}world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||$1::jsonb),rev=rev+1`,[JSON.stringify(o)]);await ate(([k,v])=>JSON.stringify(p[k])===JSON.stringify(v),Object.entries(o).find(([k])=>['gold','level','pots','kills'].includes(k)))}
const zona=id=>ate(z=>Frontier.huntAt(p)?.id===z,id)
// Bicho longe de onde nasceu. levar: põe o herói a `casas` do nascimento dele, dos dois lados, com o bicho colado, como quem foi puxado até ali.
// O primeiro da ponta esquerda do trecho 1 serve para ir até a outra ponta; os outros do andar ficam mortos até soltar().
const bicho=(pg,i)=>pg.evaluate(i=>{const m=monsters.find(m=>m.index===i);return {gx:m.gx,hx:m.home.gx,hy:m.home.gy,vida:m.hp,max:m.maxhp,un:m.cfg.units,morto:!!m.dead,voltando:!!m.returning,aggro:!!m.aggro,d:tileDistance(m,p),alvo:target===m}},i)
// No mapa normal, cada um ou cada party tem a sua cópia dos monstros (mapas-copias.sql): a linha certa é a da cópia do herói deste teste.
const linha=async i=>i+100000*((await sql(`select copia from ${P}players where user_id=$1`,[j.contas[0].id]))[0]?.copia||0)
const spawn=async i=>(await sql(`select x,coalesce(hp,maxhp) vida,generation ger,coalesce(wakes>now(),false) morto from ${P}olimpo_spawns where i=$1`,[await linha(i)]))[0]
const emParty=async()=>{const [{id}]=await sql(`insert into ${P}parties(leader_id) values($1) returning id`,[j.contas[0].id]);await sql(`insert into ${P}party_members(user_id,party_id) values($1,$3),($2,$3)`,[j.contas[0].id,j.contas[1].id,id]);return ()=>sql(`delete from ${P}parties where id=$1`,[id])}
const sozinho=async tipo=>{const i=await p.evaluate(t=>{const z=Frontier.huntAt(p);return monsters.filter(m=>m.id===t&&Lateral.faixa(z,m)===Lateral.zonas[z.key].faixas[0]).sort((a,b)=>a.home.gx-b.home.gx)[0].index},tipo)
 await sql(`update ${P}olimpo_spawns set hp=null,wakes=case when i%100000=$1 then null else now()+interval '10 minutes' end where hy/64=(select hy/64 from ${P}olimpo_spawns where i=$1)`,[i]);return i}
const soltar=()=>sql(`update ${P}olimpo_spawns set hp=null,wakes=null where wakes>now()+interval '1 minute'`)
const levar=async(i,casas)=>{const b=await bicho(p,i);await j.por(p,b.hx+casas+1,b.hy);await p.evaluate(([i,x,y])=>{const m=monsters.find(m=>m.index===i);place(m,x,y);m.aggro=true;m.returning=false},[i,b.hx+casas,b.hy]);await p.waitForTimeout(700)}

caso('catálogo do banco em dia com o jogo',async()=>{
 const {ler,conferir}=require('../gerar-catalogo.cjs'),d=await p.evaluate(ler);await conferir(d,sql)
 assert.deepEqual((await sql(`select id,nivel,xp,ouro,vida,def,mdef from ${P}cat_criaturas order by id`)).length,Object.values(d.mobs).filter((m,i)=>!m.passive&&d.tipos[Object.keys(d.mobs)[i]]).length)
})
caso('ficha, Poder e dano iguais na tela e no servidor (270 combinações)',async()=>{
 const builds=await p.evaluate(()=>{
  let s=7;const r=n=>(s=(Math.imul(s,1664525)+1013904223)>>>0)%n,out=[]
  for(const c of classes)for(const level of [1,12,34,80,160,400])for(let k=0;k<5;k++){
   const equipment={};for(const slot of Object.keys(Armory.slots))if(r(4)){const i=rupteryaRPG.items.filter(i=>i.slot===slot&&i.level<=level+9&&(!i.allowed||i.allowed.includes(c.id)||!r(9)));if(i.length)equipment[slot]=i[r(i.length)].id}
   selectClass(classes.indexOf(c),false);p.level=level;rupteryaRPG.stats();rupteryaRPG.restore({equipment,bag:['ferro-ritual']})
   const f=rupteryaRPG.stats(),alvos=Object.keys(rupteryaRPG.monsterTypes).filter((_,i)=>i%5===k),parts={[f.kind]:f.atk*(RPCombate.fisico(f.kind)?1:1+(f.magico||0)/100)}
   for(const [t,v] of Object.entries(f.elements))parts[t]=(parts[t]||0)+f.atk*v/100
   // Como no golpe de verdade (rpg-system.js → damageMob): o dano físico e o impacto (jóias e afixos) valem antes do dano
   // extra das armas, e a conta final usa a penetração mágica do herói (combate v2).
   RPJoias.golpe(parts,f)
   for(const [t,v] of Object.entries(f.bonus))parts[t]=(parts[t]||0)+v
   out.push({heroi:c.id,level,equipment,vestiu:rupteryaRPG.equipment(),mochila:rupteryaRPG.bag(),f,poder:Armory.meuPoder(),dano:Object.fromEntries(alvos.map(id=>[id,rupteryaRPG.calculateDamage(Object.fromEntries(Object.entries(parts).map(([t,v])=>[t,v*10])),rupteryaRPG.monsterTypes[id],100,f.pen,f.penetra).total]))})
  }
  selectClass(0,false);return out
 })
 for(const b of builds){
  const r=(await sql(`with a as (select ${P}abrir_bolsa($1::jsonb,$2,$3) b), c as (select ${P}fechar_bolsa($1::jsonb,b) c from a), f as (select c,${P}fazer_ficha(gen_random_uuid(),$2,c) f from c)
   select c,f,${P}poder(f) poder,(select jsonb_object_agg(id,round(10*${P}forca(f,m))) from ${P}cat_criaturas m where id=any($4)) d from f`,[JSON.stringify({level:b.level,equipment:b.equipment,bag:['ferro-ritual']}),b.heroi,b.level,Object.keys(b.dano)]))[0],onde=b.heroi+' '+b.level+' '+JSON.stringify(b.equipment)
  assert.equal(b.poder,r.poder*10,onde+' Poder')
  assert.deepEqual(r.c.equipment,b.vestiu,onde);assert.deepEqual(r.c.bag.slice().sort(),b.mochila.slice().sort(),onde)
  for(const [k,s] of [['atk','atk'],['def','def'],['mdef','mdef'],['hp','hp'],['mp','mp'],['rate','ritmo'],['capacity','espacos'],['crit','crit']])assert(Math.abs(b.f[k]-Number(r.f[s]))<1e-6,onde+' '+k+': tela '+b.f[k]+', servidor '+r.f[s])
  assert.equal(r.f.kind,b.f.kind);for(const id in b.dano)assert(Math.abs(b.dano[id]-r.d[id])<=1,onde+' em '+id+': '+b.dano[id]+' ≠ '+r.d[id])
 }
})
caso('encantamento: ficha, Poder e dano iguais na tela e no servidor, no formato novo e no antigo',async()=>{
 const builds=await p.evaluate(()=>{
  let s=11;const r=n=>(s=(Math.imul(s,1664525)+1013904223)>>>0)%n,out=[],guarda=p.joias,E=RPEncantos,K=Object.keys(E.C.valores)
  for(const c of classes)for(const level of [12,80,160])for(let k=0;k<3;k++){
   const equipment={},keys={},joias={}
   for(const slot of Object.keys(Armory.slots)){const i=rupteryaRPG.items.filter(i=>i.slot===slot&&i.level<=level&&!i.starTag&&(!i.allowed||i.allowed.includes(c.id)));if(!i.length)continue;const x=i[r(i.length)]
    equipment[slot]=x.id;keys[slot]=(out.length*32+Object.keys(keys).length).toString(16).padStart(24,'a')
    if(!E.pode(x))continue // mochila e lanterna não se encantam
    const l=Array.from({length:1+r(4)},()=>{const k=K[r(K.length)],q=r(5),v=E.valor(k,x.level,q);return k==='bonus'?{k,v,r:q,e:E.TIPOS[r(7)]}:k==='resist'?{k,v,r:q,e:['physical',...E.TIPOS][r(8)]}:{k,v,r:q}})
    joias[keys[slot]]={s:0,p:[],en:r(5)?{q:3,l}:l[0]}}
   selectClass(classes.indexOf(c),false);p.level=level;p.joias=joias;rupteryaRPG.stats();rupteryaRPG.restore({equipment,bag:[],starKeys:{equipment:keys,bag:{}}})
   const f=rupteryaRPG.stats(),alvos=Object.keys(rupteryaRPG.monsterTypes).filter((_,i)=>i%9===k),parts={[f.kind]:f.atk*(RPCombate.fisico(f.kind)?1:1+(f.magico||0)/100)}
   for(const [t,v] of Object.entries(f.elements))parts[t]=(parts[t]||0)+f.atk*v/100
   RPJoias.golpe(parts,f);for(const [t,v] of Object.entries(f.bonus))parts[t]=(parts[t]||0)+v
   out.push({heroi:c.id,level,equipment,keys,joias,novos:E.NOVOS.map(k=>[k,f[k]||0]),bonus:f.bonus,poder:Armory.meuPoder(),
    dano:Object.fromEntries(alvos.map(id=>[id,rupteryaRPG.calculateDamage(Object.fromEntries(Object.entries(parts).map(([t,v])=>[t,v*10])),rupteryaRPG.monsterTypes[id],100,f.pen,f.penetra).total+(f.verdadeiro||0)*10]))})
  }
  p.joias=guarda;selectClass(0,false);return out
 })
 let comBonus=0
 for(const b of builds){
  const c0={level:b.level,equipment:b.equipment,bag:[],starKeys:{equipment:b.keys,bag:{}},joias:b.joias},onde=b.heroi+' '+b.level+' '+JSON.stringify(b.joias).slice(0,400)
  const r=(await sql(`with c as (select ${P}fechar_bolsa($1::jsonb,${P}abrir_bolsa($1::jsonb,$2,$4)) c),f as (select ${P}fazer_ficha(gen_random_uuid(),$2,c) f from c) select f,${P}poder(f) poder,(select jsonb_object_agg(id,round(10*${P}forca(f,m))) from ${P}cat_criaturas m where id=any($3)) d from f`,[JSON.stringify(c0),b.heroi,Object.keys(b.dano),b.level]))[0]
  for(const [k,v] of b.novos){assert(Math.abs(Number(r.f[k]||0)-v)<1e-6,onde+' '+k+': tela '+v+', servidor '+r.f[k]);if(v)comBonus++}
  assert.equal(b.poder,r.poder*10,onde+' Poder');for(const id in b.dano)assert(Math.abs(b.dano[id]-r.d[id])<=1,onde+' em '+id+': '+b.dano[id]+' ≠ '+r.d[id])
 }
 assert(builds.length===90&&comBonus>200,'bônus novos conferidos: '+comBonus)
})
caso('entra, recebe o kit e equipa',async()=>{
 await j.entrar(p,'glad');assert.equal((await tela()).bag.length,5)
 await p.evaluate(()=>rupteryaRPG.change('quick'));assert.equal(Object.keys((await tela()).equipment).length,5);await igual()
 await p.evaluate(()=>rupteryaRPG.change('remove','weapon'));assert.deepEqual((await tela()).bag,['espada-da-vigilia']);await igual()
 await p.evaluate(()=>rupteryaRPG.change('equip',0));await igual()
})
caso('no nível 1 só o Q está liberado; E, R e F mostram o nível que falta',async()=>{
 const r=await p.evaluate(()=>{const mp=p.mp,cd={...p.cd};p.mp=p.maxmp;const usou=['e','r','f'].map(k=>skill(k));const igual=p.mp===p.maxmp&&['e','r','f'].every(k=>(p.cd[k]||0)===(cd[k]||0));p.mp=mp;updateUI();
  return {nivel:p.level,usou,igual,avisos:['q','e','r','f'].map(k=>document.querySelector('#sk-'+k+' .rp-cadeado')?.textContent||'')}})
 assert.deepEqual(r,{nivel:1,usou:[false,false,false],igual:true,avisos:['','Nv. 5','Nv. 15','Nv. 20']})
})
caso('mexer nos valores pelo console não muda nada',async()=>{
 await p.evaluate(()=>{const q=p;q.gold=999999;q.level=900;q.xp=5;q.pots=777;rupteryaRPG.restore({equipment:{},bag:['eco-demon-trofeu','eco-demon-trofeu']});updateUI()})
 assert.equal((await j.personagem(0,'glad')).gold,0)
 assert.match(await p.evaluate(()=>rupteryaRPG.change('buy','pocao-de-vida')),/Ouro insuficiente/);await igual();assert.equal((await tela()).level,1)
})
caso('loja: compra poção, vende e forja pela interface',async()=>{
 await mudar({gold:300,bag:['ferro-ritual','ferro-ritual']});await igual()
 const loja=async id=>{
  // Clica na casa; se um NPC ou a câmera atrapalhar o primeiro clique, tenta de novo (até 3 vezes).
  for(let k=0;k<3;k++){
   const o=await p.evaluate(id=>{const b=Frontier.hosts.find(h=>h.id===id).building;place(p,b.x,b.y+2);updateCamera(0,true);const r=cv.getBoundingClientRect();return {x:r.left+(b.x*32+16-camera.drawX)/viewport.width*r.width,y:r.top+(b.y*32-20-camera.drawY)/viewport.height*r.height}},id)
   await p.mouse.click(o.x,o.y)
   if(await p.waitForSelector('#vt:not([hidden])',{timeout:3500}).then(()=>true,()=>false))return
  }
  await p.waitForSelector('#vt:not([hidden])',{timeout:3500})
 }
 // Pelo título da linha: "Repor a barra" também cita o nome das poções.
 const linha=async(nome)=>{await p.locator('#vt .vt-row',{hasText:nome}).filter({hasNotText:'Repor a barra'}).first().locator('button').first().click();await p.waitForTimeout(350);return p.textContent('#vt-msg')}
 await loja('w_alchemist')
 await p.getByRole('button',{name:/Comprar 5 × Poção de Vida Pequena/}).click()
 await ate(()=>document.querySelector('#vt-msg').textContent.includes('−22 ouro'));await igual()
 assert.match(await linha('Poção de Mana Pequena'),/Poção de Mana Pequena na mochila/);await igual()
 await p.click('#vt-close');await loja('w_enchanter');assert.equal(await p.locator('#vt .vt-row',{hasText:'Amuleto'}).count(),0,'a Encantadora só explica o encantamento');assert.equal(await p.locator('#vt .vt-selo').count(),5)
 await p.click('#vt-close');await loja('w_blacksmith');const ouro=(await tela()).gold
 // Dois iguais: a barra do balcão escolhe quantos. Vende só um e o outro fica para a forja, logo abaixo.
 await p.click('.vt-porta[data-porta=vender]');await p.waitForSelector('#kt-encanto.of-vender[open]');await p.locator('.of-vender .al-grade .of-peca[aria-label^="Ferro ritual" i]').click()
 await p.locator('.lt-linha input[type=range]').fill('1');await p.click('.lt-vende')
 await ate(()=>/1 item vendido/.test(document.querySelector('.of-vender .of-st').textContent));assert((await tela()).gold>ouro);assert.equal((await tela()).bag.filter(i=>i==='ferro-ritual').length,1);await igual()
 await p.click('.of-vender .of-x');const g=(await tela()).gold
 await p.evaluate(()=>Armory.open('gear'))
 // O botão Forja abre a bigorna; a previsão de poder continua na lista das peças em uso.
 await p.click('#kt-forge');await p.waitForSelector('#kt-encanto.of-forja[open]');await p.click('#kt-encanto .of-x');await p.waitForSelector('#kt-encanto[open]',{state:'detached',timeout:3000}).catch(()=>{})
 await p.evaluate(()=>{document.getElementById('kt-encanto')?.close?.();Armory.open('worn')})
 const previsto=Number(await p.getAttribute('#kt-rows [data-id="espada-da-vigilia"] .pw-troca','data-poder'))
 await p.click('#kt-catalog .rw-x')
 await p.click('#kt-gear .rw-x')
 assert.match(await p.evaluate(()=>rupteryaRPG.change('upgrade','weapon')),/Forja/);const t=await tela();assert.match(t.equipment.weapon,/^espada-da-vigilia~1@[0-9a-f]{24}$/,'a forja marca a peça');assert.equal(t.gold,g-20)
 assert.equal(await p.evaluate(()=>Armory.meuPoder()),previsto,'Previsão da forja')
 assert.match(await p.evaluate(()=>rupteryaRPG.change('buy','pocao-de-mana')),/na mochila/);await igual()
 // Espaço 2 (tecla 2): poção de mana. O servidor tira uma Poção de Mana da mochila e a mana sobe.
 const manas=async()=>(await tela()).bag.filter(i=>i==='pocao-de-mana').length,antes=await manas()
 // Uma resposta do servidor pode encher a mana entre o ajuste e a tecla (aí o jogo recusa a poção, com razão): aperta de novo.
 for(let v=0;v<3&&await manas()===antes;v++){await p.evaluate(()=>{p.mp=5;updateUI()});await p.keyboard.press('2');for(let k=0;k<10&&(await manas()!==antes-1||!await p.evaluate(()=>p.mp>=50));k++)await p.waitForTimeout(400)}
 assert.equal(await manas(),antes-1);assert(await p.evaluate(()=>p.mp>=50))
})
caso('caça: abate, XP, ouro e nível vindos do servidor',async()=>{
 await p.evaluate(()=>{place(p,32,24);Frontier.go(14)});await zona(14);await p.waitForTimeout(500);await p.evaluate(()=>RHUNT.ligar())
 await ate(()=>p.kills>=4,null,60000);await p.evaluate(()=>RHUNT.desligar());await p.waitForTimeout(900);await igual()
 const t=await tela();assert(t.kills>=4&&(t.level>1||t.xp>0)&&t.gold>200)
 const s=await p.evaluate(()=>RHUNT.sessao());assert(s.abates>=4&&s.xp>0&&s.gold>0)
 const recusas=j.trafego.flatMap(v=>v.json?.recusas||[]);assert.equal(recusas.length,0,'recusas '+recusas)
})
caso('herói para para bater: na tecla de ataque, na habilidade e andando; o monstro segue acertando quem anda',async()=>{
 // O respawn leva 30 s (como no Tibia): os casos anteriores mataram os monstros por perto. Revive todos e,
 // durante o caso, deixa os monstros com vida de sobra no servidor (o alvo não pode morrer no meio, senão não volta logo).
 await sql(`update ${P}olimpo_spawns set wakes=null,hp=null,maxhp=maxhp*1000`);await p.waitForTimeout(1500)
 try{
 // Um monstro resistente e colado, num corredor livre de outros. O jogador anda com as teclas sem largar o alvo.
 const r=await p.evaluate(async()=>{
  const z=Frontier.huntAt(p),m=monsters.filter(m=>!m.passive&&!m.dead&&m.cfg.range===1&&m.cfg.zone===z.id).sort((a,b)=>tileDistance(a,p)-tileDistance(b,p))[0],espera=ms=>new Promise(ok=>setTimeout(ok,ms))
  const cura=setInterval(()=>{p.hp=p.maxhp;p.mp=p.maxmp;m.hp=Math.max(m.hp,m.maxhp*.5)},30),base=m.cfg;m.cfg={...base,speed:p.c.speed*1.02}
  const q=nearestFree(p,{gx:m.gx+1,gy:m.gy,x:(m.gx+1)*32+16,y:m.gy*32+16});place(p,q.gx,q.gy);pick(m,true);await espera(900)
  // Cada golpe e habilidade: o herói estava parado? Cada quadro: anda com a pose do golpe?
  const c={golpes:0,andando:0,deslizou:0,levou:0,passos:0},a=attack,d=damagePlayer,up=update;let passo=null
  attack=function(){const t=p.nextAtk,v=a();if(p.nextAtk>t){c.golpes++;if(p.step)c.andando++}return v};damagePlayer=function(n,o){if(p.step)c.levou++;return d(n,o)}
  update=function(dt){up(dt);if(p.step&&p.step!==passo){passo=p.step;c.passos++}if(p.step&&!p.step.salto&&/^attack/.test(p.action||'')&&worldTime<p.actionEnd)c.deslizou++}
  // 1. Vai e volta sem apertar ataque (pelo menos 6,5 s; numa máquina lenta, até ver o monstro acertar): só bate parado.
  for(let i=0;i<60&&!(i>=26&&c.levou>=1);i++){keys.d=i%8<4;keys.a=!keys.d;await espera(250)}
  const livre={...c};
  // 2. Com o ataque apertado ele para, bate e volta a andar.
  Object.assign(c,{golpes:0,passos:0});keys[' ']=true;for(let i=0;i<48&&!(i>=16&&c.golpes>=2&&c.passos>=2);i++){keys.d=i%8<4;keys.a=!keys.d;await espera(250)}keys[' ']=false;const tecla={...c};
  // 3. Habilidade pedida no meio do passo: o passo acaba, ela sai com o herói parado e ele fica um instante no lugar.
  // Cercado pelos vizinhos (box), ele não teria para onde andar: os outros voltam para casa antes.
  for(const o of monsters)if(o!==m&&!o.dead&&!o.passive&&tileDistance(o,p)<=4)place(o,o.home.gx,o.home.gy)
  // Pedido fora de alcance vence sozinho: no passo seguinte ele pede de novo.
  p.cd.q=0;let meio=false,saiu=null;for(let i=0;i<160&&!saiu;i++){keys.d=i%40<20;keys.a=!keys.d;if(p.step&&!golpePedido&&p.step.elapsed<p.step.duration*.5){meio=true;skill('q')}if(p.cd.q>worldTime)saiu={parado:!p.step,firme:p.firme-worldTime};await espera(16)}
  keys.d=keys.a=false;attack=a;damagePlayer=d;update=up;clearInterval(cura);m.cfg=base
  return {livre,tecla,meio,saiu}
 })
 assert.equal(r.livre.andando+r.tecla.andando,0,'bateu andando '+JSON.stringify(r));assert(r.livre.deslizou+r.tecla.deslizou<=1,'andou com a pose do golpe '+JSON.stringify(r))
 assert(r.livre.levou>=1,'monstro acertou andando '+r.livre.levou);assert(r.tecla.golpes>=2&&r.tecla.passos>=2,'para, bate e anda '+JSON.stringify(r.tecla))
 assert(r.meio&&r.saiu?.parado&&r.saiu.firme>.1,'habilidade no meio do passo '+JSON.stringify(r))
 }finally{await sql(`update ${P}olimpo_spawns set maxhp=maxhp/1000,hp=null`)}
})
caso('atirador não foge do corpo a corpo: fica, bate e cerca',async()=>{
 // O herói do teste é fraco para Nerethis: os golpes são contados, mas não tiram vida.
 await p.evaluate(()=>{globalThis.__golpes=[];globalThis.__dano=damagePlayer;damagePlayer=(v,o)=>{__golpes.push(o?.uid)};if(Frontier.huntAt(p).id)Frontier.go(-1)});await zona(0);await p.waitForTimeout(400);await p.evaluate(()=>{place(p,32,24);Frontier.go(4)});await zona(4);await p.waitForTimeout(1500)
 const [quem,x,y]=await p.evaluate(()=>{const m=monsters.filter(m=>!m.passive&&!m.dead&&Tatica.MANTEM[m.id]).sort((a,b)=>tileDistance(a,p)-tileDistance(b,p))[0];return [m.uid,m.gx,m.gy]})
 await j.por(p,x+2,y);await p.waitForTimeout(600)
 const r=await p.evaluate(async quem=>{
  const m=monsters.find(m=>m.uid===quem),vida=setInterval(()=>{m.hp=m.maxhp},40)
  const espera=t=>new Promise(ok=>setTimeout(ok,t));let fugiu=0,colado=0,n=0;__golpes=[]
  let am=[m.gx,m.gy]
  // o herói fica atrás dele por 6 s; numa máquina lenta, até 14 s
  for(const t0=performance.now();performance.now()-t0<14000&&!(performance.now()-t0>6000&&__golpes.includes(quem));){await espera(40);n++
   if(m.gx!==am[0]||m.gy!==am[1]){if(tileDistance(m,p)>Math.max(Math.abs(am[0]-p.gx),Math.abs(am[1]-p.gy)))fugiu++;am=[m.gx,m.gy]}
   if(tileDistance(m,p)>1){if(!p.step){walkGoal={gx:m.gx,gy:m.gy};path=pathfind(p,m,1,true)}}else colado++}
  clearInterval(vida);damagePlayer=__dano;path=[];walkGoal=null;return {quem:m.cfg.name,fugiu,levou:__golpes.filter(u=>u===quem).length,colado:colado/n}},quem)
 await p.evaluate(()=>Frontier.go(14));await zona(14);await p.waitForTimeout(500)
 assert.equal(r.fugiu,0,JSON.stringify(r));assert(r.levou>=1,'não bateu '+JSON.stringify(r));assert(r.colado>.7,'não deu para encostar '+JSON.stringify(r))
})
caso('bicho a mais de 35 casas de onde nasceu perde vida na tela e no servidor, morre e o abate conta',async()=>{
 if(await p.evaluate(()=>Frontier.huntAt(p)?.id!==14)){await p.evaluate(()=>{place(p,32,24);Frontier.go(14)});await zona(14);await p.waitForTimeout(500)}
 const i=await sozinho('w_rat_gigante'),vida=await p.evaluate(()=>setInterval(()=>{p.hp=p.maxhp},40))
 try{
  await levar(i,38);const antes=await spawn(i),k=(await tela()).kills
  await p.evaluate(i=>pick(monsters.find(m=>m.index===i),true),i)
  for(const fim=Date.now()+8000;(await spawn(i)).vida===antes.vida&&Date.now()<fim;)await p.waitForTimeout(200)
  await p.evaluate(()=>{target=null;auto=false});await p.waitForTimeout(900)
  const s=await spawn(i),b=await bicho(p,i);assert(b.gx-b.hx>=35,'saiu de longe '+JSON.stringify(b))
  assert(s.vida<antes.vida,'o servidor não contou o golpe '+JSON.stringify([antes,s,b]));assert(Math.abs(b.vida-s.vida*b.max/b.un)<=1,'vida na tela '+JSON.stringify([s,b]))
  await sql(`update ${P}olimpo_spawns set hp=1 where i=$1`,[await linha(i)]);await p.evaluate(i=>pick(monsters.find(m=>m.index===i),true),i)
  await ate(([i,k])=>monsters.find(m=>m.index===i).dead&&p.kills===k+1,[i,k]);const f=await spawn(i);assert(f.morto&&f.ger===antes.ger+1,JSON.stringify(f));await igual()
 }finally{await p.evaluate(v=>{clearInterval(v);target=null;auto=false},vida);await soltar()}
})
caso('bicho voltando para casa não é imune: dá para mirar, leva dano e vira para lutar; vendo o herói, também volta a lutar',async()=>{
 // Harpia de Altheon. O herói do teste é fraco para ela: os golpes que ele leva são contados, mas não tiram vida.
 await p.evaluate(()=>{globalThis.__golpes=[];globalThis.__dano=damagePlayer;damagePlayer=(v,o)=>{__golpes.push(o?.index)};globalThis.__visao=Tatica.visao;if(Frontier.huntAt(p).id)Frontier.go(-1)});await zona(0);await p.waitForTimeout(400)
 await p.evaluate(()=>{place(p,32,24);Frontier.go(2)});await zona(2);await p.waitForTimeout(1200);const i=await sozinho('w_harpy');await p.waitForTimeout(500)
 // a 24 casas do nascimento o herói some da vista (12 casas adiante): ele larga a perseguição e volta
 const some=async()=>{await levar(i,24);const {gx,hy}=await bicho(p,i);await j.por(p,gx+13,hy);await ate(i=>monsters.find(m=>m.index===i).returning,i)}
 try{
  // 1. Sem enxergar o herói (visão zerada só aqui), ele segue para casa; o golpe conta no servidor e faz ele virar.
  await p.evaluate(()=>{Tatica.visao=()=>0});await some();const antes=await spawn(i),b=await bicho(p,i);await j.por(p,b.gx-6,b.hy)
  await p.evaluate(i=>{const m=monsters.find(m=>m.index===i);globalThis.__voltava=m.returning;__golpes=[];pick(m,true)},i);const c=await bicho(p,i);assert(c.alvo,'não deu para mirar '+JSON.stringify(c))
  await ate(i=>{const m=monsters.find(m=>m.index===i);return !m.returning&&m.aggro&&__golpes.includes(i)},i);const s=await spawn(i)
  assert(await p.evaluate(()=>__voltava),'já não estava voltando');assert(s.vida<antes.vida,'não levou dano '+JSON.stringify([antes,s]))
  // 2. Com a visão de sempre e o herói parado no caminho, sem bater: vira uma vez só, sem ficar indo e voltando.
  await p.evaluate(()=>{Tatica.visao=__visao;target=null;auto=false});await some();const d=await bicho(p,i);await j.por(p,d.gx-7,d.hy)
  const r=await p.evaluate(async i=>{const m=monsters.find(m=>m.index===i);let trocas=0,ant=m.returning;__golpes=[];for(const t0=worldTime;worldTime-t0<4;){await new Promise(ok=>setTimeout(ok,16));if(m.returning!==ant){trocas++;ant=m.returning}}return {trocas,voltando:!!m.returning,d:tileDistance(m,p),bateu:__golpes.length}},i)
  assert(!r.voltando&&r.trocas<=1&&r.d<=2,'não voltou a lutar '+JSON.stringify(r))
 }finally{await p.evaluate(()=>{Tatica.visao=__visao;damagePlayer=__dano;target=null;auto=false});await soltar();await p.evaluate(()=>Frontier.go(14));await zona(14);await p.waitForTimeout(500)}
})
caso('tecla sem nome (preenchimento de senha do navegador) não quebra nada',async()=>{
 const n=j.erros.length;await p.evaluate(()=>{for(const alvo of [document.body,document.querySelector('#rp-email')||document.body])for(const t of ['keydown','keyup'])alvo.dispatchEvent(new Event(t,{bubbles:true,cancelable:true}))})
 await p.waitForTimeout(200);assert.deepEqual(j.erros.splice(n).map(e=>e.split('\n')[0]),[])
})
caso('poção conta no servidor',async()=>{
 const antes=(await tela()).pots;await p.evaluate(()=>{p.hp=10;potion()});await p.waitForTimeout(300);assert.equal((await tela()).pots,antes-1);await igual()
})
caso('morre e renasce na cidade',async()=>{
 await p.evaluate(()=>{p.hp=1;p.guard=0;const m=monsters.find(m=>!m.passive&&!Frontier.sheltered(m));place(p,m.gx,m.gy+1);damagePlayer(500,m)});await ate(()=>p.dead)
 await p.click('#respawn');await zona(0);await ate(()=>!p.dead);await p.waitForTimeout(700)
 const a=(await sql(`select y from ${P}players`))[0];assert(a.y<1536,'servidor ainda fora da cidade')
})
caso('sala de chefe: vence e recebe uma vez',async()=>{
 await sql(`update ${P}cat_config set valor=valor||'{"sempre":true}' where chave='salas'`)
 await mudar({level:140,bag:[]});const k=(await tela()).kills
 await p.evaluate(()=>Salas.open('w_gryphon'));await p.waitForSelector('#sl-solo:enabled');await p.click('#sl-solo');await ate(()=>Salas.active())
 // Grifo Real nível 50: 37 240 × vidaX (sala para 5 jogadores, salas.json) no jogo e no servidor. O teste encurta a luta deixando só o fim dela.
 assert.equal(await p.evaluate(()=>Salas.boss().maxhp),VIDA_SALA);
 // A força vem toda de salas.json → forca (25/12/2026): golpe, habilidade, espera e o mínimo que ele tira da vida.
 const S=require('../../salas.json'),F=S.forca,fino=F.ajuste.w_gryphon||1
 assert.deepEqual(await p.evaluate(()=>{const c=Salas.boss().cfg;return [c.dmg,c.magiaX,c.espera,c.piso]}),await p.evaluate(([x,m,e,s])=>[Math.round(Ecos.balance({...MOB_TYPES.w_gryphon}).dmg*x),m,e,s],[S.danoX*F.golpe*fino,F.magia,F.espera,F.piso*fino]))
 // Sozinho no nível 140 dói mais do que no 200; o golpe comum tira pelo menos o piso, sem matar de uma vez, sempre em número inteiro.
 {const [peso,tirou,cheia]=await p.evaluate(()=>{const m=Salas.boss(),v=p.hp=p.maxhp;p.immune=0;const e=rupteryaRPG.stats;damagePlayer(m.cfg.dmg,m);const d=v-p.hp;p.hp=v;return [Salas.peso(),d,p.maxhp]})
  assert(Math.abs(peso-(1+60*F.solo.porNivel/100))<1e-9,'peso '+peso);assert(Number.isInteger(tirou)&&(tirou===0||tirou>=Math.floor(cheia*F.piso*fino/100*peso*.5)),'tirou '+tirou+' de '+cheia)}
 await p.evaluate(()=>{Object.assign(Salas.boss().cfg,{dmg:30,piso:0})}) // daqui em diante só importa vencer: o herói do teste está sem peça
 assert.equal((await sql(`select health from ${P}boss_rooms`))[0].health,VIDA_SALA);await sql(`update ${P}boss_rooms set health=60`)
 await p.waitForTimeout(400);await p.evaluate(()=>{const m=Salas.boss();pick(m,true);globalThis.__luta=setInterval(()=>{const q=p;q.hp=q.maxhp;if(Salas.active()&&!m.dead){pick(m,true);for(const t of 'qrf')skill(t);attack()}},400)})
 await ate(()=>p.kills>0&&!Salas.active(),null,45000).catch(async e=>{throw Error(e.message+' '+JSON.stringify(await p.evaluate(()=>{const m=Salas.boss();return {vida:m?.hp,morto:m?.dead,dist:m?tileDistance(p,m):null,mana:Math.round(p.mp),abates:p.kills,sala:Salas.active()}}))+' '+JSON.stringify(await sql(`select health from ${P}boss_rooms`)))})
 await p.evaluate(()=>clearInterval(globalThis.__luta));await p.waitForTimeout(500);assert.equal((await tela()).kills,k+1);await igual()
 assert.equal((await sql(`select count(*)::int n from ${P}boss_wins where pago`))[0].n,1)
})
caso('menu Dev: chefe liberado entra direto, fora do horário e sem as 24 horas; luta de teste não paga',async()=>{
 await sql(`update ${P}cat_config set valor=valor||'{"sempre":false,"horarios":[]}' where chave='salas'`)
 try{
  // Sem ser a conta do dono, o servidor recusa. Depois a conta do teste passa a ser do dono nos dois lados.
  await p.evaluate(()=>{RPDev.itens=()=>true;return Salas.direto('w_gryphon')});assert(!await p.evaluate(()=>Salas.active()),'conta comum entrou');await p.evaluate(()=>document.getElementById('sl-room').close())
  await sql(`create or replace function ${P}conta_dev(conta uuid) returns boolean language sql stable set search_path to '' as $$select true$$`)
  const k=(await tela()).kills,vitorias=(await sql(`select count(*)::int n from ${P}boss_wins`))[0].n
  await p.evaluate(()=>Salas.direto('w_gryphon'));await ate(()=>Salas.active());assert.equal((await sql(`select teste from ${P}boss_rooms`))[0].teste,true);await p.evaluate(()=>{Object.assign(Salas.boss().cfg,{dmg:30,piso:0})})
  await sql(`update ${P}boss_rooms set health=60`);await p.waitForTimeout(400);await p.evaluate(()=>{globalThis.__luta=setInterval(()=>{const m=Salas.boss();p.hp=p.maxhp;if(Salas.active()&&!m.dead){pick(m,true);for(const t of 'qrf')skill(t);attack()}},400)})
  await ate(()=>Salas.boss()?.dead,null,45000);await ate(()=>!Salas.active(),null,15000);await p.evaluate(()=>clearInterval(globalThis.__luta));await p.waitForTimeout(500)
  assert.equal((await tela()).kills,k,'não conta abate');assert.equal((await sql(`select count(*)::int n from ${P}boss_wins`))[0].n,vitorias);await igual()
  // De um chefe para o outro, sem sair pela porta.
  await p.evaluate(()=>Salas.direto('w_dragon'));await ate(()=>Salas.active()&&Salas.boss().id==='w_dragon');await p.evaluate(()=>Salas.direto('w_demon'));await ate(()=>Salas.active()&&Salas.boss().id==='w_demon')
 }finally{await p.evaluate(()=>{clearInterval(globalThis.__luta);Salas.liberar(false);Salas.exit()});await ate(()=>!Salas.active()&&!Frontier.huntAt(p)?.room);await sql(`update ${P}cat_config set valor=valor||$1::jsonb where chave='salas'`,[JSON.stringify({sempre:true,horarios:require('../../salas.json').horarios})])}
})
caso('Eco: o servidor cria, o jogo mostra, a vitória paga',async()=>{
 await mudar({level:200,bag:[],ecos:{on:true}});await p.evaluate(()=>Frontier.go(19));await zona(19);await p.waitForTimeout(700)
 await sql(`update ${P}combate set estado=estado||jsonb_build_object('eco',jsonb_build_object('id','teste','tipo','w_gryphon','nivel',200,'hp',900,'max',8787,'area',19,'ate',extract(epoch from now())+600))`)
 // sai do ponto protegido da chegada
 await p.evaluate(()=>{const z=Frontier.huntAt(p),m=monsters.find(m=>!m.passive&&!Frontier.sheltered(m));place(p,m.gx,m.gy+1)})
 await ate(()=>!!Ecos.live());assert.equal(await p.evaluate(()=>Ecos.live().maxhp),8787);const k=(await tela()).kills
 await p.evaluate(()=>{globalThis.__luta=setInterval(()=>{const q=p,m=Ecos.live();q.hp=q.maxhp;if(m&&!m.dead){pick(m,true);for(const t of 'qrf')skill(t);attack()}},300)})
 await ate(()=>!Ecos.live(),null,40000);await p.evaluate(()=>clearInterval(globalThis.__luta));await p.waitForTimeout(500)
 const t=await tela();assert(t.kills>k);assert(t.bag.some(i=>i.startsWith('eco-gryphon-')),'mochila '+t.bag);await igual()
})
let v
caso('nome de outro jogador é recusado na tela, com a chance de escolher outro',async()=>{
 v=await j.aba(1);await v.evaluate(()=>0);const entrando=j.entrar(v,'clerig','AUR0RA')
 await v.waitForFunction(()=>/já é de outro jogador/.test(document.querySelector('#rp-online-msg')?.textContent||''),null,{polling:100})
 assert.equal(await v.inputValue('#rp-name-input'),'AUR0RA');if(process.env.FOTO)await v.screenshot({path:process.env.FOTO})
 await v.fill('#rp-name-input','Lumen');await v.press('#rp-name-input','Enter');await entrando
 await v.waitForFunction(()=>RPWorld.live(),null,{polling:100});assert.equal(await v.evaluate(()=>p.nick),'Lumen')
})
caso('o outro jogador anda sem travar na tela',async()=>{
 j.rede.atraso=80
 await p.evaluate(()=>{clearInterval(globalThis.__luta);if(Frontier.huntAt(p).id)Frontier.go(-1)});await zona(0);await p.waitForTimeout(500)
 await p.evaluate(()=>place(p,24,24));await v.evaluate(()=>place(p,32,26));await v.waitForTimeout(2500)
 await v.evaluate(()=>{globalThis.__g=[];globalThis.__r=true;const f=()=>{if(!__r)return;const o=RPWorld.peerActors()[0]?.v;if(o)__g.push([performance.now(),o.rx,o.ry]);requestAnimationFrame(f)};f()})
 await p.evaluate(()=>{const rota=[[40,24],[40,30],[26,30],[26,24]];let i=0;globalThis.__w=setInterval(()=>{if(!p.step&&!path.length){const [x,y]=rota[i++%4];walkGoal=center(x,y);path=pathfind(p,walkGoal,0,true)}},60)})
 await v.waitForTimeout(7000);const g=await v.evaluate(()=>{__r=false;return __g});await p.evaluate(()=>{clearInterval(__w);path=[];walkGoal=null});j.rede.atraso=0
 // Descarta o começo, quando o jogador ainda está parado.
 const q=g.slice(g.findIndex((o,i)=>i&&Math.hypot(o[1]-g[0][1],o[2]-g[0][2])>40));let parado=0,salto=0
 for(let i=1;i<q.length;i++){const d=Math.hypot(q[i][1]-q[i-1][1],q[i][2]-q[i-1][2]),dt=(q[i][0]-q[i-1][0])/1000;if(d/dt<15)parado++;if(d>20)salto++}
 assert(q.length>50,'poucos quadros '+q.length);assert(parado/q.length<.12,'parado em '+(100*parado/q.length).toFixed(0)+'% dos quadros');assert(salto<=1,salto+' saltos')
})
caso('em party, quem não puxou o bicho também vê: lugar, vida e morte certos longe de onde ele nasceu',async()=>{
 const junto=async(pg,fn,arg,ms=15000)=>{for(const fim=Date.now()+ms;Date.now()<fim;){if(await pg.evaluate(fn,arg))return;await pg.waitForTimeout(150)}throw Error('esperou demais: '+fn+' '+JSON.stringify(arg))}
 await p.evaluate(()=>{clearInterval(globalThis.__luta);if(Frontier.huntAt(p).id)Frontier.go(-1)});await zona(0);await p.waitForTimeout(500);const sai=await emParty()
 await p.evaluate(()=>{place(p,32,24);Frontier.go(14)});await v.evaluate(()=>{place(p,33,24);Frontier.go(14)});await zona(14);await junto(v,()=>Frontier.huntAt(p)?.id===14);await p.waitForTimeout(800)
 const i=await sozinho('w_rat_gigante'),vidas=[];for(const pg of [p,v])vidas.push(await pg.evaluate(()=>setInterval(()=>{p.hp=p.maxhp},40)))
 try{
  const {hx,hy}=await bicho(p,i);await j.por(v,hx+43,hy,1);await levar(i,38)
  await junto(v,([i,x])=>Math.abs(monsters.find(m=>m.index===i).gx-x)<=2,[i,hx+38])
  await sql(`update ${P}olimpo_spawns set hp=maxhp/2 where i=$1`,[await linha(i)]);const s=await spawn(i),certa=([i,v])=>{const m=monsters.find(m=>m.index===i);return Math.abs(m.hp-v*m.maxhp/m.cfg.units)<=1}
  await junto(v,certa,[i,s.vida]);await junto(p,certa,[i,s.vida])
  await sql(`update ${P}olimpo_spawns set hp=1 where i=$1`,[await linha(i)]);await p.evaluate(i=>pick(monsters.find(m=>m.index===i),true),i)
  await junto(p,i=>monsters.find(m=>m.index===i).dead,i);await junto(v,i=>monsters.find(m=>m.index===i).dead,i,3000)
 }finally{for(const [n,pg] of [p,v].entries())await pg.evaluate(n=>{clearInterval(n);target=null;auto=false},vidas[n]);await soltar();await sai();for(const pg of [p,v])await pg.evaluate(()=>Frontier.go(-1));await p.waitForTimeout(600)}
})
caso('dois jogadores em party: os dois se veem e recebem o mesmo abate',async()=>{
 await p.evaluate(()=>{clearInterval(globalThis.__luta);if(Frontier.huntAt(p).id)Frontier.go(-1)});await zona(0);await p.waitForTimeout(500)
 await p.evaluate(()=>place(p,32,24));await v.evaluate(()=>place(p,33,24))
 const junto=async(pg,fn,ms=25000)=>{for(const fim=Date.now()+ms;Date.now()<fim;){if(await pg.evaluate(fn))return;await pg.waitForTimeout(150)}throw Error('esperou demais: '+fn)}
 await junto(v,()=>Frontier.town(p)&&!RPWorld.party());await junto(p,()=>!RPWorld.party())
 await junto(p,()=>RPWorld.status().players===2);await junto(v,()=>RPWorld.status().players===2)
 // Convite e aceite pela interface, no meio da consulta automática do grupo.
 j.rede.atraso=150;await p.evaluate(()=>{document.querySelector('#rp-online-btn').click();document.querySelector('#rp-peers button').click();document.querySelector('#rp-party-send').click()})
 await junto(v,()=>!!document.querySelector('#rp-party-invite button'));await v.evaluate(()=>document.querySelector('#rp-party-invite button').click());await junto(v,()=>!!RPWorld.party());j.rede.atraso=0
 await p.evaluate(()=>document.querySelector('#rp-online-close').click());await v.evaluate(()=>document.querySelector('#rp-online-close').click())
 await junto(p,()=>RPWorld.party());const antes=await v.evaluate(()=>p.kills)
 // Os dois viajam: a party cai na mesma cópia do mapa e continua se vendo.
 await p.evaluate(()=>Frontier.go(14));await v.evaluate(()=>Frontier.go(14));await zona(14);await junto(v,()=>Frontier.huntAt(p)?.id===14);await junto(p,()=>RPWorld.status().players===2);await junto(v,()=>RPWorld.status().players===2)
 assert.equal(new Set((await sql(`select copia from ${P}players where user_id=any($1)`,[[j.contas[0].id,j.contas[1].id]])).map(o=>o.copia)).size,1,'a party em cópias diferentes')
 await v.evaluate(()=>{globalThis.__segue=setInterval(()=>{p.hp=p.maxhp},200)});await p.evaluate(()=>RHUNT.ligar())
 // a Clériga caça junto: quem não ataca há mais de 20 s não divide nem recebe (hunts-party.sql)
 await v.evaluate(()=>RHUNT.ligar())
 const dividido=()=>j.trafego.flatMap(t=>t.json?.premios||[]).filter(x=>x.juntos===2)
 for(let i=0;i<120&&dividido().length<2;i++){const o=await p.evaluate(()=>({x:p.gx,y:p.gy}));await v.evaluate(o=>{if(Math.hypot(p.gx-o.x,p.gy-o.y)>4)place(p,o.x,o.y)},o);await p.waitForTimeout(400)}
 await p.evaluate(()=>RHUNT.desligar());await v.evaluate(()=>RHUNT.desligar());await p.waitForTimeout(900)
 assert(await v.evaluate(()=>p.kills)>antes,'a aliada não recebeu');const c=await j.personagem(1,'clerig');assert.equal(c.kills,await v.evaluate(()=>p.kills));assert.equal(c.xp,await v.evaluate(()=>p.xp))
 assert(dividido().length>=2)
})
caso('party: painel, amigo no mapa mesmo longe e auto farm que segue o líder',async()=>{
 // O respawn agora leva cerca de 1 minuto (como no Tibia): os casos anteriores mataram os monstros por perto. Revive todos.
 await j.banco.sql("update rp_pixel_private.olimpo_spawns set wakes=null,hp=null where wakes>now()");await p.waitForTimeout(1500)
 const junto=async(pg,fn,ms=20000,arg)=>{for(const fim=Date.now()+ms;Date.now()<fim;){if(await pg.evaluate(fn,arg))return;await pg.waitForTimeout(200)}throw Error('esperou demais: '+fn)}
 await v.evaluate(()=>clearInterval(globalThis.__segue))
 // Painel: a aliada vê o líder com retrato, vida e mana.
 await junto(v,()=>!!document.querySelector('#rp-grupo .gp .lider'))
 // Clique duplo no aliado: abre a ficha dele (equipamento, guilda) com "Remover da party".
 // O aliado fica a 3 SQMs do líder, no meio da tela, longe dos painéis.
 const onde=await p.evaluate(()=>({gx:p.gx,gy:p.gy}));const q=await v.evaluate(o=>{const q=nearestFree(p,{gx:o.gx+3,gy:o.gy,x:(o.gx+3)*32+16,y:o.gy*32+16});place(p,q.gx,q.gy);updateCamera(0,true);return {x:p.x,y:p.y}},onde);
 // o servidor também precisa saber do salto (senão devolve a aliada ao lugar antigo pela checagem de velocidade)
 await sql(`update ${P}players set x=$2,y=$3,updated_at=now() where user_id=$1`,[j.contas[1].id,q.x,q.y]);await p.waitForTimeout(1500)
 let abriu=false
 for(let n=0;n<4&&!abriu;n++){
  const alvo=await p.evaluate(()=>{const o=RPWorld.peerActors()[0]?.v;if(!o)return null;const r=cv.getBoundingClientRect();return {x:r.left+(o.rx-camera.drawX)/viewport.width*r.width,y:r.top+(o.ry-20-camera.drawY)/viewport.height*r.height}})
  if(alvo){await p.mouse.dblclick(alvo.x,alvo.y);await p.waitForTimeout(500);await p.waitForSelector('#gd-inspecao[open] .gd-acoes',{timeout:4000}).catch(()=>{});abriu=await p.evaluate(()=>/Remover da party/.test(document.querySelector('#gd-inspecao[open]')?.textContent||''))}
  else await p.waitForTimeout(600)
 }
 if(!abriu)console.log('DBG',await p.evaluate(()=>[document.querySelector('#gd-inspecao')?.open,document.querySelector('#gd-inspecao')?.textContent?.slice(0,200),!!window.RPGuilda,document.querySelector('#rp-peer-menu')?.hidden]),JSON.stringify(j.trafego.filter(x=>x.fn==='rp_guilda').slice(-3)).slice(0,500))
 assert(abriu,'a ficha do jogador não abriu no clique duplo')
 await p.evaluate(()=>document.querySelector('#gd-inspecao')?.close());
 // A posição, a vida e a mana chegam pelo status da party, então valem mesmo com o amigo fora da tela.
 const lider=await p.evaluate(()=>({x:p.x,y:p.y}))
 await junto(v,()=>true);const st=j.trafego.map(t=>t.json?.pt||t.fn==='rp_pixel_party'&&t.op==='status'&&t.json).filter(x=>x?.members?.length===2).at(-1)/* vai de carona no pedido do jogo (menos-peso.sql) */
 const m=st?.members.find(x=>x.leader);assert(m,'status sem o líder');assert(Math.abs(m.x-lider.x)<48&&Math.abs(m.y-lider.y)<48,'posição '+JSON.stringify([m.x,m.y,lider]));assert(Number.isFinite(m.vida)&&Number.isFinite(m.mana),'vida e mana')
 assert(j.trafego.some(t=>t.fn==='rp_pixel_party'&&t.op==='status'&&'alvo' in (t.corpo||{})),'o alvo não foi enviado')
 await v.evaluate(()=>toggleMap(true));await junto(v,()=>!!document.querySelector('#atlasView .rp-amigo'))
 await v.evaluate(()=>toggleMap(false))
 // Auto farm da aliada: vai até o líder e ataca o mesmo monstro.
 await v.evaluate(()=>{globalThis.__vida=setInterval(()=>{p.hp=p.maxhp;p.mp=p.maxmp},300)});await p.evaluate(()=>{globalThis.__vida=setInterval(()=>{p.hp=p.maxhp},300)})
 await p.evaluate(()=>RHUNT.ligar());await v.evaluate(()=>RHUNT.ligar())
 let mesmo=0,perto=0,voltas=0;
 for(let i=0;i<60&&mesmo<3;i++){
  const a=await p.evaluate(()=>({alvo:target&&!target.dead?target.index:null,gx:p.gx,gy:p.gy})),b=await v.evaluate(()=>{const l=RPWorld.grupo().find(m=>m.leader),c=l&&{gx:Math.floor(l.x/32),gy:Math.floor(l.y/32)};return {alvo:target&&!target.dead?target.index:null,gx:p.gx,gy:p.gy,colado:!!(c&&target&&!target.dead&&tileDistance(target,c)<=2)}})
  voltas++;if(Math.max(Math.abs(a.gx-b.gx),Math.abs(a.gy-b.gy))<=8)perto++;if(b.alvo!=null&&(a.alvo===b.alvo||b.colado))mesmo++
  await p.waitForTimeout(400)
 }
 await p.evaluate(()=>{RHUNT.desligar();clearInterval(__vida)});await v.evaluate(()=>{RHUNT.desligar();clearInterval(__vida)})
 assert(mesmo>=3,'a aliada não atacou o mesmo monstro do líder ('+mesmo+')');assert(perto>=voltas*.6,'a aliada não acompanhou o líder ('+perto+'/'+voltas+')')
 await v.close()
})
caso('sair e voltar mantém tudo',async()=>{
 // Espera o último sync sair antes de deslogar e, na volta, dá até 3 s para a ficha chegar do servidor.
 await p.waitForTimeout(600);const antes=await tela();await p.evaluate(()=>document.querySelector('#rp-logout').click());await p.waitForSelector('body[data-cover]');await j.entrar(p,'glad')
 let t;for(let k=0;k<20;k++){t=await tela();if(JSON.stringify(t)===JSON.stringify(antes))break;await p.waitForTimeout(150)}
 assert.deepEqual(t,antes)
})
caso('Arqueiro elfo: entra, acerta de longe e o servidor conta o abate',async()=>{
 await p.evaluate(()=>document.querySelector('#rp-logout').click());await p.waitForSelector('body[data-cover]');await j.entrar(p,'arch','Elandor')
 const a=await p.evaluate(()=>({id:p.id,vivo:RPWorld.live(),aberto:RPFull.enabled('arch'),anims:Object.keys(RAW.arch.anims).join(),quadro:RAW.arch.w+'x'+RAW.arch.anims.idle.h,pronto:['idle','walk','attack','alto','salto','hurt','death'].every(k=>imgs.arch[k]?.naturalWidth===RAW.arch.anims[k].n*RAW.arch.w)}))
 assert.deepEqual(a,{id:'arch',vivo:true,aberto:true,anims:'idle,walk,start,stop,stop2,hurt,death,salto,attack,out_attack,alto,out_alto',quadro:'112x96',pronto:true})
 const antes=j.trafego.length
 await p.evaluate(()=>{place(p,32,24);Frontier.go(11)});await zona(11);await p.waitForTimeout(500)
 await p.evaluate(PERTO)
 const longe=await p.evaluate(async()=>{
  // a flecha tem de nascer na ponta do arco (medida na arte, sprites-arch.js) e no quadro em que a corda solta
  const antes=projectile;let tiro=null;projectile=function(alvo,...r){const v=antes.call(this,alvo,...r),s=shots[shots.length-1],b=archArco.attack,z=RAW.arch.scale,lado=p.flip?-1:1;tiro={dx:s.x-p.x-lado*b.x*z,dy:s.y-p.y-b.y*z,atraso:worldTime-p.actionStart-p.actionDur*b.solta,lado:lado===Math.sign(alvo.x-p.x||lado)};return v}
  const m=__perto(null,true);if(!m){projectile=antes;return {erro:'nenhum monstro à vista a 3 casas'}}
  const d=tileDistance(p,m),vida=m.hp;p.nextAtk=0;attack();const acao=p.action;for(let k=0;k<40&&!(m.hp<vida||m.dead);k++)await new Promise(ok=>setTimeout(ok,100));projectile=antes;return {d,acao,feriu:m.hp<vida||m.dead,tiro}})
 assert(longe.d>=3&&longe.acao==='attack'&&longe.feriu,'tiro de longe '+JSON.stringify(longe))
 const t=longe.tiro;assert(t&&Math.abs(t.dx)<1.5&&Math.abs(t.dy)<1.5&&t.atraso>=-.001&&t.atraso<.07&&t.lado,'a flecha sai do arco '+JSON.stringify(t))
 await p.evaluate(()=>RHUNT.ligar());await ate(()=>p.kills>=1,null,60000);await p.evaluate(()=>RHUNT.desligar());await p.waitForTimeout(900);await igual('arch')
 const recusas=j.trafego.slice(antes).flatMap(v=>v.json?.recusas||[]);assert.equal(recusas.length,0,'recusas '+recusas)
 // poses próprias: salva para o céu no F e salto no E (só a pose; o nível é do servidor)
 const pose=await p.evaluate(()=>{const n=p.level;__perto();p.level=30;p.mp=p.maxmp;p.cd.f=p.cd.e=0;skill('f');const f=p.action;skill('e');const e=p.action;p.level=n;return f+' '+e})
 assert.equal(pose,'alto attack')
 // Marca do caçador e Flecha caçadora: a flecha salta para um vizinho quando mata (aqui o golpe é forçado a ser mortal).
 const hab=await p.evaluate(async()=>{const espera=s=>new Promise(ok=>setTimeout(ok,s*1000)),n=p.level;await espera(2.8)// a chuva do F e a marca do E do passo anterior ainda estão no ar
  // O servidor desfaz teleporte, então o elfo anda de verdade (walkGoal, como um clique no chão) até um monstro que tenha um vizinho a 3 casas e à vista dele.
  const vivos=()=>monsters.filter(m=>!m.passive&&!m.dead&&m.cfg.zone===11),par=x=>vivos().some(b=>b!==x&&tileDistance(x,b)<=3&&RPCombat.clear(x,b))
  const chega=async()=>{let a=null
  for(let i=0;i<150;i++){p.hp=p.maxhp
   if(!a||a.dead||!par(a))a=vivos().filter(par).sort((x,y)=>tileDistance(p,x)-tileDistance(p,y))[0]
   if(a&&RPCombat.clear(p,a)&&tileDistance(p,a)<=3){path=[];walkGoal=null;break}
   if(a&&!path.length){let melhor=null
    for(let dx=-5;dx<=5;dx++)for(let dy=-5;dy<=5;dy++){const g=center(a.gx+dx,a.gy+dy),d=Math.max(Math.abs(dx),Math.abs(dy));if(d<2||d>3||!walkable(g.gx,g.gy)||!RPCombat.clear(g,a))continue;const c=tileDistance(g,p);if(!melhor||c<melhor.c)melhor={g,c}}
    if(melhor){walkGoal=melhor.g;path=pathfind(p,walkGoal,0,true)}}
   await espera(.2)}
  return a&&RPCombat.clear(p,a)&&tileDistance(p,a)<=3?a:null}
  const a=await chega();if(!a)return {marca:{},salto:'não chegou perto de dois monstros vizinhos'}
  await espera(.3)
  const feridos=new Set(),dm=damageMob,bd=baseDamage;damageMob=function(m){feridos.add(m);return dm.apply(this,arguments)};baseDamage=()=>99999
  pick(a,false);p.hp=p.maxhp;p.mp=p.maxmp;p.cd.q=0;const usou=skill('q');await espera(1.2);baseDamage=bd
  const salto={usou,primeiro:feridos.has(a),outros:[...feridos].filter(u=>u!==a).length};feridos.clear()
  // Marca do caçador: fere o alvo, marca o vizinho e, com a marca, o tiro básico sai em dobro (alvo e marcado)
  await espera(.8);p.marca=null;const alvo=await chega()
  if(!alvo){damageMob=dm;return {marca:'sem alvo com vizinho à vista',salto}}
  pick(alvo,false);p.hp=p.maxhp;p.level=30;p.mp=p.maxmp;p.cd.e=0;skill('e');p.level=n;await espera(.9);damageMob=dm
  const marcado=p.marca?.m,feriu=feridos.has(alvo),pj=projectile;let tiros=[];projectile=function(m){tiros.push(m);return pj.apply(this,arguments)}
  p.nextAtk=0;pick(alvo,false);attack();await espera(.8);projectile=pj
  return {marca:{feriu,marcou:!!marcado&&marcado!==alvo,dobro:tiros.includes(alvo)&&tiros.includes(marcado),n:tiros.length},salto}})
 assert(hab.marca.feriu&&hab.marca.marcou&&hab.marca.dobro,'marca do caçador '+JSON.stringify(hab))
 assert(hab.salto.outros>=1,'flecha caçadora '+JSON.stringify(hab))
})
caso('hunts iniciais e elementos: ratazanas sem elite no Esgoto, slime imune a veneno, morto-vivo imune e refletindo sombrio',async()=>{
 // segue como Arqueiro, logo depois do caso anterior
 const el=await p.evaluate(()=>{const d=rupteryaRPG.calculateDamage,t=rupteryaRPG.monsterTypes;return {
  veneno:d({poison:500},t.w_slime).total,gelo:d({ice:500},t.w_slime_azul).total,fogo:d({fire:100},t.w_slime).total/d({magic:100},t.w_slime).total,
  sombrio:d({dark:500},t.w_skeleton).total,sagrado:d({holy:100},t.w_skeleton).total/d({magic:100},t.w_skeleton).total,reflete:t.w_skeleton.reflete?.dark,
  classes:rupteryaRPG.classBase.pyro[2]+' '+rupteryaRPG.classBase.clerig[2]}})
 assert.equal(el.veneno,0);assert.equal(el.gelo,0);assert.equal(el.sombrio,0);assert.equal(el.reflete,300);assert.equal(el.classes,'fire holy')
 assert(Math.abs(el.fogo-1.3)<.02&&Math.abs(el.sagrado-1.5)<.02,'fraquezas '+JSON.stringify(el))
 await p.waitForTimeout(1500)// o caso anterior força E e F acima do nível: a recusa desses dois ainda chega aqui
 const antes=j.trafego.length
 // o Arqueiro de nível baixo pode morrer no Bosque no fim do caso anterior: renasce antes de viajar
 if(await p.evaluate(()=>p.dead)){await ate(()=>!document.getElementById('respawn').closest('[hidden]')&&document.getElementById('respawn').offsetParent!==null);await p.click('#respawn');await ate(()=>!p.dead);await p.waitForTimeout(600)}
 await p.evaluate(()=>Frontier.go(14));await zona(14);await p.waitForTimeout(600)
 const h=await p.evaluate(()=>{const z=Frontier.huntAt(p),ms=monsters.filter(m=>m.cfg.zone===z.id);return {nome:z.name,nivel:z.level,tipos:[...new Set(ms.map(m=>m.id))].sort().join(),n:ms.length,elites:ms.filter(m=>m.cfg.elite&&m.id.startsWith('w_rat')).length,volta:z.links.some(l=>l[2]==='inicial')}})
 assert.deepEqual(h,{nome:'Galerias do Esgoto',nivel:'5–20',tipos:'w_rat_gigante,w_slime,w_slime_azul',n:36,elites:0,volta:false})
 // reflexo: a ratazana passa a devolver 300% do dano de perfuração; o tiro tira vida de quem atirou
 await p.evaluate(PERTO)
 const r=await p.evaluate(async()=>{const t=rupteryaRPG.monsterTypes.w_rat_gigante;t.reflete={pierce:300};p.hp=p.maxhp;
  const m=__perto('w_rat_gigante');p.immune=0;damageMob(m,baseDamage());const perdeu=p.maxhp-p.hp;delete t.reflete;p.hp=p.maxhp;damageMob(m,baseDamage());return {perdeu,semReflexo:p.maxhp-p.hp}})
 assert(r.perdeu>0&&r.semReflexo===0,'reflexo '+JSON.stringify(r))
 const k0=await p.evaluate(()=>p.kills);// O Arqueiro de nível 1 às vezes morria para os slimes antes do primeiro abate: aqui ele não apanha.
 await p.evaluate(()=>{p.hp=p.maxhp;window.__apanha=damagePlayer;damagePlayer=()=>{};RHUNT.ligar()});await ate(n=>p.kills>n,k0,60000);await p.evaluate(()=>{RHUNT.desligar();damagePlayer=__apanha});await p.waitForTimeout(900);await igual('arch')
 const recusas=j.trafego.slice(antes).flatMap(v=>v.json?.recusas||[]);assert.equal(recusas.length,0,'recusas '+recusas)
})
caso('excluir personagem no Lobby: herói em uso volta ao nível 1 com o kit inicial e entra de novo; o ouro é da conta e fica',async()=>{
 if(!await p.evaluate(()=>RPWorld.live()))await j.entrar(p,'glad')
 const h=await p.evaluate(()=>p.id),conta=(await sql(`select user_id from ${P}world_accounts where active=$1 order by saved_at desc nulls last limit 1`,[h]))[0].user_id
 await sql(`update ${P}players set last_hit='-infinity',last_hurt='-infinity'`)
 await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2],(data->'characters'->$2)||'{"level":40,"xp":10,"gold":5000,"kills":321,"pots":40}'),rev=rev+1 where user_id=$1`,[conta,h])
 await ate(()=>p.level===40);await p.evaluate(()=>window.rpShowCharacters())
 const aceitar=d=>d.accept();p.on('dialog',aceitar)
 try{
  await p.evaluate(()=>{const i=classes.findIndex(c=>c.id===p.id);document.querySelector('.rp-roster').children[i].click()})
  await ate(()=>!document.getElementById('rp-lobby-excluir').hidden);await p.click('#rp-lobby-excluir')
  await ate(()=>p.level===1&&RPWorld.live()&&document.getElementById('rp-lobby-excluir').hidden)
 }finally{p.off('dialog',aceitar)}
 const c=(await sql(`select data->'characters'->$2 c from ${P}world_accounts where user_id=$1`,[conta,h]))[0].c,inicio=(await sql(`select inicio from ${P}cat_herois where id=$1`,[h]))[0].inicio
 assert.deepEqual([c.level,c.xp,c.gold,c.kills,c.pots,c.bag],[1,0,5000,0,5,inicio])
 const a=await tela();assert.deepEqual([a.level,a.gold,a.kills,a.bag],[1,5000,0,inicio])
 await p.evaluate(()=>document.getElementById('rp-lobby-back').click())
})
caso('morrer e fechar o jogo não escapa da perda de XP',async()=>{
 if(!await p.evaluate(()=>RPWorld.live()))await j.entrar(p,'glad')
 const h=await p.evaluate(()=>p.id),conta=(await sql(`select user_id from ${P}world_accounts where active=$1 order by saved_at desc nulls last limit 1`,[h]))[0].user_id
 const xp=async()=>Number((await sql(`select data->'characters'->$2->>'xp' x from ${P}world_accounts where user_id=$1`,[conta,h]))[0].x)
 await sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2],(data->'characters'->$2)||'{"level":20,"xp":5000}'),rev=rev+1 where user_id=$1`,[conta,h])
 await ate(()=>p.level===20&&p.xp===5000)
 await p.evaluate(()=>{place(p,32,24);Frontier.go(14)});await zona(14);await p.waitForTimeout(600)
 await p.evaluate(()=>{p.hp=1;p.guard=0;p.immune=0;const m=monsters.find(m=>!m.passive&&!Frontier.sheltered(m));place(p,m.gx,m.gy+1);damagePlayer(500,m)});await ate(()=>p.dead)
 // sem clicar em Renascer: o servidor cobra assim que o jogo avisa a morte (10% do nível 20 = 1 720)
 for(const fim=Date.now()+5000;await xp()!==3280&&Date.now()<fim;)await p.waitForTimeout(150)
 assert.equal(await xp(),3280,'cobrou sem clicar em Renascer');await ate(()=>p.xp===3280)
 // fecha o jogo morto e volta: vivo na cidade e sem pagar de novo
 await p.evaluate(()=>document.querySelector('#rp-logout').click());await p.waitForSelector('body[data-cover]');await j.entrar(p,h)
 await ate(()=>!p.dead&&p.xp===3280&&RPWorld.live());await p.waitForTimeout(700);assert.equal(await xp(),3280)
})
;(async()=>{
 j=await iniciar({trancar:true});p=j.pagina;p.setDefaultTimeout(9000);let ok=0
 for(const [nome,fn] of casos){if(process.env.SO&&!process.env.SO.split('|').some(x=>nome.includes(x)))continue;const t=Date.now();try{await fn();ok++;console.log('ok',nome,((Date.now()-t)/1000).toFixed(1)+' s')}catch(e){await p.evaluate(()=>document.querySelector('#vt-close')?.click()).catch(()=>{});console.log('FALHOU',nome,'\n ',e.message.slice(0,700));process.exitCode=1;await p.screenshot({path:'/tmp/falha.png'}).catch(()=>{});if(nome.startsWith('entra'))break}}
 if(j.erros.length){console.log('Erros da página:',j.erros.slice(0,5));process.exitCode=1}
 console.log('Jogo:',ok+'/'+casos.length);await j.fechar()
})().catch(e=>{console.error(e);process.exit(1)})
