// Mecânicas dos chefes de sala, com 1 a 5 jogadores, num banco local: o caminho certo, o errado, quem move cai, quem trapaceia não ganha nada.
'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {criar,ULTIMOS}=require('./banco.cjs'),CFG=require('../../chefes.json'),P='rp_pixel_private.'
const casos=[],caso=(nome,fn)=>casos.push([nome,fn])
let b,contas=0
const um=async(q,v)=>(await b.sql(q,v))[0]
async function grupo(n,boss,{nivel=80,v=2}={}){
 const l=[]
 for(let i=0;i<n;i++){
  const u=await b.usuario(),h=['glad','arch','mage','glad','arch'][i];await u.jogo('join',{class_id:h,nick:'Mec '+(100+ ++contas)})
  await b.sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters',$2::text],(data->'characters'->$2)||$3::jsonb),rev=rev+1 where user_id=$1`,[u.id,h,JSON.stringify({level:nivel,bag:[]})])
  await u.jogo('join',{class_id:h,nick:'Mec '+(100+contas)});await u.jogo('sync',{class_id:h,x:1040,y:784,dir:3});u.h=h;l.push(u)
 }
 if(n>1){const g=(await um(`insert into ${P}parties(leader_id) values($1) returning id`,[l[0].id])).id;for(const u of l)await b.sql(`insert into ${P}party_members(user_id,party_id) values($1,$2)`,[u.id,g])}
 for(const u of l){const e=await u.jogo('sala',{op:'enter',boss,...(v?{v}:{}),...(n>1?{party:true}:{})});assert(e.run,JSON.stringify(e));u.run=e.run;u.seq=e.seq;u.max=e.max;u.x=1040;u.y=784;u.vida=100}
 // Um pedido de sala, como o jogo manda.
 for(const u of l)u.luta=async(extra={})=>{const r=await u.jogo('sala',{op:'fight',run:u.run,seq:++u.seq,x:u.x,y:u.y,moving:false,flip:false,life:u.vida,pose:[1200,784,false,null],...extra});assert(!r.error,r.error);return u.r=r}
 l.run=l[0].run;l.todos=async(extra={})=>{let r;for(const u of l)if(u.vida>0)r=await u.luta(extra);return r}
 l.mec=async()=>(await um(`select mec from ${P}boss_rooms where run=$1`,[l.run])).mec
 l.sala=async()=>um(`select * from ${P}boss_rooms where run=$1`,[l.run])
 // O tempo passa: todos os instantes da mecânica ficam mais velhos. Os jogadores seguem presentes.
 l.passa=async s=>{const m=await l.mec();if(m){for(const k of ['t0','fim','prox','tonto','pausa','ult'])if(m[k]!=null)m[k]-=s*1000;for(const e of m.o||[])if(e.t)e.t-=s*1000
  await b.sql(`update ${P}boss_rooms set mec=$2 where run=$1`,[l.run,JSON.stringify(m)])}}
 // Primeiro golpe e a espera até a primeira mecânica.
 l.comeca=async()=>{await b.passar(l[0],30);await l[0].luta({usos:[['a',0]],golpe:1});await l.passa(CFG.primeira+.1);const r=await l.todos();assert(r.mec.k,'começou: '+JSON.stringify(r.mec));return r.mec}
 return l
}
const vai=(u,o)=>{u.x=o.x;u.y=o.y},dor=m=>m.res

caso('chefes.json: a cópia do servidor é a mesma do jogo, e cada chefe de sala tem uma mecânica só dele',async()=>{
 const g=(await um(`select ${P}chefe_regras() g`)).g;assert.deepEqual(g,CFG)
 assert.deepEqual((await um(`select valor v from ${P}cat_config where chave='salas'`)).v,{...require('../../salas.json'),sempre:true},'salas.json: a cópia do servidor é a mesma do jogo')
 const ids=(await b.sql(`select id from ${P}cat_criaturas where chefe and id not like 'd\\_%' order by id`)).map(r=>r.id),ks=ids.map(i=>CFG[i]?.k);assert(ks.every(Boolean),ids+' '+ks);assert.equal(new Set(ks).size,ids.length)
})
caso('nada começa antes do primeiro golpe, nem com alguém no jogo antigo na sala',async()=>{
 let l=await grupo(1,'w_demon');let r=await l.todos();assert.equal(r.mec,null)
 l=await grupo(2,'w_demon');await b.sql(`update ${P}boss_members set versao=1 where player=$1`,[l[1].id]);await b.passar(l[0],30)
 await l[0].luta({usos:[['a',0]],golpe:1});await l.passa(60);r=await l.todos();assert(!r.mec.k,'jogador antigo na sala');assert(r.mec.prox)
 await l[1].jogo('sala',{op:'leave',run:l.run});r=await l[0].luta();assert.equal(r.mec.k,'pilares');assert.equal(r.mec.o.length,1,'um pilar por jogador')
})
for(const n of [1,2,3,4,5])caso('Senhor do Abismo com '+n+': um pilar por jogador, todos ao mesmo tempo por 3 s; falhou, ele recupera vida',async()=>{
 const l=await grupo(n,'w_demon'),m=await l.comeca();assert.equal(m.o.length,n);assert.equal(new Set(m.o.map(o=>o.x)).size,n)
 for(let i=0;i<n;i++)for(let j=0;j<i;j++)assert(Math.abs(m.o[i].x-m.o[j].x)>CFG.w_demon.alcance*3,'pilares longe um do outro')
 assert.deepEqual((await l.sala()).pose.slice(0,2),CFG.centro,'o chefe fica no meio')
 l.forEach((u,i)=>vai(u,m.o[i]));let r=await l.todos({moving:true});assert(r.mec.o.every(o=>!o.c),'andando não vale')
 if(n>1){l[1].x+=200;await l.todos();r=await l.todos();assert.equal(r.mec.o.filter(o=>o.c).length,n-1);assert.equal(r.mec.c,0,'faltou um: não conta');l[1].x-=200}
 for(let i=0;i<30&&(r=await l.todos()).mec.k;i++){assert(r.mec.o.every(o=>o.c));await l.passa(.3)}
 assert.equal(r.mec.res.ok,true);assert(r.mec.tonto>Date.now()+3000);const seq=r.mec.n
 // A segunda, sem ninguém no lugar.
 await b.sql(`update ${P}boss_rooms set health=health-90000 where run=$1`,[l.run]);const antes=(await l.sala()).health;await l.passa(CFG.espera+1);r=await l.todos();assert.equal(r.mec.n,seq+1);assert(!r.mec.res||r.mec.res.n===seq)
 l.forEach(u=>vai(u,{x:1040,y:784}));await l.passa(14);r=await l.todos();assert.equal(r.mec.res.ok,false);assert.equal(r.hp,antes+Math.round(l[0].max*CFG.w_demon.cura/100))
})
caso('pilares: quem cai leva o pilar dele, e o grupo que sobrou ainda consegue',async()=>{
 const l=await grupo(3,'w_demon'),m=await l.comeca();vai(l[0],m.o[0]);vai(l[1],m.o[2]);await l.todos()
 await assert.doesNotReject(l[2].jogo('sala',{op:'fight',run:l.run,seq:++l[2].seq,x:1040,y:784,life:0}));l[2].vida=0
 let r=await l.todos();assert.deepEqual(r.mec.o.map(o=>o.i),[m.o[0].i,m.o[2].i]);for(let i=0;i<30&&(r=await l.todos()).mec.k;i++)await l.passa(.3);assert.equal(r.mec.res.ok,true)
})
for(const n of [1,3,5])caso('Grifo com '+n+': três ovos com vida do tamanho do grupo; ovo inteiro vira harpia',async()=>{
 const l=await grupo(n,'w_gryphon');let m=await l.comeca();assert.equal(m.k,'ovos');assert.equal(m.o.length,3)
 const forca=await um(`select sum(${P}forca(c.ficha,(select cr from ${P}cat_criaturas cr where cr.id='w_gryphon'))) f from ${P}combate c where c.user_id=any($1)`,[l.map(u=>u.id)])
 assert(Math.abs(m.o[0].h-Math.round(forca.f)*CFG.w_gryphon.forca)<=5,m.o[0].h+' '+forca.f)
 // Sem uso não há dano, e peça que não existe não conta.
 for(const u of l){await b.passar(u,60);await u.luta()}
 let r=await l[0].luta({pecas:[[m.o[0].i,50],[999,50]]});assert.equal(r.mec.o[0].h,m.o[0].h)
 // Quem está na sala bate com o que a ficha permite. Quebra um ovo.
 for(let k=0;k<40&&r.mec.o[0].h>0;k++)for(const u of l){await b.passar(u,20);r=await u.luta({usos:[['a',0],['q',0]],pecas:[[m.o[0].i,3]]});if(!r.mec.o[0].h)break}
 assert.equal(r.mec.o[0].h,0);assert.equal(r.mec.o[1].h,m.o[1].h,'só o ovo atingido perde vida')
 await l.passa(16);r=await l.todos();assert.equal(r.mec.res.ok,false);assert.equal(r.mec.res.falta,2);assert.equal(r.mec.mobs.length,2);assert.deepEqual(r.mec.mobs.map(h=>h.i),[m.o[1].i,m.o[2].i])
 // A harpia anda por quem move o chefe, e só por ele.
 const h=r.mec.mobs[0],dono=l.find(u=>u.r.mine),outro=l.find(u=>!u.r.mine);await dono.luta({bando:[[h.i,900,800,true]]});if(outro)await outro.luta({bando:[[h.i,500,720,false]]});m=await l.mec();assert.deepEqual([m.mobs[0].x,m.mobs[0].y,m.mobs[0].f],[900,800,true])
 for(let k=0;k<60&&m.mobs.length>1;k++)for(const u of l){await b.passar(u,20);await u.luta({usos:[['a',0],['q',0]],pecas:[[h.i,3]]});m=await l.mec();if(m.mobs.length<2)break}
 assert.equal(m.mobs.length,1);assert.notEqual(m.mobs[0].i,h.i)
 // Harpias não passam do limite, mesmo sem ninguém quebrar nada.
 for(let k=0;k<4;k++){await l.passa(CFG.espera+1);await l.todos();await l.passa(16);await l.todos()}
 assert.equal((await l.mec()).mobs.length,CFG.w_gryphon.max)
})
caso('Grifo: quebrar os três ovos deixa ele tonto, e tonto ele leva 30% a mais',async()=>{
 const l=await grupo(2,'w_gryphon'),m=await l.comeca();await b.sql(`update ${P}boss_rooms set mec=jsonb_set(jsonb_set(jsonb_set(mec,'{o,0,h}','0'),'{o,1,h}','0'),'{o,2,h}','1') where run=$1`,[l.run])
 await b.passar(l[0],20);let r=await l[0].luta({usos:[['a',0]],pecas:[[m.o[2].i,1]]});assert.equal(r.mec.res.ok,true);assert.equal(r.mec.mobs.length,0);assert(!r.mec.k)
 await b.sql(`update ${P}combate set ficha=ficha||'{"crit":0}',ficha_ate=now()+interval '1 hour' where user_id=$1`,[l[0].id])
 const bate=async()=>{await b.passar(l[0],20);const a=(await l.sala()).health;await l[0].luta({usos:[['a',0]],golpe:1});return a-(await l.sala()).health},com=await bate();await l.passa(6);const sem=await bate()
 assert(Math.abs(com/sem-1.3)<.03,com+' '+sem)
})
for(const n of [1,2,5])caso('Cavaleiro com '+n+': '+(n+2)+' almas; quem encosta solta, a que chega cura 3%',async()=>{
 const l=await grupo(n,'w_rider'),c=CFG.w_rider;let m=await l.comeca();assert.equal(m.o.length,n+c.mais)
 await b.sql(`update ${P}boss_rooms set health=health-90000 where run=$1`,[l.run])
 // De longe não vale, por mais que o jogo diga que encostou.
 vai(l[0],{x:1040,y:m.o[0].y});let r=await l[0].luta({toca:[m.o[0].i]});assert(r.mec.o[0].a==null)
 // Solta todas menos uma.
 for(const o of m.o.slice(1)){vai(l[0],{x:o.x,y:o.y});r=await l[0].luta({toca:[o.i]})}
 assert.equal(r.mec.o.filter(o=>o.a===1).length,n+c.mais-1);const antes=r.hp;await l.passa(20);r=await l.todos();assert.equal(r.mec.res.ok,false);assert.equal(r.mec.res.falta,1);assert.equal(r.hp,antes+Math.round(l[0].max*c.cura/100))
 await l.passa(CFG.espera+1);r=await l.todos();m=r.mec;for(const o of m.o){vai(l[0],{x:o.x,y:o.y});r=await l[0].luta({toca:[o.i]})}
 assert.equal(r.mec.res.ok,true);assert(r.mec.tonto>Date.now())
})
for(const n of [1,2,5])caso('Minotauro com '+n+': '+Math.min(n,3)+' investida(s); com a coluna no meio ele bate nela, sem coluna ele pega',async()=>{
 const l=await grupo(n,'w_minotaur');let m=await l.comeca(),r;const vezes=Math.min(n,CFG.w_minotaur.vezes);assert.equal(m.de,vezes);assert.equal(m.o.length,vezes+1)
 for(let i=1;i<=vezes;i++){
  assert.equal(m.vez,i);const a=l.find(u=>u.id===m.alvo),[bx,by]=m.b,col=m.o.find(o=>!o.a&&Math.abs(o.x-bx)>60),dx=col.x-bx,dy=col.y-by,d=Math.hypot(dx,dy);assert(a)
  // Atrás da coluna, na linha do chefe.
  l.forEach(u=>vai(u,{x:1040,y:710}));vai(a,{x:Math.round(col.x+dx/d*50),y:Math.round(col.y+dy/d*50)});await l.todos();await l.passa(6.2);r=await l.todos()
  assert.equal(r.mec.res.ok,true,JSON.stringify([m.b,col,a.x,a.y,r.mec.res]));assert.equal(r.mec.res.col,col.i);assert(r.mec.tonto>Date.now());assert.deepEqual(r.pose.slice(0,2),r.mec.res.ate);assert(Math.hypot(r.pose[0]-col.x,r.pose[1]-col.y)<60)
  await l.passa(CFG.tonto+.5);r=await l.todos();m=r.mec
 }
 assert(!m.k,'acabou');await l.passa(CFG.espera+1);m=(await l.todos()).mec;const a=l.find(u=>u.id===m.alvo);l.forEach(u=>vai(u,{x:1040,y:848}));vai(a,{x:1040,y:848});await l.todos();await l.passa(6.2);r=await l.todos();assert.equal(r.mec.res.ok,false);assert.equal(r.mec.res.alvo,a.id)
})
caso('Minotauro: o jogador na mira cai, ele mira outro e dá tempo de reagir',async()=>{
 const l=await grupo(2,'w_minotaur');let m=await l.comeca();const a=l.find(u=>u.id===m.alvo),o=l.find(u=>u!==a);await l.passa(5.5);await a.jogo('sala',{op:'leave',run:l.run});const r=await o.luta();assert.equal(r.mec.alvo,o.id);assert(r.mec.fim>Date.now()+3000)
})
for(const n of [1,3,4,5])caso('Medusa com '+n+': '+(n>3?2:1)+' espelho(s); com alguém em cada um, o olhar volta',async()=>{
 const l=await grupo(n,'w_medusa');let m=await l.comeca();assert.equal(m.o.length,n>3?2:1);let r=await l.todos();assert(r.mec.o.every(o=>!o.c))
 m.o.forEach((o,i)=>vai(l[i],o));r=await l.todos();assert(r.mec.o.every(o=>o.c));await l.passa(8);r=await l.todos();assert.equal(r.mec.res.ok,true);assert.deepEqual(new Set(r.mec.res.quem),new Set(l.slice(0,m.o.length).map(u=>u.id)))
 l.forEach(u=>vai(u,{x:1040,y:784}));await l.passa(CFG.espera+1);await l.todos();await l.passa(8);r=await l.todos();assert.equal(r.mec.res.ok,false);assert.deepEqual(r.mec.res.quem,[])
})
for(const n of [1,2,5])caso('Dragão com '+n+': o meteoro divide a força entre quem está no círculo',async()=>{
 const l=await grupo(n,'w_dragon'),[um1,cheio]=CFG.w_dragon.dor;let m=await l.comeca(),r;l.forEach((u,i)=>vai(u,{x:m.o[0].x+i*12,y:m.o[0].y}));r=await l.todos();r=await l.todos();assert.equal(r.mec.c,n);await l.passa(11);r=await l.todos();assert.equal(r.mec.res.ok,true);assert.equal(r.mec.res.dentro,um1)
 await l.passa(CFG.espera+1);m=(await l.todos()).mec;l.forEach((u,i)=>vai(u,i?{x:1040,y:784}:m.o[0]));if(n===1)vai(l[0],{x:1040,y:784});await l.todos();await l.passa(11);r=await l.todos();assert.equal(r.mec.res.ok,false);assert.equal(r.mec.res.fora,cheio)
 if(n>1)assert.equal(r.mec.res.dentro,Math.min(cheio,um1*n));assert.equal(r.mec.res.quem.length,n>1?1:0)
})
for(const n of [1,2,3,5])caso('Rainha com '+n+': '+Math.min(3,Math.ceil(n/2))+' coroa(s); quem recebeu apaga no caldeirão, e quem falhou leva o nome na conta',async()=>{
 const l=await grupo(n,'w_rainha'),c=CFG.w_rainha,q=Math.min(3,Math.ceil(n/c.por));l.forEach((u,i)=>vai(u,{x:900+i*70,y:784}));await l.todos();let m=await l.comeca();assert.equal(m.k,'coroa');assert.equal(m.o.length,q);assert.equal(m.marca.length,q);assert.equal(new Set(m.marca).size,q)
 assert.equal(new Set(m.o.map(o=>o.y)).size,q,'um caldeirão em cada linha');for(const [i,id] of m.marca.entries()){const u=l.find(u=>u.id===id),o=m.o[i];assert(Math.abs(Math.abs(o.x-u.x)-c.longe*32)<=32,'longe de quem recebeu');assert(o.x>=592&&o.x<=1488)}
 // Quem não está com a coroa não apaga nada.
 const livre=l.find(u=>!m.marca.includes(u.id));let r;if(livre){vai(livre,m.o[0]);r=await livre.luta();assert(r.mec.o.every(o=>!o.c));vai(livre,{x:1040,y:900})}
 // Dois no mesmo caldeirão: só um apaga.
 const com=l.filter(u=>m.marca.includes(u.id));if(q>1){vai(com[0],m.o[0]);vai(com[1],m.o[0]);await com[0].luta();r=await com[1].luta();assert.equal(r.mec.o.filter(o=>o.c).length,1);assert.equal(r.mec.marca.length,q-1)}
 for(const u of com){const s=(await l.mec());if(!s.k||!s.marca.includes(u.id))continue;vai(u,s.o.find(o=>!o.c));r=await u.luta()}
 assert.equal(r.mec.res.ok,true);assert.deepEqual(r.mec.res.quem,[]);assert(r.mec.tonto>Date.now()+2000);assert.equal(r.mec.marca,undefined)
 l.forEach(u=>vai(u,{x:1040,y:900}));await l.passa(CFG.espera+1);m=(await l.todos()).mec;assert.equal(m.k,'coroa');await l.passa(c.seg+.2);r=await l.todos();assert.equal(r.mec.res.ok,false);assert.deepEqual(new Set(r.mec.res.quem),new Set(m.marca))
})
caso('Rainha: quem estava com a coroa cai; ela some com ele, sem deixar a Rainha tonta',async()=>{
 const l=await grupo(2,'w_rainha'),m=await l.comeca(),u=l.find(u=>u.id===m.marca[0]),o=l.find(v=>v!==u);await u.jogo('sala',{op:'leave',run:l.run});await b.sql(`update ${P}boss_members set seen=now()-interval '9 seconds' where player=$1`,[u.id])
 const r=await o.luta();assert.equal(r.mec.res.ok,false);assert.deepEqual(r.mec.res.quem,[])
})
caso('quem move o chefe sai no meio: a mecânica segue igual para os outros, e o próximo assume',async()=>{
 const l=await grupo(3,'w_dragon'),m=await l.comeca(),d=l.find(u=>u.r.mine);await d.jogo('sala',{op:'leave',run:l.run});const fica=l.filter(u=>u!==d);await b.sql(`update ${P}boss_members set seen=now()-interval '9 seconds' where player=$1`,[d.id])
 fica.forEach(u=>vai(u,m.o[0]));let r;for(let i=0;i<2;i++)for(const u of fica)r=await u.luta();assert.equal(r.mec.n,m.n);assert.equal(r.mec.o[0].x,m.o[0].x);assert(fica.some(u=>u.r.mine));await l.passa(11);for(const u of fica)r=await u.luta();assert.equal(r.mec.res.ok,true)
})
caso('a resposta cabe no pedido, e a vitória no meio de uma mecânica vale',async()=>{
 const l=await grupo(5,'w_gryphon');await l.comeca();await b.sql(`update ${P}boss_rooms set health=1 where run=$1`,[l.run]);await b.passar(l[0],20);const r=await l[0].luta({usos:[['a',0]],golpe:1});assert.equal(r.won,true);assert.equal(r.mec,null)
})
caso('desligar pelo cat_config, sem migração',async()=>{
 await b.sql(`insert into ${P}cat_config(chave,valor) values('chefes','{"ligado":false}')`);const l=await grupo(1,'w_demon');await b.passar(l[0],30);await l[0].luta({usos:[['a',0]],golpe:1});await l.passa(60);const r=await l.todos();assert.equal(r.mec,null);await b.sql(`delete from ${P}cat_config where chave='chefes'`)
})
// Encantamento (encantos.sql): o mesmo golpe, com e sem cada bônus, no chefe e num ovo.
caso('os bônus do encantamento contam no chefe e nas peças: Elite e chefe, crítico, verdadeiro, penetração e sangramento',async()=>{
 const golpe=async l=>{// um ataque básico no ovo e, em outro grupo igual, no chefe
  const u=(await grupo(1,'w_gryphon'))[0];await b.sql(`update ${P}world_accounts set data=jsonb_set(data,array['characters','glad'],(data->'characters'->'glad')||$2::jsonb),rev=rev+1 where user_id=$1`,[u.id,JSON.stringify({equipment:{weapon:'espada-da-vigilia'},starKeys:{bag:{},equipment:{weapon:'a'.repeat(24)}},joias:{['a'.repeat(24)]:{s:0,p:[],en:{q:4,l:[...l.some(v=>v.k==='crit')?[]:[{k:'crit',v:-100,r:0}],...l]}}}})])
  const f=(await u.jogo('join',{class_id:'glad',nick:'Mec '+(100+contas)})).ficha,e=await u.jogo('sala',{op:'enter',boss:'w_gryphon',v:2});u.run=e.run;u.seq=e.seq
  const luta=x=>u.jogo('sala',{op:'fight',run:u.run,seq:++u.seq,x:1040,y:784,moving:false,flip:false,life:100,pose:[1200,784,false,null],...x})
  await b.passar(u,30);const r0=await luta({usos:[['a',0]],golpe:1}),chefe=e.hp-r0.hp
  const m=(await um(`select mec from ${P}boss_rooms where run=$1`,[u.run])).mec;m.prox-=60000;await b.sql(`update ${P}boss_rooms set mec=$2 where run=$1`,[u.run,JSON.stringify(m)]);const o=(await luta({})).mec.o
  await b.passar(u,30);const r=await luta({usos:[['a',0]],pecas:[[o[0].i,1]]});await u.jogo('sala',{op:'leave',run:u.run});return {f,chefe,ovo:o[0].h-r.mec.o[0].h,sangrias:r0.sangrias,criticos:r.criticos}}
 const perto=(x,y,q)=>assert(Math.abs(x-y)<=Math.max(1.6,y*.03),q+': '+x+' ≠ '+y),puro=await golpe([]);assert(puro.chefe>5&&Math.abs(puro.chefe-puro.ovo)<=1,'o ovo leva o mesmo que o chefe: '+puro.chefe+' '+puro.ovo)
 const el=await golpe([{k:'elite',v:40,r:4}]);perto(el.chefe,puro.chefe*1.4,'Elite e chefe, no chefe');perto(el.ovo,puro.ovo*1.4,'Elite e chefe, no ovo')
 const cr=await golpe([{k:'crit',v:100,r:4},{k:'critdano',v:30,r:4}]);perto(cr.chefe,puro.chefe*1.8,'crítico no chefe');perto(cr.ovo,puro.ovo*1.8,'crítico no ovo');assert.match(cr.criticos[0][0],/^sala:\d+$/)
 const ve=await golpe([{k:'verdadeiro',v:20,r:4}]);assert(ve.chefe>=puro.chefe+18&&Math.abs(ve.chefe-ve.ovo)<=1,'verdadeiro '+ve.chefe+' '+ve.ovo);const pe=await golpe([{k:'penetra',v:50,r:4}]);assert(pe.chefe>puro.chefe&&Math.abs(pe.chefe-pe.ovo)<=1,'penetração '+pe.chefe+' '+pe.ovo)
 assert.deepEqual((await golpe([{k:'sangra',v:100,r:4}])).sangrias,[['sala',0]],'o chefe sangra')
})
caso('desfazer e aplicar de novo',async()=>{
 // Compara a reversão na mesma época do catálogo, antes das migrações que reescrevem jogo_command.
 await b.fechar();b=await criar({ordem:ULTIMOS})
 await b.sql(`update ${P}cat_config set valor=valor||'{"sempre":true}' where chave='salas'`)
 const semMec=await criar({mecanicas:false});original=(await semMec.sql(`select pg_get_functiondef('${P}jogo_command(text,jsonb)'::regprocedure) d`))[0].d;original2=(await semMec.sql(`select pg_get_functiondef('${P}boss_room_command(text,jsonb)'::regprocedure) d`))[0].d;await semMec.fechar()
 const ler=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),src=async()=>(await b.sql(`select md5(string_agg(pg_get_functiondef(oid),'' order by oid)) h from pg_proc where oid in('${P}boss_room_command(text,jsonb)'::regprocedure,'${P}jogo_command(text,jsonb)'::regprocedure)`))[0].h
 await b.db.exec(ler('desfazer-pets-trinta.sql'));await b.db.exec(ler('desfazer-filtro-de-itens.sql'));await b.db.exec(ler('desfazer-eco-nivel.sql'));await b.db.exec(ler('desfazer-defesas.sql'));await b.db.exec(ler('desfazer-xp-do-55.sql'));await b.db.exec(ler('desfazer-hunts-60-a-100.sql'));await b.db.exec(ler('desfazer-runas.sql'));await b.db.exec(ler('desfazer-hunts-party.sql'));await b.db.exec(ler('desfazer-caderno.sql'));await b.db.exec(ler('desfazer-set-completo.sql'));await b.db.exec(ler('desfazer-passiva-do-set.sql'));await b.db.exec(ler('desfazer-monge-chi.sql'))
 await b.db.exec(ler('desfazer-classes-itens.sql'));await b.db.exec(ler('desfazer-inferno-e-praga.sql'));await b.db.exec(ler('desfazer-chefes-dificeis.sql')) // vieram depois e mexem nas mesmas funções: saem antes
 const com=await src();await b.db.exec(ler('chefes-mecanicas.sql'));assert.equal(await src(),com,'rodar de novo não muda');await b.db.exec(ler('desfazer-chefes-mecanicas.sql'));assert.notEqual(await src(),com)
 assert.equal((await b.sql(`select pg_get_functiondef('${P}jogo_command(text,jsonb)'::regprocedure) d`))[0].d,original,'jogo_command volta igual');assert.equal((await b.sql(`select pg_get_functiondef('${P}boss_room_command(text,jsonb)'::regprocedure) d`))[0].d.replace(/\s+/g,' '),original2.replace(/\s+/g,' '),'boss_room_command volta igual')
 const l=await grupo(1,'w_demon');const r=await l[0].luta({usos:[['a',0]],golpe:1});assert.equal(r.mec,undefined);await b.db.exec(ler('chefes-mecanicas.sql'));assert.equal(await src(),com)
})
let original,original2
;(async()=>{
 b=await criar();let ok=0
 await b.sql(`update ${P}cat_config set valor=valor||'{"sempre":true}' where chave='salas'`)
 const so=process.env.SO,l=casos.filter(c=>!so||c[0].includes(so));for(const [nome,fn] of l){try{await fn();ok++}catch(e){console.log('FALHOU',nome,'\n ',e.stack.split('\n').slice(0,7).join('\n  '));process.exitCode=1}}
 console.log('Mecânicas dos chefes:',ok+'/'+l.length,'casos');await b.fechar()
})()
